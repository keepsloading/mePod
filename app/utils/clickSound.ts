let audioContext: AudioContext | null = null;
let clickBuffer: AudioBuffer | null = null;
let pressBuffer: AudioBuffer | null = null;
let bufferLoadPromise: Promise<void> | null = null;
let htmlAudioFallback: HTMLAudioElement | null = null;
let noiseBuffer: AudioBuffer | null = null;
let lastTickMs = -Infinity;
let unlockListenersAttached = false;

export type ClickSoundKind = "tick" | "press";

const CLICK_SOUND_URL = "/sounds/ipod_click.wav?v=4";
const PRESS_SOUND_URL = "/sounds/ipod_press.wav?v=5";

const getAudioContext = (): AudioContext | null => {
  if (typeof window === "undefined") return null;
  if (!audioContext) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      audioContext = new AudioCtx();
    }
  }
  return audioContext;
};

const loadClickBuffer = async (): Promise<void> => {
  const ctx = getAudioContext();
  if (!ctx || (clickBuffer && pressBuffer)) return;

  if (!bufferLoadPromise) {
    bufferLoadPromise = Promise.all([
      fetch(CLICK_SOUND_URL)
        .then((res) => res.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data))
        .then((decoded) => {
          clickBuffer = decoded;
        }),
      fetch(PRESS_SOUND_URL)
        .then((res) => res.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data))
        .then((decoded) => {
          pressBuffer = decoded;
        }),
    ])
      .then(() => {})
      .catch(() => {
        bufferLoadPromise = null;
      });
  }

  await bufferLoadPromise;
};

export const unlockClickAudio = (): void => {
  if (typeof window === "undefined") return;
  const ctx = getAudioContext();
  if (ctx && ctx.state === "suspended") {
    void ctx.resume();
  }
  void loadClickBuffer();
};

export const preloadClickSound = (): void => {
  if (typeof window === "undefined") return;
  void loadClickBuffer();
  if (!unlockListenersAttached) {
    unlockListenersAttached = true;
    const events = ["pointerup", "touchend", "click", "keydown"] as const;
    const handleUnlock = () => {
      unlockClickAudio();
      if (audioContext?.state === "running") {
        for (const ev of events) {
          window.removeEventListener(ev, handleUnlock, true);
        }
      }
    };
    for (const ev of events) {
      window.addEventListener(ev, handleUnlock, {
        capture: true,
        passive: true,
      });
    }
  }
};

const playSynthClick = (ctx: AudioContext, kind: ClickSoundKind): void => {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(kind === "press" ? 950 : 1450, now);
  osc.frequency.exponentialRampToValueAtTime(
    kind === "press" ? 280 : 420,
    now + (kind === "press" ? 0.018 : 0.01)
  );
  gain.gain.setValueAtTime(kind === "press" ? 0.22 : 0.14, now);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    now + (kind === "press" ? 0.02 : 0.012)
  );
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + (kind === "press" ? 0.022 : 0.014));
};

export const playClickSound = (kind: ClickSoundKind = "tick"): void => {
  if (typeof window === "undefined") return;

  const ctx = getAudioContext();
  if (ctx) {
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    const nowMs =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    if (kind === "tick") {
      if (nowMs - lastTickMs < 16) return;
      lastTickMs = nowMs;
    }

    const buffer = kind === "press" ? (pressBuffer ?? clickBuffer) : clickBuffer;
    if (buffer) {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      if (kind === "tick") {
        source.playbackRate.value = 0.97 + Math.random() * 0.06;
      } else {
        source.playbackRate.value = 0.985 + Math.random() * 0.03;
      }
      const gain = ctx.createGain();
      gain.gain.value = kind === "press" ? 0.88 : 0.56;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);
      return;
    }
    playSynthClick(ctx, kind);
    void loadClickBuffer();
    return;
  }

  if (!htmlAudioFallback) {
    htmlAudioFallback = new Audio(CLICK_SOUND_URL);
    htmlAudioFallback.volume = 0.68;
  }
  const clone = htmlAudioFallback.cloneNode(true) as HTMLAudioElement;
  clone.volume = 0.68;
  void clone.play().catch(() => {});
};

const getNoiseBuffer = (ctx: AudioContext): AudioBuffer => {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.6);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Slightly warm pink-ish noise for natural air/surface acoustics
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.4));
  }
  noiseBuffer = buffer;
  return buffer;
};

/**
 * Synthesizes a realistic 3-stage physical sound of flipping an iPod Classic body:
 * 1) Finger lift & pivot transient
 * 2) Mid-air rotational air displacement
 * 3) Weighted aluminum/stainless-steel chassis settle
 */
export const playFlipSound = (
  direction: "toBack" | "toFront" = "toBack"
): void => {
  if (typeof window === "undefined") return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    void ctx.resume();
  }

  const now = ctx.currentTime;
  const noise = getNoiseBuffer(ctx);
  const isToBack = direction === "toBack";

  // 1. Finger lift / pivot contact transient (0.00s - 0.05s)
  const liftNoise = ctx.createBufferSource();
  liftNoise.buffer = noise;
  const liftFilter = ctx.createBiquadFilter();
  liftFilter.type = "bandpass";
  liftFilter.frequency.setValueAtTime(1600, now);
  liftFilter.Q.setValueAtTime(2.2, now);
  const liftGain = ctx.createGain();
  liftGain.gain.setValueAtTime(0.001, now);
  liftGain.gain.linearRampToValueAtTime(0.06, now + 0.004);
  liftGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
  liftNoise.connect(liftFilter);
  liftFilter.connect(liftGain);
  liftGain.connect(ctx.destination);
  liftNoise.start(now);
  liftNoise.stop(now + 0.045);

  const liftThud = ctx.createOscillator();
  const liftThudGain = ctx.createGain();
  liftThud.type = "triangle";
  liftThud.frequency.setValueAtTime(145, now);
  liftThud.frequency.exponentialRampToValueAtTime(72, now + 0.04);
  liftThudGain.gain.setValueAtTime(0.001, now);
  liftThudGain.gain.linearRampToValueAtTime(0.055, now + 0.005);
  liftThudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
  liftThud.connect(liftThudGain);
  liftThudGain.connect(ctx.destination);
  liftThud.start(now);
  liftThud.stop(now + 0.05);

  // 2. Mid-air rotational whoosh synced with 3D turn (0.03s - 0.36s)
  const whoosh = ctx.createBufferSource();
  whoosh.buffer = noise;
  const whooshFilter = ctx.createBiquadFilter();
  whooshFilter.type = "bandpass";
  whooshFilter.Q.setValueAtTime(1.15, now + 0.03);
  whooshFilter.frequency.setValueAtTime(260, now + 0.03);
  whooshFilter.frequency.exponentialRampToValueAtTime(580, now + 0.16);
  whooshFilter.frequency.exponentialRampToValueAtTime(300, now + 0.35);
  const whooshGain = ctx.createGain();
  whooshGain.gain.setValueAtTime(0.001, now + 0.03);
  whooshGain.gain.linearRampToValueAtTime(0.045, now + 0.14);
  whooshGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
  whoosh.connect(whooshFilter);
  whooshFilter.connect(whooshGain);
  whooshGain.connect(ctx.destination);
  whoosh.start(now + 0.03);
  whoosh.stop(now + 0.37);

  // 3. Weighted chassis settle & metallic resonance (0.31s - 0.45s)
  const landAt = now + 0.31;

  const landThump = ctx.createOscillator();
  const landThumpGain = ctx.createGain();
  landThump.type = "sine";
  landThump.frequency.setValueAtTime(108, landAt);
  landThump.frequency.exponentialRampToValueAtTime(52, landAt + 0.085);
  landThumpGain.gain.setValueAtTime(0.001, landAt);
  landThumpGain.gain.linearRampToValueAtTime(0.095, landAt + 0.008);
  landThumpGain.gain.exponentialRampToValueAtTime(0.001, landAt + 0.095);
  landThump.connect(landThumpGain);
  landThumpGain.connect(ctx.destination);
  landThump.start(landAt);
  landThump.stop(landAt + 0.11);

  // Subtle stainless-steel (back) vs aluminum/acrylic (front) chassis micro-ring
  const chassisRing = ctx.createOscillator();
  const chassisRingGain = ctx.createGain();
  chassisRing.type = "sine";
  chassisRing.frequency.setValueAtTime(isToBack ? 1040 : 840, landAt);
  chassisRing.frequency.exponentialRampToValueAtTime(
    isToBack ? 960 : 780,
    landAt + 0.055
  );
  chassisRingGain.gain.setValueAtTime(0.001, landAt);
  chassisRingGain.gain.linearRampToValueAtTime(0.022, landAt + 0.004);
  chassisRingGain.gain.exponentialRampToValueAtTime(0.001, landAt + 0.06);
  chassisRing.connect(chassisRingGain);
  chassisRingGain.connect(ctx.destination);
  chassisRing.start(landAt);
  chassisRing.stop(landAt + 0.065);

  // Crisp surface-contact settle tick
  const landTick = ctx.createBufferSource();
  landTick.buffer = noise;
  const landTickFilter = ctx.createBiquadFilter();
  landTickFilter.type = "bandpass";
  landTickFilter.frequency.setValueAtTime(isToBack ? 2250 : 1850, landAt);
  landTickFilter.Q.setValueAtTime(2.6, landAt);
  const landTickGain = ctx.createGain();
  landTickGain.gain.setValueAtTime(0.001, landAt);
  landTickGain.gain.linearRampToValueAtTime(0.055, landAt + 0.003);
  landTickGain.gain.exponentialRampToValueAtTime(0.001, landAt + 0.028);
  landTick.connect(landTickFilter);
  landTickFilter.connect(landTickGain);
  landTickGain.connect(ctx.destination);
  landTick.start(landAt);
  landTick.stop(landAt + 0.035);
};
