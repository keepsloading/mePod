import { gameSounds } from "@/utils/gameSound";

type Dir = "up" | "down" | "left" | "right";
type GamePhase = "ready" | "playing" | "paused" | "dying" | "gameOver";
type MenuOption = "resume" | "newGame" | "quit";

const HIGH_SCORE_KEY = "mepod_pacman_high_score";

const BASE = {
  WIDTH: 340,
  HEIGHT: 240,
};

// 19 cols x 15 rows: # = wall, . = pellet, o = power pellet, ' ' = empty, G = ghost house
const MAZE_TEMPLATE = [
  "###################",
  "#o.......#.......o#",
  "#.##.###.#.###.##.#",
  "#.................#",
  "#.##.#.#####.#.##.#",
  "#....#.......#....#",
  "####.### # ###.####",
  "   #.#  GGG  #.#   ",
  "####.# ## ## #.####",
  "#........ ........#",
  "#.##.###.#.###.##.#",
  "#o.#.....P.....#.o#",
  "##.#.#.#####.#.#.##",
  "#....#...#...#....#",
  "###################",
];

const COLS = MAZE_TEMPLATE[0].length; // 19
const ROWS = MAZE_TEMPLATE.length; // 15
const TILE = 14;
const MAZE_OFFSET_X = Math.floor((BASE.WIDTH - COLS * TILE) / 2); // 37
const MAZE_OFFSET_Y = 25;

const DIR_VEC: Record<Dir, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

const OPPOSITE_DIR: Record<Dir, Dir> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

const CW_ORDER: Dir[] = ["up", "right", "down", "left"];

interface Ghost {
  name: string;
  color: string;
  col: number;
  row: number;
  nextCol: number;
  nextRow: number;
  t: number;
  dir: Dir;
  homeCol: number;
  homeRow: number;
  scatterCol: number;
  scatterRow: number;
  frightened: boolean;
  eaten: boolean;
}

class Game {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private scaleX = 1;
  private scaleY = 1;

  private maze: string[][] = [];
  private pelletsRemaining = 0;
  private score = 0;
  private highScore = 0;
  private lives = 3;
  private level = 1;
  private phase: GamePhase = "ready";

  private pacCol = 9;
  private pacRow = 11;
  private pacNextCol = 8;
  private pacNextRow = 11;
  private pacT = 0;
  private pacMoving = true;
  private pacDir: Dir = "left";
  private nextDir: Dir = "left";
  private mouthPhase = 0;

  private ghosts: Ghost[] = [];
  private modeTimer = 0;
  private isScatterMode = true;
  private frightenedTimer = 0;
  private ghostCombo = 0;
  private dyingTimer = 0;

  private activeMenuItems: MenuOption[] = [];
  private selectedMenuIndex = 0;

  private touchStart: { x: number; y: number } | null = null;
  private lastWheelTurnAt = 0;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private onExit: () => void;

  constructor(width: number, height: number, onExit: () => void) {
    this.scaleX = width / BASE.WIDTH;
    this.scaleY = height / BASE.HEIGHT;
    this.onExit = onExit;
    try {
      const saved = localStorage.getItem(HIGH_SCORE_KEY);
      if (saved) this.highScore = Number(saved) || 0;
    } catch {
      // ignore
    }
  }

  public init(): void {
    this.canvas = document.getElementById(
      "pacManCanvas"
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
    this.scaleX = width / BASE.WIDTH;
    this.scaleY = height / BASE.HEIGHT;
  }

  private resetGame(): void {
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    this.loadMaze();
    this.resetActors();
    this.phase = "ready";
  }

  private loadMaze(): void {
    this.pelletsRemaining = 0;
    this.maze = MAZE_TEMPLATE.map((row) =>
      row.split("").map((ch) => {
        if (ch === "." || ch === "o") this.pelletsRemaining += 1;
        return ch;
      })
    );
  }

  private resetActors(): void {
    this.pacCol = 9;
    this.pacRow = 11;
    this.pacNextCol = 8;
    this.pacNextRow = 11;
    this.pacT = 0;
    this.pacMoving = true;
    this.pacDir = "left";
    this.nextDir = "left";
    this.frightenedTimer = 0;
    this.modeTimer = 0;
    this.isScatterMode = true;
    this.ghostCombo = 0;

    this.ghosts = [
      {
        name: "Blinky",
        color: "#ff3b30",
        col: 9,
        row: 5,
        nextCol: 8,
        nextRow: 5,
        t: 0,
        dir: "left",
        homeCol: 9,
        homeRow: 7,
        scatterCol: COLS - 2,
        scatterRow: 1,
        frightened: false,
        eaten: false,
      },
      {
        name: "Pinky",
        color: "#ff9ad5",
        col: 8,
        row: 7,
        nextCol: 9,
        nextRow: 7,
        t: 0,
        dir: "right",
        homeCol: 8,
        homeRow: 7,
        scatterCol: 1,
        scatterRow: 1,
        frightened: false,
        eaten: false,
      },
      {
        name: "Inky",
        color: "#39e5ff",
        col: 9,
        row: 7,
        nextCol: 9,
        nextRow: 6,
        t: 0,
        dir: "up",
        homeCol: 9,
        homeRow: 7,
        scatterCol: COLS - 2,
        scatterRow: ROWS - 2,
        frightened: false,
        eaten: false,
      },
      {
        name: "Clyde",
        color: "#ffb847",
        col: 10,
        row: 7,
        nextCol: 9,
        nextRow: 7,
        t: 0,
        dir: "left",
        homeCol: 10,
        homeRow: 7,
        scatterCol: 1,
        scatterRow: ROWS - 2,
        frightened: false,
        eaten: false,
      },
    ];
  }

  private startPlay(): void {
    if (this.phase === "ready") {
      this.phase = "playing";
      gameSounds.pacmanStart();
    }
  }

  private isWall(col: number, row: number, isGhost = false): boolean {
    if (row < 0 || row >= ROWS) return true;
    // Allow horizontal tunnel wrap
    if (col < 0 || col >= COLS) return row !== 7;
    const cell = this.maze[row][col];
    if (cell === "#") return true;
    if (!isGhost && cell === "G") return true;
    return false;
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

  private setDirection(dir: Dir): void {
    this.nextDir = dir;
    if (this.phase === "ready") {
      this.startPlay();
    }
    // Instant 180° reversal mid-tile (authentic arcade Pac-Man feel)
    if (
      this.pacMoving &&
      dir === OPPOSITE_DIR[this.pacDir] &&
      (this.pacCol !== this.pacNextCol || this.pacRow !== this.pacNextRow)
    ) {
      const oldCol = this.pacCol;
      const oldRow = this.pacRow;
      this.pacCol = this.pacNextCol;
      this.pacRow = this.pacNextRow;
      this.pacNextCol = oldCol;
      this.pacNextRow = oldRow;
      this.pacT = Math.max(0, Math.min(0.999, 1 - this.pacT));
      this.pacDir = dir;
    }
  }

  private turnClockwise(step: 1 | -1): void {
    const now = performance.now();
    // Prevent a fast wheel flick from double-turning
    if (now - this.lastWheelTurnAt < 160) return;
    this.lastWheelTurnAt = now;

    const idx = CW_ORDER.indexOf(this.pacDir);
    const preferred = CW_ORDER[(idx + step + 4) % 4];
    const alternate = CW_ORDER[(idx - step + 4) % 4];

    // If stopped at a wall, only pick a direction that is open right now
    if (!this.pacMoving) {
      for (const candidate of [preferred, alternate, OPPOSITE_DIR[this.pacDir]]) {
        const dv = DIR_VEC[candidate];
        if (!this.isWall(this.pacCol + dv.dx, this.pacRow + dv.dy, false)) {
          this.setDirection(candidate);
          return;
        }
      }
      return;
    }

    const aheadCol = this.wrapCol(this.pacCol + DIR_VEC[this.pacDir].dx);
    const aheadRow = this.pacRow + DIR_VEC[this.pacDir].dy;

    const isOpenNowOrAhead = (dir: Dir) => {
      const dv = DIR_VEC[dir];
      const openNow = !this.isWall(this.pacCol + dv.dx, this.pacRow + dv.dy, false);
      const openAhead =
        !this.isWall(aheadCol, aheadRow, false) &&
        !this.isWall(aheadCol + dv.dx, aheadRow + dv.dy, false);
      return openNow || openAhead;
    };

    if (isOpenNowOrAhead(preferred)) {
      this.setDirection(preferred);
      return;
    }
    if (isOpenNowOrAhead(alternate)) {
      this.setDirection(alternate);
      return;
    }

    // Buffer the preferred 90-degree turn for the upcoming intersection
    this.setDirection(preferred);
  }

  private handleForwardScroll = () => {
    if (this.phase === "paused" || this.phase === "gameOver") {
      if (this.selectedMenuIndex < this.activeMenuItems.length - 1) {
        this.selectedMenuIndex++;
      }
      return;
    }
    this.turnClockwise(1);
  };

  private handleBackwardScroll = () => {
    if (this.phase === "paused" || this.phase === "gameOver") {
      if (this.selectedMenuIndex > 0) {
        this.selectedMenuIndex--;
      }
      return;
    }
    this.turnClockwise(-1);
  };

  private handleCenterClick = () => {
    if (this.phase === "ready") {
      this.startPlay();
    } else if (this.phase === "paused" || this.phase === "gameOver") {
      this.executeMenuOption();
    } else if (this.phase === "playing") {
      this.setDirection("up");
    }
  };

  private handleBackClick = () => {
    if (this.phase === "playing" || this.phase === "ready") {
      this.setDirection("left");
    }
  };

  private handleForwardClick = () => {
    if (this.phase === "playing" || this.phase === "ready") {
      this.setDirection("right");
    }
  };

  private handlePlayPauseClick = () => {
    if (this.phase === "playing" || this.phase === "ready") {
      this.setDirection("down");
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
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
      if (this.phase === "paused" || this.phase === "gameOver") {
        if (this.selectedMenuIndex > 0) this.selectedMenuIndex--;
      } else {
        this.setDirection("up");
      }
    } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
      if (this.phase === "paused" || this.phase === "gameOver") {
        if (this.selectedMenuIndex < this.activeMenuItems.length - 1) {
          this.selectedMenuIndex++;
        }
      } else {
        this.setDirection("down");
      }
    } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      this.setDirection("left");
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      this.setDirection("right");
    } else if (e.key === " " || e.key === "Enter") {
      if (this.phase === "ready") this.startPlay();
      else if (this.phase === "paused" || this.phase === "gameOver") {
        this.executeMenuOption();
      }
    } else if (e.key === "Escape") {
      this.handleMenuClick();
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
    this.touchStart = { x: e.clientX, y: e.clientY };
    if (this.phase === "ready") {
      this.startPlay();
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (!this.touchStart) return;
    const dx = e.clientX - this.touchStart.x;
    const dy = e.clientY - this.touchStart.y;
    this.touchStart = null;
    if (Math.hypot(dx, dy) < 14) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.setDirection(dx > 0 ? "right" : "left");
    } else {
      this.setDirection(dy > 0 ? "down" : "up");
    }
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

  private attachEvents(): void {
    window.addEventListener("forwardscroll", this.handleForwardScroll);
    window.addEventListener("backwardscroll", this.handleBackwardScroll);
    window.addEventListener("centerclick", this.handleCenterClick);
    window.addEventListener("backwardclick", this.handleBackClick);
    window.addEventListener("forwardclick", this.handleForwardClick);
    window.addEventListener("playpauseclick", this.handlePlayPauseClick);
    window.addEventListener("menuclick", this.handleMenuClick);
    window.addEventListener("keydown", this.handleKeyDown);
    this.canvas?.addEventListener("pointerdown", this.handlePointerDown);
    window.addEventListener("pointerup", this.handlePointerUp);
  }

  private detachEvents(): void {
    window.removeEventListener("forwardscroll", this.handleForwardScroll);
    window.removeEventListener("backwardscroll", this.handleBackwardScroll);
    window.removeEventListener("centerclick", this.handleCenterClick);
    window.removeEventListener("backwardclick", this.handleBackClick);
    window.removeEventListener("forwardclick", this.handleForwardClick);
    window.removeEventListener("playpauseclick", this.handlePlayPauseClick);
    window.removeEventListener("menuclick", this.handleMenuClick);
    window.removeEventListener("keydown", this.handleKeyDown);
    this.canvas?.removeEventListener("pointerdown", this.handlePointerDown);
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
    if (this.phase === "paused" || this.phase === "gameOver" || this.phase === "ready") {
      return;
    }

    if (this.phase === "dying") {
      this.dyingTimer -= dt;
      if (this.dyingTimer <= 0) {
        if (this.lives <= 0) {
          this.openGameOverMenu();
        } else {
          this.resetActors();
          this.phase = "ready";
        }
      }
      return;
    }

    this.mouthPhase += dt * (this.pacMoving ? 15 : 4);

    // Scatter (7s) / Chase (20s) arcade wave timer
    if (this.frightenedTimer > 0) {
      this.frightenedTimer = Math.max(0, this.frightenedTimer - dt);
      if (this.frightenedTimer === 0) {
        for (const g of this.ghosts) g.frightened = false;
      }
    } else {
      this.modeTimer += dt;
      const limit = this.isScatterMode ? 7 : 20;
      if (this.modeTimer >= limit) {
        this.modeTimer = 0;
        this.isScatterMode = !this.isScatterMode;
        for (const g of this.ghosts) {
          if (!g.eaten) {
            const oldC = g.col;
            const oldR = g.row;
            g.col = g.nextCol;
            g.row = g.nextRow;
            g.nextCol = oldC;
            g.nextRow = oldR;
            g.t = Math.max(0, 1 - g.t);
            g.dir = OPPOSITE_DIR[g.dir];
          }
        }
      }
    }

    // Move Pac-Man smoothly in tile units
    const pacSpeed = 5.1 + Math.min(1.5, (this.level - 1) * 0.22);
    this.movePacMan(pacSpeed * dt);

    // Eat pellets on current tile
    const col = this.pacCol;
    const row = this.pacRow;
    if (row >= 0 && row < ROWS && col >= 0 && col < COLS) {
      const cell = this.maze[row][col];
      if (cell === "." || cell === "o") {
        this.maze[row][col] = " ";
        this.pelletsRemaining -= 1;
        if (cell === "o") {
          this.score += 50;
          this.frightenedTimer = Math.max(4.5, 7.5 - (this.level - 1) * 0.4);
          this.ghostCombo = 0;
          for (const g of this.ghosts) {
            if (!g.eaten) {
              g.frightened = true;
              const oldC = g.col;
              const oldR = g.row;
              g.col = g.nextCol;
              g.row = g.nextRow;
              g.nextCol = oldC;
              g.nextRow = oldR;
              g.t = Math.max(0, 1 - g.t);
              g.dir = OPPOSITE_DIR[g.dir];
            }
          }
          gameSounds.pacmanPower();
        } else {
          this.score += 10;
          gameSounds.pacmanWaka();
        }

        if (this.pelletsRemaining <= 0) {
          this.level += 1;
          gameSounds.gameWin();
          this.loadMaze();
          this.resetActors();
          this.phase = "ready";
          return;
        }
      }
    }

    const pacPosX = this.pacCol + (this.pacNextCol - this.pacCol) * this.pacT;
    const pacPosY = this.pacRow + (this.pacNextRow - this.pacRow) * this.pacT;

    // Move ghosts
    const baseGhostSpeed = 3.85 + Math.min(1.5, (this.level - 1) * 0.22);
    for (const ghost of this.ghosts) {
      const gSpeed = ghost.eaten
        ? 9.0
        : ghost.frightened
          ? baseGhostSpeed * 0.62
          : baseGhostSpeed;
      this.moveGhost(ghost, gSpeed * dt);

      const gx = ghost.col + (ghost.nextCol - ghost.col) * ghost.t;
      const gy = ghost.row + (ghost.nextRow - ghost.row) * ghost.t;

      // Check collision with Pac-Man
      if (Math.hypot(gx - pacPosX, gy - pacPosY) < 0.62) {
        if (ghost.eaten) continue;
        if (ghost.frightened) {
          ghost.eaten = true;
          ghost.frightened = false;
          this.ghostCombo += 1;
          this.score += 200 * Math.pow(2, this.ghostCombo - 1);
          gameSounds.pacmanEatGhost();
        } else {
          this.lives -= 1;
          this.phase = "dying";
          this.dyingTimer = 0.85;
          gameSounds.pacmanDeath();
          return;
        }
      }
    }
  }

  private wrapCol(c: number): number {
    if (c < 0) return COLS - 1;
    if (c >= COLS) return 0;
    return c;
  }

  private movePacMan(step: number): void {
    if (!this.pacMoving) {
      const nv = DIR_VEC[this.nextDir];
      if (!this.isWall(this.pacCol + nv.dx, this.pacRow + nv.dy, false)) {
        this.pacDir = this.nextDir;
        this.pacNextCol = this.wrapCol(this.pacCol + nv.dx);
        this.pacNextRow = this.pacRow + nv.dy;
        this.pacMoving = true;
      } else {
        const cv = DIR_VEC[this.pacDir];
        if (!this.isWall(this.pacCol + cv.dx, this.pacRow + cv.dy, false)) {
          this.pacNextCol = this.wrapCol(this.pacCol + cv.dx);
          this.pacNextRow = this.pacRow + cv.dy;
          this.pacMoving = true;
        }
      }
      if (!this.pacMoving) return;
    }

    this.pacT += step;
    while (this.pacT >= 1) {
      this.pacCol = this.pacNextCol;
      this.pacRow = this.pacNextRow;
      this.pacT -= 1;

      const nv = DIR_VEC[this.nextDir];
      if (!this.isWall(this.pacCol + nv.dx, this.pacRow + nv.dy, false)) {
        this.pacDir = this.nextDir;
        this.pacNextCol = this.wrapCol(this.pacCol + nv.dx);
        this.pacNextRow = this.pacRow + nv.dy;
      } else {
        const cv = DIR_VEC[this.pacDir];
        if (!this.isWall(this.pacCol + cv.dx, this.pacRow + cv.dy, false)) {
          this.pacNextCol = this.wrapCol(this.pacCol + cv.dx);
          this.pacNextRow = this.pacRow + cv.dy;
        } else {
          this.pacNextCol = this.pacCol;
          this.pacNextRow = this.pacRow;
          this.pacT = 0;
          this.pacMoving = false;
          break;
        }
      }
    }
  }

  private getGhostTarget(ghost: Ghost): { x: number; y: number } {
    if (ghost.eaten) {
      return { x: ghost.homeCol, y: ghost.homeRow };
    }
    if (this.isScatterMode) {
      return { x: ghost.scatterCol, y: ghost.scatterRow };
    }
    const px = this.pacCol;
    const py = this.pacRow;
    const pv = DIR_VEC[this.pacDir];

    if (ghost.name === "Pinky") {
      return { x: px + pv.dx * 4, y: py + pv.dy * 4 };
    }
    if (ghost.name === "Inky") {
      return { x: px + pv.dx * 2, y: py + pv.dy * 2 };
    }
    if (ghost.name === "Clyde") {
      const dist = Math.hypot(ghost.col - px, ghost.row - py);
      return dist > 5 ? { x: px, y: py } : { x: 1, y: ROWS - 2 };
    }
    return { x: px, y: py };
  }

  private moveGhost(ghost: Ghost, step: number): void {
    ghost.t += step;
    while (ghost.t >= 1) {
      ghost.col = ghost.nextCol;
      ghost.row = ghost.nextRow;
      ghost.t -= 1;

      if (ghost.eaten && ghost.col === ghost.homeCol && ghost.row === ghost.homeRow) {
        ghost.eaten = false;
        ghost.frightened = false;
      }

      const target = this.getGhostTarget(ghost);
      const candidates: Dir[] = (["up", "left", "down", "right"] as Dir[]).filter(
        (d) => {
          if (d === OPPOSITE_DIR[ghost.dir]) return false;
          const dv = DIR_VEC[d];
          return !this.isWall(ghost.col + dv.dx, ghost.row + dv.dy, true);
        }
      );

      if (candidates.length > 0) {
        if (ghost.frightened) {
          ghost.dir = candidates[Math.floor(Math.random() * candidates.length)];
        } else {
          candidates.sort((a, b) => {
            const da = DIR_VEC[a];
            const db = DIR_VEC[b];
            const distA = Math.hypot(
              ghost.col + da.dx - target.x,
              ghost.row + da.dy - target.y
            );
            const distB = Math.hypot(
              ghost.col + db.dx - target.x,
              ghost.row + db.dy - target.y
            );
            return distA - distB;
          });
          // Add controlled per-ghost unpredictability at intersections so ghosts split & flank
          const detourChance =
            ghost.eaten
              ? 0
              : ghost.name === "Blinky"
                ? 0.18
                : ghost.name === "Clyde"
                  ? 0.42
                  : 0.28;
          if (candidates.length > 1 && Math.random() < detourChance) {
            ghost.dir =
              candidates[1 + Math.floor(Math.random() * (candidates.length - 1))];
          } else {
            ghost.dir = candidates[0];
          }
        }
      } else {
        const rev = OPPOSITE_DIR[ghost.dir];
        const rv = DIR_VEC[rev];
        if (!this.isWall(ghost.col + rv.dx, ghost.row + rv.dy, true)) {
          ghost.dir = rev;
        }
      }

      const nv = DIR_VEC[ghost.dir];
      ghost.nextCol = this.wrapCol(ghost.col + nv.dx);
      ghost.nextRow = ghost.row + nv.dy;
    }
  }

  private render(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.save();
    ctx.scale(this.scaleX, this.scaleY);

    // Classic dark arcade background
    ctx.fillStyle = "#080b14";
    ctx.fillRect(0, 0, BASE.WIDTH, BASE.HEIGHT);

    // 20px iPod silver HUD bar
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

    // Mini Pac-Man life icons
    for (let i = 0; i < this.lives; i++) {
      const lx = BASE.WIDTH - 13 - i * 13;
      ctx.fillStyle = "#ffcc00";
      ctx.beginPath();
      ctx.moveTo(lx, 10);
      ctx.arc(lx, 10, 4.5, 0.35, Math.PI * 2 - 0.35);
      ctx.closePath();
      ctx.fill();
    }

    // Maze walls & pellets
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = this.maze[r][c];
        const px = MAZE_OFFSET_X + c * TILE;
        const py = MAZE_OFFSET_Y + r * TILE;

        if (cell === "#") {
          ctx.fillStyle = "#1d4ed8";
          ctx.beginPath();
          ctx.roundRect(px + 1, py + 1, TILE - 2, TILE - 2, 2.5);
          ctx.fill();
          ctx.strokeStyle = "#60a5fa";
          ctx.lineWidth = 0.7;
          ctx.stroke();
        } else if (cell === ".") {
          ctx.fillStyle = "#fde68a";
          ctx.beginPath();
          ctx.arc(px + TILE / 2, py + TILE / 2, 1.6, 0, Math.PI * 2);
          ctx.fill();
        } else if (cell === "o") {
          const pulse = 3.2 + Math.sin(performance.now() / 160) * 0.6;
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.arc(px + TILE / 2, py + TILE / 2, pulse, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Draw Pac-Man
    const pacRenderX =
      Math.abs(this.pacNextCol - this.pacCol) > 1
        ? this.pacCol
        : this.pacCol + (this.pacNextCol - this.pacCol) * this.pacT;
    const pacRenderY = this.pacRow + (this.pacNextRow - this.pacRow) * this.pacT;
    const pmX = MAZE_OFFSET_X + (pacRenderX + 0.5) * TILE;
    const pmY = MAZE_OFFSET_Y + (pacRenderY + 0.5) * TILE;
    const angleOffset =
      this.pacDir === "right"
        ? 0
        : this.pacDir === "down"
          ? Math.PI / 2
          : this.pacDir === "left"
            ? Math.PI
            : -Math.PI / 2;
    const mouth =
      this.phase === "dying"
        ? Math.min(Math.PI, (1 - this.dyingTimer / 0.85) * Math.PI)
        : 0.15 + Math.abs(Math.sin(this.mouthPhase)) * 0.45;

    ctx.fillStyle = "#ffd60a";
    ctx.beginPath();
    ctx.moveTo(pmX, pmY);
    ctx.arc(
      pmX,
      pmY,
      TILE * 0.44,
      angleOffset + mouth,
      angleOffset + Math.PI * 2 - mouth
    );
    ctx.closePath();
    ctx.fill();

    // Draw Ghosts
    for (const g of this.ghosts) {
      const gRenderX =
        Math.abs(g.nextCol - g.col) > 1
          ? g.col
          : g.col + (g.nextCol - g.col) * g.t;
      const gRenderY = g.row + (g.nextRow - g.row) * g.t;
      const gx = MAZE_OFFSET_X + (gRenderX + 0.5) * TILE;
      const gy = MAZE_OFFSET_Y + (gRenderY + 0.5) * TILE;
      const r = TILE * 0.43;

      if (!g.eaten) {
        const flashWhite =
          g.frightened &&
          this.frightenedTimer < 2.0 &&
          Math.floor(this.frightenedTimer * 8) % 2 === 0;
        ctx.fillStyle = g.frightened
          ? flashWhite
            ? "#ffffff"
            : "#2563eb"
          : g.color;

        ctx.beginPath();
        ctx.arc(gx, gy - 1, r, Math.PI, 0);
        ctx.lineTo(gx + r, gy + r - 1);
        ctx.lineTo(gx + r * 0.35, gy + r - 3);
        ctx.lineTo(gx, gy + r - 1);
        ctx.lineTo(gx - r * 0.35, gy + r - 3);
        ctx.lineTo(gx - r, gy + r - 1);
        ctx.closePath();
        ctx.fill();
      }

      // Eyes
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(gx - 2.1, gy - 1.5, 1.7, 0, Math.PI * 2);
      ctx.arc(gx + 2.1, gy - 1.5, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = g.frightened && !g.eaten ? "#fca5a5" : "#111827";
      ctx.beginPath();
      ctx.arc(gx - 2.1, gy - 1.5, 0.9, 0, Math.PI * 2);
      ctx.arc(gx + 2.1, gy - 1.5, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.phase === "ready") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.beginPath();
      ctx.roundRect(BASE.WIDTH / 2 - 96, BASE.HEIGHT / 2 + 16, 192, 22, 5);
      ctx.fill();
      ctx.strokeStyle = "#8f96a0";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#111111";
      ctx.font = '600 10.5px -apple-system, "Helvetica Neue", Arial, sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(
        "Wheel / Arrows / Swipe to Start",
        BASE.WIDTH / 2,
        BASE.HEIGHT / 2 + 27.5
      );
    }

    if (this.phase === "paused" || this.phase === "gameOver") {
      this.renderIpodDialog(ctx);
    }

    ctx.restore();
  }

  private renderIpodDialog(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.fillRect(0, 20, BASE.WIDTH, BASE.HEIGHT - 20);

    const dialogW = 190;
    const rowH = 22;
    const headerH = 20;
    const infoH = 42;
    const dialogH = headerH + infoH + this.activeMenuItems.length * rowH;
    const dx = (BASE.WIDTH - dialogW) / 2;
    const dy = (BASE.HEIGHT - dialogH) / 2 + 6;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(dx, dy, dialogW, dialogH, 6);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.clip();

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
      this.phase === "paused" ? "Pac-Man Paused" : "Game Over",
      dx + dialogW / 2,
      dy + headerH / 2
    );

    ctx.fillStyle = "#222222";
    ctx.font = '500 11px -apple-system, "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(
      `Score: ${this.score}  •  Best: ${this.highScore}`,
      dx + dialogW / 2,
      dy + headerH + infoH / 2
    );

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

    ctx.beginPath();
    ctx.roundRect(dx, dy, dialogW, dialogH, 6);
    ctx.strokeStyle = "#8f96a0";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

export default Game;
