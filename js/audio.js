'use strict';
// 効果音はすべてその場で合成する（音声ファイルなし）
const HOOTS = [
  [[0, 0.95, 1, 1]],                                                                 // ホー
  [[0, 0.62, 1, 0.9], [1.0, 0.16, 1.02, 0.7], [1.24, 0.85, 0.97, 1]],                // ホー、ホッホー
  [[0, 0.5, 1.04, 0.8], [0.8, 0.95, 0.94, 1]],                                       // ホー、ホー
];
const Sound = {
  ctx: null, muted: false,
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.5;
    const comp = c.createDynamicsCompressor();
    this.out.connect(comp); comp.connect(c.destination);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
    this.windF = c.createBiquadFilter(); this.windF.type = 'bandpass'; this.windF.Q.value = 0.7;
    this.windG = c.createGain(); this.windG.gain.value = 0;
    src.connect(this.windF); this.windF.connect(this.windG); this.windG.connect(this.out); src.start();
    this.chOsc = c.createOscillator(); this.chOsc.type = 'triangle';
    this.chG = c.createGain(); this.chG.gain.value = 0;
    this.chOsc.connect(this.chG); this.chG.connect(this.out); this.chOsc.start();
  },
  pause() { if (this.ctx) this.ctx.suspend(); },
  toggle() { this.muted = !this.muted; if (this.ctx) this.out.gain.value = this.muted ? 0 : 0.5; return this.muted; },
  update(speed, charge) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, s = clamp((speed - 8) / 70, 0, 1);
    this.windG.gain.setTargetAtTime(s * 0.55, t, 0.15);
    this.windF.frequency.setTargetAtTime(250 + s * 1300, t, 0.15);
    this.chG.gain.setTargetAtTime(charge > 0.1 ? 0.05 + charge * 0.06 : 0, t, 0.03);
    this.chOsc.frequency.setTargetAtTime(90 + charge * 330, t, 0.02);
  },
  burst(vol, f0, f1, len, type = 'bandpass') {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + len);
  },
  tone(vol, f0, f1, len, type = 'sine') {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + len);
  },
  // 森の鳥の「ホー」。やわらかい笛のような声に、少しの息と、木々にひびくこだまを付ける。
  // kind は鳴き方、near は近さ（0〜1）、pan は左右（-1〜1）
  hoot(kind = 0, near = 0.5, pan = 0) {
    if (!this.ctx) return;
    const c = this.ctx, t0 = c.currentTime + 0.03, out = c.createGain(), side = c.createStereoPanner ? c.createStereoPanner() : c.createGain(), far = c.createBiquadFilter();
    if (side.pan) side.pan.value = pan;
    far.type = 'lowpass'; far.frequency.value = 900 + near * 1500; out.gain.value = 0.2 + near * 0.3;
    out.connect(far); far.connect(side); side.connect(this.out);
    for (const [wait, vol] of [[0.23, 0.34], [0.47, 0.17], [0.74, 0.08]]) { const d = c.createDelay(1), g = c.createGain(); d.delayTime.value = wait; g.gain.value = vol * (1.3 - near * 0.6); far.connect(d); d.connect(g); g.connect(this.out); }      // こだま
    const base = 370 + Math.random() * 60;
    for (const [at, len, k, vol] of HOOTS[kind]) {      // 始まり、長さ、高さ、強さ
      const t = t0 + at, f = base * k, g = c.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.09, len * 0.3)); g.gain.setValueAtTime(vol, t + len * 0.55); g.gain.exponentialRampToValueAtTime(0.001, t + len); g.connect(out);
      for (const [m, v] of [[1, 1], [2, 0.12], [3, 0.04]]) {
        const o = c.createOscillator(), w = c.createGain(); w.gain.value = v; o.connect(w); w.connect(g);
        o.frequency.setValueAtTime(f * m * 0.93, t); o.frequency.linearRampToValueAtTime(f * m, t + len * 0.25); o.frequency.setValueAtTime(f * m, t + len * 0.6); o.frequency.linearRampToValueAtTime(f * m * 0.9, t + len);
        o.start(t); o.stop(t + len + 0.02);
      }
      const s = c.createBufferSource(), b = c.createBiquadFilter(), n = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = f * 1.6; b.Q.value = 3; n.gain.value = 0.1; s.connect(b); b.connect(n); n.connect(g); s.start(t, Math.random()); s.stop(t + len + 0.02);      // 息
    }
  },
  thud(p) { this.tone(0.3 + p * 0.9, 80 + p * 60, 30, 0.2 + p * 0.5); this.burst(0.15 + p * 0.7, 900, 70, 0.15 + p * 0.6, 'lowpass'); },
  explode(p) { this.tone(0.9 * p, 150, 24, 0.9); this.burst(1.1 * p, 2600, 60, 0.9, 'lowpass'); this.burst(0.5 * p, 5000, 900, 0.12); },
  charge() { this.tone(0.30, 55, 420, 1.75, 'sawtooth'); this.tone(0.22, 220, 1500, 1.75); this.burst(0.35, 300, 4200, 1.75); },
  leap() { this.tone(1, 160, 22, 1.6); this.burst(1.2, 5200, 120, 1.2, 'lowpass'); this.burst(0.42, 520, 260, 3.2, 'lowpass'); this.tone(0.16, 74, 66, 3.2, 'sawtooth'); },
  arrive() { this.tone(0.9, 60, 24, 1.3); this.burst(0.9, 160, 3800, 0.28); this.burst(0.8, 2600, 70, 1.1, 'lowpass'); },
  missile() { this.burst(0.9, 500, 3200, 0.9); this.tone(0.4, 160, 620, 0.9, 'sawtooth'); },
  // 荒野の鳥。足音、羽ばたき、鳴き声（p が高さ）
  step(p) { this.tone(0.24 * p, 84, 36, 0.14); this.burst(0.15 * p, 620, 120, 0.11, 'lowpass'); },
  wing() { this.burst(0.30, 900, 260, 0.17, 'lowpass'); },
  // 走り鳥の「クエッ、クエッ、クエーッ」。beats は一声ごとの長さ（秒）、p は高さ、vol は大きさ
  cry(beats = [0.11, 0.11, 0.30], p = 1, vol = 1) {
    if (!this.ctx) return;
    const c = this.ctx, out = c.createGain(), cut = c.createBiquadFilter(); cut.type = 'highpass'; cut.frequency.value = 520; cut.connect(out); out.connect(this.out);
    for (const [wait, k] of [[0.34, 0.13], [0.71, 0.05]]) { const d = c.createDelay(1), g = c.createGain(), far = c.createBiquadFilter(); far.type = 'lowpass'; far.frequency.value = 1900; d.delayTime.value = wait; g.gain.value = k; out.connect(d); d.connect(far); far.connect(g); g.connect(this.out); }      // 谷のこだま
    let t = c.currentTime + 0.01; const key = p * (0.96 + Math.random() * 0.08); beats.forEach((l, i) => { this.kue(cut, t, l, key * (1 + i * 0.035), vol * (0.85 + 0.15 * (i + 1) / beats.length)); t += 0.045 + l + 0.075; });
  },
  // 一声。「ク」は息をはじく音とわずかな無音、「エ」は最初から口を開いた声にする（ゆっくり開くと「ウェ」に聞こえる）
  kue(to, t, len, p, vol) {
    const c = this.ctx, on = t + 0.045, end = on + len, f0 = 640 * p, noise = (at, l, f, q, v) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v * vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + l); s.connect(b); b.connect(g); g.connect(to); s.start(at, Math.random()); s.stop(at + l); };
    const gate = c.createGain(), G = gate.gain, V = 0.95 * vol; gate.connect(to); G.setValueAtTime(0.0001, on); G.linearRampToValueAtTime(V, on + 0.008); G.setValueAtTime(V, end - 0.03); G.exponentialRampToValueAtTime(0.0008, end + 0.012);      // 「ッ」で急に切る
    noise(t, 0.024, 1700, 2.0, 6.0); noise(t + 0.003, 0.034, 3300, 1.4, 2.8);
    const throat = c.createGain(), rasp = c.createOscillator(), depth = c.createGain(); throat.gain.value = 0.7; rasp.type = 'square'; rasp.frequency.value = 88; depth.gain.value = 0.26; rasp.connect(depth); depth.connect(throat.gain);
    for (const [type, k, v] of [['sawtooth', 1, 1], ['square', 1.008, 0.35]]) { const o = c.createOscillator(), g = c.createGain(), f = o.frequency; o.type = type; g.gain.value = v; f.setValueAtTime(f0 * 1.02 * k, on); f.linearRampToValueAtTime(f0 * 1.28 * k, on + Math.min(0.045, len * 0.35)); f.linearRampToValueAtTime(f0 * 1.10 * k, on + len * 0.75); f.exponentialRampToValueAtTime(f0 * 0.88 * k, end); o.connect(g); g.connect(throat); o.start(on); o.stop(end + 0.02); }
    for (const [u, v, q, g] of [[760, 980, 3.5, 0.65], [1700, 2350, 5, 1.7], [3000, 3500, 6, 1.1]]) { const b = c.createBiquadFilter(), m = c.createGain(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(u, on); b.frequency.linearRampToValueAtTime(v, on + 0.022); m.gain.value = g; throat.connect(b); b.connect(m); m.connect(gate); }
    rasp.start(on); rasp.stop(end + 0.02);
  },
  landslide(p) { this.tone(0.9 * p, 88, 22, 1.7); this.burst(1.1 * p, 1500, 60, 2.2, 'lowpass'); this.burst(0.45 * p, 4200, 500, 0.8); for (const t of [260, 520, 700, 980]) setTimeout(() => this.thud(0.45 * p), t); },
  // 谷にひびく角笛
  horn() { for (const [f, w, l] of [[196, 0, 0.35], [262, 330, 0.95]]) setTimeout(() => { this.tone(0.20, f, f * 1.01, l, 'sawtooth'); this.tone(0.14, f * 1.5, f * 1.51, l, 'triangle'); }, w); },
  siren() { for (const i of [0, 1, 2]) setTimeout(() => this.tone(0.14, 440, 880, 0.3, 'square'), i * 380); },
  collapse() { this.tone(1, 95, 20, 3.2); this.burst(1.3, 1900, 40, 3.4, 'lowpass'); this.burst(0.7, 5200, 300, 1.2); },
  whoosh(p) { this.burst(0.2 + p * 0.5, 350, 2200, 0.16 + p * 0.25); },
  ko(p) { this.thud(0.7 * p); this.tone(0.35 * p, 900, 120, 0.22, 'square'); this.burst(0.6 * p, 2600, 500, 0.12); },
  notes(list, vol, len, type = 'square') { list.forEach(([f, at]) => setTimeout(() => this.tone(vol, f, f, len, type), at * 1000)); },
  empty() { this.tone(0.2, 220, 140, 0.09, 'square'); },
  heal() { this.notes([[880, 0], [1320, 0.08]], 0.14, 0.25, 'sine'); },
  hurt() { this.thud(0.8); this.tone(0.25, 420, 110, 0.25, 'sawtooth'); },
  shot(p) { this.tone(0.2 * p, 900, 250, 0.18, 'square'); },
  clank() { this.tone(0.2, 1500, 700, 0.12, 'triangle'); this.burst(0.4, 3000, 900, 0.08); },
  beat() { this.tone(0.5, 70, 45, 0.12); setTimeout(() => this.tone(0.35, 62, 40, 0.14), 170); },
  over() { this.notes([[392, 0], [370, 0.22], [349, 0.44], [262, 0.7]], 0.14, 0.4, 'triangle'); },
};

// 戦っている間の音楽。その場で合成する、このゲームだけの曲。波が進むと速くなる
const SONG = {
  1: { bpm: 122, root: [0, 0, -4, -2], bass: 'x..x..x...x.x...', kick: 'x.......x.......', snare: '....x.......x...', hat: '..x...x...x...x.', lead: [[0, 12], [6, 15], [12, 14]] },
  2: { bpm: 144, root: [0, 3, -4, 1], bass: 'x.xxx.x.x.xxx.xx', kick: 'x.....x.x.....x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', lead: [[0, 12], [3, 15], [6, 19], [10, 18], [12, 15]] },
};
const Music = {
  bus: null, n: 0, next: 0, stage: 0,

  want() {                                             // 0 なら鳴らさない
    const S = Game.scene; return Game.dead || S.quiet || !(S.foes.length || S.tense) ? 0 : Game.wave > 3 || S.tense ? 2 : 1;
  },
  step() {
    const c = Sound.ctx; if (!c) return;
    if (!this.bus) { this.bus = c.createGain(); this.bus.gain.value = 0; this.bus.connect(Sound.out); }
    const w = this.want(), t = c.currentTime;
    if (w !== this.stage) { this.stage = w; if (w) { this.n = 0; this.next = t + 0.06; } this.bus.gain.setTargetAtTime(w ? 0.62 : 0, t, w ? 0.05 : 0.25); }
    if (!w) return;
    if (this.next < t - 0.1) this.next = t + 0.02;     // 止まっていた分は飛ばす
    const S = SONG[w], d = 15 / S.bpm;
    while (this.next < t + 0.13) { this.play(S, this.n++, this.next, d); this.next += d; }
  },
  play(S, n, t, d) {
    const i = n % 16, bar = Math.floor(n / 16), root = S.root[bar % 4], hz = (k) => 55 * 2 ** ((root + k) / 12);
    if (S.bass[i] === 'x') this.note(t, hz(0), d * 0.9, 0.2, 'sawtooth', 520);
    if (S.kick[i] === 'x') this.note(t, 130, 0.16, 0.6, 'sine', 0, 42);
    if (S.snare[i] === 'x') this.hiss(t, 0.14, 0.26, 1700);
    if (S.hat[i] === 'x') this.hiss(t, 0.035, i % 4 ? 0.05 : 0.09, 7500);
    if (bar % 8 > 1) for (const [at, k] of S.lead) if (at === i) this.note(t, hz(k + 12), d * 1.8, 0.07, 'square', 2400);      // 最初の2小節は、低音と太鼓だけ
  },
  note(t, f, len, vol, type, cut, to) {
    const c = Sound.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    if (cut) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut; o.connect(l); l.connect(g); } else o.connect(g);
    g.connect(this.bus); o.start(t); o.stop(t + len + 0.02);
  },
  hiss(t, len, vol, f) {
    const c = Sound.ctx, s = c.createBufferSource(), h = c.createBiquadFilter(), g = c.createGain(); s.buffer = Sound.noise; h.type = 'highpass'; h.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(h); h.connect(g); g.connect(this.bus); s.start(t, Math.random()); s.stop(t + len);
  },
};
