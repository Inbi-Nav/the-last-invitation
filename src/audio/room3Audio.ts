import type { Stage } from "./room2Audio";

function ring(stage: Stage, type: OscillatorType, f: number, peak: number, length: number, at: number) {
  const o = stage.ctx.createOscillator(), g = stage.ctx.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  o.connect(g).connect(stage.out);
  o.start(at);
  o.stop(at + length + 0.05);
}

export function mazeScore(stage: Stage) {
  const { ctx, out, noise, keep, every } = stage;

  const drone = ctx.createGain(), low = ctx.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 320;
  drone.gain.setValueAtTime(0.0001, ctx.currentTime);
  drone.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 3);
  low.connect(drone).connect(out);
  [41.2, 43.7, 61.7].forEach((f) => {
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = f;
    o.connect(low);
    o.start();
    keep(o);
  });

  const wind = ctx.createBufferSource(), band = ctx.createBiquadFilter(), air = ctx.createGain();
  const sway = ctx.createOscillator(), depth = ctx.createGain();
  wind.buffer = noise;
  wind.loop = true;
  band.type = "bandpass";
  band.frequency.value = 700;
  band.Q.value = 7;
  sway.frequency.value = 0.09;
  depth.gain.value = 360;
  sway.connect(depth).connect(band.frequency);
  air.gain.value = 0.09;
  wind.connect(band).connect(air).connect(out);
  wind.start();
  sway.start();
  keep(drone, low, wind, band, air, sway, depth);

  every(1.5, 1.5, () => {
    const t = ctx.currentTime;
    ring(stage, "sine", 52, 0.22, 0.18, t);
    ring(stage, "sine", 46, 0.16, 0.2, t + 0.28);
  });

  const tune = [659.3, 622.3, 659.3, 523.3, 587.3, 493.9, 440, 466.2];
  every(11, 18, () => {
    let t = ctx.currentTime + 0.1;
    for (const f of tune) {
      if (Math.random() > 0.15) ring(stage, "triangle", f * (0.985 + Math.random() * 0.02), 0.035, 1.1, t);
      t += 0.34 + Math.random() * 0.08;
    }
  });

  every(9, 17, () => {
    const name = ["laugh_far", "laugh_far", "chain"][Math.floor(Math.random() * 3)];
    stage.play(name, { bus: "amb", gain: 0.6, pan: Math.random() * 1.8 - 0.9, rate: 0.82 });
  });
}
