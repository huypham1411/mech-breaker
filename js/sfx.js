/** Small synthesised sound set. Nothing is sampled. */
let ctx = null, master = null, noise = null;
export let muted = false;
export function setMuted(v) { muted = v; if (master) master.gain.value = v ? 0 : 0.22; }
export function wakeAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.22;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume();
}
function tone(type, f0, f1, t, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain(), n = ctx.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(f0, n);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), n + t);
  g.gain.setValueAtTime(vol, n);
  g.gain.exponentialRampToValueAtTime(0.001, n + t);
  o.connect(g).connect(master);
  o.start(n);
  o.stop(n + t);
}
function hiss(f0, f1, t, vol, q = 0.8) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), n = ctx.currentTime;
  s.buffer = noise;
  f.type = "bandpass";
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, n);
  f.frequency.exponentialRampToValueAtTime(f1, n + t);
  g.gain.setValueAtTime(vol, n);
  g.gain.exponentialRampToValueAtTime(0.001, n + t);
  s.connect(f).connect(g).connect(master);
  s.start(n);
  s.stop(n + t);
}
const SOUNDS = {
  beam: () => { tone("sawtooth", 1500, 220, 0.18, 0.35); hiss(4000, 900, 0.12, 0.2); },
  gatling: () => hiss(1800, 500, 0.06, 0.4),
  wave: () => { tone("sine", 900, 180, 0.3, 0.4); hiss(3000, 700, 0.25, 0.3); },
  slash: () => hiss(5200, 900, 0.16, 0.6, 1.6),
  hit: () => { hiss(1500, 220, 0.12, 0.6); tone("square", 180, 60, 0.1, 0.25); },
  block: () => tone("triangle", 1300, 700, 0.14, 0.5),
  dash: () => hiss(500, 2400, 0.28, 0.45),
  missile: () => hiss(700, 2600, 0.4, 0.4),
  cannon: () => { tone("sine", 190, 34, 0.35, 0.9); hiss(900, 120, 0.3, 0.7); },
  break: () => { hiss(2600, 150, 0.4, 0.9); tone("square", 300, 40, 0.35, 0.35); },
  boom: () => { hiss(900, 60, 0.6, 1); tone("sine", 120, 28, 0.55, 0.9); },
  pickup: () => { tone("sine", 660, 990, 0.12, 0.4); setTimeout(() => ctx && tone("sine", 990, 1480, 0.16, 0.35), 90); },
  burst: () => { tone("sawtooth", 120, 900, 0.55, 0.4); hiss(400, 4000, 0.5, 0.4); },
};
export function play(name) {
  if (ctx && !muted && ctx.state === "running") SOUNDS[name]?.();
}
