'use strict';
// 夜の町の終わり、下町の屋根の逃走（js/town.js と js/market.js への追加）
//   市場の奥は行き止まり。積まれた箱から屋根へ上がり、すき間を跳び、洗たく物のロープを伝って、門の前の広場へ降りる
//   ここでは前へたおすと、いつも走る。ゆっくり歩いている間は、屋根のふちで止まる。落ちたら、少し痛いが、落ちる前の屋根へ戻る
//   追っ手（runner）は、主人公が通った跡をそのままたどる。だから、跳ぶ所もロープも同じように越えてくる。ぶら下がったまま片手で撃つ
//   道の上を横切るロープ（zips）からも、敵が滑り降りながら撃ってくる。ロープの敵は、1発当てれば落ちる
const TILE = { late: 0.2, grab: 1.9, deep: 1.7, harm: 14, crack: 0.8, slide: 11, hand: 3.3, cut: 0.56, swing: 0.95, run: 6.3 };
WARDEN.runner = { hp: 3, pt: 200 };
const WASH = ['clothA', 'clothB', 'clothC', 'clothD'];
Object.assign(SHAPES, (() => {
  const M = [0.9, 0, 0.012], W = [0.52, 0.50, 0.45];
  return {
    // 洗たく物。上のはしが y=0、ロープは X の向き
    clothA() { const S = new Shape(); S.slab(0, -0.62, 0, 0.62, 0.62, 0.012, W, M); S.slab(0, -1.10, 0, 0.625, 0.03, 0.015, [0.16, 0.26, 0.42], M); return S; },
    clothB() { const S = new Shape(), C = [0.46, 0.09, 0.06]; S.slab(0, -0.38, 0, 0.25, 0.38, 0.02, C, M); for (const s of [-1, 1]) S.slab(s * 0.36, -0.13, 0, 0.14, 0.12, 0.018, C, M); return S; },
    clothC() { const S = new Shape(), C = [0.09, 0.17, 0.30]; S.slab(0, -0.10, 0, 0.21, 0.10, 0.02, C, M); for (const s of [-1, 1]) S.slab(s * 0.115, -0.50, 0, 0.09, 0.42, 0.018, C, M); return S; },
    clothD() { const S = new Shape(); [[0.50, 0.33, 0.10], W, [0.20, 0.34, 0.22]].forEach((c, i) => S.slab((i - 1) * 0.36, -0.28 - i % 2 * 0.05, 0, 0.15, 0.28 + i % 2 * 0.05, 0.012, c, M)); return S; },
    // ロープ。長さ1、前（-Z）へのびる
    ropeU() { const S = new Shape(); S.tube([0, 0, 0], [0, 0, -1], 0.028, 0.028, [0.40, 0.34, 0.24], M, 6); return S; },
    // もろい瓦屋根。上の面が y=0
    tileBad() { const S = new Shape(), C = [0.33, 0.115, 0.06]; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const d = ((i * 7 + j * 11) % 5) / 5; S.slab(-0.8 + i * 0.4, -0.05 - d * 0.03, -0.75 + j * 0.5, 0.185, 0.035, 0.235, C.map((x) => x * (0.65 + d * 0.6)), M); } S.slab(0, -0.14, 0, 0.98, 0.04, 0.98, [0.05, 0.035, 0.025], M); for (const s of [-1, 1]) S.slab(s * 0.7, -0.26, 0, 0.07, 0.09, 1, [0.12, 0.075, 0.04], M); return S; },
  };
})());

Object.assign(Depot, {
  roofs: null,
  inRoofs(k) { return !!this.roofs && k >= this.roofs.k0 && k <= this.roofs.k1; },
  roofRows: 73,
  // 屋根の区間。k0 から roofRows 行。hs は、道になる屋根の並び
  roofing(R, wave) {
    const W = DEPOT.W, H = this.H, k0 = this.market.k1 + 1, k1 = k0 + this.roofRows - 1, at = (i, k) => k * W + i, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), last = this.market.street[MARKET.n - 1];
    const Z = this.roofs = { k0, k1, foot: null, bits: [], ropes: [], tins: [], awn: [], lines: [], zips: [], calls: [], attics: [], pitch: new Map(), again: 0, low: new Float32Array(this.L).fill(0), mid: new Float32Array(this.L), dry: [] };
    // まず一面を家で埋める。道より低い屋根か、そびえる壁
    for (let k = k0; k <= k1;) { const d = Math.min(ri(3, 5), k1 - k + 1); for (let x = 1; x < W - 1;) { let w = Math.min(ri(3, 4), W - 1 - x); if (W - 1 - x - w === 1) w++; const edge = x < 3 || x + w > W - 3, h = edge && R() < 0.62 ? [9.625, 11, 12.375, 13.75][ri(0, 3)] : 2.75; this.houses.push({ i0: x, i1: x + w - 1, k0: k, k1: k + d - 1, h, hue: 5 + ri(0, 3), n: this.houses.length, bz: true, old: true }); for (let b = k; b < k + d; b++) for (let i = x; i < x + w; i++) H[at(i, b)] = h; x += w; } k += d; }
    let m = clamp(last.m, 4, 12), k = k0, prev = null; const wide = wave > 6 ? 1 : 2, turn = (n) => { const s = R() < 0.5 ? -1 : 1; m = clamp(m + s * n, 4, 12); if (m === 4 || m === 12) m = clamp(m - s, 4, 12); };
    const set = (a, b, i0, i1, h) => { for (let y = a; y <= b; y++) for (let x = Math.max(1, i0); x <= Math.min(W - 2, i1); x++) H[at(x, y)] = h; };
    const row = (a, b, h) => { for (let y = a; y <= b; y++) { Z.low[y] = h; Z.mid[y] = m; } };
    // 屋根1枚。w は中心から左右への広がり
    const roof = (h, d, w = wide, o = {}) => { set(k, k + d - 1, m - w, m + w, h); row(k, k + d - 1, h); const b = { k0: k, k1: k + d - 1, m, w, h, ...o }; Z.bits.push(b); k += d; prev = b; return b; };
    // すき間。道の幅より少し広く、地面まで落ちる
    const gap = (d) => { set(k, k + d - 1, m - wide - 2, m + wide + 2, 0); row(k, k + d - 1, prev.h); k += d; };
    const rope = (kind, d, h) => { const p = prev, a0 = this.at(m, p.k1), y0 = p.h; gap(d); const b0 = this.at(m, k); Z.low.fill(Math.min(h, y0), k - d, k); Z.ropes.push({ kind, a: [a0[0], y0, a0[2] - 0.7], b: [b0[0], h, b0[2] + 0.55], cut: false, k0: k - d, k1: k - 1 }); };
    // 登り口。箱を3段
    Z.foot = [m, k0 - 1]; for (const i of [m - 1, m, m + 1]) { H[at(i, k0 - 1)] = 0; this.stalls.delete(at(i, k0 - 1)); } for (const [n, h] of [[0, 1.375], [1, 2.75], [2, 4.125]]) { set(k, k, m - 1, m + 1, h); row(k, k, 0); k++; }
    // 間の道は、毎回ちがう（js/escape.js）
    roof(5.5, 5); this.pave(Z, R, { roof, gap, turn, rope, set, row, k0, st: { get k() { return k; }, set k(v) { k = v; }, get m() { return m; }, get prev() { return prev; } } }, wave);
    if (R() < 0.5) gap(3); else { Z.mild = true; const h = 5.5; set(k, k + 4, m - 4, m + 4, 0); row(k, k + 4, h); set(k + 1, k + 2, m - 1, m + 1, h); Z.awn.push({ k: k + 1, m, h, hit: 9 }); k += 4; }
    roof(5.5, 4); set(k, k, m - 1, m + 1, 2.75); row(k, k, 0); Z.bits.push({ k0: k, k1: k, m, w: 1, h: 2.75, tent: true }); k++;
    for (; k <= k1; k++) { set(k, k, 1, W - 2, 0); row(k, k, 0); } for (const o of this.houses) if (o.old && o.k0 > prev.k1) o.h = 0;
    // 目印と灯り。窓からもれる、暖かい光
    for (const b of Z.bits) { if (b.tent) continue; const p = this.at(b.m, b.k0), e = this.at(b.m, b.k1), s = R() < 0.5 ? -1 : 1; if (b.attic) { this.lamps.push({ p: [p[0] + s * 1.2, b.h + 2.7, (p[2] + e[2]) / 2], wall: null, c: [3.0, 1.5, 0.55], r: 8, s: R() * 9, small: true, flick: R() < 0.3 }); continue; } this.lamps.push({ p: [p[0] + s * (b.w * 2 + 0.6), b.h + 2.2, (p[2] + e[2]) / 2], wall: null, c: [4.4, 2.4, 0.95], r: 11, s: R() * 9, small: true, flick: R() < 0.1 }); }
    { const p = this.at(...Z.foot); this.lamps.push({ p: [p[0], 2.6, p[2] - 0.6], wall: null, c: [0.9, 3.4, 1.7], r: 7, s: 1, small: true }); }
    // 道の上を横切る、敵のロープ。わきの壁か柱から、反対がわへ下がる
    const open = Z.bits.filter((b, n) => n && !b.tent && !b.attic && !b.high && !Z.attics.some((a) => a.k0 <= b.k1 + 3 && a.k1 >= b.k0 - 3)), pick = [0.1, 0.55, 0.85].slice(...(this.alley === 'rope' ? [0, wave > 2 ? 3 : 2] : [1, wave > 2 ? 2 : 1])).map((u) => open[Math.floor(u * open.length)]);
    { const S = Z.bits.filter((b) => !b.tent && !b.tin && !b.slope && !b.attic && !b.high), b = S[Math.max(1, Math.round(S.length * 0.6))] || S[S.length - 1]; Z.again = b.k0 - 1; }
    for (const b of new Set(pick)) {
      if (!b) continue; const sd = R() < 0.5 ? -1 : 1, c = (b.k0 + b.k1) >> 1, end = (q, y, h) => { let i = b.m; while (i + q > 0 && i + q < W - 1 && H[at(i, y)] < h - 2.3) i += q; const e = this.at(i, y); return { p: [e[0], h - SPIRE.hang, e[2]], base: H[at(i, y)] < h ? H[at(i, y)] : null }; };
      const a = end(sd, c + 2, b.h + 6.6), z = end(-sd, c - 1, b.h + 4.6), d = minus(z.p, a.p), l = Math.hypot(d[0], d[2]); Z.zips.push({ kind: 'slide', a: a.p, b: z.p, L: V.len(d), f: [d[0] / l, 0, d[2] / l], yaw: Math.atan2(-d[0], -d[2]), posts: [a, z], k: c, x: this.at(b.m, 0)[0], done: false });
    }
    // 高い所に渡した、かざりの洗たく物
    for (let y = k0 + 1; y < prev.k0; y += ri(3, 5)) { if (Z.ropes.some((r) => y >= r.k0 - 1 && y <= r.k1 + 1) || Z.zips.some((z) => Math.abs(z.k - y) < 4) || Z.attics.some((a) => y >= a.k0 - 1 && y <= a.k1 + 1)) continue; const a = this.at(1, y), b = this.at(W - 2, y), h = Math.max(Z.low[y], 4) + (Z.bits.some((b) => b.slope && y >= b.k0 && y <= b.k1) ? 6.6 : 4.6) + R() * 1.4; Z.lines.push({ a: [a[0], h, a[2]], b: [b[0], h + (R() - 0.5), b[2]], n: ri(9, 13), s: ri(0, 9) }); }
    // 逃走用のロープに干した物
    Z.ropes.forEach((r, n) => { const L = V.len(minus(r.b, r.a)); r.L = L; r.n = n; const d = minus(r.b, r.a), l = Math.hypot(d[0], d[2]); r.f = [d[0] / l, 0, d[2] / l]; r.yaw = Math.atan2(-d[0], -d[2]); for (let s = 1.7, i = 0; s < L - 1.2; s += 1.25, i++) Z.dry.push({ r, s, k: (i * 3 + n) % 4, off: false, p: null, v: null, t: 0, z: R() * 6 }); });
  },
  // ロープの上で、足が来る所
  ropeAt(r, s, sag = 0.45) { const u = clamp(s / r.L, 0, 1), p = plus(r.a, minus(r.b, r.a), u); p[1] -= sag * 4 * u * (1 - u); return p; },
});
{ const shape = Depot.shapeTown; Depot.shapeTown = function () {
  const Z = this.roofs; if (!Z) return shape.call(this); const W = DEPOT.W, keep = Z.tins.map((c) => this.H[c.k * W + c.i]); Z.tins.forEach((c) => { this.H[c.k * W + c.i] = 0; }); const S = shape.call(this); Z.tins.forEach((c, n) => { this.H[c.k * W + c.i] = keep[n]; }); const from = S.d.length; this.tileWork(S); this.plain(S, from); return S;
}; }
Object.assign(Depot, {
  // 瓦、ふちの目印、ロープの柱、煙突、鉢植え、天幕
  tileWork(S) {
    const Z = this.roofs, R = makeRng(this.seed + 57), W = DEPOT.W, M = [0.9, 0, 0], T = [0.34, 0.12, 0.06], Y = [0.85, 0.55, 0.05], IRON = [0.10, 0.10, 0.11];
    for (let k = Z.k0; k <= Z.k1; k++) for (let i = 1; i < W - 1; i++) { const h = this.H[k * W + i]; if (h < 2 || Z.tins.some((c) => c.i === i && c.k === k)) continue; const c = this.at(i, k); if (Z.bits.some((b) => b.tent && k === b.k0 && Math.abs(i - b.m) <= 1)) continue; if (Z.pitch.has(k * W + i)) continue; { const a = Z.attics.find((a) => k >= a.k0 && k <= a.k1 && Math.abs(i - a.m) <= a.w + 1); if (a) { if (Math.abs(i - a.m) <= a.w) for (let j = 0; j < 4; j++) S.slab(c[0] - 0.75 + j * 0.5, h - 0.01, c[2], 0.235, 0.022, 0.99, [0.21, 0.13, 0.075].map((x, n, A) => x * (A.g = A.g || 0.65 + R() * 0.5)), M); continue; } } if (k < Z.k0 + 3 && Math.abs(i - Z.bits[0].m) <= 1) { S.slab(c[0], h - 0.04, c[2], 0.99, 0.045, 0.99, [0.20, 0.12, 0.06], M); continue; } const g = 0.75 + R() * 0.4; for (let j = 0; j < 5; j++) S.slab(c[0] - 0.8 + j * 0.4, h + 0.005, c[2], 0.165, 0.022, 0.99, T.map((x) => x * g * (0.85 + R() * 0.3)), M); }
    // 走る先の屋根のふち
    this.tileSlopes(S, R);
    for (const b of Z.bits) { if (b.tent || b.slope) continue; const a = this.at(b.m, b.k0), e = this.at(b.m, b.k1), w = b.w * 2 + 1; for (const z of [a[2] + 0.94, e[2] - 0.94]) for (let j = 0; j < w; j++) if (j % 2 === 0) S.slab(a[0] - w + 1 + j * 2, b.h + 0.035, z, 0.62, 0.02, 0.055, Y, [0.6, 0, 0.35]); if (b.tin || b.attic) continue;
      // 煙突と鉢植え。道のわき
      const s = R() < 0.5 ? -1 : 1, x = a[0] + s * (b.w * 2 + 0.72), z = lerp(a[2], e[2], 0.35 + R() * 0.3); S.slab(x, b.h + 0.55, z, 0.24, 0.55, 0.30, [0.25, 0.15, 0.10], M); S.slab(x, b.h + 1.14, z, 0.30, 0.05, 0.36, [0.15, 0.09, 0.06], M); for (let j = 0; j < 3; j++) { const q = [a[0] - s * (b.w * 2 + 0.72), z + 0.9 - j * 0.6]; S.tower(q[0], q[1], [[b.h, 0.11], [b.h + 0.24, 0.16]], T, M, 8); S.tower(q[0], q[1], [[b.h + 0.22, 0.08], [b.h + 0.42, 0.22], [b.h + 0.62, 0.05]], j % 2 ? [0.40, 0.05, 0.06] : [0.07, 0.16, 0.05], M, 7); } }
    for (const r of Z.ropes) for (const [p, s] of [[r.a, 1], [r.b, -1]]) { const q = plus(p, r.f, s * -0.25), g = [-r.f[2], 0, r.f[0]]; for (const e of [-1, 1]) S.tube(plus(plus(q, g, e * 0.75), [0, 0, 0]), plus(q, [0, SPIRE.hang + 0.04, 0]), 0.05, 0.05, IRON, [0.5, 0.45, 0.012], 7); S.slab(q[0], q[1] + SPIRE.hang + 0.08, q[2], 0.16, 0.10, 0.16, Y, [0.6, 0, 0.5]); }
    // 敵のロープと、その柱
    for (const r of Z.zips) { const h = [0, SPIRE.hang, 0]; for (let i = 0; i < 12; i++) S.tube(plus(this.ropeAt(r, r.L * i / 12), h), plus(this.ropeAt(r, r.L * (i + 1) / 12), h), 0.022, 0.022, [0.10, 0.09, 0.08], M, 5); for (const q of r.posts) { const y = q.p[1] + SPIRE.hang; if (q.base !== null) S.tube([q.p[0], q.base, q.p[2]], [q.p[0], y + 0.15, q.p[2]], 0.07, 0.05, IRON, [0.5, 0.45, 0.012], 7); S.slab(q.p[0], y, q.p[2], 0.12, 0.12, 0.12, [0.5, 0.10, 0.04], [0.6, 0, 0.5]); } }
    // 天幕
    { const b = Z.bits.find((b) => b.tent), z = this.at(b.m, b.k0)[2]; for (let j = 0; j < 9; j++) { const x = this.at(b.m, b.k0)[0] - 2.64 + j * 0.66, c = j % 2 ? [0.46, 0.42, 0.34] : [0.42, 0.05, 0.04]; S.slab(x, b.h + 0.02, z, 0.33, 0.03, 1.02, c, M); S.slab(x, b.h - 0.2, z - 1.02, 0.33, 0.2, 0.02, c, M); } }
    // 高い所の洗たく物
    const C = [[0.50, 0.48, 0.43], [0.10, 0.20, 0.33], [0.42, 0.09, 0.07], [0.40, 0.30, 0.10], [0.14, 0.26, 0.17]]; for (const l of Z.lines) { const at = (t) => plus(plus(l.a, minus(l.b, l.a), t), [0, -Math.sin(t * Math.PI) * 0.9, 0]); for (let i = 0; i < 16; i++) S.tube(at(i / 16), at((i + 1) / 16), 0.012, 0.012, [0.05, 0.045, 0.04], M, 4); for (let i = 1; i < l.n; i++) { const p = at(i / l.n), c = C[(i + l.s) % 5], w = 0.25 + R() * 0.45, h = 0.35 + R() * 0.35; S.slab(p[0], p[1] - h, p[2], w, h, 0.012, c, M); } }
  },
});

const TileOld = {}; for (const k of ['loose', 'begin', 'able', 'busy', 'tumble', 'foot', 'pose', 'escape', 'tips', 'drawTown', 'step', 'think', 'guard', 'ledge', 'route', 'goal', 'street', 'aim', 'hitFoe']) TileOld[k] = Town[k];
Object.assign(Town, {
  loose() { TileOld.loose.call(this); this.unrope(); },
  unrope() { this.line = null; this.late = 0; this.rail = null; },
  begin() { this.crumb = []; this.crumbL = 0; this.safe = null; this.top3 = 0; this.woke = 0; this.leapt = false; this.unrope(); TileOld.begin.call(this); },
  busy() { return !!this.line || TileOld.busy.call(this); },
  // 足もとのふちから届く、ロープのはし
  near4(r) { const p = Player.p, w = minus(p, r.a), f = w[0] * r.f[0] + w[2] * r.f[2], s = w[0] * -r.f[2] + w[2] * r.f[0]; return !r.cut && f > -1.9 && f < 1.3 && Math.abs(s) < (f > 0.2 ? 2.6 : 1.5) && Math.abs(this.y - r.a[1]) < 1.5; },
  able() {
    if (this.line) return this.line.sw != null ? ['none', 'つかまる'] : ['none', 'ロープ']; if (this.aloft && !TileOld.busy.call(this)) { const r = Depot.roofs.ropes.find((r) => this.near4(r)); if (r && V.dot(this.dir(Player.yaw), r.f) > 0.2) return ['rope', 'つかまる', r]; } return TileOld.able.call(this);
  },
  tumble(c) {
    if (Game.dead) return; const a = this.able(); if (a[0] === 'rope') { this.hang(a[2]); return; } if (this.line) return;
    // ふちを走りぬけた直後でも、跳べる
    if (this.air && this.late > 0 && this.aloft && !TileOld.busy.call(this)) { this.late = 0; this.vy = CLIMB.jump; this.fell = this.y; Sound.whoosh(0.2); return; } TileOld.tumble.call(this, c);
  },
  ledge(H, reach) { return TileOld.ledge.call(this, H, reach === CLIMB.grab && this.aloft ? TILE.grab : reach); },
  hang(r) {
    const P = Player, w = minus(P.p, r.a); this.line = { r, s: clamp(w[0] * r.f[0] + w[2] * r.f[2], 0.2, 1.4), v: r.kind === 'slide' ? 4 : 1, t: 0, from: [P.p[0], this.y, P.p[2]], sw: null, told: false }; this.air = false; this.vy = 0; P.v = [0, 0, 0]; Sound.clank(); Sound.whoosh(0.4); Game.sfx(r.kind === 'slide' ? '滑れ!!' : '渡れ!!', 1.2);
  },
  // ロープの上の動き
  haul(dt, c) {
    const P = Player, l = this.line, r = l.r, G = Game, Z = Depot.roofs; l.t += dt; Gait.lost(this.gait); P.v = [0, 0, 0]; if (G.dead) { this.line = null; this.air = true; this.vy = 0; this.fell = this.y; return; }
    P.yaw += wrap(r.yaw - P.yaw) * Math.min(1, dt * 4) * (c.x ? 0 : 1); if (l.sw != null) {      // 切れたロープにつかまり、向かいの壁へ振られる
      const was = l.sw; l.sw += dt / TILE.swing; const u = Math.min(1, l.sw), a = lerp(l.a0, 1.42, u * u * (1.6 - 0.6 * u)), B = plus(r.b, [0, SPIRE.hang, 0]), h = plus(plus(B, r.f, -Math.cos(a) * l.R), [0, -Math.sin(a) * l.R, 0]); P.p[0] = h[0]; P.p[2] = h[2]; this.y = P.p[1] = h[1] - SPIRE.hang; if (was < 0.5 && l.sw >= 0.5) Sound.whoosh(0.8);
      if (u >= 1) { const [i, k] = Depot.cellOf(plus(r.b, r.f, 0.2)), f = [0, 0, -1], z = Depot.at(i, k)[2] + 1; this.climb = { p: [P.p[0], this.y, z + 0.30], f, h: r.b[1], g: this.y - 0.02, yaw: 0, rope: r }; this.rung = 0; this.line = null; Sound.thud(0.7); G.addShake(0.45); this.spark([P.p[0], this.y + 1, z], 10, 4); G.sfx('登れ!!', 1.3); } return;
    }
    if (r.kind === 'slide') l.v = Math.min(TILE.slide, l.v + 8 * dt); else l.v = damp(l.v, c.f > 0.1 ? TILE.hand * (0.4 + 0.6 * c.f) * (1 + 0.28 * Math.sin(l.s * 5)) : c.f < -0.1 ? -1.6 : 0, 8, dt); l.s = Math.max(0.2, l.s + l.v * dt);
    const p = Depot.ropeAt(r, l.s), k = Math.min(1, l.t / 0.22); P.p[0] = lerp(l.from[0], p[0], k); P.p[2] = lerp(l.from[2], p[2], k); this.y = P.p[1] = lerp(l.from[1], p[1], k); if ((l.z = (l.z || 0) - Math.abs(l.v) * dt) < 0) { l.z = r.kind === 'slide' ? 0.5 : 0.62; if (r.kind === 'slide') Sound.burst(0.09, 2400, 1300, 0.09); else { Sound.tone(0.05, 240, 170, 0.09, 'triangle'); Sound.burst(0.05, 900, 400, 0.06, 'lowpass'); } }
    for (const d of Z.dry) if (d.r === r && !d.off && Math.abs(d.s - l.s) < 0.55) this.shed(d, l.v);
    if (r.kind === 'hand') { if (!l.told && l.s > r.L * 0.3) { l.told = true; Sound.tone(0.2, 190, 150, 0.25, 'sawtooth'); G.addShake(0.2); G.sfx('ロープを切る気だ! 急げ!!', 1.2); } if (l.s > r.L * TILE.cut) { r.cut = true; l.sw = 0; const B = plus(r.b, [0, SPIRE.hang, 0]), h = plus([P.p[0], this.y, P.p[2]], [0, SPIRE.hang, 0]), w = minus(B, h), f = Math.hypot(w[0], w[2]); l.R = V.len(w); l.a0 = Math.atan2(w[1], f); Sound.burst(0.4, 1800, 300, 0.12); Sound.clank(); G.addShake(0.5); G.sfx('切られた!!', 1.7); for (const d of Z.dry) if (d.r === r && !d.off) this.shed(d, 2); } }
    if (l.s >= r.L - 0.15) { this.line = null; this.y = P.p[1] = r.b[1]; this.air = false; this.vy = 0; P.p[0] = r.b[0]; P.p[2] = r.b[2]; P.v = r.f.map((x) => x * Math.min(6, Math.abs(l.v))); this.squat = 0.5; Sound.thud(0.3); G.score += 300; }
  },
  shed(d, v) { d.off = true; d.p = plus(Depot.ropeAt(d.r, d.s), [0, SPIRE.hang, 0]); d.v = [(Math.random() - 0.5) * 2 + d.r.f[0] * v * 0.5, 1.2 + Math.random(), d.r.f[2] * v * 0.5 + (Math.random() - 0.5)]; d.t = 0; Sound.burst(0.10, 1300, 500, 0.16, 'lowpass'); },
  foot(dt, c) {
    if (this.line) { this.haul(dt, c); return; } const P = Player, p = P.p, D = Depot, Z = D.roofs, before = [p[0], p[2]], on = Z && this.aloft && !this.box; if (!on) { TileOld.foot.call(this, dt, c); return; }
    const walk = !this.air && !TileOld.busy.call(this), old = this.rim, y0 = this.y; this.late = Math.max(0, this.late - dt); TileOld.foot.call(this, dt, c); this.rim = null; if (this.wire) return;
    if (walk && this.air && this.vy <= 0) { const r = Z.ropes.find((r) => this.near4(r)); if (r && !Game.dead) { this.hang(r); return; }      // ふちまで走れば、自分からロープにつかまる
      if (this.speed < 4.6 && old) { p[0] = old[0]; p[2] = old[1]; if (D.ground(p, y0) > y0 - 0.1) { this.air = false; this.vy = 0; this.y = p[1] = y0; } } else this.late = TILE.late; }
    const [i, k] = D.cellOf(p); if (!this.air && !this.busy()) {
      this.rim = [p[0], p[2]]; const t = Z.tins.find((t) => t.i === i && t.k === k && !t.gone); if (t && t.t < 0) { t.t = 0; Sound.burst(0.14, 1500, 600, 0.12); if (!this.cracked) { this.cracked = true; Game.sfx('屋根が崩れる! 止まるな!!', 1.3); } }
      if (!t && Z.low[k] > 0 && Math.abs(this.y - Z.low[k]) < (Z.pitch.has(k * DEPOT.W + i) ? 4 : 0.3)) this.safe = { p: [p[0], this.y, p[2]], n: this.crumbL, k };
      if (Z.bits.some((b) => b.tent && b.k0 === k) && Math.abs(this.y - 2.75) < 0.1) { this.air = true; this.vy = 5.2; this.fell = this.y; Sound.tone(0.12, 130, 260, 0.2, 'triangle'); Game.sfx('ぼよん!', 1.1); }
    }
    // 棟の坂では、少しずつ下へすべる
    if (!this.air && !this.busy()) { const b = Z.pitch.get(k * DEPOT.W + i); if (b && b.slope === 'x') { const d = p[0] - D.at(b.m, 0)[0]; if (Math.abs(d) > 0.5) p[0] += Math.sign(d) * EAVE.slip * dt; } }
    // 道より低い所へ落ちた
    if (this.safe && !Game.dead && this.y < Z.low[k] - TILE.deep && !this.climb && !this.mant) this.plunge();
  },
  plunge() {
    const G = Game, s = this.safe, Z = Depot.roofs; G.inv = 0; this.hurt(TILE.harm, Player.p); if (G.dead) return; G.inv = 1.6; Object.assign(this, { fade: 1, air: false, vy: 0, late: 0, cam: null, gait: {} }); Player.p = s.p.slice(); this.y = s.p[1]; Player.v = [0, 0, 0]; Player.yaw = 0; G.sfx('落ちた! もう一度', 1.2); Sound.thud(0.8);
    for (const t of Z.tins) if (t.gone || t.t >= 0) { Object.assign(t, { t: -1, gone: false, v: 0, y: 0 }); Depot.H[t.k * DEPOT.W + t.i] = t.h; Depot.gridDirty = true; } for (const r of Z.ropes) if (r.k0 > s.k) { r.cut = false; for (const d of Z.dry) if (d.r === r) d.off = false; }
    this.crumb = this.crumb.filter((q) => q.n <= s.n); this.crumbL = s.n; let i = 0; this.foes = this.foes.filter((e) => !e.zip && !(e.roof && e.fall)); for (const z of Z.zips) if (z.k > s.k + 2) z.done = false; for (const e of this.foes) if (e.roof) { e.n = Math.max(0, Math.min(e.n, s.n - 10 - i++ * 2.5)); e.hold = 1.4; e.windup = e.hit = e.lift = 0; e.fall = 0; }
  },
  step(dt, c) {
    const Z = Depot.roofs; if (Z && this.aloft && this.y > 1 && c.f > 0.6) this.burst = Math.max(this.burst, 0.1); TileOld.step.call(this, dt, c); if (!Z) return; if (this.run === null && this.come === null) this.fade = Math.max(0, (this.fade || 0) - dt * 2.2);
    const P = Player, k = -P.p[2] / 2, up = this.aloft && this.y > 1;
    for (const d of Z.dry) if (d.off && d.t < 6) { d.t += dt; d.v = [damp(d.v[0], Math.sin(d.t * 3 + d.z) * 0.8, 1.5, dt), damp(d.v[1], -1.5, 2, dt), damp(d.v[2], 0, 1.2, dt)]; d.p = plus(d.p, d.v, dt); }
    for (const t of Z.tins) { if (t.t < 0) continue; t.t += dt; if (!t.gone && t.t > TILE.crack) { t.gone = true; Depot.clearCell(t.i, t.k); Sound.burst(0.3, 900, 160, 0.35, 'lowpass'); Sound.thud(0.25); } if (t.gone && t.y > -14) { t.v += 15 * dt; t.y -= t.v * dt; } }
    if (this.clear || Game.dead) return; if (!this.top3 && k > Z.k0 - 5) { this.top3 = 1; Deck.mark('alley', Depot.alley); if (!this.flight) this.hunted(); Game.sfx('行き止まりだ! 屋根へ上がれ!!', 1.5); }
    if (this.aloft && (up || this.crumb.length)) this.trail4(); if (this.top3 === 1 && k > Z.k0 + 5) { this.top3 = 2; this.muster(2 + (Game.wave > 5 ? 1 : 0), 0); Game.sfx('屋根まで追ってきた!!', 1.4); }
    if (up) { this.raid = true; this.pipT = 5; this.blower = null; this.flight = Math.max(this.flight, 0.01); if (this.top3 > 1) this.foes = this.foes.filter((e) => e.roof || Math.hypot(e.p[0] - P.p[0], e.p[2] - P.p[2]) < 12); }
    if (up && this.top3 > 1) for (const z of Z.zips) if (!z.done && k > z.k - 9 && k < z.k - 2) { z.done = true; this.swoop(z); }
    for (const q of Z.calls) if (up && !q.done && k > q.k) { q.done = true; if (k < q.k + 4) Game.sfx(q.t, 1.3); }
    const far = Z.again && k > Z.again + 3; if (far && this.woke < 1 && this.y > 5) { this.woke = 1; this.muster(1 + (Game.wave > 3 ? 1 : 0), (this.crumb.find((q) => q.p[2] < -2 * (Z.again + 1.4) && !q.sw && !q.air) || { n: this.crumbL }).n); Game.sfx('まだ来るぞ!!', 1.3); } const Q = Z.bits.filter((b) => !b.tent).pop(); if (!this.leapt && this.y > 5 && k > Q.k0 - 6 && k < Q.k0 - 3) { this.leapt = true; Game.sfx('大きいぞ! 思いきり跳べ!!', 1.4); }
  },
  // 通った跡を残す
  trail4() {
    const P = Player.p, q = [P[0], this.y, P[2]], l = this.crumb[this.crumb.length - 1], d = l ? V.len(minus(q, l.p)) : 1; if (d < 0.25) return; if (l) this.crumbL += d; const L = this.line, c = this.climb; this.crumb.push({ p: q, n: this.crumbL, air: this.air || !!this.mant, r: L ? L.r : c && c.rope || null, sw: !!(L && L.sw != null || c && c.rope) });
  },
  chase4() { return this.foes.filter((o) => o.roof && !o.zip && !o.fall && o.hp > 0).length; },
  muster(n, from) { n = Math.min(n, (Game.wave > 5 ? 4 : 3) - this.chase4()); for (let i = 0; i < n; i++) { const e = { kind: 'runner', roof: true, hp: 2 + (Game.wave >> 2), max: 3, r: 0.48, size: 1, p: [0, 0, 0], v: [0, 0, 0], yaw: 0, state: 'fight', note: 1, wait: 0, cool: 1.5 + i, windup: 0, shots: 0, flash: 0, stun: 0, stride: 0, seed: Math.random() * 9, t: 0, lostT: 0, last: Player.p.slice(), hold: 0.25 + i * 0.8, n: from, hit: 0, fall: 0, room: Depot.rooms[Depot.rooms.length - 1], rank: i }; const q = this.spot4(from); if (q) e.p = q.p.slice(); this.foes.push(e); } },
  // 横のロープから、撃ちながら滑ってくる
  swoop(r) {
    const n = 1 + (Game.wave > 7 ? 1 : 0); for (let i = 0; i < n; i++) this.foes.push({ kind: 'runner', roof: true, zip: { r, s: 0.6 }, hang: r, hp: 2, max: 3, r: 0.48, size: 1, p: Depot.ropeAt(r, 0.6), v: [0, 0, 0], yaw: r.yaw, state: 'fight', note: 1, wait: 0, cool: 0.35, windup: 0, shots: 0, flash: 0, stun: 0, stride: 0, seed: Math.random() * 9, t: 0, lostT: 0, last: Player.p.slice(), hold: i * 0.9, hit: 0, fall: 0, room: Depot.rooms[Depot.rooms.length - 1], rank: 5 + i });
    Sound.whoosh(0.5); Sound.tone(0.10, 900, 420, 0.5, 'sawtooth'); Game.sfx('上だ! ロープで来るぞ!!', 1.4);
  },
  glide(e, dt) {
    const z = e.zip, r = z.r, P = Player, was = e.p.slice(); z.s += 5.2 * dt; e.p = Depot.ropeAt(r, z.s); e.v = e.p.map((x, i) => (x - was[i]) / dt); if ((e.z = (e.z || 0) - dt) < 0) { e.z = 0.11; const h = this.heard(e.p); Sound.burst(0.07 * h.near, 2400, 1300, 0.08); }
    // 主人公が下を通りすぎていたら、飛び降りて追っ手に加わる
    if (!z.past && Math.abs(e.p[0] - r.x) < 0.6) { z.past = true; const on = this.chase4(); let b = null, m = 3; for (const q of this.crumb) { const d = Math.hypot(q.p[0] - e.p[0], q.p[2] - e.p[2]); if (d < m && !q.air && !q.r) { m = d; b = q; } } if (b && this.crumbL - b.n > 5 && on < 2 + (Game.wave > 5 ? 1 : 0)) { e.zip = null; e.hang = null; e.n = b.n; e.lift = Math.max(0.1, e.p[1] - b.p[1]); e.liftV = 0; e.windup = 0; e.cool = 1.2; return; } }
    if (z.s > r.L - 0.8) e.hp = -999;
  },
  // ロープから落とす
  drop4(e) { e.fall = 1; e.fallV = 0; e.hang = e.zip = null; e.windup = 0; Sound.shout(this.heard(e.p).near, this.heard(e.p).pan, true); Game.sfx('ロープから落とした!! +200', 1.4); },
  hitFoe(e, n, d, punch) {
    if (e.fall && e.roof) return; if (e.roof && (e.hang || e.zip)) { e.flash = 0.12; this.spark(this.mid(e), 8, 5); Sound.clank(); this.drop4(e); return; } TileOld.hitFoe.call(this, e, n, d, punch);
  },
  // 屋根の上では、敵のいる高さをねらう
  aim() {
    TileOld.aim.call(this); if (!this.armed || !this.aloft || this.y < 1 || this.target && this.target.eye) return; const P = Player.p, d = this.dir(Player.yaw); let best = null, m = Touch.on ? 0.55 : 0.40;
    for (const e of this.foes) { if (e.fall || e.hold > 0 || !(e.hp > 0)) continue; const w = minus(e.p, P), l = Math.hypot(w[0], w[2]); if (l > 30 || l < 0.2) continue; const a = Math.acos(clamp((w[0] * d[0] + w[2] * d[2]) / l, -1, 1)) + l * 0.006 - (e === this.lock4 ? 0.06 : 0); if (a < m && Depot.sees(P, e.p, this.y + 1.55, e.p[1] + 1.3)) { m = a; best = e; } }
    this.lock4 = best; if (best) this.target = best; else if (this.target && this.target.kind) this.target = null;
  },
  // 跡の、n メートルの所
  spot4(n) { const C = this.crumb; if (!C.length) return null; let a = 0, b = C.length - 1; if (n >= C[b].n) return C[b]; while (b - a > 1) { const m = a + b >> 1; if (C[m].n <= n) a = m; else b = m; } const A = C[a], B = C[b], u = clamp((n - A.n) / (B.n - A.n || 1), 0, 1); return { p: A.p.map((x, i) => lerp(x, B.p[i], u)), air: A.air || B.air, r: A.r || B.r, sw: A.sw || B.sw, d: minus(B.p, A.p) }; },
  think(e, dt) {
    if (!e.roof) { TileOld.think.call(this, e, dt); return; } const P = Player, G = Game, n = G.wave; e.t += dt; e.flash -= dt; e.cool -= dt; e.stun -= dt; e.lostT = 0; if (e.hold > 0) { e.hold -= dt; return; } const was = e.p.slice(), w = minus(P.p, e.p), l = Math.hypot(w[0], w[2]);
    if (e.fall) { e.fallV = (e.fallV || 0) + 17 * dt; e.p[1] -= e.fallV * dt; const g = Math.max(0.1, Depot.over(e.p)); if (e.p[1] < g + 0.1) { e.p[1] = g; this.bodies.push({ ...e, p: e.p.slice(), t: 0, fall: [Math.sin(e.yaw), 0, Math.cos(e.yaw)] }); e.hp = -999; G.score += 200; G.kills++; Sound.thud(0.5 * this.heard(e.p).near); } return; }
    if (e.lift > 0) { e.liftV += 17 * dt; e.lift -= e.liftV * dt; const q = this.spot4(e.n); e.p = plus(q.p, [0, Math.max(0, e.lift), 0]); if (e.lift <= 0) { e.lift = 0; e.stun = 0.35; Sound.thud(0.4 * this.heard(e.p).near); } return; }
    if (e.zip) { this.glide(e, dt); if (!e.zip || e.hp < 0) return; const to = Math.atan2(-w[0], -w[2]); e.yaw += clamp(wrap(to - e.yaw), -8 * dt, 8 * dt); this.pick(e, dt, l); return; }
    // 先を行く仲間とは、間をあける
    let gap = this.crumbL - e.n, room = 1e9; for (const o of this.foes) if (o !== e && o.roof && !o.zip && !o.fall && !(o.hold > 0) && (o.n > e.n || o.n === e.n && o.rank < e.rank)) room = Math.min(room, o.n - e.n - 1.7);
    let sp = e.stun > 0 ? 0 : (gap > 16 ? 9 : gap < 4 ? TILE.run - 0.7 : TILE.run) + Math.min(0.7, n * 0.07); if (e.windup > 0) sp *= 0.55; if (gap < 1.4 || room < 0) sp = 0; const q0 = this.spot4(e.n), q = this.spot4(e.n + sp * dt); if (!q) return;
    e.hang = q.r && !q.sw && !q.air ? q.r : null; if (q.r && q.r.cut && e.was === q.r) { this.drop4(e); return; } if (q.r && q.r.cut) { if (!e.hang || e.n < this.ropeN(q.r)) sp = 0; e.hang = null; } else if (sp) { e.n += sp * dt; e.p = q.p.slice(); this.skirt(e, dt); }
    // 滑り降りた最初の追っ手は、洗たく物をかぶって立ち止まる
    if (e.was && !e.hang && e.was.kind === 'slide' && !e.was.joke) { e.was.joke = true; e.stun = 2.8; e.sheet = 2.8; Sound.shout(this.heard(e.p).near, this.heard(e.p).pan, true); G.sfx('シーツをかぶった!', 1.2); } e.was = e.hang; e.sheet = Math.max(0, (e.sheet || 0) - dt);
    // 足もとの屋根が、もうない
    if (!q0.air && !q.r && !q.air) { const [i, k] = Depot.cellOf(e.p); if (Depot.roofs.tins.some((t) => t.i === i && t.k === k && t.gone)) { e.fall = 1; e.windup = 0; Sound.shout(this.heard(e.p).near, this.heard(e.p).pan, true); G.sfx('追っ手が落ちた!! +200', 1.3); return; } }
    e.up = q.air; const to = l > 0.6 ? Math.atan2(-w[0], -w[2]) : e.yaw, face = sp > 0.5 && q.d && Math.hypot(q.d[0], q.d[2]) > 0.02 && !(e.windup > 0) ? Math.atan2(-q.d[0], -q.d[2]) : to; e.yaw += clamp(wrap(face - e.yaw), -8 * dt, 8 * dt); e.v = e.p.map((x, i) => (x - was[i]) / dt); const v = Math.hypot(e.v[0], e.v[2]); e.sp = damp(e.sp || 0, v, 8, dt); e.stride += v * dt * 0.44; if (e.up || e.hang || v > 12) e.gait = {}; else Gait.step(e.gait || (e.gait = {}), e.p[0], -e.p[2], e.v[0], -e.v[2], e.yaw, dt, { wide: 0.12 });
    if (G.dead || this.clear || e.stun > 0 || e.up) { e.windup = 0; e.hit = 0; return; }
    // つかみかかる。間に合えば、離れてかわせる
    if (l < 1.7 && !e.hang && Math.abs(this.y - e.p[1]) < 1) { if (!e.hit) { e.hit = 0.45; Sound.tone(0.12, 420, 260, 0.2, 'square'); } else if ((e.hit -= dt) <= 0) { e.hit = 0; e.stun = 1.3; e.kick = 1; this.hurt(9 + Math.min(5, n * 0.5), this.chest()); Sound.thud(0.6); } } else e.hit = 0;
    this.pick(e, dt, l);
  },
  // ねらって撃つ。同時に撃つのは1人だけ
  pick(e, dt, l) {
    const G = Game, P = Player; if (G.dead || this.clear) { e.windup = 0; return; }
    if (e.windup > 0) { if ((e.windup -= dt) <= 0) { this.enemyFire(e, l, false); e.cool = Math.max(e.cool, e.shots % 3 ? 0 : e.zip ? 9 : 2.7); } } else if (e.cool <= 0 && l > 3 && l < 19 && (e.zip || !this.foes.some((o) => o.zip && o.cool < 1)) && !this.foes.some((o) => o !== e && o.windup > 0) && Depot.sees(e.p, P.p, e.p[1] + 1.4, this.y + 1.3)) { e.windup = 0.75; Sound.tone(0.08, 700, 1300, 0.35, 'triangle'); }
  },
  // 2人目からは、抜けた瓦の穴を見て、となりへよける
  skirt(e, dt) {
    const D = Depot, T = D.roofs.tins; let want = 0; if (e.rank) for (const s of [0, 1.2, 2.4]) { const q = this.spot4(e.n + s), [i, k] = D.cellOf(q.p), t = T.find((t) => t.i === i && t.k === k); if (t && t.gone) { const o = T.filter((o) => o.k === k && !o.gone).sort((a, b) => Math.abs(a.i - i) - Math.abs(b.i - i))[0]; if (o) { want = D.at(o.i, k)[0] - q.p[0]; break; } } }
    e.off = clamp(want, (e.off || 0) - 5 * dt, (e.off || 0) + 5 * dt); e.p[0] += e.off;
  },
  // ロープの手前のはしが、跡の何メートルか
  ropeN(r) { const q = this.crumb.find((q) => q.r === r); return q ? q.n : 0; },
  // 逃走中、下の通りへ兵を集めない
  escape(dt) { if (this.aloft && this.y > 1 || this.line) return; TileOld.escape.call(this, dt); },
  goal(dt) { const Z = Depot.roofs; if (Z && !this.clear && Math.floor(-Player.p[2] / 2) < Z.k1 - 4) return; TileOld.goal.call(this, dt); },
  // 案内の地図。屋根の道は、まっすぐ奥へ数える
  route() {
    const Z = Depot.roofs, g = Depot.goal; if (!Z || !g) return null; const W = DEPOT.W; if (this.pathOf !== g) { this.pathOf = g; const D = Depot.field(Z.foot), r = Depot.rooms[0], L = [[r.enter, r.k0]]; let c = L[0]; for (let n = D[c[1] * W + c[0]]; n > 0; n--) { c = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([a, b]) => [c[0] + a, c[1] + b]).find(([x, y]) => x >= 0 && y >= 0 && x < W && D[y * W + x] === n - 1); if (!c) break; L.push(c); } this.foot0 = L.length - 1; for (let k = Z.k0; k <= g[1]; k++) L.push([Z.mid[k] && k < Z.k1 - 4 ? Z.mid[k] : lerp(Z.mid[Z.k1 - 5] || g[0], g[0], clamp((k - Z.k1 + 5) / 5, 0, 1)), k]); this.path = L; this.steps = D; this.at = 0; }
    const [i, k] = Depot.cellOf(Player.p), n = this.path.length - 1; if (k >= Z.k0) this.at = this.foot0 + 1 + k - Z.k0; else { const v = this.steps[k * W + i]; if (v >= 0) this.at = this.foot0 - v; } return { id: 'spy', end: n, d: clamp(this.at || 0, 0, n), seed: g.join() + Depot.seed, line: () => this.path };
  },
  // ロープにぶら下がる姿。o は、つかまる所と向き
  dangle(p, r, t, s, sw, yaw = r.yaw) { const go = Math.sin(s * 5), q = Q.mul(Q.yaw(yaw), Space.turnTo(0, r.kind === 'slide' ? 0.25 : 0.05 + (sw ? 0.3 : 0), Math.sin(t * 3.1) * 0.08)), side = [-r.f[2], 0, r.f[0]], at = (x, f) => plus(plus([p[0], p[1] + SPIRE.hang - 0.02, p[2]], r.f, f), side, x), m = r.kind === 'slide' || sw ? 0 : go * 0.24; return { pel: [p[0], p[1] + 0.98, p[2]], q, L: at(-0.05, 0.14 + m), R: at(0.05, -0.10 - m), legL: [-0.12, -0.72, -0.26 + Math.sin(t * 4) * 0.10], legR: [0.12, -0.78, 0.12 - Math.sin(t * 4) * 0.10], hintL: [-0.8, 0.1, 0.4], hintR: [0.8, 0.1, 0.4] }; },
  pose(t) { const l = this.line; return l ? this.dangle([Player.p[0], this.y, Player.p[2]], l.r, t, l.s, l.sw != null) : TileOld.pose.call(this, t); },
  guard(e, t, spots, lamp) {
    if (e.hang) {      // 左手でつかまり、右手の銃でねらう
      const o = this.dangle(e.p, e.hang, t, e.zip ? e.zip.s : e.n, false, e.zip ? e.yaw : e.hang.yaw), gun = e.zip || e.windup > 0 || e.cool < 0.5, sh = plus(o.pel, Q.rot(o.q, [0.185, 0.455, 0])), w = V.norm(minus(this.chest(), sh)), f = Space.turnTo(Math.atan2(-w[0], -w[2]), Math.asin(clamp(w[1], -1, 1)), 0), R = gun ? plus(sh, w, 0.46 - (e.kick || 0) * 0.08) : o.R, look = { flash: e.flash > 0 ? 0.6 : 0, glow: 1 + (e.windup > 0 ? 2 : 0) };
      Swinger.figure('ward', o.pel, o.q, { to: Depot, size: 1 / VINE.size, L: o.L, R, hintL: o.hintL, hintR: gun ? [0.7, -0.6, 0.2] : o.hintR, legL: o.legL, legR: o.legR, headPitch: gun ? clamp(w[1], -0.7, 0.5) : 0 }, look); if (gun) { Depot.put('rifle', plus(R, Q.rot(f, [0, 0.12, 0.02])), f, 1, look); if (e.windup > 0) { const m = plus(R, w, 0.85), q = minus(this.chest(), m); Cosmos.light(m, 0.3, [3, 0.8, 0.2]); if (e.shots % 3 === 0) Cosmos.light(plus(m, q, 0.5), 0.008, [1.6, 0.15, 0.05], 0, q.map((x) => x / 2)); } }
      const c = [6, 0.6, 0.25]; Cosmos.light(plus(e.p, [0, SPIRE.hang + 0.35, 0]), 0.055, c, 0, [0, 0.13, 0]); return; } TileOld.guard.call(this, e, t, spots, lamp); if (e.sheet > 0) Depot.put('clothA', plus(e.p, [Math.sin(t * 13) * 0.05, 2.02, 0]), Q.mul(Q.yaw(e.yaw), Space.turnTo(Math.sin(t * 9) * 0.3, 0, Math.sin(t * 11) * 0.12)), [0.62, 0.95, 26]);
  },
  drawTown(t, spots, eye) {
    TileOld.drawTown.call(this, t, spots, eye); const D = Depot, Z = D.roofs, X = Cosmos, P = Player; if (!Z || this.run !== null || -eye[2] / 2 < Z.k0 - 28) return; for (const k of ['ropeU', 'tileBad', ...WASH]) if (!X.mesh[k]) X.add(k, SHAPES[k]()); const h = [0, SPIRE.hang, 0], cord = (a, b) => { const d = minus(b, a), l = V.len(d); if (l > 0.02) D.put('ropeU', a, Space.turnTo(Math.atan2(-d[0], -d[2]), Math.asin(clamp(d[1] / l, -1, 1)), 0), [1, 1, l]); };
    for (const r of Z.ropes) {
      const L = this.line && this.line.r === r ? this.line : null, c = this.climb && this.climb.rope === r, a = plus(r.a, h), b = plus(r.b, h); if (r.cut) { const g = L || c ? [P.p[0], this.y + SPIRE.hang, P.p[2]] : [b[0], b[1] - 4.4, b[2] + 0.4]; cord(b, g); cord(a, plus(a, [0.1, -4, -0.4])); }
      else if (L) { const g = [P.p[0], this.y + SPIRE.hang, P.p[2]]; cord(a, g); cord(g, b); } else for (let i = 0; i < 8; i++) cord(plus(D.ropeAt(r, r.L * i / 8), h), plus(D.ropeAt(r, r.L * (i + 1) / 8), h));
      if (!r.cut && !L) { const k = 0.6 + 0.4 * Math.sin(t * 5); X.light(plus(r.a, [0, SPIRE.hang + 0.1, 0]), 0.24, [0.10, 1.5 * k, 0.6 * k]); }
    }
    for (const d of Z.dry) { if (d.off && d.t > 6) continue; const w = Math.sin(t * 2.1 + d.z) * 0.16 + Math.sin(t * 5.3 + d.z) * 0.05; if (d.off) D.put(WASH[d.k], d.p, Space.turnTo(d.z + d.t * 2, Math.sin(d.t * 4 + d.z) * 0.9, Math.sin(d.t * 3) * 0.7), 1); else if (!d.r.cut) D.put(WASH[d.k], plus(D.ropeAt(d.r, d.s), h), Q.mul(Q.yaw(d.r.yaw + Math.PI / 2), Space.turnTo(0, w, 0)), 1); }
    for (const c of Z.tins) { if (c.y < -13) continue; const p = D.at(c.i, c.k), k = c.t >= 0 && !c.gone ? c.t / TILE.crack : 0; D.put('tileBad', [p[0] + Math.sin(t * 60 + c.s) * 0.03 * k, c.h + c.y - k * 0.10, p[2]], Space.turnTo(0, c.gone ? c.y * 0.12 * Math.sin(c.s) : Math.sin(c.s * 9) * 0.02, c.gone ? c.y * 0.15 * Math.cos(c.s) : 0), 1); }
    // 登り口の印
    if (!this.top3 || !this.aloft) { const p = D.at(...Z.foot), k = 0.6 + 0.4 * Math.sin(t * 4); X.light([p[0], 6.3, p[2] - 6], 0.14, [0.1, 1.2 * k, 0.5 * k], 0, [0, 5, 0]); }
  },
  tips() {
    const T = Touch.on; if (this.run != null || this.box) return TileOld.tips.call(this); if (this.line) return this.line.sw != null ? '<b>はなすな！</b>' : this.line.r.kind === 'slide' ? '' : `<b>洗たく物のロープ</b>${T ? 'スティックを上へたおして' : '↑ で'}、伝って進め`; if (this.climb && this.climb.rope) return `<b>ロープを登れ</b>${T ? 'スティックを上へたおして' : '↑ で'}、上へ`;
    const Z = Depot.roofs, k = -Player.p[2] / 2; if (Z && k > Z.k0 - 6 && k < Z.k1 + 4 && !this.clear) { if (this.y < 1) return k > Z.k1 - 6 ? '<b>カイのバイクだ！</b>そのまま飛び乗れ' : `<b>屋根へ上がれ！</b>緑の灯の下の箱を、${T ? '「登る」' : 'スペース'}で3段`; if (this.can?.[0] === 'rope') return `<b>ロープだ！</b>${T ? '「つかまる」' : 'スペース'}か、そのまま走って飛びつけ`; if (Depot.atticAt(Player.p)) return `<b>屋根裏だ！</b>床の抜けた所を、${T ? '「跳ぶ」' : 'スペース'}で跳びこえろ`; return `<b>屋根を走れ！</b>黄色いふちで${T ? '「跳ぶ」' : 'スペース'}。少し足りなくても、手がかかればよじ登れる`; } return TileOld.tips.call(this);
  },
});
Object.defineProperty(Town, 'aloft', { configurable: true, get() { return Depot.inRoofs(Math.floor(-Player.p[2] / 2)); } });    