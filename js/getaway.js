'use strict';
// 夜の町の終わり。門で待つカイのバイクに飛び乗り、町を出て、丘の上から町の灯を振り返る（js/town.js への追加）
//   board（飛び乗る）→ ride（門を出て、野の道を走る）→ hill（丘の上）。「先へ」にあたるジャンプで、いつでも飛ばせる
//   見つかっていれば、門を突き破って見回りロボットに追われる。見つからなければ、門が静かに開く
//   町の外は、門を原点にした別の景色。Depot.out を立てて描く
const AWAY = { board: 1.7, ride: 4.8, hill: 3.6, crest: 258 };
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
  // 門の前に止まっている、カイのバイク
  spot() { const g = Depot.gate; return [g[0], 0.64, g[2] + 3.45]; },
  goal(dt) {
    if (this.clear) return; AwayOld.goal.call(this, dt); if (!this.clear) return; const c = Game.cam;
    Object.assign(this, { run: 0, telling: true, part: 'board', through: false, clear: 99, blower: null, bolts: [], loud: this.hot > 0 || this.raid || this.eyes.some((e) => e.mode !== 'home' && e.mode !== 'patrol'), from: [Player.p[0], this.y + 0.98, Player.p[2]], yaw0: this.yaw, eye0: c ? c.eye.slice() : null, fwd0: c ? c.fwd.slice() : null }); this.eyes = this.loud ? this.eyes : [];
    Game.sfx('乗れ!!', 1.6); if (this.loud) Sound.pip(0.7, 0);
  },
  update(dt) { if (this.run === null) Spy.update.call(this, dt); else this.flee(Math.min(dt, 0.1)); },
  flee(dt) {
    const G = Game, P = Player, was = this.run, A = AWAY, on = (t) => was < t && this.run >= t; G.time += dt; this.tip += dt; this.run += dt; G.stop = 0; G.shake = Math.max(0, G.shake - dt * 1.4); G.inv = Math.max(G.inv, 0); this.seen = 0; P.v = [0, 0, 0]; this.speed = 0; Music.step();
    const skip = input.jumpPressed && this.run > 0.5; input.jumpPressed = input.dashPressed = false; const T = this.run - A.board, H = T - A.ride, loud = this.loud;
    if (on(0.95)) { Sound.surge(); this.part = 'board'; } if (on(0.62)) { Sound.clank(); G.addShake(0.12); }
    if (on(A.board)) { this.part = 'ride'; G.addShake(loud ? 0.9 : 0.2); if (loud) { Sound.explode(0.6); Sound.clank(); Sound.siren(); Warp.white = 0.55; } else Sound.whoosh(0.5); }
    if (loud && on(A.board + 0.8)) { Sound.mutter(0.7, 0.3, true); Sound.pip(0.5, -0.2); } if (loud && on(A.board + 1.5)) G.sfx('つかまれ!!', 1.4); if (loud && on(A.board + 2.0)) { Sound.surge(); G.addShake(0.35); } if (loud && on(A.board + 3.5)) G.sfx('振り切った!!', 1.6);
    if (on(A.board + A.ride)) { this.part = 'hill'; Sound.whoosh(0.4); G.banner(...this.result); }
    const sp = H > 0 ? 0 : T > 0 ? (loud && T > 2 ? 66 : loud ? 50 : 36) : this.run > 0.95 ? 40 : 8; this.rpm = damp(this.rpm || 0, sp, H > 0 ? 3 : 4, dt); Sound.update(T > 0 && H < 0 ? 22 : 0, 0, true); Sound.ride({ speed: this.rpm, load: on(0.95) ? 1 : loud && T > 2 && T < 3 ? 0.7 : 0.1, lean: 0.1, pan: 0, dead: H > 1.6 }, [], dt);
    // 追ってくる兵は、バイクへ走る
    if (T < 0 && loud) for (const e of this.foes) { const w = minus(P.p, e.p), l = Math.hypot(w[0], w[2]); if (l > 26 || e.hold > 0 || e.hp <= 0) continue; e.yaw = Math.atan2(-w[0], -w[2]); const v = l > 4 ? 3.2 : 0; e.p = plus(e.p, [w[0] / l, 0, w[2] / l], v * dt); Depot.slide(e.p, 0.4); e.v = [w[0] / l * v, 0, w[2] / l * v]; e.sp = v; e.stride += v * dt * 0.44; e.gait = null; }
    if (!this.through && (skip || H >= A.hill)) this.land();
  },
  // 次の面、または次の場面へ
  land() {
    const G = Game; this.through = true; G.heal(35); if (G.next()) return;
    const s = [G.score, G.kills]; this.reset(true); [G.score, G.kills] = s; G.banner(G.label(), G.news());
  },
  draw() { if (this.run === null) Spy.draw.call(this); else this.drawFlee(); },
  // バイクと2人。hop は、主人公が乗るまで（0〜1）
  pair(p, q, glow, hop, t, o = {}) {
    const D = Depot, X = Cosmos, at = (v) => plus(p, Q.rot(q, v)), seat = at([0, 0.60, 0.98]); D.put('bike', p, q, 1, { glow: 1.4 + glow * 2 }); D.put('kaiRider', p, q, 1); X.light(at([0, 0.04, 1.65]), 0.12 + glow * 0.10, [0.10, 0.32, 0.66].map((x) => x * (0.6 + glow))); for (const s of [-1, 1]) X.light(at([s * 0.52, -0.18, 1.36]), 0.09 + glow * 0.05, [0.08, 0.25, 0.52].map((x) => x * (0.6 + glow))); if (o.solo) return at;
    const sway = Math.sin(t * 9) * 0.02 * glow, sit = hop >= 1; let pel = seat, hq = Q.mul(q, Space.turnTo(o.turn || 0, -0.12 + sway, 0)), legL = [-0.30, -0.52, -0.26], legR = [0.30, -0.52, -0.26], L = at([-0.17, 0.62, 0.05]), Rr = at([0.17, 0.62, 0.05]);
    if (!sit) { const k = hop, run = clamp(k / 0.55, 0, 1), j = clamp((k - 0.55) / 0.45, 0, 1), side = Math.sign(this.from[0] - p[0]) || 1, mark = [p[0] + side * 1.15, 0.98, p[2] + 1.25], a = this.run * 11, to = Math.atan2(-(mark[0] - this.from[0]), -(mark[2] - this.from[2])), yaw = j ? side * 0.9 * (1 - j) : to; pel = j ? mark.map((x, i) => lerp(x, seat[i], j)) : this.from.map((x, i) => lerp(x, mark[i], run)); pel[1] += Math.sin(j * Math.PI) * 0.55; hq = Q.yaw(yaw); const w = Math.sin(a) * 0.36 * (j ? 0 : 1); legL = j ? [-0.12 - j * 0.18, -0.70 + j * 0.15, -0.30] : [-0.1, -0.88 + Math.max(0, Math.cos(a)) * 0.2, -w]; legR = j ? [0.12 + j * 0.18, -0.62 + j * 0.1, -0.10 - j * 0.16] : [0.1, -0.88 + Math.max(0, -Math.cos(a)) * 0.2, w]; const m = (s) => plus(pel, Q.rot(hq, [s * 0.30, 0.10, -0.24 + s * w])); L = j ? m(-1).map((x, i) => lerp(x, L[i], j)) : m(-1); Rr = j ? m(1).map((x, i) => lerp(x, Rr[i], j)) : m(1); }
    if (o.wave) Rr = plus(pel, Q.rot(hq, [0.36 + Math.sin(t * 5) * 0.06, lerp(0.1, 1.02, o.wave), -0.16])); Swinger.figure('hero', pel, hq, { to: D, size: 1 / VINE.size, L, R: Rr, hintL: [-0.8, -0.5, 0.3], hintR: [0.8, -0.5, 0.3], legL, legR, headYaw: o.look || 0, headPitch: 0 }, { glow: 1 }); return at;
  },
  drawFlee() {
    const G = Game, X = Cosmos, D = Depot, t = G.time, A = AWAY, T = this.run - A.board, H = T - A.ride, wide = innerWidth / innerHeight, tall = wide < 0.8, j = G.effects && !G.calm ? G.shake * G.shake : 0, spots = [], blobs = []; if (!D.ready) D.init(); this.parts(); X.begin(); D.items.length = 0;
    let eye, look, fov = tall ? 82 : 62, lights = null;
    if (T < 0) {      // 門の前
      const B = this.spot(), go = Math.max(0, this.run - 1.12), k = clamp(this.run / 1.05, 0, 1), p = plus(B, [0, 0.03 * Math.sin(t * 5) + go * 0.1, -go * go * (this.loud ? 7 : 5)]), at = this.pair(p, Space.turnTo(0, go * 0.25, 0), clamp(this.run - 0.3, 0.2, 1.4), k, t), side = B[0] > 0 ? -1 : 1, s = soft(0, 0.7, this.run);
      eye = [B[0] + side * 2.5, 1.95, B[2] + 4.3]; look = [B[0], 1.0, B[2] - 0.6]; if (this.eye0) { eye = eye.map((x, i) => lerp(this.eye0[i], x, s)); look = plus(this.eye0, this.fwd0, 4).map((x, i) => lerp(x, look[i], s)); }
      spots.push({ p: at([0, 0.1, -2.3]), r: 12, c: [9, 8.2, 6.4], dir: [0, -0.05, -1], cut: 0.80 }, { p: at([side * 1.6, 1.7, 1.6]), r: 5, c: [1.5, 1.8, 2.4] }); blobs.push([p[0], p[2], 0.7]);
      for (const e of this.foes) if (V.len(minus(e.p, eye)) < 40 && !(e.hold > 0)) { this.guard(e, t, spots, true); blobs.push([e.p[0], e.p[2], 4.5]); } this.drawTown(t, spots, eye); this.doors(this.loud ? 0 : soft(0.7, 1.35, this.run));
      for (const l of D.lamps) if (!l.dead && Math.hypot(l.p[0] - eye[0], l.p[2] - eye[2]) < 34) X.light(l.p, 0.15, l.c.map((x) => x * 0.5), 0, [0.3, 0, 0]);
    } else {          // 町の外。z は町から離れるほど小さい
      D.out = true; const hill = H >= 0, s = hill ? A.crest : -1 + T * 24 + (this.loud ? 1 : 0.6) * Math.max(0, T - 1.6) ** 2 * 3.2, x = roadX(s), dx = (roadX(s + 1) - roadX(s - 1)) / 2, yaw = hill ? Math.PI + 0.62 : Math.atan2(-dx, 1), lean = hill ? 0 : clamp(-(roadX(s + 9) + roadX(s - 9) - 2 * x) * 0.35, -0.4, 0.4), y = landY(x, s) + (hill ? 0.60 : 0.85 + 0.06 * Math.sin(t * 6)), p = [x, y, -s], tilt = hill ? 0 : Math.atan((landY(x, s + 2) - landY(x, s - 2)) / 4), q = Space.turnTo(yaw, tilt, lean), at = this.pair(p, q, hill ? 0.1 : this.loud && T > 2 ? 2.2 : 1.1, 1, t, hill ? { turn: 0.1, look: -0.35, wave: soft(1.0, 1.5, H) * (1 - soft(2.9, 3.3, H)) } : { look: this.loud ? 0.5 * Math.sin(t * 1.3) : 0 });
      lights = [{ p: at([0, 0.1, -2.3]), r: 30, c: hill ? [0.7, 0.65, 0.5] : [9, 8.2, 6.3].map((v) => v * soft(0.2, 1.1, T)), dir: V.norm(Q.rot(q, [0, -0.10, -1])), cut: 0.82 }, { p: at(hill ? [-2.0, 1.6, 2.4] : [1.4, 1.7, -3.2]), r: 8, c: hill ? [1.0, 1.4, 2.2] : [1.5, 1.75, 2.2] }, { p: at([0, 0.1, 2.1]), r: 6, c: [0.4, 1.4, 3.0].map((v) => v * (hill ? 0.3 : 1)) }, { p: [0, 2.5, -1.2], r: 12, c: this.loud ? [4.5, 1.7, 0.9] : [0.8, 3.0, 1.7] }, { p: [0, 1.6, 6], r: 12, c: [5, 3.2, 1.6] }]; blobs.push([p[0], p[2], 0.6]);
      D.put('outLand', [0, 0, 0], [0, 0, 0, 1], 1); D.put('outTown', [0, 0, 0], [0, 0, 0, 1], 1);
      this.townLights(t, hill, p, y);
      // 追ってくるロボット。カイが加速すると、離れていく
      if (this.loud && !hill) for (let i = 0; i < 2; i++) { const gap = 8 + i * 4 + 9 * (1 - soft(0, 1.4, T)) + Math.max(0, T - 2.1) ** 2 * 11, b = Math.max(-6, s - gap), e = [roadX(b) + (i ? 3.2 : -2.8) + Math.sin(t * 1.7 + i * 2), landY(roadX(b), b) + 4.1 + i * 0.8 + Math.sin(t * 2.3 + i) * 0.4, -b], w = minus(p, e), d = V.norm(w), g = Space.turnTo(Math.atan2(-w[0], -w[2]), -0.25, Math.sin(t * 1.7 + i) * 0.2); D.put('eyeBot', e, g, 1.4, { glow: 1.6 }); const tip = plus(e, Q.rot(g, [0, -0.06, -0.62])), L = Math.min(V.len(w), 16); X.light(tip, 0.45, [3.2, 0.6, 0.25]); for (let k = 1; k < 9; k++) X.light(plus(tip, d, L * k / 9), 0.2 + k * 0.2, [0.05, 0.012, 0.006], 0, d.map((v) => v * L / 9)); lights.push({ p: tip, r: 22, c: [20, 5, 2.4], dir: d, cut: 0.92 }); }
      // 破れて飛ぶ門の扉と火花、あとに引く土ぼこり
      if (this.loud && T < 1.6) { for (const a of [-1, 1]) D.put('leaf2', [a * (0.6 + T * 5), 0.4 + T * 5 - T * T * 6, -1 - T * 15], Space.turnTo(a * T * 5 + (a > 0 ? Math.PI : 0), T * 6, a * T * 3), [1, 0.9, 1], { glow: 0.4 }); for (let i = 0; i < 46; i++) { const r = (n) => ((Math.sin(i * 91.7 + n * 37.3) * 43758.5) % 1 + 1) % 1, v = [(r(1) - 0.5) * 16, 1 + r(2) * 9, -4 - r(3) * 20], k = clamp(1 - T / (0.7 + r(4) * 0.8), 0, 1), z = [v[0] * T, 1.3 + v[1] * T - 5 * T * T, -0.5 + v[2] * T]; if (k > 0 && z[1] > 0) X.light(z, 0.03, [6 * k, 2.6 * k * k, 0.7 * k * k], 0, v.map((n) => n * 0.022)); } }
      if (!hill) for (let i = 0; i < 34; i++) { const a = ((i / 34 + t * 1.6) % 1), b = s - 1.6 - a * 15; if (b < 0) continue; const sd = Math.sin(i * 12.9) * (0.5 + a * 1.7), gx = roadX(b) + sd; X.light([gx, landY(gx, b) + 0.2 + a * 0.9, -b], 0.4 + a * 1.1, [0.030, 0.027, 0.024].map((v) => v * (1 - a))); }
      if (hill) { const m = soft(0, A.hill, H), d = V.norm([-x, 0, s]), l = (tall ? 9.5 : 7.6) + m * 1.2; eye = [x - d[0] * l + (tall ? 0.3 : 1.5), y + 1.5 + m * 0.9, -s - d[2] * l]; look = plus(eye, [d[0] * 24, -1.5 - (tall ? 2.2 : 0), d[2] * 24]); fov = tall ? 58 : 40; }
      else { const n = lerp(this.loud ? 12 : 9, tall ? 6.6 : 5.4, soft(0, 1.5, T)), a = lerp(-0.42, 0.46, soft(0.4, 3.8, T)), ex = x + Math.sin(a) * n + dx * n, es = s + Math.cos(a) * n; eye = [ex, Math.max(landY(ex, es) + 0.6, y + 0.55 + T * 0.16), -es]; look = [x - dx * 5, y + 0.75, -s + 5]; fov += T > 2 ? 6 * soft(2, 3, T) : 0; }
      lights[1].p = hill ? lights[1].p : plus(eye.map((v, i) => lerp(v, p[i], 0.45)), [0, 0.9, 0]);
      this.heavens(t, eye);
    }
    const f0 = V.norm(minus(look, eye)), fwd = V.norm(plus(f0, [Math.sin(t * 61) * j * 0.03, Math.cos(t * 53) * j * 0.03, 0])), right = V.norm(V.cross(fwd, [0, 1, 0])), up = V.cross(right, fwd); fov *= Math.PI / 180; G.cam = { eye, right, up, fwd, ty: Math.tan(fov / 2), tx: Math.tan(fov / 2) * wide };
    if (!lights) lights = D.choose(eye, t, spots, 0).keep; D.frame({ p: eye, right, up, fwd, fov }, t, { lights, blobs, alarm: 0 }); D.out = false; this.hud(); $('reticle').style.opacity = 0; $('veil').hidden = true;
  },
  // 外から見た町の窓明かりと、見張り塔の光
  townLights(t, hill, p, y, loud = this.loud) {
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
    AwayOld.drawTown.call(this, t, spots, eye); if (this.run !== null) return; const B = this.spot(), X = Cosmos, l = Math.hypot(B[0] - Player.p[0], B[2] - Player.p[2]); if (l > 55) return;
    // カイは、灯りを2回光らせて合図する
    this.parts(); this.doors(0); const D = Depot, p = plus(B, [0, 0.03 * Math.sin(t * 2.2), 0]), c = t % 2.8, on = c < 0.22 || c > 0.42 && c < 0.64 ? 1 : 0; D.put('bike', p, [0, 0, 0, 1], 1, { glow: 0.8 + on * 1.5 }); D.put('kaiRider', p, [0, 0, 0, 1], 1);
    if (on) { spots.push({ p: plus(p, [0, 0.1, -2.2]), r: 14, c: [7, 5.8, 3.6] }, { p: plus(p, [0, 0.5, 2.2]), r: 9, c: [2.6, 1.3, 0.35] }); for (const s of [-1, 1]) X.light(plus(p, [s * 0.52, -0.18, 1.4]), 0.26, [2.2, 1.1, 0.28]); X.light(plus(p, [0, 0.2, 1.7]), 1.1, [0.10, 0.05, 0.014]); } else spots.push({ p: plus(p, [0, 0.5, 2.2]), r: 5, c: [0.4, 1.0, 1.8] });
  },
  tips() {
    if (this.run === null) { const B = this.spot(), l = Math.hypot(B[0] - Player.p[0], B[2] - Player.p[2]); if (l < 15 && !this.hot && !(this.seen > 0.15) && !this.busy() && Depot.sees(Player.p, B, 1.6, 1.2)) return '<b>カイが合図している</b>バイクまで走れ！'; return AwayOld.tips.call(this); }
    if (this.run > AWAY.board + AWAY.ride + 0.5) return this.loud ? '<b>カイ</b>2人とも無事でよかった。ここまで来れば、もう追ってこない' : '<b>カイ</b>みごとだ。さあ、みんなの所へ帰ろう'; return this.run > AWAY.board + 0.6 && this.run < AWAY.board + 3 ? (Touch.on ? '<b>町を脱出！</b>「跳ぶ」で先へ進む' : '<b>町を脱出！</b>スペースで先へ進む') : '';
  },
});
