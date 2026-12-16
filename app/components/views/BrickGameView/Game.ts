import { getSkipCount } from "@/components/ClickWheel/getSkipCount";
import { gameSounds } from "@/utils/gameSound";

type BrickColor = "RED" | "ORANGE" | "YELLOW" | "GREEN" | "BLUE";
type GamePhase = "waiting" | "playing" | "paused" | "gameOver";
type MenuOption = "resume" | "newGame" | "quit";

const HIGH_SCORE_KEY = "mepod_brick_high_score";

const BASE = {
  WIDTH: 340,
  HEIGHT: 240,
};

const BRICK_PALETTE: Record<
  BrickColor,
  { top: string; bottom: string; points: number; row: number }
> = {
  RED: { top: "#ff9b9b", bottom: "#e62429", points: 7, row: 0 },
  ORANGE: { top: "#ffc285", bottom: "#f26b1d", points: 5, row: 1 },
  YELLOW: { top: "#fff099", bottom: "#e5b417", points: 3, row: 2 },
  GREEN: { top: "#8ef5be", bottom: "#1db954", points: 2, row: 3 },
  BLUE: { top: "#9bd0ff", bottom: "#2076eb", points: 1, row: 4 },
};

const ROW_COLORS: BrickColor[] = ["RED", "ORANGE", "YELLOW", "GREEN", "BLUE"];

interface Brick {
  x: number;
  y: number;
  width: number;
  height: number;
  color: BrickColor;
  points: number;
  row: number;
  alive: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
}

class Game {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private width: number;
  private height: number;
  private scaleX = 1;
  private scaleY = 1;

  private phase: GamePhase = "waiting";
  private score = 0;
  private highScore = 0;
  private lives = 3;
  private level = 1;
  private combo = 0;

  private paddleX = 0;
  private paddleTargetX = 0;
  private paddleY = 0;
  private paddleWidth = 62;
  private paddleHeight = 8;
  private paddleVelX = 0;

  private ballX = 0;
  private ballY = 0;
  private ballRadius = 5;
  private ballVX = 0;
  private ballVY = 0;
  private ballSpeed = 215;
  private topRowBoosted = false;

  private bricks: Brick[] = [];
  private particles: Particle[] = [];
  private activeMenuItems: MenuOption[] = [];
  private selectedMenuIndex = 0;

  private keysPressed = new Set<string>();
  private pointerDown = false;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private onExit: () => void;

  constructor(width: number, height: number, onExit: () => void) {
    this.width = width;
    this.height = height;
    this.scaleX = width / BASE.WIDTH;
    this.scaleY = height / BASE.HEIGHT;
    this.onExit = onExit;
    try {
      const saved = localStorage.getItem(HIGH_SCORE_KEY);
      if (saved) this.highScore = Number(saved) || 0;
    } catch {
      // ignore storage errors
    }
  }

  public init(): void {
    this.canvas = document.getElementById(
      "brickBreakerCanvas"
    ) as HTMLCanvasElement | null;
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext("2d");
    if (!this.ctx) return;

    this.resetGame();
    this.attachEvents();
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public cleanup(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.detachEvents();
  }

  public resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.scaleX = width / BASE.WIDTH;
    this.scaleY = height / BASE.HEIGHT;
  }

  private resetGame(): void {
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    this.combo = 0;
    this.ballSpeed = 215;
    this.paddleWidth = 62;
    this.topRowBoosted = false;
    this.particles = [];
    this.setupBricks();
    this.resetBallAndPaddle();
    this.phase = "waiting";
  }

  private setupBricks(): void {
    const cols = 8;
    const rows = 5;
    const marginX = 10;
    const topY = 26;
    const gap = 3;
    const brickWidth = (BASE.WIDTH - marginX * 2 - gap * (cols - 1)) / cols;
    const brickHeight = 11;

    this.bricks = [];
    for (let r = 0; r < rows; r++) {
      const color = ROW_COLORS[r % ROW_COLORS.length];
      const meta = BRICK_PALETTE[color];
      for (let c = 0; c < cols; c++) {
        // Level 2: checkerboard gaps; Level 3+: fortress arch
        if (this.level % 3 === 2 && (r + c) % 2 === 1 && r > 0) continue;
        if (this.level % 3 === 0 && r === 4 && (c === 3 || c === 4)) continue;
        this.bricks.push({
          x: marginX + c * (brickWidth + gap),
          y: topY + r * (brickHeight + gap),
          width: brickWidth,
          height: brickHeight,
          color,
          points: meta.points,
          row: r,
          alive: true,
        });
      }
    }
  }

  private resetBallAndPaddle(): void {
    this.paddleX = (BASE.WIDTH - this.paddleWidth) / 2;
    this.paddleTargetX = this.paddleX;
    this.paddleY = BASE.HEIGHT - 16;
    this.paddleVelX = 0;
    this.ballX = this.paddleX + this.paddleWidth / 2;
    this.ballY = this.paddleY - this.ballRadius - 1;
    this.ballVX = 0;
    this.ballVY = 0;
  }

  private launchBall(): void {
    if (this.phase !== "waiting") return;
    const dir = Math.random() > 0.5 ? 1 : -1;
    const angle = (Math.PI / 5) * dir;
    this.ballVX = Math.sin(angle) * this.ballSpeed;
    this.ballVY = -Math.cos(angle) * this.ballSpeed;
    this.combo = 0;
    this.phase = "playing";
    gameSounds.brickPaddle();
  }

  private openPauseMenu(): void {
    this.phase = "paused";
    this.activeMenuItems = ["resume", "newGame", "quit"];
    this.selectedMenuIndex = 0;
  }

  private openGameOverMenu(): void {
    this.phase = "gameOver";
    this.activeMenuItems = ["newGame", "quit"];
    this.selectedMenuIndex = 0;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      try {
        localStorage.setItem(HIGH_SCORE_KEY, String(this.highScore));
      } catch {
        // ignore
      }
    }
    gameSounds.gameOver();
  }

  private executeMenuOption(): void {
    const choice = this.activeMenuItems[this.selectedMenuIndex];
    if (choice === "resume") {
      this.phase = "playing";
      this.lastTimestamp = performance.now();
    } else if (choice === "newGame") {
      this.resetGame();
    } else if (choice === "quit") {
      this.onExit();
    }
  }

  private handleForwardScroll = (event: Event) => {
    if (this.phase === "paused" || this.phase === "gameOver") {
      if (this.selectedMenuIndex < this.activeMenuItems.length - 1) {
        this.selectedMenuIndex++;
      }
      return;
    }
    const skip = Math.min(getSkipCount(event), 3);
    this.movePaddle(skip * 18);
  };

  private handleBackwardScroll = (event: Event) => {
    if (this.phase === "paused" || this.phase === "gameOver") {
      if (this.selectedMenuIndex > 0) {
        this.selectedMenuIndex--;
      }
      return;
    }
    const skip = Math.min(getSkipCount(event), 3);
    this.movePaddle(-skip * 18);
  };

  private handleBackButton = () => {
    this.movePaddle(-28);
  };

  private handleForwardButton = () => {
    this.movePaddle(28);
  };

  private handleCenterClick = () => {
    if (this.phase === "waiting") {
      this.launchBall();
    } else if (this.phase === "paused" || this.phase === "gameOver") {
      this.executeMenuOption();
    }
  };

  private handleMenuClick = () => {
    if (this.phase === "playing") {
      this.openPauseMenu();
    } else if (this.phase === "paused") {
      this.phase = "playing";
      this.lastTimestamp = performance.now();
    } else {
      this.onExit();
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      this.keysPressed.add("left");
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      this.keysPressed.add("right");
    } else if (e.key === " " || e.key === "Enter") {
      if (this.phase === "waiting") {
        this.launchBall();
      } else if (this.phase === "paused" || this.phase === "gameOver") {
        this.executeMenuOption();
      }
    } else if (e.key === "ArrowUp" && (this.phase === "paused" || this.phase === "gameOver")) {
      if (this.selectedMenuIndex > 0) this.selectedMenuIndex--;
    } else if (e.key === "ArrowDown" && (this.phase === "paused" || this.phase === "gameOver")) {
      if (this.selectedMenuIndex < this.activeMenuItems.length - 1) {
        this.selectedMenuIndex++;
      }
    } else if (e.key === "Escape") {
      this.handleMenuClick();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      this.keysPressed.delete("left");
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      this.keysPressed.delete("right");
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (!this.canvas) return;
    if (this.phase === "paused" || this.phase === "gameOver") {
      const rect = this.canvas.getBoundingClientRect();
      const bx = (e.clientX - rect.left) / this.scaleX;
      const by = (e.clientY - rect.top) / this.scaleY;
      this.handleDialogClick(bx, by);
      return;
    }
    this.pointerDown = true;
    this.movePaddleToClientX(e.clientX);
    if (this.phase === "waiting") {
      this.launchBall();
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.pointerDown || (this.phase !== "playing" && this.phase !== "waiting")) {
      return;
    }
    this.movePaddleToClientX(e.clientX);
  };

  private handlePointerUp = () => {
    this.pointerDown = false;
  };

  private handleDialogClick(bx: number, by: number): void {
    const dialogW = 190;
    const dialogX = (BASE.WIDTH - dialogW) / 2;
    const rowH = 22;
    const headerH = 20;
    const infoH = 42;
    const dialogH = headerH + infoH + this.activeMenuItems.length * rowH;
    const dy = (BASE.HEIGHT - dialogH) / 2 + 6;
    const startY = dy + headerH + infoH;
    if (bx < dialogX || bx > dialogX + dialogW) return;
    const idx = Math.floor((by - startY) / rowH);
    if (idx >= 0 && idx < this.activeMenuItems.length) {
      this.selectedMenuIndex = idx;
      this.executeMenuOption();
    }
  }

  private movePaddleToClientX(clientX: number): void {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const targetX = (clientX - rect.left) / this.scaleX - this.paddleWidth / 2;
    const clamped = Math.max(4, Math.min(BASE.WIDTH - this.paddleWidth - 4, targetX));
    this.paddleVelX = clamped - this.paddleX;
    this.paddleX = clamped;
    this.paddleTargetX = clamped;
    if (this.phase === "waiting") {
      this.ballX = this.paddleX + this.paddleWidth / 2;
    }
  }

  private movePaddle(dx: number): void {
    if (this.phase !== "playing" && this.phase !== "waiting") return;
    this.paddleTargetX = Math.max(
      4,
      Math.min(BASE.WIDTH - this.paddleWidth - 4, this.paddleTargetX + dx)
    );
  }

  private attachEvents(): void {
    window.addEventListener("forwardscroll", this.handleForwardScroll);
    window.addEventListener("backwardscroll", this.handleBackwardScroll);
    window.addEventListener("backwardclick", this.handleBackButton);
    window.addEventListener("forwardclick", this.handleForwardButton);
    window.addEventListener("centerclick", this.handleCenterClick);
    window.addEventListener("menuclick", this.handleMenuClick);
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    this.canvas?.addEventListener("pointerdown", this.handlePointerDown);
    window.addEventListener("pointermove", this.handlePointerMove);
    window.addEventListener("pointerup", this.handlePointerUp);
  }

  private detachEvents(): void {
    window.removeEventListener("forwardscroll", this.handleForwardScroll);
    window.removeEventListener("backwardscroll", this.handleBackwardScroll);
    window.removeEventListener("backwardclick", this.handleBackButton);
    window.removeEventListener("forwardclick", this.handleForwardButton);
    window.removeEventListener("centerclick", this.handleCenterClick);
    window.removeEventListener("menuclick", this.handleMenuClick);
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    this.canvas?.removeEventListener("pointerdown", this.handlePointerDown);
    window.removeEventListener("pointermove", this.handlePointerMove);
    window.removeEventListener("pointerup", this.handlePointerUp);
  }

  private loop = (now: number) => {
    const dt = Math.min((now - this.lastTimestamp) / 1000, 0.033);
    this.lastTimestamp = now;

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    if (this.phase === "paused" || this.phase === "gameOver") return;

    const keyboardSpeed = 340;
    if (this.keysPressed.has("left")) {
      this.paddleTargetX = Math.max(4, this.paddleTargetX - keyboardSpeed * dt);
    } else if (this.keysPressed.has("right")) {
      this.paddleTargetX = Math.min(
        BASE.WIDTH - this.paddleWidth - 4,
        this.paddleTargetX + keyboardSpeed * dt
      );
    }

    // Smooth rotary-dial interpolation toward paddleTargetX
    const prevPaddleX = this.paddleX;
    const diff = this.paddleTargetX - this.paddleX;
    if (Math.abs(diff) < 0.5) {
      this.paddleX = this.paddleTargetX;
    } else {
      this.paddleX += diff * Math.min(1, dt * 34);
    }
    this.paddleVelX = this.paddleX - prevPaddleX;
    if (this.phase === "waiting") {
      this.ballX = this.paddleX + this.paddleWidth / 2;
    }

    // Update shatter particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 220 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    if (this.phase !== "playing") return;

    // Sub-step movement to prevent tunneling at high speed
    const dist = Math.hypot(this.ballVX * dt, this.ballVY * dt);
    const steps = Math.max(1, Math.ceil(dist / 3.5));
    const subDt = dt / steps;

    for (let s = 0; s < steps; s++) {
      this.ballX += this.ballVX * subDt;
      this.ballY += this.ballVY * subDt;

      // Side walls
      if (this.ballX - this.ballRadius <= 0) {
        this.ballX = this.ballRadius;
        this.ballVX = Math.abs(this.ballVX);
        gameSounds.brickWall();
      } else if (this.ballX + this.ballRadius >= BASE.WIDTH) {
        this.ballX = BASE.WIDTH - this.ballRadius;
        this.ballVX = -Math.abs(this.ballVX);
        gameSounds.brickWall();
      }

      // Top HUD ceiling (y = 20)
      if (this.ballY - this.ballRadius <= 20) {
        this.ballY = 20 + this.ballRadius;
        this.ballVY = Math.abs(this.ballVY);
        gameSounds.brickWall();
      }

      // Bottom miss
      if (this.ballY - this.ballRadius > BASE.HEIGHT) {
        this.lives -= 1;
        this.combo = 0;
        gameSounds.brickLifeLost();
        if (this.lives <= 0) {
          this.openGameOverMenu();
        } else {
          this.resetBallAndPaddle();
          this.phase = "waiting";
        }
        return;
      }

      // Paddle collision (classic Breakout angle mapping)
      if (
        this.ballVY > 0 &&
        this.ballY + this.ballRadius >= this.paddleY &&
        this.ballY - this.ballRadius <= this.paddleY + this.paddleHeight &&
        this.ballX + this.ballRadius >= this.paddleX &&
        this.ballX - this.ballRadius <= this.paddleX + this.paddleWidth
      ) {
        const hitNorm =
          (this.ballX - (this.paddleX + this.paddleWidth / 2)) /
          (this.paddleWidth / 2);
        const clampedNorm = Math.max(-0.95, Math.min(0.95, hitNorm));
        const maxAngle = (Math.PI * 62) / 180;
        const bounceAngle = clampedNorm * maxAngle;

        this.ballY = this.paddleY - this.ballRadius;
        this.ballVX = Math.sin(bounceAngle) * this.ballSpeed + this.paddleVelX * 1.4;
        this.ballVY = -Math.cos(bounceAngle) * this.ballSpeed;
        // Re-normalize speed cleanly
        const mag = Math.hypot(this.ballVX, this.ballVY) || 1;
        this.ballVX = (this.ballVX / mag) * this.ballSpeed;
        this.ballVY = (this.ballVY / mag) * this.ballSpeed;
        this.combo = 0;
        gameSounds.brickPaddle();
      }

      // Brick collisions
      for (const brick of this.bricks) {
        if (!brick.alive) continue;
        const closestX = Math.max(brick.x, Math.min(this.ballX, brick.x + brick.width));
        const closestY = Math.max(brick.y, Math.min(this.ballY, brick.y + brick.height));
        const dx = this.ballX - closestX;
        const dy = this.ballY - closestY;

        if (dx * dx + dy * dy <= this.ballRadius * this.ballRadius) {
          brick.alive = false;
          this.combo += 1;
          this.score += brick.points * (this.combo > 2 ? 2 : 1);

          // Spawn 4 small shatter particles matching brick color
          const pColor = BRICK_PALETTE[brick.color].bottom;
          for (let k = 0; k < 4; k++) {
            this.particles.push({
              x: brick.x + brick.width / 2,
              y: brick.y + brick.height / 2,
              vx: (Math.random() - 0.5) * 140,
              vy: -40 - Math.random() * 80,
              color: pColor,
              life: 0.24,
            });
          }

          // Classic Breakout speed-up on reaching top red/orange rows
          if (!this.topRowBoosted && brick.row <= 1) {
            this.topRowBoosted = true;
            this.ballSpeed = Math.min(340, this.ballSpeed + 18);
          }

          // Reflect along the shallower penetration axis
          const overlapLeft = this.ballX + this.ballRadius - brick.x;
          const overlapRight = brick.x + brick.width - (this.ballX - this.ballRadius);
          const overlapTop = this.ballY + this.ballRadius - brick.y;
          const overlapBottom = brick.y + brick.height - (this.ballY - this.ballRadius);
          const minOverlapX = Math.min(overlapLeft, overlapRight);
          const minOverlapY = Math.min(overlapTop, overlapBottom);

          if (minOverlapX < minOverlapY) {
            this.ballVX = -this.ballVX;
          } else {
            this.ballVY = -this.ballVY;
          }

          gameSounds.brickHit(brick.row, this.combo);

          // Check level clear
          if (this.bricks.every((b) => !b.alive)) {
            this.level += 1;
            this.ballSpeed = Math.min(340, this.ballSpeed + 16);
            this.topRowBoosted = false;
            this.paddleWidth = Math.max(44, this.paddleWidth - 3);
            gameSounds.brickLevelClear();
            this.setupBricks();
            this.resetBallAndPaddle();
            this.phase = "waiting";
            return;
          }
          break;
        }
      }
    }
  }

  private render(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.save();
    ctx.scale(this.scaleX, this.scaleY);

    // Classic iPod Brick sky gradient
    const bg = ctx.createLinearGradient(0, 20, 0, BASE.HEIGHT);
    bg.addColorStop(0, "#4ea8f5");
    bg.addColorStop(1, "#9bd2ff");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, BASE.WIDTH, BASE.HEIGHT);

    // iPod-native top HUD bar (20px)
    const hud = ctx.createLinearGradient(0, 0, 0, 20);
    hud.addColorStop(0, "#feffff");
    hud.addColorStop(1, "#b8bec4");
    ctx.fillStyle = hud;
    ctx.fillRect(0, 0, BASE.WIDTH, 20);
    ctx.fillStyle = "#7995a3";
    ctx.fillRect(0, 19, BASE.WIDTH, 1);

    ctx.fillStyle = "#111111";
    ctx.font = '600 11px -apple-system, "Helvetica Neue", Arial, sans-serif';
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(`Score: ${this.score}`, 8, 10.5);

    ctx.textAlign = "center";
    ctx.fillText(`Lvl ${this.level}`, BASE.WIDTH / 2, 10.5);

    // Lives dots on right
    for (let i = 0; i < this.lives; i++) {
      ctx.beginPath();
      ctx.arc(BASE.WIDTH - 12 - i * 11, 10, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = "#2076eb";
      ctx.fill();
    }

    // Bricks
    for (const brick of this.bricks) {
      if (!brick.alive) continue;
      const palette = BRICK_PALETTE[brick.color];
      const grad = ctx.createLinearGradient(0, brick.y, 0, brick.y + brick.height);
      grad.addColorStop(0, palette.top);
      grad.addColorStop(1, palette.bottom);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(brick.x, brick.y, brick.width, brick.height, 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.22)";
      ctx.lineWidth = 0.75;
      ctx.stroke();
    }

    // Shatter particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / 0.24);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1;

    // Paddle
    const pGrad = ctx.createLinearGradient(
      0,
      this.paddleY,
      0,
      this.paddleY + this.paddleHeight
    );
    pGrad.addColorStop(0, "#eceef0");
    pGrad.addColorStop(0.5, "#6b727a");
    pGrad.addColorStop(1, "#444a52");
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.roundRect(this.paddleX, this.paddleY, this.paddleWidth, this.paddleHeight, 4);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Ball
    const bGrad = ctx.createRadialGradient(
      this.ballX - 1.5,
      this.ballY - 1.5,
      0.5,
      this.ballX,
      this.ballY,
      this.ballRadius
    );
    bGrad.addColorStop(0, "#ffffff");
    bGrad.addColorStop(0.4, "#c5cbd2");
    bGrad.addColorStop(1, "#4a5158");
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(this.ballX, this.ballY, this.ballRadius, 0, Math.PI * 2);
    ctx.fill();

    // Waiting prompt (iPod pill)
    if (this.phase === "waiting") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.beginPath();
      ctx.roundRect(BASE.WIDTH / 2 - 96, BASE.HEIGHT / 2 + 12, 192, 24, 5);
      ctx.fill();
      ctx.strokeStyle = "#8f96a0";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#111111";
      ctx.font = '600 11px -apple-system, "Helvetica Neue", Arial, sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("Press Center or Tap to Launch", BASE.WIDTH / 2, BASE.HEIGHT / 2 + 24.5);
    }

    // 6th-gen iPod Classic Pause / Game Over Dialog
    if (this.phase === "paused" || this.phase === "gameOver") {
      this.renderIpodDialog(ctx);
    }

    ctx.restore();
  }

  private renderIpodDialog(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
    ctx.fillRect(0, 20, BASE.WIDTH, BASE.HEIGHT - 20);

    const dialogW = 190;
    const rowH = 22;
    const headerH = 20;
    const infoH = 42;
    const dialogH = headerH + infoH + this.activeMenuItems.length * rowH;
    const dx = (BASE.WIDTH - dialogW) / 2;
    const dy = (BASE.HEIGHT - dialogH) / 2 + 6;

    // Card + clip contents to rounded corners so last selection row never overlaps corners
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(dx, dy, dialogW, dialogH, 6);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.clip();

    // Silver header
    const hdr = ctx.createLinearGradient(0, dy, 0, dy + headerH);
    hdr.addColorStop(0, "#feffff");
    hdr.addColorStop(1, "#b1b6b9");
    ctx.fillStyle = hdr;
    ctx.fillRect(dx, dy, dialogW, headerH);
    ctx.fillStyle = "#7995a3";
    ctx.fillRect(dx, dy + headerH - 1, dialogW, 1);

    ctx.fillStyle = "#111111";
    ctx.font = '700 11px -apple-system, "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      this.phase === "paused" ? "Brick Paused" : "Game Over",
      dx + dialogW / 2,
      dy + headerH / 2
    );

    // Info text
    ctx.fillStyle = "#222222";
    ctx.font = '500 11px -apple-system, "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(
      `Score: ${this.score}  •  Best: ${this.highScore}`,
      dx + dialogW / 2,
      dy + headerH + infoH / 2
    );

    // Rows
    this.activeMenuItems.forEach((item, idx) => {
      const ry = dy + headerH + infoH + idx * rowH;
      const selected = idx === this.selectedMenuIndex;
      if (selected) {
        const sel = ctx.createLinearGradient(0, ry, 0, ry + rowH);
        sel.addColorStop(0, "#52a8fa");
        sel.addColorStop(1, "#2076eb");
        ctx.fillStyle = sel;
        ctx.fillRect(dx, ry, dialogW, rowH);
      } else {
        ctx.fillStyle = "#e0e3e7";
        ctx.fillRect(dx, ry, dialogW, 1);
      }

      ctx.fillStyle = selected ? "#ffffff" : "#111111";
      ctx.font = '600 11.5px -apple-system, "Helvetica Neue", Arial, sans-serif';
      const label =
        item === "resume"
          ? "Resume"
          : item === "newGame"
            ? "New Game"
            : "Quit";
      ctx.fillText(label, dx + dialogW / 2, ry + rowH / 2);
    });

    ctx.restore();

    // Crisp outer border on top
    ctx.beginPath();
    ctx.roundRect(dx, dy, dialogW, dialogH, 6);
    ctx.strokeStyle = "#8f96a0";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

export default Game;
