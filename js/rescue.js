'use strict';
// 夜の町の目的。市場の牢にとらわれた通信士のニナを助け出し、いっしょに逃げる（js/town.js、js/market.js、js/roofs.js、js/getaway.js への追加）
//   市場の2つめの広場に牢がある。となりの鉄の柵が道をふさぎ、助け出すまで先へは行けない
//   牢のそばにいるだけで鍵が開く。助けた直後に笛が鳴り、逃走劇が始まる
//   ニナは、主人公が通った跡を、少し後ろからたどる。跳ぶ所も、ロープも、登る所も同じように越える。敵にはねらわれない
const RESCUE = { near: 1.9, time: 2.4, gap: 2.3, fence: 3, wall: 6 };
{ const from = DRESS.hero, to = { J: [0.055, 0.25, 0.27], T: [0.135, 0.115, 0.095], K: [0.075, 0.045, 0.030], B: [0.40, 0.30, 0.13] }; for (const k of ['Torso', 'Arm', 'Fore', 'Thigh', 'Shin']) CLIMBERS['nina' + k] = () => { const S = CLIMBERS['hero' + k](), d = S.d; for (let i = 0; i < d.length; i += 12) for (const c in to) if (from[c].every((x, j) => Math.abs(d[i + 6 + j] - x) < 1e-4)) { for (let j = 0; j < 3; j++) d[i + 6 + j] = to[c][j]; break; } return S; };
  // 顔と、うしろで束ねた髪
  CLIMBERS.ninaHead = () => {
    const S = new Shape(), K = [0.50, 0.32, 0.22], H = [0.12, 0.045, 0.022], M = [0.6, 0, 0]; S.loft([[-0.128, 0.03, 0.05, 0.10], [-0.115, 0.075, 0.105, 0.105], [-0.05, 0.102, 0.135, 0.115], [0.03, 0.105, 0.135, 0.125], [0.10, 0.07, 0.10, 0.13]], K, M, 22); S.box(0, 0.095, -0.128, 0.013, 0.020, 0.014, K, M);
    S.both((s) => { S.box(s * 0.040, 0.128, -0.120, 0.016, 0.011, 0.008, [0.75, 0.74, 0.70], [0.3, 0, 0]); S.box(s * 0.040, 0.128, -0.127, 0.008, 0.010, 0.004, [0.02, 0.015, 0.01], [0.2, 0, 0]); S.box(s * 0.040, 0.152, -0.122, 0.021, 0.004, 0.006, H, M); }); S.box(0, 0.052, -0.120, 0.024, 0.005, 0.006, [0.40, 0.12, 0.10], M);
    S.loft([[-0.105, 0.06, 0.03, 0.215], [-0.06, 0.112, 0.075, 0.195], [0.02, 0.128, 0.130, 0.165], [0.09, 0.115, 0.150, 0.135], [0.140, 0.05, 0.08, 0.13]], H, M, 22); S.path([[0, 0.17, 0.13], [0, 0.15, 0.21], [0, 0.02, 0.235], [0, -0.14, 0.215]], [0.035, 0.050, 0.042, 0.010], H, M, 12); S.path([[0, 0.165, 0.135], [0, 0.160, 0.165]], [0.042, 0.042], [0.75, 0.32, 0.05], M, 12); S.path([[0, -0.06, 0.01], [0, 0.03, 0.0]], [0.052, 0.050], K, M, 12); return S;
  };
}
Object.assign(SHAPES, {
  // 牢。車輪の付いた鉄のおり。前（-Z）の扉は別
  cageBox() {
    const S = new Shape(), I = [0.085, 0.088, 0.095], M = [0.45, 0.6, 0.012], W = [0.13, 0.08, 0.04], N = [0.9, 0, 0.012]; S.slab(0, 0.36, 0, 0.96, 0.07, 0.96, W, N); S.slab(0, 2.62, 0, 0.99, 0.07, 0.99, I, M); S.slab(0, 2.74, 0, 0.80, 0.06, 0.80, I, M);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { S.slab(a * 0.92, 1.49, b * 0.92, 0.05, 1.1, 0.05, I, M); S.tube([a * 0.84, 0.18, b * 0.62], [a * 0.98, 0.18, b * 0.62], 0.18, 0.18, [0.05, 0.05, 0.05], N, 14); }
    for (let i = -3; i <= 3; i++) { for (const a of [-1, 1]) S.tube([a * 0.92, 0.42, i * 0.23], [a * 0.92, 2.58, i * 0.23], 0.022, 0.022, I, M, 6); S.tube([i * 0.23, 0.42, 0.92], [i * 0.23, 2.58, 0.92], 0.022, 0.022, I, M, 6); } for (const a of [-1, 1]) S.slab(a * 0.92, 1.5, 0, 0.03, 0.03, 0.90, I, M); S.slab(0, 1.5, 0.92, 0.90, 0.03, 0.03, I, M); S.slab(0, 2.60, -1.0, 0.45, 0.13, 0.02, [0.55, 0.07, 0.04], N); return S;
  },
  // 扉。左のはしが原点
  cageDoor() { const S = new Shape(), I = [0.10, 0.10, 0.11], M = [0.45, 0.6, 0.012]; for (let i = 0; i <= 7; i++) S.tube([0.02 + i * 0.25, 0.44, 0], [0.02 + i * 0.25, 2.54, 0], 0.024, 0.024, I, M, 6); for (const y of [0.46, 1.5, 2.52]) S.slab(0.9, y, 0, 0.90, 0.035, 0.03, I, M); S.slab(1.66, 1.38, -0.05, 0.10, 0.13, 0.05, [0.62, 0.40, 0.08], [0.35, 0.8, 0.012]); return S; },
  // 道をふさぐ鉄の柵。1マスぶん
  fenceT() { const S = new Shape(), I = [0.07, 0.073, 0.08], M = [0.45, 0.6, 0.012], Y = [0.70, 0.42, 0.04]; for (let i = 0; i < 6; i++) { const x = -0.84 + i * 0.336; S.tube([x, 0, 0], [x, 2.86, 0], 0.035, 0.035, I, M, 6); S.tower(x, 0, [[2.86, 0.05], [3.08, 0.004]], I, M, 6); } for (const y of [0.3, 2.6]) S.slab(0, y, 0, 1, 0.05, 0.05, I, M); S.slab(0, 1.45, 0, 1, 0.12, 0.045, [0.05, 0.05, 0.05], M); for (let i = 0; i < 4; i++) S.slab(-0.75 + i * 0.5, 1.45, 0, 0.12, 0.10, 0.052, Y, [0.6, 0, 0.012]); return S; },
});

{ const build = Depot.buildTown, shape = Depot.shapeTown; Object.assign(Depot, {
  cage: null, fence: [],
  buildTown(seed, wave) {
    this.cage = null; this.fence = []; build.call(this, seed, wave); const W = DEPOT.W, H = this.H, M = this.market, a = M.street[1], b = M.street[2], m = (i, k) => k * W + i, row = b.k0, wire = this.spire ? this.cellOf(this.spire.b) : [-9, -9];
    for (let i = 1; i < W - 1; i++) if (!H[m(i, row)]) { this.fence.push([i, row]); H[m(i, row)] = RESCUE.wall; this.doorAt.set(m(i, row), { fence: true }); }
    // 牢の置き場所。広場の奥のかべぎわで、通り道をふさがない所
    const all = [], whole = () => { const D = this.field([this.rooms[0].enter, 1]); for (let k = a.k0; k < row; k++) for (let i = 1; i < W - 1; i++) if (!H[m(i, k)] && D[m(i, k)] < 0) return false; return true; };
    for (const k of [row - 1, row - 2, row - 3]) for (let i = 1; i < W - 1; i++) { const d = Math.abs(i - b.m); if (d > 1) all.push([i, k, d + (row - 1 - k) * 1.5]); } all.sort((x, y) => x[2] - y[2]);
    for (const [i, k] of all) { const c = m(i, k), old = H[c]; if (old && !this.stalls.has(c) || Math.hypot(i - wire[0], k - wire[1]) < 2 || this.kits.some((q) => { const e = this.cellOf(q.p); return e[0] === i && e[1] === k; })) continue; const f = [[0, -1], [i < b.m ? 1 : -1, 0]].find(([x, y]) => !H[m(i + x, k + y)]); if (!f) continue; H[c] = RESCUE.fence; if (!whole()) { H[c] = old; continue; } this.stalls.delete(c); const p = this.at(i, k), d = [f[0], 0, -f[1]]; this.cage = { i, k, p, f: d, yaw: Math.atan2(-d[0], -d[2]), door: plus(p, d, 1.75), open: 0 }; this.lamps.push({ p: plus([p[0], 3.05, p[2]], d, 1.1), wall: null, c: [4.6, 2.9, 1.1], r: 9, s: 2, small: true }); break; }
    this.spots = this.spots.filter(([i, k]) => !H[m(i, k)]); this.gridDirty = true;
  },
  // 牢と柵は、建物としては描かない
  shapeTown() { const W = DEPOT.W, L = [...this.fence, ...(this.cage ? [[this.cage.i, this.cage.k]] : [])], keep = L.map(([i, k]) => this.H[k * W + i]); L.forEach(([i, k]) => { this.H[k * W + i] = 0; }); const S = shape.call(this); L.forEach(([i, k], n) => { this.H[k * W + i] = keep[n]; }); return S; },
}); }

const HostOld = {}; for (const k of ['begin', 'step', 'plunge', 'drawTown', 'tips', 'ready', 'goal', 'pair']) HostOld[k] = Town[k];
Object.assign(Town, {
  freed: false,
  begin() { Object.assign(this, { freed: false, low: false, freedT: 0, keyT: 0, picking: false, sunk: 0, nina: null }); HostOld.begin.call(this); const c = Depot.cage; if (c) { c.open = 0; this.nina = { p: [c.p[0], 0.43, c.p[2]], yaw: c.yaw, n: 0, L: 0, trail: [], k: 'jail', gait: {}, v: [0, 0, 0], sp: 0, step: 0 }; } },
  ready() { return this.picking && !this.freed ? this.keyT / RESCUE.time : HostOld.ready.call(this); },
  goal(dt) { if (Depot.cage && !this.freed) return; HostOld.goal.call(this, dt); },
  step(dt, c) {
    HostOld.step.call(this, dt, c); const C = Depot.cage, P = Player; if (!C || !this.nina) return;
    if (this.low) this.sunk = Math.min(1, this.sunk + dt * 1.5); if (!this.low && this.y < 1.5 && Depot.fence[0] && -P.p[2] / 2 > Depot.fence[0][1] + 0.7) this.lower();      // 助けずに柵の先へ出た時は、もどれるように開ける
    if (this.freed) { C.open = Math.min(1, C.open + dt * 2.4); if (!Game.dead) this.follow(dt); return; }
    this.picking = !Game.dead && this.y < 0.5 && !this.busy() && !this.air && Math.hypot(P.p[0] - C.door[0], P.p[2] - C.door[2]) < RESCUE.near; if (!this.picking) return;
    if (!this.keyT) Game.sfx('いま開ける!', 1.2); const was = this.keyT; this.keyT += dt; if (Math.floor(was * 5) !== Math.floor(this.keyT * 5)) Sound.tone(0.07, 1500 + Math.random() * 700, 900, 0.04, 'square'); if (this.keyT >= RESCUE.time) this.free();
  },
  free() {
    const C = Depot.cage, N = this.nina; this.freed = true; this.freedT = 1.5; this.picking = false; this.tip = Math.max(this.tip, 30); Game.score += 1000; Sound.clank(); Sound.heal(); setTimeout(() => Sound.thud(0.6), 420); Game.sfx('助け出した!! +1000', 1.6);
    this.lower(); N.trail = [{ p: N.p.slice(), n: 0, k: '' }]; N.L = N.n = 0; N.k = ''; const d = plus(C.p, C.f, 1.3); d[1] = 0; this.mark4(d, '');
  },
  // 柵を下ろす
  lower() { if (this.low) return; this.low = true; for (const [i, k] of Depot.fence) { Depot.clearCell(i, k); Depot.doorAt.delete(k * DEPOT.W + i); Depot.spots.push([i, k]); } },
  // 主人公が通った跡
  mark4(p, k, r) { const N = this.nina, l = N.trail[N.trail.length - 1], d = V.len(minus(p, l.p)); if (d < 0.2) return; N.L += d; N.trail.push({ p: p.slice(), n: N.L, k, r }); if (N.trail.length > 400) N.trail.splice(0, 100); },
  follow(dt) {
    const N = this.nina, P = Player, l = this.line, c = this.climb, sw = !!(l && l.sw != null), kind = l ? 'rope' : this.wire ? 'wire' : c ? 'climb' : this.air || this.mant ? 'air' : ''; this.mark4([P.p[0], this.y, P.p[2]], kind, l ? l.r : null);
    const T = N.trail, gap = c && c.rope || sw ? 1.7 : l && l.r.kind === 'hand' ? 1.25 : RESCUE.gap, was = N.p.slice(); N.n = sw ? Math.max(N.n, N.L - gap) : Math.min(N.L, N.n + clamp((Math.max(N.L - gap, 1.3) - N.n) * 3.4, 0, 12) * dt); let i = T.length - 1; while (i > 0 && T[i - 1].n > N.n) i--; const B = T[i], A = T[Math.max(0, i - 1)], u = clamp((N.n - A.n) / (B.n - A.n || 1), 0, 1); let q = A.p.map((x, j) => lerp(x, B.p[j], u)); N.k = B.k; N.r = B.r;
    if (sw) { q = [P.p[0], this.y - 1.72, P.p[2] + 0.10]; N.k = 'cling'; } else if (B.k === 'rope' && B.r && B.r.cut) N.k = 'cling';
    N.p = V.len(minus(q, N.p)) > 7 ? q : N.p.map((x, j) => damp(x, q[j], 16, dt)); N.v = N.p.map((x, j) => (x - was[j]) / dt); const v = Math.hypot(N.v[0], N.v[2]), to = v > 0.7 && N.k !== 'climb' ? Math.atan2(-N.v[0], -N.v[2]) : N.k === 'climb' ? this.yaw : Math.atan2(-(P.p[0] - N.p[0]), -(P.p[2] - N.p[2])); N.yaw += clamp(wrap(to - N.yaw), -9 * dt, 9 * dt); N.sp = damp(N.sp, v, 8, dt); N.step += (v + Math.abs(N.v[1])) * dt;
    if (N.k || v > 11) N.gait = {}; else Gait.step(N.gait, N.p[0], -N.p[2], N.v[0], -N.v[2], N.yaw, dt, { wide: 0.10 });
  },
  plunge() { HostOld.plunge.call(this); const N = this.nina; if (!this.freed || Game.dead) return; const p = [Player.p[0], this.y, Player.p[2]]; N.trail = [{ p, n: 0, k: '' }]; N.L = N.n = 0; N.p = plus(p, [0.8, 0, 0.35]); N.k = ''; N.gait = {}; N.v = [0, 0, 0]; },
  // ニナの姿。o があれば、その姿勢
  ninaFig(N, t, o) {
    if (o) { Swinger.figure('nina', o.pel, o.q, { to: Depot, size: 0.95 / VINE.size, ...o }, { glow: 1 }); return; } const p = N.p, g = Q.yaw(N.yaw), go = clamp(N.sp / 2, 0, 1), a = N.step * 2.6, pel = [p[0], p[1] + 0.93 + Math.abs(Math.sin(a)) * 0.03 * go, p[2]], at = (v) => plus(pel, Q.rot(g, v)), fig = (e) => this.ninaFig(N, t, { pel, q: g, hintL: [-0.8, -0.5, 0.3], hintR: [0.8, -0.5, 0.3], legL: [-0.1, -0.86, 0], legR: [0.1, -0.86, -0.04], ...e });
    if (N.k === 'jail') { const w = Math.sin(t * 5) * 0.12, near = Math.hypot(Player.p[0] - p[0], Player.p[2] - p[2]) < 13; return fig({ L: at([-0.20, 0.42, -0.42]), R: near ? at([0.30 + w, 0.98, -0.30]) : at([0.20, 0.36, -0.42]), headPitch: near ? 0 : -0.35 }); }
    if (N.k === 'rope' && N.r) { const d = this.dangle(p, N.r, t + 1, N.n * 0.9, false); return this.ninaFig(N, t, { ...d, pel: [p[0], p[1] + 1.02, p[2]] }); }
    if (N.k === 'cling' || N.k === 'wire') return fig({ q: Q.mul(g, Space.turnTo(0, 0.15, Math.sin(t * 4) * 0.08)), L: at([-0.04, 1.02, -0.06]), R: at([0.05, 0.88, -0.06]), hintL: [-0.8, 0.1, 0.4], hintR: [0.8, 0.1, 0.4], legL: [-0.12, -0.70, -0.22 + Math.sin(t * 5) * 0.12], legR: [0.12, -0.76, 0.10 - Math.sin(t * 5) * 0.12] });
    if (N.k === 'climb') { const s = Math.sin(N.step * 4); return fig({ L: at([-0.16, 0.80 + s * 0.16, -0.30]), R: at([0.16, 0.80 - s * 0.16, -0.30]), hintL: [-0.8, -0.2, 0.3], hintR: [0.8, -0.2, 0.3], legL: [-0.13, -0.62 - s * 0.14, -0.24], legR: [0.13, -0.62 + s * 0.14, -0.24] }); }
    if (N.k === 'air') return fig({ L: at([-0.46, 0.52, -0.12]), R: at([0.46, 0.52, -0.12]), legL: [-0.12, -0.70, -0.32], legR: [0.12, -0.76, 0.22] });
    const s = Math.sin(a) * 0.26 * go, leg = (i) => N.gait.F ? Gait.leg(N.gait, i, (x, y) => [x, p[1], -y], pel, g, 0.95) : [i ? 0.1 : -0.1, -0.86, (i ? -1 : 1) * s]; fig({ L: at([-0.27, 0.10 + go * 0.12, -0.10 - go * 0.10 - s]), R: at([0.27, 0.10 + go * 0.12, -0.10 - go * 0.10 + s]), legL: leg(0), legR: leg(1), q: Q.mul(g, Space.turnTo(0, -0.10 * go, 0)) });
  },
  drawTown(t, spots, eye) {
    HostOld.drawTown.call(this, t, spots, eye); const D = Depot, C = D.cage, X = Cosmos, N = this.nina; if (!C || !N || this.run !== null || this.come !== null) return;
    if (Math.abs(C.p[2] - eye[2]) < 60) {
      const g = Q.yaw(C.yaw), side = Q.rot(g, [-0.92, 0, -0.92]); D.put('cageBox', C.p, g, 1); D.put('cageDoor', plus(C.p, side), Q.yaw(C.yaw + smooth(0, 1, C.open) * 2.0), 1); if (this.sunk < 1) for (const [i, k] of D.fence) { const p = D.at(i, k); D.put('fenceT', [p[0], -3.3 * this.sunk * this.sunk, p[2] + 0.5], [0, 0, 0, 1], 1); }
      if (!this.freed) { const k = 0.6 + 0.4 * Math.sin(t * 4); X.light([C.p[0], 8.5, C.p[2]], 0.13, [1.5 * k, 0.85 * k, 0.12 * k], 0, [0, 5.6, 0]); X.light(plus(plus(C.p, [0, 1.4, 0]), C.f, 1.05), 0.5 + 0.2 * k, [0.16, 0.09, 0.015]); }
    }
    if (N.k === 'cling' && this.line) { const a = [Player.p[0], this.y + SPIRE.hang, Player.p[2]], b = plus(N.p, [0, 0.7, 0]), d = minus(b, a), l = V.len(d); if (X.mesh.ropeU) D.put('ropeU', a, Space.turnTo(Math.atan2(-d[0], -d[2]), Math.asin(clamp(d[1] / l, -1, 1)), 0), [1, 1, l]); }
    if (V.len(minus(N.p, eye)) < 45) { this.ninaFig(N, t); }
  },
  // 帰りのバイク。主人公の後ろに飛び乗る
  pair(p, q, glow, hop, t, o = {}) {
    const at = HostOld.pair.call(this, p, q, glow, hop, t, o); if (this.run === null || !this.freed || !this.nina || o.solo) return at; const N = this.nina, seat = at([0, 0.66, 1.40]), k = clamp(this.run / 1.4, 0, 1); let e;
    if (k >= 1) e = { pel: seat, q: Q.mul(q, Space.turnTo(0, -0.16, 0)), L: o.wave ? at([-0.42 - Math.sin(t * 6) * 0.06, lerp(0.8, 1.72, o.wave), 1.25]) : at([-0.19, 0.80, 0.86]), R: at([0.19, 0.80, 0.86]), legL: [-0.27, -0.50, -0.24], legR: [0.27, -0.50, -0.24], headYaw: (o.look || 0) * 0.8 };
    else { const a0 = [N.p[0], N.p[1] + 0.93, N.p[2]], run = clamp(k / 0.6, 0, 1), j = clamp((k - 0.6) / 0.4, 0, 1), side = Math.sign(this.from[0] - p[0]) || 1, mark = [p[0] + side * 1.15, 0.93, p[2] + 1.8], yaw = j ? side * 0.9 * (1 - j) : Math.atan2(-(mark[0] - a0[0]), -(mark[2] - a0[2])), g = Q.yaw(yaw), w = Math.sin(this.run * 12) * 0.34 * (1 - j), pel = j ? mark.map((x, i) => lerp(x, seat[i], j)) : a0.map((x, i) => lerp(x, mark[i], run)); pel[1] += Math.sin(j * Math.PI) * 0.5; e = { pel, q: g, L: plus(pel, Q.rot(g, [-0.28, 0.12, -0.24 - w])), R: plus(pel, Q.rot(g, [0.28, 0.12, -0.24 + w])), legL: [-0.1 - j * 0.17, -0.84 + j * 0.3, -w - j * 0.24], legR: [0.1 + j * 0.17, -0.84 + j * 0.3, w - j * 0.24] }; }
    this.ninaFig(N, t, { hintL: [-0.8, -0.5, 0.3], hintR: [0.8, -0.5, 0.3], ...e }); return at;
  },
  tips() {
    const C = Depot.cage, M = Depot.market; if (!C || this.run !== null || this.come !== null) return HostOld.tips.call(this); const l = Math.hypot(Player.p[0] - C.door[0], Player.p[2] - C.door[2]);
    if (this.freed && !this.flight) return '<b>ニナ</b>ありがとう！ 後ろをついていきます'; if (!this.freed && this.picking) return '<b>鍵を開けている</b>そばを離れるな'; if (!this.freed && this.low) return '<b>人質を置いていくな！</b>黄色い光の柱までもどれ'; if (!this.freed && !this.busy()) { if (l < 13) return '<b>人質を見つけた！</b>牢に近づけば、鍵を開けられる'; if (this.fair > 0.5 && !this.mix && !this.hot && !(this.seen > 0.3)) return '<b>人質をさがせ</b>黄色い光の柱が、牢の目印だ'; } return HostOld.tips.call(this);
  },
});
