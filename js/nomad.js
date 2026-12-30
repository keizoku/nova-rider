'use strict';
// スナワタリの体と走り方（js/critter.js から使う）。砂の星にすむ、四本足の大きな生き物
//   部品をつながず、鼻先から尾まで、ひと続きの皮で作る。馬の全力の走りを1歩ぶん、こま送りの形にして順に見せる
//   足の順は、後ろ、後ろ、前、前。そのあと四本とも宙に浮き、体を丸めて足を集める
//   座標は [前, 上]。ひづめの底が 0、肩の高さがおよそ 1.4
const Nomad = {
  N: 24, stride: 4.1, made: 0, name: (k) => 'nomadF' + k,
  // 着く時（1歩を 0〜1 とする）と、左右
  hind: [[0.00, -1], [0.12, 1]], fore: [[0.32, -1], [0.46, 1]], duty: 0.23,
  curve(L, n) { return Array.from({ length: n + 1 }, (_, i) => { const x = i / n * (L.length - 1), j = Math.min(L.length - 2, Math.floor(x)), f = x - j, g = (k) => L[clamp(k, 0, L.length - 1)]; return L[0].map((_, c) => { const [a, b, d, e] = [-1, 0, 1, 2].map((k) => g(j + k)[c]); return b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))); }); }); },
  // その時の、胴と首と足の骨
  pose(q) {
    const c = (at) => Math.cos((q - at) * 6.2832), front = 0.092 * c(0.02), rear = 0.088 * c(0.66), tuck = c(0.88), arch = 0.062 * tuck, reach = 0.080 * tuck;
    const yF = 1.13 + front, yR = 1.13 + rear, fF = 0.46 - reach * 0.5, fR = -0.44 + reach, tilt = Math.atan2(yF - yR, fF - fR) * 0.8, hip = -0.17 * tuck + tilt;      // 胴の前後の高さと、腰の丸まり
    const mid = (f, y, w, h) => { const k = clamp((f + 0.44) / 0.90, 0, 1); return [lerp(fR, fF, k), lerp(yR, yF, k) + y + arch * Math.sin(k * Math.PI), w, h]; }, rump = (f, y, w, h) => [fR + f * Math.cos(hip) - y * Math.sin(hip), yR + f * Math.sin(hip) + y * Math.cos(hip), w, h];
    const nod = 0.17 * c(0.96), base = [fF + 0.10, yF + 0.06], neck = (l, a, w, h) => [l, a, w, h], N = [neck(0.165, 0.46, 0.130, 0.205), neck(0.155, 0.70, 0.110, 0.172), neck(0.145, 0.80, 0.094, 0.146), neck(0.125, 0.64, 0.083, 0.122), neck(0.090, 0.42, 0.072, 0.102)]; let p = base.slice(); const NP = N.map(([l, a, w, h], i) => { const t = a + nod * (0.5 + i * 0.16); p = [p[0] + Math.cos(t) * l, p[1] + Math.sin(t) * l]; return [p[0], p[1], w, h]; });
    const spine = [rump(-0.290, -0.030, 0.02, 0.03), rump(-0.245, -0.022, 0.095, 0.108), rump(-0.15, -0.012, 0.158, 0.172), rump(0.02, -0.010, 0.190, 0.206), mid(-0.20, -0.012, 0.180, 0.204), mid(0.02, -0.035, 0.188, 0.238), mid(0.24, -0.055, 0.190, 0.272), [fF - 0.03, yF - 0.045, 0.172, 0.268], [base[0] + 0.03, base[1] - 0.045, 0.146, 0.226], ...NP], poll = NP[4], look = -0.50 + nod * 0.55 + 0.05 * c(0.2);
    const dir = (a) => [Math.sin(a), -Math.cos(a)], add = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l], joint = (a, b, l1, l2, s) => { const d = [b[0] - a[0], b[1] - a[1]], L = clamp(Math.hypot(...d), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.004), A = Math.atan2(d[0], -d[1]) + s * Math.acos(clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1)); return add(a, dir(A), l1); }, legs = [];
    // けり終わりから次に着くまで。後ろへ流れ、たたんで前へ送り、のばして着く
    const swing = (w, len, high) => { const k = w * w * (3 - 2 * w), s = Math.sin(w * Math.PI); return [len * (k - 0.5) - 0.20 * s * (1 - w) + 0.20 * s * w, high * Math.pow(Math.sin(Math.pow(w, 0.82) * Math.PI), 1.15)]; }, D = this.duty;
    for (const [on, side] of this.hind) {
      const t = (((q - on) % 1) + 1) % 1, down = t < D, w = down ? t / D : (t - D) / (1 - D), H = rump(0.03, 0.02, 0, 0), len = 0.98, m = -0.36, [x, y] = down ? [len * (0.5 - w), 0] : swing(w, len, 0.40), foot = [m + x, y];
      const past = down ? lerp(0.95, 0.10, w * w) : lerp(0.10, 0.95, soft(0.35, 1, w)) - 1.35 * Math.sin(Math.min(1, w * 1.25) * Math.PI), can = down ? lerp(0.02, -0.72, w * w) : lerp(-0.72, 0.02, soft(0.30, 0.96, w)) - 0.72 * Math.sin(Math.min(1, w * 1.15) * Math.PI);      // つなぎと、すねの向き
      const fet = add(foot, dir(past), -0.155), hock0 = add(fet, dir(can), -0.345), st = joint(H, hock0, 0.375, 0.425, 1), v = [hock0[0] - st[0], hock0[1] - st[1]], l = Math.hypot(...v), hock = add(st, [v[0] / l, v[1] / l], 0.425); legs.push({ side, kind: 1, past, J: [H, st, hock, add(hock, dir(can), 0.345)] });
    }
    for (const [on, side] of this.fore) {
      const t = (((q - on) % 1) + 1) % 1, down = t < D, w = down ? t / D : (t - D) / (1 - D), P = [fF - 0.01, yF - 0.02], len = 1.00, m = 0.52, [x, y] = down ? [len * (0.5 - w), 0] : swing(w, len, 0.40), foot = [m + x, y], past = down ? lerp(0.85, 0.05, w * w) : lerp(0.05, 0.85, soft(0.5, 1, w)) - 2.0 * Math.sin(Math.min(1, w * 1.2) * Math.PI);
      const fet = add(foot, dir(past), -0.150), A = Math.atan2(fet[0] - P[0], P[1] - fet[1]), el = add(P, dir(A * 0.75 - 0.24), 0.34), knee = joint(el, fet, 0.415, 0.315, 1), v = [fet[0] - knee[0], fet[1] - knee[1]], l = Math.hypot(...v); legs.push({ side, kind: 0, past, J: [P, el, knee, add(knee, [v[0] / l, v[1] / l], 0.315)] });
    }
    return { spine, poll, look, legs, tail: rump(-0.250, 0.052, 0, 0), hip, dir, add };
  },
  // 筋肉のつき方。[関節の間の位置, よこの厚み, 前後の厚み, 前後のずれ]
  flesh: [[[0, -0.42, 0.004, 0.006, 0.02], [0, -0.22, 0.045, 0.085, 0.01], [0, 0.05, 0.078, 0.145, 0], [0, 0.45, 0.086, 0.142, -0.005], [0, 0.95, 0.070, 0.098, -0.010], [1, 0.22, 0.058, 0.082, 0.006], [1, 0.50, 0.043, 0.058, 0.004], [1, 0.82, 0.032, 0.039, 0], [1, 1.0, 0.037, 0.043, 0.004], [2, 0.14, 0.031, 0.034, 0], [2, 0.45, 0.022, 0.029, -0.002], [2, 0.80, 0.023, 0.031, -0.004], [2, 1.0, 0.030, 0.037, -0.005]],
    [[0, -0.38, 0.004, 0.006, -0.02], [0, -0.20, 0.055, 0.090, -0.035], [0, 0.02, 0.092, 0.156, -0.030], [0, 0.35, 0.105, 0.184, -0.040], [0, 0.85, 0.084, 0.138, -0.020], [1, 0.18, 0.068, 0.108, -0.014], [1, 0.42, 0.052, 0.076, -0.010], [1, 0.72, 0.034, 0.048, -0.006], [1, 0.98, 0.036, 0.050, -0.012], [2, 0.14, 0.032, 0.041, -0.004], [2, 0.45, 0.023, 0.030, 0], [2, 0.80, 0.024, 0.032, -0.004], [2, 1.0, 0.031, 0.038, -0.005]]],
  mesh(q) {
    const S = new Shape(), d = S.d, P = this.pose(q), M = [0.72, 0.03, 0], SAND = [0.240, 0.128, 0.062], DARK = [0.040, 0.022, 0.020], PALE = [0.400, 0.275, 0.165], RUST = [0.330, 0.085, 0.022], mix = (a, b, t) => a.map((x, i) => lerp(x, b[i], clamp(t, 0, 1))), put = (p, n, c, m = M) => d.push(...p, ...n, ...c, ...m), T = 6.2832;
    // 骨にそった皮。rows は [前, 上, よこ, 前後] で、x は左右の位置。色は、のびちぢみしない目もりで決める
    const skin = (rows, seg, X, tone, mat = M) => {
      const n = rows.length, at = (i) => rows[clamp(i, 0, n - 1)], G = rows.map((r, i) => { const a = at(i - 1), b = at(i + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], x0 = X(i / (n - 1)); return Array.from({ length: seg }, (_, j) => { const u = j / seg * T, w = Math.cos(u) * Math.max(0.002, r[2]), h = Math.sin(u) * Math.max(0.002, r[3]); return [x0 + w, r[1] + t[0] * h, -(r[0] - t[1] * h)]; }); });
      const nor = G.map((L, i) => L.map((_, j) => { const a = minus(G[Math.min(n - 1, i + 1)][j], G[Math.max(0, i - 1)][j]), b = minus(L[(j + 1) % seg], L[(j + seg - 1) % seg]), v = V.norm(V.cross(b, a)), o = minus(L[j], L[(j + (seg >> 1)) % seg]); return V.dot(v, o) < 0 ? v.map((x) => -x) : v; })), col = G.map((L, i) => L.map((_, j) => tone(i / (n - 1), j / seg * T)));
      for (let i = 0; i + 1 < n; i++) for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; for (const [a, b] of [[i, j], [i + 1, j], [i + 1, k], [i, j], [i + 1, k], [i, k]]) put(G[a][b], nor[a][b], col[a][b], mat); } return { G, nor, col };
    };
    // 体と首。背は砂色に、足と首へ向かって細くなるしま。腹は白っぽい
    const coat = (t, u) => { const up = Math.sin(u), w = Math.sin(t * 74 + Math.sin(u * 2) * 0.8 + N3(t * 16, Math.cos(u) * 2 + 4, up * 2) * 3.2), s = soft(0.15, 0.75, w) * soft(-0.35, 0.25, up) * (0.45 + 0.55 * soft(0.55, 0.95, t) + 0.35 * soft(0.30, 0.0, t)), m = 0.86 + 0.28 * N3(t * 60, Math.cos(u) * 7 + 9, up * 7); return mix(mix(SAND, DARK, s * 0.92 + soft(0.80, 1, up) * 0.35), PALE, soft(-0.25, -0.85, up)).map((x) => x * m); }, body = this.curve(P.spine, 52), hide = skin(body, 24, () => 0, coat);
    // 短い毛。皮の同じ場所に生やし、光のむらを作る
    { const R = makeRng(77), n = body.length, W = [0.80, 0, 0]; for (let e = 0; e < 520; e++) { const i = 2 + R() * (n - 5) | 0, j = R() * 24 | 0, f = R(), g = R(), k = (j + 1) % 24, L = (A) => [0, 1, 2].map((c) => lerp(lerp(A[i][j][c], A[i + 1][j][c], f), lerp(A[i][k][c], A[i + 1][k][c], f), g)), p = L(hide.G), N = V.norm(L(hide.nor)), back = V.norm(minus(hide.G[i][j], hide.G[i + 1][j])), s = V.norm(V.cross(back, N)), l = 0.030 + R() * 0.035, c = L(hide.col).map((x) => x * (0.80 + R() * 0.45)); put(plus(plus(p, N, -0.002), s, l * 0.13), N, c, W); put(plus(plus(p, N, -0.002), s, -l * 0.13), N, c, W); put(plus(plus(p, back, l), N, l * 0.16), N, c, W); } }
    // 足。もも、すね、つなぎまで、ひと続き
    for (const g of P.legs) {
      const { J, side, kind, past } = g, rows = this.flesh[kind].map(([b, t, w, h, o]) => { const a = J[b], c = J[b + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, u = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; return [lerp(a[0], c[0], t) - u[1] * o, lerp(a[1], c[1], t) + u[0] * o, w, h]; }), F = J[3], D = P.dir(past), low = P.add(F, D, 0.075); rows.push([...P.add(F, D, 0.030), 0.026, 0.031], [...low, 0.025, 0.028]);
      const X = (t) => side * lerp(kind ? 0.098 : 0.094, 0.088, soft(0, 0.5, t)) + 0.020 * soft(0.05, 0.22, t) * soft(0.5, 0.28, t), tone = (t, u) => { const w = Math.sin(t * 46 + Math.cos(u) * 0.7 + side), m = 0.88 + 0.24 * N3(t * 30 + side * 5, Math.cos(u) * 3 + 5, Math.sin(u) * 3); return mix(mix(SAND, DARK, soft(0.35, 0.8, w) * 0.75 * soft(0.12, 0.35, t)), DARK, soft(0.60, 0.80, t) * 0.92).map((x) => x * m); };
      skin(this.curve(rows, 40), 12, X, tone);
      // ひづめ。前が長く、底が平らで、まん中で2つに割れる
      const x0 = side * 0.088, toe = [D[0] * 0.25 + 0.0, D[1]], A = Math.atan2(D[0], -D[1]) - 0.55, a = P.add(low, D, -0.010), f = [Math.cos(A), Math.sin(A)], n = [Math.sin(A), -Math.cos(A)], K = [0.030, 0.021, 0.018], HM = [0.42, 0.10, 0], lay = [[-0.012, 0.027, 0.030, 0.000], [0.012, 0.034, 0.040, 0.004], [0.045, 0.038, 0.047, 0.012], [0.066, 0.040, 0.050, 0.017]], ring = ([l, w, h, o]) => Array.from({ length: 14 }, (_, j) => { const u = j / 14 * T, s = Math.sin(u), fw = o + s * h * (s > 0 ? 1.15 : 0.85), cut = Math.abs(Math.cos(u)) < 0.12 && s > 0 ? 0.70 : 1, q = [a[0] + n[0] * l + f[0] * fw * cut, a[1] + n[1] * l + f[1] * fw * cut]; return [x0 + Math.cos(u) * w, q[1], -q[0]]; }); S.hull(lay.map(ring), K, HM, false);
      // つなぎの後ろの、長い毛
      const lag = g.past < 0 ? 0.6 : 0; for (let i = 0; i < 13; i++) { const u = (i / 12 - 0.5) * 3.0, b = [x0 + Math.sin(u) * 0.028, F[1] - 0.004, -(F[0] - Math.cos(u) * 0.030)], l = 0.060 + (i * 37 % 5) * 0.008; S.path([b, plus(b, [Math.sin(u) * 0.014, -l * 0.45 * (1 - lag), 0.020 + l * lag * 0.5]), plus(b, [Math.sin(u) * 0.012, -l * (1 - lag * 0.7), 0.026 + l * lag])], [0.011, 0.012, 0.001], DARK.map((x) => x * 1.1), [0.85, 0, 0], 4); }
    }
    this.head(S, P); this.hair(S, P, body, q); return S;
  },
  // 頭。長い鼻すじ、張ったほお、後ろへ流れる角。目は左右に2つずつ
  head(S, P) {
    const H = new Shape(), SAND = [0.225, 0.118, 0.058], DARK = [0.036, 0.021, 0.020], PALE = [0.40, 0.275, 0.165], M = [0.70, 0.03, 0], mix = (a, b, t) => a.map((x, i) => lerp(x, b[i], clamp(t, 0, 1)));
    H.loft(this.curve([[-0.485, 0.012, 0.014, -0.060], [-0.470, 0.034, 0.036, -0.056], [-0.430, 0.044, 0.049, -0.047], [-0.350, 0.042, 0.050, -0.030], [-0.260, 0.050, 0.064, -0.014], [-0.170, 0.066, 0.088, -0.006], [-0.080, 0.075, 0.108, -0.006], [0.010, 0.072, 0.102, 0.004], [0.080, 0.062, 0.082, 0.004], [0.130, 0.040, 0.052, 0.0]], 30), SAND, M, 22);
    for (let i = 0, d = H.d; i < d.length; i += 12) { const [x, y, z] = [d[i], d[i + 1], d[i + 2]], m = 0.88 + 0.26 * N3(x * 30 + 5, y * 30, z * 30), c = mix(mix(mix(SAND, DARK, soft(0.45, 0.95, d[i + 4]) * soft(-0.42, -0.10, z) * 0.75), PALE, soft(-0.030, -0.075, y - z * 0.10) * 0.8), DARK, soft(-0.36, -0.44, z) * 0.9); for (let j = 0; j < 3; j++) d[i + 6 + j] = c[j] * m; }
    H.both((s) => {
      const h = this.curve([[s * 0.040, 0.075, 0.020], [s * 0.072, 0.155, 0.085], [s * 0.098, 0.205, 0.205], [s * 0.106, 0.215, 0.345], [s * 0.096, 0.190, 0.480], [s * 0.080, 0.150, 0.590]], 20); H.path(h, h.map((_, i) => 0.002 + 0.025 * Math.pow(1 - i / 20, 0.75) * (1 + 0.09 * (i % 2))), [0.060, 0.046, 0.042], [0.42, 0.06, 0], 10);
      // 黒くぬれた丸い目と、うすいまぶた
      for (const [x, y, z, k] of [[0.063, 0.034, -0.120, 1], [0.049, 0.024, -0.212, 0.62]]) { H.path([[s * (x - 0.012), y - 0.004, z - 0.030 * k], [s * (x - 0.004), y, z - 0.016 * k], [s * (x - 0.002), y + 0.002, z], [s * (x - 0.002), y + 0.003, z + 0.016 * k], [s * (x - 0.008), y + 0.002, z + 0.030 * k]], [0.002, 0.017 * k, 0.022 * k, 0.017 * k, 0.002], [0.010, 0.007, 0.006], [0.12, 0.10, 0], 12); H.path([[s * (x - 0.012), y + 0.008 * k, z - 0.036 * k], [s * (x - 0.001), y + 0.023 * k, z - 0.004], [s * (x - 0.008), y + 0.012 * k, z + 0.036 * k]], [0.002, 0.006 * k, 0.002], SAND.map((c) => c * 0.55), M, 7); }
      H.path([[s * 0.026, -0.045, -0.468], [s * 0.037, -0.036, -0.448], [s * 0.040, -0.040, -0.428]], [0.004, 0.010, 0.004], [0.008, 0.006, 0.006], M, 7); H.path([[s * 0.022, -0.084, -0.470], [s * 0.042, -0.076, -0.420], [s * 0.046, -0.068, -0.350]], [0.002, 0.004, 0.001], [0.012, 0.008, 0.008], M, 5);
      H.path(this.curve([[s * 0.048, 0.070, 0.045], [s * 0.082, 0.100, 0.085], [s * 0.112, 0.112, 0.145], [s * 0.124, 0.104, 0.195]], 8), [0.014, 0.020, 0.023, 0.024, 0.022, 0.018, 0.013, 0.008, 0.002], SAND, M, 8);      // 後ろへふせた耳
    });
    const a = P.look, c = Math.cos(a), s = Math.sin(a), o = P.poll, d = H.d; for (let i = 0; i < d.length; i += 12) for (const [j, t] of [[0, 1], [3, 0]]) { const k = t ? 1.14 : 1, y = d[i + j + 1] * k, f = -d[i + j + 2] * k + (t ? 0.035 : 0); d[i + j + 1] = y * c + f * s + (t ? o[1] : 0); d[i + j + 2] = -(f * c - y * s + (t ? o[0] : 0)); } for (let i = 0; i < d.length; i++) S.d.push(d[i]);
  },
  // 風になびく、たてがみと尾。1歩で1回、うねる
  hair(S, P, body, q) {
    const R = makeRng(19), T = 6.2832, M = [0.80, 0.02, 0], lock = (o, way, len, wide, wave, c) => {
      let p = o, prev = null; const n = 5; for (let i = 0; i <= n; i++) { const t = i / n, w = wide * Math.pow(Math.sin(Math.min(1, 0.22 + t * 0.80) * Math.PI), 0.8), y = Math.sin((q - t * 0.75) * T + wave) * 0.42 * t, u = V.norm([way[0] + Math.sin(wave * 3 + t * 2) * 0.10 * t, way[1] + y - t * 0.10, way[2]]); if (i) p = plus(p, u, len / n); const s = V.norm(V.cross(u, [1, 0.25, 0])), A = [plus(p, s, w), plus(p, s, -w)], N = V.norm(V.cross(u, s)), k = c(t); if (prev) for (const e of [1, -1]) for (const v of [prev.A[0], prev.A[1], A[1], prev.A[0], A[1], A[0]]) { const m = A.includes(v) ? k : prev.k; S.d.push(...plus(v, N, e * 0.001), ...V.norm(plus(N.map((x) => x * e), [0, 1, 0], 0.55)), ...m, ...M); } prev = { A, k }; }
    }, DK = [0.034, 0.018, 0.018], RU = [0.36, 0.085, 0.020], tone = (b) => (t) => DK.map((x, i) => lerp(x, RU[i], soft(0.30, 1, t) * b));
    // たてがみ。首にそって寝かせ、後ろへ流す
    for (let i = 0; i < 150; i++) { const t = R(), a = lerp(36, 51.2, t), r = body[Math.round(a)], b = body[Math.round(a) - 1], l = Math.hypot(r[0] - b[0], r[1] - b[1]) || 1, u = [(r[0] - b[0]) / l, (r[1] - b[1]) / l], x = (R() - 0.5) * 0.050, f = r[0] - u[1] * r[3] * 0.95 + (R() - 0.5) * 0.05, y = r[1] + u[0] * r[3] * 0.95, up = 0.22 + R() * 0.30; lock([x, y, -f], [(R() - 0.5) * 0.75 + x * 4, -u[1] * 0.75 + u[0] * up + 0.12, u[0] * 0.75 + u[1] * up], (0.20 + R() * 0.24) * (0.6 + 0.55 * Math.sin(t * 2.7)), 0.0075, t * 2.2 + R() * 0.6, tone(0.35 + R() * 0.65)); }
    const o = P.tail, rise = 0.50 + 0.22 * Math.cos((q - 0.75) * T); for (let i = 0; i < 70; i++) { const a = R() * T, r = Math.sqrt(R()) * 0.040; lock([Math.cos(a) * r, o[1] + Math.sin(a) * r, -o[0] - 0.03], [(R() - 0.5) * 0.34, rise * 0.55 + (R() - 0.5) * 0.30, 1], 0.60 + R() * 0.46, 0.012, R() * 0.7, tone(0.45 + R() * 0.55)); }
  },
  // 1こまずつ作っておく。出てくる前に、少しずつ済ませる
  make() { if (this.made < this.N) { Cosmos.add(this.name(this.made), this.mesh(this.made / this.N)); this.made++; } },
  frame(q) { while (this.made < this.N) this.make(); return this.name(Math.floor(((q % 1) + 1) % 1 * this.N)); },
};
