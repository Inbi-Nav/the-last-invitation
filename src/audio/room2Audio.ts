import { ROOM2_VOICES } from "../game/room2/samples";
import type { SampleHandle, SampleOptions } from "./SoundEngine";

export interface Stage {
  ctx: AudioContext;
  out: GainNode;
  noise: AudioBuffer;
  keep: (...nodes: AudioNode[]) => void;
  every: (min: number, max: number, fn: () => void) => void;
  play: (name: string, options: SampleOptions) => SampleHandle | null;
}

function note(
  stage: Stage,
  type: OscillatorType,
  from: number,
  to: number,
  peak: number,
  attack: number,
  length: number,
  at = stage.ctx.currentTime,
) {
  const { ctx, out } = stage;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + length);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + length + 0.05);
}

export function chaseScore(stage: Stage) {
  const { ctx, out, keep, every } = stage;

  const choir = ctx.createGain();
  choir.gain.setValueAtTime(0.0001, ctx.currentTime);
  choir.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 2);
  const formants = [640, 1050].map((f) => {
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = f;
    filter.Q.value = 5;
    filter.connect(choir);
    return filter;
  });
  choir.connect(out);
  [110, 116.5, 164.8, 233.1].forEach((f, i) => {
    const o = ctx.createOscillator(), vibrato = ctx.createOscillator(), depth = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.value = f;
    vibrato.frequency.value = 3.8 + i * 0.45;
    depth.gain.value = f * 0.012;
    vibrato.connect(depth).connect(o.frequency);
    formants.forEach((filter) => o.connect(filter));
    o.start();
    vibrato.start();
    keep(o, vibrato);
  });
  keep(choir);

  const bass = [55, 55, 58.3, 55, 55, 65.4, 58.3, 51.9];
  let beat = 0;
  every(0.43, 0.43, () => {
    const step = beat++;
    note(stage, "sine", 95, 38, 0.2, 0.008, 0.2);
    const f = bass[Math.floor(step / 2) % bass.length];
    note(stage, "triangle", f * 2, f * 2, step % 2 ? 0.045 : 0.08, 0.02, 0.38);
  });

  every(9, 15, () => {
    const f = 500 + Math.random() * 300;
    note(stage, "sine", f, f * (Math.random() < 0.5 ? 0.6 : 1.5), 0.045, 0.9, 2.8);
  });

  let busyUntil = 0, previous = "";
  every(3.5, 7, () => {
    if (ctx.currentTime < busyUntil) return;
    const pool = ROOM2_VOICES.filter((n) => n !== previous);
    const name = pool[Math.floor(Math.random() * pool.length)];
    previous = name;
    const handle = stage.play(name, {
      bus: "amb",
      gain: name.includes("scream") ? 0.45 : 0.75,
      pan: Math.random() * 1.6 - 0.8,
    });
    busyUntil = ctx.currentTime + (handle?.duration ?? 0) + 0.5;
  });

  every(17, 28, () => {
    if (ctx.currentTime < busyUntil) return;
    const t = ctx.currentTime;
    note(stage, "sawtooth", 90, 700, 0.05, 1.1, 1.2, t);
    [311, 330, 466, 494].forEach((f) => note(stage, "square", f, f * 0.97, 0.035, 0.01, 0.9, t + 1.2));
    busyUntil = t + 2.4;
  });
}

export function calmScore(stage: Stage) {
  const { ctx, every } = stage;
  const chords = [
    [130.8, 261.6, 329.6, 392],
    [110, 220, 329.6, 440], 
    [87.3, 261.6, 349.2, 440],
    [98, 246.9, 293.7, 392], 
  ];
  const chimes = [523.3, 587.3, 659.3, 784, 880];
  let bar = 0;
  const play = () => {
    const chord = chords[bar++ % chords.length];
    const t = ctx.currentTime + 0.05;
    chord.forEach((f) => note(stage, "sine", f, f, 0.06, 1.4, 5.6, t));
    chord.slice(1).forEach((f) => note(stage, "triangle", f * 1.002, f * 1.002, 0.015, 2, 5.4, t));
    for (let i = 0; i < 4; i++) {
      const f = chimes[(bar * 2 + i * 3) % chimes.length];
      note(stage, "sine", f, f, 0.04, 0.02, 2.2, t + 0.6 + i * 1.05);
    }
  };
  const first = window.setTimeout(play, 500);
  every(4.6, 4.6, play);
  return () => window.clearTimeout(first);
}
