import { calmScore, chaseScore, type Stage } from "./room2Audio";
import { mazeScore } from "./room3Audio";
type Ambience =
  | "none" | "exterior" | "interior" | "lobby" | "room1" | "room2" | "room3" | "victory";

export interface SampleHandle {
  duration: number;
  stop(fade?: number): void;
}
export interface SampleOptions {
  gain?: number;
  bus?: "sfx" | "amb";
  pan?: number;
  rate?: number;
}

const MUTE_KEY = "tli-muted";
const VOL_KEY = "tli-volumes";

export interface Volumes { master: number; music: number; sfx: number }
const DEFAULT_VOLUMES: Volumes = { master: 1, music: 1, sfx: 1 };
const BASE = { master: 0.9, music: 0.55, sfx: 0.8 };

function loadVolumes(): Volumes {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(VOL_KEY) : null;
    if (!raw) return { ...DEFAULT_VOLUMES };
    const v = JSON.parse(raw) as Partial<Volumes>;
    const clamp = (n: unknown, d: number) => (typeof n === "number" && n >= 0 && n <= 1 ? n : d);
    return { master: clamp(v.master, 1), music: clamp(v.music, 1), sfx: clamp(v.sfx, 1) };
  } catch {
    return { ...DEFAULT_VOLUMES };
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfx: GainNode | null = null;
  private amb: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private ambienceNodes: AudioNode[] = [];
  private timers: number[] = [];
  private current: Ambience = "none";
  private wanted: Ambience = "none";
  private listeners = new Set<(m: boolean) => void>();
  private volListeners = new Set<(v: Volumes) => void>();
  private samples = new Map<string, AudioBuffer>();
  private loading = new Map<string, Promise<void>>();
  private roomBus: GainNode | null = null;
  private ambientSample: SampleHandle | null = null;
  private duckedUntil = 0;
  private calm = false;
  private cancelScore: (() => void) | null = null;
  private motor: { low: OscillatorNode; high: OscillatorNode; filter: BiquadFilterNode; gain: GainNode } | null = null;
  volumes: Volumes = loadVolumes();
  muted = typeof localStorage !== "undefined" && localStorage.getItem(MUTE_KEY) === "1";

  get unlocked() { return this.ctx !== null && this.ctx.state === "running"; }

  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : BASE.master * this.volumes.master;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp).connect(this.ctx.destination);
      this.sfx = this.ctx.createGain();
      this.sfx.gain.value = BASE.sfx * this.volumes.sfx;
      this.sfx.connect(this.master);
      this.amb = this.ctx.createGain();
      this.amb.gain.value = BASE.music * this.volumes.music;
      this.amb.connect(this.master);
      const len = this.ctx.sampleRate * 3;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    if (this.wanted !== this.current) this.setAmbience(this.wanted);
  }

  setMuted(m: boolean) {
    this.muted = m;
    localStorage.setItem(MUTE_KEY, m ? "1" : "0");
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(m ? 0 : BASE.master * this.volumes.master, this.ctx.currentTime, 0.1);
    this.listeners.forEach((l) => l(m));
  }
  onMute(l: (m: boolean) => void) { this.listeners.add(l); return () => { this.listeners.delete(l); }; }

  setVolume(kind: keyof Volumes, value: number) {
    this.volumes = { ...this.volumes, [kind]: Math.min(1, Math.max(0, value)) };
    try { localStorage.setItem(VOL_KEY, JSON.stringify(this.volumes)); } catch { }
    if (this.ctx && this.master && this.sfx && this.amb) {
      const t = this.ctx.currentTime;
      if (!this.muted) this.master.gain.setTargetAtTime(BASE.master * this.volumes.master, t, 0.05);
      this.sfx.gain.setTargetAtTime(BASE.sfx * this.volumes.sfx, t, 0.05);
      this.amb.gain.setTargetAtTime(BASE.music * this.volumes.music, t, 0.05);
    }
    this.volListeners.forEach((l) => l(this.volumes));
  }
  onVolumes(l: (v: Volumes) => void) { this.volListeners.add(l); return () => { this.volListeners.delete(l); }; }

  private noiseSrc(loop = false) {
    const s = this.ctx!.createBufferSource();
    s.buffer = this.noise;
    s.loop = loop;
    s.loopStart = Math.random() * 2;
    return s;
  }
  private env(g: GainNode, t: number, peak: number, attack: number, decay: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  private ready() { return this.ctx !== null && this.ctx.state === "running"; }

  hover() {
    if (!this.ready()) return;
    const c = this.ctx!, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(1320, t);
    o.frequency.exponentialRampToValueAtTime(1760, t + 0.08);
    this.env(g, t, 0.05, 0.005, 0.18);
    o.connect(g).connect(this.sfx!);
    o.start(t); o.stop(t + 0.25);
  }

  click() {
    if (!this.ready()) return;
    const c = this.ctx!, t = c.currentTime;
    const n = this.noiseSrc(), bp = c.createBiquadFilter(), g = c.createGain();
    bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 3;
    this.env(g, t, 0.5, 0.002, 0.09);
    n.connect(bp).connect(g).connect(this.sfx!);
    n.start(t); n.stop(t + 0.15);
    [660, 990, 1485].forEach((f, i) => {
      const o = c.createOscillator(), og = c.createGain();
      o.frequency.value = f;
      this.env(og, t, 0.06 / (i + 1), 0.003, 0.5);
      o.connect(og).connect(this.sfx!);
      o.start(t); o.stop(t + 0.6);
    });
  }

  startSting() {
    if (!this.ready()) return;
    const c = this.ctx!, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(32, t + 2.2);
    this.env(g, t, 0.9, 0.02, 2.4);
    o.connect(g).connect(this.sfx!);
    o.start(t); o.stop(t + 2.6);
    this.bell(t + 0.05, 196);
    this.creak(t + 0.6);
  }

  bell(t: number, base: number) {
    const c = this.ctx!;
    [1, 2.0, 2.4, 3.0, 4.2, 5.4].forEach((r, i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = base * r;
      this.env(g, t, 0.18 / (i + 1), 0.004, 4 - i * 0.5);
      o.connect(g).connect(this.sfx!);
      o.start(t); o.stop(t + 4.2);
    });
  }

  stairsCreak(ascending: boolean) {
    if (!this.ready()) return;
  
    const ctx = this.ctx!;
    const t = ctx.currentTime;
  
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
  
    oscillator.type = "sawtooth";
  
    oscillator.frequency.setValueAtTime(
      ascending ? 115 : 90,
      t
    );
  
    oscillator.frequency.exponentialRampToValueAtTime(
      ascending ? 65 : 45,
      t + 0.35
    );
  
    filter.type = "lowpass";
    filter.frequency.value = 650;
  
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfx!);
  
    oscillator.start(t);
    oscillator.stop(t + 0.42);
  }
  
  doorLocked() {
    if (!this.ready()) return;
  
    const ctx = this.ctx!;
    const t = ctx.currentTime;
  
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
  
    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(170, t);
    oscillator.frequency.exponentialRampToValueAtTime(
      95,
      t + 0.12
    );
  
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.18, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  
    oscillator.connect(gain);
    gain.connect(this.sfx!);
  
    oscillator.start(t);
    oscillator.stop(t + 0.2);
  }

  doorCreak() { if (this.ready()) this.creak(this.ctx!.currentTime); }

  creak(t: number) {
    const c = this.ctx!;
    const o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain();
    const bp = c.createBiquadFilter(), g = c.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(140, t);
    o.frequency.linearRampToValueAtTime(95, t + 1.4);
    lfo.frequency.value = 28; lg.gain.value = 40;
    lfo.connect(lg).connect(o.frequency);
    bp.type = "bandpass"; bp.frequency.value = 1100; bp.Q.value = 6;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + 1.5);
    o.connect(bp).connect(g).connect(this.sfx!);
    o.start(t); lfo.start(t); o.stop(t + 1.6); lfo.stop(t + 1.6);
  }


  thunder(delay = 0.4) {
    if (!this.ready()) return;
    const c = this.ctx!, t = c.currentTime;
    const n1 = this.noiseSrc(), hp = c.createBiquadFilter(), g1 = c.createGain();
    hp.type = "highpass"; hp.frequency.value = 1800;
    this.env(g1, t, 0.35, 0.002, 0.25);
    n1.connect(hp).connect(g1).connect(this.sfx!);
    n1.start(t); n1.stop(t + 0.3);
    const s = t + delay;
    const n2 = this.noiseSrc(true), lp = c.createBiquadFilter(), g2 = c.createGain();
    lp.type = "lowpass"; lp.frequency.setValueAtTime(600, s); lp.frequency.exponentialRampToValueAtTime(90, s + 4);
    g2.gain.setValueAtTime(0.0001, s);
    g2.gain.exponentialRampToValueAtTime(1.0, s + 0.15);
    g2.gain.exponentialRampToValueAtTime(0.4, s + 0.9);
    g2.gain.exponentialRampToValueAtTime(0.7, s + 1.4);
    g2.gain.exponentialRampToValueAtTime(0.0001, s + 5);
    n2.connect(lp).connect(g2).connect(this.sfx!);
    n2.start(s); n2.stop(s + 5.2);
  }

  crow(t0?: number) {
    if (!this.ready()) return;
    const c = this.ctx!, t = t0 ?? c.currentTime;
    const pan = c.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8;
    pan.connect(this.amb!);
    const caws = 2 + Math.floor(Math.random() * 2);
    for (let k = 0; k < caws; k++) {
      const s = t + k * 0.42;
      const o = c.createOscillator(), o2 = c.createOscillator();
      const bp = c.createBiquadFilter(), g = c.createGain();
      o.type = "sawtooth"; o2.type = "square";
      const f = 520 + Math.random() * 80;
      o.frequency.setValueAtTime(f, s); o.frequency.linearRampToValueAtTime(f * 0.7, s + 0.28);
      o2.frequency.setValueAtTime(f * 1.01, s); o2.frequency.linearRampToValueAtTime(f * 0.69, s + 0.28);
      bp.type = "bandpass"; bp.frequency.value = 1400; bp.Q.value = 2.5;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.18, s + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.3);
      o.connect(bp); o2.connect(bp); bp.connect(g).connect(pan);
      o.start(s); o2.start(s); o.stop(s + 0.32); o2.stop(s + 0.32);
    }
  }

  flutter() {
    if (!this.ready()) return;
    const c = this.ctx!, t = c.currentTime;
    for (let i = 0; i < 14; i++) {
      const s = t + i * 0.07 + Math.random() * 0.03;
      const n = this.noiseSrc(), bp = c.createBiquadFilter(), g = c.createGain();
      bp.type = "bandpass"; bp.frequency.value = 500 + Math.random() * 400; bp.Q.value = 1;
      this.env(g, s, 0.12 * (1 - i / 16), 0.01, 0.06);
      n.connect(bp).connect(g).connect(this.amb!);
      n.start(s); n.stop(s + 0.1);
    }
  }

  owl() {
    if (!this.ready()) return;
    const c = this.ctx!, t = c.currentTime;
    [0, 0.55, 0.8].forEach((d, i) => {
      const s = t + d, o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(i === 0 ? 400 : 370, s);
      o.frequency.linearRampToValueAtTime(i === 0 ? 360 : 330, s + 0.35);
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.09, s + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, s + (i === 0 ? 0.45 : 0.3));
      o.connect(g).connect(this.amb!);
      o.start(s); o.stop(s + 0.5);
    });
  }


  private tone(type: OscillatorType, from: number, to: number, peak: number, length: number, delay = 0) {
    const c = this.ctx!, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    this.env(g, t, peak, 0.01, length);
    o.connect(g).connect(this.sfx!);
    o.start(t); o.stop(t + length + 0.05);
  }

  private burstNoise(type: BiquadFilterType, frequency: number, peak: number, length: number) {
    const c = this.ctx!, t = c.currentTime;
    const n = this.noiseSrc(), f = c.createBiquadFilter(), g = c.createGain();
    f.type = type; f.frequency.value = frequency;
    this.env(g, t, peak, 0.002, length);
    n.connect(f).connect(g).connect(this.sfx!);
    n.start(t); n.stop(t + length + 0.05);
  }

  balloonPop() {
    if (!this.ready()) return;
    this.burstNoise("highpass", 900, 0.8, 0.09);
    this.tone("triangle", 420, 60, 0.35, 0.12);
  }

  private cheerTimers: number[] = [];

  cheer() {
    if (!this.ready()) return;
    this.cheerStop();
    [[620, 0], [880, 150], [1250, 320], [760, 600]].forEach(([f, d]) =>
      this.cheerTimers.push(window.setTimeout(() => this.burstNoise("bandpass", f, 0.3, 2.4), d)),
    );
    for (let i = 0; i < 46; i++)
      this.cheerTimers.push(
        window.setTimeout(() => this.burstNoise("highpass", 2200 + Math.random() * 1800, 0.2, 0.05), 500 + Math.random() * 5000),
      );
    for (let i = 0; i < 5; i++)
      this.cheerTimers.push(window.setTimeout(() => this.balloonPop(), 200 + i * 450 + Math.random() * 200));
  }

  cheerStop() {
    this.cheerTimers.forEach((id) => window.clearTimeout(id));
    this.cheerTimers = [];
  }

  balloonInflate() {
    if (!this.ready()) return;
    this.tone("sawtooth", 180, 620, 0.07, 0.65);
  }

  balloonThrow() {
    if (!this.ready()) return;
    this.burstNoise("bandpass", 700, 0.35, 0.25);
    this.tone("square", 330, 210, 0.08, 0.16);
  }

  dart() {
    if (!this.ready()) return;
    this.burstNoise("bandpass", 3200, 0.16, 0.05);
  }

  playerHurt() {
    if (!this.ready()) return;
    this.tone("sine", 130, 40, 0.9, 0.4);
    this.tone("sawtooth", 220, 90, 0.18, 0.3);
  }

  gameOver() {
    if (!this.ready()) return;
    this.tone("sawtooth", 160, 35, 0.35, 2.4);
    this.bell(this.ctx!.currentTime + 0.2, 98);
  }


  preload(names: string[]) {
    return Promise.all(names.map((n) => this.loadSample(n)));
  }

  private loadSample(name: string): Promise<void> {
    const ctx = this.ctx;
    if (!ctx) return Promise.resolve(); 
    let pending = this.loading.get(name);
    if (!pending) {
    pending = fetch( `${import.meta.env.BASE_URL}audio/${name.includes("/") ? name : `room1/${name}`}.mp3`)        .then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.arrayBuffer();
    })
        .then((data) => ctx.decodeAudioData(data))
        .then((buffer) => {
          this.samples.set(name, buffer);
        })
        .catch((error: unknown) => {
          console.warn(`Sound "${name}" is unavailable`, error);
          this.loading.delete(name);
        });
      this.loading.set(name, pending);
    }
    return pending;
  }

  play(name: string, options: SampleOptions = {}): SampleHandle | null {
    if (!this.ready()) return null;
    const buffer = this.samples.get(name);
    if (!buffer) {
      void this.loadSample(name);
      return null;
    }
    const { gain = 1, bus = "sfx", pan = 0, rate = 1 } = options;
    const c = this.ctx!;
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const g = c.createGain();
    g.gain.value = gain;
    const p = c.createStereoPanner();
    p.pan.value = pan;
    const out = bus === "amb" ? (this.roomBus ?? this.amb!) : this.sfx!;
    source.connect(g).connect(p).connect(out);
    source.start();
    return {
      duration: buffer.duration / rate,
      stop: (fade = 0.08) => {
        const t = c.currentTime;
        g.gain.setTargetAtTime(0.0001, t, fade / 3);
        try { source.stop(t + fade); } catch {}
      },
    };
  }

  duck(seconds: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.duckedUntil = t + seconds;
    this.ambientSample?.stop(0.3);
    this.ambientSample = null;
    const g = this.roomBus?.gain;
    if (!g) return;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.4, t, 0.08);
    g.setTargetAtTime(1, t + seconds, 0.5);
  }

  setRoomCalm(calm: boolean) {
    this.calm = calm;
    if (calm) {
      this.ambientSample?.stop(0.2);
      this.ambientSample = null;
    }
  }

  private startRoom1() {
    const c = this.ctx!;
    this.calm = false;
    this.roomBus = c.createGain();
    this.roomBus.connect(this.amb!);
    const bus = this.roomBus;

    const droneGain = c.createGain(), lp = c.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 320;
    lp.connect(droneGain).connect(bus);
    [41.2, 43.9, 61.7, 87.3].forEach((f) => {
      const o = c.createOscillator();
      o.type = "sawtooth"; o.frequency.value = f;
      o.connect(lp); o.start(); this.keep(o);
    });
    this.fadeIn(droneGain, 0.075);
    const swell = c.createOscillator(), swellGain = c.createGain();
    swell.frequency.value = 0.09; swellGain.gain.value = 130;
    swell.connect(swellGain).connect(lp.frequency); swell.start();

    const wind = this.noiseSrc(true), bp = c.createBiquadFilter(), windGain = c.createGain();
    bp.type = "bandpass"; bp.frequency.value = 300; bp.Q.value = 5;
    const gust = c.createOscillator(), gustGain = c.createGain();
    gust.frequency.value = 0.06; gustGain.gain.value = 170;
    gust.connect(gustGain).connect(bp.frequency);
    wind.connect(bp).connect(windGain).connect(bus);
    wind.start(); gust.start();
    this.fadeIn(windGain, 0.22);
    this.keep(droneGain, lp, swell, swellGain, wind, bp, windGain, gust, gustGain, bus);

    this.every(1.8, 5, () => {
      const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      const f = 900 + Math.random() * 700;
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.05);
      this.env(g, t, 0.035, 0.002, 0.09);
      o.connect(g).connect(bus);
      o.start(t); o.stop(t + 0.12);
    });

    const events: Array<[string, number]> = [
      ["whisper1", 0.8], ["whisper2", 0.8], ["whisper3", 0.8],
      ["scream_far1", 0.6], ["scream_far2", 0.6], ["laugh_far", 0.6],
      ["knock", 0.65], ["chain", 0.7],
    ];
    let previous = "";
    this.every(6, 11, () => {
      if (c.currentTime < this.duckedUntil) return;
      const pool = events.filter(
        ([n]) => n !== previous && (!this.calm || n === "knock" || n === "chain"),
      );
      const [name, gain] = pool[Math.floor(Math.random() * pool.length)];
      previous = name;
      this.ambientSample = this.play(name, { bus: "amb", gain, pan: Math.random() * 1.6 - 0.8 });
    });
  }

  private startScore(score: (stage: Stage) => void | (() => void)) {
    const c = this.ctx!;
    const out = c.createGain();
    out.connect(this.amb!);
    this.roomBus = out;
    const cancel = score({
      ctx: c,
      out,
      noise: this.noise!,
      keep: (...nodes) => this.keep(...nodes),
      every: (min, max, fn) => this.every(min, max, fn),
      play: (name, options) => this.play(name, options),
    });
    this.cancelScore = cancel || null;
  }

  chestAppear() {
    if (!this.ready()) return;
    [233, 277, 349, 466].forEach((f, i) => this.tone("sine", f, f * 1.01, 0.12, 2.2, i * 0.22));
    this.burstNoise("bandpass", 500, 0.12, 1.4);
  }

  chestOpen() {
    if (!this.ready()) return;
    this.creak(this.ctx!.currentTime);
    [523, 659, 784, 1046].forEach((f, i) => this.tone("triangle", f, f, 0.12, 0.9, 0.5 + i * 0.12));
  }

  doorReveal() {
    if (!this.ready()) return;
    this.tone("sawtooth", 55, 110, 0.18, 1.8);
    this.burstNoise("lowpass", 400, 0.5, 1.6);
    this.bell(this.ctx!.currentTime + 1.2, 147);
  }

  pickup() {
    if (!this.ready()) return;
    this.tone("triangle", 660, 990, 0.18, 0.18);
    this.tone("sine", 1320, 1320, 0.1, 0.35, 0.1);
  }

  solved() {
    if (!this.ready()) return;
    [392, 494, 587, 784].forEach((f, i) => this.tone("sine", f, f, 0.16, 0.8, i * 0.1));
  }

  /** Short triumphant fanfare for finishing the drive: a rising arpeggio, then a held major chord. */
  victory() {
    if (!this.ready()) return;
    [262, 330, 392, 523].forEach((f, i) => this.tone("triangle", f, f, 0.14, 0.5, i * 0.14));
    [523, 659, 784, 1047].forEach((f) => this.tone("sine", f, f, 0.1, 2.4, 0.6));
    this.tone("sine", 131, 131, 0.16, 2.6, 0.6);
  }

  drink() {
    if (!this.ready()) return;
    [0, 0.14, 0.28].forEach((d, i) => this.tone("sine", 220 + i * 60, 420 + i * 80, 0.2, 0.12, d));
  }

  engine(speed: number | null, throttle = false) {
    if (speed === null || !this.ready()) {
      const motor = this.motor;
      if (!motor || !this.ctx) return;
      this.motor = null;
      const t = this.ctx.currentTime;
      motor.gain.gain.setTargetAtTime(0.0001, t, 0.05);
      motor.low.stop(t + 0.3);
      motor.high.stop(t + 0.3);
      return;
    }
    const c = this.ctx!;
    if (!this.motor) {
      const low = c.createOscillator(), high = c.createOscillator();
      const filter = c.createBiquadFilter(), gain = c.createGain();
      low.type = "sawtooth";
      high.type = "square";
      filter.type = "lowpass";
      gain.gain.value = 0.0001;
      low.connect(filter);
      high.connect(filter);
      filter.connect(gain).connect(this.sfx!);
      low.start();
      high.start();
      this.motor = { low, high, filter, gain };
    }
    const t = c.currentTime, { low, high, filter, gain } = this.motor;
    low.frequency.setTargetAtTime(38 + speed * 70, t, 0.1);
    high.frequency.setTargetAtTime(57.5 + speed * 105, t, 0.1);
    filter.frequency.setTargetAtTime(220 + speed * 650 + (throttle ? 200 : 0), t, 0.1);
    gain.gain.setTargetAtTime(0.035 + speed * 0.035 + (throttle ? 0.015 : 0), t, 0.1);
  }

  skid() {
    if (this.ready()) this.burstNoise("bandpass", 2400, 0.2, 0.4);
  }

  crash() {
    if (!this.ready()) return;
    this.burstNoise("lowpass", 900, 0.9, 0.35);
    this.burstNoise("highpass", 2500, 0.3, 0.2);
    this.tone("square", 120, 45, 0.3, 0.3);
  }

  thud() {
    if (!this.ready()) return;
    this.tone("sine", 90, 30, 0.6, 0.35);
    this.burstNoise("lowpass", 500, 0.5, 0.25);
  }

  fallWhistle() {
    if (this.ready()) this.tone("sine", 1400, 320, 0.12, 0.75);
  }

  ghostNear() {
    if (this.ready()) this.tone("sine", 380, 640, 0.09, 0.7);
  }

  ghostAttack() {
    this.play("room2/shriek", { bus: "amb", gain: 0.9 });
  }

  waveSting() {
    if (!this.ready()) return;
    this.tone("sawtooth", 98, 98, 0.16, 0.7);
    this.tone("sawtooth", 139, 139, 0.14, 0.7, 0.18);
  }

  soulBolt() {
    if (!this.ready()) return;
    this.tone("sawtooth", 880, 180, 0.12, 0.35);
    this.burstNoise("highpass", 2600, 0.16, 0.25);
  }
  spiritWard() {
    if (!this.ready()) return;
    [196, 294, 392].forEach((f, i) => this.tone("sine", f, f * 1.5, 0.13, 1.4, i * 0.07));
  }
  ghostSight() {
    if (!this.ready()) return;
    [740, 1108, 1480].forEach((f, i) => this.tone("triangle", f, f * 0.98, 0.07, 1.1, i * 0.12));
  }
  spikes() {
    if (!this.ready()) return;
    this.burstNoise("highpass", 4200, 0.18, 0.18);
    this.tone("square", 310, 90, 0.07, 0.16);
  }
  carDoor() {
    if (!this.ready()) return;
    this.burstNoise("lowpass", 700, 0.45, 0.12);
    this.tone("triangle", 190, 90, 0.2, 0.15);
  }

  setAmbience(a: Ambience) {
    this.wanted = a;
    if (!this.ctx || a === this.current) return;
    this.stopAmbience();
    this.current = a;
    if (a === "exterior") this.startExterior();
    if (a === "interior") this.startInterior();
    if (a === "lobby") this.startLobby();
    if (a === "room1") this.startRoom1();
    if (a === "room2") this.startScore(chaseScore);
    if (a === "victory") this.startScore(calmScore);
    if (a === "room3") this.startScore(mazeScore);
  }

  private keep(...n: AudioNode[]) { this.ambienceNodes.push(...n); }
  private every(min: number, max: number, fn: () => void) {
    const loop = () => {
      const id = window.setTimeout(() => { fn(); loop(); }, (min + Math.random() * (max - min)) * 1000);
      this.timers.push(id);
    };
    loop();
  }

  private fadeIn(g: GainNode, v: number) {
    const t = this.ctx!.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 2.5);
  }

  private drone(freqs: number[], vol: number) {
    const c = this.ctx!, g = c.createGain(), lp = c.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 500;
    g.connect(this.amb!); lp.connect(g);
    freqs.forEach((f) => {
      const o = c.createOscillator(); o.type = "triangle"; o.frequency.value = f;
      o.detune.value = Math.random() * 10 - 5;
      o.connect(lp); o.start(); this.keep(o);
    });
    this.fadeIn(g, vol);
    this.keep(g, lp);
  }

  private startExterior() {
    const c = this.ctx!;
    const n = this.noiseSrc(true), bp = c.createBiquadFilter(), g = c.createGain();
    const lfo = c.createOscillator(), lg = c.createGain();
    bp.type = "bandpass"; bp.frequency.value = 420; bp.Q.value = 4;
    lfo.frequency.value = 0.07; lg.gain.value = 260;
    lfo.connect(lg).connect(bp.frequency);
    n.connect(bp).connect(g).connect(this.amb!);
    n.start(); lfo.start();
    this.fadeIn(g, 0.5);
    const r = this.noiseSrc(true), hp = c.createBiquadFilter(), rg = c.createGain();
    hp.type = "highpass"; hp.frequency.value = 3500;
    r.connect(hp).connect(rg).connect(this.amb!); r.start();
    this.fadeIn(rg, 0.06);
    this.drone([55, 82.4, 110.3], 0.07); 
    this.keep(n, bp, g, lfo, lg, r, hp, rg);
    this.every(6, 14, () => this.crow());
    this.every(14, 30, () => this.owl());
    this.every(18, 35, () => this.flutter());
  }

  private startInterior(randomThunder = true) {
    const c = this.ctx!;
    const n = this.noiseSrc(true), lp = c.createBiquadFilter(), g = c.createGain();
    lp.type = "lowpass"; lp.frequency.value = 700;
    n.connect(lp).connect(g).connect(this.amb!); n.start();
    this.fadeIn(g, 0.05);
    this.keep(n, lp, g);
    let tock = false;
    this.every(1, 1, () => {
      const t = c.currentTime, o = c.createOscillator(), og = c.createGain();
      o.frequency.value = tock ? 1800 : 2300; tock = !tock;
      this.env(og, t, 0.03, 0.001, 0.04);
      o.connect(og).connect(this.amb!); o.start(t); o.stop(t + 0.06);
    });
    this.drone([65.4, 98, 130.8, 155.6], 0.06); 
    if (randomThunder) this.every(25, 50, () => this.thunder(1.5));
    this.every(30, 60, () => this.creak(c.currentTime));
  }
  
  private startLobby() {
    this.startInterior(false);
    const c = this.ctx!;
    this.drone([73.4, 110, 146.8, 174.6], 0.05);

    const melody = [220, 261.6, 329.6, 0, 293.7, 261.6, 220, 0, 246.9, 293.7, 349.2, 0, 329.6, 293.7, 261.6, 0];
    let step = 0;
    this.every(1.25, 1.25, () => {
      const f = melody[step++ % melody.length];
      if (!f) return;
      const t = c.currentTime;
      [1, 2, 3.01].forEach((r, i) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = "sine"; o.frequency.value = f * 2 * r;
        this.env(g, t, 0.05 / (i + 1), 0.004, 1.6 / (i + 1));
        o.connect(g).connect(this.amb!);
        o.start(t); o.stop(t + 1.8);
      });
    });
  }

  private stopAmbience() {
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
    const c = this.ctx!;
    this.cancelScore?.();
    this.cancelScore = null;
    this.ambienceNodes.forEach((n) => {
      if (n instanceof GainNode) n.gain.setTargetAtTime(0.0001, c.currentTime, 0.4);
      if (n instanceof AudioScheduledSourceNode) { try { n.stop(c.currentTime + 2); } catch {} }
    });
    if (this.current === "room2" || this.current === "victory") {
      this.roomBus?.gain.cancelScheduledValues(c.currentTime);
      this.roomBus?.gain.setTargetAtTime(0.0001, c.currentTime, this.current === "room2" ? 0.04 : 0.4);
    }
    this.ambienceNodes = [];
    this.ambientSample?.stop(0.4);
    this.ambientSample = null;
    this.roomBus = null;
    this.current = "none";
  }
}

export const sound = new SoundEngine();