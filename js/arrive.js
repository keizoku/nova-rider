'use strict';
// 夜の町の始まり。カイのバイクの後ろに乗って丘を下り、灯りを消して門をくぐり、町の中で降りる（js/getaway.js の逆向き）
//   外の道（out 秒）→ 門の内側に止まる → 主人公が降りる → カイは向きを変えて出ていく。「先へ」にあたるジャンプで飛ばせる
//   倒れてやり直す時は、くり返さない
const COME = { out: 5.2, stop: 1.0, off: 1.15, turn: 2.3, leave: 3.1, end: 4.6, dark: 2.7, open: 3.5 };
const ComeOld = { begin: Town.begin, update: Town.update, draw: Town.draw, tips: Town.tips, drawTown: Town.drawTown, land: Town.land };
Object.assign(Town, {
  come: null, show: true, last: '',
  begin() {
    ComeOld.begin.call(this); const key = Game.mode + Game.stage; this.come = null; this.inner = 0; if (!this.show || this.last === key) return;
    const e = this.entry(), side = Depot.h(...Depot.cellOf([e[0] + 1.15, 0, e[2] + 1.25])) < 0.5 ? 1 : -1; this.last = key;
    Object.assign(this, { come: 0, telling: true, mark: [e[0] + side * 1.15, 0.98, e[2] + 1.25] }); this.from = plus(this.mark, [0, 0, 0.01]); Player.p = [this.mark[0], 0, this.mark[2]];
  },
  land() { this.last = ''; ComeOld.land.call(this); },
  // 門の内側で、バイクが止まる所
  entry() { const g = Depot.at(Depot.rooms[0].enter, 0); return [g[0], 0.64, g[2] - 4.6]; },
  update(dt) { if (this.come === null) ComeOld.update.call(this, dt); else this.arrive(Math.min(dt, 0.1)); },
  arrive(dt) {
    const G = Game, P = Player, A = COME, was = this.come, on = (t) => was < t && this.come >= t; this.come += dt; G.time += dt; G.clock = Math.max(0, G.clock - dt); this.tip += dt; G.shake = Math.max(0, G.shake - dt * 1.4); G.inv = Math.max(G.inv, 0.5); P.v = [0, 0, 0]; this.speed = 0; Music.step();
    const T = this.come, I = T - A.out, skip = input.jumpPressed && T > 0.5; input.jumpPressed = input.dashPressed = false;
    if (on(0.15)) Sound.whoosh(0.5); if (on(A.dark)) Sound.clank(); if (on(A.open)) Sound.clank(); if (on(A.out + A.off + 0.5)) Sound.clank(); if (on(A.out + A.leave)) Sound.surge();
    this.fade = I < 0 ? soft(-0.45, -0.08, I) : 1 - soft(0.05, 0.45, I); this.inner = I < 0 ? 0 : Math.max(1 - soft(1.0, 1.6, I), soft(A.turn, A.leave, I) * (1 - soft(3.7, 4.05, I)));
    const sp = I < 0 ? lerp(46, 12, soft(0, A.out, T)) : I < A.stop ? 10 * (1 - I) : I > A.leave ? 26 : 5; this.rpm = damp(this.rpm || 40, sp, 4, dt); Sound.update(I < 0 ? 18 * (1 - soft(3, A.out, T)) : 0, 0, true); Sound.ride({ speed: this.rpm, load: I > A.leave ? 0.5 : 0.05, lean: 0.1, pan: 0, dead: I > A.end - 0.25 }, [], dt);
    if (skip || I >= A.end) this.settle();
  },
  // 場面を終えて、操作できるようにする
  settle() { Object.assign(this, { come: null, telling: false, fade: 0, inner: 0, cam: null, tip: 0, yaw: 0, drawn: null }); Player.yaw = Player.pitch = 0; Game.inv = 0; Sound.ride({ speed: 0, load: 0, lean: 0, pan: 0, dead: true }, [], 0.1); $('reticle').style.opacity = ''; },
  draw() { if (this.come === null) ComeOld.draw.call(this); else this.drawCome(); },
  drawTown(t, spots, eye) { ComeOld.drawTown.call(this, t, spots, eye); if (eye[2] > -40) this.shut(this.inner || 0); },
  // 入ってきた門の扉
  shut(k) { const g = Depot.at(Depot.rooms[0].enter, 0); for (const s of [-1, 1]) Depot.put('leaf2', [g[0] + s * k * 0.93, 0, g[2] - 1.0], s < 0 ? [0, 1, 0, 0] : [0, 0, 0, 1], [1, 0.9, 0.5], { glow: 1 }); },
  drawCome() {
    const G = Game, X = Cosmos, D = Depot, t = G.time, A = COME, T = this.come, I = T - A.out, wide = innerWidth / innerHeight, tall = wide < 0.8, spots = [], blobs = []; if (!D.ready) D.init(); this.parts(); X.begin(); D.items.length = 0;
    let eye, look, fov = tall ? 80 : 60, lights = null;
    if (I < 0) {        // 丘を下って門へ。getaway.js の外の景色を、逆向きに走る
      D.out = true; const r = A.out - T, s = 7 * r + 128 * (r / A.out) ** 1.6 - 1, x = roadX(s), dx = (roadX(s + 1) - roadX(s - 1)) / 2, lit = 1 - soft(A.dark, A.dark + 0.12, T), y = landY(x, s) + 0.85 + 0.06 * Math.sin(t * 6), p = [x, y, -s];
      const q = Space.turnTo(Math.atan2(dx, -1), -Math.atan((landY(x, s + 2) - landY(x, s - 2)) / 4), clamp((roadX(s + 9) + roadX(s - 9) - 2 * x) * 0.35, -0.4, 0.4)), at = this.pair(p, q, 0.3 + 0.8 * lit, 1, t, { look: 0.45 * Math.sin(t * 1.1) }), open = soft(A.open, A.open + 0.9, T);
      D.put('outLand', [0, 0, 0], [0, 0, 0, 1], 1); D.put('outTown', [0, 0, 0], [0, 0, 0, 1], 1); for (const a of [-1, 1]) D.put('leaf2', [a * open * 0.93, 0, 0.5], a < 0 ? [0, 1, 0, 0] : [0, 0, 0, 1], [1, 0.9, 0.5], { glow: 1 });
      this.townLights(t, false, p, y, false); blobs.push([p[0], p[2], 0.6]);
      const n = tall ? 7.4 : 6.2, up = lerp(2.9, 1.25, soft(0, 3.6, T)), es = s + n, ex = roadX(es) + 1.7 * soft(4, 40, s); eye = [ex, Math.max(landY(ex, es) + 0.7, y + up), -es]; look = [lerp(x, 0, 0.35), y + lerp(0.6, 1.0, soft(2, 5, T)), -s + 9];
      lights = [{ p: at([0, 0.1, -2.3]), r: 30, c: [9, 8.2, 6.3].map((v) => v * lit), dir: V.norm(Q.rot(q, [0, -0.10, -1])), cut: 0.82 }, { p: plus(eye.map((v, i) => lerp(v, p[i], 0.45)), [0, 0.9, 0]), r: 8, c: [1.3, 1.6, 2.2] }, { p: at([0, 0.1, 2.1]), r: 6, c: [0.4, 1.4, 3.0].map((v) => v * (0.3 + 0.7 * lit)) }, { p: [0, 2.5, -1.2], r: 12, c: [0.8, 3.0, 1.7] }, { p: [0, 1.6, 6], r: 12, c: [5, 3.2, 1.6] }]; this.heavens(t, eye);
    } else {            // 門の内側
      const e = this.entry(), g = Depot.at(Depot.rooms[0].enter, 0), M = this.mark, sd = Math.sign(M[0] - e[0]), k = clamp(I / A.stop, 0, 1), go = Math.max(0, I - A.leave), tn = soft(A.turn, A.leave, I), p = [e[0], 0.64 + 0.03 * Math.sin(t * 5), e[2] + 4.2 * (1 - k) ** 2 + go * go * 9], q = Space.turnTo(-sd * tn * Math.PI, 0, sd * Math.sin(tn * Math.PI) * 0.2), hop = 1 - 0.45 * clamp((I - A.off) / 0.6, 0, 1);
      if (p[2] < g[2] + 1.5) { const at = this.pair(p, q, 0.2 + soft(0, 0.3, go), hop, t, { solo: hop <= 0.551, look: -sd * 0.3 }); spots.push({ p: at([0, 0.5, 2.2]), r: 5, c: [0.4, 1.0, 1.8] }); blobs.push([p[0], p[2], 0.7]); }
      if (hop <= 0.551) { const w = soft(1.9, 2.2, I) * (1 - soft(2.9, 3.2, I)), a = (v) => plus(M, v); Swinger.figure('hero', M.slice(), [0, 0, 0, 1], { to: D, size: 1 / VINE.size, L: a([-0.30, 0.02, -0.12]), R: a([0.30 + w * 0.06 * Math.sin(t * 6), lerp(0.02, 0.95, w), -0.14]), hintL: [-0.8, -0.5, 0.3], hintR: [0.8, -0.5, 0.3], legL: [-0.1, -0.88, 0], legR: [0.1, -0.88, -0.04], headYaw: -sd * w * 0.9, headPitch: 0 }, { glow: 1 }); blobs.push([M[0], M[2], 0.45]); }
      // カメラは町の側から2人を見て、最後に主人公の背中へまわりこむ
      const m = soft(3.55, A.end, I), a = lerp(sd * 1.95, 0, m), want = lerp(tall ? 4.6 : 3.9, 2.05, m), off = 0.62 * m; let h = 0.8; while (h < want && D.over([M[0] + Math.sin(a) * (h + 0.4) + off, 1.4, M[2] + Math.cos(a) * (h + 0.4)]) < 0.5) h += 0.1;      // 壁や荷物の手前で止める
     
      eye = [M[0] + Math.sin(a) * h + 0.62 * m, lerp(1.55, 1.86, m), M[2] + Math.cos(a) * h]; look = [lerp(e[0], M[0] + 0.62, m), lerp(1.05, 1.62, m), lerp(e[2] + 0.4, M[2] - 4, m)]; fov = lerp(tall ? 74 : 54, tall ? 82 : 66, m);
      spots.push({ p: [M[0] + sd * 0.6, 2.3, M[2] - 1.8], r: 6, c: [1.5, 1.8, 2.4] }); this.drawTown(t, spots, eye);
      for (const o of D.lamps) if (!o.dead && Math.hypot(o.p[0] - eye[0], o.p[2] - eye[2]) < 34) X.light(o.p, 0.15, o.c.map((x) => x * 0.5), 0, [0.3, 0, 0]);
    }
    const fwd = V.norm(minus(look, eye)), right = V.norm(V.cross(fwd, [0, 1, 0])), up = V.cross(right, fwd); fov *= Math.PI / 180; G.cam = { eye, right, up, fwd, ty: Math.tan(fov / 2), tx: Math.tan(fov / 2) * wide };
    if (!lights) lights = D.choose(eye, t, spots, 0).keep; D.frame({ p: eye, right, up, fwd, fov }, t, { lights, blobs, alarm: 0 }); D.out = false; this.hud(); $('reticle').style.opacity = 0; $('veil').hidden = true;
  },
  tips() {
    if (this.come === null) return ComeOld.tips.call(this); const I = this.come - COME.out;
    if (I > 1.4) return '<b>カイ</b>人質は、市場の牢の中だ。助け出したら、反対側の門へ来てくれ'; if (this.come > COME.dark) return '<b>カイ</b>灯りを消すぞ。静かに入ろう'; return Touch.on ? '<b>夜の町へ</b>「跳ぶ」で先へ進む' : '<b>夜の町へ</b>スペースで先へ進む';
  },
});
