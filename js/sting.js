'use strict';
// 荒野の盆地にすむ、2つの怪物
//   巨大サソリ … 砂の中から飛び出し、横歩きで前をふさぐ。赤い輪の所へ、尾の針を振りおろす。通りすぎると、しばらく追ってくる
//   アリ地獄 … すり鉢の底に、大あごの怪物がいる。中へ入ると、底へ引きずられる。岩も投げてくる
//   どちらも、撃ち続けるとひるむ。サソリは倒せる
const STING = { from: 415, ahead: 105, size: 1.55, walk: 10, chase: 31, reach: 17, hit: 3.6, hurt: 20, body: 15, daze: 12, hp: 30, leg: 1.62, seg: 2.35 };
const LION = { at: 215, r: 29, deep: 8, pull: 11, bite: 24, near: 6, rock: 10, see: 85, daze: 14 };
{
  const SH = [0.072, 0.036, 0.020], SH2 = [0.125, 0.060, 0.028], LG = [0.215, 0.105, 0.042], TIPC = [0.030, 0.016, 0.012], G1 = [0.623, 0, 0], G2 = [0.623, 0, 0], EYE = [0.010, 0.010, 0.012];
  // 節のある殻。少しずつ重なる板を、前から後ろへ並べる。rows は [z, 幅, 高さ, y]
  const plates = (S, rows, col, edge, seg = 26) => { for (let i = 0; i + 1 < rows.length; i++) { const [z, w, h, y] = rows[i], [Z, W, H, Y] = rows[i + 1], l = Z - z; S.loft([[z - l * 0.10, w * 0.90, h * 0.90, y], [z + l * 0.06, w * 0.985, h * 0.985, y], [z + l * 0.5, (w + W) / 2 * 1.02, (h + H) / 2 * 1.03, (y + Y) / 2], [z + l * 0.90, W * 1.03, H * 1.045, Y]], col, G1, seg, 2.5); S.loft([[z + l * 0.90, W * 1.03, H * 1.045, Y], [z + l * 0.99, W * 1.01, H * 1.02, Y], [z + l * 1.02, W * 0.90, H * 0.90, Y]], edge, G1, seg, 2.5); } return S; };
  const bumps = (S, R, n, at, r, col) => { for (let i = 0; i < n; i++) { const p = at(i / Math.max(1, n - 1), i), k = r * (0.7 + R() * 0.6); S.loft([[p[2] - k, k * 0.3, k * 0.3, p[1], p[0]], [p[2] - k * 0.4, k * 0.9, k * 0.9, p[1], p[0]], [p[2] + k * 0.4, k * 0.9, k * 0.9, p[1], p[0]], [p[2] + k, k * 0.3, k * 0.3, p[1], p[0]]], col, G2, 7); } };
  Object.assign(BEASTS, {
    // 胴。原点は腹の下のまん中、前は -Z
    stBody() {
      const S = new Shape(), R = makeRng(12); S.loft([[-3.05, 0.55, 0.20, 1.42], [-2.90, 0.98, 0.42, 1.44], [-2.30, 1.30, 0.62, 1.50], [-1.55, 1.52, 0.74, 1.54], [-1.10, 1.58, 0.76, 1.54], [-0.98, 1.44, 0.68, 1.54]], SH, G1, 30, 2.7);
      plates(S, [[-1.05, 1.50, 0.72, 1.54], [-0.45, 1.66, 0.82, 1.56], [0.18, 1.72, 0.86, 1.57], [0.82, 1.66, 0.84, 1.57], [1.45, 1.48, 0.77, 1.56], [2.05, 1.20, 0.66, 1.55], [2.62, 0.86, 0.54, 1.54]], SH, SH2);
      S.loft([[-2.7, 0.7, 0.18, 0.98], [-1.0, 1.15, 0.24, 0.90], [1.4, 1.1, 0.22, 0.92], [2.5, 0.5, 0.15, 1.10]], LG, G2, 18);      // 腹
      S.both((s) => { bumps(S, R, 9, (t) => [s * (0.42 + t * 0.10), 2.16 + Math.sin(t * 3.1) * 0.20, -1.0 + t * 3.3], 0.085, SH2); bumps(S, R, 7, (t) => [s * (0.62 + t * 0.55), 1.86 + t * 0.20, -2.8 + t * 1.6], 0.06, SH2);
        for (let i = 0; i < 3; i++) S.loft([[-2.92 + i * 0.13, 0.02, 0.02, 1.60 + i * 0.02, s * (0.80 + i * 0.07)], [-2.86 + i * 0.13, 0.065, 0.065, 1.62 + i * 0.02, s * (0.82 + i * 0.07)], [-2.80 + i * 0.13, 0.02, 0.02, 1.62 + i * 0.02, s * (0.84 + i * 0.07)]], EYE, [0.10, 0, 0], 10);      // 横の小さな目
        S.loft([[-2.42, 0.03, 0.03, 2.10, s * 0.17], [-2.30, 0.12, 0.13, 2.10, s * 0.18], [-2.18, 0.03, 0.03, 2.12, s * 0.19]], EYE, [0.08, 0, 0], 14);
        S.path([[s * 0.24, 1.36, -2.85], [s * 0.27, 1.32, -3.25], [s * 0.22, 1.22, -3.52]], [0.21, 0.19, 0.10], LG, G1, 12); S.path([[s * 0.20, 1.24, -3.45], [s * 0.10, 1.13, -3.72], [s * 0.05, 1.05, -3.78]], [0.085, 0.05, 0.012], TIPC, G1, 8); });      // 口の小ばさみ
      S.loft([[-2.52, 0.10, 0.03, 2.09], [-2.30, 0.30, 0.09, 2.08], [-2.02, 0.10, 0.03, 2.13]], SH2, G1, 14); return S;
    },
    // 尾の節。根もとが原点で +Y へ、長さ1。背の側が +Z
    stTail() { const S = new Shape(), R = makeRng(7); S.path([[0, -0.02, 0], [0, 0.07, 0], [0, 0.30, 0.012], [0, 0.62, 0.018], [0, 0.88, 0.006], [0, 0.97, 0], [0, 1.02, 0]], [0.13, 0.190, 0.222, 0.232, 0.205, 0.225, 0.13], SH, G1, 18); S.both((s) => { S.path([[s * 0.13, 0.05, 0.13], [s * 0.16, 0.45, 0.17], [s * 0.15, 0.94, 0.16]], [0.02, 0.042, 0.055], SH2, G2, 7); S.path([[s * 0.17, 0.08, -0.05], [s * 0.22, 0.5, -0.05], [s * 0.19, 0.92, -0.05]], [0.018, 0.034, 0.028], SH2, G2, 7); for (let i = 0; i < 5; i++) { const y = 0.18 + i * 0.17; S.tube([s * 0.155, y, 0.16], [s * 0.185, y + 0.02, 0.235], 0.022, 0.004, TIPC, G1, 6); } }); return S; },
    // 毒の針。ふくらんだ毒ぶくろと、曲がった針
    stSting() { const S = new Shape(); S.path([[0, -0.03, 0], [0, 0.10, -0.01], [0, 0.32, -0.02], [0, 0.56, -0.03], [0, 0.74, -0.06], [0, 0.84, -0.10]], [0.12, 0.24, 0.33, 0.30, 0.18, 0.10], [0.17, 0.070, 0.030], G1, 18); S.path([[0, 0.78, -0.08], [0, 0.98, -0.18], [0, 1.13, -0.36], [0, 1.19, -0.60], [0, 1.16, -0.80]], [0.125, 0.092, 0.066, 0.038, 0.004], TIPC, G1, 12); for (let i = 0; i < 6; i++) { const a = i * 1.05; S.tube([Math.cos(a) * 0.28, 0.35 + (i % 2) * 0.15, Math.sin(a) * 0.28 - 0.02], [Math.cos(a) * 0.42, 0.40 + (i % 2) * 0.15, Math.sin(a) * 0.42 - 0.02], 0.010, 0.002, LG, G2, 5); } return S; },
    // うでと足の棒。+Y へ、長さ1
    stArm() { return new Shape().path([[0, -0.03, 0], [0, 0.10, 0], [0, 0.45, 0], [0, 0.85, 0], [0, 1.03, 0]], [0.13, 0.20, 0.225, 0.245, 0.15], SH, G1, 14).path([[0, 0.08, 0.17], [0, 0.5, 0.215], [0, 0.92, 0.215]], [0.02, 0.045, 0.03], SH2, G2, 7); },
    stLeg() { return new Shape().path([[0, -0.02, 0], [0, 0.12, 0], [0, 0.5, 0], [0, 0.88, 0], [0, 1.02, 0]], [0.115, 0.165, 0.150, 0.125, 0.085], LG, G1, 12); },
    stShin() { const S = new Shape(); S.path([[0, -0.03, 0], [0, 0.08, 0], [0, 0.45, 0], [0, 0.80, 0], [0, 0.93, 0], [0, 1.0, 0]], [0.085, 0.115, 0.088, 0.055, 0.040, 0.008], LG, G1, 11); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) S.tube([s * 0.07, 0.25 + i * 0.11, 0], [s * 0.14, 0.31 + i * 0.11, 0.03], 0.012, 0.002, TIPC, G1, 5); return S; },
    // はさみ。手首が原点、-Z へ。指は stPinch
    stClaw() { const S = new Shape(), R = makeRng(3); S.loft([[0.10, 0.12, 0.13, 0], [-0.08, 0.30, 0.31, 0], [-0.45, 0.50, 0.46, 0.02, 0.04], [-0.90, 0.54, 0.47, 0.02, 0.07], [-1.25, 0.42, 0.36, 0, 0.10], [-1.42, 0.24, 0.22, 0, 0.17]], SH, G1, 22, 2.3); S.path([[0.24, 0, -1.25], [0.34, -0.01, -1.62], [0.33, -0.02, -2.02], [0.20, -0.02, -2.36], [0.08, -0.02, -2.50]], [0.20, 0.155, 0.115, 0.066, 0.010], TIPC, G1, 12); for (let i = 0; i < 8; i++) S.tube([0.24 - i * 0.006, 0, -1.50 - i * 0.11], [0.13, 0, -1.52 - i * 0.11], 0.038, 0.012, SH2, G1, 6); for (const y of [-0.22, 0.02, 0.26]) bumps(S, R, 7, (t) => [0.10 - (y === 0.02 ? 0.55 : 0.30), y * 1.5, -0.15 - t * 1.0], 0.05, SH2); return S; },
    stPinch() { const S = new Shape(); S.path([[0, 0, 0.12], [-0.05, 0, -0.10], [-0.09, 0, -0.45], [-0.04, -0.01, -0.85], [0.10, -0.02, -1.15], [0.17, -0.02, -1.26]], [0.12, 0.175, 0.145, 0.105, 0.056, 0.010], TIPC, G1, 12); for (let i = 0; i < 7; i++) S.tube([0.02, 0, -0.25 - i * 0.12], [0.12, 0, -0.27 - i * 0.12], 0.036, 0.012, SH2, G1, 6); return S; },
    // アリ地獄の主。原点は首の付け根、前は -Z
    lionHead() {
      const S = new Shape(), R = makeRng(8), A = [0.150, 0.088, 0.046], B = [0.235, 0.145, 0.078]; S.loft([[1.0, 0.75, 0.55, 0], [0.75, 1.20, 0.80, 0.02], [0.10, 1.52, 0.92, 0.02], [-0.65, 1.50, 0.80, 0], [-1.20, 1.18, 0.58, -0.05], [-1.46, 0.72, 0.32, -0.10]], A, G1, 30, 2.8);
      S.loft([[0.4, 0.30, 0.06, 0.90], [-0.4, 0.55, 0.10, 0.84], [-1.1, 0.35, 0.06, 0.58]], B, G2, 16); bumps(S, R, 26, () => { const a = R() * 2 - 1, z = R() * 1.7 - 1.0; return [a * 1.1, 0.86 * Math.sqrt(Math.max(0.1, 1 - a * a * 0.75)) - Math.max(0, -z - 0.4) * 0.3, z]; }, 0.06, B);
      S.both((s) => { for (let i = 0; i < 5; i++) { const a = i * 0.62; S.loft([[-1.10 + Math.sin(a) * 0.13 - 0.07, 0.03, 0.03, 0.34 + Math.cos(a) * 0.12, s * 1.10], [-1.10 + Math.sin(a) * 0.13, 0.085, 0.085, 0.34 + Math.cos(a) * 0.12, s * 1.13], [-1.10 + Math.sin(a) * 0.13 + 0.07, 0.03, 0.03, 0.34 + Math.cos(a) * 0.12, s * 1.13]], EYE, [0.08, 0, 0], 9); }
        S.path([[s * 0.95, 0.35, -1.25], [s * 1.35, 0.75, -1.75], [s * 1.55, 0.95, -2.35]], [0.06, 0.035, 0.010], B, G2, 7); for (let i = 0; i < 16; i++) { const z = 0.8 - i * 0.13, x = 1.36 + Math.sin(i * 0.2) * 0.14; S.tube([s * x, -0.1 + (i % 3) * 0.2, z], [s * (x + 0.42), 0.05 + (i % 3) * 0.28, z - 0.18], 0.018, 0.002, [0.30, 0.20, 0.11], G2, 5); } }); return S;
    },
    // 大あご。付け根が原点、-Z へのびて内側（-X）へ曲がる
    lionFang() { const S = new Shape(), K = [0.070, 0.030, 0.015]; S.path([[0, 0, 0.25], [0.10, 0, -0.30], [0.42, 0.04, -1.10], [0.50, 0.10, -1.95], [0.22, 0.16, -2.75], [-0.35, 0.18, -3.25], [-0.62, 0.18, -3.36]], [0.30, 0.33, 0.265, 0.205, 0.150, 0.066, 0.008], K, G1, 14); for (const [x, z, l] of [[0.30, -1.0, 0.55], [0.38, -1.65, 0.80], [0.18, -2.30, 0.62]]) S.path([[x, 0.06, z], [x - l * 0.6, 0.09, z - 0.12], [x - l, 0.10, z - 0.30]], [0.125, 0.075, 0.006], K, G1, 9); for (let i = 0; i < 9; i++) S.tube([0.42, 0.10, -0.5 - i * 0.18], [0.80, 0.22, -0.55 - i * 0.18], 0.014, 0.002, [0.30, 0.20, 0.11], G2, 5); return S; },
    lionBack() { const S = new Shape(), R = makeRng(21), A = [0.200, 0.125, 0.068], B = [0.120, 0.070, 0.036]; plates(S, [[-0.6, 0.85, 0.62, 0], [0.1, 1.55, 1.05, -0.1], [0.9, 2.05, 1.35, -0.3], [1.8, 2.20, 1.42, -0.6], [2.7, 1.95, 1.2, -1.0], [3.5, 1.2, 0.8, -1.4]], A, B); bumps(S, R, 40, () => { const a = R() * 2 - 1, z = R() * 2.6 + 0.2; return [a * 1.7, -0.35 + 1.40 * Math.sqrt(Math.max(0.1, 1 - a * a * 0.75)) - Math.max(0, z - 1.6) * 0.4, z]; }, 0.10, B); return S; },
    stRing() { const S = new Shape(); S.hull(Array.from({ length: 41 }, (_, i) => { const a = i / 40 * Math.PI * 2, c = Math.cos(a), n = Math.sin(a); return [[0.93, 0], [1.0, 0.05], [1.0, 0.0], [0.93, -0.05]].map(([r, y]) => [c * r, y, n * r]); }), [1.0, 0.05, 0.015], LAMP(1), false); return S; },
    antRock() { return new Shape().loft([[-0.8, 0.25, 0.3], [-0.5, 0.62, 0.55, 0.05, 0.05], [0.05, 0.80, 0.72, 0, -0.05], [0.55, 0.55, 0.62, -0.05, 0.05], [0.85, 0.2, 0.22]], [0.36, 0.185, 0.095], [0.9, 0, 0], 9, 2.6, true); },
  });
}

// ---- 場所 ----
{ const hew = Gorge.hew; Gorge.hew = function (short) { const end = hew.call(this, short), b = this.basin; this.nests = []; if (b) { this.ant = { d: b.a + LION.at, u: (this.rnd(2, 841) * 2 - 1) * 7, r: LION.r, deep: LION.deep }; this.nests.push({ D: b.a + STING.from, side: this.rnd(3, 841) < 0.5 ? -1 : 1 }); if (Game.wave > 3) this.nests.push({ D: b.a + STING.from + 14, side: -this.nests[0].side }); this.cells.clear(); } return end; }; }
{ const sight = Dune.sight; Dune.sight = function (d) { const s = Gorge.sandy() && Gorge.scarp, a = Gorge.ant; return sight.call(this, d) || !!s && d > s.a - 45 && d < (a ? Gorge.basin.b - 40 : s.b + 110); }; }

const Sting = {
  list: [], lion: null, rocks: [],
  reset() { this.list = []; this.rocks = []; this.lion = null; },
  // 横の足。[付け根の前後, 足先の横, 足先の前後, 歩みのずれ]
  legs: [[-1.55, 2.75, -2.75, 0], [-0.85, 3.25, -1.15, 0.5], [-0.15, 3.25, 0.85, 0.06], [0.55, 2.85, 2.75, 0.56]],
  come(n, S) { const u = clamp(S.u + n.side * 16, -48, 48), a = { nest: n, beast: true, d: n.D, u, h: 0, yaw: Math.PI, v: [0, 0, 0], sp: 0, su: 0, t: 0, hp: STING.hp, hits: 0, daze: 0, wind: 0, hitK: 0, cool: 0.4, run: 0, up: 0, size: STING.size * (n === Gorge.nests[0] ? 1 : 0.86), seed: Math.random() * 9, open: 0, flash: 0, gone: 0, p: Gorge.at(n.D, u) }; this.list.push(a); Game.sfx('巨大サソリだ!!', 1.6); Sound.explode(0.6); Game.addShake(0.5); this.hiss(1); S.squawk([0.09, 0.09, 0.3], 1.2, 1, true); },
  hiss(k) { Sound.burst(0.5 * k, 5200, 1800, 0.7); Sound.burst(0.5 * k, 420, 120, 0.8, 'lowpass'); Sound.tone(0.18 * k, 120, 58, 0.7, 'sawtooth'); },
  tip(a) { return this.chain(a).pop(); },
  mid(a) { return plus(a.p, [0, 1.7 * a.size - (1 - a.up) * 4, 0]); },
  step(S, dt) {
    if (S.clear) { this.list = []; this.rocks = []; return; } const G = Game;
    for (const n of Gorge.nests || []) if (!n.done && S.d > n.D - STING.ahead) { n.done = true; if (S.d < n.D - 30 && !G.dead) this.come(n, S); }
    for (const a of this.list) this.move(a, S, dt); this.list = this.list.filter((a) => a.gone < 1.4 && a.d > S.d - 60);
    if (Gorge.ant) this.trap(Gorge.ant, S, dt); this.stones(S, dt);
  },
  shots(S, m, r, fn) { for (const b of S.bolts) if (b.mine && b.t < 90 && V.len(minus(b.p, m)) < r) { b.t = 99; S.spark(b.p, 5, 9); Sound.clank(); fn(); } },
  move(a, S, dt) {
    const G = Game, C = STING, ah = a.d - S.d, du = S.u - a.u; a.t += dt; a.flash = Math.max(0, a.flash - dt * 6); a.daze = Math.max(0, a.daze - dt); a.cool -= dt; if (a.hp <= 0) { a.gone += dt; a.up = 1 - soft(0.35, 1.35, a.gone); } else a.up = Math.min(1, a.up + dt / 0.75);
    const live = a.hp > 0 && !G.dead && !S.drop, still = a.up < 1 || a.daze > 0 || a.wind > 0 || a.hitK > 0.25 || !live; let vd = 0, vu = 0;
    if (a.leave) { a.gone += dt; a.up = 1 - soft(0.2, 1.2, a.gone); }
    else if (!still) { if (ah > 2) { vu = clamp(du * 1.6, -C.walk, C.walk); vd = ah > 45 ? -3 : -6; } else { a.after = (a.after || 0) + dt; vu = clamp(du * 1.4, -9, 9); vd = clamp((S.d - 7.5 - a.d) * 1.8, 6, C.chase); if (a.after > 6.5 || ah < -34) { a.leave = true; Sound.burst(0.4, 500, 160, 0.8, 'lowpass'); } } }
    a.sp = damp(a.sp, vd, 5, dt); a.su = damp(a.su, vu, 6, dt); a.d += a.sp * dt; a.u += a.su * dt; const L = Gorge.wide(a.d, a.u < 0 ? -1 : 1) - 5; a.u = clamp(a.u, -L, L); a.run += Math.hypot(a.sp, a.su) * dt / (2.7 * a.size); a.h = Gorge.floor(a.d, a.u); const old = a.p; a.p = Gorge.at(a.d, a.u); a.v = a.p.map((x, i) => clamp((x - old[i]) / dt, -45, 45));
    const face = Math.atan2(-(Player.p[0] - a.p[0]), -(Player.p[2] - a.p[2])); if (live && !(a.hitK > 0)) a.yaw += clamp(wrap(face - a.yaw), -2.6 * dt, 2.6 * dt);
    if (a.up < 1 || a.gone > 0) for (let i = 0; i < 2; i++) if (Math.random() < dt * 50) S.puff(plus(a.p, [(Math.random() - 0.5) * 7, 0.4, (Math.random() - 0.5) * 7]), 2.6); if (Math.hypot(a.sp, a.su) > 4 && Math.random() < dt * 14) S.puff(plus(a.p, [(Math.random() - 0.5) * 6, 0.3, (Math.random() - 0.5) * 6]), 1.3);
    if (!live) { a.wind = 0; a.mark = null; a.hitK = Math.max(0, a.hitK - dt * 2); a.open = damp(a.open, 0.2, 5, dt); return; }
    // 撃たれる
    this.shots(S, this.mid(a), 2.7 * a.size, () => { a.hp--; a.flash = 0.6; if (++a.hits >= C.daze) { a.hits = 0; a.daze = 1.5; a.wind = 0; a.mark = null; G.sfx('サソリがひるんだ!', 1.1); G.score += 100; this.hiss(0.6); } });
    if (a.hp <= 0) { G.sfx('巨大サソリを倒した!!', 1.6); G.score += 1000; G.kills++; G.heal(15); this.hiss(1); Sound.ko(0.9); G.addShake(0.6); S.chips(this.mid(a), 26); a.mark = null; return; }
    // 尾の針。先に赤い輪が出る
    const far = Math.hypot(ah, du); a.open = damp(a.open, far < 40 ? 0.75 + 0.25 * Math.sin(a.t * 9) : 0.35, 6, dt);
    if (a.wind <= 0 && a.hitK <= 0 && a.cool <= 0 && a.up >= 1 && !a.daze && (ah > 3 && ah < S.speed * 0.85 + C.reach || ah < -3 && ah > -C.reach)) { a.wind = 0.62; const T = 0.70, q = [S.d + S.speed * T * 0.97, S.u + clamp((S.u - (a.lu ?? S.u)) / dt * T, -5, 5)], w = [q[0] - a.d, q[1] - a.u], l = Math.hypot(...w), m = Math.min(l, C.reach) / (l || 1); a.mark = { d: a.d + w[0] * m, u: a.u + w[1] * m, t: 0 }; Sound.tone(0.16, 620, 1500, 0.35, 'square'); this.hiss(0.5); }
    a.lu = S.u; if (a.wind > 0) { a.wind -= dt; a.mark.t += dt; if (a.wind <= 0) { a.hitK = 1; a.struck = false; Sound.whoosh(0.9); } }
    if (a.hitK > 0) { a.hitK = Math.max(0, a.hitK - dt / 0.75); if (!a.struck && a.hitK < 0.86) { a.struck = true; a.cool = Math.max(0.9, 1.7 - G.wave * 0.08); const M = a.mark, y = Gorge.floor(M.d, M.u), p = [Gorge.cx(M.d) + M.u, y, -M.d]; for (let i = 0; i < 12; i++) S.puff(plus(p, [(Math.random() - 0.5) * 3, 0.3 + Math.random(), (Math.random() - 0.5) * 3]), 1.9); S.chips(p, 12); Sound.thud(1); G.addShake(0.45); if (Math.hypot(S.d - M.d, S.u - M.u) < C.hit && S.h - y < 4) { G.inv = 0; S.hurt(C.hurt, Player.p); S.slide = Math.sign(S.u - M.u || 1) * 12; if (!G.dead) G.sfx('毒針にやられた!', 1.2); } else if (far < 20) { G.score += 100; } a.mark = null; } }
    // ぶつかる
    if (Math.abs(ah) < 3.6 * a.size && Math.abs(du) < 3.3 * a.size && !a.bump) { a.bump = 1; if (S.h - a.h > 3.0 * a.size) { G.score += 300; G.sfx('サソリを跳び越えた!!', 1.4); } else { G.inv = 0; S.hurt(C.body, this.mid(a)); S.slide = (Math.sign(-ah && du) || 1) * 16; S.speed *= 0.6; Sound.clank(); if (!G.dead) G.sfx('はさみに打たれた!', 1.1); } }
    if (Math.abs(ah) > 12) a.bump = 0;
    for (const e of S.foes) if (e.hp > 0 && e.kind !== 'hawk' && !e.gone && Math.hypot(e.d - a.d, e.u - a.u) < 4 * a.size) { G.sfx('サソリにはね飛ばされた!!', 1.2); S.fell(e, [-Math.sign(a.u - e.u) * 8, 5, 0]); }
  },
  // すり鉢
  trap(A, S, dt) {
    const G = Game, C = LION, x = A.d - S.d; if (Math.abs(x) > 170) { if (x < 0) this.lion = null; return; } const l = this.lion || (this.lion = { beast: true, lion: true, hp: 1, hits: 0, daze: 0, up: 0, yaw: Math.PI, snap: 0, cool: 1.2, t: 0, v: [0, 0, 0], told: 0, bit: 0, flash: 0, seed: 4 });
    const y = Gorge.floor(A.d, A.u), P = Player.p, far = Math.hypot(x, A.u - S.u), live = !G.dead && !S.drop; l.t += dt; l.bit -= dt; l.flash = Math.max(0, l.flash - dt * 6); l.daze = Math.max(0, l.daze - dt); l.cool -= dt; l.p = [Gorge.cx(A.d) + A.u, y, -A.d]; l.up = damp(l.up, l.daze > 0 ? 0.25 : x < 120 ? 1 : 0, 3, dt); l.yaw += clamp(wrap(Math.atan2(-(P[0] - l.p[0]), -(P[2] - l.p[2])) - l.yaw), -2.5 * dt, 2.5 * dt); l.snap = damp(l.snap, l.bit > 3.4 ? 1 : 0.5 + 0.5 * Math.sin(l.t * (far < A.r ? 13 : 5)), 14, dt);
    if (!l.told && x < 112) { l.told = 1; G.sfx('巨大アリ地獄だ!!', 1.6); Wild.roar(0.7); G.addShake(0.3); Sound.burst(0.7, 260, 90, 1.4, 'lowpass'); }
    if (x < 110 && l.up > 0.2 && Math.random() < dt * 24) { const a = Math.random() * 6.28, r = 2 + Math.random() * 9, d = A.d + Math.cos(a) * r, u = A.u + Math.sin(a) * r; S.puff([Gorge.cx(d) + u, Gorge.floor(d, u) + 0.3, -d], 1.5); }
    if (x < 125 && x > -20 && Math.random() < dt * 34) { S.puff(plus(l.p, [(Math.random() - 0.5) * 5, 2, (Math.random() - 0.5) * 5]), 2.4); const w = S.dust[S.dust.length - 1]; w.v = [(Math.random() - 0.5) * 6, 9 + Math.random() * 9, (Math.random() - 0.5) * 6]; w.life = 1.3; }      // ふき上がる砂
    if (!live) return;
    this.shots(S, plus(l.p, [0, 5.8, 0]), 4.4, () => { l.flash = 0.6; if (++l.hits >= C.daze) { l.hits = 0; l.daze = 3; G.score += 200; G.sfx('怪物がひるんだ!', 1.2); Wild.roar(0.5); } });
    // 岩を投げる
    if (l.cool <= 0 && x > 14 && x < C.see && far > A.r * 0.7 && !l.daze) { l.cool = Math.max(0.85, 1.6 - G.wave * 0.08); const T = 1.25, d = S.d + S.speed * T * 0.98, u = clamp(S.u + (Math.random() - 0.5) * 5, -80, 80), o = plus(l.p, [0, 8, 0]), to = [Gorge.cx(d) + u, Gorge.floor(d, u), -d]; this.rocks.push({ o, to, d, u, t: 0, T, q: Math.random() * 6, s: 1.2 + Math.random() * 0.6 }); l.bit = Math.max(l.bit, 3.5); Sound.whoosh(0.6); }
    // 底へ引きずる
    if (far < A.r && S.h - Gorge.floor(S.d, S.u) < 1.2 && !S.air) {
      const k = 1 - far / A.r, f = C.pull * (0.35 + k * 0.9) * (l.daze ? 0.3 : 1); S.u += clamp((A.u - S.u) / (far || 1), -1, 1) * f * dt; S.d += clamp(x / (far || 1), -1, 0.35) * f * dt; if (!l.warn) { l.warn = 1; G.sfx('引きずりこまれる!!', 1.4); } if ((l.sand = (l.sand || 0) - dt) < 0) { l.sand = 0.22; Sound.burst(0.28 + k * 0.3, 900, 300, 0.3, 'lowpass'); } if (!G.calm) G.shake = Math.max(G.shake, 0.15 + k * 0.25); if (Math.random() < dt * 40) S.puff(plus(P, [(Math.random() - 0.5) * 3, 0.2, (Math.random() - 0.5) * 3]), 1.4);
      if (far < C.near && l.bit < 0 && !l.daze) { l.bit = 4; G.inv = 0; S.hurt(C.bite, P); Sound.clank(); Sound.thud(1); G.addShake(1); if (!G.dead) { G.sfx('かまれて、投げ飛ばされた!', 1.3); S.air = true; S.vh = 19; S.float = BIRD.glide; S.speed = 34; } }
    } else if (l.warn && far > A.r + 2 && x < 0 && !l.out) { l.out = 1; G.score += 300; G.sfx('アリ地獄を抜けた!!', 1.4); G.heal(8); }
    for (const e of S.foes) if (e.hp > 0 && !e.gone && e.kind !== 'hawk' && e.kind !== 'bike' && Math.hypot(e.d - A.d, e.u - A.u) < A.r * 0.45) { G.sfx('アリ地獄に落ちた!!', 1.2); S.fell(e, [0, -4, 0]); }
  },
  stones(S, dt) { for (const r of this.rocks) { r.t += dt; if (r.t >= r.T && !r.hit) { r.hit = true; for (let i = 0; i < 7; i++) S.puff(plus(r.to, [(Math.random() - 0.5) * 2, 0.4, (Math.random() - 0.5) * 2]), 1.5); S.chips(r.to, 14); Sound.thud(0.8); Game.addShake(0.25); if (!Game.dead && Math.hypot(S.d - r.d, S.u - r.u) < 2.5 && S.h - r.to[1] < 2.5) S.hurt(LION.rock, Player.p); } } this.rocks = this.rocks.filter((r) => !r.hit); },

  // ---- 描く ----
  // 尾の節の並び。ふだんは背の上へ反り、打つ時は前へのびる
  chain(a) {
    const s = a.size, L = STING.seg * s, q = Q.yaw(a.yaw), w = a.wind > 0 ? 1 - a.wind / 0.62 : 0, h = a.hitK, k = h > 0 ? (h > 0.86 ? (1 - h) / 0.14 : soft(0, 0.7, h)) : 0, sway = Math.sin(a.t * 1.7 + a.seed) * 0.05 + (a.daze ? Math.sin(a.t * 22) * 0.06 : 0), dead = a.hp <= 0 ? soft(0, 0.6, a.gone) : 0, rest = [0.35, 0.95, 1.55, 2.15, 2.75], back = [0.55, 1.05, 1.45, 1.85, 2.30], hit = [1.10, 1.95, 2.55, 2.95, 3.30], flat = [0, 0.05, 0.1, 0.2, 0.4];
    const reach = a.mark ? Math.hypot(a.mark.d - a.d, a.mark.u - a.u) : a.far || 9; a.far = reach; const lunge = k * clamp(reach - 6.2, 0, 6) * 0.9; a.lunge = lunge; let p = plus(plus(a.p, [0, (a.up - 1) * 5.5, 0]), Q.rot(q, [0, 1.55 * s, 2.5 * s - lunge])); const P = [p];
    a.ang = rest.map((r, i) => { let x = lerp(r, back[i], w); x = lerp(x, hit[i], k); return lerp(x, flat[i], dead) + sway * (i + 1); }); for (const g of a.ang) { p = plus(p, Q.rot(q, [0, Math.sin(g) * L * 0.98, Math.cos(g) * L * 0.98])); P.push(p); } return P;
  },
  draw(S, t) {
    const near = (p) => p[2] < S.cam0 + 12; for (const a of this.list) this.scorpion(a, t); const A = Gorge.ant, l = this.lion; if (A && l && l.p) this.drawLion(l, t);
    for (const a of this.list) if (a.mark) this.ring(a.mark.d, a.mark.u, STING.hit, a.mark.t / 0.62); for (const r of this.rocks) { this.ring(r.d, r.u, 2.5, r.t / r.T); const f = r.t / r.T, p = [0, 1, 2].map((i) => lerp(r.o[i], r.to[i], f)); p[1] += Math.sin(f * Math.PI) * 11; Dune.put('antRock', p, Q.mul(Q.yaw(r.q), [Math.sin(r.t * 3), 0, 0, Math.cos(r.t * 3)]), r.s, { lit: 1, seed: r.q }); }
  },
  ring(d, u, R, f) { const p = [Gorge.cx(d) + u, Gorge.floor(d, u) + 0.22, -d], k = 1.05 - f * 0.05; for (const m of [1, 0.35 + 0.65 * (1 - f)]) Dune.put('stRing', p, Q.yaw(0), [R * m * k, 2.2, R * m * k], { lit: 1, seed: 1, glow: 2.2 + f * 3 }); Cosmos.light(plus(p, [0, 0.3, 0]), R * 1.3, [0.5 + f * 0.5, 0.03, 0.01]); },
  bone(mesh, a, b, s, o) { const w = minus(b, a), l = V.len(w) || 0.01; Dune.put(mesh, a, Q.up(w.map((x) => x / l)), [s, l, s], o); },
  scorpion(a, t) {
    const s = a.size, q0 = Q.yaw(a.yaw), C = this.chain(a), sink = (a.up - 1) * 5.5, bob = Math.abs(Math.sin(a.run * Math.PI * 2)) * 0.06 * s, base = plus(plus(a.p, [0, sink + bob - (a.hp <= 0 ? soft(0, 0.5, a.gone) * 0.75 * s : 0), 0]), Q.rot(q0, [0, 0, -a.lunge])), sl = (Gorge.floor(a.d + 3, a.u) - Gorge.floor(a.d - 3, a.u)) / 6, tip = Math.atan(sl) * -Math.cos(a.yaw) * -1, lit = Gorge.lit(plus(a.p, [0, 3, 0])), o = { lit, seed: a.seed, flash: a.flash > 0.3 ? 0.35 : 0 }, q = Q.mul(q0, Space.turnTo(0, tip * 0.6, Math.sin(a.run * Math.PI * 2) * 0.02)), at = (v) => plus(base, Q.rot(q, v.map((x) => x * s)));
    Dune.put('stBody', base, q, s, o);
    // 尾
    for (let i = 0; i < 5; i++) { const w = V.norm(minus(C[i + 1], C[i])), side = Q.rot(q0, [1, 0, 0]), z = V.cross(side, w), g = Math.atan2(w[1], V.dot(w, Q.rot(q0, [0, 0, 1]))); Dune.put('stTail', C[i], Q.mul(q0, Q.mul(Space.turnTo(0, Math.PI / 2 - g, 0), [0, 0, 0, 1])), [s * 3.1 * (1 - i * 0.075), STING.seg * s, s * 3.1 * (1 - i * 0.075)], o); }
    { const g = a.ang[4] + 0.55 + (a.hitK > 0 ? -0.25 : 0); Dune.put('stSting', C[5], Q.mul(q0, Space.turnTo(0, Math.PI / 2 - g, 0)), s * 1.75, o); if (a.wind > 0) Cosmos.light(plus(C[5], Q.rot(q0, [0, Math.sin(g) * 1.9 * s, Math.cos(g) * 1.9 * s])), 1.6, [2.2, 0.35, 0.05]); }
    // はさみのうで
    for (const e of [-1, 1]) { const w = Math.sin(a.t * 2.1 + e) * 0.12, up = a.daze ? 0.9 : 0.25 + a.open * 0.35, A = at([e * 1.05, 1.42, -2.55]), B = at([e * 2.35, 1.75 + up * 0.3, -2.95 + w * 0.4]), H = at([e * (2.05 + w), 1.45 + up, -4.45]); this.bone('stArm', A, B, s * 1.35, o); this.bone('stArm', B, H, s * 1.55, o); const cq = Q.mul(q, Space.turnTo(e * (0.30 + w * 0.5), 0.10 + up * 0.12, 0)), k = s * 1.30, m = e < 0 ? [k, k, k] : [-k, k, k]; Dune.put('stClaw', H, cq, m, o); const pv = plus(H, Q.rot(cq, [-e * -1 * -0.20 * k, 0, -1.28 * k])); Dune.put('stPinch', pv, Q.mul(cq, Q.yaw(-e * (0.05 + a.open * 0.42))), m, o); }
    // 8本の足。4本ずつ、交互に出す
    const vx = a.su, vz = -a.sp, sp = Math.hypot(vx, vz), dir = sp > 0.3 ? Q.rot(Q.yaw(-a.yaw), [vx / sp, 0, vz / sp]) : [0, 0, 0], go = clamp(sp / 5, 0, 1); for (const e of [-1, 1]) this.legs.forEach(([z, X, Z, f], i) => {
      const ph = (((a.run + f + (e > 0 ? 0.5 : 0)) % 1) + 1) % 1, duty = 0.62, m = ph < duty ? 0.5 - ph / duty : -0.5 + (ph - duty) / (1 - duty), lift = ph < duty ? 0 : Math.sin((ph - duty) / (1 - duty) * Math.PI) * 0.75 * go, st = STING.leg * go * m, hip = at([e * 1.25, 1.36, z]); let foot = plus(plus(a.p, [0, sink, 0]), Q.rot(q0, [(e * X + dir[0] * st) * s, 0, (Z + dir[2] * st) * s - a.lunge * 0.45])); if (a.hp <= 0) foot = lerp3(foot, at([e * 1.5, 0.5, Z * 0.5]), soft(0.1, 0.7, a.gone)); foot[1] = Gorge.floor(-foot[2], foot[0] - Gorge.cx(-foot[2])) + sink + lift * s;
      const w = minus(foot, hip), l = V.len(w), d = w.map((x) => x / l), A1 = 1.75 * s, B1 = 2.35 * s, L = Math.min(l, A1 + B1 - 0.03), c = (L * L + A1 * A1 - B1 * B1) / (2 * L), hh = Math.sqrt(Math.max(0.01, A1 * A1 - c * c)), n = V.norm(minus([0, 1, 0], d.map((x) => x * d[1]))), knee = hip.map((x, j) => x + d[j] * c + n[j] * hh); this.bone('stLeg', hip, knee, s * 1.65, o); this.bone('stShin', knee, foot, s * 1.6, o); });
  },
  drawLion(l, t) {
    const o = { lit: Gorge.lit(plus(l.p, [0, 4, 0])), seed: 4, flash: l.flash > 0.3 ? 0.35 : 0 }, s = 2.2, q = Q.mul(Q.yaw(l.yaw), Space.turnTo(Math.sin(l.t * 1.9) * 0.14, 0.30 + Math.sin(l.t * 2.7) * 0.06, Math.sin(l.t * 1.3) * 0.05)), b = plus(l.p, [0, lerp(-6, 5.4, l.up) + Math.sin(l.t * 7) * 0.05, 0]); Dune.put('lionBack', plus(b, Q.rot(Q.yaw(l.yaw), [0, -3.4, 3.0])), Q.mul(Q.yaw(l.yaw), Space.turnTo(0, 0.30, 0)), s * 1.55, o); Dune.put('lionHead', b, q, s, o);
    for (const e of [-1, 1]) Dune.put('lionFang', plus(b, Q.rot(q, [e * 0.78 * s, -0.10 * s, -1.10 * s])), Q.mul(q, Q.yaw(-e * (0.48 - l.snap * 0.62))), [e * s, s, s], o);
  },
};
const lerp3 = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));

{ const S0 = { step: Strider.step, reset: Strider.reset, aim: Strider.aim, mid: Strider.mid, drawFoes: Strider.drawFoes, tips: Strider.tips, route: Strider.route };
Object.assign(Strider, {
  reset(keep) { Gorge.nests = []; Sting.reset(); S0.reset.call(this, keep); },
  step(dt, c) { S0.step.call(this, dt, c); if (this === Strider && Gorge.basin && this.d > Gorge.basin.a - 60) { const q = Gorge.basin; if (this.d < q.b - 60) this.wait = Math.max(this.wait, 1); this.trap = Math.max(this.trap, 4); Sting.step(this, dt); } },
  // 敵がいなければ、怪物にねらいが合う
  aim() { S0.aim.call(this); if (this !== Strider || this.target) return; const d = this.dir(Player.yaw); let m = 1e9; for (const a of [...Sting.list, Sting.lion]) { if (!a || !a.p || a.hp <= 0 || a.gone || a.up < 0.5) continue; const x = a.p[0] - Player.p[0], z = a.p[2] - Player.p[2], l = Math.hypot(x, z), g = Math.acos(clamp((x * d[0] + z * d[2]) / l, -1, 1)) - 3 / l; if (l < 130 && l > 4 && g < 0.13 && g < m) { m = g; this.target = a; } } },
  mid(e) { return e.lion ? plus(e.p, [0, 5.8, 0]) : e.beast && e.nest ? Sting.mid(e) : S0.mid.call(this, e); },
  drawFoes(t, dt, eye) { S0.drawFoes.call(this, t, dt, eye); if (this === Strider && Gorge.basin) Sting.draw(this, t); },
  route() { const r = S0.route.call(this), A = Gorge.ant; if (this === Strider && A && this.d < A.d) (r.marks = r.marks || []).push({ d: A.d, c: 'bad', r: 4 }); return r; },
  tips() {
    if (this !== Strider || this.drop || Game.dead || this.clear) return S0.tips.call(this); const T = Touch.on, A = Gorge.ant, l = Sting.lion, b = Sting.list.find((a) => a.hp > 0 && !a.leave); if (A && l && l.told) { const x = A.d - this.d, far = Math.hypot(x, A.u - this.u); if (far < A.r) return `<b>引きずりこまれる！</b>${T ? 'スティックを左右いっぱいに倒し、上で加速して外へ' : '← →を押し、↑で加速して外へ'}`; if (x > 0 && x < 112) return `<b>巨大アリ地獄だ！</b>${A.u > this.u ? '左' : '右'}へ大きくよけて、ふちを回れ`; }
    if (b) return b.d > this.d ? '<b>巨大サソリだ！</b>赤い輪に針が来る。輪から外れて、撃ち続けろ' : `<b>サソリが追ってくる！</b>${T ? 'スティックを上' : '↑'}で加速して、逃げきれ`; return S0.tips.call(this);
  },
}); }
