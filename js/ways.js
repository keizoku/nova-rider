'use strict';
// 街の逃走で、通りから外れて通る近道（js/city.js と js/metro.js への追加）
//   under 地下街：階段を下り、地下の通路を抜けて、階段で上がる
//   hall  店の中：通りをふさぐ大きな店に飛びこみ、反対側へ抜ける
//   deck  歩道橋：階段を駆け上がり、すき間を跳び、終わりから道へ飛び降りる
//   lane  路地：直角に近い曲がり角が続く、細い道（道の形そのものは js/places.js の turn と L）
//   どれも道のり s の区間 [a, b]。5m の倍数にする（道の面の1ますが 5m のため）
const WAY = { step: 15, deep: 5.4, high: 5.4, half: { under: 4.4, hall: 4.6, deck: 2.9 }, open: 4.7, lid: -1.7, roof: 4.4, gap: 3.2, pull: 24 };
Object.assign(BIKES, {
  ticketRow: () => { const S = new Shape(), A = [0.42, 0.44, 0.46], P = [0.5, 0.35, 0]; for (let i = -4; i < 5; i++) { const x = i * 1.05; S.box(x, 0.36, 0, 0.16, 0.36, 0.62, A, P); S.box(x, 0.735, 0, 0.17, 0.02, 0.60, [0.10, 0.35, 0.8], LAMP(0.8)); if (i < 4) { S.box(x + 0.34, 0.45, 0, 0.17, 0.16, 0.03, [1, 0.12, 0.08], LAMP(2.2)); S.box(x + 0.71, 0.45, 0, 0.17, 0.16, 0.03, [1, 0.12, 0.08], LAMP(2.2)); } } return S; },
  shutter: () => { const S = new Shape(), P = [0.6, 0.35, 0]; for (let i = 0; i < 12; i++) S.box(0, 1.24 + i * 0.22, 0, 1, 0.112, 0.05 + (i & 1) * 0.02, i & 1 ? [0.20, 0.21, 0.22] : [0.14, 0.145, 0.15], P); S.box(0, 1.08, 0, 1, 0.07, 0.09, [1, 0.62, 0.08], LAMP(2.2)); return S; },
  caseRow: () => { const S = new Shape(), A = [0.30, 0.24, 0.17], P = [0.3, 0.3, 0]; for (let i = -1; i < 2; i++) { S.box(i * 0.67, 0.24, 0, 0.31, 0.24, 0.42, A, P); S.box(i * 0.67, 0.58, 0, 0.31, 0.12, 0.40, [1, 0.84, 0.56], LAMP(1.2)); S.box(i * 0.67, 0.72, 0, 0.32, 0.02, 0.43, [0.7, 0.55, 0.25], P); } return S; },
  crateRow: () => { const S = new Shape(), C = [[0.40, 0.28, 0.05], [0.36, 0.05, 0.04], [0.05, 0.16, 0.34]], P = [0.7, 0, 0]; for (let i = 0; i < 6; i++) { const x = -0.83 + i * 0.333; for (let j = 0; j < 2; j++) S.box(x, 0.18 + j * 0.33, (i & 1) * 0.12, 0.155, 0.155, 0.30, C[(i * 2 + j) % 3], P); } return S; },
  pipeRow: () => { const S = new Shape(), A = [0.15, 0.085, 0.055], P = [0.6, 0.3, 0]; for (const [y, r] of [[1.28, 0.17], [1.72, 0.12], [2.08, 0.16]]) S.tube([-1, y, 0], [1, y, 0], r, r, A, P, 10); S.box(0, 1.06, 0, 1, 0.03, 0.10, [1, 0.62, 0.08], LAMP(2.0)); for (const x of [-0.6, 0.1, 0.7]) S.box(x, 1.7, 0, 0.03, 0.62, 0.2, [0.2, 0.2, 0.2], P); return S; },
  saw: () => { const S = new Shape(), P = [0.6, 0.1, 0]; for (let i = -4; i < 5; i++) S.box(i * 0.22, 0.56, 0, 0.11, 0.13, 0.05, i & 1 ? [0.75, 0.06, 0.04] : [0.8, 0.8, 0.76], P); for (const x of [-0.85, 0, 0.85]) { S.box(x, 0.30, 0, 0.03, 0.30, 0.22, [0.2, 0.2, 0.22], P); S.box(x, 0.76, 0, 0.05, 0.07, 0.07, [1, 0.12, 0.05], LAMP(5)); } return S; },
  pillar: () => { const S = new Shape(), P = [0.4, 0.1, 0]; S.box(0, 1.85, 0, 0.5, 1.85, 0.5, [0.46, 0.46, 0.44], P); for (const y of [0.25, 2.5]) S.box(0, y, 0, 0.53, 0.06, 0.53, [1, 0.72, 0.1], LAMP(1.2)); for (const z of [-0.52, 0.52]) S.box(0, 1.5, z, 0.36, 0.62, 0.02, [0.45, 0.75, 1], LAMP(0.8)); return S; },
  stand: () => { const S = new Shape(), W = [0.62, 0.58, 0.52], P = [0.3, 0.1, 0]; S.box(0, 0.22, 0, 1.0, 0.22, 0.75, [0.42, 0.34, 0.24], P); S.box(0, 0.45, 0, 1.0, 0.02, 0.75, [1, 0.82, 0.5], LAMP(1.4)); [[-0.5, [0.42, 0.05, 0.10]], [0.5, [0.06, 0.12, 0.36]]].forEach(([x, c]) => { S.loft([[-0.16, 0.13, 0.30, 0.95, x], [0, 0.19, 0.46, 1.1, x], [0.16, 0.13, 0.30, 0.95, x]], c, P, 12); S.box(x, 1.55, 0, 0.20, 0.22, 0.12, c, P); S.box(x, 1.86, 0, 0.05, 0.10, 0.05, W, P); S.box(x, 2.04, 0, 0.10, 0.13, 0.11, W, P); }); return S; },
  heap: () => { const S = new Shape(), P = [0.8, 0, 0], B = [0.42, 0.30, 0.17]; S.box(0.2, 0.4, 0, 0.7, 0.4, 0.55, B, P); S.box(-0.55, 0.3, 0.1, 0.35, 0.3, 0.45, [0.08, 0.20, 0.36], P); S.box(0.35, 1.08, 0.05, 0.48, 0.28, 0.42, B, P); S.box(0.3, 1.52, 0, 0.32, 0.17, 0.32, [0.36, 0.25, 0.14], P); S.loft([[-0.8, 0.1, 0.12, 0.2, -0.3], [-0.55, 0.42, 0.36, 0.34, -0.3], [-0.3, 0.2, 0.25, 0.4, -0.3]], [0.05, 0.05, 0.06], P, 12); return S; },
});

const Ways = {
  list() { return (Metro.pl && Metro.pl.ways) || []; },
  zone(s) { return this.list().find((z) => s >= z.a && s < z.b) || null; },
  near(a, b) { return this.list().find((z) => z.b > a && z.a < b) || null; },
  // 足もとの高さ。階段の間だけ変わる
  floor(s) { const z = this.zone(s); if (!z) return 0; const up = clamp((s - z.a) / WAY.step, 0, 1); return z.k === 'under' ? -WAY.deep * Math.min(up, clamp((z.b - s) / WAY.step, 0, 1)) : z.k === 'deck' ? WAY.high * up : 0; },
  lid(s) { const z = this.zone(s); return z && z.k === 'under' && s > z.a + WAY.step - 0.2 && s < z.b - WAY.step + 0.2 ? WAY.lid : z && z.k === 'hall' ? WAY.roof : 1e3; },
  // 道幅。入口の手前から、だんだんせばめる
  frame(s) { const g = Metro.frame(s); for (const z of this.list()) { const w = WAY.half[z.k]; if (!w || s < z.a - WAY.pull || s > z.b + 14) continue; const k = s < z.a ? (z.a - s) / WAY.pull : s > z.b ? (s - z.b) / 14 : 0; g.L = Math.min(g.L, lerp(w, Math.max(w, g.L), k)); g.R = Math.min(g.R, lerp(w, Math.max(w, g.R), k)); } return g; },
  at(s, u = 0, y = 0) { return Metro.at(s, u, y + this.floor(s)); },
  // 地下への階段がある所か。道の面に穴をあける
  hole(s) { return this.list().some((z) => z.k === 'under' && (s >= z.a && s <= z.a + WAY.step || s >= z.b - WAY.step && s <= z.b)); },
  pits() { const O = []; for (const z of this.list()) if (z.k === 'under') for (let s = z.a; s < z.b; s += 5) O.push([[s, -1], [s + 5, -1], [s + 5, 1], [s, 1]].map(([q, e]) => { const p = Metro.at(q, e * 5.2); return [p[0], p[2]]; })); return O; },
  // 地面。地下の通路の上だけ、あけておく
  ground(put) { const P = this.pits(), hit = (x0, z0, x1, z1) => P.some((f) => Math.min(...f.map((p) => p[0])) < x1 && Math.max(...f.map((p) => p[0])) > x0 && Math.min(...f.map((p) => p[1])) < z1 && Math.max(...f.map((p) => p[1])) > z0), go = (x, z, w) => { if (!hit(x, z, x + w, z + w)) return put(x, z, w); if (w < 3) return; const h = w / 2; go(x, z, h); go(x + h, z, h); go(x, z + h, h); go(x + h, z + h, h); }; go(-2800, -2650, 5200); },

  // ---- 形を組む ----
  build(M, T, K) {
    const { v, box, quad, slab, lights } = T, lit = (k) => [k, 11, 0], lamp = (k) => [k, 4, 0], PL = [0, 0, 0], at = (s, u, y) => M.at(s, u, y), rr = (s) => { const g = M.frame(s); return [g.r[0], g.r[2]]; }, ff = (s) => { const g = M.frame(s); return [g.f[0], g.f[2]]; }, X = this;
    // 道のりにそった面。a と b は [u, y] で、s0 から s1 まで。タイルの模様は m で決める
    const strip = (s0, s1, a, b, n, c, wall) => { const p = [[s0, a[0]], [s0, b[0]], [s1, b[1]], [s1, a[1]]], O = box(...[0, 2].map((i) => at(s0, 0, 0)[i])), g = M.frame(s0), N = [g.r[0] * n[0], n[1], g.r[2] * n[0]], q = p.map(([s, [u, y]]) => ({ p: at(s, u, y), m: [wall ? y + 20 : u + 20, 12, s] })); for (const i of [0, 1, 2, 0, 2, 3]) v(O, q[i].p, N, c, q[i].m); };
    // 道を横切る面。u0 から u1、y0 から y1。e は向き
    const across = (s, u0, u1, y0, y1, e, c) => { const f = ff(s), p = at(s, u0, 0), q = at(s, u1, 0), O = box(p[0], p[2]); quad(O, [p[0], p[2]], [q[0], q[2]], y0, y1, [f[0] * e, 0, f[1] * e], c, (a, b) => [u0 + (u1 - u0) * a + 20, 12, y0 + (y1 - y0) * b + 20]); };
    const sl = (s, u, y, a, h, b, c, m) => { const p = at(s, u, y); slab(box(p[0], p[2]), p, rr(s), a, h, b, c, m); };
    const sign = (s, u, y, e, w, h, cell, k = 1.2) => { const p = at(s, u, y), f = ff(s); K.face(box(p[0], p[2]), [p[0] + f[0] * 0.12 * e, y, p[2] + f[1] * 0.12 * e], [f[0] * e, f[1] * e], w, h, cell, k); };
    const side = (s, e, u, y, w, h, cell, k = 1.1) => { const p = at(s, e * u, y), r = rr(s); K.face(box(p[0], p[2]), p, [-r[0] * e, -r[1] * e], w, h, cell, k); };
    // 段。s0 で y0、s1 で y1
    const stairs = (s0, s1, y0, y1, w, c) => { const N = 30; for (let i = 0; i < N; i++) { const a = lerp(s0, s1, i / N), b = lerp(s0, s1, (i + 1) / N), up = y1 > y0, y = up ? lerp(y0, y1, (i + 1) / N) : lerp(y0, y1, i / N); strip(a, b, [[-w, y], [-w, y]], [[w, y], [w, y]], [0, 1], i % 2 ? c : c.map((x) => x * 0.8)); across(up ? a : b, -w, w, y - Math.abs(y1 - y0) / N, y, up ? -1 : 1, c.map((x) => x * 0.45)); if (i % 2) sl(up ? a + 0.05 : b - 0.05, 0, y + 0.012, w, 0.012, 0.045, [1, 0.70, 0.12], lamp(0.9)); } };
    // 入口へみちびく光の柵
    const funnel = (z, w) => { for (const e of [-1, 1]) for (let s = z.a - WAY.pull; s < z.a; s += 4) { const p = (q) => { const g = X.frame(q); return at(q, e * (e > 0 ? g.R : g.L), 0); }, a = p(s), b = p(s + 4), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; quad(box(a[0], a[2]), [a[0], a[2]], [b[0], b[2]], 0.2, 1.5, [(b[2] - a[2]) / l, 0, -(b[0] - a[0]) / l], [1, 0, 0], (q) => [s + q * 4, 5, 0]); slab(box(a[0], a[2]), [a[0], 0.8, a[2]], [1, 0], 0.09, 0.8, 0.09, [0.16, 0.05, 0.045], PL); } };
    // 緑の矢印。進む方を示す
    const arrow = (s, u, y, e) => { for (const d of [-1, 1]) { const g = M.frame(s), O = box(g.p[0], g.p[2]); K.bar(O, at(s, u, y), at(s, u + d * 0.5, y - 0.5 * e), 0.07, [0.2, 1, 0.5], 2.4); } };
    const EX = K.extra;
    for (const z of this.list()) {
      const { a, b } = z;
      if (z.k === 'under') {
        const w = WAY.half.under, A = a + WAY.step, B = b - WAY.step, D = -WAY.deep, W = [0.46, 0.47, 0.44], F = [0.27, 0.26, 0.245]; funnel(z, w); stairs(a, A, 0, D, w, F); stairs(B, b, D, 0, w, F);
        for (let s = a; s < b; s += 5) { const y0 = X.floor(s), y1 = s + 5 >= b ? 0 : X.floor(s + 5), t = s >= A && s < B ? WAY.lid : 0; for (const e of [-1, 1]) { strip(s, s + 5, [[e * w, y0 - 0.1], [e * w, y1 - 0.1]], [[e * w, t], [e * w, t]], [-e, 0], W, true); strip(s, s + 5, [[e * w * 0.998, y0 + 0.95], [e * w * 0.998, y1 + 0.95]], [[e * w * 0.998, y0 + 1.12], [e * w * 0.998, y1 + 1.12]], [-e, 0], [0.10, 0.34, 0.62], true); }
          if (t) { strip(s, s + 5, [[-w, D], [-w, D]], [[w, D], [w, D]], [0, 1], F); strip(s, s + 5, [[-w, t], [-w, t]], [[w, t], [w, t]], [0, -1], [0.34, 0.34, 0.33]); for (const u of [-1.6, 1.6]) sl(s + 2.5, u, t - 0.03, 0.18, 0.02, 1.3, [0.95, 0.97, 1], lamp(2.6)); sl(s, 0, t - 0.12, w, 0.12, 0.12, [0.20, 0.20, 0.20], PL); const i = (s - A) / 5, e = i & 1 ? 1 : -1; if (i % 3 === 1) side(s + 2.5, e, w - 0.05, D + 1.95, 3.4, 1.7, K.cell.big(2 + (i >> 1 & 1)), 1.0); else if (i % 3 === 0) side(s + 2.5, -e, w - 0.05, D + 2.7, 3.6, 0.9, K.cell.wide((i * 5) % 16), 1.15); }
          else for (const e of [-1, 1]) if (s !== (s < A ? a : -1)) { sl(s + 2.5, e * (w + 0.15), 0.5, 0.15, 0.5, 2.55, [0.38, 0.38, 0.36], lit(0.5)); sl(s + 2.5, e * (w + 0.15), 1.03, 0.18, 0.03, 2.55, [0.35, 0.75, 1], lamp(1.6)); } }
        for (const [s, e] of [[A, -1], [B, 1]]) { across(s, -w, w, WAY.lid, 0, e, W); sign(s, 0, WAY.lid / 2, e, 5.4, 1.35, EX(3), 1.3); sl(s, 0, 0.55, w + 0.3, 0.55, 0.15, [0.38, 0.38, 0.36], lit(0.5)); }
        for (const e of [-1, 1]) sl(a, e * (w + 0.3), 2.2, 0.14, 2.2, 0.14, [0.12, 0.13, 0.15], PL); sl(a, 0, 4.3, w + 0.45, 0.75, 0.12, [0.03, 0.10, 0.26], lit(0.8)); sign(a, 0, 4.3, -1, 5.6, 1.4, EX(0), 1.6); lights.push([...[0, 2].map((i) => at(a - 3, 0, 0)[i]), [0.45, 0.75, 1], 3]);
      } else if (z.k === 'hall') {
        const w = WAY.half.hall, H = 15, W = [0.66, 0.56, 0.42], F = [0.46, 0.42, 0.36]; funnel(z, w);
        for (const [s, e] of [[a, -1], [b, 1]]) { const g = M.frame(s), f = ff(s); for (const [u0, u1, y0, y1] of [[-g.L - 0.5, -w, 0, H], [w, g.R + 0.5, 0, H], [-w, w, WAY.roof, H]]) { const p = at(s, u0, 0), q = at(s, u1, 0); quad(box(p[0], p[2]), [p[0], p[2]], [q[0], q[2]], y0, y1, [f[0] * e, 0, f[1] * e], [z.st || 3, 0, 0], (i) => [40 + u0 + (u1 - u0) * i, 10, H]); }
          sl(s, 0, H + 0.4, (g.L + g.R) / 2 + 0.3, 0.4, 0.4, [0.75, 0.62, 0.45], lit(0.6)); sl(s, 0, WAY.roof + 0.95, w + 0.8, 0.85, 0.25, [0.30, 0.05, 0.07], lit(0.8)); sign(s, 0, WAY.roof + 0.95, e * 2.4, 6.2, 1.55, EX(e < 0 ? 1 : 3), 1.6); for (const d of [-1, 1]) { sl(s, d * (w + 0.1), WAY.roof / 2, 0.14, WAY.roof / 2, 0.22, [1, 0.80, 0.45], lit(1.0)); } lights.push([...[0, 2].map((i) => at(s + e * 4, 0, 0)[i]), [1, 0.72, 0.38], 5]); }
        for (let s = a; s < b; s += 5) { const t = WAY.roof, i = (s - a) / 5; strip(s, s + 5, [[-w, 0.06], [-w, 0.06]], [[w, 0.06], [w, 0.06]], [0, 1], i & 1 ? F : F.map((x) => x * 0.8)); strip(s, s + 5, [[-w, t], [-w, t]], [[w, t], [w, t]], [0, -1], [0.44, 0.40, 0.34]); for (const u of [-3, 0, 3]) sl(s + 2.5, u, t - 0.03, 0.32, 0.03, 0.32, [1, 0.88, 0.62], lamp(4)); sl(s, 0, t - 0.12, w, 0.10, 0.14, [0.8, 0.6, 0.3], lit(0.7));
          for (const e of [-1, 1]) { strip(s, s + 5, [[e * w, 0], [e * w, 0]], [[e * w, t], [e * w, t]], [-e, 0], W, true); sl(s, e * (w - 0.08), t / 2, 0.10, t / 2, 0.16, [0.85, 0.66, 0.36], lit(0.8)); if ((i + (e > 0 ? 1 : 0)) % 2) { side(s + 2.5, e, w - 0.05, 1.55, 3.9, 1.95, K.cell.big(2 + (i & 1)), 0.85); } else { sl(s + 2.5, e * (w - 0.03), 1.5, 0.02, 1.05, 1.9, [1, 0.80, 0.50], lamp(0.75)); for (const y of [0.9, 1.6, 2.2]) { sl(s + 2.5, e * (w - 0.15), y, 0.14, 0.03, 1.85, [0.5, 0.36, 0.2], lit(0.7)); for (let q = -3; q < 4; q++) sl(s + 2.5 + q * 0.5, e * (w - 0.16), y + 0.18, 0.09, 0.10 + 0.05 * (q & 1), 0.13, [[0.75, 0.10, 0.14], [0.10, 0.35, 0.70], [0.80, 0.62, 0.15], [0.15, 0.55, 0.35]][(q + 3 + i) & 3], lit(0.9)); } } side(s + 2.5, e, w - 0.05, 3.35, 3.6, 0.9, K.cell.wide((i * 3 + (e > 0 ? 7 : 0)) % 16), 1.1); } }
      } else if (z.k === 'deck') {
        const w = WAY.half.deck, A = a + WAY.step, H = WAY.high, F = [0.36, 0.37, 0.38], G = z.gaps || []; funnel(z, w); stairs(a, A, 0, H, w, F);
        const run = (s0, s1) => { for (let s = s0; s < s1; s += 4) { const t = Math.min(s1, s + 4), m = (s + t) / 2, h = (t - s) / 2 + 0.02; strip(s, t, [[-w, H], [-w, H]], [[w, H], [w, H]], [0, 1], F); sl(m, 0, H - 0.31, w + 0.15, 0.28, h, [0.14, 0.20, 0.22], lit(0.5)); for (const e of [-1, 1]) { sl(m, e * w, H + 1.1, 0.05, 0.05, h, [0.45, 0.80, 1], lamp(1.5)); sl(m, e * w, H + 0.55, 0.025, 0.42, h, [0.10, 0.16, 0.20], lit(0.55)); sl(s, e * w, H + 0.55, 0.05, 0.55, 0.05, [0.3, 0.33, 0.35], PL); sl(m, e * (w + 0.17), H - 0.3, 0.02, 0.08, h, [1, 0.62, 0.15], lamp(1.8)); } } for (const [s, d] of [[s0, 1], [s1, -1]]) { if (s === A) continue; for (let i = -5; i <= 5; i++) sl(s + d * 0.25, i * 0.5, H + 0.02, 0.17, 0.02, 0.22, [1, 0.72, 0.05], lamp(2.4)); for (const e of [-1, 1]) sl(s, e * w, H + 0.8, 0.09, 0.8, 0.09, [1, 0.45, 0.05], lamp(2.6)); } };
        let s = A; for (const g of G) { run(s, g); s = g + WAY.gap; } run(s, b); for (let q = A + 2; q < b; q += 13) for (const e of [-1, 1]) { const g = M.frame(q), u = Math.min(w - 0.4, (e > 0 ? g.R : g.L) - 0.8); sl(q, e * u, (H - 0.6) / 2, 0.24, (H - 0.6) / 2, 0.24, [0.14, 0.20, 0.22], PL); }
        for (const e of [-1, 1]) for (let i = 0; i < 15; i++) { sl(a + i + 0.5, e * (w + 0.1), H * (i + 0.5) / 15, 0.10, 0.36, 0.52, [0.14, 0.20, 0.22], lit(0.5)); sl(a + i + 0.5, e * w, H * (i + 0.5) / 15 + 1.1, 0.05, 0.20, 0.52, [0.45, 0.80, 1], lamp(0.8)); }
        for (const e of [-1, 1]) sl(a - 0.5, e * (w + 0.3), 2.2, 0.14, 2.2, 0.14, [0.12, 0.13, 0.15], PL); sl(a - 0.5, 0, 4.4, w + 0.5, 0.65, 0.12, [0.03, 0.10, 0.26], lit(0.8)); sign(a - 0.5, 0, 4.4, -1, 5.0, 1.25, EX(2), 1.6); lights.push([...[0, 2].map((i) => at(a - 3, 0, 0)[i]), [0.45, 0.75, 1], 2.4]);
      } else if (z.k === 'lane') {
        // 曲がり角の矢印、頭の上の管と洗濯物、小さな灯り
        for (const [t0, t1, t] of M.pl.turn || []) if (Math.abs(t) > 0.7 && t0 >= a && t1 <= b) { const e = t > 0 ? 1 : -1; for (let i = 0; i < 4; i++) { const s = t0 + 5 + i * 3.2, g = M.frame(s), u = e * ((e > 0 ? g.R : g.L) - 0.14), O = box(g.p[0], g.p[2]); for (const d of [-1, 1]) K.bar(O, at(s + 0.75, u, 1.75), at(s, u, 1.75 + d * 0.62), 0.13, [1, 0.70, 0.08], 2.6); } const p = at(t0 + 8, 0, 0); lights.push([p[0], p[2], [1, 0.62, 0.2], 1.4]); }
        for (let s = a + 6, i = 0; s < b - 4; s += 7.5, i++) { const g = M.frame(s), O = box(g.p[0], g.p[2]), y = 4.3 + (i % 3) * 0.55; if (i % 2) { K.bar(O, at(s, -g.L, y), at(s, g.R, y - 0.1), 0.02, [0.5, 0.5, 0.5], 0.4); for (let q = -3; q < 4; q++) sl(s, q * 0.8, y - 0.42, 0.27, 0.36, 0.02, [[0.75, 0.74, 0.70], [0.55, 0.12, 0.12], [0.15, 0.30, 0.55], [0.72, 0.60, 0.25]][(q + 3 + i) & 3], lit(0.62)); } else { K.tube(O, at(s, -g.L, y + 0.6), at(s, g.R, y + 0.6), 0.16, [0.30, 0.20, 0.14], 0.5, 8); } const e = i & 1 ? 1 : -1, u = e * ((e > 0 ? g.R : g.L) - 0.25); sl(s + 3, u, 2.75, 0.16, 0.12, 0.16, [1, 0.72, 0.36], lamp(4)); const p = at(s + 3, u, 0); lights.push([p[0], p[2], [1, 0.62, 0.28], 1.2]); }
        if (z.k === 'lane') { const g = M.frame(a), p = at(a - 1, 0, 0); lights.push([p[0], p[2], [0.4, 1, 0.55], 1.6]); }
      }
    }
  },
  // 入る時の声。場所ごとの、低い物と高い物の姿
  call: { under: '地下へ!!', hall: '店の中へ!!', deck: '歩道橋へ!!', lane: '路地へ!!' },
  skin: { under: ['ticketRow', 'shutter'], hall: ['caseRow', 'shutter'], deck: ['saw', 'pipeRow'], lane: ['crateRow', 'pipeRow'] },
  block: { under: ['pillar', 0.6], hall: ['stand', 1.05], lane: ['heap', 0.95] },
};
