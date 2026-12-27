import confetti from "canvas-confetti";

// Sounds are synthesised, so there are no audio files. Every card reveal must sound the same,
// otherwise the table can hear who the imposter is.
let ctx: AudioContext | null = null;
let muted = false;
export const setMuted = (m: boolean) => { muted = m; };

function tone(freq: number, dur: number, { type = "triangle" as OscillatorType, at = 0, vol = 0.12, to = freq } = {}) {
  if (muted) return;
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch { /* no audio available */ }
}

export const buzz = (p: number | number[]) => { if (!muted) navigator.vibrate?.(p); };

export const sfx = {
  tap: () => tone(520, 0.06),
  peek: () => { tone(300, 0.18, { to: 720 }); buzz(20); },
  tick: () => tone(900, 0.04, { type: "square", vol: 0.05 }),
  stamp: () => { tone(160, 0.2, { type: "square", to: 60 }); buzz(40); },
  ok: () => { tone(660, 0.1, { vol: 0.2 }); tone(990, 0.2, { at: 0.09, vol: 0.2 }); buzz(60); },
  no: () => { tone(300, 0.22, { type: "sawtooth", vol: 0.08 }); tone(210, 0.25, { type: "sawtooth", at: 0.1, vol: 0.08 }); buzz([30, 40, 30]); },
  drum: () => tone(110, 0.09, { type: "sine", vol: 0.25, to: 70 }),
  win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, { at: i * 0.11 })); buzz([40, 60, 40]); },
  lose: () => { [330, 294, 247, 165].forEach((f, i) => tone(f, 0.35, { type: "sawtooth", at: i * 0.16, vol: 0.07 })); buzz(300); },
};

export function celebrate() {
  const base = { spread: 75, ticks: 220, disableForReducedMotion: true, colors: ["#ff3d7f", "#2ce5c4", "#ffc145", "#f6eedc"] };
  confetti({ ...base, particleCount: 90, origin: { x: 0.15, y: 0.7 }, angle: 60 });
  confetti({ ...base, particleCount: 90, origin: { x: 0.85, y: 0.7 }, angle: 120 });
}
