'use strict';
// 基地の終わり。データを抜くと警報が鳴り、天井の排気口から屋根裏へ上がって、ほふく前進で逃げる（js/spy.js への追加）
//   屋根裏は、幅1.5m、高さ1.2m の排気の道。曲がり角をはさんで、仕掛けのあるまっすぐな所が並ぶ
//   格子の床：下の兵が灯りを上へ向けている間は、止まれば気づかれない。動くと床ごしに撃たれる
//   換気扇：羽根が止まった間に抜ける。蒸気：止んだ間に抜ける。撃ちぬかれる床：止まらずに急ぐ
//   後ろからは、掃除ロボットが追ってくる。追いつかれると痛いが、行き止まりにはならない
//   base の部屋を作りかえて使う（Depot.attic が立っている間は、部屋ではなく屋根裏の形を描く）
const ATTIC = { top: 1.2, half: 0.74, crawl: 2.5, rush: 3.7, turn: 2.5, r: 0.60, deep: 3.3, rise: 0.95, look: 3.9, lit: 1.55, fan: 3.5, stop: 1.7, jet: 2.7, blow: 1.25, sweep: 1.95 };
Object.assign(SHAPES, {
  // 換気扇の羽根。中心が原点、+Z と -Z が通り道
  fanA() { const S = new Shape(), C = [0.30, 0.31, 0.33]; for (let i = 0; i < 5; i++) { const a = i * 1.2566, c = Math.cos(a), s = Math.sin(a), f = (r, w, z) => [c * r - s * w, s * r + c * w, z]; S.hull([[0.06, 0.05, 0.05], [0.32, 0.13, 0.05], [0.56, 0.15, 0.04]].map(([r, w, z]) => [f(r, -w, -z), f(r, -w, -z + 0.015), f(r, w, z), f(r, w, z - 0.015)]), C, STEELM); } S.box(0, 0, 0, 0.09, 0.09, 0.08, [0.55, 0.33, 0.03], [0.45, 0.4, 0]); return S; },
  // 外れて落ちた格子と、天井に開いた口のふち
  hatchA() { const S = new Shape(); for (const s of [-1, 1]) { S.slab(s * 0.72, 0, 0, 0.09, 0.05, 0.80, HAZARD, [0.5, 0.2, 0]); S.slab(0, 0, s * 0.72, 0.80, 0.05, 0.09, HAZARD, [0.5, 0.2, 0]); S.slab(s * 0.60, -0.055, 0, 0.02, 0.01, 0.55, [0.2, 1.0, 0.55], LAMP(2.4)); } S.slab(0, 0.045, 0, 0.66, 0.01, 0.66, [0.004, 0.004, 0.005], [0.95, 0, 0]); return S; },
  slatA() { const S = new Shape(); for (const s of [-1, 1]) { S.slab(s * 0.64, 0, 0, 0.05, 0.03, 0.68, STEEL, STEELM); S.slab(0, 0, s * 0.64, 0.68, 0.03, 0.05, STEEL, STEELM); } for (let i = -4; i <= 4; i++) S.slab(i * 0.14, 0, 0, 0.02, 0.02, 0.62, [0.13, 0.14, 0.15], STEELM); return S; },
  // 掃除ロボット。前は -Z
  sweepA() {
    const S = new Shape(), C = [0.42, 0.25, 0.03], M = [0.45, 0.3, 0]; S.loft([[-0.52, 0.50, 0.10, 0.36], [-0.40, 0.60, 0.26, 0.42], [0.35, 0.60, 0.30, 0.44], [0.55, 0.45, 0.20, 0.40]], C, M, 16, 3); S.slab(0, 0.50, -0.50, 0.40, 0.085, 0.03, [0.01, 0.01, 0.012], [0.2, 0.3, 0]); S.slab(0, 0.50, -0.535, 0.30, 0.022, 0.006, [1.0, 0.10, 0.04], LAMP(4)); S.slab(0, 0.76, 0.05, 0.30, 0.03, 0.30, PLANK2, STEELM);
    for (const s of [-1, 1]) { S.slab(s * 0.62, 0.22, 0.02, 0.06, 0.16, 0.45, [0.03, 0.03, 0.03], [0.9, 0, 0]); for (let i = 0; i < 4; i++) S.slab(s * 0.605, 0.46, -0.24 + i * 0.16, 0.01, 0.10, 0.03, [0.02, 0.02, 0.02], [0.8, 0, 0]); S.path([[s * 0.42, 0.42, -0.45], [s * 0.52, 0.34, -0.66], [s * 0.40, 0.20, -0.78]], [0.045, 0.04, 0.03], STEEL, METAL, 8); } return S;
  },
  brushA() { const S = new Shape(); for (let i = 0; i < 12; i++) { const a = i * 0.5236, c = Math.cos(a), s = Math.sin(a); S.tube([c * 0.05, 0, s * 0.05], [c * 0.29, -0.05, s * 0.29], 0.022, 0.010, i % 2 ? [0.35, 0.30, 0.22] : [0.16, 0.14, 0.12], [0.9, 0, 0], 5); } S.tower(0, 0, [[-0.02, 0.07], [0.05, 0.07]], STEEL, METAL, 10); return S; },
  // 外へ出る格子
  lastA() { const S = new Shape(); for (const s of [-1, 1]) { S.slab(s * 0.90, 0.62, 0, 0.07, 0.60, 0.05, STEEL, STEELM); S.slab(0, 0.62 + s * 0.56, 0, 0.95, 0.06, 0.05, STEEL, STEELM); } for (let i = 0; i < 9; i++) S.slab(0, 0.17 + i * 0.112, 0, 0.84, 0.018, 0.035, [0.12, 0.13, 0.14], STEELM); return S; },
});

{ const build = Depot.build, town = Depot.buildTown, top = Depot.top, shape = Depot.shape; Object.assign(Depot, {
  attic: null,
  build(...a) { this.attic = null; return build.apply(this, a); }, buildTown(...a) { this.attic = null; return town.apply(this, a); },
  top(k) { return this.attic ? ATTIC.top : top.call(this, k); },
  shape() { return this.attic ? this.shapeAttic() : shape.call(this); },
  // 屋根裏の道を組み立てる
  buildAttic(seed, wave) {
    const R = makeRng(seed * 131 + 7), W = 13, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), cells = [], A = { rows: [], way: [], traps: [], lamps: [] }; let i = 6, k = 1, side = R() < 0.5 ? 1 : -1; const kinds = ['', 'slat', 'fan', 'shot', 'jet', 'slat', wave > 1 ? 'fan' : 'jet', wave > 3 ? 'jet' : ''], len = { '': 3, slat: 5, fan: 4, shot: 6, jet: 4 }; if (wave > 4) kinds.splice(6, 0, 'shot');
    kinds.forEach((kind, n) => { const n0 = len[kind], a = k; for (let q = 0; q < n0; q++) cells.push([i, k++]); if (kind) A.traps.push({ kind, i, a, b: k - 1, t: R() * 3, n }); if (n === kinds.length - 1) return; let to = i + side * ri(2, 3); if (to < 1 || to > W - 2) { side = -side; to = i + side * ri(2, 3); } while (i !== to) { cells.push([i, k]); i += Math.sign(to - i); } cells.push([i, k++]); side = R() < 0.65 ? -side : side; });
    Object.assign(this, { rooms: [], doors: [], drums: [], lamps: [], beams: [], kits: [], lockers: [], vents: [], ladders: [], tower: null, doorAt: new Map(), spots: [], sky: false, seed }); this.rooms = [{ r: 0, i0: 1, i1: W - 2, k0: 0, k1: k, kind: 'attic', enter: 6 }]; DEPOT.W = W; this.x0 = -13; this.L = k + 1; const H = this.H = new Float32Array(W * this.L).fill(DEPOT.wall); for (const [x, y] of cells) H[y * W + x] = 0;
    A.cells = cells; A.way = cells.map((c) => this.at(...c)); A.start = A.way[0]; this.goal = cells[cells.length - 1]; const g = this.at(...this.goal); A.exit = g[2] - 0.95;
    for (const o of A.traps) { const p = this.at(o.i, o.a), q = this.at(o.i, o.b); o.x = p[0]; o.z0 = p[2] + 1; o.z1 = q[2] - 1; if (o.kind === 'slat') { o.z0 -= 2; o.z1 += 2; o.gait = {}; } o.z = (o.z0 + o.z1) / 2; }
    A.slat = (x, y) => A.traps.some((o) => o.kind === 'slat' && o.i === x && y > o.a && y < o.b);
    cells.forEach(([x, y], n) => { if (n % 5 === 1 && !A.slat(x, y)) { const p = this.at(x, y); this.lamps.push({ p: [p[0], ATTIC.top - 0.10, p[2]], c: n % 10 === 1 ? [0.50, 0.20, 0.05] : [0.12, 0.19, 0.30], r: 5, s: n, small: true, flick: R() < 0.2 }); } });
    for (const n of [0.36, 0.72]) { const m = Math.floor(cells.length * n); for (let q = m; q < cells.length - 2; q++) if (!A.traps.some((o) => o.i === cells[q][0] && cells[q][1] >= o.a && cells[q][1] <= o.b)) { this.kits.push({ p: this.at(...cells[q]) }); break; } }
    this.attic = A; this.dirty = this.gridDirty = true;
  },
  shapeAttic() {
    const S = new Shape(), A = this.attic, R = makeRng(this.seed + 3), T = ATTIC.top, C = [0.23, 0.24, 0.25], M = [0.40, 0.45, 0], F = [0.40, 0.35, 0], h = ATTIC.half, g = (1 - h) / 2, e = (1 + h) / 2; for (const [i, k] of A.cells) {
      const c = this.at(i, k), slat = A.slat(i, k); if (!slat) S.slab(c[0], -0.02, c[2], 1, 0.02, 1, [0.17, 0.175, 0.18], F); else { for (let q = 0; q < 10; q++) S.slab(c[0], -0.02, c[2] - 0.9 + q * 0.2, 1, 0.02, 0.028, STEEL, STEELM); for (const s of [-1, 0, 1]) S.slab(c[0] + s * 0.95, -0.03, c[2], 0.035, 0.03, 1, STEEL, STEELM); }
      for (const a of [-1, 1]) for (const b of [-1, 1]) S.slab(c[0] + a * e, T / 2, c[2] + b * e, g, T / 2, g, C, M); S.slab(c[0], T + 0.02, c[2], 1, 0.02, 1, C, M); const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => this.h(i + a, k + b) < 9);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b], n) => { const x = c[0] + a, z = c[2] - b; if (!open[n] && b === 1 && i === this.goal[0] && k === this.goal[1]) return; if (!open[n]) { const X = c[0] + a * e, Z = c[2] - b * e; S.slab(X, T / 2, Z, a ? g : 1, T / 2, a ? 1 : g, C, M); for (const u of [-0.5, 0.5]) S.slab(X - a * (g + 0.015) + (a ? 0 : u), T / 2, Z + b * (g + 0.015) + (a ? u : 0), a ? 0.02 : 0.03, T / 2, a ? 0.03 : 0.02, PLANK2, STEELM); if (R() < 0.35) S.slab(X - a * (g + 0.04), T * 0.8, Z + b * (g + 0.04), a ? 0.035 : 1, 0.035, a ? 1 : 0.035, R() < 0.5 ? RUST : STEEL, STEELM); return; }
        for (const s of [-1, 1]) S.slab(x + (a ? 0 : s * (h - 0.02)), T / 2, z + (a ? s * (h - 0.02) : 0), a ? 0.05 : 0.04, T / 2, a ? 0.04 : 0.05, STEEL, STEELM); S.slab(x, T - 0.03, z, a ? 0.05 : 1, 0.04, a ? 1 : 0.05, STEEL, STEELM); });
    }
    for (const l of this.lamps) S.slab(l.p[0], l.p[1] + 0.06, l.p[2], 0.24, 0.035, 0.09, PLANK2, STEELM);
    {   // 出口の外。月と星、遠くの岩山
      const g = this.at(...this.goal), z = A.exit - 9, q = (x, y, w, h, c, d = 0) => S.slab(g[0] + x, y, z + d, w, h, 0.02, c, LAMP(1)); q(0, 2, 16, 7, [0.012, 0.022, 0.050]); q(0, -1.5, 16, 3, [0.020, 0.036, 0.075], 0.05); for (let i = 0; i < 70; i++) { const s = 0.012 + R() * 0.02, v = 0.4 + R() * 0.8; q((R() - 0.5) * 22, R() * 7, s, s, [0.7 * v, 0.8 * v, v], 0.08); } S.d.push(...new Shape().tower(0, 0, [[0, 1.0], [0.02, 1.0], [0.03, 0.01]], [0.80, 0.86, 0.95], LAMP(0.9), 28).d.reduce((o, v, j, d) => { if (j % 12 === 0) o.push(g[0] - 1.1 + d[j] * 0.62, 1.55 + d[j + 2] * 0.62, z + 0.12 + d[j + 1], 0, 0, 1, ...d.slice(j + 6, j + 12)); return o; }, []));
      for (let i = 0; i < 15; i++) { const x = -10 + i * 1.45, h = 0.7 + R() * 1.1; S.hull([[[g[0] + x - 1.4, -2, z + 0.4], [g[0] + x + 1.4, -2, z + 0.4], [g[0] + x + (R() - 0.5), h - 0.4, z + 0.4]], [[g[0] + x - 1.4, -2, z + 0.7], [g[0] + x + 1.4, -2, z + 0.7], [g[0] + x + (R() - 0.5), h - 0.4, z + 0.7]]], [0.010, 0.013, 0.022], LAMP(1)); }
    }
    for (const o of A.traps) {
      if (o.kind === 'fan') { const n = 28, r = 0.52, y = T / 2, at = (a, k) => { const c = Math.cos(a), s = Math.sin(a), m = k ? Math.min(1 / Math.max(1e-4, Math.abs(c)), y / Math.max(1e-4, Math.abs(s))) : r; return [o.x + c * m, y + s * m]; }; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; S.hull([[...at(a, 0), ...at(a, 1), ...at(b, 1), ...at(b, 0)]].flatMap((v) => [0.09, -0.09].map((d) => [[v[0], v[1], o.z + d], [v[2], v[3], o.z + d], [v[4], v[5], o.z + d], [v[6], v[7], o.z + d]])), i % 4 < 2 ? HAZARD : [0.05, 0.05, 0.05], [0.55, 0.1, 0]); } }
      if (o.kind === 'jet') for (const z of [o.z + 0.5, o.z - 0.5]) for (const s of [-1, 1]) { S.tube([o.x + s * 0.76, 0.62, z], [o.x + s * 0.62, 0.62, z], 0.07, 0.10, RUST, STEELM, 10); S.slab(o.x + s * 0.73, 0.62, z, 0.03, 0.17, 0.17, HAZARD, [0.5, 0.2, 0]); }
      if (o.kind === 'slat') {        // 下の部屋。床と壁は、自分で光る色で描く（床下には灯りの計算が届かないため）
        const y = -ATTIC.deep, z = o.z, l = (o.z0 - o.z1) / 2 + 1.6, w = 3.0, G = LAMP(0.30); for (let a = 0; a < 6; a++) for (let b = 0; b < 8; b++) S.slab(o.x - w + (a + 0.5), y - 0.03, z - l + (b + 0.5) * l / 4, 0.485, 0.03, l / 8 - 0.015, [0.24, 0.27, 0.30].map((v) => v * (0.8 + R() * 0.35)), G); for (const s of [-1, 1]) { S.slab(o.x + s * w, y / 2 - 0.1, z, 0.03, ATTIC.deep / 2, l, [0.13, 0.15, 0.17], G); S.slab(o.x, y / 2 - 0.1, z + s * l, w, ATTIC.deep / 2, 0.03, [0.12, 0.14, 0.16], G); }
        for (const s of [-1, 1]) { S.slab(o.x + s * 2.3, y + 0.55, z + l * 0.5 * s, 0.45, 0.55, 0.6, [0.16, 0.10, 0.04], G); S.slab(o.x + s * 2.94, y + 1.5, z - l * 0.3 * s, 0.03, 0.4, 0.9, [0.06, 0.50, 0.60], LAMP(0.8)); }
      }
    } return S;
  },
}); }

const DuctOld = {}; for (const k of ['loose', 'goal', 'able', 'tumble', 'update', 'draw', 'tips', 'layout']) DuctOld[k] = Spy[k]; DuctOld.left = Object.getOwnPropertyDescriptor(Spy, 'left').get;
Object.defineProperty(Spy, 'left', { get() { const A = this.way4 && Depot.attic; return A ? Math.max(0, Math.round(A.way.length * 2 - this.way4.s)) : DuctOld.left.call(this); }, set() {}, configurable: true, enumerable: true });
Object.assign(Spy, {
  way4: null, loot: null,
  loose() { this.way4 = this.loot = null; this.fade = 0; DuctOld.loose.call(this); },
  // データを抜き終えた。ここから逃走が始まる
  goal(dt) {
    if (this.loot) { this.haste(dt); return; } DuctOld.goal.call(this, dt); if (!(this.clear > 0)) return; const D = Depot, ghost = !this.spotted, pure = !this.shots; this.clear = 0; this.hacking = false;
    this.loot = { t: 0, p: D.at(D.goal[0], D.goal[1] - 1), y: 0, rise: null, foes: 0, result: ghost ? `だれにも気づかれなかった！ +2000${this.dodged ? ` ・ やり過ごした ${this.dodged}回` : ''}` : pure ? '一発も撃たずに到達！ +500' : 'データを持ち帰った' }; Game.banner('データを手に入れた!!', '警報だ！ 天井の排気口から、屋根裏へ逃げろ'); Sound.siren(); Sound.clank(); Game.addShake(0.3); this.tip = 0;
  },
  haste(dt) {
    const L = this.loot, was = L.t; L.t += dt; L.y = Math.max(0, L.y - 0); this.hot = Math.max(this.hot, 1); if (was < 0.7 && L.t >= 0.7) { Sound.clank(); Sound.thud(0.6); } if (Math.floor(was / 2.4) !== Math.floor(L.t / 2.4)) Sound.pip(0.5, 0);
    // ぐずぐずしていると、兵がかけつける
    if (L.t > 6 + L.foes * 7 && L.foes < 3) { L.foes++; const e = this.send(Depot.rooms[Depot.rooms.length - 1], 'ward', true), o = Depot.doors[Depot.doors.length - 1]; e.p = plus(o.p, [0, 0, 1.6]); if (Depot.over(e.p)) e.p = o.p.slice(); e.p[1] = 0; }
  },
  under() { const L = this.loot; return L && L.rise === null && L.t > 0.7 && !this.busy() && !this.box && Math.hypot(L.p[0] - Player.p[0], L.p[2] - Player.p[2]) < 1.7 && this.y < 0.5; },
  able() { return this.under() ? ['attic', '入る'] : DuctOld.able.call(this); },
  tumble(c) { if (this.under()) { const L = this.loot; L.rise = 0; L.from = Player.p.slice(); Player.v = [0, 0, 0]; this.rollT = -1; this.air = false; this.bolts = []; Sound.burst(0.14, 1500, 500, 0.14, 'lowpass'); Sound.clank(); return; } DuctOld.tumble.call(this, c); },
  update(dt) {
    if (this.way4) { this.worm(dt); return; } if (!this.loot || this.loot.rise === null) { DuctOld.update.call(this, dt); return; }
    // 天井の口へ、よじ登る
    const L = this.loot, G = Game, P = Player; dt = Math.min(dt, 0.1); G.time += dt; G.shake = Math.max(0, G.shake - dt * 2); G.inv = 0.3; L.rise += dt; input.jumpPressed = input.dashPressed = false; Music.step(); const k = clamp(L.rise / ATTIC.rise, 0, 1), y = lerp(0, 2.25, smooth(0.15, 1, k)); P.p = [lerp(L.from[0], L.p[0], smooth(0, 0.4, k)), y, lerp(L.from[2], L.p[2], smooth(0, 0.4, k))]; this.y = y; P.pitch = damp(P.pitch, 0.35, 5, dt); this.mant = { a: [P.p[0], y, P.p[2] + 0.3], b: [P.p[0], y + 1.15, P.p[2]], t: 0.35 }; this.fade = smooth(0.72, 1, k); if (k >= 1) this.intoAttic();
  },
  intoAttic() {
    const D = Depot, P = Player, G = Game; D.buildAttic(Math.random() * 1e6 | 0, G.wave); const A = D.attic; Object.assign(this, { mant: null, climb: null, air: false, foes: [], bolts: [], bodies: [], bits: [], booms: [], pebbles: [], rings: [], box: null, nearBox: null, armed: false, target: null, y: 0, crouch: 1, cam: null, fcell: '', drawn: null, tip: 0, fade: 1, burst: 0, hot: 5, beamT: 0, duct: { attic: true, v: [], ends: [] } });
    P.p = [A.start[0], 0, A.start[2]]; P.v = [0, 0, 0]; P.yaw = P.pitch = 0; this.yaw = 0; this.way4 = { s: 0, seg: 0, step: 0, foe: { s: -13, on: false, t: 0, stun: 0, seen: false }, field: D.field(D.goal), roll: 0, still: 0, out: null, tight: 0, holes: [], look: 0 }; G.heal(20); G.banner('屋根裏の排気口', 'はって進み、外へ出ろ');
  },
  // 道にそった、進み具合
  along(p) { const W = Depot.attic.way, w = this.way4; let b = 1e9, s = w.s, at = w.seg; for (let i = Math.max(0, w.seg - 3); i < Math.min(W.length - 1, w.seg + 5); i++) { const a = W[i], c = W[i + 1], dx = c[0] - a[0], dz = c[2] - a[2], u = clamp(((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / 4, 0, 1), l = Math.hypot(p[0] - a[0] - dx * u, p[2] - a[2] - dz * u); if (l < b - 1e-3) { b = l; s = (i + u) * 2; at = i; } } w.seg = at; return s; },
  spot4s(s) { const W = Depot.attic.way, k = clamp(s / 2, 0, W.length - 1.001), i = Math.floor(k), a = W[i], b = W[i + 1], u = k - i; return { p: a.map((x, j) => lerp(x, b[j], u)), d: V.norm(minus(b, a)) }; },

  worm(dt) {
    const G = Game, P = Player, T = Touch.on, k = (...c) => c.some((x) => keys.has(x)) ? 1 : 0; let f = clamp(k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') + Touch.f, -1, 1), x = clamp(k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA') + Touch.r * (Math.abs(Touch.r) > 0.25 ? 0.8 : 0), -1, 1); if (input.jumpPressed || input.dashPressed) this.burst = T ? 1.6 : 0.7; const run = k('ShiftLeft', 'ShiftRight', 'Space'); input.jumpPressed = input.dashPressed = false;
    if (G.dead) { G.deadT += dt; f = x = 0; if (G.deadT > 2.1) { gameOver(); return; } } dt = Math.min(dt, 0.1); const n = Math.max(1, Math.ceil(dt * 60 - 0.01)); for (let i = 0; i < n && this.way4; i++) this.inch(dt / n, f, x, run); if (!this.way4) return;
    G.shake = Math.max(0, G.shake - dt * 2.2); G.inv -= dt; G.beatT = G.hp > 0 && G.hp <= 30 ? (G.beatT || 0) - dt : 0; if (G.beatT < 0) { G.beatT = 1; Sound.beat(); } Sound.update(0, 0); Music.step();
  },
  inch(dt, f, x, run) {
    const G = Game, P = Player, D = Depot, A = D.attic, w = this.way4, C = ATTIC; G.time += dt; this.tip += dt; this.burst -= dt; this.fade = Math.max(0, this.fade - dt * 1.8); this.hot = 5; this.alarmK = damp(this.alarmK || 0, 0.35, 2, dt); this.seen = 0; for (const b of this.bits) { b.t += dt; b.v[1] -= 9 * dt; b.p = plus(b.p, b.v, dt); } this.bits = this.bits.filter((b) => b.t < b.life);
    if (w.out !== null) { this.leaveAttic(dt); return; }
    const fast = run || this.burst > 0; P.yaw -= x * C.turn * dt; P.pitch = clamp(P.pitch, -0.35, 0.35);
    // 前へ進んでいる間は、道の向きへ自然に曲がる
    if (f > 0.2 && Math.abs(x) < 0.3) { const d = D.downhill(w.field, P.p); if (d) { const e = wrap(Math.atan2(-d[0], -d[2]) - P.yaw); if (Math.abs(e) < 2) P.yaw += clamp(e, -2.6 * dt, 2.6 * dt); } } const H = this.dir(P.yaw), v = f * (f < 0 ? 0.7 : 1) * (fast ? C.rush : C.crawl) * (w.stick > 0 ? 0.35 : 1); w.stick = (w.stick || 0) - dt;
    const pull = 0.72 + 0.42 * Math.sin(w.step * Math.PI * 2) ** 2, was = P.p.slice(); P.v = P.v.map((q, i) => damp(q, H[i] * v * pull, 14, dt)); P.p[0] += P.v[0] * dt; P.p[2] += P.v[2] * dt; D.slide(P.p, C.r); P.p[1] = this.y = 0;
    for (const o of A.traps) if (o.kind === 'fan') this.fanGate(o, was, dt);
    const go = Math.hypot(P.p[0] - was[0], P.p[2] - was[2]) / dt; this.speed = damp(this.speed, go, 12, dt); this.gone += go * dt; this.yaw += wrap(P.yaw - this.yaw) * (1 - Math.exp(-9 * dt)); const st = w.step; w.step += go * dt * 0.62; if (Math.floor(st * 2) !== Math.floor(w.step * 2)) { Sound.tone(fast ? 0.07 : 0.045, 210, 140, 0.10, 'triangle'); Sound.burst(fast ? 0.09 : 0.05, 900, 300, 0.09, 'lowpass'); }
    w.s = this.along(P.p); if (G.dead) return; for (const q of D.kits) if (!q.got && Math.hypot(q.p[0] - P.p[0], q.p[2] - P.p[2]) < 0.9 && G.hp < 100) { q.got = true; G.heal(30); Sound.heal(); }
    for (const o of A.traps) { o.t += dt; if (Math.abs(o.z - P.p[2]) < 22) this[o.kind + '4'](o, dt, go); } this.chase5(dt); for (const h of w.holes) h.t += dt;
    if (P.p[2] < A.exit + 0.75 && Math.abs(P.p[0] - D.at(...D.goal)[0]) < 1) { w.out = 0; w.kick = false; P.v = [0, 0, 0]; G.score += 1000; this.tip = 99; }
  },
  // 格子の床。下の兵が灯りを上へ向ける
  slat4(o, dt, go) {
    const P = Player, C = ATTIC, u = o.t % C.look, was = o.lit; o.lit = u < C.lit; o.soon = u > C.look - 0.7; const over = P.p[2] < o.z0 + 0.3 && P.p[2] > o.z1 - 0.3 && Math.abs(P.p[0] - o.x) < 1.1; if (o.lit && !was && over) Sound.tone(0.08, 480, 720, 0.16, 'triangle'); if (!over || Game.dead) { o.heat = 0; return; }
    o.heat = o.lit && u > 0.22 && go > 0.45 ? (o.heat || 0) + dt : Math.max(0, (o.heat || 0) - dt * 2); if (o.heat > 0.20) { o.heat = -0.38; if (!o.told) { o.told = true; Game.sfx('見つかった!!', 1.2); } this.pierce([P.p[0] + (Math.random() - 0.5) * 0.7, 0, P.p[2] - 0.2 + (Math.random() - 0.5) * 0.7], 7 + Math.min(4, Game.wave * 0.4)); } if (o.lit && go < 0.3 && u > C.lit - 0.05 && !o.calm) { o.calm = true; Game.score += 200; Game.sfx('やり過ごした!', 1.2); }
  },
  pierce(p, d) { this.way4.holes.push({ p, t: 0 }); if (this.way4.holes.length > 26) this.way4.holes.shift(); Sound.shot(0.5); Sound.clank(); this.spark(p, 7, 5); if (d) this.hurt(d, plus(p, [0, 0.3, 0])); },
  // 換気扇
  turn4(o) { const u = o.t % ATTIC.fan, k = ATTIC.fan - ATTIC.stop; return u < k ? smooth(0, 0.25, u) * (1 - smooth(k - 0.45, k, u)) : 0; },
  fanGate(o, was, dt) { const P = Player, z = P.p[2] - o.z; if (Math.abs(z) > 0.8 || Math.abs(P.p[0] - o.x) > 1.2) return; if (Math.abs(z) < 0.45) P.p[0] = o.x + clamp(P.p[0] - o.x, -0.16, 0.16); if (this.turn4(o) < 0.12 || Math.abs(z) > 0.32) return; if (Game.inv <= 0 && !Game.dead) { this.hurt(14, [P.p[0], 0.5, o.z]); Sound.clank(); } P.p[2] = o.z + Math.sign(was[2] - o.z || 1) * 0.95; P.v = [0, 0, 0]; },
  fan4(o, dt) { const v = this.turn4(o); o.a = (o.a || 0) + (0.25 + v * 17) * dt; const l = Math.abs(o.z - Player.p[2]); if ((o.hum = (o.hum || 0) - dt) < 0 && v > 0.3 && l < 9) { o.hum = 0.11; Sound.burst(0.10 * (1 - l / 9), 420, 180, 0.09, 'lowpass'); } },
  // 蒸気
  jet4(o, dt) { const u = o.t % ATTIC.jet, was = o.on; o.on = u < ATTIC.blow; o.soon = u > ATTIC.jet - 0.45; const P = Player, l = Math.abs(o.z - P.p[2]); if (o.on && !was && l < 9) Sound.burst(0.26 * (1 - l / 9), 5200, 2600, 0.9); if (o.on && u > 0.12 && l < 0.85 && Math.abs(P.p[0] - o.x) < 1.1 && Game.inv <= 0 && !Game.dead) { this.hurt(9, [P.p[0], 0.5, P.p[2]]); Game.sfx('熱い!!', 1.1); this.way4.stick = 0.25; } },
  // 床を撃ちぬかれる所。後ろから弾の列が追ってくる
  shot4(o, dt) {
    const P = Player; if (!o.on && !o.done && P.p[2] < o.z0 - 0.9 && P.p[2] > o.z1 && Math.abs(P.p[0] - o.x) < 1.1) { o.on = true; o.front = P.p[2] + 3.4; Game.sfx('床ごしに撃ってきた!!', 1.4); this.tip = 0; } if (!o.on) return; o.front -= (2.75 + Math.min(0.5, Game.wave * 0.05)) * dt; if (o.front < o.z1 + 0.4) { o.on = false; o.done = true; return; }
    if ((o.gun = (o.gun || 0) - dt) < 0) { o.gun = 0.13; const near = o.front < P.p[2] + 0.55 && Math.abs(P.p[0] - o.x) < 1.2 && P.p[2] > o.z1; this.pierce([o.x + (Math.random() - 0.5) * 1.2, 0, o.front + (Math.random() - 0.5) * 0.4], near ? 6 : 0); if (near) o.front = P.p[2] + 1.5; }
  },
  // 追ってくる掃除ロボット
  chase5(dt) {
    const w = this.way4, e = w.foe, gap = w.s - e.s; e.t += dt; e.stun -= dt; if (!e.on) { if (w.s > 7) { e.on = true; e.s = Math.max(-1, w.s - 11); Game.sfx('後ろから何か来る!!', 1.3); Sound.mutter(0.5, 0, true); this.tip = 0; } return; }
    const v = e.stun > 0 ? 0 : clamp(ATTIC.sweep + Math.min(0.5, Game.wave * 0.05) + (gap - 8) * 0.16, 1.2, 4.2); e.v = damp(e.v || 0, v, 4, dt); e.s += e.v * dt; if ((e.hum = (e.hum || 0) - dt) < 0) { e.hum = 0.16; const l = clamp(1 - gap / 12, 0, 1); Sound.burst(0.16 * l, 700 + Math.random() * 300, 260, 0.14, 'lowpass'); if (Math.random() < 0.1) Sound.tone(0.05 * l, 900, 1300, 0.10, 'square'); }
    if (gap < 1.15 && !Game.dead) { Game.inv = 0; this.hurt(13, plus(Player.p, [0, 0.4, 0])); Game.sfx('かまれた!!', 1.3); Sound.clank(); e.s = w.s - 5.5; e.stun = 1.3; }
  },
  // 外への格子を蹴破って、出る
  leaveAttic(dt) {
    const w = this.way4, G = Game, L = this.loot, was = w.out, on = (t) => was < t && w.out >= t; w.out += dt; if (on(0.35)) { w.kick = true; Sound.clank(); Sound.thud(0.9); G.addShake(0.6); G.sfx('蹴破れ!!', 1.5); } if (w.kick) Player.p[2] -= dt * 1.6; if (on(0.9)) { Sound.whoosh(0.5); G.banner(G.label() + ' 突破!!', L.result); } this.fade = Math.max(this.fade, soft(2.6, 3.0, w.out)); if (w.out < 3.1) return;
    this.way4 = this.loot = this.duct = null; G.heal(35); if (!G.next()) { const s = [G.score, G.kills]; this.reset(true); this.fade = 1; [G.score, G.kills] = s; G.banner(G.label(), G.news()); }
  },

  // ---- 描く ----
  draw() { if (this.way4) { this.drawAttic(); return; } if (!this.loot && this.fade > 0) this.fade = Math.max(0, this.fade - 0.03); DuctOld.draw.call(this); },
  drawClimb: ((old) => function (t, spots) { old.call(this, t, spots); const L = this.loot; if (!L || Depot.sky) return; const y = DEPOT.top - 0.06, k = clamp((L.t - 0.45) / 0.35, 0, 1), g = 0.6 + 0.4 * Math.sin(t * 6); Depot.put('hatchA', [L.p[0], y, L.p[2]], [0, 0, 0, 1], 1, { glow: 1 }); Depot.put('slatA', [L.p[0] + k * 0.25, lerp(y - 0.05, 0.05, k * k), L.p[2] + k * 0.9], Space.turnTo(0.4 * k, 0, 0), 1); spots.push({ p: [L.p[0], 2.9, L.p[2]], r: 6, c: [0.4, 3.2 * g, 1.6 * g] }); if (L.t > 0.7 && L.rise === null) { X4(L.p, t); } })(Spy.drawClimb),
  drawAttic() {
    const P = Player, G = Game, t = G.time, dt = clamp(t - (this.drawn ?? t), 0, 0.1), X = Cosmos, D = Depot, A = D.attic, w = this.way4, C = ATTIC; this.drawn = t; if (!D.ready) D.init(); X.begin(); D.items.length = 0; const inside = this.cockpit && !G.dead && w.out === null, wide = innerWidth / innerHeight, tall = wide < 0.8, H = this.dir(P.yaw), R = [-H[2], 0, H[0]], spots = [], blobs = [], near = (z, l) => Math.abs(z - P.p[2]) < l;
    const c = this.cam || (this.cam = { yaw: P.yaw, d: inside ? 0 : 1.9 }); c.yaw += wrap(P.yaw - c.yaw) * (1 - Math.exp(-7 * dt)); const sh = G.effects && !G.calm ? G.shake * G.shake : 0, look = V.norm(this.dir(c.yaw + Math.cos(t * 49) * sh * 0.02, (inside ? 0 : -0.24) + P.pitch * 0.7 + Math.sin(t * 57) * sh * 0.03)), pivot = [P.p[0] + H[0] * 0.25, inside ? 0.50 : 0.84, P.p[2] + H[2] * 0.25], bk = [-Math.sin(c.yaw) * -1, 0, -Math.cos(c.yaw) * -1]; let far = 0; const want = inside ? -0.12 : tall ? 2.6 : 2.3; while (far < want && D.over(plus(pivot, bk, far + 0.28)) < 1) far += 0.06; c.d = damp(c.d, inside ? want : far, far < c.d ? 30 : 5, dt); const eye = plus(pivot, bk, c.d); eye[1] = clamp(eye[1] + (inside ? 0.03 * Math.sin(w.step * 12.6) : 0.20), 0.3, C.top - 0.12);
    const fwd = look, right = V.norm(V.cross(fwd, [0, 1, 0])), up = V.cross(right, fwd), fov = (tall ? 88 : 72) * Math.PI / 180; G.cam = { eye, right, up, fwd, ty: Math.tan(fov / 2), tx: Math.tan(fov / 2) * wide };
    // 主人公。ひじとひざで、はって進む
    { const a = w.step * Math.PI * 2, dead = G.dead ? 1 : 0, sway = Math.sin(a) * 0.10 * (1 - dead), g = Q.yaw(this.yaw + sway), q = Q.mul(g, Space.turnTo(0, -1.36, 0)), o = [Math.cos(this.yaw) * sway * 0.4, 0, -Math.sin(this.yaw) * sway * 0.4], pel = [P.p[0] + o[0], 0.22 + Math.abs(Math.sin(a)) * 0.02, P.p[2] + o[2]], at = (v) => plus([P.p[0], 0, P.p[2]], Q.rot(g, v)), hand = (s) => { const m = a + (s > 0 ? Math.PI : 0); return at([s * (0.27 + 0.05 * Math.max(0, Math.sin(m))), 0.07 + Math.max(0, Math.sin(m)) * 0.10, -0.86 + Math.cos(m) * -0.20]); }, leg = (s) => { const k = Math.max(0, Math.sin(a + (s > 0 ? 0 : Math.PI))) * (1 - dead); return [s * (0.13 + 0.10 * k), -0.86 + 0.34 * k, -0.02]; }, kick = w.out !== null ? soft(0.15, 0.4, w.out) : 0;
      Swinger.figure(this.guise || 'hero', inside ? plus(pel, H, -0.45) : pel, q, { to: D, size: 1 / VINE.size, L: hand(-1), R: hand(1), hintL: [-0.9, -0.2, 0.3], hintR: [0.9, -0.2, 0.3], legL: leg(-1), legR: leg(1), knee: true, headPitch: dead ? 0 : 0.95, headYaw: 0, noHead: inside, noLegs: inside }, { flash: G.inv > 0 && Math.sin(t * 50) > 0.2 ? 0.15 : 0, glow: 1 }); blobs.push([P.p[0], P.p[2], 2.2]);
      spots.push({ p: plus([P.p[0], 0.62, P.p[2]], H, 0.62), r: 11, c: [1.1, 1.05, 0.95], dir: V.norm([H[0], -0.10 + P.pitch * 0.5, H[2]]), cut: 0.62 }); spots.push({ p: plus([P.p[0], 1.05, P.p[2]], H, -0.7), r: 3.2, c: [0.34, 0.37, 0.42] }); if (kick) X.light(plus(P.p, [0, 0.5, -0.8]), 0.5, [0.2, 0.25, 0.3]); }
    for (const q of D.kits) if (!q.got && near(q.p[2], 24)) { D.put('medkit', plus(q.p, [0, 0.42 + Math.sin(t * 2) * 0.04, 0]), Q.yaw(t * 1.4), 0.9); X.light(plus(q.p, [0, 0.42, 0]), 0.5, [0.02, 0.22, 0.07]); }
    for (const o of A.traps) {
      if (!near(o.z, 24)) continue; const l = (o.z0 - o.z1) / 2;
      if (o.kind === 'fan') { const v = this.turn4(o); D.put('fanA', [o.x, C.top / 2, o.z], Q.mul([0, 0, Math.sin(o.a / 2), Math.cos(o.a / 2)], [0, 0, 0, 1]), 1); const c = v > 0.1 ? [2.6, 0.25, 0.1] : [0.15, 2.0, 0.7]; for (const s of [-1, 1]) X.light([o.x + s * 0.62, C.top - 0.10, o.z + 0.12], 0.07, c); spots.push({ p: [o.x, 0.9, o.z - 1.3], r: 4, c: v > 0.1 ? [0.75, 0.16, 0.07] : [0.12, 0.70, 0.36] }); }
      if (o.kind === 'jet') { for (const s of [-1, 1]) for (const z of [0.5, -0.5]) { const p = [o.x + s * 0.60, 0.62, o.z + z]; if (o.soon) X.light(p, 0.16, [1.8, 0.6, 0.1]); if (o.on) for (let i = 0; i < 11; i++) { const u = (t * 2.6 + i / 11 + z) % 1; X.light([p[0] - s * u * 1.0, 0.62 + Math.sin(i * 7 + t * 5) * 0.20 * u + u * 0.18, p[2] + Math.cos(i * 5 + t * 4) * 0.22 * u], 0.08 + u * 0.30, [0.22, 0.23, 0.25].map((x) => x * (1 - u))); } } spots.push({ p: [o.x, 1.0, o.z + 1.2], r: 3.5, c: o.on ? [0.55, 0.28, 0.14] : [0.16, 0.24, 0.24] }); }
      if (o.kind === 'slat') {
        const walk = Math.sin(t * 0.5 + o.n) * (l - 0.6), e = [o.x + 0.35, -C.deep, o.z + walk], y = Math.cos(t * 0.5 + o.n) > 0 ? Math.PI : 0, g = Q.yaw(o.lit ? 0 : y), pel = plus(e, [0, 1.0, 0]), at = (v) => plus(pel, Q.rot(g, v)), s = o.lit ? 0 : Math.sin(t * 5) * 0.2, to = V.norm(minus([P.p[0], 0, clamp(P.p[2], o.z1, o.z0)], plus(e, [0, 1.5, 0])));
        Swinger.figure('ward', pel, g, { to: D, size: 1 / VINE.size, L: plus(plus(pel, [0, 0.45, 0]), o.lit ? to : Q.rot(g, [-0.1, -0.1, -1]), 0.5), R: at([0.2, 0.3, -0.25]), hintR: [0.8, -0.6, 0.2], hintL: [-0.8, -0.5, 0.2], legL: [-0.11, -0.9, s], legR: [0.11, -0.9, -s], headPitch: o.lit ? 0.9 : -0.2 }, { glow: 1.4 });
        const b = o.lit ? [1.0, 0.86, 0.55] : o.soon ? [0.7, 0.30, 0.05] : [0.16, 0.20, 0.24], z = o.lit ? clamp(P.p[2], o.z1, o.z0) : o.z; if (o.lit) { const a = plus(e, [0, 1.6, 0]), d = minus([P.p[0] * 0.5 + o.x * 0.5, 1.2, z], a); for (let i = 1; i < 12; i++) X.light(plus(a, d, i / 11), 0.12 + i * 0.05, b.map((x) => x * 0.13)); for (let i = 0; i < 6; i++) X.light([o.x - 0.6 + i * 0.24, 0.45, z + Math.sin(i * 9) * 0.4], 0.05, b.map((x) => x * 0.5), 0, [0, 0.55, 0]); }
        spots.push({ p: [o.x, 0.12, z], r: o.lit ? 6 : 4, c: b.map((x) => x * (o.lit ? 1.5 : 1.2)) });
      }
    }
    for (const h of w.holes) { const k = h.t < 0.08 ? 1 : 0.30; if (near(h.p[2], 14)) { X.light(plus(h.p, [0, 0.65, 0]), 0.022, [2.2 * k, 1.7 * k, 0.9 * k], 0, [0, 0.65, 0]); X.light(plus(h.p, [0, 0.02, 0]), 0.07, [1.6, 1.0, 0.4].map((x) => x * k * 2)); } }
    { const e = w.foe; if (e.on && e.s > -1) { const { p, d } = this.spot4s(Math.max(0, e.s)); if (V.len(minus(p, eye)) < 20) { const y = Math.atan2(-d[0], -d[2]); e.yaw = e.yaw === undefined ? y : e.yaw + wrap(y - e.yaw) * Math.min(1, dt * 6); const g = Q.yaw(e.yaw + Math.sin(t * 9) * 0.03), at = (v) => plus(p, Q.rot(g, v)); D.put('sweepA', plus(p, [0, Math.abs(Math.sin(t * 17)) * 0.015, 0]), g, 1, { glow: 0.8 + 0.4 * Math.sin(t * 12) }); for (const s of [-1, 1]) D.put('brushA', at([s * 0.40, 0.14, -0.80]), Q.yaw(t * 16 * s), 1); X.light(at([0, 0.5, -0.56]), 0.28, [1.8, 0.12, 0.04]); spots.push({ p: at([0, 0.55, -0.8]), r: 5, c: [1.3, 0.12, 0.04] }); } } const gap = w.s - e.s; if (e.on && gap < 5) { const k = clamp((5 - gap) / 4, 0, 1) * (0.7 + 0.3 * Math.sin(t * 12)); for (const s of [-1, 1]) X.light(plus(plus(eye, fwd, 0.7), right, s * 0.75 * Math.min(1, wide)), 0.42, [0.55 * k, 0.03 * k, 0.01 * k]); } }
    { const g = D.at(...D.goal), z = A.exit; if (near(z, 40)) { const k = w.kick ? w.out - 0.35 : 0; D.put('lastA', [g[0], k ? 0.1 - k * k * 6 : 0, z - k * 5], Space.turnTo(0, -k * 5, 0), 1);  for (let i = 0; i < 5; i++) X.light([g[0] - 0.5 + i * 0.25, 0.60, z + 0.75], 0.05, [0.10, 0.16, 0.24], 0, [0, -0.25, 0.7]); spots.push({ p: [g[0], 0.9, z + 0.5], r: 7, c: [0.45, 0.80, 1.35] }); if (w.kick) X.light([g[0], 0.65, z - 1.5], 2.2, [0.5, 0.8, 1.2].map((x) => x * Math.min(1, k * 3) * 0.4)); } }
    for (const b of this.bits) { const k = 1 - b.t / b.life; X.light(b.p, 0.018 * (0.5 + b.s), [7 * k + 0.3, 3 * k * k, 0.8 * k * k * k], 0, b.v.map((x) => x * 0.018)); }
    for (let i = 0; i < 26; i++) { const r = (n) => ((Math.sin(i * 91.7 + n * 37.3) * 43758.5) % 1 + 1) % 1, m = plus(plus([P.p[0], 0.1 + r(2) * 1.0, P.p[2]], H, 0.8 + r(1) * 5), R, (r(3) - 0.5) * 1.5 + Math.sin(t * 0.5 + i) * 0.1); X.light(m, 0.005, [0.12, 0.12, 0.12]); }
    for (const l of D.lamps) if (Math.hypot(l.p[0] - eye[0], l.p[2] - eye[2]) < 26) X.light(l.p, 0.07, l.c.map((x) => x * 1.6), 0, [0.22, 0, 0]);
    const { keep } = D.choose(eye, t, spots, 0.3); this.blasts(); D.frame({ p: eye, right, up, fwd, fov }, t, { lights: keep, blobs, alarm: 0.35 }); this.can = ['none', '急ぐ']; this.hud();
  },
  tips() {
    const T = Touch.on, w = this.way4, L = this.loot; if (!w) { if (L && L.rise === null) return this.under() ? `<b>排気口</b>${T ? '「入る」' : 'スペース'}で、天井の中へ` : '<b>警報だ！</b>緑の光の下へ。天井の排気口から逃げろ'; return DuctOld.tips.call(this); } if (w.out !== null) return '';
    const z = Player.p[2], o = Depot.attic.traps.find((o) => z < o.z0 + 2.2 && z > (o.kind === 'fan' || o.kind === 'jet' ? o.z : o.z1) && Math.abs(Player.p[0] - o.x) < 1.2); if (o?.kind === 'shot') return o.on ? `<b>床ごしに撃たれている！</b>${T ? '「急ぐ」' : 'Shift'}で前へ` : ''; if (w.foe.on && w.s - w.foe.s < 3.2) return `<b>後ろだ！</b>${T ? '「急ぐ」' : 'Shift'}で引き離せ`; if (o?.kind === 'slat') return o.lit ? '<b>止まれ！</b>灯りが上を向いている間は、動くと撃たれる' : '<b>格子の床</b>下に兵がいる。灯りが上を向いたら、ぴたりと止まれ'; if (o?.kind === 'fan') return '<b>換気扇</b>羽根が止まり、緑の灯になったらくぐれ'; if (o?.kind === 'jet') return '<b>蒸気</b>止んだ間に通り抜けろ';
    return this.tip < 6 ? (T ? '<b>ほふく前進</b>スティックを上へ。「急ぐ」で速くはう' : '<b>ほふく前進</b>↑ で前へ。Shift を押している間は速い') : '';
  },
});
// 天井の口の真下を示す、緑の光
function X4(p, t) { const k = 0.6 + 0.4 * Math.sin(t * 6), X = Cosmos; X.light([p[0], 1.7, p[2]], 0.10, [0.1, 0.60 * k, 0.28 * k], 0, [0, 1.6, 0]); X.light([p[0], 0.06, p[2]], 1.1, [0.02, 0.34 * k, 0.14 * k]); }
