'use strict';
// 夜の町の終わり。人質のニナと門を駆け抜けて、大都市の通りへ出る（js/town.js への追加。続きは js/city.js）
//   カイのバイクと、町の外の景色もここにある。こちらは町へ来る時に使う（js/arrive.js）
const AWAY = { gate: 1.35 };
const roadX = (s) => 13 * Math.sin(s * 0.021) * soft(8, 70, s), landY = (x, s) => {
  const d = Math.abs(x - roadX(s)), side = soft(6, 46, d), far = soft(15, 60, s);
  return -2.4 * soft(12, 90, s) + 25 * soft(125, 246, s) + side * far * (3.2 + 2.6 * Math.sin(x * 0.055 + s * 0.031) + 1.8 * Math.sin(x * 0.11 - s * 0.063 + 2)) * (1 - 0.8 * soft(190, 240, s)) + 0.10 * Math.sin(x * 0.9) * Math.sin(s * 0.7) * soft(3, 6, d) - 9 * soft(262, 330, s);
};
const AWAY_SHAPES = {
  // 野原と、町から丘へ続く道
  outLand() {
    const S = new Shape(), R = makeRng(31), M = [0.92, 0, 0], X = [-190, -150, -115, -88, -68, -52, -40, -31, -24, -18, -13, -9.5, -6.8, -5, -3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6, 5, 6.8, 9.5, 13, 18, 24, 31, 40, 52, 68, 88, 115, 150, 190];
    const at = (u, s) => { const x = roadX(s) + u; return [x, landY(x, s), -s]; }, nrm = (u, s) => { const x = roadX(s) + u, e = 0.7; return V.norm([landY(x - e, s) - landY(x + e, s), 2 * e, landY(x, s + e) - landY(x, s - e)]); };
    const tint = (u, s) => { const x = roadX(s) + u, n = N3(x * 0.13, 3, s * 0.13), m = N3(x * 0.6, 8, s * 0.6), d = Math.abs(u), g = [0.050 + n * 0.030, 0.072 + n * 0.035, 0.034 + n * 0.012], r = [0.165, 0.122, 0.078].map((c) => c * (d > 0.7 && d < 1.7 ? 0.62 : 1)), k = soft(4.2, 2.8, d + m * 1.2); return g.map((c, i) => lerp(c, r[i], d < 5 ? clamp(1 - soft(2.6, 4.4, d + m), 0, 1) : 0) * (0.7 + 0.6 * m)); };
    for (let s = -8; s < 380; s += 3) for (let i = 0; i + 1 < X.length; i++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const u = X[i + a], q = s + b * 3; S.d.push(...at(u, q), ...nrm(u, q), ...tint(u, q), ...M); }
    // 道ばたの杭と、もみの木、岩
    for (let s = 14; s < 236; s += 7) for (const a of [-1, 1]) { const p = at(a * 5.2, s + a); S.tower(p[0], p[2], [[p[1] - 0.2, 0.075], [p[1] + 0.95 + R() * 0.2, 0.06], [p[1] + 1.2, 0.02]], [0.13, 0.095, 0.06], M, 6); }
    for (let n = 0; n < 210; n++) { const s = 14 + R() * 330, u = (R() < 0.5 ? -1 : 1) * (10 + R() * R() * 120); if (s > 222 && Math.abs(u) < 34) continue; const p = at(u, s), h = 4 + R() * 6, w = h * (0.20 + R() * 0.06), C = [0.020 + R() * 0.014, 0.042 + R() * 0.022, 0.026], y = p[1]; S.tower(p[0], p[2], [[y - 0.3, 0.16], [y + h * 0.25, 0.13]], [0.07, 0.045, 0.03], M, 6); for (let j = 0; j < 4; j++) { const b = y + h * (0.12 + j * 0.21), r = w * (1 - j * 0.22); S.tower(p[0], p[2], [[b, r * 0.25], [b + 0.05, r], [b + h * 0.30, r * 0.12]], C, M, 9); } }
    for (let n = 0; n < 60; n++) { const s = 12 + R() * 230, p = at((R() < 0.5 ? -1 : 1) * (6.5 + R() * 30), s), r = 0.3 + R() * 0.8; S.tower(p[0], p[2], [[p[1] - 0.2, r], [p[1] + r * 0.4, r * 0.9], [p[1] + r * 0.8, r * 0.45]], [0.11, 0.11, 0.115], M, 7); } return S;
  },
  // 外から見た町。城壁の向こうに、灯のついた家々
  outTown() {
    const S = new Shape(), R = makeRng(52), M = [0.9, 0, 0], ST = [0.20, 0.185, 0.16], one = (x, y, z, w, h, c, m) => S.slab(x, y, z, w, h, 0.03, c, m); for (const a of [-1, 1]) { S.slab(a * 41.1, 2.6, 0.9, 40, 3.1, 0.8, ST, M); S.slab(a * 41.1, 5.75, 0.9, 40, 0.12, 0.95, ST.map((x) => x * 0.7), M); for (let i = 0; i < 34; i++) S.slab(a * (1.9 + i * 2.35), 6.15, 0.25, 0.55, 0.38, 0.22, ST, M); S.slab(a * 1.35, 2.0, 0.4, 0.28, 2.4, 0.55, STEEL, STEELM); S.slab(a * 2.4, 2.4, 0.3, 0.75, 3.4, 0.9, ST.map((x) => x * 0.85), M); }
    S.slab(0, 4.2, 0.9, 1.2, 1.5, 0.8, ST, M); S.slab(0, 2.78, 0.3, 1.5, 0.16, 0.45, STEEL, STEELM); S.slab(0, 2.78, -0.17, 0.8, 0.04, 0.02, [0.15, 1.0, 0.45], LAMP(3)); for (let k = 0; k < 9; k++) S.slab(0, 0.0, 1 + k * 2, 1.1, 0.02, 1, [0.09, 0.085, 0.08], M);
    for (const w of OUT_HOUSES) { const { x, z, w: W, h, d, c, roof } = w; S.slab(x, h / 2, z, W, h / 2, d, c, M); const t = h + roof; S.hull([[[x - W - 0.2, h, z - d - 0.2], [x + W + 0.2, h, z - d - 0.2], [x + W * 0.1, t, z - d - 0.2]], [[x - W - 0.2, h, z + d], [x + W + 0.2, h, z + d], [x + W * 0.1, t, z + d]]], [0.075, 0.05, 0.045], M); S.slab(x + W * 0.5, h + roof * 0.8, z, 0.28, roof * 0.5, 0.28, ST, M); for (const q of w.win) { one(q[0], q[1], z - d - 0.02, 0.42, 0.55, q[2] ? [1.0, 0.52, 0.17] : [0.02, 0.022, 0.03], q[2] ? LAMP(0.8) : [0.2, 0.1, 0]); one(q[0], q[1], z - d - 0.05, 0.03, 0.55, [0.08, 0.05, 0.03], M); } }
    for (const [x, z, h] of OUT_TOWERS) { S.slab(x, h / 2, z, 1.3, h / 2, 1.3, ST, M); S.slab(x, h + 0.1, z, 1.7, 0.16, 1.7, STEEL, STEELM); for (const a of [-1, 1]) for (const b of [-1, 1]) S.slab(x + a * 1.5, h + 1.3, z + b * 1.5, 0.08, 1.2, 0.08, STEEL, STEELM); S.tower(x, z, [[h + 2.5, 2.3], [h + 4.2, 0.1]], [0.07, 0.05, 0.05], M, 4); } return S;
  },
  // カイ。乗り手の姿の、色ちがい（青いヘルメットと、深緑の上着）
  kaiRider() { const S = BIKES.rider(), d = S.d, swap = [[[0.50, 0.035, 0.025], [0.025, 0.15, 0.42]], [[0.20, 0.105, 0.045], [0.085, 0.115, 0.060]]]; for (let i = 0; i < d.length; i += 12) for (const [a, b] of swap) if (a.every((x, j) => Math.abs(d[i + 6 + j] - x) < 1e-4)) { for (let j = 0; j < 3; j++) d[i + 6 + j] = b[j]; break; } return S; },
};
const OUT_TOWERS = [[-24, 14, 13], [17, 22, 15], [47, 12, 12]], OUT_HOUSES = (() => {
  const R = makeRng(8), out = []; for (let row = 0; row < 4; row++) for (let x = -76 + R() * 4; x < 76;) { const W = 2.6 + R() * 2.2, h = 5.5 + row * 1.9 + R() * 3.4, z = 7 + row * 9 + R() * 2, d = 2.5; if (!(row < 2 && Math.abs(x + W) < 4.5)) { const win = []; for (let y = 1.6; y < h - 0.6; y += 1.9) for (let u = -W + 0.9; u < W - 0.5; u += 1.5) win.push([x + W + u, y, y > 4.6 && R() < 0.42]); out.push({ x: x + W, z, w: W, h, d, roof: 1.6 + R() * 1.4, c: [[0.19, 0.155, 0.12], [0.16, 0.145, 0.13], [0.21, 0.185, 0.15]][R() * 3 | 0], win }); } x += W * 2 + 0.6 + R() * 1.6; } return out;
})();

const AwayOld = { begin: Town.begin, goal: Town.goal, drawTown: Town.drawTown, tips: Town.tips };
Object.assign(Town, {
  run: null,
  begin() { this.run = null; this.telling = false; this.fade = 0; Depot.out = false; $('reticle').style.opacity = ''; AwayOld.begin.call(this); },
  goal(dt) {
    if (this.clear) return; AwayOld.goal.call(this, dt); if (!this.clear) return; const c = Game.cam;
    Object.assign(this, { run: 0, telling: true, clear: 99, blower: null, bolts: [], eyes: [], from: [Player.p[0], this.y, Player.p[2]], ninaFrom: this.nina ? this.nina.p.slice() : null, eye0: c ? c.eye.slice() : null, fwd0: c ? c.fwd.slice() : null }); Sound.clank(); Game.sfx('走れ!!', 1.5);
  },
  update(dt) { if (this.run === null) Spy.update.call(this, dt); else this.flee(Math.min(dt, 0.1)); },
  // 開いた門を2人で駆け抜ける。白くなったら、大都市の通りへ（js/city.js）
  flee(dt) {
    const G = Game, was = this.run; G.time += dt; this.tip += dt; this.run += dt; G.stop = 0; G.shake = Math.max(0, G.shake - dt * 1.4); this.seen = 0; Player.v = [0, 0, 0]; this.speed = 0; Music.step(); input.jumpPressed = input.dashPressed = false;
    this.fade = soft(AWAY.gate - 0.45, AWAY.gate - 0.1, this.run); if (Math.floor(was * 5.5) !== Math.floor(this.run * 5.5)) Sound.burst(0.05, 900, 240, 0.1, 'lowpass'); if (this.run < AWAY.gate) return;
    const said = this.result[1]; this.run = null; this.telling = false; this.fade = 0; City.enterFrom(said);
  },
  draw() { if (this.run === null) Spy.draw.call(this); else this.drawFlee(); },
  // バイクと2人。hop は、主人公が乗るまで（0〜1）
  pair(p, q, glow, hop, t, o = {}) {
    const D = Depot, X = Cosmos, at = (v) => plus(p, Q.rot(q, v)), seat = at([0, 0.60, 0.98]); D.put('bike', p, q, 1, { glow: 1.4 + glow * 2 }); D.put('kaiRider', p, q, 1); X.light(at([0, 0.04, 1.65]), 0.12 + glow * 0.10, [0.10, 0.32, 0.66].map((x) => x * (0.6 + glow))); for (const s of [-1, 1]) X.light(at([s * 0.52, -0.18, 1.36]), 0.09 + glow * 0.05, [0.08, 0.25, 0.52].map((x) => x * (0.6 + glow))); if (o.solo) return at;
    const sway = Math.sin(t * 9) * 0.02 * glow, sit = hop >= 1; let pel = seat, hq = Q.mul(q, Space.turnTo(o.turn || 0, -0.12 + sway, 0)), legL = [-0.30, -0.52, -0.26], legR = [0.30, -0.52, -0.26], L = at([-0.17, 0.62, 0.05]), Rr = at([0.17, 0.62, 0.05]);
    if (!sit) { const k = hop, run = clamp(k / 0.55, 0, 1), j = clamp((k - 0.55) / 0.45, 0, 1), side = Math.sign(this.from[0] - p[0]) || 1, mark = [p[0] + side * 1.15, 0.98, p[2] + 1.25], a = this.run * 11, to = Math.atan2(-(mark[0] - this.from[0]), -(mark[2] - this.from[2])), yaw = j ? side * 0.9 * (1 - j) : to; pel = j ? mark.map((x, i) => lerp(x, seat[i], j)) : this.from.map((x, i) => lerp(x, mark[i], run)); pel[1] += Math.sin(j * Math.PI) * 0.55; hq = Q.yaw(yaw); const w = Math.sin(a) * 0.36 * (j ? 0 : 1); legL = j ? [-0.12 - j * 0.18, -0.70 + j * 0.15, -0.30] : [-0.1, -0.88 + Math.max(0, Math.cos(a)) * 0.2, -w]; legR = j ? [0.12 + j * 0.18, -0.62 + j * 0.1, -0.10 - j * 0.16] : [0.1, -0.88 + Math.max(0, -Math.cos(a)) * 0.2, w]; const m = (s) => plus(pel, Q.rot(hq, [s * 0.30, 0.10, -0.24 + s * w])); L = j ? m(-1).map((x, i) => lerp(x, L[i], j)) : m(-1); Rr = j ? m(1).map((x, i) => lerp(x, Rr[i], j)) : m(1); }
    if (o.wave) Rr = plus(pel, Q.rot(hq, [0.36 + Math.sin(t * 5) * 0.06, lerp(0.1, 1.02, o.wave), -0.16])); Swinger.figure(Town.guise, pel, hq, { to: D, size: 1 / VINE.size, L, R: Rr, hintL: [-0.8, -0.5, 0.3], hintR: [0.8, -0.5, 0.3], legL, legR, headYaw: o.look || 0, headPitch: 0 }, { glow: 1 }); return at;
  },
  drawFlee() {
    const G = Game, X = Cosmos, D = Depot, t = G.time, T = this.run, wide = innerWidth / innerHeight, tall = wide < 0.8, spots = [], blobs = [], g = D.gate; this.parts(); X.begin(); D.items.length = 0;
    const go = 5 * T + 2.4 * T * T, way = (f, x) => { const m = [g[0] + x, 0, g[2] + 1.2], w = minus(m, f), l = Math.hypot(w[0], w[2]); return go < l ? { p: plus([f[0], 0, f[2]], [w[0] / l, 0, w[2] / l], go), yaw: Math.atan2(-w[0], -w[2]) } : { p: [m[0], 0, m[2] - (go - l)], yaw: 0 }; }, h = way(this.from, 0), n = this.ninaFrom && way(this.ninaFrom, 0.5);
    City.runner(Town.guise, h.p, h.yaw, go / 1.65, { to: D }); if (n) City.runner('nina', n.p, n.yaw, go / 1.65 + 0.45, { to: D, size: 0.95 });
    const s = soft(0, 0.6, T), side = this.from[0] > g[0] ? 1 : -1; let eye = [g[0] + side * 1.1, 1.9, g[2] + 6.6 - T * 2], look = [g[0], 1.25, g[2] - 3]; if (this.eye0) { eye = eye.map((x, i) => lerp(this.eye0[i], x, s)); look = plus(this.eye0, this.fwd0, 4).map((x, i) => lerp(x, look[i], s)); }
    spots.push({ p: plus(h.p, [side * 1.4, 2.2, 1.2]), r: 6, c: [1.5, 1.8, 2.4] }, { p: [g[0], 2.6, g[2] - 1.5], r: 13, c: [3.2, 1.5, 3.4] }); blobs.push([h.p[0], h.p[2], 0.5]);
    for (const e of this.foes) if (V.len(minus(e.p, eye)) < 40 && !(e.hold > 0)) { this.guard(e, t, spots, true); blobs.push([e.p[0], e.p[2], 4.5]); } this.drawTown(t, spots, eye); this.doors(soft(0.05, 0.5, T));
    for (const l of D.lamps) if (!l.dead && Math.hypot(l.p[0] - eye[0], l.p[2] - eye[2]) < 34) X.light(l.p, 0.15, l.c.map((x) => x * 0.5), 0, [0.3, 0, 0]);
    const fwd = V.norm(minus(look, eye)), right = V.norm(V.cross(fwd, [0, 1, 0])), up = V.cross(right, fwd), fov = (tall ? 82 : 62) * Math.PI / 180; G.cam = { eye, right, up, fwd, ty: Math.tan(fov / 2), tx: Math.tan(fov / 2) * wide };
    D.frame({ p: eye, right, up, fwd, fov }, t, { lights: D.choose(eye, t, spots, 0).keep, blobs, alarm: 0 }); this.hud(); $('reticle').style.opacity = 0; $('veil').hidden = true;
  },
  // 外から見た町の窓明かりと、見張り塔の光
  townLights(t, hill, p, y, loud = false) {
    const X = Cosmos, D = Depot;
    for (const w of OUT_HOUSES) for (const c of w.win) if (c[2]) X.light([c[0], c[1], w.z - w.d - 0.2], 0.7 + (hill ? 0.35 : 0), [0.30, 0.15, 0.045].map((v) => v * (hill ? 1.5 : 1)));
    OUT_TOWERS.forEach(([tx, tz, th], i) => { const lamp = [tx, th + 1.3, tz], a = Math.sin(t * (loud ? 0.8 : 0.35) + i * 2.1), aim = loud && !hill ? [p[0] + a * 14, y, p[2] + 6] : [tx + a * 60, 0, -70 - i * 22], d = V.norm(minus(aim, lamp)), L = 100, c = loud ? [1, 0.55, 0.36] : [0.85, 0.92, 1]; D.put('dome', lamp, Space.turnTo(Math.atan2(-d[0], -d[2]), Math.asin(d[1]), 0), 1.6, { glow: 1 }); X.light(lamp, 1.8, c.map((v) => v * 1.4)); for (let k = 1; k < 18; k++) X.light(plus(lamp, d, L * k / 18), 0.7 + k * 0.42, c.map((v) => v * 0.022 * (1.1 - k / 18)), 0, d.map((v) => v * L / 16)); });
  },
  // 月と星
  heavens(t, eye) {
    const X = Cosmos;
    const far = (d, r, c) => X.light(plus(eye, V.norm(d), 420), r * 3.2, c), W = V.norm([0.52, 0.42, 0.74]); far(W, 5.2, [1.5, 1.6, 1.7]); far(W, 4.2, [2.4, 2.4, 2.3]); far(W, 24, [0.05, 0.065, 0.10]); if (!this.outStars) { const R = makeRng(91); this.outStars = Array.from({ length: Touch.on ? 90 : 190 }, () => [[R() * 2 - 1, 0.10 + R() * 0.8, 0.25 + R()], 0.12 + R() * R() * 0.34, R()]); } for (const [d, r, z] of this.outStars) far(d, r, [1.1, 1.2, 1.4].map((v) => v * (0.7 + 0.3 * Math.sin(t * (1 + z * 2) + z * 40))));
  },
  parts() { if (this.made) return; this.made = true; for (const k in AWAY_SHAPES) Cosmos.add(k, AWAY_SHAPES[k]()); },
  // 門の扉。k は開きぐあい
  doors(k) { const g = Depot.gate; for (const s of [-1, 1]) Depot.put('leaf2', [g[0] + s * k * 0.93, 0, g[2] + 1.0], s < 0 ? [0, 1, 0, 0] : [0, 0, 0, 1], [1, 0.9, 0.5], { glow: 1 }); },
  drawTown(t, spots, eye) {
    AwayOld.drawTown.call(this, t, spots, eye); if (this.run !== null) return; const g = Depot.gate; if (Math.hypot(g[0] - Player.p[0], g[2] - Player.p[2]) > 55) return;
    // 門のすき間から、大都市の光がもれる
    this.parts(); this.doors(0); const k = 0.75 + 0.25 * Math.sin(t * 2.6); spots.push({ p: [g[0], 1.6, g[2] + 2.4], r: 9, c: [2.6 * k, 0.9 * k, 2.2 * k] }); Cosmos.light([g[0], 1.6, g[2] + 0.75], 0.05, [3.4 * k, 1.0 * k, 2.6 * k], 0, [0, 1.4, 0]);
  },
  tips() {
    if (this.run !== null) return ''; const g = Depot.gate, l = Math.hypot(g[0] - Player.p[0], g[2] - Player.p[2]); if (l < 16 && !this.hot && !(this.seen > 0.15) && !this.busy() && Depot.sees(Player.p, [g[0], 0, g[2] + 2], 1.6, 1.2)) return '<b>門だ！</b>そのまま駆け抜けろ'; return AwayOld.tips.call(this);
  },
});
