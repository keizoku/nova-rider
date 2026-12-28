'use strict';
// 新都の逃走。敵軍に支配された大都市を、空中バイクで逃げる（js/speeder.js の場面を元にする。描くのは js/metro.js）
//   街並みは、本物の新宿の建物のデータ（js/shinto.js）から作った。歌舞伎の通り、線路の下、高層ビルの谷間、双子の塔の前へ
//   自分も敵も、道のり at（s）と、道の中心からの横のずれ u で動く。道が曲がると、向きもいっしょに回る
//   じゃま物 things：car 車、low 低い光の門（上を跳ぶ）、high 高い光の門（下をくぐる）、half 道の半分をふさぐ車、fall 落ちてくる空中通路
const CITY = { cruise: 40, boost: 62, brake: 13, high: 7.4, end: 2262, stop: 0.75, stopWait: 2.4, bend: 1.35 };
Object.assign(BIKES, {
  hoverCar: () => { const S = new Shape(), A = [0.13, 0.15, 0.19], P = [0.35, 0.3, 0]; S.loft([[-2.3, 0.55, 0.10, 0.0], [-2.1, 0.88, 0.28, 0.0], [-0.9, 0.98, 0.40, 0.04], [0.9, 0.98, 0.42, 0.06], [2.0, 0.90, 0.32, 0.08], [2.25, 0.70, 0.18, 0.10]], A, P, 20, 3.4); S.loft([[-1.25, 0.55, 0.05, 0.40], [-0.5, 0.74, 0.32, 0.52], [0.8, 0.74, 0.34, 0.54], [1.7, 0.60, 0.08, 0.42]], [0.012, 0.016, 0.024], LENS, 18, 3); S.both((s) => { S.box(s * 0.62, 0.05, -2.18, 0.20, 0.05, 0.08, [1, 0.95, 0.82], LAMP(4)); S.box(s * 0.62, 0.14, 2.22, 0.22, 0.045, 0.06, [1, 0.06, 0.03], LAMP(4)); S.box(s * 0.6, -0.42, 0, 0.16, 0.03, 1.5, [0.25, 0.7, 1], LAMP(1.6)); }); return S; },
  hoverVan: () => { const S = new Shape(), A = [0.20, 0.19, 0.17], P = [0.55, 0.15, 0]; S.loft([[-3.2, 0.9, 0.5, 0.2], [-3.0, 1.12, 0.95, 0.55], [-1.7, 1.18, 1.25, 0.85], [3.0, 1.18, 1.28, 0.88], [3.2, 1.05, 1.1, 0.88]], A, P, 20, 6); S.box(0, 1.35, -2.95, 0.95, 0.36, 0.12, [0.012, 0.016, 0.024], LENS); S.both((s) => { S.box(s * 0.78, 0.1, -3.15, 0.20, 0.07, 0.08, [1, 0.95, 0.82], LAMP(4)); S.box(s * 0.85, 0.35, 3.2, 0.12, 0.25, 0.05, [1, 0.06, 0.03], LAMP(4)); S.box(s * 1.19, 0.9, 0.8, 0.03, 0.5, 1.6, [0.95, 0.35, 0.12], LAMP(0.7)); S.box(s * 0.75, -0.44, 0.2, 0.2, 0.04, 2.3, [0.25, 0.7, 1], LAMP(1.6)); }); return S; },
  blockTruck: () => { const S = new Shape(), A = [0.09, 0.095, 0.105], P = [0.6, 0.35, 0], Rd = [0.42, 0.03, 0.03]; S.box(0, 1.5, 0, 4.6, 1.5, 1.3, A, P); S.box(0, 4.6, 0, 4.5, 1.5, 0.35, A, P); S.box(0, 4.6, 0.42, 4.2, 1.2, 0.05, Rd, P); for (let i = -3; i < 4; i++) S.box(i * 1.2, 0.55, 1.34, 0.42, 0.16, 0.04, [1, 0.62, 0.10], LAMP(3)); S.both((s) => { S.box(s * 3.9, 6.35, 0, 0.32, 0.20, 0.32, [1, 0.08, 0.05], LAMP(6)); S.box(s * 4.5, 3, 0, 0.16, 3, 0.5, Rd, P); }); return S; },
  gatePost: () => { const S = new Shape(), A = [0.10, 0.105, 0.115], P = [0.5, 0.4, 0]; S.box(0, 0.5, 0, 0.7, 0.5, 0.7, A, P); S.box(0, 5, 0, 0.30, 5, 0.34, A, P); for (let i = 0; i < 9; i++) S.box(0, 1 + i, 0.36, 0.10, 0.22, 0.04, [1, 0.14, 0.05], LAMP(3)); S.box(0, 10.1, 0, 0.45, 0.2, 0.45, [1, 0.08, 0.05], LAMP(5)); return S; },
  fallSpan: () => { const S = new Shape(), A = [0.12, 0.125, 0.14], P = [0.7, 0.2, 0]; S.box(0, 0, 0, 1, 1.35, 1.7, A, P); for (const s of [-1, 1]) { S.box(0, 0.25, s * 1.72, 0.97, 0.5, 0.04, [0.45, 0.70, 0.90], LAMP(0.9)); S.box(0, 1.38, s * 1.5, 1, 0.10, 0.12, [0.7, 0.09, 0.04], P); } return S; },
  gunBoat: () => { const S = new Shape(), A = [0.075, 0.08, 0.095], P = [0.42, 0.35, 0], Rd = [0.36, 0.03, 0.04]; S.loft([[-4.6, 0.3, 0.25, -0.3], [-3.6, 1.2, 0.8, -0.1], [-1, 1.9, 1.15, 0.1], [2, 1.8, 1.1, 0.2], [3.8, 1.1, 0.7, 0.35], [4.2, 0.8, 0.5, 0.35]], A, P, 22, 2.8); S.loft([[-3.5, 0.5, 0.06, 0.62], [-2.4, 0.85, 0.34, 0.85], [-1.0, 0.7, 0.2, 1.15]], [1, 0.12, 0.05], LAMP(0.9), 16); S.both((s) => { S.box(s * 2.6, 0.1, 0.6, 1.0, 0.14, 1.2, Rd, P); S.loft([[-1.3, 0.55, 0.55, 0, s * 3.7], [0.4, 0.85, 0.85, 0, s * 3.7], [2.1, 0.7, 0.7, 0, s * 3.7]], A, P, 18); S.loft([[2.1, 0.55, 0.55, 0, s * 3.7], [2.2, 0.5, 0.5, 0, s * 3.7]], [1, 0.45, 0.15], LAMP(4), 16); S.tube([s * 0.8, -1.1, -1.2], [s * 0.8, -1.35, -4.2], 0.17, 0.13, GUNMETAL, METAL, 10); S.box(s * 1.2, -0.9, 0.5, 0.12, 0.05, 2.2, [1, 0.1, 0.05], LAMP(3)); }); return S; },
  liftShip: () => { const S = new Shape(), A = [0.52, 0.54, 0.55], B = [0.07, 0.30, 0.30], P = [0.5, 0.1, 0]; S.loft([[-13, 1.0, 0.6, 7.2], [-10, 4.2, 1.9, 7.0], [-2, 6.0, 2.6, 7.0], [6, 5.8, 2.5, 7.0], [9, 5.0, 2.2, 7.1]], A, P, 26, 3.2); S.box(0, 6.6, 9.05, 3.6, 1.5, 0.12, [1, 0.78, 0.48], LAMP(1.6)); S.hull([[9.0, 5.0], [15.5, 0.15]].map(([z, y]) => [[-3, y, z], [3, y, z], [3, y - 0.35, z], [-3, y - 0.35, z]]), [0.20, 0.21, 0.22], P); S.both((s) => { S.box(s * 3.05, 5.0, 9.4, 0.12, 0.35, 0.8, B, P); for (let i = 0; i < 6; i++) S.box(s * 2.8, 4.75 - i * 0.86, 9.6 + i * 1.12, 0.10, 0.10, 0.22, [0.3, 1, 0.6], LAMP(4)); S.wing(s * 5.2, s * 11, 6, 2.6, 0.35, 0.12, 2, 4.5, B, P); S.loft([[1, 1.1, 1.1, 6.6, s * 8.4], [4, 1.5, 1.5, 6.6, s * 8.4], [7.5, 1.2, 1.2, 6.6, s * 8.4]], A, P, 18); S.loft([[7.5, 0.95, 0.95, 6.6, s * 8.4], [7.6, 0.9, 0.9, 6.6, s * 8.4]], [0.35, 0.85, 1], LAMP(5), 18); S.box(s * 5.7, 7.0, -1, 0.10, 0.22, 6, [0.3, 1, 0.8], LAMP(1.5)); }); S.box(0, 8.9, -7.6, 1.7, 0.35, 1.4, [0.012, 0.016, 0.024], LENS); return S; },
  metroCar: () => { const S = new Shape(); S.box(0, 1.9, 0, 1.45, 1.65, 9.6, [0.30, 0.33, 0.33], [0.45, 0.4, 0]); S.both((s) => { S.box(s * 1.46, 2.4, 0, 0.03, 0.55, 9.0, [1, 0.82, 0.55], LAMP(1.4)); S.box(s * 1.47, 1.2, 0, 0.03, 0.14, 9.4, [0.85, 0.08, 0.05], LAMP(0.8)); }); return S; },
});

const City = {
  __proto__: Speeder, ground: true, cockpit: false, gone: 0, foes: [], bolts: [], bits: [], booms: [], motes: [], tail: null, target: null, words: { jump: 'ブレーキ', eye: '乗り手', arrive: '占領された大都市へ。', unit: '台' },
  reset(keep) {
    Metro.path(); if (!keep) this.gone = 0; const g = Metro.frame(14);
    Object.assign(this, { at: 14, u: 0, y: 1.6, vu: 0, yaw: g.yaw, roll: 0, spin: 0, nose: 0, speed: 16, slide: 0, energy: 100, cool: 0, side: 1, stopT: -9, stopCool: 0, burst: 0, target: null, wait: 3.0, tip: 0, cam: null, clear: 0, foes: [], bolts: [], bits: [], booms: [], combo: 0, comboT: 0, tail: null, alarm: 0, near: new Map(), hurtT: 0, run: 0, runT: 0, drawn: null, fade: 0, pushK: 0, wasFast: false, boat: null, boatDone: false, marks: [], train: -1, out: 0, shipY: 0, told: {}, left: 1, queue: 1 });
    Object.assign(Player, { p: Metro.at(14, 0, 1.6), v: g.f.map((x) => x * 16), yaw: g.yaw, pitch: 0 }); this.motes = Array.from({ length: 110 }, () => [0, 1, 2].map(() => (Math.random() - 0.5) * 44)); this.plot(); Route.mesh?.call(Route);
  },
  flip() { this.cockpit = !this.cockpit; this.cam = null; store.set('city', this.cockpit ? '1' : '0'); $('eye').textContent = this.cockpit ? 'うしろ' : '乗り手'; },
  hurt(d, at) { const was = Game.dead; Speeder.hurt.call(this, d, at); if (Game.dead && !was && this.booms.length) this.booms[this.booms.length - 1].life = 0.8; },
  bird() {}, begin() {},
  // じゃま物を並べる。となりとの間は、必ずよける時間をとる
  plot() {
    const n = Game.wave, R = makeRng(97 + Game.stage * 31 + n), T = this.things = [], G = Metro.guard || 806, gap = Math.max(52, 92 - n * 5), free = (s) => Math.abs(s - G) > 48 && Math.abs(Metro.mix(Metro.K, s)) < 0.014; let last = '';
    for (let s = 150; s < CITY.end - 130; s += gap + R() * 34) {
      if (!free(s)) { s -= gap * 0.6; s += 12; continue; } if (Math.abs(s - 1500) < 75) continue; let k; do k = ['low', 'high', 'half', 'car', 'car'][Math.floor(R() * 5)]; while (k === last && k !== 'car'); last = k; const g = Metro.frame(s);
      if (k === 'low' || k === 'high') T.push({ k, s }); else if (k === 'half') { const e = R() < 0.5 ? -1 : 1; if (g.L + g.R < 19) { T.push({ k: 'low', s }); continue; } T.push({ k, s, u: e * ((e > 0 ? g.R : g.L) - 4.7), hw: 4.6 }); }
      else { const m = 1 + Math.floor(R() * Math.min(3, 1 + n / 3)); for (let i = 0; i < m; i++) { const on = R() < 0.45, w = Math.min(g.L, g.R) - 2.5; T.push({ k: 'car', s: s + i * 15 + (on ? 150 : 0), u: clamp((i % 2 ? -1 : 1) * (2.4 + R() * 4), -w, w), y: R() < 0.72 ? 0.9 : 4.3, v: on ? -13 - R() * 7 : 14 + R() * 6, van: R() < 0.3, tint: Math.floor(R() * 4) }); } }
    }
    T.push({ k: 'fall', s: 1500, e: R() < 0.5 ? -1 : 1, t: -1 }); T.sort((a, b) => a.s - b.s);
  },

  step(dt, c) {
    const P = Player, S = CITY, G = Game; G.time += dt; this.tip += dt; this.hurtT -= dt; this.fade = Math.max(0, this.fade - dt * 1.6); if (this.clear) { c.x = c.y = 0; c.fire = false; }
    const g = Metro.frame(this.at), left = S.end - this.at;
    P.yaw = clamp(P.yaw - c.x * 1.15 * dt * (this.stopping() ? 1.6 : 1), this.yaw - 0.6, this.yaw + 0.6); P.pitch = clamp(P.pitch + c.y * 1.9 * dt, -0.5, 0.78); if (!c.y) P.pitch = damp(P.pitch, 0, 1.6, dt);
    // 何も押していない時は、道の向きへもどる
    this.steerT = c.x ? 0.45 : (this.steerT || 0) - dt; if (this.steerT <= 0 || this.clear) { const want = g.yaw + clamp((this.clear ? this.u : clamp(this.u, -99, 99) * 0.25) * 0.05, -0.4, 0.4); P.yaw += clamp(wrap(want - P.yaw), -0.6, 0.6) * (1 - Math.exp(-(this.clear ? 4 : 2.6) * dt)); }
    const dy = clamp((P.yaw - this.yaw) * (1 - Math.exp(-6 * dt)), -2 * dt, 2 * dt); this.yaw += dy;
    this.burst -= dt; this.stopCool -= dt; if (this.stopT >= 0) { this.stopT += dt; if (this.stopT > S.stop) this.stopT = -9; }
    // 急な角の手前では、曲がれる速さまで自動で落とす
    let lim = 99; for (let d = 0; d < 45; d += 9) lim = Math.min(lim, CITY.bend / Math.max(0.008, Math.abs(Metro.mix(Metro.K, this.at + d))) + d * 0.55); const fast = (c.boost || this.burst > 0) && !this.stopping() && !G.dead; this.fast = fast;
    this.speed = damp(this.speed, G.dead ? 0 : this.clear ? clamp((S.end + 21 - this.at) * 1.15, 0, 40) : Math.min(lim, this.stopping() ? S.brake : fast ? S.boost : S.cruise + Math.min(8, G.wave * 0.8)), G.dead ? 1.6 : this.clear ? 7 : this.stopping() ? 5 : lim < this.speed ? 3.2 : 1.9, dt);
    const rel = wrap(this.yaw - g.yaw), m = 1 + g.k * this.u, ds = this.speed * Math.cos(rel) / Math.max(0.3, m) * dt; this.slide = damp(this.slide, 0, 3.4, dt); this.vu = -this.speed * Math.sin(rel) + this.slide; this.at += ds; this.u += this.vu * dt; this.gone = Math.max(this.gone, this.at);
    const n = Metro.frame(this.at), turn = wrap(n.yaw - g.yaw); this.yaw += turn; P.yaw += turn; this.spin = damp(this.spin, dy / dt + turn / dt * 0.75, 9, dt); this.roll = damp(this.roll, clamp(this.spin * 0.62 - this.slide * 0.04, -0.95, 0.95), 8, dt);
    // 壁と光の柵
    const lo = -n.L + 1.1, hi = n.R - 1.1; if (this.u < lo || this.u > hi) { const e = this.u < lo ? 1 : -1; this.u = e > 0 ? lo : hi; const into = Math.abs(this.vu); this.slide = e * Math.min(9, 3 + into * 0.4); this.yaw = n.yaw - e * 0.05; P.yaw = this.yaw - e * 0.06; if (this.hurtT <= 0 && !G.dead && !this.clear) { this.hurtT = 0.55; this.hurt(into > 14 ? 13 : 7, P.p); this.speed *= 0.72; this.spark(P.p, 16, 14); Sound.thud(0.8); Sound.clank(); } }
    // 高さ。線路の下では、天井より低く
    const under = Math.abs(this.at - (Metro.guard || 806)) < 42, top = under ? 5.6 : S.high, want = G.dead ? 0.4 : this.clear ? lerp(1.7, 6.2, soft(S.end + 5, S.end + 13, this.at)) : clamp(1.7 + (P.pitch > 0 ? P.pitch * 8.2 : P.pitch * 1.3), 1.05, top), was = this.y; this.y = Math.max(0.6, damp(this.y, want, 4.6, dt)); this.nose = damp(this.nose, clamp((this.y - was) / dt / Math.max(this.speed, 15) * 1.1 + (this.stopping() ? 0.30 : fast ? -0.05 : 0), -0.4, 0.5), 7, dt);
    const q = Metro.at(this.at, this.u, this.y), f = this.dir(); P.v = q.map((x, i) => (x - P.p[i]) / dt); P.p = q; if (V.len(P.v) > 140) P.v = f.map((x) => x * this.speed);

    this.obstacles(dt); this.aim(); this.cool -= dt; this.energy = Math.min(100, this.energy + (c.fire ? RIDER.cool * 0.35 : RIDER.regen) * dt);
    if (c.fire && this.cool <= 0 && !G.dead) { if (this.energy > RIDER.heat) this.shoot(); else { this.cool = 0.5; Sound.empty(); } }
    for (const e of this.foes) if (e.boat) this.cruiseBoat(e, dt); else this.think(e, dt); this.fly(dt); this.foes = this.foes.filter((e) => e.hp > 0);
    for (const b of this.bits) { b.t += dt; b.v[1] -= 14 * dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; } this.bits = this.bits.filter((b) => b.t < b.life).slice(-300); for (const b of this.booms) b.t += dt; this.booms = this.booms.filter((b) => b.t < b.life);
    this.runT -= dt; if (this.runT <= 0) this.run = 0; if (this.train < 0 && this.at > 690) { this.train = 0; Sound.burst(1.6, 260, 90, 0.5, 'lowpass'); } if (this.train >= 0) this.train += dt; if (G.dead) return;
    this.comboT -= dt; this.wait -= dt; const riders = this.foes.filter((e) => !e.boat).length;
    if (this.wait <= 0 && !this.clear && left > 330 && riders < Math.min(4, 1 + Math.ceil(G.wave / 2))) { this.wait = Math.max(2.4, 4.8 - G.wave * 0.2); this.send(); }
    if (!this.boat && !this.boatDone && this.at > 1130 && !this.clear) this.sendBoat();
    if (left < 3 && !this.clear) this.arrive5(); if (this.clear > 0) this.land(dt);
    this.tail = this.foes.find((e) => e.role === 'tail' && !e.over && !e.boat && this.at - e.s < 45) || null; this.alarm -= dt; if (this.tail && this.alarm <= 0) { this.alarm = 0.9; Sound.tone(0.14, 1250, 820, 0.12, 'square'); }
  },
  // 着いた。船の中へ乗りこむと、追っ手は味方の船が撃ち落とす
  arrive5() { this.clear = 5.2; for (const e of this.foes) { this.boom(e.p, 2.6); this.spark(e.p, 24, 18); e.hp = -99; } this.foes = []; this.boat = null; this.marks = []; this.bolts = []; Game.heal(30); Game.score += 800; Sound.explode(0.6); Route.arrive('city'); },

  // ---- じゃま物 ----
  // 光の門の光は、low なら下から 2.9m まで、high なら 3.1m より上
  obstacles(dt) {
    const P = Player, G = Game, pass = (o) => { if (o.done || G.dead || this.clear) return; o.done = true; this.run++; this.runT = 6; const pt = 40 * Math.min(8, this.run); G.score += pt; Sound.whoosh(0.8); if (this.run % 4 === 0) G.sfx('すり抜け ' + this.run + '連続', 1); }, hit = (o, d, msg) => { o.done = true; if (this.hurtT > 0 || G.dead || this.clear) return; this.hurtT = 0.7; this.hurt(d, P.p); this.speed *= 0.55; this.run = 0; this.spark(P.p, 22, 15); Sound.thud(1); if (msg) G.sfx(msg, 1.1); };
    for (const o of this.things) {
      if (o.v) { if (o.s - this.at < 330) { o.s += o.v * dt; const w = Metro.frame(o.s); o.u = clamp(o.u, -w.L + 1.6, w.R - 1.6); } } const d = o.s - this.at; if (d < -30 || d > 340) continue;
      if (o.k === 'car') { const L = o.van ? 3.6 : 2.7, w = o.van ? 1.75 : 1.5, h = o.van ? 2.1 : 1.05, a = Math.abs(d), b = Math.abs(o.u - this.u), y = Math.abs(this.y - o.y - (o.van ? 0.8 : 0.1)); if (a < L && b < w && y < h + 0.45) { if (!o.crash) { o.crash = true; hit(o, 14, '衝突!!'); this.slide += Math.sign(this.u - o.u || 1) * 8; o.u -= Math.sign(this.u - o.u || 1) * 1.5; } } else if (d < -L && !o.done) { if (b < 3.4 && y < 2.6) pass(o); else o.done = true; } }
      else if (o.k === 'low' || o.k === 'high') { if (d <= 0 && !o.done) (o.k === 'low' ? this.y < 3.0 : this.y > 3.3) ? hit(o, 16, '光の門に当たった!!') : pass(o); }
      else if (o.k === 'half') { if (Math.abs(d) < 1.8 && Math.abs(o.u - this.u) < o.hw + 0.7) { if (!o.done) hit(o, 18, '衝突!!'); const e = Math.sign(this.u - o.u) || -Math.sign(o.u) || 1; this.u = o.u + e * (o.hw + 0.75); this.slide = e * 5; } else if (d < -2 && !o.done) pass(o); }
      else if (o.k === 'fall') {
        if (o.t < 0 && d < Math.max(105, this.speed * 2.6)) { o.t = 0; Sound.explode(0.9); G.addShake(0.6); this.boom(Metro.at(o.s, o.e * 17, 25), 6); G.sfx('空中通路が落ちてくる!!', 1.3); Sound.burst(1.4, 200, 40, 0.9, 'lowpass'); }
        if (o.t >= 0) { const was = o.t; o.t += dt; if (was < 1.05 && o.t >= 1.05) { Sound.thud(1); Sound.explode(0.7); G.addShake(0.7); const p = Metro.at(o.s, o.e * 13, 0.5); this.spark(p, 40, 20); this.boom(p, 3); } }
        if (d <= 0 && !o.done) { const y = this.beamY(o, this.u); this.y > y - 1.9 && this.y < y + 1.9 || this.u * o.e > 11 ? hit(o, 24, '衝突!!') : (pass(o), G.score += 200, G.sfx('くぐり抜けた!! +200', 1.3)); }
      }
    }
    this.marks = this.marks.filter((m) => { m.t -= dt; if (m.t > 0) return true; const p = Metro.at(m.s, m.u, 0.4), d = Math.hypot(m.s - this.at, m.u - this.u); this.boom(p, 2.6); this.spark(p, 24, 17); Sound.explode(clamp(1.1 - d / 60, 0.2, 0.9)); if (d < 3.4 && this.y < 5.2 && !G.dead) this.hurt(13, P.p); return false; });
  },
  // 落ちた空中通路の高さ。e の側の端が道に着き、反対の側は高く残る
  beamY(o, u) { const k = soft(0, 1.05, Math.max(0, o.t)); return lerp(25, lerp(9.8, 0.6, clamp((u * o.e + 13) / 26, 0, 1)), k * k); },

  // ---- 追っ手 ----
  send() { const n = Game.wave, front = Math.random() < 0.3, hp = 3 + Math.floor(n / 4), s = Math.max(4, this.at + (front ? 105 : -46)), e = { s, u: (Math.random() - 0.5) * 8, y: 1.6 + Math.random() * 1.6, p: [0, 0, 0], v: [0, 0, 0], yaw: this.yaw, roll: 0, r: 1.5, hp, max: hp, role: front ? 'lead' : this.tip > 7 && !this.tail && Math.random() < 0.6 ? 'tail' : Math.random() < 0.5 ? 'side' : 'lead', t: 0, lat: (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 5), off: 32 + Math.random() * 20, cool: 1.5 + Math.random(), shots: 0, flash: 0, wild: 0, over: 0, seed: Math.random() * 9, speed: this.speed + 6, push: 0 }; e.p = Metro.at(e.s, e.u, e.y); this.foes.push(e); if (!front) Sound.whoosh(0.8); },
  think(e, dt) {
    const n = Game.wave, G = Game, ah = e.s - this.at, sd = e.u - this.u, g = Metro.frame(e.s); e.t += dt; e.cool -= dt; e.flash -= dt; e.over = Math.max(0, e.over - dt);
    if (e.t > 6 + e.seed * 0.4 && !e.wild && !G.dead) { const t = Math.random(), busy = this.foes.some((o) => o !== e && o.role === 'tail'); e.role = e.role === 'lead' ? (!busy && t < 0.5 && this.tip > 7 ? 'tail' : t < 0.8 ? 'side' : 'lead') : 'lead'; e.t = 0; e.lat = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 6); e.off = 26 + Math.random() * 22; }
    const goal = e.role === 'tail' ? [-15, this.u + Math.sin(e.t * 1.3 + e.seed) * 2.5] : e.role === 'side' ? [2.5, this.u + Math.sign(e.lat) * (e.t < 2.2 ? 6 : 0.6)] : [e.off, e.lat + Math.sin(e.t * 1.1 + e.seed) * 3];
    e.speed = damp(e.speed, e.over ? 56 : G.dead ? 50 : e.wild ? 42 : clamp(this.speed + clamp((goal[0] - ah) * 1.1, -26, 34), 8, 105), 4, dt); e.s += e.speed / Math.max(0.4, 1 + g.k * e.u) * dt;
    let vu; if (e.wild) { e.wild -= dt; vu = e.push * 15; if (e.wild <= 0) { e.wild = 0; e.t = 0; e.role = 'lead'; } } else { vu = clamp((goal[1] - e.u) * 2.0, -9, 9); for (const o of this.things) { const d = o.s - e.s; if (o.u === undefined || d < 0 || d > 34) continue; const w = (o.hw || 1.6) + 1.6 - Math.abs(o.u - e.u); if (w > 0) vu = (e.u >= o.u ? 1 : -1) * (o.hw && Math.abs(o.u) > 2 ? -Math.sign(o.u) * Math.sign(e.u - o.u || 1) : 1) * 11; } } e.vu = damp(e.vu || 0, vu, 6, dt); e.u += e.vu * dt;
    let up = 1.7 + Math.sin(e.t * 2 + e.seed) * 0.25 + (e.seed % 1) * 0.8; for (const o of this.things) { const d = o.s - e.s; if (o.k === 'low' && d > -4 && d < 26) up = 4.6; } e.y = damp(e.y, up, 4.5, dt);
    if (e.u < -g.L + 1 || e.u > g.R - 1) { if (e.wild) { G.sfx('壁に激突', 1); this.down(e, 300); return; } e.u = clamp(e.u, -g.L + 1, g.R - 1); }
    const p = Metro.at(e.s, e.u, e.y); e.v = e.p.map((x, i) => clamp((p[i] - x) / dt, -110, 110)); e.p = p; e.yaw = g.yaw - Math.atan2(e.vu, Math.max(20, e.speed)); e.roll = damp(e.roll, clamp(g.k * e.speed * 0.6 - e.vu * 0.05 + (e.wild ? Math.sin(e.t * 20) * 0.5 : 0), -1, 1), 7, dt);
    if (Math.abs(ah) < 2.6 && Math.abs(sd) < 1.55 && Math.abs(e.y - this.y) < 1.8 && !e.wild && !G.dead && !this.clear) { const s = Math.sign(sd) || 1, mine = this.vu * s > 1.2; e.wild = 1.5; e.push = s * (mine ? 1 : 0.55); this.slide -= s * (mine ? 3 : 7); Sound.clank(); Sound.thud(0.7); G.addShake(0.35); this.spark(plus(Player.p, minus(e.p, Player.p), 0.5), 14, 16); if (mine) { G.score += 50; G.sfx('体当たり!!', 1.2); } else this.hurt(7, e.p); }
    if (Math.abs(ah) > 190) { e.s = Math.max(4, this.at - 48); e.wild = 0; e.role = 'lead'; e.t = 0; }
    if (e.cool <= 0 && e.role === 'tail' && ah < -7 && ah > -45 && !e.over && !e.wild && !G.dead && !this.clear) { const w = minus(e.p, Player.p), v = 130 + this.speed, t = V.len(w) / v, miss = Math.max(0.7, 2.6 - n * 0.16), d = V.norm(w.map((x, i) => -x + Player.v[i] * t + (Math.random() - 0.5) * 2 * miss)); this.bolts.push({ p: plus(e.p, d, 2.4), v: d.map((x) => x * v), t: 0, life: 1.1, mine: false, damage: 6 + Math.min(7, n * 0.6) }); Sound.shot(0.25); e.cool = ++e.shots % 3 ? 0.2 : Math.max(1.0, 2.1 - n * 0.1) + Math.random() * 0.6; }
  },
  // 見張りの飛行艇。高層ビルの谷間で頭の上に現れ、道に赤い印を付けて撃ってくる
  sendBoat() { const hp = 16 + Math.min(20, Game.wave * 2), e = this.boat = { boat: true, s: this.at + 120, u: 0, y: 46, p: Metro.at(this.at + 120, 0, 46), v: [0, 0, 0], yaw: this.yaw, roll: 0, r: 4.2, hp, max: hp, role: 'boat', t: 0, cool: 2.6, flash: 0, seed: 3, speed: this.speed, over: 0 }; this.foes.push(e); Game.sfx('飛行艇だ!!', 1.3); Sound.burst(1.2, 160, 60, 0.6, 'lowpass'); },
  cruiseBoat(e, dt) {
    e.t += dt; e.cool -= dt; e.flash -= dt; const n = Game.wave, leave = this.at > 1990 || Game.dead || this.clear, off = leave ? 260 : 46 + Math.sin(e.t * 0.7) * 7; e.s = damp(e.s, this.at + off, leave ? 0.8 : 2.2, dt); if (e.s < this.at + 18) e.s = this.at + 18; const g = Metro.frame(e.s); e.u = damp(e.u, Math.sin(e.t * 0.8) * Math.min(g.L, g.R) * 0.45, 2, dt); e.y = damp(e.y, leave ? 90 : 14.5 + Math.sin(e.t * 1.3) * 1.2, leave ? 0.7 : 1.2, dt);
    const p = Metro.at(e.s, e.u, e.y); e.v = e.p.map((x, i) => clamp((p[i] - x) / dt, -110, 110)); e.p = p; e.yaw = damp(e.yaw, e.yaw + wrap(g.yaw + Math.PI - e.yaw), 5, dt); e.roll = Math.sin(e.t * 0.8) * 0.15; if (leave && e.y > 70) { e.hp = -99; this.boat = null; this.boatDone = true; return; }
    if (e.cool <= 0 && !leave) { const m = Math.min(4, 2 + (n >> 2)); e.cool = Math.max(1.7, 2.7 - n * 0.1); for (let i = 0; i < m; i++) { const T = 1.25 + i * 0.16, s = this.at + this.speed * T, w = Metro.frame(s); if (Math.abs(s - 1500) < 60) continue; this.marks.push({ s, u: clamp(i ? this.u + (Math.random() - 0.5) * 15 : this.u + this.vu * 0.3, -w.L + 2, w.R - 2), t: T, T }); } Sound.tone(0.25, 520, 1500, 0.13, 'square'); }
  },
  down(e, pt) { if (e.boat) { if (e.hp < -50) return; for (let i = 0; i < 5; i++) this.boom(plus(e.p, [(Math.random() - 0.5) * 6, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 6]), 3 + Math.random() * 2); this.boat = null; this.boatDone = true; this.marks = []; Speeder.down.call(this, e, 600); Game.sfx('飛行艇を撃墜!!', 1.4); return; } Speeder.down.call(this, e, pt); },
  aim() { Speeder.aim.call(this); const T = this.target; if (T && T.s - this.at > 130) this.target = null; },
  fly(dt) {
    const P = Player, close = (b, c, r) => { const w = minus(c, b.p), t = clamp(V.dot(w, b.v) / V.dot(b.v, b.v), 0, dt); return V.len(plus(w, b.v, -t)) < r; };
    for (const b of this.bolts) { b.t += dt; if (b.mine) { const e = this.foes.find((e) => e.hp > 0 && close(b, [e.p[0], e.p[1] + 0.3, e.p[2]], e.r)); if (e) { b.t = 99; e.hp--; e.flash = 0.08; this.spark(b.p, 5, 9, e.v); if (e.hp <= 0) this.down(e, 100); else Sound.clank(); } } else if (close(b, [P.p[0], P.p[1] + 0.3, P.p[2]], 0.95)) { b.t = 99; this.hurt(b.damage, P.p); }
      b.p = plus(b.p, b.v, dt); if (b.t > 50) continue; const q = Metro.locate(b.p, this.at), g = Metro.frame(q.s); if (b.p[1] < 0 || b.p[1] < 9 && (q.u < -g.L || q.u > g.R)) { this.spark(b.p, 3, 7); b.t = 99; } } this.bolts = this.bolts.filter((b) => b.t <= b.life);
  },
  land(dt) { this.shipY = damp(this.shipY, this.clear < 2.9 ? 70 : 0, 0.55, dt); if ((this.clear -= dt) > 0) return; this.clear = 0; if (!Game.next()) Route.again(this); },

  // ---- 描く ----
  draw() {
    const P = Player, G = Game, t = G.time, dt = clamp(t - (this.drawn ?? t), 0, 0.1), M = Metro, X = Cosmos; this.drawn = t; M.init(); const inside = this.cockpit && !G.dead && !this.clear, wide = innerWidth / innerHeight, tall = wide < 0.8, wy = lerp(this.yaw, P.yaw, 0.5), c = this.cam || (this.cam = { yaw: wy, y: P.p[1], fov: 0, back: inside ? 0 : 1 });
    c.yaw = damp(c.yaw, wy, 11, dt); c.y = damp(c.y, P.p[1], 11, dt); c.fov = damp(c.fov, clamp((this.speed - 36) / 32, -0.4, 1), 3, dt); c.back = damp(c.back, inside ? 0 : 1, 9, dt);
    const sh = G.effects && !G.calm ? G.shake * G.shake : 0, buzz = G.effects && !G.calm ? clamp((this.speed - 40) / 40, 0, 1) * 0.0022 : 0, pitch = -0.03 + this.nose * 0.25 + Math.sin(t * 57) * (sh * 0.03 + buzz), yaw = c.yaw + Math.cos(t * 49) * (sh * 0.03 + buzz * 0.6), lean = G.calm ? 0 : this.roll * (inside ? 0.34 : 0.17);
    let fwd = this.dir(yaw, pitch), r0 = [Math.cos(yaw), 0, -Math.sin(yaw)]; const u0 = V.cross(r0, fwd), cl = Math.cos(lean), sl = Math.sin(lean); let right = r0.map((x, i) => x * cl + u0[i] * sl), up = u0.map((x, i) => x * cl - r0[i] * sl); const far = (tall ? 6.4 : 4.9) - c.fov * 0.5;
    let eye = [P.p[0], c.y, P.p[2]].map((x, i) => x - fwd[i] * far * c.back + (i === 1 ? lerp(1.12, 1.45, c.back) : 0)); { const q = M.locate(eye, this.at), g = M.frame(q.s), u = clamp(q.u, -g.L + 0.5, g.R - 0.5); if (u !== q.u) { const z = M.at(q.s, u); eye[0] = z[0]; eye[2] = z[2]; } eye[1] = Math.max(0.6, eye[1]); if (Math.abs(q.s - M.guard) < 27) eye[1] = Math.min(eye[1], 8); }
    if (this.clear) { const k = soft(5.2, 3.4, this.clear), g = M.frame(CITY.end - 16), e2 = M.at(CITY.end - 16, -9, 3.2), look = M.at(CITY.end + 18, 0, 7 + this.shipY * 0.8), w = V.norm(minus(look, e2)); eye = eye.map((x, i) => lerp(x, e2[i], k)); fwd = V.norm(fwd.map((x, i) => lerp(x, w[i], k))); right = V.norm(V.cross(fwd, [0, 1, 0])); up = V.cross(right, fwd); }
    const fov = ((tall ? 84 : 66) + c.fov * (G.calm ? 5 : 13)) * Math.PI / 180; G.cam = { eye, right, up, fwd, ty: Math.tan(fov / 2), tx: Math.tan(fov / 2) * wide };
    X.begin(); M.items.length = 0; const q = Space.turnTo(this.yaw + this.spin * 0.06, this.nose, this.roll + (G.dead ? G.deadT * 3 : 0)), at = (Q1, o, v) => plus(o, Q.rot(Q1, v)), B = [P.p[0], P.p[1] + Math.sin(t * 5) * 0.03, P.p[2]], glow = 1 + (this.fast ? 1.3 : 0) + Math.sin(t * 43) * 0.1, blink = G.inv > 0 && Math.sin(t * 60) > 0 ? 0.25 : 0, gone = this.clear && this.clear < 2.9;
    if (!gone) { M.put('bike', B, q, 1, { glow: (1.6 + glow * 1.6) * (G.dead ? 0 : 1), flash: blink }); if (c.back > 0.35 && !G.dead) M.put('rider', B, q, 1, { flash: blink }); if (!G.dead) { X.light(at(q, B, [0, 0.04, 1.65]), 0.14 + glow * 0.06, [0.10, 0.32, 0.66].map((x) => x * glow)); for (const s of [-1, 1]) X.light(at(q, B, [s * 0.52, -0.18, 1.36]), 0.10 + glow * 0.035, [0.08, 0.25, 0.52].map((x) => x * glow)); } }
    for (const e of this.foes) { if (e.boat) { M.put('gunBoat', e.p, Space.turnTo(e.yaw, -0.12, e.roll), 1, { flash: e.flash > 0 ? 0.5 : 0, r: 8 }); const g = M.at(e.s - 26, this.u, 0); X.light(plus(e.p, [0, -1, 0]), 2.2, [1.6, 0.3, 0.12]); const w = minus(g, e.p); X.light(plus(e.p, w, 0.5), 1.5, [0.20, 0.045, 0.03], 0, w.map((x) => x * 0.5)); continue; } const g = Space.turnTo(e.yaw, clamp(e.v[1] / 60, -0.3, 0.3), e.roll), o = { glow: 4, flash: e.flash > 0 ? 0.6 : 0 }; M.put('foeBike', e.p, g, 1.05, o); M.put('foeRider', e.p, g, 1.05, { ...o, glow: 1 }); X.light(at(g, e.p, [0, 0.04, 1.75]), 0.42, [2.4, 0.55, 0.16]); for (const s of [-1, 1]) X.light(at(g, e.p, [s * 0.55, -0.19, 1.45]), 0.24, [1.8, 0.4, 0.12]); }
    this.props(t); const hot = BEAM_COLOR.map((x) => x * x * 7 + 0.4), red = [8, 1.3, 0.3]; for (const b of this.bolts) { const v = V.norm(b.v); X.light(plus(b.p, v, -1.2), 0.10, b.mine ? hot : red, 0, v.map((x) => x * 1.5)); X.light(b.p, 0.7, (b.mine ? hot : red).map((x) => x * 0.10)); }
    // 小雨
    for (const m of this.motes) { for (let i = 0; i < 3; i++) m[i] -= Math.round((m[i] - eye[i]) / 44) * 44; m[1] -= 16 * dt; const d = plus(P.v.map((x) => -x * 0.012), [0, -0.30, 0]); X.light(m, 0.008, [0.20, 0.24, 0.34], 0, d); }
    for (const b of this.bits) { const k = 1 - b.t / b.life; X.light(b.p, 0.035 * (0.5 + b.s), [6 * k + 0.3, 2.4 * k * k, 0.6 * k * k * k], 0, b.v.map((x) => x * 0.02)); }
    this.blasts(); M.frame3({ p: eye, right, up, fwd, fov }, t, { head: at(q, B, [0, 0.1, -2]), dir: this.dir(this.yaw, -0.05), alarm: 0 }); this.hud();
  },
  // 車、門、落ちる通路、電車、空の車の列、待っている船
  props(t) {
    const X = Cosmos, M = Metro, C = [[1, 1, 1], [2.2, 0.5, 0.45], [0.5, 1.3, 2.0], [2, 1.7, 0.7]];
    for (const o of this.things) {
      const d = o.s - this.at; if (d < -25 || d > 330) continue; const g = M.frame(o.s), q = Q.yaw(g.yaw);
      if (o.k === 'car') { const back = o.v < 0, z = Q.yaw(g.yaw + (back ? Math.PI : 0)), p = M.at(o.s, o.u, o.y + Math.sin(t * 2 + o.u) * 0.06); M.put(o.van ? 'hoverVan' : 'hoverCar', p, z, 1.12, { r: 5 }); const f = g.f, w = (s, h) => plus(plus(p, g.r, s), f, h); if (back) for (const s of [-0.7, 0.7]) X.light(w(s, -2.7), 0.9, [1.6, 1.5, 1.2]); else for (const s of [-0.7, 0.7]) X.light(w(s, -2.7), 0.5, [1.6, 0.12, 0.06]); }
      else if (o.k === 'low' || o.k === 'high') { const on = 0.75 + 0.25 * Math.sin(t * 22 + o.s), a = -g.L + 0.4, b = g.R - 0.4, m = (a + b) / 2, h = (b - a) / 2, ys = o.k === 'low' ? [0.5, 1.1, 1.7, 2.3, 2.8] : [3.6, 4.4, 5.2, 6.0, 6.8, 7.6, 8.4], col = o.k === 'low' ? [5.5, 0.5, 0.2] : [5.5, 0.35, 2.0]; for (const u of [a, b]) M.put('gatePost', M.at(o.s, u), q, 1, { r: 11 }); for (const y of ys) { X.light(M.at(o.s, m, y), 0.055, col.map((x) => x * on), 0, g.r.map((x) => x * h)); X.light(M.at(o.s, m, y), 0.45, col.map((x) => x * 0.10 * on), 0, g.r.map((x) => x * h)); }
        if (d > 0 && d < 170) for (let i = 0; i < 3; i++) { const y0 = o.k === 'low' ? 4.2 + i * 0.9 : 2.5 - i * 0.7, e = o.k === 'low' ? -0.55 : 0.55, k = 0.4 + 1.8 * Math.max(0, Math.sin(t * 7 - i * 1.1)); for (const s of [-1, 1]) X.light(plus(M.at(o.s, s * 0.55 + m, y0 + e * 0.5), [0, 0, 0]), 0.10, [0.4 * k, 3.2 * k, 1.4 * k], 0, plus(g.r.map((x) => x * s * 0.55), [0, e * 0.5, 0])); } }
      else if (o.k === 'half') { M.put('blockTruck', M.at(o.s, o.u), q, 1, { r: 9, glow: 0.7 + 0.5 * Math.sin(t * 9) }); for (const s of [-3.9, 3.9]) X.light(M.at(o.s, o.u + s, 6.4), 1.5, [2.6, 0.25, 0.12].map((x) => x * (Math.sin(t * 9 + s) > 0 ? 1 : 0.2))); }
      else if (o.k === 'fall') { const a = [0, 0, 0].map((_, i) => 0), y0 = this.beamY(o, o.e * -20), y1 = this.beamY(o, o.e * 13), A = M.at(o.s, o.e * -21, y0 + 1.5 * (o.t >= 0 ? 1 : 0)), B = M.at(o.s, o.e * 13.5, y1), w = minus(B, A), l = V.len(w), m = plus(A, w, 0.5), f = g.f, x = w.map((v) => v / l), z = V.norm(V.cross(x, V.norm(V.cross(f, x)))); M.put('fallSpan', m, Q.basis ? Q.mul(Q.yaw(g.yaw + (o.e < 0 ? Math.PI : 0)), [0, 0, Math.sin(Math.asin(clamp((y1 - y0) / l, -1, 1)) / 2), Math.cos(Math.asin(clamp((y1 - y0) / l, -1, 1)) / 2)]) : q, [l / 2, 1, 1], { r: 24 }); if (o.t >= 0) for (let i = 0; i < 4; i++) X.light(M.at(o.s, o.e * (12 - i * 2), 0.8 + i * 0.3), 1.4, [1.6, 0.6, 0.15].map((v) => v * (0.6 + 0.4 * Math.sin(t * 17 + i * 2)))); }
    }
    for (const m of this.marks) { const k = 1 - m.t / m.T, p = M.at(m.s, m.u, 0.12); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, r = 3.1; X.light([p[0] + Math.cos(a) * r, 0.15, p[2] + Math.sin(a) * r], 0.09, [6, 0.7, 0.2].map((x) => x * (0.5 + k)), 0, [-Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62]); } if (m.t < 0.22) { const h = 8; X.light([p[0], h, p[2]], 0.35, [7, 1.4, 0.4], 0, [0, h, 0]); } else X.light([p[0], 6 * (1 - k) + 0.4, p[2]], 0.05, [3, 0.4, 0.15], 0, [0, 6 * (1 - k) + 0.3, 0]); }
    // 頭の上の線路を走る電車
    if (this.train >= 0 && this.train < 9) { const g = M.frame(M.guard), q = Q.yaw(g.yaw + Math.PI / 2); for (let i = 0; i < 8; i++) { const u = -95 + this.train * 30 - i * 20; if (Math.abs(u) < 62) M.put('metroCar', M.at(M.guard - 6, u, 12.6), q, 1, { r: 11 }); } }
    // ビルの間を流れる、空の車の列
    for (let i = 0; i < 56; i++) { const l = i % 4, s0 = [300, 640, 1450, 1900][l], y = 48 + l * 17, k = ((t * (16 + l * 4) + i * 37) % 520) - 260, a = M.frame(s0), p = plus(plus(a.p, a.r, k), a.f, (l % 2 ? 1 : -1) * 5 + 60); X.light([p[0], y + Math.sin(i * 7) * 1.5, p[2]], 0.55, i % 2 ? [2.2, 1.9, 1.4] : [2.2, 0.25, 0.12]); }
    for (const p of M.tips || []) X.light(p, 2.0, [2.4, 0.22, 0.10].map((x) => x * (Math.sin(t * 2.2 + p[0]) > 0.2 ? 1 : 0.15))); for (const p of M.twins || []) { X.light(p, 5, [2.6, 0.25, 0.12].map((x) => x * (0.7 + 0.3 * Math.sin(t * 3)))); for (let i = 0; i < 2; i++) { const a = t * 0.23 + i * 3.14 + p[0] * 0.1, d = V.norm([Math.cos(a) * 0.75, 0.55, Math.sin(a) * 0.75]); X.light(plus(p, d, 210), 9, [0.10, 0.030, 0.026], 0, d.map((x) => x * 210)); } }
    // 待っている味方の船
    const left = CITY.end - this.at; if (left < 420) { const g = M.frame(CITY.end + 28), p = M.at(CITY.end + 28, 0, this.shipY + Math.sin(t * 1.4) * 0.12), q = Q.yaw(g.yaw), w = (a, b, c) => plus(p, Q.rot(q, [a, b, c])); M.put('liftShip', p, q, 1, { r: 20 }); for (const s of [-1, 1]) { X.light(w(s * 8.4, 6.6, 8.2), 2.2, [0.5, 1.5, 2.2]); for (let i = 0; i < 5; i++) X.light(w(s * 3.4, 0.4, 17 + i * 9), 0.5 + Math.max(0, Math.sin(t * 6 + i)) * 0.5, [0.3, 2.6, 1.1]); } X.light(w(0, 6.4, 9.6), 5, [0.9, 0.62, 0.30]); if (this.shipY < 0.5) for (let i = 0; i < 6; i++) X.light(w((i - 2.5) * 3, 0.6, 2), 3, [0.09, 0.11, 0.13], 4, null, (t * 0.5 + i * 0.17) % 1, i / 6); }
  },

  // ---- 画面の数字 ----
  get goalD() { return CITY.end; },
  route() { return { id: 'city', end: CITY.end, d: this.at, seed: Game.stage, line: () => Array.from({ length: 101 }, (_, i) => { const p = Metro.frame(i / 100 * CITY.end).p; return [p[0], -p[2]]; }), spot: Metro.at(CITY.end + 24, 0, 7) }; },
  tips() {
    const T = Touch.on, o = this.things.find((o) => o.s > this.at && o.s - this.at < 150 && ['low', 'high', 'fall'].includes(o.k)), n = Game.wave;
    if (this.marks.length && n < 4) return '<b>飛行艇だ！</b>赤い輪から離れろ。撃ち落とすこともできる';
    if (o && o.k === 'fall' && o.t >= 0) return o.e > 0 ? '<b>落ちてくる！</b>左へよけて、下をくぐれ' : '<b>落ちてくる！</b>右へよけて、下をくぐれ';
    if (o && n < 3 && o.k === 'low') return T ? '<b>低い光の門</b>スティックを上へ。跳びこえろ' : '<b>低い光の門</b>↑ で高く飛んで、跳びこえろ';
    if (o && n < 3 && o.k === 'high') return T ? '<b>高い光の門</b>スティックを下へ。下をくぐれ' : '<b>高い光の門</b>↓ で低く飛んで、下をくぐれ';
    if (this.tail && n < 3) return T ? '<b>後ろにつかれた！</b>「ブレーキ」で前へ行かせろ' : '<b>後ろにつかれた！</b>スペースの急ブレーキで前へ行かせろ';
    return this.tip < 8 && n < 4 ? (T ? '<b>新都の逃走</b>スティックの左右でよけ、上下で高さを変える。「ビーム」で撃つ' : '<b>新都の逃走</b>←→ かマウスでよけ、↑↓ で高さを変える。クリックか E で撃つ') : '';
  },
};
GOALS.city = { name: '味方の船', see: '双子の塔だ！ 味方の船が待っている', win: '新都を脱出した!!', text: '味方の船に飛び乗った', op: ['新都を脱出した!!', '味方の船に飛び乗った'] };
