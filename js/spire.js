'use strict';
// 夜の町の高い塔と、高層の町なみ（js/town.js と js/market.js への追加）
//   静かな町の終わりに塔が1本立つ。はしごと段で外側を回って登り、てっぺんからワイヤーで市場の上を滑り降りる。登らずに通りぬけてもよい
//   塔の段では、歩いているかぎり落ちない。跳べば落ちる
//   塀の外には、灯りのともる高いビルが並ぶ。形だけで、当たりはない
const SPIRE = { step: 1.375, base: 4.125, top: 21, hang: 2.16, end: 3.4, fast: 15, hurt: 9, sky: 62 };
const NONE = [0.85, 0, 0.012];      // れんがの模様を付けない面
Object.assign(Depot, {
  spire: null,
  // (i,k) が塔のマスか
  inSpire(i, k) { const s = this.spire; return !!s && Math.abs(i - s.i) < 2 && Math.abs(k - s.k) < 2; },
  // 市場の手前の家を1軒、塔に建てかえる。N は静かな区画の数
  erect(N, R) {
    this.spire = null; const W = DEPOT.W, H = this.H, m = (i, k) => k * W + i, M = this.market, T = SPIRE, lit = this.beacons.map((b) => [b.i, b.k]);
    const L = this.houses.filter((o) => !o.bz && o.i1 - o.i0 > 1 && o.k1 - o.k0 > 2 && !lit.some(([i, k]) => i >= o.i0 && i <= o.i1 && k >= o.k0 && k <= o.k1)).sort((a, b) => b.k0 - a.k0 || Math.abs(a.i0 - 7) - Math.abs(b.i0 - 7)), o = L[0]; if (!o) return;
    this.houses.splice(this.houses.indexOf(o), 1); this.houses.forEach((h, n) => { h.n = n; }); for (let k = o.k0; k <= o.k1; k++) for (let i = o.i0; i <= o.i1; i++) H[m(i, k)] = 0;
    const ci = o.i0 + 1, ck = o.k0 + 2, ring = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]], h = [4.125, 5.5, 6.875, 8.25, 12.375, 13.75, 15.125, 16.5]; ring.forEach(([a, b], n) => { H[m(ci + a, ck + b)] = h[n]; }); H[m(ci, ck)] = T.top;
    // 降りる所。市場の2つめの広場
    const st = M.street[1]; let e = null; for (const k of [st.k0 + 6, st.k0 + 7, st.k0 + 8]) for (let d = 0; d < 7 && !e; d++) for (const s of [1, -1]) if (!e && st.m + d * s > 1 && st.m + d * s < W - 2 && !H[m(st.m + d * s, k)]) e = [st.m + d * s, k];
    const c = this.at(ci, ck), g = this.at(...(e || [st.m, st.k0 + 6])), a = [c[0], T.top, c[2]], b = [g[0], T.end, g[2]], w = minus(b, a), l = Math.hypot(w[0], w[2]);
    this.spire = { i: ci, k: ck, p: a, ring: ring.map(([x, y], n) => { const q = this.at(ci + x, ck + y); return [q[0], h[n], q[2]]; }), h, a, b, w, l, f: [w[0] / l, 0, w[2] / l], yaw: Math.atan2(-w[0], -w[2]), len: V.len(w) };
    // ワイヤーの下の屋根を、体が通れる高さまで下げる
    for (let q = 0; q <= 1; q += 0.004) for (const s of [-0.8, 0, 0.8]) { const p = plus(plus(a, w, q), [this.spire.f[2], 0, -this.spire.f[0]], s), [i, k] = this.cellOf(p); if (this.inSpire(i, k) || H[m(i, k)] < 2 || H[m(i, k)] === 9) continue; H[m(i, k)] = Math.min(H[m(i, k)], Math.max(2.4, p[1] - 0.7)); }
  },
  // 塔のはしごと灯り。家のはしごのあとで付ける
  rig() {
    const s = this.spire; if (!s) return; this.ladders = this.ladders.filter((l) => !this.inSpire(...this.cellOf(plus(l.p, l.f, 1.3)))); this.ladder(s.i - 1, s.k - 1, 0, -1); this.ladder(s.i + 1, s.k + 1, 0, -1); this.ladder(s.i, s.k, -1, 0); s.foot = this.ladders[this.ladders.length - 3];
    s.ring.forEach((p, n) => { if (n % 2) return; const d = V.norm(minus([s.p[0], 0, s.p[2]], [p[0], 0, p[2]])); this.lamps.push({ p: [p[0], p[1] + 2.4, p[2]], wall: plus([p[0], p[1] + 2.6, p[2]], d, 0.9), c: [4.6, 2.5, 1.0], r: 8, s: n, small: true }); }); this.lamps.push({ p: [s.p[0], s.p[1] + 2.9, s.p[2]], wall: null, c: [1.1, 3.4, 2.0], r: 8, s: 3, small: true, gate: true });
    this.flags.push({ p: [s.p[0], s.p[1] - 0.6, s.p[2] + 1.05], yaw: 0, s: 2, size: 1.9 });
  },
  // 塔の手すり、骨組み、ワイヤー
  trim(S) {
    const s = this.spire, IRON = [0.10, 0.105, 0.115], M = [0.5, 0.45, 0.012], [x, y, z] = s.p; s.ring.forEach((p, n) => { const out = [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([a, b]) => { const [i, k] = this.cellOf(plus(p, [a * 2, 0, b * 2])); return !this.inSpire(i, k); }); for (const [a, b] of out) { if (!n && b === 1) continue; for (const h of [0.5, 0.95]) S.slab(p[0] + a * 0.95, p[1] + h, p[2] + b * 0.95, a ? 0.025 : 0.97, 0.022, b ? 0.025 : 0.97, IRON, M); for (const e of [-0.95, 0.95]) S.slab(p[0] + (a ? a * 0.95 : e), p[1] + 0.49, p[2] + (b ? b * 0.95 : e), 0.035, 0.49, 0.035, IRON, M); } S.slab(p[0], p[1] - 0.10, p[2], 1.05, 0.09, 1.05, [0.13, 0.12, 0.115], NONE); });
    S.slab(x, y - 0.12, z, 1.12, 0.12, 1.12, IRON, M); for (const a of [-1, 1]) for (const b of [-1, 1]) { S.tube([x + a * 1.0, y, z + b * 1.0], [x + a * 0.16, y + 11, z + b * 0.16], 0.06, 0.035, IRON, M, 6); for (let q = 0; q < 5; q++) { const t0 = 0.24 + q * 0.15, t1 = t0 + 0.15, r0 = lerp(1, 0.16, t0), r1 = lerp(1, 0.16, t1); if (a === b) { S.tube([x + a * r0, y + t0 * 11, z + b * r0], [x - a * r1, y + t1 * 11, z + b * r1], 0.02, 0.02, IRON, M, 5); S.tube([x + a * r0, y + t0 * 11, z + b * r0], [x + a * r1, y + t1 * 11, z - b * r1], 0.02, 0.02, IRON, M, 5); } } }
    S.tube([x, y + 10.8, z], [x, y + 15, z], 0.04, 0.02, IRON, M, 6); S.slab(x, y + 2.62, z, 0.92, 0.04, 0.92, IRON, M); for (const a of [-1, 1]) for (const b of [-1, 1]) S.slab(x + a * 1.02, y / 2 + 7, z + b * 1.02, 0.03, y / 2 - 7.2, 0.03, [1.0, 0.12, 0.06], [0.5, 0, 0.9]);
    const h = [0, SPIRE.hang, 0], a = plus(plus(s.a, h), s.f, 0.3), b = plus(plus(s.b, h), s.w, 1.6 / s.len); S.tube(a, b, 0.022, 0.022, [0.32, 0.33, 0.35], [0.3, 0.8, 0.012], 6); for (const e of [-1, 1]) S.tube([b[0] + s.f[2] * e * 0.9, 0, b[2] - s.f[0] * e * 0.9], b, 0.05, 0.05, IRON, M, 7);
  },
  // 塀の外の高いビル
  skyline(S) {
    const R = makeRng(this.seed + 77), len = this.L * 2, far = [], P = [], one = (p, u, w, n, col, mat) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) S.d.push(...p.map((x, i) => x + u[i] * a + w[i] * b), ...n, ...col, ...mat); };
    for (const s of [-1, 1]) for (let z = 14; z > -len - 30; ) { const w = 4 + R() * 4, d = 4 + R() * 3; P.push([s * (19 + d + R() * 5), z - w, d, w, 13 + R() * 14]); if (R() < 0.75) P.push([s * (38 + R() * 14), z - w - 3, 5 + R() * 3, 4 + R() * 3, 26 + R() * 30]); z -= w * 2 + 1 + R() * 5; } for (let x = -26; x < 26; ) { const w = 3.5 + R() * 3.5; P.push([x + w, -len - 14 - R() * 16, w, 4, 18 + R() * 34]); x += w * 2 + 1 + R() * 3; }
    for (const [x, z, w, d, h] of P) {
      const c = [[0.10, 0.10, 0.115], [0.12, 0.10, 0.09], [0.085, 0.095, 0.11]][R() * 3 | 0]; S.slab(x, h / 2, z, w, h / 2, d, c, NONE); const n = z < -len ? 0 : -Math.sign(x), warm = R() < 0.7, gap = 1.7 + R() * 0.5, W = [];
      for (const [side, half] of n ? [[0, d], [1, w]] : [[1, w]]) for (let y = 9.5; y < h - 1; y += gap) for (let q = -half + 0.9; q < half - 0.5; q += 1.5) { if (R() > 0.36) continue; const e = (warm ? [1.0, 0.52, 0.18] : [0.45, 0.70, 0.95]).map((v) => v * (0.5 + R() * 0.7)); if (side) one([x + q, y, z + d + 0.03], [0.42, 0, 0], [0, 0.42, 0], [0, 0, 1], e, LAMP(0.42)); else one([x + n * (w + 0.03), y, z + q], [0, 0, 0.42], [0, 0.42, 0], [n, 0, 0], e, LAMP(0.42)); }
      if (R() < 0.4) { const e = NEON[R() * 6 | 0], y = h * (0.62 + R() * 0.15), l = 2.5 + R() * 3; if (n) for (const q of [-0.5, 0.5]) S.slab(x + n * (w + 0.08), y, z + d * 0.5 + q, 0.05, l, 0.09, e, LAMP(1.1)); else S.slab(x, y, z + d + 0.08, w * 0.7, 0.12, 0.05, e, LAMP(1.1)); }
      S.slab(x, h + 0.6, z, w * 0.3, 0.6, d * 0.3, c, NONE); if (h > 30) { S.slab(x, h + 4, z, 0.08, 3.4, 0.08, c, NONE); far.push([x, h + 7.5, z, R() * 6]); }
    } this.warn = far;
  },
});
{ const shape = Depot.shapeTown; Depot.shapeTown = function () { const S = shape.call(this); if (this.spire) this.trim(S); this.skyline(S); return S; }; }

const PeakOld = {}; for (const k of ['loose', 'able', 'busy', 'tumble', 'foot', 'pose', 'escape', 'tips', 'drawTown', 'step']) PeakOld[k] = Town[k];
Object.assign(Town, {
  wire: null,
  loose() { PeakOld.loose.call(this); this.wire = null; this.brink = null; this.peak = this.seenPeak = false; },
  busy() { return !!this.wire || PeakOld.busy.call(this); },
  onTop() { const s = Depot.spire; return !!s && !this.air && Math.abs(this.y - s.p[1]) < 0.4 && Math.hypot(Player.p[0] - s.p[0], Player.p[2] - s.p[2]) < 1.6; },
  able() { if (this.wire) return ['none', '滑る']; if (this.onTop() && !this.busy()) return ['wire', '滑る']; return PeakOld.able.call(this); },
  tumble(c) { if (!Game.dead && this.able()[0] === 'wire') { this.wire = { s: 0, v: 3, t: 0 }; this.brink = null; Player.v = [0, 0, 0]; Sound.clank(); Sound.whoosh(0.7); Game.sfx('行くぞ!!', 1.3); return; } PeakOld.tumble.call(this, c); },
  foot(dt, c) {
    const P = Player, p = P.p, D = Depot, s = D.spire, G = Game; if (this.wire) {
      const w = this.wire; w.t += dt; w.v = Math.min(SPIRE.fast, w.v + 6.5 * dt); w.s += w.v * dt; const k = Math.min(1, w.s / s.len), q = plus(s.a, s.w, k); p[0] = q[0]; p[1] = this.y = q[1] - Math.min(0.1, w.t); p[2] = q[2]; P.yaw += wrap(s.yaw - P.yaw) * Math.min(1, dt * 3.5) * (c.x ? 0 : 1); P.pitch = damp(P.pitch, -0.22, 2, dt); Gait.lost(this.gait); if ((w.z = (w.z || 0) - dt) < 0) { w.z = 0.07; Sound.burst(0.05 + w.v * 0.004, 2600 + w.v * 90, 1500, 0.09); this.spark(plus(q, [0, SPIRE.hang, 0]), 2, 3); }
      if (k >= 1 || G.dead) { this.wire = null; this.air = true; this.vy = 0; this.fell = this.y; P.v = s.f.map((x) => x * 5); G.score += 600; } return;
    }
    const walk = !this.air && !this.mant && !this.climb && !this.duct && !this.box, y0 = this.y, fell = this.fell, was = this.air, old = this.brink; PeakOld.foot.call(this, dt, c); this.brink = null; if (!s) return;
    // 塔の段では、歩いて落ちない
    if (walk && old && this.air && this.vy <= 0 && y0 > 3.5) { const g = D.ground(p, y0); if (g > y0 - 1.6) { this.air = false; this.vy = 0; this.y = p[1] = g; this.squat = 0.4; Sound.thud(0.2); } else { const n = [p[0], p[2]]; for (const [x, z] of [[n[0], old[1]], [old[0], n[1]], old]) { p[0] = x; p[2] = z; if (D.ground(p, y0) > y0 - 0.1) break; } this.air = false; this.vy = 0; this.y = p[1] = y0; } }
    if (!this.air && !this.busy() && this.y > 3.5 && Math.max(Math.abs(p[0] - s.p[0]), Math.abs(p[2] - s.p[2])) < 3.4) this.brink = [p[0], p[2]];
    if (was && !this.air && !this.mant && !this.climb && fell - this.y > SPIRE.hurt) { this.hurt(22, p); if (!G.dead) G.sfx('高すぎた!', 1.2); }
    if (this.onTop() && !this.peak) { this.peak = true; G.score += 800; G.heal(20); G.sfx('町を見下ろした!! +800', 1.5); Sound.notes([[392, 0.16], [523, 0.16], [784, 0.4]], 0.10, 0.3, 'sine'); }
    if (!this.seenPeak && s.foot && Math.hypot(p[0] - s.foot.p[0], p[2] - s.foot.p[2]) < 13 && this.hot <= 0) { this.seenPeak = true; G.sfx('高い塔だ', 1.2); }
  },
  escape(dt) { if (!this.wire) PeakOld.escape.call(this, dt); },
  pose(t) { const w = this.wire; if (!w) return PeakOld.pose.call(this, t); const s = Depot.spire, p = Player.p, q = Q.mul(Q.yaw(s.yaw), Space.turnTo(0, 0.22 + Math.sin(t * 5) * 0.06, Math.sin(t * 3.1) * 0.09)), pel = [p[0], this.y + 0.98, p[2]], r = [-s.f[2], 0, s.f[0]], at = (x, f) => plus(plus([p[0], this.y + SPIRE.hang - 0.02 - f * s.w[1] / s.l * -1, p[2]], s.f, f), r, x); return { pel, q, L: at(-0.06, 0.16), R: at(0.06, -0.10), legL: [-0.12, -0.70, -0.28 + Math.sin(t * 4) * 0.07], legR: [0.12, -0.78, 0.10 - Math.sin(t * 4) * 0.07], hintL: [-0.8, 0.1, 0.4], hintR: [0.8, 0.1, 0.4], arms: true }; },
  tips() {
    const T = Touch.on, s = Depot.spire, P = Player.p; if (this.wire) return ''; if (this.onTop()) return `<b>塔のてっぺん</b>${T ? '「滑る」' : 'スペース'}でワイヤーにつかまり、市場まで滑り降りる`; const near = s && s.foot && Math.hypot(P[0] - s.foot.p[0], P[2] - s.foot.p[2]) < 13, fight = this.foes.some((e) => e.state === 'fight');
    if (near && !fight && !this.climb && !this.peak && !this.flight) { if (this.y > 3.5 && Depot.inSpire(...Depot.cellOf(P))) return `<b>塔を登れ</b>次の段の前で${T ? '「登る」' : 'スペース'}。歩いているかぎり落ちない`; if (this.y < 1) return '<b>高い塔</b>緑の灯のはしごから登れる。上から市場まで滑り降りられる'; } return PeakOld.tips.call(this);
  },
  drawTown(t, spots, eye) {
    PeakOld.drawTown.call(this, t, spots, eye); const D = Depot, X = Cosmos, s = D.spire; for (const [x, y, z, a] of D.warn || []) if (Math.abs(z - eye[2]) < 110) X.light([x, y, z], 0.9, [2.6, 0.16, 0.06].map((v) => v * (Math.sin(t * 2 + a) > 0.2 ? 1 : 0.08))); if (!s || Math.abs(s.p[2] - eye[2]) > 110) return;
    const on = Math.sin(t * 3) > 0; X.light([s.p[0], s.p[1] + 15.1, s.p[2]], 0.6, [3, 0.18, 0.07].map((v) => v * (on ? 1 : 0.1))); const k = 0.6 + 0.4 * Math.sin(t * 4), g = [0.08, 1.1 * k, 0.45 * k]; if (!this.peak && s.foot) { X.light(plus(s.foot.p, [0, 1.5, 0]), 0.9, [0.02, 0.30 * k, 0.13 * k]); X.light(plus(s.foot.p, [0, s.foot.h + 0.4, 0]), 0.18, g); }
    if (this.y > 15 || this.wire) for (let i = 0; i < 26; i++) { const q = plus(plus(s.a, s.w, i / 26), [0, SPIRE.hang + 0.05, 0]); if (V.len(minus(q, eye)) > 1.2) X.light(q, 0.07, g); }
    if (this.wire) X.light(plus(Player.p, [0, SPIRE.hang + 0.05, 0]), 0.22, [2.4, 1.5, 0.5]);
  },
});
