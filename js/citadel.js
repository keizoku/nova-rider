'use strict';
// 月の大要塞。基地の潜入を、広大な3つの区画に分けて、目的を追いながら奥へ進む（js/spy.js、js/depot.js への追加）
//   1 発着場：案内の端末で、計画のありかを調べる　2 動力の大空間：底の見えない縦穴を橋で渡り、記録庫の鍵を切る
//   3 記録庫：塔のような記録装置の間を抜け、奥の端末から計画を抜く。そのあとは屋根裏へ（js/attic.js）
//   区画と区画は昇降機でつながる。やられても、着いた区画からやり直せる
const CITADEL = { W: 27, pit: 0.5625, deck: 2.25, solid: 4, shaft: 8, deep: 40, lamp: 8.6, read: [4, 6], ride: 3.2 };
const SECTOR = [
  { id: 'port', name: '第1区画　発着場', deep: 24, high: 20, aim: '案内の端末で、計画のありかを調べろ', say: '計画は、下の「記録庫」にある', next: '鍵は、動力炉の制御盤。奥の昇降機へ', busy: '計画のありかを検索中' },
  { id: 'core', name: '第2区画　動力の大空間', deep: 24, high: 26, aim: '橋を渡り、動力炉の制御盤で、記録庫の鍵を切れ', say: '記録庫の鍵が切れた', next: '兵が調べに来る。奥の昇降機へ急げ', busy: '記録庫の鍵を解除中' },
  { id: 'vault', name: '第3区画　記録庫', deep: 21, high: 15, aim: '記録の塔の間を抜け、奥の端末から計画を奪え' },
];
const G2 = [0.13, 0.14, 0.155], dim = (c, k) => c.map((v) => v * k);
Object.assign(SHAPES, {
  // 天井のクレーンがつり下げる荷物。つり具の付け根が y=0
  cargoC() { const S = new Shape(); S.slab(0, -5.2, 0, 1.5, 1.3, 3.1, [0.36, 0.13, 0.05], WALLM); for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) S.slab(s * 1.52, -5.2, -2.7 + i * 0.675, 0.04, 1.1, 0.10, [0.22, 0.08, 0.035], WALLM); for (const z of [-2.6, 2.6]) S.tube([s * 1.3, -3.9, z], [0, -1.2, 0], 0.04, 0.04, STEEL, METAL, 6); } S.slab(0, -1.0, 0, 0.5, 0.3, 0.5, HAZARD, [0.5, 0.2, 0]); S.slab(0, 0, 0, 1.1, 0.35, 1.1, PLANK2, STEELM); S.tube([0, -0.8, 0], [0, 0, 0], 0.07, 0.07, STEEL, METAL, 6); return S; },
  // 動力炉のまわりを回る輪
  ringC() { const S = new Shape(), n = 12; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 0.72) / n * Math.PI * 2, at = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r], cut = (t) => [at(t, 4.3, -0.3), at(t, 5.1, -0.2), at(t, 5.1, 0.2), at(t, 4.3, 0.3)]; S.hull([cut(a), cut((a + b) / 2), cut(b)], i % 3 ? [0.20, 0.21, 0.23] : HAZARD, STEELM); const m = (a + b) / 2, p = at(m, 4.27, 0); S.box(...p, 0.10, 0.12, 0.10, [0.3, 0.9, 1.0], LAMP(3)); } return S; },
});

{ const old = { build: Depot.build, town: Depot.buildTown, attic: Depot.buildAttic, shape: Depot.shape }; Object.assign(Depot, {
  big: null, desk: null, pads: [],
  build(...a) { this.big = this.desk = null; return old.build.apply(this, a); }, buildTown(...a) { this.big = this.desk = null; return old.town.apply(this, a); }, buildAttic(...a) { this.big = this.desk = null; return old.attic.apply(this, a); },

  buildCitadel(seed, wave, part) {
    const R = makeRng(seed * 7177 + part * 31 + 5), Z = SECTOR[part], C = CITADEL, W = DEPOT.W = C.W, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), at = (i, k) => k * W + i, mir = R() < 0.5, mx = (i) => mir ? W - 1 - i : i, K0 = 4, K1 = K0 + Z.deep - 1, last = part === 2, L = this.L = last ? K1 + 14 : K1 + 5, H = this.H = new Float32Array(W * L).fill(9);
    this.x0 = -W; Object.assign(this, { attic: null, rooms: [], doors: [], drums: [], lamps: [], beams: [], kits: [], lockers: [], vents: [], ladders: [], tower: null, doorAt: new Map(), seed, sky: false, desk: null, pads: [], decks: [] });
    const fill = (i0, i1, k0, k1, v) => { for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) H[at(i, k)] = v; }, door = (i, k, lock) => { H[at(i, k)] = 0; const d = { i, k, open: 0, room: 0, lock }; this.doors.push(d); return d; };
    const ent = part === 1 ? 13 : mx(ri(8, 18)), B = this.big = { ...Z, part, K0, K1, ent, stacks: [], opened: false, mir };
    // 入口の昇降機、大空間、出口
    this.rooms.push({ r: 0, i0: ent, i1: ent, k0: 1, k1: 2, kind: 'dock', enter: ent }); fill(ent, ent, 1, 2, 0); door(ent, 3); fill(1, W - 2, K0, K1, 0); const kind = part === 2 ? 'server' : 'store'; for (let r = 0; r < 3; r++) this.rooms.push({ r: r + 1, i0: 1, i1: W - 2, k0: K0 + Math.floor(Z.deep * r / 3), k1: K0 + Math.floor(Z.deep * (r + 1) / 3) - 1, high: Z.high, kind });
    let x = part === 1 ? mx(R() < 0.5 ? 4 : 21) : mx(ri(3, 7)); if (last) { x = ri(8, 18); }
    if (!last) { const d = door(x, K1 + 1, true); d.lift = true; fill(x, x, K1 + 2, K1 + 3, 0); B.lift = [x, K1 + 3]; }
    else { const a = clamp(x - ri(2, 6), 1, W - 11), k = K1 + 1; door(x, k); fill(x, x, k + 1, k + 3, 0); this.beams.push({ i: x, k: k + 2, t: R() * 3, live: true }); fill(a, a + 8, k + 4, k + 10, 0); this.rooms.push({ r: 4, i0: a, i1: a + 8, k0: k + 4, k1: k + 10, kind: 'core', enter: x }); this.goal = [a + 4, k + 10]; this.L = L; }
    // 目的の端末
    if (part === 0) { const i = mx(23), k = K0 + ri(11, 13); this.goal = [i, k]; for (const s of [-1, 0, 1]) H[at(i + s, k)] = 1.25; fill(i - 1, i + 1, k + 1, k + 1, C.solid); B.booth = [i, k + 1]; }
    if (part === 1) {
      fill(1, W - 2, K0 + 5, K0 + 18, C.pit); const P = K0 + 5, Q = K0 + 18; for (const i of [4, 5, 21, 22]) fill(i, i, P, Q, 0); fill(9, 17, P + 3, Q - 3, 0); fill(6, 8, P + 6, P + 7, 0); fill(18, 20, P + 6, P + 7, 0); fill(13, 13, P, P + 2, 0); fill(13, 13, Q - 2, Q, 0); fill(12, 14, P + 5, P + 7, C.shaft); this.goal = [13, Q - 4]; for (const s of [-1, 0, 1]) H[at(13 + s, Q - 4)] = 1.25; B.core = this.at(13, P + 6); this.beams.push({ i: 13, k: P + 1, t: R() * 3, live: true }); B.pit = [P, Q];
    }
    this.desk = this.goal; const end = this.goal, from = [ent, 2], free = (i, k) => k >= K0 && k <= K1 && i > 0 && i < W - 1 && !H[at(i, k)], clear = (i, k) => Math.abs(i - ent) < 2 && k < K0 + 3 || Math.abs(i - x) < 2 && k > K1 - 2 || Math.abs(i - end[0]) < 3 && k <= end[1] && k > end[1] - 4;
    const open = H.reduce((n, h) => n + !h, 0), tight = () => { const D = this.field(from); for (let c = 0; c < H.length; c++) if (!H[c] && D[c] < 0) return false; return true; }, put = (cells, v) => { if (!cells.every(([i, k]) => free(i, k) && !clear(i, k))) return false; for (const [i, k] of cells) H[at(i, k)] = v; if (tight()) return true; for (const [i, k] of cells) H[at(i, k)] = 0; return false; }, block = (i, k, w, d) => Array.from({ length: w * d }, (_, n) => [i + n % w, k + Math.floor(n / w)]);
    if (part === 0) {
      // 停めてある船と、荷物をのせた高い台
      for (const [i, k] of [[5, 7], [13, 9], [20, 5], [6, 16], [14, 18]].map(([i, k]) => [mx(i) - 1 + ri(-1, 1), K0 + k - 2 + ri(-1, 1)])) if (put(block(i, k, 3, 5), C.solid)) this.pads.push({ p: this.at(i + 1, k + 2), kind: ri(0, 1), yaw: R() < 0.5 ? 0 : Math.PI });
      const i = mx(1), k = K0 + ri(4, 7), D = []; for (let y = k; y < k + 11; y++) if (put([[i, y]], C.deck)) D.push([i, y]); this.decks = D; if (D.length) { const [a, b] = D[0], s = mir ? -1 : 1; this.ladder(a, b, s, 0); put([[a + s, D[D.length - 1][1]]], DEPOT.low); }
    }
    if (part === 2) {      // 記録の塔。間に通路を残して並べる
      for (let k = K0 + 3; k < K1 - 2; k += 5) for (let i = 2 + ri(0, 1); i < W - 3; i += 4) if (R() < 0.88) { const w = 2, d = R() < 0.75 ? 3 : 2, y = k + ri(0, 1); if (put(block(i, y, w, d), C.shaft)) B.stacks.push([i, y, w, d]); }
    }
    // 隠れる箱と棚。かたまりで置く
    let want = [16, 7, 9][part], t = 0; while (want > 0 && t++ < 160) { const i = ri(1, W - 2), k = ri(K0 + 1, K1 - 1), h = part !== 1 && R() < 0.28 ? DEPOT.rack : DEPOT.low, w = part === 1 ? 1 : ri(1, 2), d = part === 1 ? 1 : ri(1, 2); if (put(block(i, k, w, d), h)) { want--; if (part === 0 && R() < 0.35) put([[i + w, k]], DEPOT.low); } }
    if (last) { const o = this.rooms[4]; for (let q = 0, n = 0; q < 60 && n < 7; q++) { const i = ri(o.i0, o.i1), k = ri(o.k0 + 1, o.k1), c = at(i, k); if (H[c] || Math.abs(i - o.enter) < 2 && k < o.k0 + 2 || Math.hypot(i - end[0], k - end[1]) < 2.3) continue; H[c] = R() < 0.4 ? DEPOT.rack : DEPOT.low; if (tight()) n++; else H[c] = 0; } H[at(...end)] = 1.25; for (const s of [-1, 1]) if (!H[at(end[0] + s, end[1])]) H[at(end[0] + s, end[1])] = 1.25; }
    for (let q = 0, n = 0; q < 60 && n < [4, 3, 2][part]; q++) { const i = ri(1, W - 2), k = ri(K0 + 3, K1 - 1); if (put([[i, k]], 1.13)) { this.drums.push({ i, k, p: this.at(i, k), hp: 2, turn: R() * 6 }); n++; } }
    this.raise(R, tight); this.stow(R, tight);
    // つり下げた投光器。消えている所が、暗がりになる
    const hue = [[1.0, 0.86, 0.66], [0.62, 0.90, 1.0], [0.45, 0.78, 1.0]][part], pow = [11, 10, 11][part]; for (let k = K0 + 2; k <= K1; k += 5) for (let i = 3; i < W - 1; i += 5) { const p = this.at(i, k), c = this.h(i, k); if (c >= 5) continue; this.lamps.push({ p: [p[0], C.lamp, p[2]], c: hue.map((q) => q * pow), r: 16, dead: R() < 0.40, flick: R() < 0.06, s: R() * 9, hung: true }); }
    for (let q = 0, n = 0; q < 80 && n < 2; q++) { const i = ri(2, W - 3), k = ri(K0 + 5, K1 - 1); if (free(i, k)) { this.kits.push({ p: this.at(i, k) }); n++; } }
    const small = (i, k, c, r = 8) => { const p = this.at(i, k); this.lamps.push({ p: [p[0], 3.22, p[2]], c, r, s: k, small: true }); }; small(ent, 1, [2.6, 2.9, 3.4]); if (last) { const o = this.rooms[4]; for (const a of [1, 4, 7]) for (const b of [1, 4]) { const p = this.at(o.i0 + a, o.k0 + b); this.lamps.push({ p: [p[0], 3.22, p[2]], c: [1.9, 3.0, 2.6], r: 10.5, dead: R() < 0.4, s: R() * 9 }); } small(x, K1 + 3, [4.0, 2.2, 0.9]); } else small(x, K1 + 2, [2.6, 2.9, 3.4]);
    for (const d of this.doors) { d.p = this.at(d.i, d.k); H[at(d.i, d.k)] = DEPOT.wall; this.doorAt.set(at(d.i, d.k), d); }
    this.spots = []; for (let k = K0; k < L; k++) for (let i = 0; i < W; i++) if (!H[at(i, k)] && !(B.lift && k > K1)) this.spots.push([i, k]); B.open = open; this.dirty = this.gridDirty = true;
  },

  // 大空間の飾り。床の箱や扉は、もとの描き方をそのまま使う
  shape() { const S = old.shape.call(this); if (this.big && !this.attic) this.dressBig(S); return S; },
  dressBig(S) {
    const B = this.big, C = CITADEL, W = C.W, R = makeRng(this.seed + 77), T = B.high, z0 = -B.K0 * 2, z1 = -(B.K1 + 1) * 2, X = W - 2, len = z0 - z1, zm = (z0 + z1) / 2, G = [0.13, 0.14, 0.155], cool = [0.35, 0.75, 1.0], warm = [1.0, 0.72, 0.38];
    const add = (o, p, yaw = 0, s = 1) => { const c = Math.cos(yaw), n = Math.sin(yaw), d = o.d; for (let i = 0; i < d.length; i += 12) S.d.push(p[0] + (d[i] * c + d[i + 2] * n) * s, p[1] + d[i + 1] * s, p[2] + (d[i + 2] * c - d[i] * n) * s, d[i + 3] * c + d[i + 5] * n, d[i + 4], d[i + 5] * c - d[i + 3] * n, d[i + 6], d[i + 7], d[i + 8], d[i + 9], d[i + 10], d[i + 11]); };
    // 横の壁：太い柱、段、灯りのともる窓
    for (const s of [-1, 1]) {
      const x = s * X, view = B.part === 0 && s === (B.mir ? 1 : -1);      // 月面が見える、大きな口
      for (let z = z0 - 1; z > z1; z -= 6) { if (view && Math.abs(z - zm) < 15.5) { S.slab(x, 2.4, z, 0.26, 2.4, 0.5, G, STEELM); continue; } S.slab(x, 2.4, z, 0.26, 2.4, 0.5, G, STEELM); S.slab(x - s * 0.3, T / 2 + 2.4, z, 0.45, T / 2 - 2.4, 0.55, G, STEELM); S.slab(x - s * 0.78, (T + 4.2) / 2, z, 0.03, (T - 7.4) / 2, 0.05, B.part === 1 ? cool : warm, LAMP(0.9)); }
      for (const y of [5.0, T - 2]) S.slab(x - s * 0.55, y, zm, 0.7, 0.18, len / 2, PLANK2, STEELM); S.slab(x - s * 1.27, 5.0, zm, 0.02, 0.05, len / 2, HAZARD, [0.5, 0, 0.2]);
      for (let z = z0 - 2.6; z > z1 + 1; z -= 1.5) for (let y = 6.4; y < T - 3; y += 1.9) { if (view && Math.abs(z - zm) < 15) continue; if (R() < 0.42) S.slab(x - s * 0.04, y, z, 0.03, 0.42, 0.5, dim(R() < 0.8 ? warm : cool, 0.25 + R() * 0.55), LAMP(0.8)); }
      if (view) { const q = (y, z, h, w, c, d = 0, e = 1) => S.slab(x - s * (0.03 + d), y, z, 0.02, h, w, c, LAMP(e)); q(10.8, zm, 5.4, 14.6, [0.010, 0.018, 0.042]); for (let i = 0; i < 120; i++) { const v = 0.4 + R(); q(7.6 + R() * 8.4, zm + (R() - 0.5) * 28.6, 0.02 + R() * 0.03, 0.02 + R() * 0.03, [0.7 * v, 0.8 * v, v], 0.03); } for (let i = 0; i < 26; i++) { const h = 0.5 + R() * 1.1; q(5.4 + h * 0.6, zm - 14 + i * 1.12, h, 0.62, dim([0.10, 0.11, 0.13], 0.7 + R() * 0.5), 0.05); } for (let i = 0; i < 60; i++) { const a = (i + 0.5) / 60 * 2 - 1, h = Math.sqrt(1 - a * a) * 2.1; q(12.6, zm + 6 + a * 2.1, h, 0.036, [0.10, 0.24 - a * 0.05, 0.48 - a * 0.12], 0.04); }
        for (const y of [5.3, 16.3]) S.slab(x - s * 0.5, y, zm, 0.6, 0.35, 15.2, HAZARD, [0.5, 0.2, 0]); for (const z of [-15, 15]) S.slab(x - s * 0.5, 10.8, zm + z, 0.6, 5.8, 0.4, HAZARD, [0.5, 0.2, 0]); S.slab(x - s * 1.12, 5.3, zm, 0.02, 0.06, 15, cool, LAMP(2)); S.slab(x - s * 1.12, 16.3, zm, 0.02, 0.06, 15, cool, LAMP(2)); }
    }
    // 前と奥の壁
    for (const [z, s] of [[z0, -1], [z1, 1]]) { for (let i = 0; i < 9; i++) { const x = -X + 3 + i * (2 * X - 6) / 8; S.slab(x, T / 2 + 2.4, z + s * 0.3, 0.6, T / 2 - 2.4, 0.4, G, STEELM); } S.slab(0, 5.0, z + s * 0.5, X, 0.22, 0.6, PLANK2, STEELM); for (let x = -X + 1.5; x < X; x += 1.6) for (let y = 6.6; y < T - 2.5; y += 1.9) if (R() < 0.38) S.slab(x, y, z + s * 0.05, 0.5, 0.42, 0.03, dim(R() < 0.8 ? warm : cool, 0.25 + R() * 0.55), LAMP(0.8)); }
    // 天井の骨組みと、高い所の渡り廊下
    for (let z = z0 - 4; z > z1; z -= 8) { S.slab(0, T - 1.1, z, X, 0.14, 0.2, STEEL, STEELM); S.slab(0, T - 2.6, z, X, 0.14, 0.2, STEEL, STEELM); for (let x = -X + 1.5; x < X; x += 3) S.tube([x - 1.5, T - 2.6, z], [x, T - 1.1, z], 0.07, 0.07, STEEL, STEELM, 5); }
    const y1 = 11.4; if (B.part !== 1) for (const z of [z0 - len * 0.34, z0 - len * 0.78]) { S.slab(0, y1, z, X, 0.10, 0.85, PLANK2, STEELM); for (const s of [-1, 1]) { S.slab(0, y1 + 1.05, z + s * 0.8, X, 0.035, 0.035, HAZARD, [0.5, 0.2, 0]); for (let x = -X; x <= X; x += 2) S.slab(x, y1 + 0.55, z + s * 0.8, 0.03, 0.5, 0.03, STEEL, STEELM); } for (let x = -X + 3; x < X; x += 6) S.slab(x, y1 - 0.13, z, 0.5, 0.03, 0.08, warm, LAMP(1.6)); }
    for (const l of this.lamps) if (l.hung) { S.slab(l.p[0], (T + l.p[1]) / 2, l.p[2], 0.025, (T - l.p[1]) / 2, 0.025, PLANK2, STEELM); S.slab(l.p[0], l.p[1] + 0.35, l.p[2], 0.95, 0.20, 0.55, G, STEELM); S.slab(l.p[0], l.p[1] + 0.13, l.p[2], 0.82, 0.02, 0.42, l.dead ? [0.06, 0.06, 0.06] : l.c.map((v) => v / 11), l.dead ? DULL : LAMP(2.2)); }
    for (const d of this.doors) if (d.k === 3 || d.k === B.K1 + 1) { const s = d.k === 3 ? -1 : 1, z = d.p[2] + s * 1.02; for (const e of [-1, 1]) { S.slab(d.p[0] + e * 1.35, 2.0, z, 0.32, 2.0, 0.28, HAZARD, [0.5, 0.2, 0]); S.slab(d.p[0] + e * 1.35, 2.0, z + s * 0.30, 0.05, 1.7, 0.015, cool, LAMP(2)); } S.slab(d.p[0], 4.15, z, 1.67, 0.30, 0.34, HAZARD, [0.5, 0.2, 0]); S.slab(d.p[0], 4.15, z + s * 0.36, 1.1, 0.12, 0.015, cool, LAMP(2)); }
    if (this.decks.length) for (const [i, k] of this.decks) { const p = this.at(i, k); S.slab(p[0], C.deck - 0.07, p[2], 1, 0.07, 1, PLANK, STEELM); S.slab(p[0], 1.05, p[2], 0.86, 1.05, 0.98, G, WALLM); for (const e of [-0.6, 0.1, 0.7]) S.slab(p[0], 1.1 + e * 0.8, p[2], 0.89, 0.05, 0.98, STEEL, STEELM); for (const e of [-1, 1]) S.slab(p[0] + e * 0.97, C.deck - 0.07, p[2], 0.035, 0.05, 1, HAZARD, [0.5, 0, 0.15]); }
    for (const s of this.pads) add(this.shuttle(s.kind), s.p, s.yaw);
    if (B.booth) { const p = this.at(...B.booth); S.slab(p[0], 2.0, p[2], 2.9, 2.0, 0.85, G, WALLM); S.slab(p[0], 3.72, p[2] + 0.88, 2.5, 0.05, 0.02, [0.10, 0.55, 0.75], LAMP(1.4)); for (const e of [-1, 1]) { S.slab(p[0] + e * 2.75, 2.2, p[2] + 0.9, 0.08, 1.9, 0.05, HAZARD, [0.5, 0, 0.3]); S.tube([p[0] + e * 2.2, 4, p[2]], [p[0] + e * 2.2, 7.5, p[2]], 0.05, 0.02, STEEL, METAL, 6); } }
    if (B.stacks.length) for (const [i, k, w, d] of B.stacks) { const a = this.at(i, k), b = this.at(i + w - 1, k + d - 1), x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2, hx = w - 0.1, hz = d - 0.1, h = 5.6 + R() * 2.2; S.slab(x, h, z, hx, h, hz, [0.040, 0.044, 0.052], [0.42, 0.5, 0]); S.slab(x, 0.2, z, hx + 0.08, 0.2, hz + 0.08, STEEL, STEELM); S.slab(x, h * 2, z, hx + 0.06, 0.12, hz + 0.06, STEEL, STEELM); for (const s of [-1, 1]) { for (let y = 0.8; y < h * 2 - 0.4; y += 0.62) { S.slab(x + s * hx, y, z, 0.015, 0.22, hz * 0.94, [0.075, 0.08, 0.09], STEELM); S.slab(x, y, z + s * hz, hx * 0.94, 0.22, 0.015, [0.075, 0.08, 0.09], STEELM); for (let q = 0; q < 5; q++) { const c = R() < 0.12 ? [1, 0.4, 0.1] : R() < 0.4 ? [0.1, 0.9, 0.55] : [0.15, 0.6, 1.0], l = 0.03 + R() * 0.12; if (R() < 0.7) S.slab(x + s * (hx + 0.02), y + (R() - 0.5) * 0.25, z + (R() - 0.5) * hz * 1.7, 0.006, 0.02, l, c, LAMP(2.2)); if (R() < 0.55) S.slab(x + (R() - 0.5) * hx * 1.7, y + (R() - 0.5) * 0.25, z + s * (hz + 0.02), l, 0.02, 0.006, c, LAMP(2.2)); } } } }
    if (B.pit) this.chasm(S, B, R);
  },
  // 停めてある輸送船。前は -Z、足もとは 6m × 10m
  shuttle(kind) {
    const S = new Shape(), A = kind ? [0.30, 0.31, 0.33] : [0.17, 0.20, 0.23], D = [0.07, 0.075, 0.085], E = [0.55, 0.20, 0.04];
    S.loft([[-4.9, 0.7, 0.35, 1.5], [-3.9, 1.35, 0.8, 1.75], [-2.0, 1.9, 1.35, 2.1], [2.6, 2.0, 1.55, 2.25], [4.2, 1.6, 1.2, 2.3]], A, WALLM, 20, 3.6, true); S.loft([[-4.2, 0.55, 0.12, 2.35], [-3.2, 1.05, 0.42, 2.75], [-2.2, 1.15, 0.4, 3.2]], [0.02, 0.05, 0.07], [0.12, 0.3, 0.05], 16, 3); S.slab(0, 0.45, 0.4, 1.3, 0.45, 2.6, D, STEELM);
    for (const s of [-1, 1]) { for (const z of [-2.6, 2.6]) { S.slab(s * 1.7, 0.7, z, 0.16, 0.7, 0.2, STEEL, STEELM); S.slab(s * 1.8, 0.08, z, 0.45, 0.08, 0.6, D, STEELM); } S.loft([[0.4, 0.35, 0.4, 3.1, s * 2.1], [1.0, 0.75, 0.75, 3.1, s * 2.15], [4.0, 0.7, 0.7, 3.1, s * 2.15], [4.7, 0.5, 0.5, 3.1, s * 2.15]], D, STEELM, 14); S.loft([[4.68, 0.42, 0.42, 3.1, s * 2.15], [4.74, 0.4, 0.4, 3.1, s * 2.15]], [0.15, 0.4, 0.6], LAMP(0.7), 14); S.hull([[[s * 1.9, 3.3, 0.6], [s * 1.9, 3.3, 3.9], [s * 1.9, 3.55, 3.7], [s * 1.9, 3.55, 1.0]], [[s * 2.75, 5.9, 2.6], [s * 2.75, 5.9, 4.3], [s * 2.75, 6.0, 4.2], [s * 2.75, 6.0, 2.8]]], kind ? E : A, WALLM); S.slab(s * 1.96, 2.2, 0.2, 0.05, 0.14, 2.1, E, WALLM); for (let i = 0; i < 5; i++) S.slab(s * 1.99, 2.75, -1.2 + i * 0.7, 0.02, 0.13, 0.2, [1.0, 0.75, 0.4], LAMP(1.1)); S.slab(s * 0.9, 1.5, -4.55, 0.16, 0.08, 0.05, [0.9, 0.95, 1], LAMP(1.6)); }
    for (let i = 0; i < 6; i++) S.slab(0, 3.72 + (i % 2) * 0.05, -1.4 + i * 0.8, 1.0, 0.10, 0.28, D, STEELM); return S;
  },
  // 底の見えない縦穴、橋の手すり、動力炉の柱
  chasm(S, B, R) {
    const cool = [0.35, 0.75, 1.0], warm = [1.0, 0.72, 0.38], C = CITADEL, W = C.W, pit = (i, k) => this.h(i, k) === C.pit, y0 = -C.deep, one = (x, z, a, b) => { for (let q = 0; q < 10; q++) { const h = C.deep / 20, y = -h * (2 * q + 1), u = q / 9, m = [0.030, 0.036, 0.046].map((v, i) => v * (1 - u) + [0.02, 0.17, 0.25][i] * u ** 2.4 + (q ? 0 : [0.02, 0.03, 0.04][i])), wide = a > b; S.slab(x, y, z, a, h, b, m, LAMP(1)); S.slab(x, y + h, z, a + (wide ? 0 : 0.35), 0.16, b + (wide ? 0.35 : 0), m.map((v) => v * 1.9), LAMP(1)); S.slab(x + (wide ? a * 0.9 : 0), y, z + (wide ? 0 : b * 0.9), wide ? 0.10 : 0.22, h, wide ? 0.22 : 0.10, m.map((v) => v * 1.5), LAMP(1)); if (R() < 0.30) S.slab(x, y - h * 0.2, z, a * (wide ? 0.5 : 1) + (wide ? 0 : 0.03), 0.10, b * (wide ? 1 : 0.5) + (wide ? 0.03 : 0), dim(R() < 0.6 ? warm : cool, 0.5 + R() * 0.5), LAMP(1.1)); } };
    const [P, Q] = B.pit; for (const s of [-1, 1]) for (let k = P; k <= Q; k++) one(s * (W - 2 + 0.02), -(k * 2 + 1), 0.04, 1); for (let i = 1; i < W - 1; i++) { const x = this.at(i, 0)[0]; one(x, -P * 2 + 0.02, 1, 0.04); one(x, -(Q + 1) * 2 - 0.02, 1, 0.04); }
    for (let q = 0; q < 5; q++) S.slab(0, y0 + q * 0.02, B.core[2], (W - 2) * (1 - q * 0.17), 0.01, (Q - P + 1) * (1 - q * 0.17), [0.04 + q * 0.05, 0.22 + q * 0.20, 0.32 + q * 0.28], LAMP(1));
    for (let k = P; k <= Q; k++) for (let i = 1; i < W - 1; i++) { if (pit(i, k)) continue; const c = this.at(i, k); S.slab(c[0], -0.30, c[2], 1, 0.28, 1, [0.09, 0.10, 0.115], LAMP(0.16)); }
    for (let k = P - 1; k <= Q + 1; k++) for (let i = 1; i < W - 1; i++) { if (pit(i, k)) continue; const c = this.at(i, k); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!pit(i + a, k + b)) continue; const x = c[0] + a * 0.96, z = c[2] - b * 0.96, u = a ? 0.03 : 1, w = a ? 1 : 0.03; for (const y of [0.62, 1.08]) S.slab(x, y, z, u, 0.035, w, y > 1 ? HAZARD : STEEL, y > 1 ? [0.5, 0.2, 0.12] : STEELM); S.slab(x, 0.10, z, u, 0.10, w, G2, STEELM); S.slab(x, 0.55, z, 0.045, 0.55, 0.045, STEEL, STEELM); S.slab(c[0] + a * 1.0, -0.10, c[2] - b * 1.0, a ? 0.015 : 1, 0.03, a ? 1 : 0.015, [0.25, 0.8, 1.0], LAMP(1.5)); } }
    const [x, , z] = B.core, T = B.high; S.tower(x, z, [[y0, 2.2], [-1, 2.2], [-0.4, 2.9], [0.9, 2.9], [1.2, 2.45], [4.6, 2.45], [5.0, 2.9], [6.0, 2.9]], [0.12, 0.125, 0.14], STEELM, 24); S.tower(x, z, [[6.0, 1.7], [T - 6, 1.7]], [0.22, 0.75, 1.0], LAMP(1.5), 24); S.tower(x, z, [[T - 6, 2.9], [T - 4.8, 3.2], [T, 4.2]], [0.12, 0.125, 0.14], STEELM, 24); S.slab(x, 0.25, z, 2.95, 0.25, 2.95, HAZARD, [0.5, 0.2, 0]);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, X = x + Math.cos(a) * 2.35, Z = z + Math.sin(a) * 2.35; S.tube([X, 5.8, Z], [X, T - 5.8, Z], 0.10, 0.10, STEEL, METAL, 6); S.slab(x + Math.cos(a) * 2.47, 2.9, z + Math.sin(a) * 2.47, 0.06, 1.2, 0.06, [0.25, 0.8, 1.0], LAMP(1.8)); }
  },
}); }

{ const Old = {}; for (const k of ['reset', 'layout', 'begin', 'goal', 'tips', 'ready', 'drawClimb', 'hud', 'doors', 'leaveAttic']) Old[k] = Spy[k]; Object.assign(Spy, {
  part: 0, partOf: '', ride: null, holo: 0,
  reset(keep) { if (this === Spy && !this.moving) { const id = Game.mode + Game.stage; if (!keep || this.partOf !== id) this.part = 0; this.partOf = id; } this.ride = null; this.holo = 0; Old.reset.call(this, keep); },
  layout(n) { if (this !== Spy) return Old.layout.call(this, n); Depot.buildCitadel(Math.random() * 1e6 | 0, n, this.part); this.told9 = false; },
  begin() {
    if (!Depot.big) return Old.begin.call(this); const n = Game.wave, R = Math.random, add = n > 1 && R() < Math.min(0.8, 0.2 + n * 0.08) ? 1 : 0, many = [[1, 2, 2], [1, 2, 2], [2, 2, 1, 1]][this.part]; Depot.rooms.slice(1).forEach((o, i) => { for (let q = 0; q < many[i] + (i && i < 3 ? add : 0) + (n > 6 && i === 1 ? 1 : 0); q++) this.send(o, 'ward'); if (o.kind === 'core' && n % 3 === 0) this.send(o, 'heavy'); });
    const p = Depot.at(Depot.big.ent, Depot.big.K0); for (const e of this.foes) for (let q = 0; q < 30 && Math.hypot(e.p[0] - p[0], e.p[2] - p[2]) < 15; q++) { const S = Depot.spots; e.p = Depot.at(...S[R() * S.length | 0]); e.room = Depot.roomOf(e.p); this.stroll(e); }
  },
  need() { return Depot.big && this.part < 2 ? CITADEL.read[this.part] : HUSH.hack; },
  ready() { return this.hacking && this.part < 2 && Depot.big ? this.hackT / this.need() : Old.ready.call(this); },
  doors(dt) { Old.doors.call(this, dt); },
  // 第1、第2区画の目的。端末を使うと、昇降機の鍵が開く
  goal(dt) {
    const B = Depot.big; if (this.ride) { this.lift(dt); return; } if (!B || this.part > 1) { Old.goal.call(this, dt); return; } if (Game.trip > 0) return; const G = Game, P = Player; this.holo = B.opened ? this.holo + dt : 0;
    if (B.opened) { this.hacking = false; const g = Depot.at(...B.lift); if (B.lure > 0 && (B.lure -= dt) <= 0) { this.lure(Depot.at(...Depot.desk), 26); G.sfx('足音が近づいてくる……', 1.2); } if (Math.hypot(g[0] - P.p[0], g[2] + 0.8 - P.p[2]) < 1.3 && !this.busy()) { const d = Depot.doors[Depot.doors.length - 1]; d.lock = true; this.ride = { t: 0 }; Sound.burst(0.3, 900, 2600, 0.4); } return; }
    const g = Depot.at(...Depot.goal); this.hacking = Math.hypot(g[0] - P.p[0], g[2] + 1.5 - P.p[2]) < 2.2 && !this.box && this.rollT < 0 && this.y < 0.5; if (!this.hacking) return; if (!this.hackT) G.banner(B.busy, '離れても、続きからできる'); const was = this.hackT; this.hackT += dt; if (Math.floor(was * 3) !== Math.floor(this.hackT * 3)) Sound.tone(0.022, 900 + (this.hackT * 3 | 0) % 5 * 160, 1200, 0.04, 'sine');
    if (this.hackT < this.need()) return; B.opened = true; this.hacking = false; this.hackT = 0; this.tip = 0; const d = Depot.doors[Depot.doors.length - 1]; d.lock = false; Depot.goal = B.lift; G.score += 500; G.banner(B.say, B.next); Sound.heal(); Sound.clank(); if (this.part === 1) { B.lure = 1.6; Sound.tone(0.22, 180, 40, 0.9, 'sawtooth'); G.addShake(0.35); for (const l of Depot.lamps) if (l.hung && Math.random() < 0.5) l.dead = true; }
  },
  // 昇降機。扉が閉まり、次の区画へ降りる
  lift(dt) {
    const r = this.ride, was = r.t, on = (t) => was < t && r.t >= t; r.t += dt; this.hacking = false; Game.inv = 0.5; this.bolts = []; if (on(0.02)) this.foes = this.foes.filter((e) => Depot.cellOf(e.p)[1] <= Depot.big.K1); if (on(0.7)) { Sound.thud(0.5); Game.addShake(0.3); Sound.tone(0.12, 70, 110, 2.0, 'sawtooth'); Game.sfx('降りていく……', 1.1); } this.fade = soft(CITADEL.ride - 0.9, CITADEL.ride - 0.1, r.t); if (r.t < CITADEL.ride) return;
    const keep = {}; for (const k of ['spotted', 'dodged', 'shots', 'silent', 'cockpit']) keep[k] = this[k]; const sc = [Game.score, Game.kills]; this.part++; this.moving = true; this.reset(true); this.moving = false; Object.assign(this, keep); [Game.score, Game.kills] = sc; this.fade = 1; this.ride = null; Game.heal(25); const B = Depot.big; Player.yaw = this.yaw = Math.PI * 0; Game.banner(B.name, B.aim); Sound.burst(0.3, 900, 2600, 0.4);
  },
  leaveAttic(dt) { const w = this.way4; if (w && w.out + dt >= 3.1) this.partOf = ''; Old.leaveAttic.call(this, dt); },
  tips() {
    const B = Depot.big; if (!B || this.way4) return Old.tips.call(this); if (this.ride) return '<b>昇降機</b>つぎの区画へ降りている'; if (this.part < 2 && this.hacking) return `<b>${B.busy} ${Math.min(100, Math.round(this.hackT / this.need() * 100))}%</b>離れても、続きからできる`;
    const calm = !this.foes.some((e) => e.state === 'fight' || e.note > 0.25) && !this.box && (!this.can || this.can[0] === 'jump' || this.can[0] === 'none'); if (calm && B.opened && this.tip < 12) return `<b>昇降機へ</b>${B.next}`; if (calm && this.part && !B.opened && this.tip < 9) return `<b>${B.name}</b>${B.aim}`; return Old.tips.call(this);
  },
  drawClimb(t, spots) {
    Old.drawClimb.call(this, t, spots); const B = Depot.big, D = Depot, X = Cosmos, P = Player; if (!B || D.sky || D.attic) return; for (const k of ['cargoC', 'ringC']) if (!X.mesh[k]) X.add(k, SHAPES[k]());
    if (this.ride) spots.push({ p: [P.p[0], 3.1 - (this.ride.t * 2.4 % 1) * 3, P.p[2] + 0.6], r: 5, c: [1.2, 2.2, 3.0] });
    const mid = -(B.K0 + B.K1 + 1); if (B.part === 0) for (const s of [0, 1]) { const a = t * 0.05 + s * 2.4, p = [Math.sin(a * 1.7 + s) * 17, B.high - 3.0, mid + (s ? -11 : 9) + Math.sin(a) * 5]; D.put('cargoC', p, Q.yaw(s * 1.57), 1); X.light(plus(p, [0, -0.7, 0]), 0.5, [1.6 * (Math.sin(t * 5 + s) > 0 ? 1 : 0.1), 0.5, 0.05]); }
    if (B.core) { const [x, , z] = B.core, low = B.opened ? 0.45 : 1; for (let i = 0; i < 4; i++) { const y = 8.2 + i * 3.1; D.put('ringC', [x, y, z], Q.yaw(t * (i % 2 ? -0.5 : 0.7) * low + i), 1); } for (let i = 0; i < 9; i++) { const u = (t * 0.45 * low + i / 9) % 1; X.light([x, lerp(6, B.high - 5, u), z], 3.0, [0.10, 0.42, 0.62].map((v) => v * low * (0.6 + 0.4 * Math.sin(t * 3)))); } spots.push({ p: [x, 7.2, z + (P.p[2] > z ? 3.6 : -3.6)], r: 22, c: [4, 11, 16].map((v) => v * low) }); }
    // 行き先の目じるし。端末と昇降機
    if (!this.clear && !this.loot) { const g = D.at(...D.goal), k = 0.6 + 0.4 * Math.sin(t * 4), lift = B.opened, h = lift ? 5.4 : 5.0; for (let i = 0; i < 3; i++) X.light(plus(g, [0, h + 0.5 + i * 0.55 + k * 0.2, lift ? 5.2 : 0]), 0.16 - i * 0.03, [0.2, 2.6 * k, 1.1 * k]); if (lift && this.part < 2) { const d = D.doors[D.doors.length - 1].p; for (let i = 0; i < 10; i++) X.light(plus(d, [((i % 5) - 2) * 0.42, 0.06, 1.6 + (i / 5 | 0) * 0.5]), 0.10, [0.1, 1.8 * k, 0.8 * k]); } }
    // 要塞の立体図。計画のある階が光る
    if (B.part === 0 && B.opened && this.holo < 30) { const o = plus(D.at(...D.desk), [0, 2.95, 0.7]), u = Math.min(1, this.holo * 1.5), a = t * 0.6; for (let f = 0; f < 6; f++) { const r = [0.35, 0.62, 0.8, 0.8, 0.6, 0.35][f] * u, y = 0.75 - f * 0.28, on = f === 4; for (let i = 0; i < 30; i++) { const n = i / 30 * 6, e = Math.floor(n), q = n - e, A = a + e * 1.0472, C = A + 1.0472; X.light([o[0] + lerp(Math.cos(A), Math.cos(C), q) * r, o[1] + y, o[2] + lerp(Math.sin(A), Math.sin(C), q) * r], 0.030, on ? [5, 2.0, 0.3] : [0.3, 1.9, 3.0]); } } X.light([o[0], o[1] + 0.75 - 4 * 0.28, o[2]], 0.09 + 0.04 * Math.sin(t * 7), [5, 1.6, 0.2]); }
  },
}); }
