'use strict';
// 夜の町の後半、眠らない市場。看板と提灯が光り、大勢の人が行きかう。そこで敵に気づかれ、人ごみの中の逃走劇になる（js/town.js への追加）
//   前半の静かな町から、門をくぐって入る。曲がりくねった大通りに、裏の細い路地と、横の広場がつながる
//   追われていない間は、人のそばを歩けば、人ごみにまぎれて見つかりにくい
//   市場の中ほどで人質を助け出すと（js/rescue.js）見つかり、後ろから追っ手が走ってくる。人は叫んで道をあける。出口の門まで走りぬける
const MARKET = { n: 5, folk: 56, near: 2.3, see: 0.36, run: 2.35, call: 1.6 };
const NEON = [[1.0, 0.10, 0.42], [0.08, 0.72, 1.0], [1.0, 0.50, 0.08], [0.12, 1.0, 0.38], [1.0, 0.12, 0.06], [0.62, 0.25, 1.0]];
const FOLK = 6;
Object.assign(SHAPES, (() => {
  const SKIN = [[0.46, 0.29, 0.20], [0.30, 0.17, 0.10], [0.52, 0.36, 0.27], [0.13, 0.27, 0.25], [0.40, 0.24, 0.16], [0.26, 0.17, 0.31]], COAT = [[0.20, 0.05, 0.045], [0.05, 0.11, 0.16], [0.22, 0.16, 0.08], [0.07, 0.13, 0.08], [0.16, 0.15, 0.15], [0.17, 0.07, 0.15]], C = [0.85, 0, 0], K = [0.6, 0, 0], R = {};
  for (let i = 0; i < FOLK; i++) R['folk' + i] = () => {
    const S = new Shape(), c = COAT[i], s = SKIN[i], d = c.map((x) => x * 0.55), up = c.map((x) => x * 1.35 + 0.02), T = (rows, col, mat, n = 14, x = 0, z = 0) => S.tower(x, z, rows, col, mat, n);
    T([[0.30, 0.235], [0.55, 0.225], [0.90, 0.175], [1.02, 0.17], [1.25, 0.205], [1.36, 0.19], [1.43, 0.09]], c, C, 16); T([[0.94, 0.182], [1.01, 0.180]], d, K, 16); T([[0.30, 0.240], [0.36, 0.238]], up, C, 16); S.slab(0.03, 0.85, -0.19, 0.012, 0.48, 0.02, up, C);
    T([[1.40, 0.055], [1.48, 0.055]], s, K, 10); T([[1.46, 0.045], [1.50, 0.078], [1.58, 0.098], [1.66, 0.100], [1.73, 0.075], [1.77, 0.02]], s, K, 14); for (const e of [-1, 1]) { S.slab(e * 0.036, 1.625, -0.094, 0.012, 0.009, 0.006, [0.02, 0.02, 0.025], [0.2, 0, 0]); S.slab(e * 0.036, 1.647, -0.095, 0.017, 0.004, 0.006, [0.06, 0.04, 0.03], C); } S.slab(0, 1.595, -0.104, 0.012, 0.020, 0.012, s, K);
    const arm = (e, h, f = [0, 0, 0]) => { const a = [e * 0.20, 1.33, 0], b = [e * 0.265 + f[0], 1.07 + f[1], 0.02 + f[2] * 0.4]; S.tube(a, b, 0.062, 0.055, c, C, 9); S.tube(b, h, 0.055, 0.045, c, C, 9); S.tube(h, [h[0], h[1] - 0.07, h[2] - 0.02], 0.034, 0.026, s, K, 8); };
    if (i === 0) { arm(-1, [-0.25, 0.86, -0.10]); arm(1, [0.25, 0.86, -0.06]); T([[1.63, 0.36], [1.66, 0.35], [1.88, 0.02]], [0.42, 0.31, 0.15], C, 20); }      // 編み笠
    if (i === 1) { arm(-1, [-0.12, 1.08, -0.24]); arm(1, [0.12, 1.08, -0.24]); T([[1.36, 0.17], [1.50, 0.13], [1.62, 0.128], [1.74, 0.115], [1.82, 0.04]], c, C, 14, 0, 0.035); S.box(0, 1.12, -0.34, 0.21, 0.15, 0.14, [0.30, 0.20, 0.10], C); }      // 頭巾をかぶり、箱をかかえる
    if (i === 2) { arm(-1, [-0.25, 0.86, -0.04]); arm(1, [0.20, 1.40, -0.10], [0.03, 0.05, 0]); T([[1.67, 0.106], [1.75, 0.092], [1.80, 0.05]], [0.03, 0.025, 0.02], K, 12, 0, 0.012); S.tube([-0.62, 1.43, 0.03], [0.62, 1.43, 0.03], 0.018, 0.018, [0.28, 0.18, 0.08], C, 7); for (const e of [-1, 1]) { S.tube([e * 0.6, 1.43, 0.03], [e * 0.6, 0.75, 0.03], 0.006, 0.006, [0.3, 0.24, 0.16], C, 4); T([[0.45, 0.15], [0.62, 0.21], [0.64, 0.21]], [0.32, 0.22, 0.11], C, 12, e * 0.6, 0.03); T([[0.62, 0.19], [0.72, 0.11], [0.76, 0.02]], e > 0 ? [0.42, 0.11, 0.03] : [0.10, 0.25, 0.05], K, 10, e * 0.6, 0.03); } }      // 天びん棒
    if (i === 3) { arm(-1, [-0.25, 0.86, -0.06]); arm(1, [0.16, 1.22, -0.20]); S.tube([0.16, 1.12, -0.21], [0.10, 2.10, -0.05], 0.012, 0.010, [0.20, 0.12, 0.05], C, 6); T([[1.88, 0.70], [1.90, 0.70], [2.02, 0.42], [2.13, 0.03]], [0.42, 0.06, 0.05], K, 16, 0.10, -0.05); T([[1.905, 0.62], [1.93, 0.60]], [0.55, 0.42, 0.24], K, 16, 0.10, -0.05); }      // 傘
    if (i === 4) { arm(-1, [-0.25, 0.86, -0.08]); arm(1, [0.25, 0.86, -0.02]); T([[1.655, 0.108], [1.72, 0.108], [1.77, 0.07]], [0.07, 0.07, 0.08], C, 14); S.slab(0, 1.665, -0.13, 0.075, 0.008, 0.055, [0.05, 0.05, 0.06], C); S.box(0, 1.16, 0.27, 0.20, 0.25, 0.12, [0.13, 0.11, 0.07], C); }      // 帽子と背負い袋
    if (i === 5) { arm(-1, [-0.25, 0.86, -0.06]); arm(1, [0.27, 0.86, -0.06]); T([[1.60, 0.100], [1.70, 0.110], [1.78, 0.07]], [0.025, 0.02, 0.03], K, 14, 0, 0.022); T([[1.76, 0.03], [1.82, 0.062], [1.88, 0.03]], [0.025, 0.02, 0.03], K, 10, 0, 0.03); S.slab(0.07, 1.82, 0.03, 0.10, 0.006, 0.006, [1.0, 0.6, 0.2], METAL); S.box(0.27, 0.66, -0.07, 0.10, 0.12, 0.06, [0.34, 0.10, 0.07], C); }      // 髪を結い、手さげを持つ
    return S.soften();
  };
  R.fruit = () => { const S = new Shape(); S.tower(0, 0, [[-0.08, 0.02], [-0.06, 0.06], [0, 0.085], [0.06, 0.06], [0.08, 0.01]], [0.75, 0.16, 0.02], [0.4, 0, 0], 10); return S.soften(); };
  R.fruitB = () => { const S = new Shape(); S.tower(0, 0, [[-0.07, 0.02], [-0.05, 0.06], [0, 0.08], [0.06, 0.05], [0.08, 0.01]], [0.35, 0.48, 0.05], [0.4, 0, 0], 10); return S.soften(); };
  R.folkLeg = () => { const S = new Shape(), c = [0.045, 0.042, 0.045]; S.tube([0, 0.09, 0], [0, 0.52, 0.01], 0.048, 0.075, c, C, 8); S.box(0, 0.045, -0.045, 0.045, 0.045, 0.115, [0.03, 0.025, 0.02], K); return S; };
  return R;
})());

// ---- ざわめき。大勢の声が重なった音を、ずっと鳴らし続け、近さで大きさを変える ----
Sound.crowd = function (k) {
  if (!this.ctx) return; const c = this.ctx, t = c.currentTime; if (!this.mob || this.mob.c !== c) { if (k < 0.01) return; const out = c.createGain(); out.gain.value = 0; out.connect(this.out); this.mob = { c, out };
    for (const [f, q, v, w] of [[260, 2.2, 0.9, 0.31], [430, 3, 0.8, 0.47], [690, 3.5, 0.55, 0.73], [1150, 4, 0.30, 1.1], [1900, 4, 0.13, 1.7]]) { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = 0.8 + Math.random() * 0.4; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = v * 0.55; for (const m of [1, 2.7, 5.3]) { const o = c.createOscillator(), d = c.createGain(); o.frequency.value = w * m; d.gain.value = v * 0.22; o.connect(d); d.connect(g.gain); o.start(); } s.connect(b); b.connect(g); g.connect(out); s.start(0, Math.random()); } }
  const g = this.mob.out.gain; g.cancelScheduledValues(t); g.setTargetAtTime(k * 0.34, t, 0.25); g.setTargetAtTime(0, t + 0.7, 0.2);      // 場面が変わって呼ばれなくなれば、ひとりでに消える
};
// ひと声。物売りの呼び声や、驚いた声
Sound.shout = function (near = 1, pan = 0, fear = false) {
  if (!this.ctx || near < 0.05) return; const c = this.ctx, t0 = c.currentTime + 0.01, out = c.createGain(), side = c.createStereoPanner ? c.createStereoPanner() : c.createGain(), key = 0.8 + Math.random() * 0.75, base = (fear ? 290 : 165) * key; if (side.pan) side.pan.value = clamp(pan, -1, 1); out.gain.value = near * near * (fear ? 0.34 : 0.22); out.connect(side); side.connect(this.out);
  const syl = fear ? [[0.30 + Math.random() * 0.25, 1.35, 1.1]] : Array.from({ length: 2 + (Math.random() * 3 | 0) }, (_, i, a) => [0.11 + Math.random() * 0.10 + (i === 3 ? 0.2 : 0), 0.9 + Math.random() * 0.45, 0.9 + Math.random() * 0.3]); let t = t0;
  for (const [len, a, b] of syl) { const o = c.createOscillator(), g = c.createGain(), v = Math.random(); o.type = 'sawtooth'; o.frequency.setValueAtTime(base * a, t); o.frequency.linearRampToValueAtTime(base * b, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + 0.025); g.gain.setValueAtTime(0.9, t + len * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + len); for (const [f, q, m] of [[500 + v * 330, 7, 1], [1000 + (1 - v) * 900, 9, 0.6], [2600, 8, 0.2]]) { const b2 = c.createBiquadFilter(), h = c.createGain(); b2.type = 'bandpass'; b2.frequency.value = f * (fear ? 1.15 : 1); b2.Q.value = q; h.gain.value = m * 2; o.connect(b2); b2.connect(h); h.connect(g); } g.connect(out); o.start(t); o.stop(t + len + 0.02); t += len + 0.03; }
};

Object.assign(Depot, {
  market: null, stalls: new Set(),
  inMarket(k) { return !!this.market && k >= this.market.k0 && k <= this.market.k1; },
  // 市場の区画を作る。r0 は、前にある静かな区画の数
  bazaar(r0, R, tight) {
    const W = DEPOT.W, H = this.H, T = TOWN, at = (i, k) => k * W + i, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), k0 = 4 + r0 * 9; this.market = { k0, k1: k0 + MARKET.n * 9 - 1, street: [], strings: [] }; this.stalls = new Set(); let m = ri(6, 10);
    for (let q = 0; q < MARKET.n; q++) {
      const a = k0 + q * 9; this.rooms.push({ r: r0 + q + 1, i0: 1, i1: W - 2, k0: a, k1: a + 8, kind: 'town', enter: m, leave: m }); this.market.street.push({ m, k0: a });
      for (const [x0, x1] of [[2, m - 2], [m + 2, W - 3]]) { let x = x0; while (x <= x1) { let w = Math.min(ri(3, 4), x1 - x + 1); if (x1 - x - w + 1 === 1) w++; const h = [T.mid, T.high, T.high, T.high, 8.25, 11, 13.75, 15.125][ri(0, 7)]; this.houses.push({ i0: x, i1: x + w - 1, k0: a, k1: a + 5, h, hue: ri(0, 4), bz: true }); for (let k = a; k < a + 6; k++) for (let i = x; i < x + w; i++) H[at(i, k)] = h; x += w; } }
      // 町のはしの細い路地は、行き止まりにして、にぎやかな通りへ導く
      { const one = R() < 0.5 ? 1 : W - 2; for (const i of [1, W - 2]) if (q % 2 === 0 || i === one) { const c = at(i, a + (q ? 3 : 0)); H[c] = T.high; if (!tight()) H[c] = 0; } }
      // 屋台。通りのわきと、横の広場
      const put = (i, k) => { if (H[at(i, k)] || i < 1 || i > W - 2) return; H[at(i, k)] = DEPOT.low; if (!tight()) { H[at(i, k)] = 0; return; } this.stalls.add(at(i, k)); };
      const s = R() < 0.5 ? -1 : 1; for (const [d, e] of [[1, s], [3, -s], [5, s]]) if (R() < 0.8) put(m + e, a + d); const n = m + (m < 6 ? 1 : m > 10 ? -1 : R() < 0.5 ? -1 : 1) * ri(3, 4); for (let j = 0; j < 5; j++) { const i = ri(2, W - 3); if (Math.abs(i - m) > 1 || j > 2) put(i, a + 6 + (j % 2) * 2); }
      for (const d of [1, 4]) this.market.strings.push({ k: a + d, i0: m - 1, i1: m + 1, laundry: d === 4 && R() < 0.6 }); this.market.strings.push({ k: a + 7, i0: Math.max(1, Math.min(m, n) - 1), i1: Math.min(W - 2, Math.max(m, n) + 1), wide: true }); m = clamp(n, 4, 12);
    }
  },
  neon(p, c, r = 9, k = 1) { this.lamps.push({ p, wall: null, c: c.map((x) => (x * 3.3 + 0.16) * k), r, s: Math.random() * 9, small: true, neon: true, flick: Math.random() < 0.06 }); },
  // 市場の光。形を作る前に決めておく
  glow(R) {
    const M = this.market; let n = 0; for (const { m, k0 } of M.street) for (const [i, k] of [[m - 1, k0], [m + 1, k0 + 2], [m - 1, k0 + 4], [m + 1, k0 + 6], [m - 4, k0 + 7], [m + 4, k0 + 8]]) { if (i < 1 || i > DEPOT.W - 2) continue; const p = this.at(i, k); this.neon([p[0], 3.0, p[2]], NEON[(n++ * 5 + (R() * 2 | 0)) % 6], 9.5); }
    for (const c of this.stalls) { const p = this.at(c % DEPOT.W, c / DEPOT.W | 0); this.neon([p[0], 2.25, p[2]], [1.0, 0.56, 0.20], 6.5, 0.75); }
  },
  // 屋台。台の上に品物、柱と布の屋根、裸電球
  stall(S, c, R) { const from = S.d.length; this.booth(S, c, R); this.plain(S, from); },
  booth(S, c, R) {
    const W = [0.17, 0.10, 0.05], M = [0.8, 0, 0], F = [[0.5, 0.05, 0.035], [0.52, 0.25, 0.03], [0.12, 0.30, 0.05], [0.42, 0.36, 0.10], [0.30, 0.07, 0.22]], cl = [[0.40, 0.04, 0.035], [0.04, 0.17, 0.22], [0.34, 0.22, 0.05], [0.06, 0.20, 0.10]][R() * 4 | 0], kind = R();
    S.slab(c[0], 0.50, c[2], 0.90, 0.50, 0.90, W, M); S.slab(c[0], 1.02, c[2], 0.97, 0.035, 0.97, W.map((x) => x * 1.5), M); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) S.slab(c[0] + a * 0.92, 0.72, c[2] + b * 0.92, a ? 0.012 : 0.88, 0.24, a ? 0.88 : 0.012, cl.map((x) => x * 0.8), M);
    if (kind < 0.55) for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) { const f = F[R() * 5 | 0], q = [c[0] - 0.6 + x * 0.6, c[2] - 0.6 + z * 0.6]; S.slab(q[0], 1.10, q[1], 0.27, 0.05, 0.27, W, M); for (let j = 0; j < 5; j++) S.tower(q[0] + (R() - 0.5) * 0.36, q[1] + (R() - 0.5) * 0.36, [[1.10, 0.05], [1.15, 0.085], [1.22, 0.075], [1.26, 0.02]], f.map((v) => v * (0.8 + R() * 0.4)), [0.45, 0, 0], 6); }
    else { for (const [x, z] of [[-0.42, -0.3], [0.40, 0.25]]) { S.tower(c[0] + x, c[2] + z, [[1.05, 0.26], [1.30, 0.29], [1.33, 0.30], [1.34, 0.24], [1.24, 0.22]], STEEL, METAL, 16); S.tower(c[0] + x, c[2] + z, [[1.27, 0.23], [1.275, 0.01]], [0.55, 0.22, 0.05], [0.25, 0, 0.2], 12); } for (let j = 0; j < 4; j++) S.tower(c[0] - 0.45 + j * 0.27, c[2] + 0.66, [[1.05, 0.06], [1.12, 0.10], [1.13, 0.09]], [0.5, 0.5, 0.48], K2, 9); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) S.tube([c[0] + a * 0.90, 0, c[2] + b * 0.90], [c[0] + a * 0.90, 2.45, c[2] + b * 0.90], 0.03, 0.03, W, M, 6);
    for (let j = 0; j < 6; j++) { const x = -0.95 + j * 0.38, f = j % 2 ? cl : [0.42, 0.38, 0.30]; for (const b of [-1, 1]) S.sheet([c[0] + x, 2.72, c[2]], [c[0] + x + 0.38, 2.72, c[2]], [c[0] + x + 0.38, 2.42, c[2] + b * 1.15], [c[0] + x, 2.42, c[2] + b * 1.15], f, M); }
    S.tower(c[0], c[2], [[2.16, 0.02], [2.20, 0.055], [2.26, 0.05], [2.30, 0.02]], [1, 0.72, 0.36], LAMP(4), 10);
  },
});
const K2 = [0.35, 0, 0];
// 同じ場所で重なる面の向きをならし、角ばりを消す
Shape.prototype.soften = function (cut = 0.45) {
  const d = this.d, at = new Map(); for (let i = 0; i < d.length; i += 12) { const k = [0, 1, 2, 6, 7, 8].map((j) => Math.round(d[i + j] * 2000)).join(); (at.get(k) || at.set(k, []).get(k)).push([i, d[i + 3], d[i + 4], d[i + 5]]); }
  for (const L of at.values()) for (const [i, x, y, z] of L) { let s = [0, 0, 0]; for (const [, a, b, c] of L) if (a * x + b * y + c * z > cut) { s[0] += a; s[1] += b; s[2] += c; } s = V.norm(s); d[i + 3] = s[0]; d[i + 4] = s[1]; d[i + 5] = s[2]; } return this;
};
Shape.prototype.sheet = function (a, b, c, d, col, mat) { const n = V.norm(V.cross(minus(b, a), minus(d, a))); for (const p of [a, b, c, a, c, d]) this.d.push(...p, ...n, ...col, ...mat); };
{ const shape = Depot.shapeTown; Object.assign(Depot, {
  shapeTown() { const S = shape.call(this); if (this.market) this.dress(S); return S; },
  // 看板、店先、提灯、洗たく物
  dress(S) { const from = S.d.length; this.adorn(S); this.plain(S, from); },
  // れんがや石だたみの模様が付かないようにする
  plain(S, from) { for (let i = from + 11; i < S.d.length; i += 12) if (S.d[i] < 0.012) S.d[i] = 0.012; },
  adorn(S) {
    const W = DEPOT.W, R = makeRng(this.seed + 31), M = this.market, B = [0.022, 0.022, 0.028], pick = () => NEON[R() * 6 | 0], C = [0.85, 0, 0], lamp = [[1.0, 0.13, 0.035], [1.0, 0.50, 0.10]].map((c) => { const L = new Shape(); L.tower(0, 0, [[-0.48, 0.05], [-0.46, 0.10], [-0.40, 0.165], [-0.30, 0.19], [-0.20, 0.165], [-0.14, 0.10], [-0.12, 0.05]], c, LAMP(0.8), 16); return L.soften().d; });
    // 文字のような形。どの国の字でもない、線の組み合わせ
    const glyph = (o, U, V2, n, s, c) => { const L = LAMP(1.15), bar = (x, y, w, h) => { const p = o.map((q, i) => q + U[i] * x * s + V2[i] * y * s + n[i] * 0.004), u = U.map((q) => q * w * s), v = V2.map((q) => q * h * s); S.sheet(minus(minus(p, u), v), minus(plus(p, u), v), plus(plus(p, u), v), plus(minus(p, u), v), c, L); }, k = 2 + (R() * 2 | 0); for (let i = 0; i < k; i++) bar((R() - 0.5) * 0.3, 0.8 - i * (1.6 / Math.max(1, k - 1)), 0.55 + R() * 0.35, 0.085); bar((R() - 0.5) * 1.1, (R() - 0.5) * 0.4, 0.085, 0.55 + R() * 0.35); if (R() < 0.6) bar((R() < 0.5 ? -1 : 1) * 0.7, (R() - 0.5) * 0.8, 0.085, 0.35); };
    const Y = [0, 1, 0]; for (let k = M.k0; k <= M.k1; k++) for (let i = 0; i < W; i++) { const h = this.h(i, k); if (h < 2) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = i + a, K = k + b; if (X < 1 || X > W - 2 || !this.inMarket(K) || this.h(X, K) >= 2) continue; const c = this.at(i, k), n = [a, 0, -b], x = c[0] + a, z = c[2] - b, U = a ? [0, 0, -a] : [-b, 0, 0], P = (u, y, d) => [x + n[0] * d + U[0] * u, y, z + n[2] * d + U[2] * u], st = M.street.find((s) => k >= s.k0 && k < s.k0 + 9), main = Math.abs(X - st.m) < 2 || b, box = (u, y, d, w, hh, t, col, mat) => S.slab(...P(u, y, d), a ? t : w, hh, a ? w : t, col, mat);
      // 店先
      const q = R(); if (main && q < 0.62) { const c2 = R() < 0.7 ? [1.0, 0.60, 0.26] : [0.55, 0.85, 1.0]; box(0, 1.05, 0.02, 0.86, 0.98, 0.02, c2.map((v) => v * 0.5), LAMP(0.30)); for (let y = 0; y < 3; y++) { box(0, 0.62 + y * 0.52, 0.05, 0.84, 0.02, 0.04, B, C); for (let j = 0; j < 6; j++) box(-0.7 + j * 0.27 + R() * 0.06, 0.70 + y * 0.52 + 0.06, 0.05, 0.05 + R() * 0.05, 0.06 + R() * 0.09, 0.03, [[0.4, 0.06, 0.04], [0.05, 0.12, 0.2], [0.35, 0.25, 0.06], [0.07, 0.2, 0.1]][R() * 4 | 0], [0.5, 0, 0]); } box(0, 0.28, 0.09, 0.9, 0.28, 0.08, [0.15, 0.09, 0.05], C); const f = [[0.36, 0.04, 0.035], [0.04, 0.15, 0.19], [0.30, 0.20, 0.05]][R() * 3 | 0]; for (let j = 0; j < 5; j++) S.sheet(P(-0.98 + j * 0.392, 2.42, 0.05), P(-0.98 + (j + 1) * 0.392, 2.42, 0.05), P(-0.98 + (j + 1) * 0.392, 2.14, 0.95), P(-0.98 + j * 0.392, 2.14, 0.95), j % 2 ? [0.40, 0.36, 0.28] : f, C); }
      else if (main && q < 0.8) { for (let j = 0; j < 9; j++) box(0, 0.14 + j * 0.235, 0.03, 0.85, 0.10, 0.025, [0.11, 0.115, 0.12], [0.5, 0.4, 0]); }
      // 横長の看板
      if (main && R() < 0.62) { const c2 = pick(), y = 2.72; box(0, y, 0.10, 0.94, 0.25, 0.07, B, K2); for (const e of [-1, 1]) box(0, y + e * 0.235, 0.18, 0.92, 0.012, 0.008, c2, LAMP(1.0)); const m = 3; for (let j = 0; j < m; j++) glyph(P(-0.58 + j * 0.58, y, 0.175), U, Y, n, 0.17, c2); }
      // 突き出した縦長の看板
      if (main && R() < 0.5) { const c2 = pick(), m = h > 5 ? 3 + (R() * 2 | 0) : 2, s = 0.24, H2 = m * 0.31 + 0.1, y = Math.min(h - H2 - 0.1, 3.25 + H2 + R() * 0.3), o = 0.62, u = (R() - 0.5) * 1.1; S.slab(...P(u, y, o), a ? 0.38 : 0.055, H2, a ? 0.055 : 0.38, B, K2); for (const e of [-1, 1]) { S.slab(...P(u, y, o + e * 0.385), a ? 0.012 : 0.065, H2, a ? 0.065 : 0.012, c2, LAMP(1.0)); S.tube(P(u, y + e * H2 * 0.7, 0), P(u, y + e * H2 * 0.7, 0.26), 0.018, 0.018, STEEL, METAL, 5); const side = U.map((v) => v * e); for (let j = 0; j < m; j++) glyph(plus(P(u, y + H2 - 0.41 - j * 0.62, o), side, 0.058), n.map((v) => v * -e), Y, side, s, c2); } }
      // 室外機、管、上の階の灯り
      if (R() < 0.35) { const y = 3.35 + R() * 0.3; box((R() - 0.5) * 0.8, y, 0.20, 0.33, 0.22, 0.18, [0.20, 0.20, 0.19], [0.6, 0.2, 0]); } if (R() < 0.3) S.tube(P(0.93, 0, 0.08), P(0.93, h, 0.08), 0.045, 0.045, [0.12, 0.10, 0.08], [0.6, 0.4, 0], 7); if (h > 4.5 && R() < 0.5) box((R() - 0.5) * 0.5, 4.75, 0.02, 0.36, 0.36, 0.02, R() < 0.7 ? [1, 0.55, 0.2] : pick(), LAMP(0.32));
    } }
    // 通りの上に渡した線。提灯か、洗たく物
    for (const s of M.strings) { const a = this.at(s.i0, s.k), b = this.at(s.i1, s.k), x0 = a[0] - 1, x1 = b[0] + 1, y = s.laundry ? 4.0 : 3.62, sag = s.wide ? 0.5 : 0.3, at = (t) => [lerp(x0, x1, t), y - Math.sin(t * Math.PI) * sag, a[2]], n = Math.max(6, Math.round((x1 - x0) / 0.8)); for (let i = 0; i < n; i++) S.tube(at(i / n), at((i + 1) / n), 0.010, 0.010, [0.03, 0.03, 0.03], C, 4);
      for (let i = 1; i < n; i++) { const p = at(i / n); if (s.laundry) { const f = [[0.45, 0.44, 0.40], [0.10, 0.20, 0.30], [0.40, 0.09, 0.07], [0.35, 0.30, 0.14]][R() * 4 | 0], w = 0.22 + R() * 0.08, l = 0.45 + R() * 0.3; S.slab(p[0], p[1] - l, p[2], w, l, 0.008, f, C); } else { for (let L = lamp[i % 3 ? 0 : 1], j = 0; j < L.length; j++) S.d.push(j % 12 < 3 ? L[j] + p[j % 12] : L[j]); S.tower(p[0], p[2], [[p[1] - 0.13, 0.07], [p[1] - 0.09, 0.07]], [0.03, 0.02, 0.02], C, 8); S.tube([p[0], p[1] - 0.48, p[2]], [p[0], p[1] - 0.66, p[2]], 0.012, 0.020, [0.5, 0.07, 0.03], C, 5); } } }
    // 市場の門
    { const s = M.street[0], p = this.at(s.m, s.k0), z = p[2] + 1.12, L = [0.34, 0.035, 0.025], G = [0.75, 0.42, 0.10]; for (const e of [-1, 1]) { S.tower(p[0] + e * 2.75, z, [[0, 0.24], [0.25, 0.24], [0.28, 0.17], [4.2, 0.16]], L, [0.4, 0, 0], 12); S.tower(p[0] + e * 2.75, z, [[1.9, 0.18], [2.0, 0.18]], G, METAL, 12); } S.slab(p[0], 3.55, z, 3.0, 0.11, 0.13, L, [0.4, 0, 0]); S.slab(p[0], 4.45, z, 3.3, 0.10, 0.17, L, [0.4, 0, 0]); S.slab(p[0], 4.0, z, 1.75, 0.36, 0.08, B, K2); for (let i = 0; i < 5; i++) glyph([p[0] - 1.28 + i * 0.64, 4.0, z + 0.085], [1, 0, 0], Y, [0, 0, 1], 0.25, [1.0, 0.62, 0.16]); for (const e of [-1, 1]) { S.sheet([p[0] - 3.5, 4.55, z], [p[0] + 3.5, 4.55, z], [p[0] + 3.9, 4.62, z + e * 0.75], [p[0] - 3.9, 4.62, z + e * 0.75], [0.07, 0.13, 0.11], [0.45, 0, 0]); S.sheet([p[0] - 3.2, 5.05, z], [p[0] + 3.2, 5.05, z], [p[0] + 3.9, 4.62, z + e * 0.75], [p[0] - 3.9, 4.62, z + e * 0.75], [0.07, 0.13, 0.11], [0.45, 0, 0]); } }
  },
}); }

// ---- 人ごみと、逃走劇 ----
const FairOld = { begin: Town.begin, step: Town.step, think: Town.think, watchedBy: Town.watchedBy, tips: Town.tips, drawTown: Town.drawTown };
Object.assign(Town, {
  folk: [],
  begin() { this.folk = []; this.flight = 0; this.told = 0; this.mix = 0; this.fairT = 0; this.beat = 0; this.fruit = []; FairOld.begin.call(this); this.people(); },
  people() {
    const M = Depot.market; if (!M) return; const S = Depot.spots.filter(([i, k]) => Depot.inMarket(k) && i > 1 && i < DEPOT.W - 2), n = Touch.on ? 36 : MARKET.folk, R = Math.random; for (let i = 0; i < n; i++) { const c = S[R() * S.length | 0], p = Depot.at(...c), shop = R() < 0.3; this.folk.push({ p: [p[0] + (R() - 0.5) * 1.3, 0, p[2] + (R() - 0.5) * 1.3], c, to: null, from: null, k: i % FOLK, yaw: R() * 6.28, size: 0.92 + R() * 0.16, sp: 0, want: 0.8 + R() * 0.6, wait: shop ? 4 + R() * 12 : 0, step: R() * 6, off: [(R() - 0.5) * 1.1, (R() - 0.5) * 1.1], s: R() * 9, scare: 0 }); }
  },
  // 市場に入っているか。0〜1
  step(dt, c) { FairOld.step.call(this, dt, c); if (!Depot.market) return; this.stir(dt); this.roll(dt); if (this.mix) SPY.see *= MARKET.see; this.escape(dt); },
  stir(dt) {
    const P = Player, D = Depot, f = this.fair, R = Math.random, loud = this.flight > 0 || this.hot > 0; Sound.crowd(this.clear ? f * 0.4 : f * (loud ? 1.25 : 1)); if (f > 0.4 && (this.fairT -= dt) < 0) { this.fairT = loud ? 0.35 + R() * 0.5 : 1.0 + R() * 1.8; const e = this.folk[R() * this.folk.length | 0], h = this.heard(e.p); Sound.shout(h.near * (loud && e.scare > 0 ? 1 : 0.7), h.pan, loud && e.scare > 0); }
    let near = 0; for (const e of this.folk) {
      const x = e.p[0] - P.p[0], z = e.p[2] - P.p[2], l = Math.hypot(x, z); if (l > 46) continue; if (l < MARKET.near) near++; e.scare = Math.max(0, e.scare - dt); if (loud && l < 9 && (this.speed > 4 || l < 5) && e.scare <= 0) { if (R() < 0.3 && l < 7) { const h = this.heard(e.p); Sound.shout(h.near * 0.8, h.pan, true); } e.scare = 2.5 + R() * 2; }
      let vx = 0, vz = 0, top = e.want; if (e.scare > 0 && l < 5) { const v = [P.v[0], P.v[2]], m = Math.hypot(...v), n = m > 1 ? [-v[1] / m, v[0] / m] : [x / (l || 1), z / (l || 1)], s = n[0] * x + n[1] * z >= 0 ? 1 : -1, ahead = m > 1 ? (x * v[0] + z * v[1]) / m : 1; if (ahead > -1) { vx = n[0] * s; vz = n[1] * s; top = 3.4; } e.to = null; }
      else if (e.wait > 0 && !e.scare) e.wait -= dt;
      else {
        if (!e.to) { const [i, k] = D.cellOf(e.p), O = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, k + b]).filter(([a, b]) => D.inMarket(b) && !D.h(a, b)), F = O.filter(([a, b]) => !e.from || a !== e.from[0] || b !== e.from[1]), T = F.length ? F : O; const go = e.dir && T.find(([a, b]) => a - i === e.dir[0] && b - k === e.dir[1]); e.to = go && R() < 0.72 ? go : T[R() * T.length | 0] || [i, k]; e.dir = [e.to[0] - i, e.to[1] - k]; e.from = [i, k]; if (R() < 0.05 && !e.scare) e.wait = 2 + R() * 7; }
        const q = D.at(...e.to), w = [q[0] + e.off[0] - e.p[0], q[2] + e.off[1] - e.p[2]], m = Math.hypot(...w); if (m < 0.35) e.to = null; else { vx = w[0] / m; vz = w[1] / m; if (e.scare > 0) top = 3.6; } }
      e.sp = damp(e.sp, vx || vz ? top : 0, 7, dt); const bx = e.p[0], bz = e.p[2]; e.p[0] += vx * e.sp * dt; e.p[2] += vz * e.sp * dt;
      if (l < 0.85 && this.y < 1) { const m = l || 1; e.p[0] += x / m * (0.85 - l); e.p[2] += z / m * (0.85 - l); if (this.speed > 5 && !(e.bump > 0)) { e.bump = 1; e.scare = 3; Sound.thud(0.25); if (R() < 0.5) Sound.shout(0.8, 0, true); P.v[0] *= 0.82; P.v[2] *= 0.82; } } e.bump = Math.max(0, (e.bump || 0) - dt * 1.2);
      for (const o of this.folk) if (o !== e) { const a = e.p[0] - o.p[0], b = e.p[2] - o.p[2], m = a * a + b * b; if (m < 0.36 && m > 1e-5) { const r = Math.sqrt(m); e.p[0] += a / r * dt * 0.9; e.p[2] += b / r * dt * 0.9; } }
      D.slide(e.p, 0.34); const dx = e.p[0] - bx, dz = e.p[2] - bz, v = Math.hypot(dx, dz) / dt; e.v = damp(e.v || 0, v, 9, dt); e.step += v * dt * (e.scare > 0 ? 3.3 : 4.4); const face = e.scare > 0 && e.v < 0.6 && l < 6 ? Math.atan2(x, z) : v > 0.25 ? Math.atan2(-dx, -dz) : e.yaw; e.yaw += clamp(wrap(face - e.yaw), -5 * dt, 5 * dt);
    }
    this.mix = near >= 2 && !loud && this.speed < 5 && this.y < 0.5 && !this.clear ? 1 : 0;
  },
  // 市場の中ほどで気づかれ、逃走劇が始まる
  escape(dt) {
    const M = Depot.market, P = Player, G = Game, k = -P.p[2] / 2; if (this.clear || G.dead || G.trip > 0) return; if (!this.told && k > M.k0 - 1) { this.told = 1; if (!this.hot && !this.spotted) { G.score += 1500; G.sfx('静かに抜けた!! +1500', 1.3); } else G.sfx('眠らない市場だ', 1.1); }
    if (!this.flight) { if (this.freed && (this.freedT -= dt) < 0) this.hunted(); return; } this.flight += dt; this.raid = true; if (!this.beat && k > this.from2 + 10) { this.beat = 1; this.cutOff(); } if (this.beat === 1 && k > this.from2 + 20) { this.beat = 2; this.spill(); }
    if ((this.callT -= dt) < 0) { this.callT = MARKET.call; const c = this.street(P.p), D = Depot.field(c); for (const e of this.enlist(this.foes.filter((e) => e.state === 'fight' || !(e.hold > 0) && Math.hypot(e.p[0] - P.p[0], e.p[2] - P.p[2]) < 50))) if (e.state === 'fight') { if (e.lostT > 0) { e.last = P.p.slice(); e.lastD = D; e.lostT = 0.01; } } else { e.call = true; e.wait = 0; e.pause = 0; e.heard = G.time; e.hunt = { p: Depot.at(...c), D, t: 4 }; } }
  },
  hunted() {
    const P = Player, G = Game, c = this.street(P.p), D = Depot.field(c), W = DEPOT.W, n = 2 + (G.wave > 5 ? 1 : 0), S = Depot.spots.filter(([i, k]) => { const d = D[k * W + i]; return d >= 5 && d <= 11 && k < c[1] - 2; }); this.flight = 0.01; this.beat = 0; this.from2 = c[1]; this.callT = 0; this.raid = true; this.hot = Math.max(this.hot, 4);
    for (let i = 0; i < n && S.length; i++) { const [q] = S.splice(Math.random() * S.length | 0, 1), p = Depot.at(...q), e = this.send(Depot.rooms.find((o) => o.r && q[1] >= o.k0 && q[1] <= o.k1) || Depot.rooms[1], 'ward', true); e.p = [p[0], 0, p[2]]; e.rein = true; e.hold = i * 0.45; this.sent++; }
    Sound.pip(0.9, 0.5); setTimeout(() => Sound.pip(0.6, -0.6, [[0, 0.5]]), 900); Sound.siren(); G.sfx('ピピーーッ!!', 1.6); setTimeout(() => { if (Game.scene === this && this.flight) G.sfx('気づかれた! 逃げろ!!', 1.5); }, 450); if (this.eyes.length < this.many()) this.due.push(3.5); for (const e of this.eyes) { e.last = P.p.slice(); if (e.mode !== 'lock') this.search(e); } for (let i = 0; i < 5; i++) setTimeout(() => Sound.shout(0.5 + Math.random() * 0.4, Math.random() * 2 - 1, true), 300 + i * 170); for (const e of this.folk) if (Math.hypot(e.p[0] - P.p[0], e.p[2] - P.p[2]) < 16) e.scare = 2 + Math.random() * 3;
  },
  // 先まわりした兵が、前の横道から出てくる
  cutOff() {
    const P = Player, c = this.street(P.p), D = Depot.field(c), W = DEPOT.W, S = Depot.spots.filter(([i, k]) => { const d = D[k * W + i]; return d >= 8 && d <= 17 && k > c[1] + 4 && !Depot.sees(P.p, Depot.at(i, k), 1.6, 1.7); }), n = 1; let a = 0; for (let i = 0; i < n && S.length; i++) { const [q] = S.splice(Math.random() * S.length | 0, 1), p = Depot.at(...q), e = this.send(Depot.rooms.find((o) => o.r && q[1] >= o.k0 && q[1] <= o.k1) || Depot.rooms[1], 'ward'); e.p = [p[0], 0, p[2]]; e.rein = true; this.sent++; a++; }
    if (a) { Sound.pip(0.7, 0); Game.sfx('先まわりされた!', 1.2); } this.callT = 0;
  },
  // 店の人が、追っ手の前に果物をぶちまけて、逃がしてくれる
  spill() {
    const P = Player, H = this.speed > 1 ? V.norm([P.v[0], 0, P.v[2]]) : this.dir(P.yaw), C = [[0.9, 0.35, 0.03], [0.75, 0.05, 0.03], [0.30, 0.55, 0.06], [0.85, 0.65, 0.10]], o = plus(P.p, H, -3.2); for (let i = 0; i < 46; i++) this.fruit.push({ p: [o[0] + (Math.random() - 0.5) * 1.6, 0.9 + Math.random() * 0.8, o[2] + (Math.random() - 0.5) * 1.6], v: [(Math.random() - 0.5) * 5 - H[0] * 2, 1.5 + Math.random() * 2.5, (Math.random() - 0.5) * 5 - H[2] * 2], c: C[i % 4], t: 0 });
    this.slick = { p: o, t: 6 }; Sound.thud(0.5); Sound.burst(0.4, 900, 200, 0.4, 'lowpass'); for (let i = 0; i < 9; i++) setTimeout(() => Sound.tone(0.06, 260 + Math.random() * 160, 140, 0.07), 80 + i * 70); Game.sfx('店の人が助けてくれた!', 1.5);
  },
  roll(dt) {
    for (const f of this.fruit) { f.t += dt; f.v[1] -= 11 * dt; for (let i = 0; i < 3; i++) f.p[i] += f.v[i] * dt; if (f.p[1] < 0.08) { f.p[1] = 0.08; f.v[1] = Math.abs(f.v[1]) > 0.8 ? Math.abs(f.v[1]) * 0.4 : 0; f.v[0] *= 1 - 0.9 * dt; f.v[2] *= 1 - 0.9 * dt; } Depot.slide(f.p, 0.09); } this.fruit = this.fruit.filter((f) => f.t < 14);
    const K = this.slick; if (K && (K.t -= dt) > 0) for (const e of this.foes) if (!e.slip && Math.hypot(e.p[0] - K.p[0], e.p[2] - K.p[2]) < 2.6) { e.slip = 1; e.stun = 2.6; e.windup = 0; e.cool = Math.max(e.cool, 2.6); e.flash = 0.1; const h = this.heard(e.p); Sound.shout(h.near, h.pan, true); Sound.thud(0.3 * h.near); }
  },
  watchedBy() { return this.flight > 0 || FairOld.watchedBy.call(this); },
  // 逃走劇の間、離れた追っ手は全力で走る
  think(e, dt) { const far = this.flight > 0 && e.stun <= 0 && !(e.hold > 0) && e.windup <= 0 && Math.hypot(e.p[0] - Player.p[0], e.p[2] - Player.p[2]) > 8.5; FairOld.think.call(this, e, far ? dt * MARKET.run : dt); },
  drawTown(t, spots, eye) {
    FairOld.drawTown.call(this, t, spots, eye); const M = Depot.market, X = Cosmos, D = Depot; if (!M || -eye[2] / 2 < M.k0 - 26) return; for (let i = 0; i < FOLK; i++) if (!X.mesh['folk' + i]) X.add('folk' + i, SHAPES['folk' + i]()); if (!X.mesh.folkLeg) X.add('folkLeg', SHAPES.folkLeg()); const F = Game.cam.fwd;
    for (const e of this.folk) {
      const w = minus(e.p, eye), l = Math.hypot(w[0], w[2]); if (l > 42 || l < 0.6 || l > 4 && w[0] * F[0] + w[2] * F[2] < 0) continue; const go = clamp((e.v || 0) / 1.1, 0, 1), run = clamp((e.v || 0) - 1.6, 0, 1), a = e.step, z = e.size, fear = e.scare > 0 && go < 0.5 ? 1 : 0, g = Q.yaw(e.yaw), bob = Math.abs(Math.sin(a)) * 0.035 * go - fear * 0.16, lean = Space.turnTo(e.yaw, -0.05 * go - 0.16 * run - fear * 0.18, Math.sin(a) * 0.045 * go + Math.sin(t * 0.9 + e.s) * 0.012 + (e.bump || 0) * 0.35 * Math.sin(e.s * 9));
      D.put('folk' + e.k, plus(e.p, [0, bob, 0]), lean, z); for (const s of [-1, 1]) { const f = Math.sin(a + (s > 0 ? Math.PI : 0)), up = Math.max(0, Math.cos(a + (s > 0 ? Math.PI : 0))), tilt = f * (0.42 + run * 0.35) * go; D.put('folkLeg', plus(e.p, Q.rot(g, [s * 0.085 * z, up * (0.07 + run * 0.10) * go, -f * (0.17 + run * 0.14) * go * z + 0.0])), Space.turnTo(e.yaw, -tilt * 0.5, 0), z); } }
    if (this.fruit.length && !X.mesh.fruit) for (const k of ['fruit', 'fruitB']) X.add(k, SHAPES[k]()); for (const f of this.fruit) { D.put('fruit' + (f.c[1] > 0.5 ? 'B' : ''), f.p, Q.yaw(f.t * 3), 1); }
    // 湯気と、電球のにじみ
    let n = 0; for (const c of D.stalls) { const p = D.at(c % DEPOT.W, c / DEPOT.W | 0); if (Math.abs(p[2] - eye[2]) > 34) continue; X.light([p[0], 2.22, p[2]], 0.34, [0.9, 0.48, 0.16]); if (n++ % 2 === 0) for (let i = 0; i < 5; i++) { const f = (t * 0.33 + i * 0.2 + c * 0.13) % 1; X.light([p[0] - 0.3 + Math.sin(t + i) * 0.08, 1.35 + f * 1.6, p[2] - 0.2], 0.22 + f * 0.5, [0.24, 0.19, 0.15], 4, null, 0.26 * (1 - f) * Math.min(1, f * 6), i * 0.17 + c); } }
    for (const l of D.lamps) if (l.neon && !l.dead && l.r > 9 && Math.abs(l.p[2] - eye[2]) < 38) X.light(plus(l.p, [0, 0.4, 0]), 2.6, l.c.map((x) => x * 0.010));
  },
  tips() {
    if (this.box || this.run != null) return FairOld.tips.call(this); if (this.flight > 0 && !this.clear) { const B = Depot.goal ? -Player.p[2] / 2 > Depot.market.k1 : false; return B ? '<b>門だ！</b>そのまま駆け抜けろ' : `<b>逃げろ！</b>${Touch.on ? 'スティックを前に倒しきって' : 'Shift で走って'}、市場の奥へ`; }
    if (this.fair > 0.5 && !this.can?.[0] && !this.hot && !(this.seen > 0.3)) return this.mix ? '<b>人ごみにまぎれている</b>走ると目立つ。人のそばを、歩いて進め' : '<b>眠らない市場</b>人のそばを歩けば、見つかりにくい'; return FairOld.tips.call(this);
  },
});
Object.defineProperty(Town, 'fair', { configurable: true, get() { const M = Depot.market; if (!M) return 0; const k = -Player.p[2] / 2; return soft(M.k0 - 7, M.k0 + 1, k) * (1 - soft(M.k1 + 2, M.k1 + 7, k)); } });
