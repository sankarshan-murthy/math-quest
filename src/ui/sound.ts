// Tiny synthesized sound effects (no audio files needed).
import { getStore } from '../store';

let ctx: AudioContext | null = null;

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.12) {
  if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
  const t0 = ctx.currentTime + start;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function play(fn: () => void) {
  if (!getStore().sound) return;
  try {
    fn();
  } catch {
    /* audio not available */
  }
}

export const sfx = {
  correct: () => play(() => [523, 659, 784].forEach((f, i) => tone(f, i * 0.07, 0.25, 'triangle'))),
  combo: () => play(() => [659, 784, 988, 1319].forEach((f, i) => tone(f, i * 0.06, 0.25, 'triangle'))),
  wrong: () => play(() => [220, 196].forEach((f, i) => tone(f, i * 0.12, 0.25, 'sawtooth', 0.05))),
  levelUp: () => play(() => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.08, 0.35, 'square', 0.06))),
  click: () => play(() => tone(880, 0, 0.05, 'sine', 0.05)),
  hint: () => play(() => [740, 988].forEach((f, i) => tone(f, i * 0.08, 0.2, 'sine', 0.08))),
};
