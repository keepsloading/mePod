/**
 * Crisp Web Audio retro/piezo sound effects for iPod Classic games
 * (Brick, Solitaire, and Pac-Man).
 */

let gameAudioCtx: AudioContext | null = null;
let wakaToggle = false;

const getGameAudioContext = (): AudioContext | null => {
  if (typeof window === "undefined") return null;
  if (!gameAudioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      gameAudioCtx = new AudioCtx();
    }
  }
  if (gameAudioCtx && gameAudioCtx.state === "suspended") {
    void gameAudioCtx.resume().catch(() => {});
  }
  return gameAudioCtx;
};

const playTone = (
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  type: OscillatorType = "square",
  peakGain = 0.08,
  delaySec = 0
): void => {
  const ctx = getGameAudioContext();
  if (!ctx) return;

  const startAt = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(40, freqStart), startAt);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, freqEnd),
      startAt + durationSec
    );
  }

  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(peakGain, startAt + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + durationSec + 0.01);
};

export const gameSounds = {
  // Brick sounds
  brickPaddle: () => playTone(480, 540, 0.045, "square", 0.07),
  brickWall: () => playTone(310, 260, 0.035, "triangle", 0.06),
  brickHit: (row = 0, combo = 1) => {
    const base = 520 + (4 - Math.min(4, row)) * 85 + Math.min(combo, 6) * 30;
    playTone(base, base * 1.18, 0.065, "square", 0.075);
  },
  brickLifeLost: () => {
    playTone(380, 220, 0.14, "sawtooth", 0.075, 0);
    playTone(220, 120, 0.18, "sawtooth", 0.075, 0.13);
  },
  brickLevelClear: () => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) =>
      playTone(f, f, 0.09, "square", 0.07, idx * 0.075)
    );
  },

  // Solitaire sounds
  cardSelect: () => playTone(620, 740, 0.03, "triangle", 0.055),
  cardPlace: () => playTone(420, 280, 0.045, "triangle", 0.07),
  cardDraw: () => playTone(520, 390, 0.035, "sine", 0.06),
  cardFoundation: (rank = 1) => {
    const freq = 520 + rank * 38;
    playTone(freq, freq * 1.12, 0.07, "triangle", 0.075);
  },
  cardInvalid: () => playTone(190, 150, 0.07, "square", 0.05),
  gameWin: () => {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) =>
      playTone(f, f, 0.11, "triangle", 0.08, idx * 0.08)
    );
  },
  gameOver: () => {
    [392, 349.23, 311.13, 261.63].forEach((f, idx) =>
      playTone(f, f * 0.94, 0.14, "sawtooth", 0.065, idx * 0.12)
    );
  },

  // Pac-Man sounds
  pacmanStart: () => {
    [523.25, 659.25, 783.99, 659.25, 1046.5].forEach((f, idx) =>
      playTone(f, f, 0.08, "square", 0.06, idx * 0.08)
    );
  },
  pacmanWaka: () => {
    wakaToggle = !wakaToggle;
    if (wakaToggle) {
      playTone(320, 520, 0.055, "triangle", 0.06);
    } else {
      playTone(520, 320, 0.055, "triangle", 0.06);
    }
  },
  pacmanPower: () => {
    playTone(440, 880, 0.12, "square", 0.07, 0);
    playTone(660, 1180, 0.14, "square", 0.06, 0.08);
  },
  pacmanEatGhost: () => {
    playTone(380, 1180, 0.16, "sawtooth", 0.08);
  },
  pacmanDeath: () => {
    [680, 590, 500, 420, 340, 260, 180].forEach((f, idx) =>
      playTone(f, f * 0.88, 0.08, "sawtooth", 0.065, idx * 0.07)
    );
  },
};
