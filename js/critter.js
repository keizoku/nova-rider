'use strict';
// 広い所を走る動物たち。荒野の砂漠を横切る、この星の生き物スナワタリの群れ、雪の森を逃げてくるウサギと、それを追うキタキツネ
//   敵ではない。間を抜けるか、跳び越える。ビームが近くをかすめると、驚いて足を速める
//   キツネの足の運びは、鹿（js/wild.js）と同じ仕組み。スナワタリの体と走り方は js/nomad.js
const CRITTER = { nomad: { size: 1.72, v: 12.2, r: [1.5, 1.9], tall: 1.42, hurt: 14, bound: 7.05 }, fox: { size: 0.95, v: 11, r: [1.3, 1.3], tall: 1.15, hurt: 7, bound: 4.4 }, hare: { size: 1.25, v: 12, r: [0.8, 0.8], tall: 0.7, hurt: 3, bound: 2.6 } };
{
  const F = [0.93, 0, 0], O = [0.315, 0.092, 0.018], OW = [0.50, 0.455, 0.40], K = [0.016, 0.012, 0.010], H = [0.235, 0.180, 0.130], HW = [0.58, 0.56, 0.53], P = [0.62, 0.36, 0.32];
  const eye = (S, x, y, z, r) => S.both((s) => S.path([[s * x, y, z + r], [s * (x + r * 0.35), y, z], [s * x, y, z - r]], [r * 0.5, r, r * 0.5], [0.02, 0.014, 0.010], [0.2, 0, 0], 8)), path = (P, R, c, n = 14) => (S = new Shape()).path(P, R, c, F, n), RED = [0.225, 0.058, 0.012], blend = (a, b, t) => a.map((x, i) => lerp(x, b[i], clamp(t, 0, 1))); let S;
  // 点の間を、なめらかな曲線でうめる
  const curve = (L, n) => Array.from({ length: n + 1 }, (_, i) => { const x = i / n * (L.length - 1), j = Math.min(L.length - 2, Math.floor(x)), f = x - j, g = (k) => L[clamp(k, 0, L.length - 1)]; return L[0].map((_, c) => { const [a, b, d, e] = [-1, 0, 1, 2].map((k) => g(j + k)[c]); return b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))); }); }), sleek = (R, n = 26) => new Shape().loft(curve(R, n).map((r) => [r[0], Math.max(0.004, r[1]), Math.max(0.004, r[2]), r[3]]), O, F, 28), tube = (P, R, n = 22) => new Shape().path(curve(P, n), curve(R.map((r) => [r]), n).map((r) => Math.max(0.003, r[0])), O, F, 20);
  // 場所と面の向きで色を決める
  const dye = (S, f) => { const d = S.d; for (let i = 0; i < d.length; i += 12) { const c = f([d[i], d[i + 1], d[i + 2]], [d[i + 3], d[i + 4], d[i + 5]]); d[i + 6] = c[0]; d[i + 7] = c[1]; d[i + 8] = c[2]; } return S; };
  // 毛の房。面の上に、後ろへ寝かせた細い三角を散らす
  const coat = (S, n, len, lift, way = [0, -0.12, 1]) => { const d = S.d, T = d.length / 36, R = makeRng(41 + n), out = [], area = []; let sum = 0; for (let t = 0; t < T; t++) { const q = (k) => d.slice(t * 36 + k * 12, t * 36 + k * 12 + 3); sum += V.len(V.cross(minus(q(1), q(0)), minus(q(2), q(0)))); area.push(sum); } for (let i = 0; i < n; i++) { const r = R() * sum; let a = 0, b = T - 1; while (a < b) { const m = (a + b) >> 1; if (area[m] < r) a = m + 1; else b = m; } let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const at = (o) => [0, 1, 2].map((k) => d[a * 36 + o + k] * (1 - u - v) + d[a * 36 + 12 + o + k] * u + d[a * 36 + 24 + o + k] * v), p = at(0), N = V.norm(at(3)), c = ((m) => at(6).map((x) => x * m))(0.72 + R() * 0.62), k = V.dot(way, N), w = V.norm(plus(plus(way, N, -k), [R() - 0.5, R() - 0.5, R() - 0.5], 0.5)), s = V.norm(V.cross(w, N)), L = len * (0.6 + R() * 0.7), W = L * 0.13, tip = plus(plus(p, w, L), N, lift * (0.4 + R())), low = plus(p, N, -0.004); for (const [q, h] of [[plus(low, s, W), 1], [plus(low, s, -W), 1], [tip, 1.18]]) out.push(...q, ...N, ...c.map((x) => x * h), ...F); } for (const x of out) d.push(x); return S; };
  Object.assign(BEASTS, {
    // キタキツネ。赤茶の体に白い胸、黒い足先、先の白い太い尾。面はなめらかにつなぎ、色は位置でぼかし、上に毛の房を重ねる
    foxFront() { S = sleek([[-0.84, 0.035, 0.055, 0.035], [-0.76, 0.095, 0.125, 0.025], [-0.64, 0.135, 0.185, 0.00], [-0.48, 0.152, 0.222, -0.030], [-0.30, 0.150, 0.222, -0.040], [-0.10, 0.144, 0.200, -0.025], [0.10, 0.134, 0.176, -0.005], [0.26, 0.105, 0.140, 0.005], [0.34, 0.035, 0.050, 0.01]]); dye(S, (p, n) => blend(blend(O, RED, soft(0.02, 0.20, p[1])), OW, soft(-0.02, -0.17, p[1] + p[2] * 0.05) * soft(0.25, -0.55, n[1]) + soft(-0.62, -0.80, p[2]) * soft(0.06, -0.04, p[1]))); return coat(S, 620, 0.105, 0.030); },
    foxRear() { S = sleek([[-0.26, 0.040, 0.060, 0.00], [-0.16, 0.110, 0.145, 0.00], [0.00, 0.132, 0.172, 0.005], [0.18, 0.138, 0.180, 0.015], [0.36, 0.146, 0.190, 0.022], [0.52, 0.125, 0.165, 0.030], [0.64, 0.070, 0.095, 0.045], [0.69, 0.020, 0.030, 0.05]]); dye(S, (p, n) => blend(blend(O, RED, soft(0.03, 0.18, p[1])), OW, soft(-0.04, -0.15, p[1]) * soft(0.1, -0.6, n[1]))); return coat(S, 520, 0.105, 0.028); },
    foxTail() { S = tube([[0, 0.03, -0.03], [0, -0.10, 0.03], [0, -0.30, 0.09], [0, -0.54, 0.11], [0, -0.78, 0.07], [0, -0.96, 0.00], [0, -1.10, -0.07]], [0.045, 0.072, 0.118, 0.148, 0.138, 0.088, 0.008]); dye(S, (p) => blend(blend(O, [0.13, 0.055, 0.022], 0.35 * soft(-0.35, -0.75, p[1])), OW, soft(-0.80, -0.90, p[1]))); return coat(S, 760, 0.17, 0.055, [0, -1, 0]); },
    foxNeck() { S = tube([[0, -0.08, 0.16], [0, 0.00, 0.04], [0, 0.10, -0.08], [0, 0.20, -0.19], [0, 0.28, -0.28], [0, 0.31, -0.32]], [0.150, 0.160, 0.142, 0.122, 0.108, 0.080]); dye(S, (p, n) => blend(O, OW, soft(0.15, -0.55, n[1] + n[2] * 0.75))); return coat(S, 520, 0.12, 0.040, [0, -0.55, 0.8]); },
    foxHead() {
      // 頭からほお、細い鼻先まで、ひと続きの面
      S = sleek([[-0.392, 0.014, 0.012, -0.030], [-0.375, 0.026, 0.022, -0.030], [-0.33, 0.034, 0.030, -0.030], [-0.26, 0.043, 0.039, -0.022], [-0.19, 0.060, 0.054, -0.008], [-0.13, 0.092, 0.080, 0.012], [-0.06, 0.120, 0.103, 0.026], [0.02, 0.122, 0.110, 0.030], [0.09, 0.096, 0.094, 0.018], [0.15, 0.040, 0.045, 0.01]], 30); dye(S, (p, n) => blend(O, OW, Math.min(1, soft(0.012, -0.030, p[1] + Math.max(0, -p[2] - 0.2) * 0.12) + soft(0.070, 0.105, Math.abs(p[0])) * soft(0.03, -0.03, p[1])))); coat(S, 420, 0.055, 0.014, [0, -0.15, 1]);
      S.both((s) => {      // ほおの長い毛、立った大きな耳、つり上がった目
        for (let i = 0; i < 26; i++) { const a = (i % 13) / 12, k = i > 12 ? 1 : 0, y = 0.040 - a * 0.120, j = Math.sin(i * 7.3) * 0.5, l = 0.8 + 0.4 * Math.abs(Math.sin(i * 3.1)); S.path([[s * (0.096 - a * 0.030), y, -0.045 + k * 0.045], [s * (0.120 - a * 0.030), y - 0.016 + j * 0.010, 0.012 + k * 0.045], [s * (0.128 - a * 0.030 + l * 0.012), y - 0.040 + j * 0.02, 0.040 + k * 0.045 + l * 0.030]], [0.013, 0.010, 0.001], blend(O, OW, soft(0.15, 0.45, a + j * 0.2)).map((x) => x * (0.86 + 0.26 * l)), F, 5); }
        const ear = (k, z, c, m) => { const L = 12, at = (t, u) => { const w = 0.074 * k * Math.pow(1 - t, 0.62) * (1 - 0.18 * (1 - t) ** 4), x = 0.074 + t * 0.040, y = 0.084 + t * 0.170 * (k < 1 ? 0.90 : 1) + (k < 1 ? 0.012 : 0), b = Math.cos(u * 1.5); return [s * (x + u * w), y, 0.020 + z + t * 0.018 - (1 - b) * w * 0.55 + b * 0.022]; }; for (let i = 0; i < L; i++) for (let j = -6; j < 6; j++) { const q = [at(i / L, j / 6), at(i / L, (j + 1) / 6), at((i + 1) / L, (j + 1) / 6), at((i + 1) / L, j / 6)], n = V.norm(V.cross(minus(q[1], q[0]), minus(q[3], q[0]))).map((x) => x * s * m), col = c(i / L); for (const e of [0, 1, 2, 0, 2, 3]) S.d.push(...q[e], ...n, ...col, ...F); } };
        ear(1, 0.012, (t) => blend(O, K, soft(0.35, 0.80, t)), 1); ear(0.80, -0.004, (t) => blend([0.50, 0.42, 0.35], [0.26, 0.16, 0.11], t), -1); for (let i = 0; i < 5; i++) S.path([[s * (0.046 + i * 0.010), 0.100, 0.006], [s * (0.056 + i * 0.010), 0.150 + (i % 2) * 0.025, 0.010]], [0.008, 0.001], OW, F, 5);
        S.path([[s * 0.047, 0.026, -0.182], [s * 0.066, 0.040, -0.163], [s * 0.088, 0.052, -0.134]], [0.004, 0.0165, 0.004], K, F, 9); S.path([[s * 0.057, 0.034, -0.182], [s * 0.069, 0.043, -0.169], [s * 0.081, 0.049, -0.152]], [0.003, 0.0120, 0.003], [0.42, 0.20, 0.03], [0.18, 0, 0], 9); S.path([[s * 0.070, 0.036, -0.181], [s * 0.071, 0.050, -0.178]], [0.0045, 0.0045], [0.006, 0.005, 0.004], [0.12, 0, 0], 7);
        S.path([[s * 0.012, -0.052, -0.365], [s * 0.034, -0.050, -0.28], [s * 0.052, -0.036, -0.20]], [0.003, 0.0045, 0.002], K, F, 5); });
      S.path([[0, -0.014, -0.372], [0, -0.020, -0.398], [0, -0.034, -0.402]], [0.012, 0.0205, 0.009], [0.012, 0.010, 0.010], [0.30, 0, 0], 12); return S;
    },
    foxHaunch() { S = tube([[0, 0.20, 0.03], [0, 0.14, 0.03], [0, 0.04, 0.02], [0, -0.08, 0.005], [0, -0.20, -0.005], [0, -0.30, 0], [0, -0.37, 0]], [0.012, 0.075, 0.118, 0.120, 0.090, 0.062, 0.046]); dye(S, () => O); return coat(S, 260, 0.09, 0.022, [0, -1, 0.3]); },
    foxGaskin() { S = tube([[0, 0.04, 0], [0, -0.05, 0.010], [0, -0.16, 0.014], [0, -0.28, 0.008], [0, -0.42, 0.01]], [0.046, 0.056, 0.046, 0.034, 0.028]); dye(S, (p) => blend(O, K, soft(-0.12, -0.34, p[1]))); return coat(S, 120, 0.055, 0.010, [0, -1, 0]); },
    foxArm() { S = tube([[0, 0.12, 0], [0, 0.05, 0], [0, -0.05, 0], [0, -0.18, 0], [0, -0.32, 0], [0, -0.44, 0]], [0.012, 0.044, 0.060, 0.047, 0.035, 0.031]); dye(S, (p) => blend(O, K, soft(-0.08, -0.32, p[1]))); return coat(S, 130, 0.055, 0.010, [0, -1, 0]); },
    foxCannon() { S = tube([[0, 0.03, 0], [0, -0.06, 0], [0, -0.20, 0], [0, -0.32, 0], [0, -0.385, -0.005], [0, -0.415, -0.035], [0, -0.42, -0.075]], [0.026, 0.028, 0.025, 0.027, 0.034, 0.034, 0.014]); dye(S, () => K); return S; },
    // ウサギ。体の中心が原点。前は -Z
    hareBody() { S = new Shape(); S.loft([[-0.24, 0.05, 0.06, 0.03], [-0.17, 0.085, 0.10, 0.02], [-0.04, 0.105, 0.120, 0.02], [0.10, 0.125, 0.145, 0.03], [0.21, 0.105, 0.125, 0.02], [0.29, 0.04, 0.05, 0.01]], H, F, 18); S.loft([[-0.18, 0.06, 0.05, -0.055], [0.02, 0.085, 0.05, -0.085], [0.20, 0.075, 0.05, -0.075]], HW, F, 12); S.path([[0, 0.05, 0.27], [0, 0.09, 0.33], [0, 0.11, 0.36]], [0.040, 0.050, 0.020], HW, F, 10);
      S.path([[0, 0.08, -0.20], [0, 0.125, -0.27], [0, 0.120, -0.34], [0, 0.085, -0.41], [0, 0.072, -0.435]], [0.070, 0.078, 0.070, 0.045, 0.020], H, F, 14); S.path([[0, 0.055, -0.30], [0, 0.058, -0.40]], [0.045, 0.030], HW, F, 10); S.both((s) => { S.path([[s * 0.030, 0.185, -0.275], [s * 0.050, 0.275, -0.235], [s * 0.062, 0.365, -0.175], [s * 0.066, 0.405, -0.145]], [0.018, 0.032, 0.026, 0.005], H, F, 10); S.path([[s * 0.036, 0.215, -0.275], [s * 0.056, 0.30, -0.235], [s * 0.065, 0.365, -0.192]], [0.010, 0.018, 0.006], P, F, 8); S.path([[s * 0.063, 0.385, -0.165], [s * 0.066, 0.412, -0.143]], [0.018, 0.004], K, F, 6); }); eye(S, 0.066, 0.135, -0.335, 0.014); return S; },
    hareHind() { S = path([[0, 0.05, 0], [0, -0.03, 0.01], [0, -0.13, 0.02]], [0.050, 0.075, 0.034], H, 12); S.path([[0, -0.12, 0.03], [0, -0.19, 0.00], [0, -0.205, -0.10]], [0.026, 0.024, 0.026], HW, F, 10); return S; },
    hareFore: () => path([[0, 0.04, 0], [0, -0.05, 0], [0, -0.17, 0], [0, -0.20, -0.03]], [0.036, 0.034, 0.020, 0.024], H, 10),
  });
}
const Critter = {
  herd: [], plan: [], say: 0, note: '',
  reset(S) {
    this.herd = []; this.plan = []; this.say = 0; const add = (d, kind) => this.plan.push({ d, kind });
    if (S === Sled) { const p = Gorge.plains.find((p) => p.wood); if (p) { add(p.a + 42, 'chase'); add(p.dip.b + 70, 'cross'); } const f = Gorge.plains.find((p) => p.lake); if (f) add(f.b - 40, 'hares'); }
    else { const b = Gorge.basin; if (b) add(b.a + (Gorge.ant ? PIT.at + 165 : 90), 'nomad'); }
  },
  add(kind, d, u, vd, vu, o = {}) { const c = CRITTER[kind], v = Math.hypot(vd, vu); this.herd.push({ kind, d, u, h: Math.atan2(vu, vd), to: Math.atan2(vu, vd), v, v0: v, run: Math.random() * 9, size: c.size * (0.9 + Math.random() * 0.2), t: 0, hop: 0, bank: 0, q: 0, ...o }); },
  send(S, e) {
    const G = Game, pace = Math.max(24, S.speed), R = Math.random, s = R() < 0.5 ? -1 : 1, low = Touch.on;
    if (e.kind === 'nomad') {
      // 3列の群れ。こちらが着くころに、まん中が前を通る
      const D = S.d + 128, T = 128 / pace, V = CRITTER.nomad.v, n = low ? 13 : 17; for (let i = 0; i < n; i++) { const row = i % 3, back = V * T + (i - n / 2) * 4.7 + R() * 2.2; this.add('nomad', D + (row - 1) * 8.5 + R() * 3.5, S.u * 0.6 + s * back, 0, -s * V, { w: s, young: i % 6 === 4 }); } for (const a of this.herd) if (a.young) a.size *= 0.62; this.say = 5; this.note = 'nomad'; G.sfx('スナワタリの群れだ!!', 1.5); Sound.burst(0.5, 130, 60, 2.4, 'lowpass'); return;
    }
    if (e.kind === 'cross') { const T = 105 / pace; for (let i = 0; i < 4; i++) { const w = i % 2 ? s : -s; this.add('fox', S.d + 105 + i * 13 + R() * 5, S.u + w * (CRITTER.fox.v * (T + i * 0.33) + (R() - 0.5) * 3), -2.5, -w * CRITTER.fox.v); } this.say = 4; this.note = 'fox'; G.sfx('キタキツネだ!', 1.3); this.yelp(); return; }
    // ウサギが、こちらへ逃げてくる。うしろからキツネが追う
    const n = low ? 7 : 10; for (let i = 0; i < n; i++) this.add('hare', S.d + 105 + R() * 34, S.u + (i - (n - 1) / 2) * 3.4 + (R() - 0.5) * 2, -CRITTER.hare.v * (0.85 + R() * 0.3), (R() - 0.5) * 5); if (e.kind === 'chase') for (const w of [-1, 1]) this.add('fox', S.d + 150 + R() * 8, S.u + w * (4 + R() * 4), -CRITTER.fox.v * 1.15, -w * 1.5); this.say = 4.5; this.note = 'hare'; G.sfx(e.kind === 'chase' ? 'ウサギが逃げてくる!' : 'ウサギの群れだ!', 1.3);
  },
  yelp() { Sound.tone(0.12, 900, 620, 0.10, 'triangle'); setTimeout(() => Sound.tone(0.12, 1050, 560, 0.16, 'triangle'), 170); },
  step(S, dt) {
    const G = Game; this.say -= dt; if (this.plan.some((e) => e.kind === 'nomad')) Nomad.make(); for (const e of this.plan) if (!e.done && S.d > e.d && !S.drop && !(Pit.s && Pit.s.orb && S === Strider)) { e.done = true; if (!G.dead && !S.clear && S.d < e.d + 220) this.send(S, e); }
    if (!this.herd.length) return; if (!S.clear && this.herd.some((a) => a.d > S.d)) S.wait = Math.max(S.wait, 1.2); let thunder = 0;
    for (const a of this.herd) {
      const c = CRITTER[a.kind], x = a.d - S.d, y = a.u - S.u; a.t += dt; let to = a.to;
      // 木や岩をよける。ウサギは、ときどき向きを変える
      let push = 0; Gorge.around(a.d, 12, (o) => { if (!o.tall) return; const p = o.d - a.d, q = o.u - a.u, b = p * Math.cos(a.h) + q * Math.sin(a.h), l = -p * Math.sin(a.h) + q * Math.cos(a.h), g = o.r + 1.3 - Math.abs(l); if (b > -1 && b < 9 && g > 0) push -= Math.sign(l || 1) * g * 1.6; });
      if (a.kind === 'hare') { if ((a.zig = (a.zig ?? Math.random()) - dt) < 0) { a.zig = 0.5 + Math.random() * 0.7; a.off = (Math.random() - 0.5) * 1.3; } to += a.off || 0; }
      if (a.scare > 0) { a.scare -= dt; a.v = damp(a.v, a.v0 * 1.5, 4, dt); } else a.v = damp(a.v, a.v0, 2, dt);
      const turn = clamp(wrap(to - a.h) * 3 + clamp(push, -3, 3), -4, 4); a.h += turn * dt; a.bank = damp(a.bank, clamp(-turn * 0.08, -0.2, 0.2), 6, dt); a.d += Math.cos(a.h) * a.v * dt; a.u += Math.sin(a.h) * a.v * dt; const W = Gorge.wide(a.d, a.u < 0 ? -1 : 1) + 6; a.out = Math.abs(a.u) > W && a.u * Math.sin(a.h) > 0;
      const B = c.bound * a.size / c.size; a.run += a.v * dt; const q = a.run / B % 1, leap = (f, t, h) => q > f && q < t ? h * Math.sin((q - f) / (t - f) * Math.PI) : 0; if (q < a.q) { if (Math.abs(x) < 80 && x > -4) { const f = Math.hypot(x, y); if (a.kind === 'nomad') { thunder = Math.max(thunder, 1 - f / 110); if (f < 90) S.puff([Gorge.cx(a.d) + a.u, Gorge.floor(a.d, a.u) + 0.3, -a.d], 1.7); } else if (f < 60) S.puff([Gorge.cx(a.d) + a.u, Gorge.floor(a.d, a.u) + 0.1, -a.d], 0.5); } } a.q = q;
      a.hop = a.kind === 'nomad' ? 0 : a.kind === 'hare' ? 0.42 * Math.max(0, Math.sin(q * Math.PI)) : (leap(0.22, 0.52, 0.26) + leap(0.72, 1, 0.08)) * 0.45; a.p = [Gorge.cx(a.d) + a.u, Gorge.floor(a.d, a.u), -a.d];
      const y1 = Math.atan2(-(Math.sin(a.h) + Gorge.slope(a.d) * Math.cos(a.h)), Math.cos(a.h)); a.yaw = y1;
      if (a.done || G.dead || S.clear || S.drop) continue; const [rd, ru] = c.r, k = a.size / c.size;
      if (Math.abs(x) < rd * Math.max(k, 0.7) && Math.abs(y) < ru * Math.max(k, 0.7) && S.h - a.p[1] < c.tall * a.size + a.hop) { a.done = 1; a.scare = 1.5; S.hurt(c.hurt, S.p || Player.p); S.speed *= a.kind === 'nomad' ? 0.5 : a.kind === 'fox' ? 0.7 : 0.85; S.slide = (Math.sign(-y) || 1) * (a.kind === 'nomad' ? 10 : 6); Sound.thud(a.kind === 'nomad' ? 0.9 : 0.4); a.to += Math.sign(y || 1) * 0.6; G.sfx(a.kind === 'nomad' ? 'スナワタリにぶつかった!' : a.kind === 'fox' ? 'キツネにぶつかった!' : 'ウサギにつまずいた!', 1.1); if (a.kind === 'fox') this.yelp(); }
      else if (x < -rd) { a.done = 1; if (Math.abs(y) < 5) { const over = Math.abs(y) < ru; G.score += over ? 60 : 30; if (!(G.time - this.last < 0.9)) { this.last = G.time; if (over) G.sfx('跳び越えた!', 1); } } }
    }
    if (thunder > 0 && (this.rumble = (this.rumble || 0) - dt) < 0) { this.rumble = 0.13; Sound.thud(0.22 * thunder); if (!G.calm) G.shake = Math.max(G.shake, 0.16 * thunder); }
    for (const b of S.bolts) if (b.mine) for (const a of this.herd) if (a.p && !(a.scare > 0) && Math.hypot(a.p[0] - b.p[0], a.p[1] + a.size * 0.8 - b.p[1], a.p[2] - b.p[2]) < 3.5) a.scare = 1.5;
    if (this.plan.every((e) => e.done) && !this.herd.some((a) => a.d > S.d) && this.note === 'nomad' && !this.over && !G.dead) { this.over = 1; G.score += 300; G.sfx('群れを切り抜けた!!', 1.3); }
    this.herd = this.herd.filter((a) => a.d - S.d > -25 && a.t < 22 && !a.out);
  },
  draw(S) {
    const rx = (a) => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], rz = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)], keep = WILD.bound; for (const a of this.herd) {
      if (!a.p) continue; const lit = Gorge.lit(plus(a.p, [0, a.size, 0])), o = { lit, seed: a.size * 7 }, s = a.size; const g = Q.yaw(a.yaw), lean = Q.mul(Q.mul(g, rx(-Math.atan((Gorge.floor(a.d - 1, a.u) - Gorge.floor(a.d + 1, a.u)) / 2 * Math.cos(a.h)))), Q.inv(g)), on = (m, p, q, z, u) => Dune.put(m, plus(a.p, Q.rot(lean, minus(p, a.p))), Q.mul(lean, q), z, u); if (a.kind === 'hare') { this.hare(a, o, rx, on); continue; } if (a.kind === 'nomad') { on(Nomad.frame(a.q), a.p, Q.mul(g, rz(a.bank)), s, o); continue; }
      const kind = a.kind, neck = {}, tip = [0, 0.28, -0.28]; WILD.bound = CRITTER[kind].bound * s / CRITTER[kind].size;
      // キツネは足が短い。胴を下げ、足の骨は、関節の場所に合わせて縮める
      const low = kind === 'fox' ? 0.60 : 1, BONE = { deerArm: DEER.arm, deerCannon: DEER.cannon, deerHaunch: DEER.haunch, deerGaskin: DEER.gaskin }, y0 = a.p[1], sink = (p) => [p[0], y0 + (p[1] - y0) * low, p[2]];
      const put = (m, p, q, z, u) => {
        const n = m.replace('deer', kind); if (low < 1 && BONE[m]) { const l = BONE[m] * z, e = sink(plus(p, Q.rot(q, [0, -l, 0]))), b = sink(p), d = minus(b, e), k = V.len(d); on(n, b, Q.basis(d, Q.rot(q, [0, 0, 1])), [z, z * k / l, z], o); return; }
        if (low < 1 && m !== 'deerHead') p = plus(p, [0, -(1 - low) * (1.0 * s + a.hop), 0]); if (m === 'deerNeck') { if (kind === 'fox') q = Q.mul(q, rx(-0.42)); neck.p = p; neck.q = q; } if (m === 'deerHead') p = plus(neck.p, Q.rot(neck.q, tip.map((x) => x * z))); if (m === 'deerTail') q = Q.mul(q, rx(0.42)); on(n, p, q, z, o);
      };
      Wild.deer.call({ shine() {} }, a, put, rx, rz, o);
    } WILD.bound = keep;
  },
  // 後ろ足でけって体をのばし、着地で丸くなる
  hare(a, o, rx, on) { const s = a.size, w = a.q, g = Q.yaw(a.yaw), tilt = 0.42 * Math.cos(w * Math.PI), q = Q.mul(g, rx(tilt)), c = plus(a.p, [0, 0.21 * s + a.hop, 0]), at = (v) => plus(c, Q.rot(q, v.map((x) => x * s))), str = Math.sin(w * Math.PI); on('hareBody', c, q, [s, s * (1 - 0.06 * str), s * (0.92 + 0.16 * str)], o); for (const e of [-1, 1]) { on('hareHind', at([e * 0.085, -0.02, 0.15]), Q.mul(g, rx(lerp(0.15, -1.35, Math.min(1, str * 1.4)) + (w > 0.6 ? (w - 0.6) * 3.2 : 0))), s, o); on('hareFore', at([e * 0.055, -0.05, -0.15]), Q.mul(g, rx(w < 0.5 ? 0.9 * str : 1.15 * str)), s, o); } },
  tip(S) { if (!(this.say > 0) || Game.dead || S.clear || S.drop || !this.herd.length) return null; return this.note === 'nomad' ? '<b>スナワタリの群れが横切る！</b>すき間をねらって抜けるか、跳び越えろ' : this.note === 'fox' ? '<b>キタキツネが横切る！</b>よけるか、跳び越えろ' : '<b>ウサギが逃げてくる！</b>間をぬうか、跳び越えろ'; },
};
for (const S of [Strider, Sled]) { const S0 = { step: S.step, reset: S.reset, tips: S.tips, drawFoes: S.drawFoes }; Object.assign(S, {
  reset(keep) { S0.reset.call(this, keep); if (this === S) { Critter.over = 0; Critter.reset(S); } },
  step(dt, c) { S0.step.call(this, dt, c); if (this === S) Critter.step(S, dt); },
  tips() { return this === S && Critter.tip(S) || S0.tips.call(this); },
  drawFoes(...a) { if (this === S) Critter.draw(S); return S0.drawFoes.apply(this, a); },
}); }
