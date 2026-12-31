'use strict';
// 嵐の森にひそむ巨獣、ティラノサウルス（js/storm.js の kind が beast の時に出る）
//   Tyran は体と走り方。鼻先から尾まで、ひと続きの皮で作り、走りの1歩ぶんを、こま送りの形にして順に見せる。頭とあごは別の部品で、向きと口の開きを変えられる
//   座標は [前, 上]。足の裏が 0、腰の高さがおよそ 3。前が -Z。TYRANT.size 倍して出す
//   Tyrant は動き。足音 → 稲光に浮かぶ影 → 目の前でほえる → 追いかけっこ → がけを飛び降りるか、雷で倒れた木が道をふさいで逃げ切る。倒すことはできない
const TYRANT = { size: 2.25, stride: 35, omen: 250, see: 108, cruise: 31, boost: 42, hurt: 20, reach: 3.2 };
const Tyran = {
  N: 28, made: 0, femur: 1.22, tibia: 1.24, foot: 0.80, duty: 0.32, len: 3.1,
  bones(q, stand) {
    const T = 6.2832, dip = (x) => { const p = ((x * 2) % 1 + 1) % 1; return p < 0.26 ? soft(0, 0.26, p) : Math.pow(1 - soft(0.26, 1, p), 1.2); }, y0 = stand ? 2.92 : 2.90 - 0.27 * dip(q), sway = stand ? 0.25 : Math.sin(q * T), nod = stand ? 0 : 0.035 - 0.075 * dip(q - 0.05), D = this.duty, dir = (a) => [Math.sin(a), -Math.cos(a)], add = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l];
    // [前, 上, よこの厚み, 上下の厚み, よこのずれ]
    const tail = (f, y, w, h) => { const k = Math.pow((-f - 0.4) / 6.4, 1.6), a = -f / 6.8; return [f * 0.90, y0 + y + (stand ? -0.25 * k : 0.16 * k * Math.sin((q * 2 - a * 0.9) * T)), w * 1.12, h * 1.14, 0.62 * k * Math.sin((q - a * 0.42) * T) * (stand ? 0.5 : 1)]; }, trunk = (f, y, w, h) => [f, y0 + y + nod * (f - 0.2), w, h, -0.045 * sway * f];
    const spine = [tail(-6.90, 0.46, 0.015, 0.018), tail(-6.3, 0.45, 0.065, 0.075), tail(-5.4, 0.42, 0.120, 0.145), tail(-4.3, 0.37, 0.185, 0.225), tail(-3.2, 0.31, 0.270, 0.345), tail(-2.2, 0.25, 0.370, 0.500), tail(-1.35, 0.19, 0.455, 0.650), trunk(-0.60, 0.16, 0.505, 0.770), trunk(0.10, 0.14, 0.540, 0.830), trunk(0.80, 0.06, 0.610, 0.880), trunk(1.50, -0.03, 0.720, 0.980), trunk(2.15, 0.00, 0.690, 0.960), trunk(2.70, 0.14, 0.640, 0.900), trunk(3.06, 0.40, 0.590, 0.840), trunk(3.36, 0.68, 0.560, 0.780), trunk(3.62, 0.92, 0.540, 0.730), trunk(3.86, 1.10, 0.510, 0.680), trunk(4.08, 1.18, 0.440, 0.580)];
    const joint = (a, b, l1, l2) => { const d = [b[0] - a[0], b[1] - a[1]], L = clamp(Math.hypot(...d), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.006), A = Math.atan2(d[0], -d[1]) + Math.acos(clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1)); return add(a, dir(A), l1); }, legs = [];
    for (const [on, side] of [[0, -1], [0.5, 1]]) {
      const t = (((q - on) % 1) + 1) % 1, down = stand || t < D, w = down ? t / D : (t - D) / (1 - D), len = this.len; let x, y = 0, lean, curl = 0; const m = 0.12;
      if (stand) { x = side * 0.62 + 0.25; lean = side > 0 ? 0.62 : 0.30; }
      else if (down) { x = m + len * (0.5 - w); lean = lerp(0.52, 0.40, soft(0, 0.4, w)) - 1.05 * Math.pow(soft(0.35, 1, w), 1.4); curl = -0.5 * soft(0.6, 1, w); }
      else { const k = w * w * (3 - 2 * w), s = Math.sin(w * Math.PI); x = m + len * (k - 0.5) - 0.55 * s * (1 - w) + 0.62 * s * w; y = 0.66 * Math.pow(Math.sin(Math.pow(w, 0.80) * Math.PI), 1.1); lean = lerp(-0.65, 0.52, soft(0.18, 0.92, w)) - 0.55 * Math.sin(Math.min(1, w * 1.5) * Math.PI); curl = -0.5 * (1 - w) - 0.95 * Math.sin(Math.min(1, w * 1.25) * Math.PI); }
      const H = [0.10 + 0.05 * Math.sin((q - on) * T), y0 + 0.02], pad = [x, y + 0.13 + (down ? 0.10 * soft(0.55, 1, w) * (stand ? 0 : 1) : 0.05)], an0 = add(pad, dir(lean), -this.foot), kn = joint(H, an0, this.femur, this.tibia), v = [an0[0] - kn[0], an0[1] - kn[1]], l = Math.hypot(...v), an = add(kn, [v[0] / l, v[1] / l], this.tibia); legs.push({ side, H, kn, an, pad: add(an, dir(lean), this.foot), lean, curl, down });
    }
    return { spine, legs, dir, add, head: [4.04, y0 + 1.14 + nod * 4.0], chest: y0 - 0.22 + nod * 2.6, hx: -0.045 * sway * 4.04 };
  },
  // 輪をつないだ皮。色は tone(点, 向き, i, a)、皮の目は m で決める
  skin(S, G, tone, cu = 1, cv = 1, z = -1) {
    const n = G.length, m = G[0].length, mid = G.map((L) => L.reduce((a, p) => plus(a, p, 1 / m), [0, 0, 0])), nor = G.map((L, i) => L.map((p, j) => { const v = V.norm(V.cross(minus(L[(j + 1) % m], L[(j + m - 1) % m]), minus(G[Math.min(n - 1, i + 1)][j], G[Math.max(0, i - 1)][j]))); return V.dot(v, minus(p, mid[i])) < 0 ? v.map((x) => -x) : v; })), at = [0]; for (let i = 1; i < n; i++) at.push(at[i - 1] + V.len(minus(mid[i], mid[i - 1])));
    const col = G.map((L, i) => L.map((p, j) => tone(p, nor[i][j], i / (n - 1), j / m * 6.2832))); for (let i = 0; i + 1 < n; i++) for (let j = 0; j < m; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const k = (j + b) % m; S.d.push(...G[i + a][k], ...nor[i + a][k], ...col[i + a][k], at[i + a] * cu, (j + b) / m * cv, z); } return { G, nor };
  },
  BACK: [0.030, 0.029, 0.024], SIDE: [0.082, 0.068, 0.047], PALE: [0.165, 0.135, 0.095], RED: [0.100, 0.040, 0.026],
  mesh(q, stand) {
    const S = new Shape(), P = this.bones(q, stand), mix = (a, b, t) => a.map((x, i) => lerp(x, b[i], clamp(t, 0, 1))), { BACK, SIDE, PALE, RED } = this, body = Nomad.curve(P.spine, 74), n = body.length, T = 6.2832;
    // 胴。背は少しとがり、腹はすぼまる。肩、腰、のどのふくらみと、首のしわ
    const G = body.map((r, i) => { const a = body[Math.max(0, i - 1)], b = body[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], k = i / (n - 1); return Array.from({ length: 30 }, (_, j) => { const u = j / 30 * T, s = Math.sin(u), c = Math.cos(u), nz = N3(k * 38 + 3, c * 2.2 + 7, s * 2.2 + 7) - 0.5, bulge = 1 + 0.05 * nz + 0.06 * Math.exp(-Math.pow((k - 0.50) / 0.05, 2)) * Math.exp(-Math.pow((s - 0.45) / 0.5, 2)) + 0.05 * Math.exp(-Math.pow((k - 0.80) / 0.04, 2)) * (1 - Math.abs(s)) + 0.014 * Math.sin(k * 210) * soft(0.80, 0.90, k) * soft(0.5, -0.6, s), w = r[2] * c * (s < 0 ? 1 - 0.26 * s * s : 1 - 0.12 * s * s) * bulge, h = r[3] * s * bulge * (s > 0 ? 1 + 0.06 * Math.pow(s, 8) : 1); return [r[4] + w, r[1] + t[0] * h, -(r[0] - t[1] * h)]; }); });
    this.skin(S, G, (p, N, k, u) => { const up = Math.sin(u), band = soft(0.52, 0.80, N3(k * 30, 3, 1) * 0.55 + 0.45 * Math.sin(k * 92 + 2.2 * N3(k * 18, up * 2 + 4, 2))) * soft(-0.35, 0.5, up); return mix(mix(mix(SIDE, BACK, soft(-0.05, 0.75, up) * 0.95), PALE, soft(-0.30, -0.95, up) * 0.85), BACK.map((x) => x * 0.6), band * 0.8); }, 1, 3.4);
    // 背すじの、低い突起
    for (let i = 5; i < n - 1; i += 1) { const r = body[i], b = body[i - 1], l = Math.hypot(r[0] - b[0], r[1] - b[1]) || 1, t = [(r[0] - b[0]) / l, (r[1] - b[1]) / l], h = (0.030 + 0.045 * soft(0, 20, i) * (0.7 + 0.3 * (i % 3))) * (i > 62 ? 0.7 : 1), o = [r[4], r[1] + t[0] * r[3] * 1.03, -(r[0] - t[1] * r[3] * 1.03)]; S.path([plus(o, [0, -0.03, -0.06]), plus(o, [0, h * 0.7, 0]), plus(o, [0, h, 0.05]), plus(o, [0, -0.02, 0.09])], [0.012, 0.030, 0.020, 0.006], BACK.map((x) => x * 0.9), [0.7, 0, 0], 6); }
    for (const g of P.legs) this.leg(S, P, g, mix); S.both((s) => this.arm(S, P, s)); return S;
  },
  leg(S, P, g, mix) {
    const { BACK, SIDE, PALE } = this, { side, H, kn, an, pad, lean, curl } = g, J = [H, kn, an, pad], { dir, add } = P;
    // [骨の番号, 骨の中の位置, よこ, 前後, 前後のずれ]
    const F = [[0, -0.46, 0.05, 0.10, 0.02], [0, -0.30, 0.200, 0.440, 0.00], [0, 0.00, 0.285, 0.620, -0.03], [0, 0.35, 0.295, 0.560, -0.03], [0, 0.72, 0.245, 0.400, -0.01], [0, 1.0, 0.200, 0.300, 0.02], [1, 0.16, 0.190, 0.290, -0.05], [1, 0.36, 0.170, 0.255, -0.06], [1, 0.62, 0.115, 0.165, -0.03], [1, 0.86, 0.088, 0.120, -0.01], [1, 1.0, 0.102, 0.140, -0.02], [2, 0.18, 0.090, 0.112, 0], [2, 0.50, 0.086, 0.094, 0], [2, 0.82, 0.105, 0.104, 0], [2, 1.0, 0.120, 0.115, 0.01], [2, 1.10, 0.05, 0.05, 0.01]];
    const rows = Nomad.curve(F.map(([b, t, w, h, o]) => { const a = J[b], c = J[b + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, u = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; return [lerp(a[0], c[0], t) - u[1] * o, lerp(a[1], c[1], t) + u[0] * o, w * [1.34, 1.72, 1.85][b], h * [1.20, 1.55, 1.75][b]]; }), 48), n = rows.length, X = (k) => side * lerp(0.42, 0.36, soft(0.05, 0.7, k));
    const G = rows.map((r, i) => { const a = rows[Math.max(0, i - 1)], b = rows[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], k = i / (n - 1); return Array.from({ length: 18 }, (_, j) => { const u = j / 18 * 6.2832, nz = 1 + 0.07 * (N3(k * 22 + side * 5 + 9, Math.cos(u) * 2 + 5, Math.sin(u) * 2 + 5) - 0.5), w = Math.cos(u) * r[2] * nz, h = Math.sin(u) * r[3] * nz; return [X(k) + w, r[1] + t[0] * h, -(r[0] - t[1] * h)]; }); });
    this.skin(S, G, (p, N, k, u) => mix(mix(mix(SIDE, BACK, soft(-0.2, 0.9, N[0] * side) * 0.55 * (1 - k)), BACK.map((x) => x * 0.8), soft(0.55, 0.85, k)), PALE, soft(0.1, 0.9, -N[0] * side) * 0.35 * (1 - k)), 1, 1.6);
    // 三本の指と、大きなつめ。後ろに小さな指
    const x0 = X(1), tone = (a) => (p, N) => mix(BACK, SIDE, 0.35 + 0.3 * N[1]).map((c) => c * a), toe = (yaw, len, r) => {
      const c = Math.cos(yaw), s = Math.sin(yaw), P3 = []; let p = [0, 0], a = curl * 0.35 - 0.10; const L = [0, 0.30, 0.34, 0.36]; for (let i = 0; i < 4; i++) { p = [p[0] + Math.cos(a) * L[i] * len, p[1] + Math.sin(a) * L[i] * len]; P3.push([p[0], Math.max(p[1], -0.10 + (g.down ? 0 : -9)), r * [1.05, 1.0, 0.86, 0.66][i]]); a += curl * 0.42 + (i === 0 ? 0.08 : 0.02); }
      const R = Nomad.curve(P3, 12).map(([f, y, w], i) => { const k = w * (1 + 0.10 * Math.cos(i * 2.1)); return Array.from({ length: 10 }, (_, j) => { const u = j / 10 * 6.2832, h = Math.sin(u) * k * 0.82; return [x0 + s * f + c * Math.cos(u) * k, pad[1] + y + h, -(pad[0] + c * f - s * Math.cos(u) * k * side * 0)]; }); }); this.skin(S, R, tone(1), 1, 0.7);
      const e = P3[3], o = [x0 + s * e[0], pad[1] + e[1] + 0.01, -(pad[0] + c * e[0])], f = [s * Math.cos(a), Math.sin(a), -c * Math.cos(a)]; S.path([plus(o, f, -0.03), plus(plus(o, f, 0.08), [0, 0.018, 0]), plus(plus(o, f, 0.17), [0, -0.012, 0]), plus(plus(o, f, 0.245), [0, -0.075, 0])], [r * 0.55, r * 0.50, r * 0.32, 0.004], [0.050, 0.044, 0.038], [0.62, 0.05, 0], 9);
    }; toe(side * 0.46, 0.96, 0.175); toe(0, 1.14, 0.195); toe(-side * 0.44, 0.92, 0.170); const d = add(pad, dir(lean), -0.26); S.path([[x0 - side * 0.07, d[1], -(d[0] - 0.08)], [x0 - side * 0.13, d[1] - 0.09, -(d[0] - 0.17)], [x0 - side * 0.14, d[1] - 0.19, -(d[0] - 0.17)]], [0.050, 0.036, 0.004], [0.06, 0.05, 0.042], [0.65, 0, 0], 7);
  },
  arm(S, P, s) {
    const y = P.chest, o = [s * 0.46, y, -2.72], e = plus(o, [s * 0.10, -0.33, 0.20]), h = plus(e, [-s * 0.05, -0.12, -0.32]); this.tube(S, [plus(o, [-s * 0.12, 0.10, 0.05]), o, plus(plus(o, minus(e, o), 0.55), [s * 0.02, 0, 0.02]), e, plus(e, minus(h, e), 0.5), h], [0.12, 0.125, 0.092, 0.070, 0.062, 0.050], this.SIDE); for (const k of [-1, 1]) { const f = plus(h, [k * 0.035 - s * 0.02, -0.07, -0.13]); S.path([h, f, plus(f, [0, -0.09, -0.05]), plus(f, [0, -0.15, 0.00])], [0.040, 0.030, 0.021, 0.003], [0.05, 0.045, 0.038], [0.62, 0, 0], 7); }
  },
  tube(S, P, r, col, seg = 12) { const L = Nomad.curve(P.map((p, i) => [...p, r[i]]), 14); this.skin(S, L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], d = V.norm(minus(b.slice(0, 3), a.slice(0, 3))), u = V.norm(V.cross(d, [1, 0.1, 0.2])), w = V.cross(d, u); return Array.from({ length: seg }, (_, j) => { const q = j / seg * 6.2832; return plus(plus(p.slice(0, 3), u, Math.cos(q) * p[3]), w, Math.sin(q) * p[3]); }); }), () => col, 1, 0.6); },
  // 頭。首のつけ根が原点。上あごの、骨ばった形
  head() {
    const S = new Shape(), { BACK, SIDE, PALE, RED } = this, mix = (a, b, t) => a.map((x, i) => lerp(x, b[i], clamp(t, 0, 1))), g = (x, s) => Math.exp(-x * x / (2 * s * s));
    // [前(-z), よこ, 上, 下]
    const rows = Nomad.curve([[-0.42, 0.24, 0.24, -0.34], [-0.22, 0.31, 0.32, -0.40], [0.00, 0.375, 0.375, -0.34], [0.20, 0.405, 0.385, -0.20], [0.40, 0.375, 0.375, -0.135], [0.58, 0.305, 0.335, -0.130], [0.78, 0.232, 0.270, -0.145], [1.00, 0.210, 0.250, -0.170], [1.22, 0.200, 0.232, -0.190], [1.42, 0.178, 0.185, -0.185], [1.55, 0.125, 0.100, -0.165], [1.61, 0.030, -0.03, -0.110]], 84);
    const G = rows.map(([f, w, t, b]) => Array.from({ length: 72 }, (_, j) => {
      const u = j / 72 * 6.2832, c = Math.cos(u), s = Math.sin(u), p = 2 / 2.7, cx = Math.sign(c) * Math.pow(Math.abs(c), p), sy = Math.sign(s) * Math.pow(Math.abs(s), p), my = (t + b) / 2, hh = (t - b) / 2; let x = cx * w * (sy > 0 ? 1 - 0.30 * sy * soft(0.45, 0.8, f) - 0.12 * sy : 1), y = my + sy * hh; const ax = Math.abs(x), sd = Math.sign(x) || 1, side = soft(0.25, 0.8, Math.abs(cx));
      let o = 0.075 * g(f - 0.56, 0.075) * g(y - 0.315, 0.055) * side;      // 目の前の、とがった骨
      o += 0.055 * g(f - 0.30, 0.085) * g(y - 0.330, 0.050) * side + 0.030 * g(y - 0.26, 0.022) * soft(0.14, 0.26, f) * soft(0.70, 0.52, f) * side;      // まゆ
      o -= 0.060 * g(f - 0.435, 0.062) * g(y - 0.185, 0.052) * side;      // 目のくぼみ
      o -= 0.046 * soft(0.62, 0.70, f - (y - 0.03) * 0.5) * soft(1.04, 0.90, f) * g(y - 0.055, 0.075) * side;      // ほおの大きなくぼみ
      o += 0.020 * g(y + 0.075, 0.030) * soft(0.45, 0.65, f) * soft(1.5, 1.3, f) * side + 0.050 * g(f - 0.12, 0.13) * g(y + 0.02, 0.16) * side;      // 歯の上のふち、あごの筋肉
      o -= 0.035 * g(f - 1.40, 0.032) * g(y - 0.060, 0.022) * side; const rx = (N3(f * 14 + 3, x * 10 + 9, 2) - 0.4);
      const top = soft(0.3, 0.95, sy) * soft(0.50, 0.70, f) * soft(1.52, 1.3, f); y += top * (0.045 * rx + 0.022) * g(ax, 0.10); o += 0.012 * (N3(f * 30, y * 30 + 9, sd + 3) - 0.5) + 0.010 * Math.sin(y * 70 + f * 14) * soft(0.10, -0.25, f);
      const nx = cx, ny = sy * 0.5; return [x + nx * o, y + ny * o, -f];
    }));
    const under = (p, N) => N[1] < -0.55 && -p[2] > 0.30 && Math.abs(p[0]) < 0.17; this.skin(S, G, (p, N) => { const f = -p[2], up = soft(-0.05, 0.30, p[1] - 0.05 * f); let c = mix(mix(PALE, SIDE, soft(-0.32, -0.02, p[1])), BACK, up * 0.9); c = mix(c, RED, 0.65 * g(f - 0.46, 0.16) * g(p[1] - 0.32, 0.07) + 0.35 * soft(0.55, 0.8, f) * g(p[0], 0.07) * soft(0.1, 0.25, p[1])); c = mix(c, [0.02, 0.016, 0.014], 0.85 * g(f - 0.435, 0.055) * g(p[1] - 0.185, 0.045) + 0.8 * g(f - 1.40, 0.028) * g(p[1] - 0.06, 0.018)); return under(p, N) ? [0.052, 0.0105, 0.0095] : c; }, 1.25, 2.1);
    S.both((s) => {
      // 目。ヘビやトカゲのような、黄色い虹彩と、縦に細いひとみ。上のまぶたが、前へ下がって半分かぶさる
      const e = [s * 0.300, 0.182, -0.440], A = 72, B = 110, pt = (i, j) => { const a = i / A * Math.PI, b = j / B * 6.2832; return [Math.cos(a), Math.sin(a) * Math.sin(b), Math.sin(a) * Math.cos(b)]; };      // [外, 上, 後ろ]
      const iris = ([x, y, z]) => { const dz = z / 0.80, dy = y / 0.80, l = Math.hypot(dz, dy), slit = 0.105 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y) / 0.80, 2)), 0.8), a = Math.atan2(dy, dz); if (Math.abs(z) < slit) return [0.0015, 0.0015, 0.001]; if (l > 1) return [0.030, 0.022, 0.012]; const ray = 0.62 + 0.38 * Math.sin(a * 23 + 5 * Math.sin(a * 7)) * soft(0.1, 0.6, l), rim = soft(1.0, 0.78, l), gold = soft(0.85, 0.15, l); return mix([0.13, 0.12, 0.012], [0.60, 0.40, 0.035], gold).map((c) => c * ray * (0.12 + 0.88 * rim)); };
      const at = (n) => [e[0] + s * n[0] * 0.058, e[1] + n[1] * 0.050, e[2] + n[2] * 0.090]; for (let i = 0; i < A / 2; i++) for (let j = 0; j < B; j++) { for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const n = pt(i + a, j + b), N = V.norm([s * n[0] / 0.058, n[1] / 0.050, n[2] / 0.090]); S.d.push(...at(n), ...N, ...iris(n), 0.62, 0.02, 0.55); } }
      const lid = (P, r, h, k) => { const Z = 1.34, L = Nomad.curve(P.map((p, i) => [0.300 + (p[0] - 0.300) * 1.2 + 0.004, 0.182 + (p[1] - 0.182) * Z, -0.440 + (p[2] + 0.440) * Z, r[i] * 1.15, h[i] * Z]), 34), n = L.length; this.skin(S, L.map(([x, y, z, w, u]) => Array.from({ length: 16 }, (_, q) => { const a = q / 16 * 6.2832; return [s * (x + Math.cos(a) * w), y + Math.sin(a) * u, z]; })), (p) => mix(mix(SIDE, BACK, 0.55), RED, 0.25 * soft(0.20, 0.27, p[1])).map((c) => c * k), 2.2, 0.5); };
      lid([[0.272, 0.212, -0.300], [0.298, 0.218, -0.350], [0.313, 0.217, -0.400], [0.317, 0.206, -0.450], [0.306, 0.188, -0.505], [0.280, 0.168, -0.570]], [0.006, 0.022, 0.034, 0.036, 0.026, 0.006], [0.010, 0.022, 0.029, 0.029, 0.022, 0.008], 0.85);      // 上のまぶた。前へ下がる
      lid([[0.280, 0.166, -0.335], [0.303, 0.155, -0.385], [0.310, 0.151, -0.440], [0.302, 0.153, -0.495], [0.280, 0.158, -0.550]], [0.006, 0.020, 0.027, 0.021, 0.006], [0.007, 0.012, 0.014, 0.012, 0.006], 0.85);      // 下のまぶた
      // 上の歯。長さがふぞろいで、少し後ろへ反る
      for (let i = 0; i < 14; i++) { const f = 0.52 + i * 0.076, w = f < 1.42 ? lerp(0.265, 0.165, soft(0.52, 1.0, f)) - 0.012 * (i % 2) - 0.03 * soft(1.2, 1.42, f) : lerp(0.135, 0.045, (f - 1.42) / 0.12), y = lerp(-0.115, -0.170, soft(0.5, 1.2, f)), l = (0.085 + 0.080 * g(f - 1.14, 0.20)) * [1, 0.72, 1.08, 0.62, 0.95][i % 5]; this.tooth(S, [s * w, y + 0.012, -Math.min(f, 1.545)], l, -1, s); }
    }); return S;
  },
  tooth(S, p, l, up, s) { const r = 0.014 + l * 0.10; S.path([p, plus(p, [s * 0.004, up * l * 0.42, -0.004]), plus(p, [s * 0.002, up * l * 0.78, 0.008]), plus(p, [0, up * l, 0.026])], [r * 1.05, r, r * 0.62, 0.0015], [0.36, 0.29, 0.18], [0.28, 0, 0], 8); },
  // 下あご。ちょうつがい（頭の原点から [0, -0.17, -0.10]）が原点
  jaw() {
    const S = new Shape(), { BACK, SIDE, PALE } = this, mix = (a, b, t) => a.map((x, i) => lerp(x, b[i], clamp(t, 0, 1))), rows = Nomad.curve([[-0.26, 0.10, 0.00, -0.14], [-0.14, 0.26, 0.05, -0.23], [0.05, 0.315, 0.040, -0.265], [0.28, 0.295, -0.005, -0.255], [0.55, 0.235, -0.025, -0.230], [0.85, 0.190, -0.035, -0.205], [1.12, 0.165, -0.040, -0.200], [1.30, 0.130, -0.030, -0.185], [1.41, 0.070, -0.040, -0.140], [1.44, 0.015, -0.07, -0.10]], 48);
    const G = rows.map(([f, w, t, b]) => Array.from({ length: 40 }, (_, j) => { const u = j / 40 * 6.2832, c = Math.cos(u), s = Math.sin(u), cx = Math.sign(c) * Math.pow(Math.abs(c), 0.72), sy = Math.sign(s) * Math.pow(Math.abs(s), 0.72), trough = sy > 0.5 ? -0.055 * soft(0.75, 0.35, Math.abs(cx)) * soft(0.1, 0.4, f) : 0; return [cx * w * (sy < 0 ? 1 + 0.22 * sy : 1) * (1 + 0.03 * Math.sin(f * 22 + sy * 3)), (t + b) / 2 + sy * (t - b) / 2 + trough, -f]; }));
    this.skin(S, G, (p, N) => N[1] > 0.35 && Math.abs(p[0]) < 0.30 ? [0.050, 0.0100, 0.0090] : mix(mix(SIDE, BACK, 0.35), PALE, soft(-0.12, -0.24, p[1]) * 0.85), 1.25, 1.5);
    this.tube(S, [[0, -0.04, -0.12], [0, -0.035, -0.45], [0, -0.045, -0.80], [0, -0.050, -1.10], [0, -0.04, -1.22]], [0.09, 0.095, 0.082, 0.060, 0.012], [0.085, 0.018, 0.016], 12);
    S.both((s) => { for (let i = 0; i < 13; i++) { const f = 0.36 + i * 0.082, w = f < 1.24 ? lerp(0.262, 0.150, soft(0.36, 1.05, f)) - 0.02 * soft(1.0, 1.24, f) : lerp(0.115, 0.045, (f - 1.24) / 0.12), l = (0.062 + 0.058 * soft(0.5, 1.15, f)) * [0.8, 1.05, 0.68, 0.95][i % 4]; this.tooth(S, [s * w, -0.045, -Math.min(f, 1.37)], l, 1, s); } }); return S;
  },
  name: (k) => 'tyranF' + k,
  make() { if (!this.ready) { this.ready = true; Cosmos.add('tyranHead', this.head()); Cosmos.add('tyranJaw', this.jaw()); Cosmos.add('tyranStand', this.mesh(0, true)); return; } if (this.made < this.N) { Cosmos.add(this.name(this.made), this.mesh(this.made / this.N)); this.made++; } },
  // p は足もと、yaw は体の向き、o は { q 走りの場所 0〜1（null なら立つ）, look [左右, 上下], open 口 }
  put(p, yaw, o = {}) {
    while (!this.ready || o.q !== null && this.made < this.N) this.make(); const s = o.size || TYRANT.size, q = Q.mul(Q.mul(Q.yaw(yaw), [0, 0, Math.sin((o.roll || 0) / 2), Math.cos((o.roll || 0) / 2)]), [Math.sin((o.tip || 0) / 2), 0, 0, Math.cos((o.tip || 0) / 2)]), stand = o.q === null, f = stand ? 0 : Math.floor(((o.q % 1) + 1) % 1 * this.N), B = this.bones(f / this.N, stand), rx = (a) => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], look = o.look || [0, 0], opt = { seed: 6, flash: o.flash || 0 };
    Grove.put(stand ? 'tyranStand' : this.name(f), p, q, s, opt); const at = plus(p, Q.rot(q, [B.hx, B.head[1], -B.head[0]].map((x) => x * s))), h = Q.mul(Q.mul(q, Q.yaw(look[0])), rx(look[1])); const K = [1.70 * s, 2.42 * s, 1.26 * s], v = (x, y, z) => plus(at, Q.rot(h, [x * K[0], y * K[1], z * K[2]])); Grove.put('tyranHead', at, h, K, opt); Grove.put('tyranJaw', v(0, -0.17, -0.10), Q.mul(h, rx(-(o.open || 0.04))), K, opt); return { at, h, mouth: v(0, -0.2, -1.2), eye: (e) => v(e * 0.36, 0.182, -0.45) };
  },
};
const Tyrant = {
  state: 'none', p: [0, 0, 0], yaw: 0, q: 0, v: 0, open: 0, look: [0, 0],
  on() { return Storm.on() && Storm.kind === 'beast' && this.from > 0; },
  busy() { return this.on() && this.state !== 'gone' && this.state !== 'stop'; },
  hunting() { return this.on() && ['hunt', 'side', 'wind', 'bite', 'back'].includes(this.state); },
  // 現れる所 from と、逃げ切る所 to を決める。先に谷かがけがあれば、そこを跳んで逃げ切る。なければ、雷で倒れた木が道をふさぐ
  plot() {
    Object.assign(this, { tip: 0, state: 'none', from: 0, to: 0, leap: false, steps: 0, stepT: 0, bites: 0, hits: 0, stun: 0, calm: 0, open: 0, look: [0, 0], q: 0, v: 0, t: 0, say: null, paved: false, glance: 0, fled: false, flash1: false, flash2: false, slow: 0, shots: 0 }); if (Storm.kind !== 'beast') return;
    const S = Speeder, T = Storm.tree, a0 = T ? T.d + 150 : 560, end = S.goalD - 330, gaps = [...Cliff.pits.map((p) => ({ a: p.c - CLIFF.wide - 8, b: p.c + CLIFF.wide + 40 })), ...(Cliff.drop ? [{ a: Cliff.drop.d - 6, b: Cliff.drop.d + 160 }] : [])].sort((x, y) => x.a - y.a), L = []; let s = a0; for (const g of [...gaps, { a: end, b: end, last: true }]) { if (g.a > s) L.push({ s, e: Math.min(g.a, end), leap: !g.last && g.a < end }); s = Math.max(s, g.b); }
    const w = L.find((x) => x.e - x.s > 560) || L.sort((x, y) => (y.e - y.s) - (x.e - x.s))[0]; if (!w || w.e - w.s < 330) return; this.from = Math.max(w.s + 40, Math.min(w.s + 110, w.e - 480)); this.leap = w.leap && w.e - this.from < 980; this.to = this.leap ? w.e : Math.min(w.e, this.from + 880);
    Fallen.list = Fallen.list.filter((t) => t.storm || t.d < this.from - 70 || t.d > this.to + (this.leap ? 0 : 190)); const R = makeRng(331 + Grove.seed * 5); this.edge = R() < 0.5 ? -1 : 1;
  },
  // 現れる所は見通しをよくし、追いかけっこの間は、道に近い太い木をへらす
  bare(x, z, r) { if (!this.on()) return false; const d = -z, o = Math.abs(x - Speeder.trail(d)); if (d > this.from - 125 && d < this.from + 14) return o < 13 + r; if (d < this.from || d > this.to + 90) return false; const h = Math.sin(x * 12.99 + z * 78.23) * 43758.5; return o < 5 + r || o < 19 && h - Math.floor(h) > 0.27 || !this.leap && Math.abs(d - this.to) < 40 && o < 22; },
  roar(p = 1) { Sound.tone(0.60 * p, 58, 24, 2.3, 'sawtooth'); Sound.tone(0.30 * p, 38, 22, 2.6, 'sine'); Sound.tone(0.55 * p, 150, 48, 1.7, 'sawtooth'); Sound.tone(0.42 * p, 97, 33, 1.9, 'sawtooth'); Sound.tone(0.12 * p, 640, 180, 1.2, 'sawtooth'); Sound.burst(0.95 * p, 760, 130, 1.8, 'lowpass'); Sound.burst(0.34 * p, 1900, 420, 1.1); setTimeout(() => { Sound.tone(0.30 * p, 70, 28, 1.3, 'sawtooth'); Sound.burst(0.4 * p, 300, 80, 1.3, 'lowpass'); }, 900); },
stomp(k) {
    Storm.quake = Math.max(Storm.quake, k * 1.3); if (Speeder.cam && Game.effects && !Game.calm) Speeder.cam.y -= 0.34 * k; Sound.tone(0.80 * k, 138, 44, 0.26); Sound.tone(1.0 * k, 52, 19, 0.75, 'sine'); Sound.tone(0.45 * k, 84, 30, 0.30); Sound.burst(0.80 * k, 190, 38, 0.65, 'lowpass'); Sound.burst(0.28 * k, 900, 160, 0.16, 'lowpass'); if (k > 0.2) Game.addShake(0.42 * k);
    // ゆれで、葉や小枝が降ってくる
    const P = Player.p, f = Speeder.dir(); if (k > 0.35) for (let i = 0; i < 7 * k; i++) { const u = (Math.random() - 0.5) * 22, a = 10 + Math.random() * 30; Speeder.bits.push({ p: [P[0] + f[0] * a - f[2] * u, P[1] + 5 + Math.random() * 6, P[2] + f[2] * a + f[0] * u], v: [(Math.random() - 0.5) * 3, -2 - Math.random() * 4, (Math.random() - 0.5) * 3], t: 0, life: 1.4, s: 0.12 + Math.random() * 0.22, q: Q.yaw(Math.random() * 6), hot: false }); }
  },
  // 足が着いた所の、はねる泥
  splat(w, k = 1) { const D = Speeder.dir(), side = [Math.cos(this.yaw), -Math.sin(this.yaw)], e = Math.floor(this.q * 2) % 2 ? 1 : -1, m = [this.p[0] + side[0] * e * 0.9 * TYRANT.size, this.p[1] + 0.3, this.p[2] + side[1] * e * 0.9 * TYRANT.size], n = Math.round((Touch.on ? 8 : 15) * k); for (let i = 0; i < n; i++) { const a = i / n * 6.283, v = 5 + Math.random() * 8; Speeder.bits.push({ p: m.slice(), v: [Math.cos(a) * v + D[0] * this.v * 0.35, 4 + Math.random() * 8, Math.sin(a) * v + D[2] * this.v * 0.35], t: 0, life: 0.9, s: 0.25 + Math.random() * 0.55, q: Q.yaw(Math.random() * 6), hot: false }); } },
  step(dt) {
    const S = Speeder, G = Game, P = Player.p, d = -P[2]; if (!this.on()) return; if (!Tyran.ready || Tyran.made < Tyran.N) { if (d > STORM.from && (this.bake = (this.bake || 0) + 1) % 2) Tyran.make(); }
    this.t += dt; if (this.say && (this.say.t -= dt) < 0) this.say = null; const left = this.from - d;
    if (this.state === 'none' && left < TYRANT.omen) { this.state = 'omen'; this.t = 0; this.stepT = 0.4; }
    if (this.busy() && this.state !== 'none') { S.wait = Math.max(S.wait, 2.5); Wild.wait = Math.max(Wild.wait, 4); Onrush.wait = Math.max(Onrush.wait, 5); Flock.wait = Math.max(Flock.wait, 6); for (const e of S.foes) if (e.role !== 'gone') { e.role = 'lead'; e.over = 2; e.off = 240; if (V.len(minus(e.p, P)) > 90) e.hp = -99; } S.foes = S.foes.filter((e) => e.hp > 0); }
    if (this.state === 'omen') this.omen(dt, left); else if (this.state === 'show') this.show(dt, left); else if (this.hunting()) this.hunt(dt, d); else if (this.state === 'stop') this.stop(dt, d);
  },
  // 姿は見えない。足音で地面がゆれ、鹿が前から逃げてくる
  omen(dt, left) {
    Storm.next = Math.max(Storm.next, 3); if (!this.paved) { this.paved = true; const J = 13, x0 = Speeder.trail(this.from); for (let i = Math.floor((x0 - 26) / J); i <= (x0 + 26) / J; i++) for (let k = Math.floor((-this.from - 14) / J); k <= (-this.from + 110) / J; k++) { const x = (i + Grove.rnd(i, k, 121)) * J, z = (k + Grove.rnd(i, k, 122)) * J; if (Math.abs(x - Speeder.trail(-z)) < 13) Grove.broken.add('s' + i + ',' + k); } Grove.last = null; }      // 通り道の若木は、もう踏み折られている
    const S = Speeder, k = clamp(1 - (left - TYRANT.see) / (TYRANT.omen - TYRANT.see), 0, 1); if ((this.stepT -= dt) < 0) { this.stepT = 1.25 - k * 0.2; this.steps++; this.stomp(0.40 + 0.60 * k); if (this.steps === 2) { Game.sfx('ズシン…', 1.2); this.say = { k: 'omen', t: 3 }; } else if (this.steps === 4) Game.sfx('ズシン!!', 1.5); }
    if (!this.fled && this.steps >= 2) { this.fled = true; const d0 = -Player.p[2] + 120; for (let i = 0; i < 6; i++) { const at = Wild.spot(d0 + (i % 3) * 6 + i), u = (i % 2 ? 1 : -1) * (3.2 + i * 1.25), x = at.p[0] + at.r[0] * u, z = at.p[1] + at.r[1] * u; if (!Wild.free(x, z, 0.8)) continue; Wild.herd.push({ kind: 'deer', p: [x, landAt(x, z), z], yaw: Math.atan2(-at.r[1], at.r[0]) + Math.PI + (Math.random() - 0.5) * 0.2, run: Math.random() * 6, v: 17, size: 1.4 + Math.random() * 0.2, stag: i === 0, t: 0, hop: 0, go: 0, rank: 0, flee: true }); } }
    if (left < TYRANT.see) { this.state = 'show'; this.t = 0; const at = Wild.spot(this.from), u = this.edge * 10.5; this.p = [at.p[0] + at.r[0] * u, 0, at.p[1] + at.r[1] * u]; this.p[1] = landAt(this.p[0], this.p[2]); this.yaw = Math.atan2(-(P0(0) - this.p[0]), -(P0(2) - this.p[2])); this.v = 0; this.q = null; }
  },
  // 稲光に、影が浮かぶ。次に光った時は、もう目の前にいる
  show(dt, left) {
    const S = Speeder, P = Player.p, w = minus(this.p, P), l = Math.hypot(w[0], w[2]);
    if (!this.flash1 && l < 74 && Storm.since > 1.5) { this.flash1 = true; const b = Wild.spot(this.from + 55); Storm.strike([b.p[0] + b.r[0] * this.edge * 16, landAt(...b.p) + 34, b.p[1] + b.r[1] * this.edge * 16], 1); Storm.thunder(0.35, 1); Game.sfx('何か、いる…!!', 1.4); this.t = 0; }
    if (this.flash1 && !this.flash2 && (l < 48 || this.t > 2.4) && Storm.since > 1.4) { this.flash2 = true; const b = Wild.spot(this.from + 40); Storm.strike([b.p[0] - b.r[0] * this.edge * 22, landAt(...b.p) + 30, b.p[1] - b.r[1] * this.edge * 22], 1); Storm.thunder(0.1, 1); this.roar(1.15); Game.sfx('ティラノサウルスだ!!', 1.7); Game.addShake(1); this.stomp(1); this.t2 = 0; this.say = { k: 'pass', t: 3.2 }; this.q = 0.02; this.v = 5; }
    const face = Math.atan2(w[0], w[2]); this.yaw += clamp(wrap(face - this.yaw), -1.4 * dt, 1.4 * dt);
    if (this.flash2) { this.t2 += dt; this.open = damp(this.open, 0.95, 7, dt); this.look = [clamp(wrap(face - this.yaw), -0.6, 0.6), damp(this.look[1], -0.30 + 0.05 * Math.sin(Game.time * 31), 6, dt)]; const f = [-Math.sin(this.yaw), -Math.cos(this.yaw)], go = this.v = this.t2 < 1.9 ? 7.5 : 0, was = this.q || 0; if (this.q !== null) { this.q = go ? was + go * dt / 13 : null; if (go && Math.floor(this.q * 2 + 0.92) !== Math.floor(was * 2 + 0.92)) { this.stomp(1.1); this.splat(w); } } this.p[0] += f[0] * go * dt; this.p[2] += f[1] * go * dt; this.p[1] = landAt(this.p[0], this.p[2]); } else { this.open = 0.08; this.look = [clamp(wrap(face - this.yaw), -0.6, 0.6), 0]; }
    if (l < 5.2) this.bump(w, 10); if (left < -5) { this.state = 'hunt'; this.t = 0; this.v = 12; this.q = 0; this.stepN = 0; this.glance = 1.9; if (!Rear.on) { Rear.toggle(true); if (Rear.on) Rear.uses--; } Game.sfx('逃げろ!!', 1.7); this.say = { k: 'run', t: 5.5 }; this.side = -this.edge; this.flare(-1, 0); }
  },
  // 稲光で、姿を照らす。way は前か後ろ、side は左右
  flare(way, side) { if (Storm.since < STORM.least) return; const S = Speeder, P = Player.p, f = S.dir(), r = [Math.cos(S.yaw), 0, -Math.sin(S.yaw)], x = P[0] + f[0] * 70 * way + r[0] * (side ? side * 40 : 18), z = P[2] + f[2] * 70 * way + r[2] * (side ? side * 40 : 18); Storm.strike([x, landAt(x, z) + 30, z], 0.8); Storm.boltD = V.norm([f[0] * way * 0.4 - r[0] * side * 0.8, 0.7, f[2] * way * 0.4 - r[2] * side * 0.8]); Storm.thunder(0.5, 0.8); },
  bump(w, hp) { const S = Speeder, r = [Math.cos(S.yaw), 0, -Math.sin(S.yaw)]; if (S.hurtT > 0) return; S.hurt(hp, Player.p); S.hurtT = 0.9; S.slide -= Math.sign(w[0] * r[0] + w[2] * r[2] || 1) * 11; Sound.thud(1); },
  // 追いかけっこ。後ろから追い、横へ並び、口を開けて身がまえ、かみつく。よけると、少し遅れる
  hunt(dt, d) {
    if (this.glance > 0 && (this.glance -= dt) <= 0 && Rear.on) Rear.toggle(false);      // はじめだけ、振り返って姿を見せる
    const S = Speeder, G = Game, P = Player.p, f = S.dir(), r = [Math.cos(S.yaw), 0, -Math.sin(S.yaw)], w = minus(this.p, P), ah = w[0] * f[0] + w[2] * f[2], sd = w[0] * r[0] + w[2] * r[2], st = this.state, s = TYRANT.size; this.stun -= dt; this.calm -= dt; let goal = [-24, clamp(sd, -2.5, 2.5)], open = 0.12, look = [0, -0.30];
    const set = (x) => { this.state = x; this.t = 0; }, wait = Math.max(1.5, 2.5 - this.bites * 0.25 - G.wave * 0.06);
    if (S.speed < 27 && ah < -4 && !G.dead) this.slow += dt; else this.slow = Math.max(0, this.slow - dt * 2);
    if (st === 'hunt') { if (ah < -40) goal[0] = -18; open = 0.12 + 0.25 * Math.max(0, Math.sin(this.t * 3)); if (this.slow > 0.5 && ah > -35) goal = [-10.5, 0]; if (this.slow > 0.9 && ah > -15 && this.calm < 0) { this.calm = 2.4; this.bite(true, w); this.slow = 0; } else if (this.t > wait && ah > -36 && this.stun < 0 && this.to - d > 95) { this.side = this.free(-this.side) >= this.free(this.side) ? -this.side : this.side; set('side'); } }
    else if (st === 'side') { goal = [-4, this.side * 11.5]; if (ah > -8 && Math.abs(sd) > 5 || this.t > 4.2) { if (ah > -12) { set('wind'); this.aim = null; this.flare(1, this.side); this.roar(0.75); this.say = { k: 'bite', t: 1.6 }; G.sfx(this.side > 0 ? '右から来る!!' : '左から来る!!', 1.6); } else set('hunt'); } }
    else if (st === 'wind') { goal = [-4, this.side * 10.8]; open = 0.95; look = [this.side * 0.45, -0.05]; if (!this.aim && this.t > 0.30) this.aim = [P[0], P[2], r[0], r[2]]; if (this.t > Math.max(0.62, 0.88 - G.wave * 0.02)) { set('bite'); this.snap = false; Sound.whoosh(1); } }
    else if (st === 'bite') {
      goal = [-4, this.side * 6.6]; open = this.t < 0.24 ? 1.0 : 0.03; look = [this.side * 0.72, -0.62]; if (!this.snap && this.t >= 0.24) { this.snap = true; this.calm = 1.2; const m = this.head(), a = (P[0] - this.aim[0]) * this.aim[2] + (P[2] - this.aim[1]) * this.aim[3], got = -a * this.side < TYRANT.reach && ah > -17 && ah < 3.5; this.bites++; Sound.burst(0.7, 2400, 500, 0.09); Sound.thud(0.9); G.addShake(0.5); if (got) this.bite(false, w); else { G.score += 200; G.sfx('かわした!!', 1.4); } } if (this.t > 0.55) set('back');
    } else if (st === 'back') { goal = [-24, this.side * 3]; if (this.t > 1.1) set('hunt'); }
    if (this.stun > 0) { goal = [-28, sd]; look = [0.25 * Math.sin(this.t * 14), -0.25]; open = 0.6; }
    // 速さと向き。太い木はよけ、細い木はへし折って進む
    this.v = damp(this.v, G.dead ? 8 : clamp(S.speed + clamp((goal[0] - ah) * 1.1, -20, st === 'side' || st === 'wind' ? 15 : 12), 6, 58), 2.8, dt); const F = [-Math.sin(this.yaw), -Math.cos(this.yaw)], Rr = [Math.cos(this.yaw), -Math.sin(this.yaw)]; let dodge = 0, k = st === 'bite' ? 7 : 3.4;
    Grove.around(this.p[0] + F[0] * 20, this.p[2] + F[1] * 20, 30, (t) => { const x = t.x - this.p[0], z = t.z - this.p[2], a = x * F[0] + z * F[1], q = x * Rr[0] + z * Rr[1], gap = t.r + 2.7 - Math.abs(q); if (a > -3 && a < 40 && gap > 0) dodge -= Math.sign(q || 1) * gap * 2.6 * (1.1 - a / 40); });
    const slide = clamp((goal[1] - sd) * k, -15, 15) + clamp(dodge, -12, 12); this.vs = damp(this.vs || 0, slide, 6, dt); this.yaw += wrap(S.yaw - clamp(this.vs * 0.018, -0.24, 0.24) - this.yaw) * (1 - Math.exp(-5 * dt)); const D = S.dir(); this.p[0] += (D[0] * this.v + r[0] * this.vs) * dt; this.p[2] += (D[2] * this.v + r[2] * this.vs) * dt;
    Grove.around(this.p[0], this.p[2], 8, (t) => { const x = this.p[0] - t.x, z = this.p[2] - t.z, l = Math.hypot(x, z) || 1, R = t.r + 1.9; if (l < R) { this.p[0] = t.x + x / l * R; this.p[2] = t.z + z / l * R; } }); const y = landAt(this.p[0], this.p[2]); this.p[1] = damp(this.p[1], y, 12, dt); if (Math.abs(this.p[1] - y) > 3) this.p[1] = y;
    this.saplings(); this.open = damp(this.open, open, st === 'bite' && this.t > 0.24 ? 40 : 9, dt); this.look = this.look.map((x, i) => damp(x, look[i], st === 'bite' ? 11 : 5, dt)); this.tip = damp(this.tip || 0, st === 'bite' ? -0.30 : st === 'wind' ? 0.10 : -0.08, st === 'bite' ? 12 : 4, dt);
    // 足が着くたびに、地面がゆれる
    const was = this.q || 0; this.q = was + this.v * dt / TYRANT.stride; if (Math.floor(this.q * 2) !== Math.floor(was * 2)) { const n = clamp(1.1 - Math.abs(ah) / 45, 0.2, 1); this.stomp(0.95 * n); this.splat(w, clamp(1.2 - Math.abs(ah) / 60, 0.3, 1)); }
    if (Math.abs(ah - 1) < 5.5 && Math.abs(sd) < 2.6 && !G.dead && st !== 'bite') this.bump(w, 12);
    this.shot(dt); if (G.dead) return;
    // 逃げ切り
    if (this.leap) { if (d > this.to - 3 || Cliff.fall) this.away('がけを飛んで、逃げ切った!!'); }
    else { if (!this.wall && d > this.to - 36) { this.wall = true; const k = (this.to - d) / Math.max(0.5, -f[2]), x = P[0] + f[0] * k; Storm.tree = Storm.tower(this.to, Math.random, { at: { p: [x, -this.to], r: [r[0], r[2]] }, high: false, call: 48, say: '落雷だ!!', wall: true }); Grove.trees.clear(); Grove.last = null; } if (d > this.to + 10) this.away('倒れた巨木が、道をふさいだ!!'); }
  },
  head() { const s = TYRANT.size, h = this.yaw + this.look[0]; return [this.p[0] - Math.sin(this.yaw) * 4.04 * s - Math.sin(h) * 1.7 * s, this.p[1] + 3.9 * s, this.p[2] - Math.cos(this.yaw) * 4.04 * s - Math.cos(h) * 1.7 * s]; },
  free(side) { const S = Speeder, P = Player.p, f = S.dir(), r = [Math.cos(S.yaw), 0, -Math.sin(S.yaw)]; let n = 0; Grove.around(P[0] + f[0] * 40, P[2] + f[2] * 40, 46, (t) => { const x = t.x - P[0], z = t.z - P[2], a = x * f[0] + z * f[2], q = (x * r[0] + z * r[2]) * side; if (a > 0 && a < 80 && Math.abs(q - 10.5) < t.r + 3.4) n--; }); return n; },
  bite(back, w) { const S = Speeder; this.hits++; Speeder.hurtT = 0; Game.inv = 0; S.hurt(TYRANT.hurt - (back ? 4 : 0), Player.p); S.hurtT = 1; S.slide = -(back ? (Math.random() < 0.5 ? 1 : -1) : this.side) * 13; S.speed *= 0.8; Game.addShake(1); Sound.snap(1); Sound.clank(); Game.sfx('かみつかれた!!', 1.6); if (!back) this.state = 'back', this.t = 0; },
  // 撃つと、少しひるむ。倒すことはできない
  shot() { const S = Speeder, h = this.head(), c = plus(this.p, [0, 3.2 * TYRANT.size, 0]); for (const b of S.bolts) if (b.mine && b.t < 90) { const near = (m, r) => { const w = minus(m, b.p), t = clamp(V.dot(w, b.v) / V.dot(b.v, b.v), 0, 1 / 60); return V.len(minus(w, b.v.map((x) => x * t))) < r; }; if (!near(h, 1.9) && !near(c, 2.6)) continue; b.t = 99; S.spark(b.p, 6, 9); Sound.thud(0.3); if (++this.shots >= 5 && this.stun < -3 && this.state !== 'bite') { this.shots = 0; this.stun = 1.3; this.state = 'back'; this.t = 0; this.roar(0.6); Game.score += 150; Game.sfx('ひるんだ!', 1.3); } } },
  saplings() { const J = 13, X = this.p[0], Z = this.p[2]; for (let i = Math.floor((X - 4) / J); i <= (X + 4) / J; i++) for (let k = Math.floor((Z - 4) / J); k <= (Z + 4) / J; k++) { const id = 's' + i + ',' + k; if (Grove.broken.has(id) || Grove.rnd(i, k, 123) > 0.42) continue; const x = (i + Grove.rnd(i, k, 121)) * J, z = (k + Grove.rnd(i, k, 122)) * J; if (Math.hypot(x - X, z - Z) > 3.8) continue; Grove.broken.add(id); Grove.last = null; Sound.snap(1, 0.8); Speeder.chips([x, landAt(x, z) + 2, z], 14); } },
  away(text) { const S = Speeder, P = Player.p; this.state = 'stop'; this.t = 0; this.say = null; Game.score += 1500; Game.heal(15); this.v = 0; this.told = false; this.end = text; const T = this.leap ? null : Storm.tree; this.p[2] = Math.max(this.p[2], -(this.to - (T ? 20 : 13))); if (T) this.p[0] = lerp(this.p[0], T.x, 0.75); this.p[1] = landAt(this.p[0], this.p[2]); this.q = null; if (!this.leap) { this.glance = 2.2; if (!Rear.on) { Rear.toggle(true); if (Rear.on) { Rear.uses--; Rear.yaw = Math.atan2(-(T.x - P[0]), -(T.z - P[2])); } } } Storm.ease = Math.max(Storm.ease, 0.01); S.wait = 4; Wild.wait = 6; },
  // がけの上や、燃える木の向こうで、ほえて見送る
  stop(dt, d) { if (this.glance > 0 && (this.glance -= dt) <= 0 && Rear.on) Rear.toggle(false); if (!this.told && this.t > (this.leap ? 1.4 : 0.6)) { this.told = true; this.roar(0.8); Game.sfx('逃げ切った!!', 1.7); setTimeout(() => { if (Game.scene === Speeder && !Game.dead) Game.sfx(this.end, 1.1); }, 1100); } const P = Player.p, w = minus(this.p, P); this.yaw += clamp(wrap(Math.atan2(w[0], w[2]) - this.yaw), -2 * dt, 2 * dt); this.open = damp(this.open, this.t > 0.6 && this.t < 3.4 ? 1 : 0.1, 6, dt); this.look = [0, damp(this.look[1], this.t < 3.4 ? 0.25 : 0, 4, dt)]; if (Math.hypot(w[0], w[2]) > 150) this.state = 'gone'; },
  draw() {
    if (!this.on() || ['none', 'omen', 'gone'].includes(this.state)) return; const P = Player.p, X = Cosmos, l = Math.hypot(this.p[0] - P[0], this.p[2] - P[2]); if (l > 230) return; const o = Tyran.put(this.p, this.yaw, { q: this.q, open: this.open, look: this.look, tip: this.tip || 0, roll: this.q === null ? 0 : 0.045 * Math.sin((this.q - 0.05) * 6.2832) });
    for (const e of [-1, 1]) X.light(o.eye(e), 0.02 + l * 0.0026, [1.5, 1.05, 0.12].map((x) => x * (0.35 + 0.65 * Storm.dark) * soft(9, 22, l)));
    if (this.open > 0.4) for (let i = 0; i < 5; i++) { const k = (Game.time * 1.3 + i / 5) % 1, f = Q.rot(o.h, [0, -0.15, -1]); X.light(plus(o.mouth, f, k * 4.5), 0.8 + k * 1.8, [0.16, 0.18, 0.21].map((x) => x * this.open * (0.35 + Storm.flash)), 4, null, 0.25 + k * 0.7, i * 0.23); }
  },
  tips() {
    if (!this.say) return ''; const T = Touch.on; return { omen: '<b>地面がゆれている…</b>鹿が、何かから逃げてきた', pass: '<b>止まるな！</b>わきを走り抜けろ', run: T ? '<b>追ってくる！</b>「ダッシュ」で引き離せ。「振り向く」で後ろを撃つと、少しひるむ' : '<b>追ってくる！</b>Shift で引き離せ。Q で振り向いて撃つと、少しひるむ', bite: this.side > 0 ? '<b>右からかみつく！</b>左へよけろ' : '<b>左からかみつく！</b>右へよけろ' }[this.say.k];
  },
  // 自動で走る時の、よけ方
  pilot(keys) { if (this.state === 'wind' || this.state === 'bite') { keys.delete('KeyA'); keys.delete('KeyD'); keys.add(this.side > 0 ? 'KeyA' : 'KeyD'); } },
};
const P0 = (i) => Player.p[i];
{
  const old = { reset: Storm.reset, step: Speeder.step, blasts: Speeder.blasts, tips: Speeder.tips, draw: Speeder.draw }, mine = (S) => S === Speeder, B = Storm.bare, W = { step: Wild.step, tips: Wild.tips };
  Storm.reset = function () { old.reset.call(this); Tyrant.wall = false; Tyrant.plot(); };
  Storm.bare = function (x, z, r) { return B.call(this, x, z, r) || Tyrant.bare(x, z, r); };
  // ぬかるみと向かい風で、嵐の追いかけっこの間は、いつもの速さが出ない
  Speeder.step = function (dt, c) {
    const on = mine(this) && Tyrant.on() && (Tyrant.state === 'show' || Tyrant.hunting()) && !Game.dead, C = RIDER.cruise, H = RIDER.boost; if (on) { RIDER.cruise = Tyrant.state === 'show' ? 27 : TYRANT.cruise; RIDER.boost = Tyrant.state === 'show' ? 38 : TYRANT.boost; }
    const slow = on && Tyrant.state === 'show' && Tyrant.flash2 && Tyrant.t2 < 1.5; if (slow) dt *= 0.55; try { old.step.call(this, dt, c); } finally { RIDER.cruise = C; RIDER.boost = H; } if (mine(this)) Tyrant.step(dt);
  };
  Speeder.blasts = function () { if (mine(this)) Tyrant.draw(); old.blasts.call(this); };
  // 追われている間は、巨獣も画面に入るように、カメラを少し引く
  Speeder.draw = function () { this.rearUp = mine(this) && Tyrant.hunting() ? 0.13 : -0.10; if (mine(this) && this.cam && Tyrant.on() && !this.cockpit && !Rear.back(this)) { const want = Tyrant.hunting() ? ['side', 'wind', 'bite'].includes(Tyrant.state) ? 2.5 : 1.25 : Tyrant.state === 'show' ? 1.35 : 1; this.pull = damp(this.pull || 1, want, 3.2, clamp(Game.time - (this.drawn ?? Game.time), 0, 0.1)); if (this.pull > 1.01) this.cam.back = this.pull; } else this.pull = 1; old.draw.call(this); };
  Speeder.tips = function () { const t = mine(this) && !Game.dead && Tyrant.on() && !Rear.back(this) && Tyrant.tips(); return t || old.tips.call(this); };
}
