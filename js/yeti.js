'use strict';
// 雪男。まっ白な長い毛におおわれた、二本足の巨人。長い腕を振り回してくる
//   雪の林の木のかげから、突然ヌッと立ち上がり、ほえて、一撃。すり抜けると追いかけてきて、横に並んで腕を振る。逃げるか、跳び越える
//   場所は、谷が開けた所（Gorge.plains の beast）。ビームを当て続けると、ひるむ
//   体は、毛皮で継ぎ目をかくした部品の組み合わせ。足もとが原点、前が -Z、身の丈およそ 2 を size 倍する
const YETI = { size: 3.5, len: 570, at: 105, from: 135, hits: 7, hurt: 20, wind: 0.85, swing: 0.42, arm: 0.57, fore: 0.60, thigh: 0.45, shin: 0.47 };
{
  const FUR = [0.90, 0, 0], SKIN = [0.62, 0.02, 0], TAU = Math.PI * 2, mix = (a, b, t) => a.map((x, i) => lerp(x, b[i], clamp(t, 0, 1))), LEATHER = [0.40, 0.345, 0.355], CLAW = [0.56, 0.52, 0.46], WHITE = [0.90, 0.92, 0.93], ROOT = [0.50, 0.57, 0.63], FACE = [0.44, 0.49, 0.54], bell = (x, s) => Math.exp(-x * x / (2 * s * s));
  const curve = (L, n) => Nomad.curve(L, n), lots = (n) => Math.round(n * (Touch.on ? 0.6 : 1));
  // 横の輪 [高さ, 横の厚み, 前後の厚み, 前後の位置, 左右の位置] を重ねた面
  const rings = (rows, n, seg, slim = 1) => curve(rows, n).map(([y, w, d, z = 0, x = 0]) => [y, w * slim, d * slim, z, x]).map(([y, w, d, z, x]) => Array.from({ length: seg }, (_, j) => { const a = j / seg * TAU; return [x + Math.cos(a) * Math.max(0.003, w), y, z + Math.sin(a) * Math.max(0.003, d)]; }));
  const cover = (S, G, tone, mat, keep = () => true) => {
    const n = G.length, m = G[0].length, mid = G.map((L) => L.reduce((a, p) => plus(a, p, 1 / m), [0, 0, 0])), nor = G.map((L, i) => L.map((p, j) => { const v = V.norm(V.cross(minus(L[(j + 1) % m], L[(j + m - 1) % m]), minus(G[Math.min(n - 1, i + 1)][j], G[Math.max(0, i - 1)][j]))); return V.dot(v, minus(p, mid[i])) < 0 ? v.map((x) => -x) : v; }));
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % m, c = plus(G[i][j], G[i + 1][k]).map((x) => x / 2); if (!keep(c)) continue; for (const [a, b] of [[i, j], [i + 1, j], [i + 1, k], [i, j], [i + 1, k], [i, k]]) S.d.push(...G[a][b], ...nor[a][b], ...tone(G[a][b], nor[a][b]), ...mat); } return { G, nor };
  };
  // 長い毛。根もとは青い影、先は白。近くの毛どうしは、同じ向きへまとまる
  const shag = (S, { G, nor }, n, len, way, keep = () => 1, seed = 5, fat = 1) => {
    const R = makeRng(seed), m = G[0].length, A = []; let sum = 0; for (let i = 0; i + 1 < G.length; i++) for (let j = 0; j < m; j++) { sum += V.len(V.cross(minus(G[i + 1][j], G[i][j]), minus(G[i][(j + 1) % m], G[i][j]))); A.push(sum); }
    for (let e = 0; e < n; e++) {
      const r = R() * sum; let a = 0, b = A.length - 1; while (a < b) { const c = (a + b) >> 1; if (A[c] < r) a = c + 1; else b = c; } const i = Math.floor(a / m), j = a % m, k = (j + 1) % m, f = R(), g = R(), at = (L) => [0, 1, 2].map((c) => lerp(lerp(L[i][j][c], L[i + 1][j][c], f), lerp(L[i][k][c], L[i + 1][k][c], f), g)), p = at(G), N = V.norm(at(nor)), K = keep(p, N); if (K <= 0) continue;
      const h = 8, tuft = [N3(p[0] * h + 9, p[1] * h * 0.6 + 9, p[2] * h + 9) - 0.5, 0, N3(p[0] * h + 31, p[1] * h * 0.6 + 5, p[2] * h + 17) - 0.5], L = len * K * (0.65 + R() * 0.7), W = (L * (0.045 + R() * 0.030) + 0.004) * fat, w = way(p, N), u0 = V.norm(plus(plus(plus(w, N, fat < 1 ? 0.25 : 0.50), tuft, 0.8), [R() - 0.5, R() - 0.5, R() - 0.5], 0.35)), u1 = V.norm(plus(plus(u0, w, 0.7), tuft, 0.5)), u2 = V.norm(plus(plus(u1, w, 0.5), N, -0.25)), s = V.norm(plus(V.cross(u0, N), [R() - 0.5, R() - 0.5, R() - 0.5], 0.5)), q0 = plus(p, N, -0.012), q1 = plus(q0, u0, L * 0.38), q2 = plus(q1, u1, L * 0.36), q3 = plus(q2, u2, L * 0.30), v = 0.88 + R() * 0.2, C = [0.12, 0.62, 0.95, 1.06].map((t) => mix(ROOT, WHITE, t).map((x) => x * v)), n1 = V.norm(plus(N, [0, 1, 0], 0.25)), P = [[plus(q0, s, W), plus(q0, s, -W)], [plus(q1, s, W * 1.05), plus(q1, s, -W * 1.05)], [plus(q2, s, W * 0.7), plus(q2, s, -W * 0.7)], [q3, q3]];
      for (let t = 0; t < 3; t++) for (const [x, y] of t < 2 ? [[t, 0], [t, 1], [t + 1, 1], [t, 0], [t + 1, 1], [t + 1, 0]] : [[2, 0], [2, 1], [3, 0]]) S.d.push(...P[x][y], ...n1, ...C[x], ...FUR);
    } return S;
  };
  const under = () => ROOT.map((x) => x * 1.25), down = () => [0, -1, 0.05];
  // 頭の形。まゆの出っぱり、くぼんだ目、低い鼻、つき出た口もと
  const skull = (x, y, z) => { const f = soft(0.15, 0.75, -z), X = x * 0.165, Y = y * 0.205; const ax = Math.abs(X), brow = Y - 0.050 - ax * 0.16 + 0.010 * bell(X, 0.02); const o = f * (0.046 * bell(brow, 0.015) * bell(X, 0.080) - 0.0055 * (bell(brow - 0.036, 0.004) + bell(brow - 0.054, 0.004)) * bell(X, 0.05) - 0.007 * bell(X, 0.005) * bell(Y - 0.045, 0.02) - 0.007 * bell(ax - 0.040 - Math.max(0, -Y - 0.03) * 0.55, 0.005) * bell(Y + 0.060, 0.032) - 0.005 * bell(Y - 0.002 + (ax - 0.05) * 0.4, 0.0035) * bell(ax - 0.062, 0.022) - 0.034 * (bell(X - 0.056, 0.024) + bell(X + 0.056, 0.024)) * bell(Y - 0.014, 0.019) + 0.018 * (bell(X - 0.095, 0.03) + bell(X + 0.095, 0.03)) * bell(Y + 0.035, 0.03) + 0.062 * bell(X, 0.070) * bell(Y + 0.090, 0.052) + 0.030 * bell(X, 0.022) * bell(Y + 0.030, 0.022) + 0.016 * (bell(X - 0.022, 0.012) + bell(X + 0.022, 0.012)) * bell(Y + 0.040, 0.012)) + 0.045 * bell(x, 0.35) * soft(0.4, 1, y); const k = 1 + o / 0.175; return [X * k, Y * (1 + (o * 0.35) / 0.175) + 0.10, z * 0.178 * k - 0.02]; };
  const LIP = 0.008, lip = (x) => LIP - 5.2 * x * x, faceAt = (p) => { const x = p[0] / 0.128, y = (p[1] - 0.055) / 0.165; return p[2] < -0.05 ? 1 - Math.sqrt(x * x + y * y) : -1; }, headGrid = () => Array.from({ length: 89 }, (_, i) => { const t = 0.02 + i / 88 * (Math.PI - 0.04); return Array.from({ length: 112 }, (_, j) => { const a = j / 112 * TAU; return skull(Math.sin(t) * Math.cos(a), -Math.cos(t), Math.sin(t) * Math.sin(a)); }); });
  const chin = (p) => p[2] < -0.03 && p[1] < lip(p[0]), tone = (p) => { const m = (0.70 + 0.55 * N3(p[0] * 90 + 7, p[1] * 90 + 7, p[2] * 90 + 7)) * (0.75 + 0.5 * N3(p[0] * 22 + 3, p[1] * 22 + 3, 1)), k = faceAt(p); return k > 0 ? mix(FACE, [0.06, 0.07, 0.085], 0.8 * bell(p[1] - lip(p[0]), 0.010) + 0.9 * bell(p[1] - 0.115, 0.016) * bell(Math.abs(p[0]) - 0.056, 0.022)).map((x) => x * m) : mix(FACE, under(), clamp(-k * 5, 0, 1)); };
  const mane = (p, N) => { const k = faceAt(p); return k > 0 ? (p[1] > 0.10 ? 0.80 : 0.95) : p[1] > 0.2 ? 1.15 : 1.1; };
  const icicle = (S, p, l) => S.path([p, plus(p, [0, -l * 0.5, 0]), plus(p, [0, -l, 0])], [0.0075, 0.0045, 0.0006], [0.60, 0.74, 0.82], [0.10, 0.05, 0.03], 6);
  const fang = (S, p, h, r, up) => S.path([p, plus(p, [0, up * h * 0.6, -0.004]), plus(p, [0, up * h, 0.002])], [r, r * 0.72, 0.001], [0.62, 0.56, 0.42], [0.35, 0, 0], 7);
  Object.assign(BEASTS, {
    // 胴。腰が原点。肩は広く、背は丸い
    yetiTorso() { const S = new Shape(), G = rings([[-0.17, 0.05, 0.05, 0.03], [-0.14, 0.145, 0.125, 0.03], [-0.02, 0.165, 0.140, 0.02], [0.14, 0.155, 0.140, 0.00], [0.30, 0.205, 0.170, 0.01], [0.46, 0.275, 0.200, 0.04], [0.60, 0.325, 0.205, 0.07], [0.71, 0.300, 0.185, 0.07], [0.80, 0.205, 0.150, 0.03], [0.87, 0.130, 0.120, 0.0], [0.89, 0.02, 0.02, 0.0]], 34, 34), g = cover(S, G, under, FUR); return shag(S, g, lots(4200), 0.19, (p, N) => [p[0] * 0.5, -1, p[2] * 0.3], () => 1, 11); },
    yetiHead() {
      const S = new Shape(), G = headGrid(), g = cover(S, G, tone, SKIN, (c) => !chin(c)); shag(S, g, lots(3600), 0.20, (p, N) => { const up = soft(0.12, 0.26, p[1]); return [p[0] * (2.5 - up), lerp(-1, -0.25, up), lerp(0.35, 1.1, up)]; }, (p, N) => chin(p) ? 0 : mane(p, N), 21, 0.55); shag(S, g, lots(5200), 0.15, (p) => [p[0] * 1.6, -1, -0.10], (p) => !chin(p) && faceAt(p) > -0.35 && p[2] < -0.06 ? p[1] < 0.06 ? 1.15 : 0.95 : 0, 27, 0.7);
      cover(S, rings([[-0.05, 0.01, 0.01, -0.09], [-0.04, 0.062, 0.070, -0.09], [0.004, 0.074, 0.088, -0.09], [0.022, 0.070, 0.080, -0.09], [0.026, 0.01, 0.01, -0.09]], 10, 18), () => [0.075, 0.012, 0.014], [0.4, 0, 0]);      // 口の中
      for (let i = -3; i <= 3; i++) fang(S, [i * 0.0175, lip(i * 0.0175) + 0.010, -0.196 + i * i * 0.0052], Math.abs(i) === 2 ? 0.044 : 0.018, Math.abs(i) === 2 ? 0.0095 : 0.0075, -1);
      return S;
    },
    // 下あご。ちょうつがいは [0, 0.03, -0.02]
    yetiJaw() { const S = new Shape(), G = headGrid(), g = cover(S, G, tone, SKIN, chin); for (let i = -3; i <= 3; i++) fang(S, [i * 0.0165, lip(i * 0.0165) - 0.012, -0.184 + i * i * 0.0052], Math.abs(i) === 3 ? 0.036 : 0.016, 0.0072, 1); shag(S, g, lots(1900), 0.24, (p) => [p[0] * 1.5, -1, 0.1], (p) => chin(p) ? 1.25 : 0, 23, 0.6); for (let i = 0, d = S.d; i < d.length; i += 12) { d[i + 1] -= 0.03; d[i + 2] += 0.02; } return S; },
    yetiArm() { const S = new Shape(), g = cover(S, rings([[-0.60, 0.02, 0.02], [-0.56, 0.078, 0.080], [-0.42, 0.092, 0.096], [-0.24, 0.112, 0.120], [-0.08, 0.128, 0.138], [0.05, 0.118, 0.124], [0.13, 0.02, 0.02]], 18, 18, 0.66), under, FUR); return shag(S, g, lots(1250), 0.165, down, () => 1, 31); },
    yetiFore() { const S = new Shape(), g = cover(S, rings([[-0.60, 0.02, 0.02], [-0.57, 0.066, 0.064], [-0.44, 0.086, 0.086], [-0.24, 0.100, 0.102], [-0.06, 0.090, 0.092], [0.04, 0.07, 0.07], [0.08, 0.02, 0.02]], 18, 18, 0.66), under, FUR); shag(S, g, lots(1700), 0.20, down, (p) => lerp(1.05, 0.50, soft(-0.22, -0.52, p[1])), 33); const R = makeRng(8); for (let i = 0; i < 9; i++) { const a = R() * TAU, y = -0.30 - R() * 0.26; icicle(S, [Math.cos(a) * 0.065, y - 0.08, Math.sin(a) * 0.065], 0.07 + R() * 0.12); } return S; },
    // 手。手首が原点、指は下へ。親指は +X
    yetiHand() {
      const S = new Shape(), dark = (p) => LEATHER.map((x) => x * (0.75 + 0.5 * N3(p[0] * 50 + 5, p[1] * 50 + 5, p[2] * 50 + 5))), g = cover(S, rings([[0.03, 0.03, 0.03], [0.0, 0.048, 0.044], [-0.06, 0.068, 0.042], [-0.12, 0.076, 0.036], [-0.16, 0.066, 0.028], [-0.175, 0.02, 0.015]], 14, 18), dark, SKIN);
      const finger = (L, r) => { const P = curve(L, 14); S.path(P, P.map((_, i) => r * (1 - 0.30 * i / 14) * (1 + 0.24 * bell(i - 5, 1.0) + 0.20 * bell(i - 10, 0.9))), LEATHER.map((x) => x * (0.82 + r * 6)), SKIN, 10); const e = P[14], q = V.norm(minus(P[14], P[12])); S.path(curve([plus(e, q, -0.012), plus(e, q, 0.026), plus(plus(e, q, 0.062), [0, -0.014, 0.002]), plus(plus(e, q, 0.085), [0, -0.040, 0.012])], 9), curve([[r * 0.72], [r * 0.60], [r * 0.36], [0.001]], 9).map((v) => Math.max(0.001, v[0])), CLAW, [0.30, 0, 0], 8); icicle(S, plus(P[9], [0, -r * 0.8, 0]), 0.05 + r * 2); };
      for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.040, l = [0.13, 0.155, 0.150, 0.118][i], f = (i - 1.5) * 0.14; finger([[x, -0.135, 0], [x + f * l * 0.4, -0.15 - l * 0.4, 0.004], [x + f * l * 0.8, -0.15 - l * 0.78, -0.022], [x + f * l, -0.15 - l, -0.062]], 0.0205); } finger([[0.045, -0.035, -0.012], [0.088, -0.075, -0.030], [0.108, -0.125, -0.052], [0.108, -0.160, -0.080]], 0.0225);
      return shag(S, g, lots(420), 0.10, down, (p, N) => p[1] > -0.05 ? 1 : N[2] > 0.1 && p[1] > -0.10 ? 0.6 : 0, 35);
    },
    yetiThigh() { const S = new Shape(), g = cover(S, rings([[-0.46, 0.02, 0.02], [-0.42, 0.095, 0.100], [-0.28, 0.122, 0.130], [-0.10, 0.150, 0.162], [0.04, 0.140, 0.150], [0.12, 0.02, 0.02]], 16, 18, 0.7), under, FUR); return shag(S, g, lots(1000), 0.155, down, () => 1, 41); },
    yetiShin() { const S = new Shape(), g = cover(S, rings([[-0.43, 0.02, 0.02], [-0.40, 0.066, 0.072], [-0.26, 0.082, 0.092], [-0.10, 0.098, 0.106, 0.01], [0.02, 0.092, 0.094], [0.08, 0.02, 0.02]], 16, 18, 0.7), under, FUR); return shag(S, g, lots(1050), 0.165, down, () => 1, 43); },
    // 足。くるぶしが原点、裏は -0.085
    yetiFoot() { const S = new Shape(), dark = LEATHER.map((x) => x * 0.8); S.loft(curve([[0.115, 0.012, 0.012, -0.060], [0.095, 0.048, 0.040, -0.048], [0.02, 0.066, 0.066, -0.022], [-0.08, 0.080, 0.050, -0.040], [-0.17, 0.090, 0.032, -0.054], [-0.215, 0.078, 0.022, -0.062], [-0.225, 0.02, 0.01, -0.062]], 16), dark, SKIN, 18); for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.034, z = -0.205 + Math.abs(i - 1.3) * 0.012; S.path([[x, -0.055, z], [x * 1.1, -0.052, z - 0.040], [x * 1.12, -0.066, z - 0.066]], [0.019, 0.0205, 0.010], dark, SKIN, 9); S.path([[x * 1.12, -0.056, z - 0.058], [x * 1.14, -0.076, z - 0.094]], [0.010, 0.001], CLAW, [0.35, 0, 0], 6); } const g = cover(new Shape(), rings([[-0.045, 0.074, 0.095, -0.02], [0.02, 0.070, 0.076, 0.0], [0.06, 0.05, 0.05, 0.0]], 6, 18), under, FUR); return shag(S, g, lots(520), 0.15, (p) => [p[0] * 4, -0.9, p[2] < -0.03 ? -1 : 0.3], () => 1, 45); },
  });
}
const Yeti = {
  a: null, plan: null, parts: ['yetiTorso', 'yetiHead', 'yetiJaw', 'yetiArm', 'yetiFore', 'yetiHand', 'yetiThigh', 'yetiShin', 'yetiFoot'],
  reset() { this.a = null; this.zoom = 0; this.over = 0; const p = Gorge.plains.find((p) => p.beast); this.plan = p ? { p, d: p.a + YETI.at } : null; },
  roar(k = 1) { Sound.burst(0.85 * k, 520, 130, 1.3, 'lowpass'); Sound.tone(0.30 * k, 165, 62, 1.25, 'sawtooth'); Sound.tone(0.20 * k, 247, 88, 1.05, 'sawtooth'); setTimeout(() => Sound.burst(0.4 * k, 900, 240, 0.7), 120); },
  // いちばん近い、行く手の木。そのかげにかくれている
  behind(S, d) { let b = null, m = 15; Gorge.around(d, 16, (o) => { if (!o.tree || o.tree < 1.15 || Math.abs(o.u - S.u) < 3.5) return; const l = Math.abs(o.d - d) * 0.7 + Math.abs(o.u - S.u) * 0.6; if (l < m) { m = l; b = o; } }); return b; },
  burst(S, a, n) { const p = [Gorge.cx(a.d) + a.u, Gorge.floor(a.d, a.u), -a.d]; for (let i = 0; i < n; i++) S.puff(plus(p, [(Math.random() - 0.5) * 6, Math.random() * 3.5, (Math.random() - 0.5) * 4]), 2.2); },
  go(a, st) { a.st = st; a.t = 0; },
  step(S, dt) {
    const G = Game, Y = YETI, p = this.plan; if (p && S.d > p.d - 500) for (const k of this.parts) if (!Cosmos.mesh[k]) { Route.mesh(k); break; }
    if (p && !p.done && S.d > p.d) { p.done = true; if (!G.dead && !S.clear && S.d < p.d + 200) { const s = Math.random() < 0.5 ? -1 : 1, far = Math.max(20, S.pace || 30) * 1.55 + 3, hide = this.behind(S, S.d + far) || { d: S.d + far, u: S.u + s * 10 }; this.a = { d: hide.d - 1.5, u: hide.u + Math.sign(S.u - hide.u || 1) * 3.2, sink: 1, st: 'rise', t: 0, h: 0, run: 0, sp: 0, yaw: 0, e: 1, hits: 0, size: Y.size, wind: 0, sw: 0, swings: 0, roar: 0, mouth: 0, lean: 0, seed: 3.1, id: 1, beast: true, hp: 1, face: 1 }; this.burst(S, this.a, 26); Sound.burst(0.9, 300, 90, 0.5, 'lowpass'); Sound.thud(1); G.addShake(0.6); } }
    const a = this.a; if (!a) return; a.t += dt; a.age = (a.age || 0) + dt; S.wait = Math.max(S.wait, 2.5); const n = G.wave, x = a.d - S.d, near = 1 - clamp(Math.abs(x) / 90, 0, 1), d0 = a.d, u0 = a.u, live = !G.dead && !S.clear && !S.drop, hot = Math.max(20, S.pace || 30), goU = (to, v) => { a.u += clamp(to - a.u, -v * dt, v * dt); };
    let roar = 0, wind = 0, swing = false;
    // 木のかげの雪の中から立ち上がり、行く手へふみ出す
    if (a.st === 'rise') { const k = clamp(a.t / 0.42, 0, 1); a.sink = (1 - k) * (1 - k); goU(S.u, a.t > 0.08 ? 20 : 0); if (Math.random() < dt * 50) this.burst(S, a, 2); if (a.t > 0.42) { a.sink = 0; this.go(a, 'roar'); this.roar(1); G.sfx('雪男だ!!', 1.7); G.addShake(0.6); } }
    else if (a.st === 'roar') { roar = 1; goU(S.u, 9); if (x < hot * 0.96) { a.e = Math.random() < 0.5 ? -1 : 1; a.safe = a.e; this.go(a, 'wind1'); G.sfx(a.safe < 0 ? '左へよけろ!!' : '右へよけろ!!', 1.5); Sound.tone(0.15, 880, 660, 0.15, 'square'); } }
    else if (a.st === 'wind1') { wind = 1; goU(S.u, a.t < 0.25 ? 8 : 0.8); a.d -= 5 * dt; if (x < hot * Y.swing * 0.5 + 1) this.go(a, 'hit1'); }
    else if (a.st === 'hit1') { swing = true; if (a.t > Y.swing) { a.swings++; this.go(a, 'turn'); } }
    else if (a.st === 'turn') { if (a.t > 0.5 || x < -26) { a.sd = S.u > 0 ? -1 : 1; a.d = Math.max(a.d, S.d - 20); this.go(a, 'chase'); G.sfx('追いかけてくる!!', 1.4); this.roar(0.8); } }
    else if (a.st === 'chase') { const y = S.u + a.sd * 10.6; a.d = damp(a.d + S.pace * dt, S.d + 9, 2.4, dt); goU(y, 24); if (a.t > 1.7 && Math.abs(a.d - S.d - 9) < 2.5 && Math.abs(a.u - y) < 2) { a.e = -a.sd; this.go(a, 'wind2'); G.sfx(a.sd > 0 ? '左へ逃げろ!!' : '右へ逃げろ!!', 1.5); Sound.tone(0.15, 880, 660, 0.15, 'square'); } }
    else if (a.st === 'wind2') { wind = 1; a.d = damp(a.d + S.pace * dt, S.d + 7, 3, dt); if (a.t < Y.wind - 0.32) { a.aim = S.u; goU(S.u + a.sd * 9.8, 20); } else goU(a.aim + a.sd * 4.9, 14); if (a.t > Y.wind) this.go(a, 'hit2'); }
    else if (a.st === 'hit2') { swing = true; a.d += (S.pace - 9) * dt; goU(a.aim + a.sd * 4.4, 9); if (a.t > Y.swing) { a.swings++; a.sd = S.u * a.sd > 26 ? -a.sd : a.sd; this.go(a, a.swings > 2 + (n > 3 ? 1 : 0) || S.d > p.p.b - 100 ? 'out' : 'chase'); } }
    else if (a.st === 'daze') { a.d += S.pace * dt * (x > -8 ? 0.72 : 1); a.lean = damp(a.lean, 0.5, 8, dt); if (a.t > 1.3) { a.hits = 0; this.go(a, a.swings > 2 ? 'out' : 'turn'); } }
    else if (a.st === 'out') { a.d += Math.max(0, S.pace * (1 - a.t * 0.7)) * dt; if (a.t > 0.5 && !a.bye) { a.bye = 1; this.roar(0.9); if (live) { G.score += a.got ? 300 : 900; G.sfx(a.got ? '雪男から逃げきった!' : '雪男を、かわしきった!!', 1.5); G.heal(20); Sound.heal(); } } roar = a.t > 0.5 ? 1 : 0; if (x < -34 || a.t > 5) { this.a = null; return; } }
    if (S.d > p.p.b - 60 && a.st !== 'out') { a.bye = a.bye || 0; this.go(a, 'out'); }
    if (a.st !== 'daze') a.lean = damp(a.lean, 0, 6, dt);
    a.u = clamp(a.u, -Gorge.wide(a.d, -1) + 3, Gorge.wide(a.d, 1) - 3); const vd = (a.d - d0) / dt, vu = (a.u - u0) / dt; a.sp = damp(a.sp, Math.hypot(vd, vu), 8, dt); a.h = Gorge.floor(a.d, a.u) - (a.sink || 0) * a.size * 1.75; const p0 = a.p; a.p = [Gorge.cx(a.d) + a.u, a.h, -a.d]; a.v = p0 ? a.p.map((x, i) => (x - p0[i]) / dt) : [0, 0, 0];
    // 向き。前から来る間はこちらを、追う間は前と、こちらの間を向く
    const front = ['rise', 'roar', 'wind1', 'hit1'].includes(a.st), toYou = Math.atan2(-(Player.p[0] - a.p[0]), -(Player.p[2] - a.p[2])), ahead = Gorge.yaw(a.d), want = front ? a.st === 'hit1' ? a.yaw : toYou : a.st === 'out' ? (a.t > 0.5 ? toYou : ahead) : ahead + (a.sd || 0) * (wind || swing ? 0.75 : 0.35); a.yaw += clamp(wrap(want - a.yaw) * (front ? 12 : 9), -14, 14) * dt; if (a.age < 0.05) a.yaw = want;
    a.roar = damp(a.roar, roar, 7, dt); a.wind = damp(a.wind, wind, 7, dt); a.sw = swing ? (a.t ? Math.min(1, a.t / Y.swing) : 1) : a.sw > 0 && !wind ? Math.max(0, a.sw - dt * 2.4) : 0; a.back = !swing && a.sw > 0; a.mouth = damp(a.mouth, Math.max(roar, wind * 0.6, swing ? 1 : 0, 0.18 + 0.10 * Math.sin(a.age * 5)), 9, dt); a.flash = Math.max(0, (a.flash || 0) - dt);
    // 足音と雪けむり
    const beat = clamp(a.sp / 4.4 / a.size * 0.8, 0.9, 2.5), was = a.run; if (a.sp > 1) a.run += beat * dt; if (Math.floor(a.run * 2) !== Math.floor(was * 2)) { Sound.thud(0.35 + 0.5 * near); if (!G.calm) G.shake = Math.max(G.shake, 0.24 * near); for (let i = 0; i < 4; i++) S.puff(plus(a.p, [(Math.random() - 0.5) * 2.4, 0.3, (Math.random() - 0.5) * 2.4]), 1.5); }
    if (swing && !a.whoosh) { a.whoosh = 1; Sound.whoosh(1); Sound.burst(0.4, 700, 160, 0.35, 'lowpass'); this.roar(0.45); a.struck = 0; } if (!swing) a.whoosh = 0;
    if (swing && Math.random() < dt * 40) S.puff(plus(a.p, Q.rot(Q.yaw(a.yaw), [(Math.random() - 0.5) * 6, 0.6, -2.2 - Math.random() * 1.5])), 1.5);
    // 当たり。腕の来る側は遠くまで届く。低い一振りなので、高く跳べば越えられる
    if (live && swing && !a.struck && a.sw > 0.2 && a.sw < 0.85) { const du = S.u - a.u, side = a.st === 'hit1' ? -a.e : a.e, reach = Math.abs(du) < 1.3 || Math.sign(du) === side ? 6.3 : 3.6, up = S.h - a.h; if (Math.abs(a.d - S.d) < (a.st === 'hit1' ? 3.8 : 7.5) && Math.abs(du) < reach && up < (Math.abs(du) < 1.3 ? 3.4 : 1.35)) { a.struck = 1; a.got = 1; S.hurt(Y.hurt, S.p || Player.p); S.speed *= 0.62; S.slide = (a.st === 'hit1' ? Math.sign(du) || 1 : -a.sd) * 15; S.air = true; S.vh = 4.5; Sound.thud(1); G.addShake(0.9); G.stop = 0.06; G.sfx('長い腕の一撃!!', 1.5); for (let i = 0; i < 12; i++) S.puff(plus(Player.p, [(Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3]), 1.6); } }
    if (live && !swing && a.sw > 0 && !a.struck) { a.struck = 1; G.score += 150; G.sfx(S.h - a.h > 1.35 ? '腕を跳び越えた!! +150' : 'かわした!! +150', 1.3); }
    // ビーム
    if (a.st !== 'out' && a.st !== 'daze') for (const b of S.bolts) if (b.mine && b.t < b.life) { const w = [a.p[0] - b.p[0], a.p[1] + 1.25 * a.size - b.p[1], a.p[2] - b.p[2]], l = V.len(b.v), k = clamp(V.dot(w, b.v) / l, 0, l * dt), v = w.map((x, i) => x - b.v[i] / l * k); if (Math.hypot(v[0], v[2]) > 0.62 * a.size || Math.abs(v[1]) > 1.05 * a.size) continue; b.t = 99; S.spark(b.p, 5, 8); S.puff(b.p, 0.8); a.flash = 0.1; if (++a.hits >= Y.hits + Math.min(4, n >> 1)) { a.hits = 0; a.swings++; a.sw = 0; this.go(a, 'daze'); G.score += 250; G.sfx('雪男がひるんだ!! +250', 1.4); this.roar(0.6); } }
  },
  // 骨組みを決めて、部品を置く
  draw() {
    const a = this.a; if (!a || !a.p) return; const Y = YETI, s = a.size, TAU = Math.PI * 2, rx = (t) => [Math.sin(t / 2), 0, 0, Math.cos(t / 2)], q = a.run % 1, wave = (at) => Math.cos((q - at) * TAU), pace = clamp(a.sp / 14, 0, 1), move = clamp(a.sp / 3, 0, 1), g = Q.yaw(a.yaw), look = { lit: Gorge.lit(plus(a.p, [0, 2, 0])), seed: a.seed, flash: a.flash > 0 ? 0.25 : 0, glow: 0 }, put = (m, p, r, z = s) => Dune.put(m, p, r, z, look);
    const e = a.e, W = a.back ? 0 : a.wind * (1 - a.sw), k = a.sw, K = a.back ? 1 : k * k * (3 - 2 * k), B = a.back ? k : k > 0 ? 1 : 0, tw = e * (-0.75 * W + lerp(-0.75, 0.95, K) * B), breath = Math.sin(a.age * 2.6) * 0.015 * (1 - pace);
    const hop = pace * 0.13 * Math.max(0, Math.cos((q * 2 - 0.72) * TAU)) + 0.03 * move * Math.cos((q * 2 - 0.7) * TAU), low = 0.05 + 0.07 * B + 0.05 * W + 0.05 * pace, lean = 0.40 + 0.22 * pace + 0.34 * B - 0.14 * W - 0.42 * a.roar + a.lean * -1.1 + breath, hip = plus(a.p, Q.rot(g, [0.03 * wave(0.25) * move * s, (0.95 - low + hop) * s, 0.06 * s]));
    const tq = Q.mul(Q.mul(g, Q.yaw(tw * 0.8 + 0.12 * wave(0.0) * move * (1 - B))), rx(-lean)), T = (v) => plus(hip, Q.rot(tq, v.map((x) => x * s))); put('yetiTorso', hip, tq);
    // 頭は、ほえる時は上を、ふだんはこちらを見る
    const hq = Q.mul(Q.mul(g, Q.yaw(tw * 0.35)), rx(-0.12 + 0.42 * a.roar - 0.20 * B + a.lean * 0.5 + 0.04 * wave(0.4) * move)), hp = plus(T([0, 0.735, -0.13]), Q.rot(hq, [0, -0.02 * s, -0.10 * s])), hs = s * 0.98; put('yetiHead', hp, hq, hs); put('yetiJaw', plus(hp, Q.rot(hq, [0, 0.03 * hs, -0.02 * hs])), Q.mul(hq, rx(-0.62 * a.mouth)), hs);
    if (a.age) for (let i = 0; i < 4; i++) { const w = (a.age * 0.55 + i / 4) % 1, m = plus(plus(hp, Q.rot(hq, [Math.sin(i * 2.4) * 0.05 * hs, (0.03 + w * 0.10) * hs, (-0.24 - w * 0.16) * hs])), [Math.sin(i * 7) * w * 0.4, w * w * 0.5, 0]); Cosmos.light(m, (0.10 + w * 0.26) * hs * 0.42, [0.62, 0.66, 0.70], 5, null, 0.55 + w * 0.44, i * 0.37 % 1); }
    // 腕
    const aq = Q.mul(g, Q.yaw(tw * 0.8)), bone = (m, p, d, ref, z = s) => put(m, p, Q.basis(d.map((x) => -x), ref), z), polar = (az, el, c) => [Math.sin(az) * Math.cos(el) * c, Math.sin(el), -Math.cos(az) * Math.cos(el)], blend = (L) => V.norm(L.reduce((v, [d, w]) => plus(v, d, w), [0, 0, 0]));
    for (const c of [-1, 1]) {
      const me = c === e, sw = wave(c > 0 ? 0.0 : 0.5) * move, amp = 0.55 + 0.35 * pace, w1 = me ? W : 0, b1 = me ? B : 0, rest = Math.max(0, 1 - w1 - b1 - a.roar), jig = Math.sin(a.age * 9 + c) * 0.05 * a.roar, az = lerp(1.95, -0.75, K), late = lerp(2.35, -1.15, K), lift = Math.sin(K * Math.PI);
      const up = blend([[V.norm([c * 0.56, -1, -0.02 - sw * amp]), rest], [polar(1.95, 0.12, c), w1], [polar(az, -0.42 - 0.16 * lift, c), b1], [polar(1.15, 0.42 + jig, c), a.roar]]), lo = blend([[V.norm([c * 0.16, -1, -0.42 - 0.35 * pace - sw * amp * 0.8]), rest], [polar(2.35, 0.75, c), w1], [polar(late, -0.50 - 0.18 * lift, c), b1], [polar(0.55, 1.05 + jig, c), a.roar]]), ha = blend([[lo, 1], [[0, -1, 0], 0.25 * rest], [[0, 0, -1], 0.5 * a.roar]]);
      const root = T([c * 0.285, 0.625, 0.04]), U = Q.rot(aq, up), L = Q.rot(aq, lo), H = Q.rot(aq, ha), elb = plus(root, U, Y.arm * s), wri = plus(elb, L, Y.fore * s), ref = Q.rot(aq, V.norm([c * 0.75 * (1 - a.roar), 0.15, 0.8])), palm = Q.rot(aq, b1 > 0.3 ? [c * Math.cos(late), 0.1, Math.sin(late)] : a.roar > 0.5 ? [0, 0, 1] : [c * 0.9, 0, 0.4]);
      bone('yetiArm', root, U, ref); bone('yetiFore', elb, L, ref); bone('yetiHand', plus(wri, L, -0.02 * s), H, palm, [s * -c * 1.32, s * 1.42, s * 1.32]);
    }
    // 足。ついている間は地面にとどめ、ひざは前へ曲げる
    const F = Q.rot(g, [0, 0, -1]), R = Q.rot(g, [1, 0, 0]), D = lerp(0.56, 0.34, pace), len = lerp(0.55, 1.05, pace) * move;
    for (const c of [-1, 1]) {
      const t = (((q - (c > 0 ? 0.5 : 0)) % 1) + 1) % 1, on = t < D, w = on ? t / D : (t - D) / (1 - D), z = w * w * (3 - 2 * w), x = on ? len * (0.5 - w) : len * (z - 0.5), y = on ? 0 : Math.sin(Math.pow(w, 0.8) * Math.PI) * lerp(0.10, 0.36, pace) * move, tilt = (on ? 0.6 * Math.max(0, w - 0.65) / 0.35 : lerp(0.75, -0.3, z)) * move, stance = c * (0.03 + 0.05 * (B + W + a.roar)), home = (B + W) * 0.16 * -c * e;
      const root = plus(hip, Q.rot(g, [c * 0.115 * s, -0.03 * s, 0])), foot = plus(plus(plus(a.p, R, (c * 0.135 + stance) * s), F, (x + home - 0.02) * s), [0, 1, 0], (y + 0.095 + Math.max(0, hop) * 0.5) * s), v = minus(foot, root), l0 = V.len(v), l1 = Y.thigh * s, l2 = Y.shin * s, l = clamp(l0, 0.3 * s, l1 + l2 - 0.01 * s), d = v.map((x) => x / l0), m = V.norm(plus(plus(F, d, -V.dot(F, d)), R, c * 0.18)), A = Math.acos(clamp((l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), -1, 1)), knee = plus(root, plus(d.map((x) => x * Math.cos(A)), m, Math.sin(A)), l1), ank = plus(root, d, l), back = F.map((x) => -x);
      bone('yetiThigh', root, V.norm(minus(knee, root)), back); bone('yetiShin', knee, V.norm(minus(ank, knee)), back); put('yetiFoot', ank, Q.mul(Q.mul(g, Q.yaw(-c * 0.14)), rx(-tilt)), s * 1.12);
    }
  },
  tip(S) { const a = this.a, T = Touch.on; if (!a || S.drop || Game.dead || S.clear || a.st === 'out') return null; return a.st === 'chase' || a.st === 'wind2' || a.st === 'hit2' ? `<b>雪男が横に並んだ！</b>腕を上げたら反対側へ逃げるか、${T ? '「ジャンプ」' : 'スペース'}で跳び越えろ` : a.st === 'daze' ? '<b>ひるんだ！</b>今のうちに逃げろ' : '<b>雪男だ！</b>腕を振り上げた側をよけて、反対側をすり抜けろ'; },
};
// 現れてほえる間は、雪男へ寄って大きく見せる
{ const frame = Dune.frame; Dune.frame = function (cam, ...a) { const z = Game.scene === Sled ? Yeti.zoom || 0 : 0; return frame.call(this, z > 0.01 ? { ...cam, fov: 2 * Math.atan(Math.tan(cam.fov / 2) * (1 - 0.48 * z)) } : cam, ...a); }; }
{ const S0 = { aim: Sled.aim, mid: Sled.mid, step: Sled.step, tips: Sled.tips, reset: Sled.reset, foes: Sled.drawFoes }; Object.assign(Sled, {
  reset(keep) { S0.reset.call(this, keep); Yeti.reset(); },
  step(dt, c) { const y = Yeti.a; if (y && !Game.dead) dt *= y.st === 'roar' ? 0.42 : y.st === 'rise' || y.st === 'wind1' ? 0.58 : 1; S0.step.call(this, dt, c); Yeti.step(this, dt); Yeti.zoom = damp(Yeti.zoom || 0, Yeti.a && !Game.dead && (Yeti.a.st === 'rise' || Yeti.a.st === 'roar') ? 1 : 0, 9, dt / (y ? 0.5 : 1)); }      /* 現れて一撃が来るまで、時間がゆっくりになる */,
  aim() { S0.aim.call(this); const a = Yeti.a; if (this.target || !a || !a.p || a.d - this.d < 1 || a.d - this.d > 150) return; const d = this.dir(Player.yaw), x = a.p[0] - Player.p[0], z = a.p[2] - Player.p[2], l = Math.hypot(x, z); if (Math.acos(clamp((x * d[0] + z * d[2]) / l, -1, 1)) < 0.14 + 4 / l) this.target = a; },
  mid(e) { return e.beast ? plus(e.p, [0, 1.25 * e.size, 0]) : S0.mid.call(this, e); },
  drawFoes(...a) { S0.foes.apply(this, a); if (Yeti.a) { Route.mesh(...Yeti.parts); Yeti.draw(); } },
  tips() { return Yeti.tip(this) || S0.tips.call(this); },
}); }
