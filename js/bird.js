'use strict';
// 荒野の騎鳥。大きな走り鳥にまたがり、谷を駆け抜けながら、機械の追っ手と戦う。
//   谷の曲がりには自動で沿う。左右で横へ動き、スペースで跳ぶ（押し続けると、羽ばたいて長く跳ぶ）
//   裂け目と低い岩は跳び越え、岩の柱はよける。横に並んだ敵には、寄せると蹴りが出る。上から踏んでも倒せる
// 撃つ、火花、爆発、画面の表示は、森の疾走（js/speeder.js）と同じ物を使う。描くのは js/dune.js
// 走り方。大きな歩幅で地面を蹴り、両足が宙に浮く。duty は足が地面にある割合で、足が砂の上をすべらない長さにする
const GAIT = {
  span: 2.35,
  // 振る足の道すじ [進み, 前後, 高さ, 足先の傾き]。後ろへ蹴り上げ、たたんで運び、前へ大きく伸ばす
  swing: [[0, 1.235, 0.20, -0.70], [0.20, 1.44, 0.88, -1.50], [0.42, 0.55, 1.16, -1.30], [0.62, -0.55, 1.02, -0.70], [0.82, -1.34, 0.56, 0.18], [1, -1.115, 0, 0]],
  of(speed, size) { const amp = clamp(0.55 + speed / 55, 0.6, 1.1), cad = clamp(1.25 + speed * 0.034, 1.3, 2.5) / Math.sqrt(size / 1.1); return { amp, cad, duty: clamp(this.span * size * amp * cad / Math.max(speed, 1), 0.16, 0.6) }; },
  leg(f, duty) {
    if (f < duty) { const t = f / duty, e = clamp((t - 0.55) / 0.45, 0, 1); return [-1.115 + this.span * t, 0.20 * e * e, -0.70 * e * e]; }
    const K = this.swing, t = (f - duty) / (1 - duty); let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], w = c[0] - b[0], u = (t - b[0]) / w, u2 = u * u, u3 = u2 * u;
    return [1, 2, 3].map((k) => (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * w * (c[k] - a[k]) / (c[0] - a[0]) + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * w * (d[k] - b[k]) / (d[0] - b[0]));
  },
};
const BIRD = {
  cruise: 25, boost: 36, slow: 14, side: 0.62,      // 速さ m/s と、横へ向ける角度の上限
  jump: 10.5, fall: 27, float: 14, glide: 1.15,     // 跳ぶ勢い、落ちる強さ、押している間の落ちる強さ、羽ばたける長さ（秒）
  fire: 0.17, bolt: 210, kick: 0.55, reach: 3.9,
  size: 1.15,
};
// 羽根1枚。p から dir へのび、nor の側へ少し反る
Shape.prototype.plume = function (p, dir, nor, len, wid, col, tip = col, curl = 0.18) {
  const d = V.norm(dir), s = V.norm(V.cross(d, nor)), n = V.cross(s, d), at = (t, k) => { const w = [0.45, 1, 0.86, 0.04][t] * wid * k, q = [0, 0.36, 0.72, 1][t]; return [0, 1, 2].map((i) => p[i] + d[i] * len * q + s[i] * w + n[i] * (len * (0.10 * q - curl * q * q) + (k ? 0 : wid * 0.22))); }, c = (t) => col.map((x, i) => lerp(x, tip[i], t / 3));
  for (let t = 0; t < 3; t++) for (const k of [-1, 1]) for (const [a, b] of [[t, 0], [t + 1, 0], [t + 1, k], [t, 0], [t + 1, k], [t, k]]) this.d.push(...at(a, b), ...V.norm([0, 1, 2].map((i) => n[i] + s[i] * b * 0.45)), ...c(a), 1, 0, 0); return this;
};
// 点をなめらかにつなぐ管。首、足、手綱に使う
Shape.prototype.path = function (P, R, col, mat, seg = 14) {
  return this.hull(P.map((p, i) => { const d = V.norm([0, 1, 2].map((k) => P[Math.min(P.length - 1, i + 1)][k] - P[Math.max(0, i - 1)][k])), u = V.norm(V.cross(d, [1, 0.01, 0.02])), w = V.cross(d, u); return Array.from({ length: seg }, (_, j) => { const a = j / seg * Math.PI * 2; return [0, 1, 2].map((k) => p[k] + (u[k] * Math.cos(a) + w[k] * Math.sin(a)) * R[i]); }); }), col, mat, false);
};
const FEATHER = [1, 0, 0], HIDE = [0.8, 0, 0], CLOTH = [0.85, 0, 0];
const PLUME = { dark: [0.050, 0.034, 0.028], brown: [0.155, 0.080, 0.040], sand: [0.42, 0.26, 0.14], cream: [0.62, 0.50, 0.36], teal: [0.012, 0.090, 0.105], amber: [0.46, 0.155, 0.022] }, LEATHER = [0.17, 0.070, 0.028];
const BEASTS = {
  // 胴と尾。向きは -Z が前、地面が y=0
  birdBody() {
    const S = new Shape(), R = makeRng(6), ring = [[-1.02, 0.10, 0.12, 2.16], [-0.85, 0.24, 0.27, 2.12], [-0.5, 0.35, 0.41, 2.06], [0, 0.40, 0.46, 2.04], [0.45, 0.39, 0.42, 2.08], [0.85, 0.27, 0.29, 2.14], [1.12, 0.09, 0.10, 2.20]], C = PLUME; S.loft(ring, C.dark, FEATHER, 20);
    const on = (z) => { let i = 0; while (i < ring.length - 2 && ring[i + 1][0] < z) i++; const a = ring[i], b = ring[i + 1], t = clamp((z - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3].map((k) => lerp(a[k], b[k], t)); };
    for (let i = 0; i < 27; i++) { const z = 1.02 - i * 0.076, [w, h, y] = on(z), n = Math.max(7, Math.round((w + h) * 24)); for (let j = 0; j < n; j++) { const a = (j + (i % 2) * 0.5 + R() * 0.3) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); if (s > 0.86 && Math.abs(z) < 0.42) continue; const nor = V.norm([c / w, s / h, 0]), p = [c * w * 0.97, y + s * h * 0.97, z], low = s < -0.35, base = low ? C.cream : s > 0.45 ? C.dark : R() < 0.35 ? C.sand : C.brown, tip = low ? C.cream : z > 0.55 ? C.teal : C.sand; S.plume(p, [c * 0.20, -0.22 - Math.abs(c) * 0.25 + s * 0.12, 1], nor, 0.27 + R() * 0.13, 0.060 + R() * 0.02, base.map((x) => x * (0.75 + R() * 0.5)), tip.map((x) => x * (0.7 + R() * 0.4)), 0.12); } }
    for (let i = 0; i < 26; i++) { const a = (i / 25 - 0.5) * 2.1, up = i % 3; S.plume([Math.sin(a) * 0.12, 2.20 + up * 0.03, 0.98], [Math.sin(a) * 0.75, 0.55 - up * 0.22 - Math.abs(a) * 0.12, 0.9], [0, 1, -0.4], 0.85 + R() * 0.3, 0.085, up ? C.dark : C.teal, up === 1 ? C.amber : C.teal, 0.34); }
    S.box(0, 2.52, 0.06, 0.20, 0.045, 0.40, LEATHER, HIDE); S.box(0, 2.59, 0.42, 0.17, 0.075, 0.075, LEATHER, HIDE); S.box(0, 2.57, -0.33, 0.07, 0.07, 0.05, LEATHER, HIDE); S.loft([[0.52, 0.17, 0.12, 2.55], [0.60, 0.21, 0.15, 2.55], [0.82, 0.21, 0.15, 2.55], [0.90, 0.17, 0.12, 2.55]], [0.30, 0.24, 0.14], CLOTH, 14);      // 鞍と、丸めた毛布
    for (const z of [-0.22, 0.30]) S.path(Array.from({ length: 21 }, (_, i) => { const a = i / 20 * Math.PI * 2, [w, h, y] = on(z); return [Math.cos(a) * (w + 0.055), y + Math.sin(a) * (h + 0.055), z]; }), Array(21).fill(0.026), LEATHER, HIDE, 8);
    S.both((s) => { S.box(s * 0.45, 2.12, 0.46, 0.085, 0.17, 0.17, LEATHER, HIDE); S.box(s * 0.50, 2.22, 0.46, 0.065, 0.07, 0.18, [0.22, 0.10, 0.04], HIDE); S.box(s * 0.555, 2.13, 0.46, 0.012, 0.035, 0.03, BRASS, METAL); }); return S;
  },
  // 首と頭。根もとが原点
  birdNeck() {
    const S = new Shape(), R = makeRng(14), C = PLUME, P = [[0, -0.12, 0.16], [0, 0.10, -0.07], [0, 0.34, -0.22], [0, 0.62, -0.28], [0, 0.90, -0.28], [0, 1.14, -0.33], [0, 1.32, -0.44]], r = [0.27, 0.215, 0.155, 0.115, 0.098, 0.092, 0.09]; S.path(P, r, C.cream, FEATHER, 16);
    for (let i = 0; i < 26; i++) { const f = i / 25 * 5.4, k = Math.floor(f), t = f - k, p = P[k].map((x, j) => lerp(x, P[k + 1][j], t)), w = lerp(r[k], r[k + 1], t), d = V.norm(P[k].map((x, j) => x - P[k + 1][j])), u = [1, 0, 0], v = V.cross(d, u), n = Math.round(9 + w * 30); for (let j = 0; j < n; j++) { const a = (j + (i % 2) * 0.5) / n * Math.PI * 2, nor = [0, 1, 2].map((q) => u[q] * Math.cos(a) + v[q] * Math.sin(a)), g = 1 - i / 25; S.plume([0, 1, 2].map((q) => p[q] + nor[q] * w * 0.95), d.map((x, q) => x + nor[q] * 0.18), nor, 0.10 + g * 0.17 + R() * 0.04, 0.026 + g * 0.026, (g > 0.72 ? C.brown : g > 0.55 ? C.sand : C.cream).map((x) => x * (0.75 + R() * 0.4)), (g > 0.72 ? C.sand : C.cream).map((x) => x * (0.8 + R() * 0.3)), 0.1); } }
    S.loft([[-0.76, 0.05, 0.05, 1.38], [-0.70, 0.092, 0.096, 1.40], [-0.58, 0.125, 0.135, 1.43], [-0.46, 0.120, 0.132, 1.43], [-0.36, 0.075, 0.085, 1.40]], C.cream, FEATHER, 18);      // 頭
    S.hull([[-0.67, 0.074, 0.070, 1.415], [-0.80, 0.064, 0.060, 1.41], [-0.94, 0.046, 0.044, 1.39], [-1.04, 0.026, 0.030, 1.355], [-1.09, 0.008, 0.014, 1.31]].map(([z, w, h, y]) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return [Math.cos(a) * w, y + Math.sin(a) * h * (Math.sin(a) < 0 ? 0.35 : 1), z]; })), [0.62, 0.30, 0.06], [0.42, 0, 0], false); S.loft([[-0.99, 0.018, 0.012, 1.345], [-0.84, 0.045, 0.020, 1.362], [-0.66, 0.062, 0.030, 1.352]], [0.40, 0.17, 0.04], [0.5, 0, 0], 12);      // くちばし
    S.both((s) => { S.loft([[-0.645, 0.012, 0.018, 1.455, s * 0.112], [-0.62, 0.022, 0.038, 1.455, s * 0.112], [-0.575, 0.022, 0.038, 1.455, s * 0.112], [-0.55, 0.012, 0.018, 1.455, s * 0.112]], [0.75, 0.32, 0.03], [0.2, 0, 0], 12); S.loft([[-0.632, 0.010, 0.012, 1.457, s * 0.128], [-0.610, 0.014, 0.024, 1.457, s * 0.128], [-0.585, 0.010, 0.012, 1.457, s * 0.128]], [0.006, 0.006, 0.008], LENS, 10); S.plume([s * 0.10, 1.50, -0.67], [s * 0.06, 0.02, 1], [s, 0.6, 0], 0.20, 0.028, C.dark, C.dark, 0); S.path([[s * 0.075, 1.375, -0.80], [s * 0.13, 1.36, -0.60], [s * 0.115, 1.30, -0.42], [s * 0.15, 0.85, -0.05], [s * 0.13, 0.48, 0.30]], [0.010, 0.012, 0.012, 0.012, 0.012], LEATHER, HIDE, 6); });      // 目、まゆ、手綱
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 0.9; S.plume([a * 0.10, 1.545, -0.50 + Math.abs(a) * 0.06], [a * 0.9, 0.75 - i % 2 * 0.25, 0.85], [0, 0.8, -0.8], 0.36 + (i % 2) * 0.12, 0.038, C.teal, i % 2 ? C.amber : C.teal, 0.35); } return S;      // とさか
  },
  // 広げたつばさ。根もとが原点、+X へのびる
  birdWing() {
    const S = new Shape(), R = makeRng(23), C = PLUME; S.path([[0, 0, 0], [0.42, 0.05, -0.10], [0.92, 0.03, 0.02], [1.18, 0, 0.12]], [0.10, 0.075, 0.05, 0.02], C.brown, FEATHER, 10);
    for (let i = 0; i < 17; i++) { const t = i / 16, a = 0.10 + t * 1.15; S.plume([t * 1.12, 0.0, 0.02 + t * 0.06], [Math.sin(a) * 1.05, -0.03, Math.cos(a)], [0, 1, 0], 0.62 + Math.sin(t * 2.6) * 0.30, 0.075, C.dark, i % 4 ? C.teal : C.amber, 0.14); }
    for (const [n, y, l, w, c, e] of [[20, 0.035, 0.40, 0.065, C.brown, C.sand], [22, 0.065, 0.24, 0.055, C.sand, C.cream]]) for (let i = 0; i < n; i++) { const t = i / (n - 1), a = 0.1 + t * 0.9; S.plume([t * 1.05, y, -0.08 + t * 0.06], [Math.sin(a), 0, Math.cos(a)], [0, 1, 0], l * (0.85 + R() * 0.3), w, c.map((x) => x * (0.8 + R() * 0.4)), e, 0.12); } return S;
  },
  // 足。関節の間を、長さ1の棒として作る（+Y が上の関節）
  birdThigh() { const S = new Shape(), R = makeRng(31), C = PLUME; S.path([0, 0.12, 0.35, 0.65, 1].map((y) => [0, y, 0]), [0.062, 0.070, 0.105, 0.20, 0.23], [0.42, 0.24, 0.15], HIDE, 14); for (let i = 0; i < 9; i++) { const y = 0.42 + i * 0.072, w = lerp(0.115, 0.23, i / 8), n = 13; for (let j = 0; j < n; j++) { const a = (j + (i % 2) * 0.5) / n * Math.PI * 2, d = [Math.cos(a), 0, Math.sin(a)]; S.plume([d[0] * w, y, d[2] * w], [d[0] * 0.2, -1, d[2] * 0.2], d, 0.20 + R() * 0.08, 0.055, (i < 3 ? C.sand : C.brown).map((x) => x * (0.75 + R() * 0.5)), C.sand, 0.08); } } return S; },
  birdShin() { return new Shape().path([0, 0.06, 0.2, 0.5, 0.85, 0.95, 1].map((y) => [0, y, 0]), [0.050, 0.055, 0.046, 0.044, 0.056, 0.070, 0.058], [0.36, 0.23, 0.16], [0.7, 0, 0], 12); },
  birdFoot() { const S = new Shape(); for (const [a, l, w] of [[-0.12, 0.40, 0.058], [0.55, 0.25, 0.042], [-0.62, 0.20, 0.034]]) { const x = Math.sin(a), z = -Math.cos(a), at = (t, y) => [x * l * t, y, z * l * t]; S.path([at(-0.15, 0.06), at(0.2, 0.065), at(0.6, 0.045), at(0.9, 0.040)], [w * 0.8, w, w * 0.85, w * 0.7], [0.34, 0.21, 0.14], [0.7, 0, 0], 10); S.path([at(0.86, 0.045), at(1.05, 0.035), at(1.25, 0.008)], [w * 0.55, w * 0.42, 0.004], [0.05, 0.035, 0.03], [0.4, 0, 0], 8); } return S; },
  // 乗り手。鞍の上で前にかがむ
  jockey() {
    const S = new Shape(), J = [0.20, 0.105, 0.045], T = [0.055, 0.065, 0.075], H = [0.50, 0.035, 0.025], K = [0.022, 0.02, 0.018], s0 = [0, 3.36, -0.20];
    S.path([[0, 2.58, 0.24], [0, 2.72, 0.22], [0, 2.90, 0.10], [0, 3.05, -0.02], [0, 3.13, -0.07]], [0.165, 0.155, 0.17, 0.165, 0.08], J, CLOTH, 18); S.path([[0, 3.08, -0.05], [0, 3.22, -0.12]], [0.07, 0.065], K, CLOTH, 12); S.box(0, 2.66, 0.23, 0.165, 0.035, 0.15, K, CLOTH); S.box(0, 2.92, 0.27, 0.125, 0.14, 0.06, [0.10, 0.09, 0.055], [0.9, 0, 0]);
    const at = (z, w, h, y) => [z + s0[2], w, h, y + s0[1]]; S.loft([at(-0.19, 0.03, 0.05, 0), at(-0.165, 0.09, 0.105, 0), at(-0.09, 0.142, 0.155, 0), at(0, 0.158, 0.172, 0), at(0.09, 0.145, 0.16, 0), at(0.15, 0.10, 0.115, 0), at(0.18, 0.03, 0.04, 0)], H, [0.3, 0.1, 0], 24); S.loft([at(-0.200, 0.05, 0.025, -0.005), at(-0.165, 0.105, 0.055, 0), at(-0.09, 0.150, 0.062, 0.005), at(-0.03, 0.160, 0.050, 0.01)], [0.012, 0.015, 0.02], LENS, 22, 2.6); S.box(0, s0[1] + 0.15, s0[2] + 0.02, 0.028, 0.022, 0.13, [0.75, 0.70, 0.6], [0.4, 0, 0]);
    S.both((s) => { S.path([[s * 0.10, 2.62, 0.20], [s * 0.34, 2.58, -0.02], [s * 0.47, 2.44, -0.20], [s * 0.49, 2.20, -0.06], [s * 0.48, 1.98, 0.08]], [0.115, 0.105, 0.088, 0.070, 0.058], T, CLOTH, 14); S.path([[s * 0.49, 2.18, -0.05], [s * 0.48, 1.94, 0.10]], [0.078, 0.070], K, CLOTH, 12); S.path([[s * 0.48, 1.90, 0.14], [s * 0.49, 1.86, -0.12]], [0.062, 0.046], K, CLOTH, 10); S.path([[s * 0.48, 2.10, 0.02], [s * 0.50, 1.84, -0.02]], [0.014, 0.014], STEEL, METAL, 6); });
    S.path([[-0.17, 3.02, -0.02], [-0.33, 2.80, -0.10], [-0.30, 2.70, -0.32], [-0.13, 2.72, -0.50]], [0.080, 0.064, 0.055, 0.045], J, CLOTH, 12); S.path([[-0.14, 2.72, -0.48], [-0.09, 2.72, -0.56]], [0.052, 0.046], K, CLOTH, 10); return S;
  },
  // 銃を構えた右うで。肩が原点、-Z へのびる
  gunArm() { const S = new Shape(), J = [0.20, 0.105, 0.045], K = [0.022, 0.02, 0.018]; S.path([[0, 0, 0.02], [0.05, -0.06, -0.24], [0.02, -0.02, -0.50]], [0.080, 0.062, 0.050], J, CLOTH, 12); S.path([[0.02, -0.02, -0.49], [0.01, -0.02, -0.60]], [0.052, 0.046], K, CLOTH, 10); S.box(0.01, -0.03, -0.60, 0.022, 0.075, 0.032, [0.10, 0.05, 0.03], HIDE); S.box(0.01, 0.055, -0.66, 0.026, 0.036, 0.13, GUNMETAL, METAL); S.path([[0.01, 0.062, -0.76], [0.01, 0.062, -0.94]], [0.021, 0.019], STEEL, METAL, 10); S.loft([[-0.955, 0.024, 0.024, 0.062, 0.01], [-0.935, 0.026, 0.026, 0.062, 0.01]], [0.25, 0.8, 1.0], LAMP(1), 12); return S; },
  // 敵。2本足で走る機械
  mechBody() {
    const S = new Shape(), R = makeRng(9), A = [0.10, 0.105, 0.115], P = [0.42, 0.10, 0], E = [0.36, 0.035, 0.04]; S.loft([[-1.15, 0.12, 0.10, 2.10], [-1.0, 0.27, 0.22, 2.14], [-0.4, 0.42, 0.34, 2.18], [0.2, 0.44, 0.36, 2.20], [0.75, 0.32, 0.28, 2.22], [1.0, 0.18, 0.17, 2.22]], A, P, 14, 3.2, true);
    S.hull([[-0.75, 0.16, 2.46], [-0.2, 0.26, 2.60], [0.55, 0.22, 2.58], [0.95, 0.10, 2.44]].map(([z, w, y]) => [[w, y - 0.12, z], [w * 0.7, y, z], [-w * 0.7, y, z], [-w, y - 0.12, z]]), E, P); S.loft([[-1.42, 0.10, 0.075, 2.30], [-1.30, 0.17, 0.12, 2.32], [-0.95, 0.19, 0.15, 2.34], [-0.75, 0.12, 0.10, 2.34]], A, P, 12, 3, true); S.box(0, 2.33, -1.40, 0.10, 0.022, 0.035, [1.0, 0.10, 0.04], LAMP(2.2));
    S.both((s) => { S.tube([s * 0.36, 2.02, -0.2], [s * 0.36, 2.0, -1.35], 0.055, 0.045, GUNMETAL, METAL, 12); S.loft([[-1.40, 0.05, 0.05, 2.0, s * 0.36], [-1.36, 0.055, 0.055, 2.0, s * 0.36]], [1.0, 0.16, 0.06], LAMP(0.8), 10); S.box(s * 0.46, 2.22, 0.1, 0.05, 0.17, 0.42, E, P); S.tube([s * 0.20, 2.34, 0.85], [s * 0.30, 2.62, 1.45], 0.045, 0.028, STEEL, METAL, 10); S.loft([[0.98, 0.075, 0.075, 2.16, s * 0.13], [1.06, 0.07, 0.07, 2.16, s * 0.13]], [1.0, 0.35, 0.10], LAMP(1.3), 12); for (let i = 0; i < 10; i++) S.box(s * (0.12 + R() * 0.28), 1.88 + R() * 0.5, -0.5 + R() * 1.3, 0.03 + R() * 0.06, 0.03 + R() * 0.05, 0.05 + R() * 0.10, R() < 0.4 ? STEEL : GUNMETAL, DULL); }); return S;
  },
  mechThigh() { const S = new Shape(); S.path([0, 0.1, 0.5, 0.9, 1].map((y) => [0, y, 0]), [0.085, 0.09, 0.075, 0.13, 0.15], GUNMETAL, METAL, 12); S.box(0, 0.62, -0.02, 0.105, 0.25, 0.12, [0.30, 0.032, 0.036], [0.42, 0.10, 0]); S.path([[0, 0.12, 0.11], [0, 0.75, 0.15]], [0.026, 0.034], STEEL, METAL, 8); return S; },
  mechShin() { const S = new Shape(); S.path([0, 0.08, 0.45, 0.92, 1].map((y) => [0, y, 0]), [0.055, 0.065, 0.050, 0.085, 0.095], [0.16, 0.165, 0.175], METAL, 12); S.path([[0, 0.25, -0.075], [0, 0.85, -0.10]], [0.022, 0.03], STEEL, METAL, 8); return S; },
  mechFoot() { const S = new Shape(); for (const a of [-0.45, 0, 0.45]) S.hull([[0.02, 0.055, 0.05], [0.22, 0.045, 0.04], [0.40, 0.018, 0.012]].map(([l, w, y]) => [[-w, 0], [-w * 0.6, y * 2], [w * 0.6, y * 2], [w, 0]].map(([x, h]) => [Math.sin(a) * l + Math.cos(a) * x, h, -Math.cos(a) * l + Math.sin(a) * x])), GUNMETAL, METAL); S.box(0, 0.05, 0.12, 0.05, 0.04, 0.10, GUNMETAL, METAL); return S; },
};

const Strider = {
  __proto__: Speeder, ground: true,
  words: { jump: 'ジャンプ', eye: '乗り手', arrive: '荒野へ降下。', unit: '体', body: '体力' },
  cockpit: false, d: 0, u: 0, h: 0, vh: 0, phase: 0, wrecks: [], dust: [], mines: [], fade: 0, high: [2.0, 3.2], dirt: [0.42, 0.27, 0.165],
  flip() { this.cockpit = !this.cockpit; this.cam = null; store.set('saddle', this.cockpit ? '1' : '0'); $('eye').textContent = this.cockpit ? 'うしろ' : '乗り手'; },

  reset(keep) {
    Gorge.rails = false; Gorge.end = 0; this.goalD = 0; if (!this.ice) Gorge.ice = false; Gorge.sea = !!this.sea; Gorge.field = this.field || null; Gorge.turns = this.field ? null : this.sea ? { first: 130, every: 250, R: 42 } : this.ice ? { first: 300, every: 430, R: 46 } : { first: 160, every: 195, R: 46, wild: true }; this.bendJ = -1; Bend.L = []; Bend.head = 0; if (!keep) this.gone = 0; Gorge.sway = this.field || this.sea ? [0, 0] : Trips.sway(); Gorge.seed = this.sea ? 5 + (keep ? Game.stage : 0) : 5 + Trips.salt(); Gorge.cells.clear(); Gorge.falls = []; Dune.last = Dune.was = null;
    Object.assign(this, { d: 0, u: 0, h: Gorge.floor(0, 0), vh: 0, air: false, coyote: 0, buffer: 0, float: 0, drop: false, phase: 0, step0: 0, yaw: Gorge.yaw(0), py: Gorge.yaw(0), roll: 0, spin: 0, speed: 10, slide: 0, energy: 100, cool: 0, stopCool: 0, burst: 0, kickT: -9, kickCool: 0, kickS: 1, wingK: 0, crouch: 0, safe: 0, target: null, wait: 2.6, tip: 0, cam: null, clear: 0, foes: [], bolts: [], bits: [], booms: [], wrecks: [], dust: [], mines: [], met: {}, crags: [], rocks: [], cracks: [], nextCrag: 0, fallT: 0, trap: 7, note: null, callT: 0, callL: 1, said: -9, calm: 1.2, combo: 0, comboT: 0, tail: null, alarm: 0, hurtT: 0, near: new Map(), run: 0, drawn: null, fade: 0, steer: 0, recoil: 0, whirl: 0, skid: 0, twirl: 0, twirl0: 0, peak: 0, turn: 0, grip: 0, squeal: 0 });
    Object.assign(Player, { p: Gorge.at(0, 0), v: [0, 0, -10], yaw: this.yaw, pitch: 0 }); this.begin();
  },
  begin() { this.queue = this.left = 6; this.line = this.plan(Game.wave % 3 ? Game.wave : Game.wave + 1, 6); if (this === Strider) this.plot(); },
  tilt() { return this.whirl > 0 ? this.turn * 0.32 * Math.sin(clamp(this.whirl, 0, 1) * Math.PI) : 0; },      // 回る間は、内側へかたむく
  holding: () => keys.has('Space') || [...Touch.fingers.values()].some((f) => f.kind === 'jump'),

  update(dt) {
    const G = Game, k = (...c) => c.some((x) => keys.has(x)) ? 1 : 0, y = clamp(k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') + Touch.f, -1, 1);
    const ctl = { x: clamp(k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + Touch.r, -1, 1), fire: keys.has('Mouse') || keys.has('KeyE') || Touch.beam, boost: k('ShiftLeft', 'ShiftRight') || y > 0.6, slow: y < -0.6, hold: this.holding() };
    if (input.dashPressed) this.burst = Math.max(this.burst, 1.8); if (input.jumpPressed) this.buffer = 0.16; input.jumpPressed = input.dashPressed = false;
    if (G.dead) { G.deadT += dt; ctl.x = 0; ctl.fire = ctl.boost = ctl.hold = false; this.buffer = 0; if (G.deadT > 2.1) { gameOver(); return; } }
    G.stop -= dt; dt = Math.min(dt, 0.1) * (G.dead ? 0.6 : G.stop > 0 && G.effects ? 0.2 : 1);
    const n = Math.max(1, Math.ceil(dt * 60 - 0.01)); for (let i = 0; i < n; i++) this.step(dt / n, ctl);
    G.shake = Math.max(0, G.shake - dt * 1.8); G.inv -= dt; G.beatT = G.hp > 0 && G.hp <= 30 ? (G.beatT || 0) - dt : 0; if (G.beatT < 0) { G.beatT = 1; Sound.beat(); }
    Sound.update(this.speed * 1.1, 0); Music.step();
  },

  step(dt, c) {
    const P = Player, S = BIRD, G = Game; G.time += dt; this.tip += dt; this.hurtT -= dt; this.kickCool -= dt; this.fade = Math.max(0, this.fade - dt * 1.6); this.safe -= dt; this.recoil = Math.max(0, this.recoil - dt * 7); this.callT = Math.max(0, this.callT - dt); if (!G.dead && !this.drop && (this.calm -= dt) <= 0) this.squawk([[0.10, 0.12], [0.10, 0.10, 0.13], [0.10, 0.10, 0.28]][Math.floor(Math.random() * 3)], 0.95 + Math.random() * 0.12, 0.8);
    // 谷の曲がりに合わせて、狙いと体の向きをいっしょに回す。押すのをやめると、谷の向きに戻る
    Bend.slip(this, dt, c); const py = Gorge.yaw(this.d), dp = py - this.py; this.py = py; P.yaw += dp; this.yaw += dp; this.steer = c.x ? 1.2 : this.steer - dt;
    P.yaw = clamp(P.yaw - c.x * 2.6 * dt, py - S.side, py + S.side); P.pitch = 0; if (!c.x) P.yaw = damp(P.yaw, py, this.steer > 0 ? 3.5 : 0.7, dt);
    const was = this.yaw; this.yaw = damp(this.yaw, P.yaw, 9, dt); this.spin = damp(this.spin, (this.yaw - was) / dt + dp / dt * 0.6, 8, dt); this.roll = damp(this.roll, clamp(this.spin * 0.20 + (this.yaw - py) * 0.12, -0.3, 0.3), 7, dt);
    this.burst -= dt; const fast = (c.boost || this.burst > 0) && !G.dead && !c.slow; this.fast = fast; if (!this.drop) this.speed = damp(this.speed, G.dead ? 0 : this.clear ? clamp((this.goalD + 40 - this.d) * 0.8, 0, S.cruise) : c.slow ? S.slow : fast ? S.boost : S.cruise + Math.min(4, Game.wave * 0.5), G.dead ? 1.8 : c.slow ? 2.6 : 1.7, dt);
    const rel = this.yaw - py, sl = Gorge.slope(this.d), dd = this.speed * Math.cos(rel) / Math.hypot(1, sl); this.slide = damp(this.slide, 0, 4, dt);
    const du = -Math.sin(rel) * this.speed + this.slide + Bend.push(this.d, this.speed); this.d += dd * dt; this.u += du * dt; this.gone = (this.gone || 0) + dd * dt;
    const lim = Gorge.wide(this.d, this.u < 0 ? -1 : 1) - 1.7, wall = this.wallrun && this.wallrun(dt, c, lim); if (!wall) Bend.ride(this, dt, lim); if (!wall && Math.abs(this.u) > lim) { this.u = Math.sign(this.u) * lim; this.slide = 0; this.speed *= 1 - 0.5 * dt; if (Math.random() < dt * 14) this.puff([Gorge.cx(this.d) + this.u, this.h + 1, -this.d], 0.8); }

    // 地面、跳ぶ、落ちる
    const g = Gorge.floor(this.d, this.u), hole = !wall && Gorge.over(this.d, this.u); this.buffer -= dt;
    if (!this.air && !wall) { if (hole) { this.coyote += dt; if (this.coyote > 0.10) { this.air = true; this.vh = -5; } } else { this.coyote = 0; this.h = damp(this.h, g, 24, dt); if (this.h < g) this.h = g; } }
    if (this.buffer > 0 && !this.air && !G.dead) { this.air = true; this.vh = S.jump; this.float = S.glide; this.buffer = 0; this.coyote = 0; Sound.whoosh(0.5); Sound.wing(); for (let i = 0; i < 5; i++) this.puff([P.p[0] + (Math.random() - 0.5) * 1.5, g + 0.2, P.p[2]], 0.9); }
    if (this.air) {
      const hold = c.hold && !this.drop; this.vh -= (this.vh > 0 && hold ? S.float : S.fall) * dt; this.gliding = hold && this.vh < 0 && this.float > 0; if (this.gliding) { this.float -= dt; this.vh = Math.max(this.vh, -2.6); this.flapT = (this.flapT || 0) - dt; if (this.flapT < 0) { this.flapT = 0.27; Sound.wing(); } } this.h += this.vh * dt;
      if (this.vh < 0 && !this.drop) for (const e of this.foes) if (e.hp > 0 && e.kind !== 'roller' && Math.abs(e.d - this.d) < 2.3 && Math.abs(e.u - this.u) < 1.9 * e.size && this.h > e.h + 0.7 && this.h < e.h + 3.1 * e.size) { this.vh = 9.5; this.float = S.glide; G.sfx('踏みつけ!!', 1.3); Game.score += 50; Sound.clank(); Sound.thud(1); G.addShake(0.3); this.harm(e, 12, [0, -3, 0]); if (e.hp <= 0 && G.hp < 100) G.heal(4); break; }
      if (this.h <= g && !hole && !this.drop && this.h > g - 1.6) { const v = -this.vh; this.air = this.gliding = false; this.h = g; this.crouch = clamp(v / 16, 0.15, 0.8); Sound.thud(clamp(v / 30, 0.15, 0.7)); G.addShake(v > 13 ? 0.25 : 0.08); for (let i = 0; i < 7; i++) this.puff([P.p[0] + (Math.random() - 0.5) * 2, g + 0.2, P.p[2] + (Math.random() - 0.5) * 2], 1.2); }
      else if (hole && this.h < g - 0.45 && !this.drop) { this.drop = true; this.pit = hole; this.gliding = false; Sound.cry([0.10, 0.45], 0.9); }
      if (this.drop) { this.speed = damp(this.speed, 1, 9, dt); if (this.h < g - 17) this.climb(); }
    }
    this.crouch = damp(this.crouch, 0, 6, dt); this.wingK = damp(this.wingK, this.drop || G.dead || this.whirl > 0 ? 1 : this.air ? (this.gliding ? 1 : 0.75) : this.kickT >= 0 ? 0.5 : c.slow ? 0.45 : clamp((this.speed - 12) / 52, 0, 0.45) + Math.abs(this.roll) * 0.8, 11, dt);
    const old = P.p; P.p = [Gorge.cx(this.d) + this.u, this.h, -this.d]; P.v = P.p.map((x, i) => (x - old[i]) / dt);
    if (!this.air && !G.dead) { if (this.flew) this.phase = Math.ceil(this.phase * 2) / 2; this.phase += dt * GAIT.of(this.speed, BIRD.size).cad; const s = Math.floor(this.phase * 2); if (s !== this.step0) { this.step0 = s; Sound.step(clamp(this.speed / 30, 0.4, 1.2)); if (this.speed > 18) this.puff([P.p[0], this.h + 0.15, P.p[2] + 0.6], 0.95); } }
    this.flew = this.air;

    // 岩と岩の柱
    Gorge.around(this.d, 30, (o) => {
      const x = this.d - o.d, z = this.u - o.u, l = Math.hypot(x, z), R = o.r * (o.tall ? 1.05 : 0.95) + 0.55, top = Gorge.floor(o.d, o.u) + o.h; if (G.dead || this.drop) return;
      if (o.tall && -x > 0 && -x < this.speed * 0.6 && Math.abs(z) < R + 0.7) this.slide += Math.sign(z || 1) * 26 * dt * (1 - -x / (this.speed * 0.6));      // 柱は、少しだけ自動でよける
      if (l >= R || this.h > top - 0.35) { if (!o.tall && l < R + 0.6 && this.h > top - 0.35 && !this.near.has(o.id)) { this.near.set(o.id, 3); Game.score += 20; } return; }
      if (this.near.has(o.id)) return; this.near.set(o.id, 1.2); const s = Math.sign(z) || 1; this.slide = s * (o.tall ? 11 : 5); if (o.tall) this.u = o.u + s * R; else { this.air = true; this.vh = 6; }
      this.hurt(o.tall ? 20 : 11, P.p); this.speed *= o.tall ? 0.45 : 0.6; this.chips([P.p[0], this.h + 1, P.p[2] - 0.8], o.tall ? 22 : 12); Sound.thud(o.tall ? 1 : 0.7); this.squawk([0.09], 1.2); if (o.tall) for (let i = 0; i < 6; i++) this.puff([P.p[0], this.h + i * 0.5, P.p[2]], 1.4);
    });
    for (const [id, t] of this.near) t <= 0 ? this.near.delete(id) : this.near.set(id, t - dt);

    this.aim(); this.cool -= dt; this.energy = Math.min(100, this.energy + (c.fire ? 9 : 34) * dt); if (c.fire && this.cool <= 0 && !G.dead && !this.drop) { if (this.energy > 4) this.shoot(); else { this.cool = 0.5; Sound.empty(); } }
    if (this.kickT >= 0 && (this.kickT += dt) > 0.42) this.kickT = -9; if (!G.dead && !this.drop) this.tryKick(c.x);
    for (const e of this.foes) this.think(e, dt); this.foes = this.foes.filter((e) => e.hp > 0); this.fly(dt); this.crumble(dt); this.sow(dt); if (this.note && (this.note.t -= dt) <= 0) this.note = null;
    for (const w of this.wrecks) { w.t += dt; w.v[1] -= 22 * dt; for (let i = 0; i < 3; i++) w.p[i] += w.v[i] * dt; w.a += w.w * dt; const y = Gorge.land(w.p[0], w.p[2]); if (w.t > w.life || (w.p[1] < y - 0.3 && w.t > 0.15)) { w.t = 99; if (w.kind === 'scout') { for (let i = 0; i < 6; i++) this.puff([w.p[0], w.p[1] + 0.4, w.p[2]], 1.3); continue; } this.boom([w.p[0], Math.max(y, w.p[1]) + 1.6, w.p[2]], 2.5 * w.size); this.spark([w.p[0], w.p[1] + 1.6, w.p[2]], 26, 17, w.v); const k = clamp(1.2 - V.len(w.p.map((x, i) => x - P.p[i])) / 120, 0.3, 1); Sound.explode(0.8 * k); G.addShake(0.35 * k); for (let i = 0; i < 6; i++) this.puff([w.p[0], w.p[1] + 1, w.p[2]], 2.2); } } this.wrecks = this.wrecks.filter((w) => w.t < 50);
    for (const b of this.bits) { b.t += dt; b.v[1] -= 14 * dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; } this.bits = this.bits.filter((b) => b.t < b.life).slice(-300); for (const b of this.booms) b.t += dt; this.booms = this.booms.filter((b) => b.t < b.life);
    for (const b of this.dust) { b.t += dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; } this.dust = this.dust.filter((b) => b.t < b.life).slice(-130);
    if (G.dead) return;
    this.comboT -= dt; this.wait -= dt;
    if (!this.clear && !G.trip && this.d < this.goalD - 190 && (this.trap -= dt) <= 0 && !this.air) this.trap = this.ambush() ? 13 + Math.random() * 7 : 1;
    this.refill(); if (this.queue > 0 && this.wait <= 0 && !this.clear && this.d < this.goalD - 170 && this.foes.filter((e) => !e.extra).length < Math.min(5, 2 + Math.floor(Game.wave / 3))) { this.wait = Math.max(2.3, 4.8 - Game.wave * 0.3); this.send(); }
    if (this.d > this.goalD + 14 && !this.clear && !this.drop && Game.trip <= 0) { this.clear = 5; for (const e of this.foes) if (!e.gone) { e.gone = true; e.hp = 0; } this.bolts = []; G.heal(30); G.score += 500; this.squawk([0.10, 0.10, 0.10, 0.36], 1, 1, true); Route.arrive('bird'); }
    if (this.clear > 0) this.land(dt);
    this.tail = this.foes.find((e) => e.role === 'tail' && e.d < this.d - 3) || null; this.alarm -= dt; if (this.tail && this.alarm <= 0) { this.alarm = 0.9; Sound.tone(0.12, 1250, 820, 0.12, 'square'); }
  },
  // 裂け目に落ちた。画面が白くなる間に、向こう岸へはい上がる
  climb() { const g = this.pit; if (g) this.d = g.c + g.h + 5; this.u = 0; this.h = Gorge.floor(this.d, 0); this.vh = 0; this.air = this.drop = false; this.speed = 12; this.fade = 1; Game.inv = 0; this.hurt(24, Player.p); Game.inv = 2; if (!Game.dead) Game.sfx('はい上がった!', 1); this.cam = null; Dune.was = null; },

  // 「クエッ、クエッ」と鳴いて、首を振り上げる。beats は一声ごとの長さ。must なら続けてでも鳴く
  squawk(beats, p = 1, vol = 1, must = false) { if (!must && Game.time - this.said < (beats.length < 2 ? 1 : 2.6)) return; this.said = Game.time; Sound.cry(beats, p, vol); this.callT = this.callL = beats.reduce((a, x) => a + x + 0.12, 0.1); this.calm = 6 + Math.random() * 6; },
  mid(e) { return [e.p[0], e.p[1] + (PACK[e.kind] ? PACK[e.kind].mid : e.kind === 'bike' ? 0.4 : 1.95 * e.size), e.p[2]]; },
  aim() {
    const P = Player.p, d = this.dir(Player.yaw); let best = null, m = Touch.on ? 0.22 : 0.14;
    for (const e of this.foes) { if (Math.abs(Bend.between(this.d, e.d)) > 0.55) continue; const w = e.p.map((x, i) => x - P[i]), l = V.len(w), a = (e.extra ? 0.03 : 0) + Math.acos(clamp((w[0] * d[0] + w[2] * d[2]) / (Math.hypot(w[0], w[2]) || 1), -1, 1)) - Math.atan(1.3 / l) - (e === this.target ? 0.05 : 0); if (l < 170 && l > 3 && a < m) { m = a; best = e; } }
    for (const c of this.crags) { if (Math.abs(Bend.between(this.d, c.d)) > 0.55) continue; const w = c.p.map((x, i) => x - P[i]), l = V.len(w), prey = this.foes.some((e) => Math.abs(e.d - c.d) < 10 && Math.sign(e.u) === c.s && Math.abs(e.u) > 5), a = Math.acos(clamp((w[0] * d[0] + w[2] * d[2]) / (Math.hypot(w[0], w[2]) || 1), -1, 1)) - Math.atan(2 / l) + (prey ? -0.04 : 0.06) - (c === this.target ? 0.04 : 0); if (l < 110 && l > 16 && a < m) { m = a; best = c; } } this.target = best;      // ふちの大岩。まわりに敵がいれば優先する
  },
  // 銃口の場所。乗り手の右肩から、狙う向きへ
  muzzle() { const q = Q.yaw(this.yaw), s = BIRD.size, a = Q.rot(q, [0.20 * s, 3.05 * s, -0.05 * s]), d = this.aimAt(); return Player.p.map((x, i) => x + a[i] + d[i] * 1.0); },
  aimAt() { const P = Player.p, T = this.target, o = [P[0], P[1] + (this.ice ? 1.4 : 3.4), P[2]]; if (!T) { const d = this.dir(Player.yaw); return V.norm([d[0], this.ice ? -0.19 : -0.018, d[2]]); } const m = this.mid(T), t = V.len(m.map((x, i) => x - o[i])) / BIRD.bolt; return V.norm(m.map((x, i) => x + T.v[i] * t * 0.9 - o[i])); },
  shoot() { const o = this.muzzle(), T = this.target; this.cool = BIRD.fire; this.energy -= 4; this.recoil = 1; let d = this.aimAt(); if (T) { const m = this.mid(T), t = V.len(m.map((x, i) => x - o[i])) / BIRD.bolt; d = V.norm(m.map((x, i) => x + T.v[i] * t - o[i])); } this.bolts.push({ p: o, v: d.map((x) => x * BIRD.bolt), t: 0, life: 0.9, mine: true }); Sound.tone(0.10, 980, 150, 0.12, 'square'); Sound.burst(0.22, 2600, 500, 0.08); },
  // 横に並んだ敵へ寄せると、鳥が蹴る
  tryKick(x) {
    const press = keys.has('KeyF'); if (this.kickCool > 0 || (!x && !press)) return; const e = this.foes.find((e) => e.hp > 0 && Math.abs(e.d - this.d) < 3.6 && Math.abs(e.u - this.u) < BIRD.reach + (e.size - 1) * 1.5 && Math.abs(e.h - this.h) < 2.6 && (press || Math.sign(e.u - this.u) === Math.sign(x))); if (!e) return;
    const s = Math.sign(e.u - this.u) || 1; this.kickS = s; this.kickT = 0; this.kickCool = BIRD.kick; e.slide = s * 14; Game.sfx('蹴り!!', 1.25); Game.score += 50; this.squawk([0.10, 0.12], 1.06); Sound.thud(0.9); Sound.clank(); Game.addShake(0.4); Game.stop = 0.05; this.spark(this.mid(e), 16, 15); this.harm(e, 12, [s * 15, 7, 0]); if (e.hp <= 0 && Game.hp < 100) Game.heal(4);
  },
  harm(e, n, push) { e.hp -= n; e.flash = 0.1; e.windup = 0; if (e.hp <= 0) this.fell(e, push); },
  fell(e, push = [0, 0, 0]) {
    if (e.gone) return; e.gone = true; e.hp = 0; if (!e.extra) this.left--; Game.kills++; this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 5; Game.score += (e.size > 1.2 ? 300 : 100) * Math.min(5, this.combo); Sound.ko(0.5); if (this.combo > 1) Game.sfx(this.combo + '体連続', Math.min(1.5, 1 + this.combo * 0.08));
    const y = Gorge.yaw(e.d), r = [Math.cos(y), 0, -Math.sin(y)]; this.wrecks.push({ kind: e.kind, size: e.size, seed: e.seed, p: e.p.slice(), v: e.v.map((x, i) => x * 0.85 + r[i] * push[0] + (i === 1 ? 4 + push[1] : 0)), yaw: e.yaw, a: 0, w: (push[0] ? -Math.sign(push[0]) : Math.random() < 0.5 ? 1 : -1) * (5 + Math.random() * 3), t: 0, life: push[0] ? 0.75 : e.kind === 'hawk' ? 0.9 : 0.4, phase: e.phase, d: e.d, u: e.u, turn: e.turn || 0 }); this.spark(this.mid(e), 14, 12, e.v);
  },

  // ---- 追っ手 ----
  send() {
    const n = Game.wave, kind = this.line.shift() || 'mech', X = PACK[kind]; this.queue--; const big = n % 3 === 0 && this.queue === 0, bike = kind === 'bike', front = big || kind !== 'hawk' && Math.random() < (bike ? 0.2 : 0.55), hp = big ? 34 + n * 3 : X ? X.hp + Math.floor(n / 3) : bike ? 5 + Math.floor(n / 3) : 7 + Math.floor(n / 2), d = this.d + (front ? 85 : -32), side = Math.random() < 0.5 ? -1 : 1; if (bike && this.line[0] === 'bike') this.wait = 0.7;
    this.foes.push({ kind, way: front ? -1 : 1, alt: 10, dive: 0, size: big ? 1.55 : 1, d, u: side * (3 + Math.random() * 6), h: Gorge.floor(d, 0), vh: 0, air: false, p: [0, 0, 0], v: [0, 0, 0], yaw: this.yaw, roll: 0, hp, max: hp, role: front ? 'lead' : Math.random() < 0.5 && this.tip > 9 ? 'tail' : 'side', t: 0, lat: side * (3 + Math.random() * 6), off: 24 + Math.random() * 18, cool: kind === 'hawk' ? 2.4 : 1.6 + Math.random(), shots: 0, flash: 0, slide: 0, windup: 0, seed: Math.random() * 9, phase: Math.random(), speed: this.speed + (front ? -6 : 8) }); const e = this.foes[this.foes.length - 1]; if (kind === 'hawk') e.off = 19 + Math.random() * 9; e.p = Gorge.at(e.d, e.u); e.p[1] = e.h; if (big) { Sound.siren(); if (kind === 'truck') Game.banner('砲車が来る！', '落とす樽をよけて、撃ち続けろ'); else Game.banner('大型が来る！', '撃ち続けるか、横から何度も蹴れ'); } else if (!front) Sound.whoosh(0.7);
    if (!this.met[kind]) { this.met[kind] = true; const tip = X ? X.tip : bike ? `<b>スピーダーが追ってきた！</b>横に並んだら${Touch.on ? '敵の方へスティック' : '敵の方へ ← →'}で蹴れ` : ''; if (tip) this.note = { tip, t: 4.5 }; }
  },
  think(e, dt) {
    if (e.kind === 'scout') return this.thinkScout(e, dt);
    const P = Player, n = Game.wave, ah = e.d - this.d, sd = e.u - this.u, bike = e.kind === 'bike', air = bike || e.kind === 'hawk', solo = e.kind === 'hawk' || e.kind === 'roller', G = Game; e.t += dt; e.cool -= dt; e.flash -= dt;
    if (!solo && e.t > 5.5 + e.seed * 0.35 && !G.dead && !e.windup) { const r = Math.random(), busy = this.foes.some((o) => o !== e && o.role === 'tail'); e.role = e.role === 'lead' ? (r < 0.62 || e.size > 1.2 ? 'side' : !busy && this.tip > 9 ? 'tail' : 'lead') : e.role === 'tail' ? 'side' : 'lead'; e.t = 0; e.lat = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 8); e.off = 20 + Math.random() * 22; e.arm = Math.sign(sd) || 1; }
    const s = e.arm || Math.sign(sd) || 1, goal = e.role === 'tail' ? [-13, this.u + Math.sin(e.t * 1.2 + e.seed) * 3] : e.role === 'side' ? [0.4, this.u + s * (e.t < 1.2 ? 7.5 : 3.3 * (0.75 + e.size * 0.25))] : [e.off, e.lat + Math.sin(e.t * 0.9 + e.seed) * 3];
    let vu = solo ? this.steerPack(e, dt, ah, sd) : clamp((goal[1] - e.u) * 2.2, -9, 9); if (!solo) e.speed = damp(e.speed, G.dead ? 32 : clamp(this.speed + clamp((goal[0] - ah) * 1.2, -14, 17), 6, 60), 4, dt); if (e.air && e.hop) e.speed = Math.max(e.speed, e.hop); e.slide = damp(e.slide, 0, 3, dt);
    Gorge.around(e.d + 10, 16, (o) => { const x = o.d - e.d, z = e.u - o.u, R = o.r + 1.5; if (!o.tall && !air) { if (x > 0 && x < e.speed * 0.28 && Math.abs(z) < R && !e.air) { e.air = true; e.vh = 8.5; } return; } if (x > -1 && x < 20 && Math.abs(z) < R) vu += (Math.sign(z) || 1) * 9 * (1.1 - x / 20); });
    const sl = Gorge.slope(e.d); e.d += e.speed / Math.hypot(1, sl) * dt; e.u += (vu + e.slide) * dt; const lim = Gorge.wide(e.d, e.u < 0 ? -1 : 1) - 1.6; e.u = clamp(e.u, -lim, lim);
    const f = Gorge.floor(e.d, e.u); if (e.kind === 'hawk') { const y = f + e.alt; e.vy = (y - e.h) / dt; e.h = y; } else if (bike) { let up = 1.7; Gorge.around(e.d + 8, 10, (o) => { if (!o.tall && Math.abs(o.u - e.u) < o.r + 1) up = 2.9; }); e.h = damp(e.h, f + up + Math.sin(e.t * 2.2 + e.seed) * 0.15, 6, dt); }
    else { if (!e.air) { e.h = damp(e.h, f, 24, dt); Gorge.near(e.d, e.speed * 0.25, (g) => { const q = g.c - g.h + Gorge.jag(e.u) - e.d; if (q > 0 && q < Math.max(1.2, e.speed * 0.14)) { e.air = true; e.vh = 10.5; e.hop = (q + g.h * 2 + 2) / 0.95; } }); const o = !e.air && Gorge.over(e.d, e.u); if (o) { e.air = true; e.vh = 9; e.hop = o.h > 0 && !o.big ? (o.c + o.h + Gorge.jag(e.u) - e.d + 2) / 0.82 : 0; } } else { e.vh -= 21 * dt; e.h += e.vh * dt; if (e.h <= f && e.vh < 0) { if (Gorge.over(e.d, e.u)) { if (e.h < f - 6) { G.sfx('谷へ落ちた!', 1.1); this.fell(e, [0, -4, 0]); e.hp = 0; return; } } else { e.air = false; e.hop = 0; e.h = Math.max(e.h, f - 1.5); } } } if (!e.air) e.phase += dt * GAIT.of(e.speed, e.size).cad; }
    const old = e.p; e.p = [Gorge.cx(e.d) + e.u, e.h, -e.d]; e.v = e.p.map((x, i) => clamp((x - old[i]) / dt, -70, 70)); const y = Gorge.yaw(e.d) - clamp(vu / Math.max(e.speed, 12), -0.4, 0.4), dy = y - e.yaw; e.yaw = damp(e.yaw, y, 8, dt); e.roll = damp(e.roll, clamp(dy * (bike ? 2.4 : 0.9), -0.6, 0.6), 7, dt);
    if (Math.abs(ah) > 130 && !Gorge.hollow(this.d - 30, e.u)) { e.d = this.d - 30; e.role = 'side'; e.t = 0; }
    if (PACK[e.kind]) { this.actPack(e, dt, ah, sd); if (solo) return; }
    // 横から体当たり。目が光ってから当たるので、離れるか、跳ぶか、先に蹴る
    if (e.role === 'side' && Math.abs(ah) < 3 && Math.abs(sd) < 4.6 * e.size && !G.dead) { if (!e.windup && e.cool <= 0) { e.windup = 0.65; Sound.tone(0.14, 500, 1300, 0.3, 'square'); } } if (e.windup > 0 && (e.windup -= dt) <= 0) { e.windup = 0; e.cool = Math.max(1.3, 2.4 - n * 0.1); e.slide = -Math.sign(sd) * 11; if (Math.abs(ah) < 3.4 && Math.abs(sd) < 4.4 * e.size && this.h - e.h < 1.5 && !G.dead) { this.hurt(9 + Math.min(4, n * 0.3) + (e.size > 1.2 ? 8 : 0), this.mid(e)); this.slide = -Math.sign(sd) * 9; Sound.clank(); } }
    // 撃つ。前と後ろから
    if (e.cool <= 0 && e.role !== 'side' && !G.dead && !this.drop && this.tip > 4 && (ah > 9 && ah < 60 || ah < -6 && ah > -28)) { const o = this.mid(e), v = ah > 0 ? 62 : 85 + this.speed, to = [P.p[0], P.p[1] + this.high[0], P.p[2]], w = to.map((x, i) => x - o[i]), t = V.len(w) / (v + (ah > 0 ? this.speed : -this.speed)), miss = Math.max(0.5, 2.0 - n * 0.12), d = V.norm(w.map((x, i) => x + (i === 1 ? 0 : P.v[i]) * t + (Math.random() - 0.5) * 2 * miss * (i === 1 ? 0.4 : 1))); this.bolts.push({ p: o.map((x, i) => x + d[i] * 1.8), v: d.map((x) => x * v), t: 0, life: 1.6, mine: false, damage: 6 + Math.min(4, n * 0.3) }); Sound.shot(0.25); e.cool = ++e.shots % 3 ? 0.24 : Math.max(1.3, 2.6 - n * 0.12) + Math.random() * 0.8; }
  },
  hurt(d, at) { const G = Game; if (G.dead || G.inv > 0) return; d = Math.round(d); G.hp = Math.max(0, G.hp - d); G.inv = 0.5; Sound.hurt(); G.addShake(d > 18 ? 0.8 : 0.45); G.hpMove(-d); this.spark([at[0], at[1] + 1, at[2]], 6, 9); if (G.hp <= 0) { G.dead = true; G.deadT = 0; Sound.over(); this.squawk([0.10, 0.42], 0.8, 1, true); for (let i = 0; i < 16; i++) this.puff([Player.p[0] + (Math.random() - 0.5) * 3, Player.p[1] + 0.4, Player.p[2] + (Math.random() - 0.5) * 3], 2); } },
  puff(p, r) { this.dust.push({ p: p.slice(), v: [Player.v[0] * 0.12 + (Math.random() - 0.5) * 2.4, 0.5 + Math.random() * 1.2, Player.v[2] * 0.12 + (Math.random() - 0.5) * 2], r: r * (0.7 + Math.random() * 0.7), t: 0, life: 0.7 + Math.random() * 0.7, s: Math.random() }); },
  fly(dt) {
    const P = Player, close = (b, c, r) => { const w = c.map((x, i) => x - b.p[i]), t = clamp(V.dot(w, b.v) / V.dot(b.v, b.v), 0, dt); return V.len(w.map((x, i) => x - b.v[i] * t)) < r; };
    for (const b of this.bolts) {
      b.t += dt; const bd = -b.p[2], bu = b.p[0] - Gorge.cx(bd); let stop = false; Gorge.around(bd, 5, (o) => { if (Math.hypot(o.d - bd, o.u - bu) < o.r && b.p[1] < Gorge.floor(o.d, o.u) + o.h) stop = true; });
      const c = b.mine && this.crags.find((c) => c.hp > 0 && close(b, c.p, c.r + 0.3)); if (c) { b.t = 99; this.chipCrag(c, b.p); continue; }
      if (stop || (b.p[1] < Gorge.land(b.p[0], b.p[2]) && !Gorge.over(bd, bu))) { this.spark(b.p, 4, 6); this.puff(b.p, 0.6); b.t = 99; if (b.mine && !stop) this.strike(b.p, bd, bu); continue; }
      if (b.mine) { const e = this.foes.find((e) => e.hp > 0 && close(b, this.mid(e), e.extra ? 1.8 : 1.25 * e.size) || e.hp > 0 && e === this.target && close(b, this.mid(e), 1.6 * e.size)); if (e) { b.t = 99; this.spark(b.p, 5, 9, e.v); this.harm(e, 1, [0, 0, 0]); if (e.hp > 0) Sound.clank(); } }
      else if (close(b, [P.p[0], P.p[1] + this.high[0], P.p[2]], this.ice ? 0.6 : 1.0) || close(b, [P.p[0], P.p[1] + this.high[1], P.p[2]], this.ice ? 0.4 : 0.6)) { b.t = 99; this.hurt(b.damage, P.p); }
      for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt;
    }
    this.bolts = this.bolts.filter((b) => b.t <= b.life); this.foes = this.foes.filter((e) => e.hp > 0);
  },

  // ---- 描く ----
  // 2本足で走る姿。p は足もと、phase は歩みの進み、air は宙にいる度合い、k は蹴り（0〜1）と向き
  runner(kind, p, q, size, phase, o) {
    const at = (v) => { const w = Q.rot(q, v.map((x) => x * size)); return p.map((x, i) => x + w[i]); }, dirq = (v) => Q.rot(q, v), bird = kind !== 'mech', air = o.air, run = 1 - air, G = GAIT.of(o.speed, size), amp = G.amp, wave = (phase - G.duty / 2) * Math.PI * 4, hop = clamp((0.5 - G.duty) * 4, 0.15, 1.15) * run, bob = (-0.08 - Math.cos(wave) * (bird ? 0.26 : 0.18)) * hop - (o.crouch || 0) * 0.45, lit = Gorge.lit(at([0, 2.2, 0])), B = { ...o.look, lit };
    // 踏みこむと胸が沈み、蹴ると起きる。左右にも体重が移る
    const tip = (o.lean || 0) + (Math.sin(wave) * (bird ? 0.105 : 0.07) - 0.05 * amp) * hop, sway = Math.sin((phase - G.duty / 2) * Math.PI * 2) * (bird ? 0.085 : 0.045) * hop, body = Q.mul(Q.mul(q, [0, 0, Math.sin(sway / 2), Math.cos(sway / 2)]), [Math.sin(tip / 2), 0, 0, Math.cos(tip / 2)]);
    const A = 1.04, C = 1.10, up = (v) => Q.up(v);
    for (const s of [-1, 1]) {
      const f = (((phase + (s > 0 ? 0.5 : 0)) % 1) + 1) % 1, hip = [s * (bird ? 0.23 : 0.34), 1.88 + bob, 0.08]; let [z, y, tilt] = GAIT.leg(f, G.duty);
      z = lerp(z * amp, 0.22 + s * 0.78, air); y = lerp(y * amp, 0.74, air); tilt = lerp(tilt, s > 0 ? -1.3 : -0.25, air); let x = s * (bird ? 0.15 : 0.30); if (o.kick > 0 && o.kickS === s) { const k = Math.sin(o.kick * Math.PI); x = lerp(x, s * 1.55, k); y = lerp(y, 1.75, k); z = lerp(z, -0.35, k); tilt = lerp(tilt, 0.4, k); }
      let foot = [x, y, z], w = foot.map((v, i) => v - hip[i]), l = V.len(w); if (l > A + C - 0.03) { w = w.map((v) => v * (A + C - 0.03) / l); foot = hip.map((v, i) => v + w[i]); l = A + C - 0.03; } const d = w.map((v) => v / l), a = (l * l + A * A - C * C) / (2 * l), h = Math.sqrt(Math.max(0, A * A - a * a)), n = V.norm([0, d[1] * -d[2], 1 - d[2] * d[2]]), knee = hip.map((v, i) => v + d[i] * a + n[i] * h);
      const K = at(knee), F = at(foot), t = (u, v) => dirq(u.map((m, i) => m - v[i])); Dune.put(kind + 'Thigh', K, up(t(hip, knee)), [size, size * A, size], B); Dune.put(kind + 'Shin', F, up(t(knee, foot)), [size, size * C, size], B); Dune.put(kind + 'Foot', at([foot[0], foot[1] + 0.01, foot[2]]), Q.mul(q, [Math.sin(tilt / 2), 0, 0, Math.cos(tilt / 2)]), size, B);
    }
    const base = at([1.9 * Math.sin(sway), bob, -1.9 * Math.sin(tip)]); Dune.put(kind + 'Body', base, body, size, B); return { base, body, lit, at: (v) => { const w = Q.rot(body, v.map((x) => x * size)); return base.map((x, i) => x + w[i]); } };
  },
  draw() {
    const P = Player, G = Game, t = G.time, dt = clamp(t - (this.drawn ?? t), 0, 0.1); this.drawn = t; if (!Dune.ready) Dune.init(); Dune.skin(false); const X = Cosmos; X.begin(); Dune.items.length = 0;
    const inside = this.cockpit && !G.dead && !(this.whirl > 0), wide = innerWidth / innerHeight, tall = wide < 0.8, wy = lerp(this.py, P.yaw, 0.45), z = BIRD.size, c = this.cam || (this.cam = { yaw: wy, y: this.h, fov: 0, back: inside ? 0 : 1, u: this.u });
    c.yaw = damp(c.yaw, inside ? lerp(this.yaw, P.yaw, 0.6) : wy, 9, dt); c.y = damp(c.y, this.h, this.air ? 7 : 12, dt); c.u = damp(c.u, this.u, 10, dt); c.fov = damp(c.fov, clamp((this.speed - 24) / 14, -0.4, 1), 3, dt); c.back = damp(c.back, inside ? 0 : 1, 9, dt);
    const sh = G.effects && !G.calm ? G.shake * G.shake : 0, stride = G.effects && !G.calm && !this.air ? Math.sin(this.phase * Math.PI * 4) * 0.007 * clamp(this.speed / 25, 0, 1) : 0, pitch = lerp(-0.07, -0.165, c.back) + (this.camUp || 0) * c.back + Math.sin(t * 57) * sh * 0.03 + stride, yaw = c.yaw - Bend.now(this.d, 26) * 0.24 + Math.cos(t * 49) * sh * 0.03, lean = G.calm ? 0 : this.roll * 0.35;
    const fwd = this.dir(yaw, pitch), r0 = [Math.cos(yaw), 0, -Math.sin(yaw)], u0 = V.cross(r0, fwd), cl = Math.cos(lean), sl = Math.sin(lean), right = r0.map((x, i) => x * cl + u0[i] * sl), up = u0.map((x, i) => x * cl - r0[i] * sl), far = (tall ? 9.6 : 7.1) - c.fov * 0.5 + (this.camFar || 0);
    const Px = [Gorge.cx(this.d) + c.u + (this.camSide || 0) * c.back, 0, P.p[2]], eye = [Px[0] - fwd[0] * far * c.back, c.y + lerp(3.72 * z, 3.45 * z, c.back) + (this.camRise || 0) * c.back - fwd[1] * far * c.back, Px[2] - fwd[2] * far * c.back]; eye[1] += stride * (inside ? 14 : 6); eye[1] = Math.max(eye[1], Gorge.land(eye[0], eye[2]) + 0.8);
    const fov = ((tall ? 82 : 64) + c.fov * (G.calm ? 4 : 11)) * Math.PI / 180; G.cam = { eye, right, up, fwd, ty: Math.tan(fov / 2), tx: Math.tan(fov / 2) * wide };
    // 鳥と乗り手
    const dead = G.dead ? clamp(G.deadT * 2.2, 0, 1) : 0, q = Space.turnTo(this.yaw + this.twirl, this.lift || 0, this.roll + dead * 1.35 + this.tilt()), air = this.air ? 1 : 0; this.airK = damp(this.airK || 0, air, 12, dt); const blink = G.inv > 0 && Math.sin(t * 50) > 0.2 ? 0.16 : 0, kick = this.kickT >= 0 ? this.kickT / 0.42 : 0;
    const lean2 = clamp(-this.vh * 0.012, -0.12, 0.16) * this.airK - (this.fast ? 0.05 : 0), foot = [P.p[0], P.p[1] + dead * 0.35, P.p[2]], b = this.runner('bird', foot, q, z, this.phase, { speed: this.speed, air: Math.max(this.airK, dead), crouch: this.crouch, lean: lean2, kick, kickS: this.kickS, look: { flash: blink, seed: 3 } });
    const nod = -Math.sin((this.phase - 0.16) * Math.PI * 4) * 0.12 * (1 - this.airK) - (this.fast ? 0.34 : 0.08) - (inside ? 0.42 : 0) + Math.sin(clamp(this.callT / this.callL, 0, 1) * Math.PI) * (0.32 + 0.2 * Math.abs(Math.sin(this.callT * 14))) + dead * 0.6; this.nod = damp(this.nod ?? nod, nod, 14, dt); Dune.put('birdNeck', b.at([0, 2.18, -0.80]), Q.mul(b.body, Space.turnTo(clamp((P.yaw - this.yaw) * 0.7, -0.4, 0.4), this.nod, 0)), z, { lit: b.lit, flash: blink, seed: 3 });
    const beat = this.gliding ? Math.sin(t * 23) * 0.62 + 0.25 : this.drop ? Math.sin(t * 30) * 0.8 : 0.42 - Math.cos((this.phase - 0.2) * Math.PI * 4) * 0.5 * (1 - this.airK), w = this.wingK; for (const s of [-1, 1]) { const fold = (1 - w) * 1.38, turn = Q.mul(Q.mul([0, 0, Math.sin(s * lerp(-0.16, beat, w) / 2), Math.cos(s * lerp(-0.16, beat, w) / 2)], Q.yaw(-s * fold)), [Math.sin((1 - w) * 0.35), 0, 0, Math.cos((1 - w) * 0.35)]); Dune.put('birdWing', b.at([s * lerp(0.36, 0.33, w), lerp(2.27, 2.32, w), -0.42]), Q.mul(b.body, turn), [s * z * lerp(0.82, 1.35, w), z, z * lerp(0.86, 1.15, w)], { lit: b.lit, flash: blink, seed: 4 }); }
    if (c.back > 0.35 || G.dead) Dune.put('jockey', b.base, b.body, z, { lit: b.lit, flash: blink, seed: 5 }); { const d = this.aimAt(), y = Math.atan2(-d[0], -d[2]), pz = Math.asin(clamp(d[1], -1, 1)) + this.recoil * 0.22, sh2 = b.at([0.19, 3.03, -0.02]); if (!G.dead && !(this.whirl > 0)) Dune.put('gunArm', inside ? sh2.map((x, i) => x + fwd[i] * 0.25 - up[i] * 0.02) : sh2, Space.turnTo(y, pz, 0), z, { lit: b.lit, seed: 5, glow: 1 + this.recoil * 6 }); if (this.recoil > 0.55) X.light(this.muzzle(), 0.55, [1.6, 3.2, 4.4]); }
    this.drawFoes(t, dt, eye);
    this.drawMines(); if (this.goalD) this.drawGoal(t); if (this.drawRope && this === Strider) this.drawRope(t); this.loose(); this.blasts(); Dune.frame({ p: eye, right, up, fwd, fov }, t, G.effects ? (G.calm ? 0.3 : 0.7) : 0); this.hud();
  },
  // 追っ手、弾、砂けむり、火花。氷の惑星（js/sled.js）でも使う
  drawFoes(t, dt, eye) {
    const X = Cosmos;
    for (const e of this.foes) { const g = Space.turnTo(e.yaw, 0, e.roll), look = { flash: e.flash > 0 ? 0.6 : 0, seed: e.seed, glow: 2.2 + (e.windup > 0 ? 9 : 0) }; if (PACK[e.kind]) { this.drawPack(e, dt); continue; } if (e.kind === 'bike') { const l = { ...look, glow: 4, lit: Gorge.lit(e.p) }; Dune.put('foeBike', e.p, g, 1.25, l); Dune.put('foeRider', e.p, g, 1.25, { ...l, glow: 1 + (e.windup > 0 ? 8 : 0) }); const a = (v) => { const w = Q.rot(g, v.map((x) => x * 1.25)); return e.p.map((x, i) => x + w[i]); }; X.light(a([0, 0.04, 1.75]), 0.5, [2.4, 0.55, 0.16]); if (Math.random() < dt * 9) this.puff([e.p[0], e.p[1] - 1.2, e.p[2] + 2], 0.9); } else { e.airK = damp(e.airK || 0, e.air ? 1 : 0, 12, dt); const m = this.runner('mech', e.p, g, e.size, e.phase, { speed: e.speed, air: e.airK, look }); X.light(m.at([0, 2.33, -1.46]), 0.24 * e.size * (e.windup > 0 ? 3 : 1), [3.4, 0.45, 0.14]); for (const s of [-1, 1]) X.light(m.at([s * 0.13, 2.16, 1.10]), 0.24 * e.size, [2.2, 0.7, 0.2]); if (!e.air && Math.random() < dt * 8 * e.size) this.puff([e.p[0], e.p[1] + 0.2, e.p[2]], 0.8 * e.size); } }
    for (const e of this.wrecks) { const g = Q.mul(Space.turnTo(e.yaw, e.a * 0.3, e.a), [0, 0, 0, 1]), look = { seed: e.seed, glow: 3 }; if (PACK[e.kind]) this.drawPack(e, dt, true); else if (e.kind === 'bike') { Dune.put('foeBike', e.p, g, 1.25, look); Dune.put('foeRider', e.p, g, 1.25, look); } else { const w = Q.rot(g, [0, -2.0 * e.size, 0]); this.runner('mech', e.p.map((x, i) => x + w[i] + (i === 1 ? 2.0 * e.size : 0)), g, e.size, e.phase + e.t * 2, { speed: 20, air: 0.4, look }); } if (Math.random() < dt * 30) this.spark([e.p[0], e.p[1] + 1.6, e.p[2]], 1, 5); }

    const hot = BEAM_COLOR.map((x) => x * x * 7 + 0.4), red = [8, 1.3, 0.3]; for (const b of this.bolts) { const v = V.norm(b.v); X.light(b.p.map((x, i) => x - v[i] * 0.9), 0.12, b.mine ? hot : red, 0, v.map((x) => x * 1.2)); X.light(b.p, b.mine ? 0.7 : 1.1, (b.mine ? hot : red).map((x) => x * (b.mine ? 0.10 : 0.16))); }
    for (const b of this.dust) { const k = b.t / b.life, l = V.len(b.p.map((x, i) => x - eye[i])); if (l > 3) X.light(b.p, b.r * (0.7 + k * 1.9), this.dirt.map((x) => x * clamp((l - 3) / 4, 0, 1)), 4, null, clamp(k + (1 - clamp((l - 3) / 4, 0, 1)) * 0.6, 0, 1), b.s); }
    for (const b of this.bits) { const k = 1 - b.t / b.life; if ((!b.hot || b.s > 0.5) && V.len(b.p.map((x, i) => x - eye[i])) > 3.5) Dune.put('chip', b.p, Q.mul(b.q, [Math.sin(b.t * 7), 0, 0, Math.cos(b.t * 7)]), b.s * 0.3 * Math.min(1, k * 3), { glow: 0 }); if (b.hot) X.light(b.p, 0.035 * (0.5 + b.s), [6 * k + 0.3, 2.4 * k * k, 0.6 * k * k * k], 0, b.v.map((x) => x * 0.02)); }
  },
  tips() {
    const T = Touch.on, G = Game, gap = !this.air && G.kills < 14 && (() => { let r = false; Gorge.near(this.d + this.speed * 1.1, this.speed * 0.9, (g) => { if (g.c > this.d) r = true; }); return r; })(), side = this.foes.some((e) => Math.abs(e.d - this.d) < 5 && Math.abs(e.u - this.u) < 8);
    return this.drop ? '' : Bend.warn(this) ? Bend.warn(this) : this.note ? this.note.tip : Bend.tip(this.d, this.speed, Bend.safe(this)[0]) ? Bend.tip(this.d, this.speed, Bend.safe(this)[0]) : gap ? `<b>裂け目だ！</b>${T ? '「ジャンプ」' : 'スペース'}で跳べ。押し続けると、羽ばたいて長く跳ぶ` : side && G.kills < 8 ? `<b>横に並んだ！</b>${T ? '敵の方へスティックを倒す' : '敵の方へ ← → を押す'}と、鳥が蹴る` : this.tip < 9 && G.kills < 3 ? (T ? '<b>荒野の騎鳥</b>スティックの左右で横へ動く。「ビーム」で撃つ' : '<b>荒野の騎鳥</b>← → で横へ動く。クリックか E で撃つ') : this.tail && G.kills < 12 ? `<b>後ろから撃たれている！</b>${T ? 'スティックを下' : '↓'}で速さを落とし、追い越させろ` : this.tip < 18 && G.kills < 5 ? '<b>コツ</b>跳んで、上から敵を踏みつけても倒せる' : '';
  },
  ready: () => 1,
};
