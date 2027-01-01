'use strict';
// 夜の町の最後。助け出したニナと、敵に支配された大都市の通りを走って逃げる（js/getaway.js の門から続く。描くのは js/metro.js）
//   街は、門を出るたびに変わる（js/places.js、選ぶのは js/escape.js）。新宿だけは、本物の建物のデータ（js/shinto.js）から作った。歌舞伎の通りから大通りへ出て、線路の橋をくぐると、迎えの船が降りてくる
//   主人公は、いつも前へ走る。左右でよけ、ジャンプで跳びこえ、伏せるで滑りこむ。ニナは同じ道を、すぐ後ろからついてくる
//   位置は、道のり at（s）と、道の中心からの横のずれ u と、足もとの高さ y。on が立っている間は、倒れてもここからやり直せる
//   じゃま物 things：low 低い光（跳ぶ）、high 高い光（滑りこむ）、van 横向きに止まった車、half 道の半分をふさぐ車、car 走る車、fall 落ちてくる看板の足場
const CITY = { start: 140, end: 850, run: 9.2, dash: 12.4, side: 6.6, jump: 5.9, g: 15.5, slide: 0.8, breath: 0.42 };
Object.assign(BIKES, {
  blockTruck: () => { const S = new Shape(), A = [0.09, 0.095, 0.105], P = [0.6, 0.35, 0], Rd = [0.42, 0.03, 0.03]; S.box(0, 1.5, 0, 4.6, 1.5, 1.3, A, P); S.box(0, 4.6, 0, 4.5, 1.5, 0.35, A, P); S.box(0, 4.6, 0.42, 4.2, 1.2, 0.05, Rd, P); for (let i = -3; i < 4; i++) S.box(i * 1.2, 0.55, 1.34, 0.42, 0.16, 0.04, [1, 0.62, 0.10], LAMP(3)); S.both((s) => { S.box(s * 3.9, 6.35, 0, 0.32, 0.20, 0.32, [1, 0.08, 0.05], LAMP(6)); S.box(s * 4.5, 3, 0, 0.16, 3, 0.5, Rd, P); }); return S; },
  gatePost: () => { const S = new Shape(), A = [0.10, 0.105, 0.115], P = [0.5, 0.4, 0]; S.box(0, 0.5, 0, 0.7, 0.5, 0.7, A, P); S.box(0, 5, 0, 0.30, 5, 0.34, A, P); for (let i = 0; i < 9; i++) S.box(0, 1 + i, 0.36, 0.10, 0.22, 0.04, [1, 0.14, 0.05], LAMP(3)); S.box(0, 10.1, 0, 0.45, 0.2, 0.45, [1, 0.08, 0.05], LAMP(5)); return S; },
  fallSpan: () => { const S = new Shape(), A = [0.12, 0.125, 0.14], P = [0.7, 0.2, 0]; S.box(0, 0, 0, 1, 1.35, 1.7, A, P); for (const s of [-1, 1]) { S.box(0, 0.25, s * 1.72, 0.97, 0.5, 0.04, [0.45, 0.70, 0.90], LAMP(0.9)); S.box(0, 1.38, s * 1.5, 1, 0.10, 0.12, [0.7, 0.09, 0.04], P); } return S; },
  gunBoat: () => { const S = new Shape(), A = [0.075, 0.08, 0.095], P = [0.42, 0.35, 0], Rd = [0.36, 0.03, 0.04]; S.loft([[-4.6, 0.3, 0.25, -0.3], [-3.6, 1.2, 0.8, -0.1], [-1, 1.9, 1.15, 0.1], [2, 1.8, 1.1, 0.2], [3.8, 1.1, 0.7, 0.35], [4.2, 0.8, 0.5, 0.35]], A, P, 22, 2.8); S.loft([[-3.5, 0.5, 0.06, 0.62], [-2.4, 0.85, 0.34, 0.85], [-1.0, 0.7, 0.2, 1.15]], [1, 0.12, 0.05], LAMP(0.9), 16); S.both((s) => { S.box(s * 2.6, 0.1, 0.6, 1.0, 0.14, 1.2, Rd, P); S.loft([[-1.3, 0.55, 0.55, 0, s * 3.7], [0.4, 0.85, 0.85, 0, s * 3.7], [2.1, 0.7, 0.7, 0, s * 3.7]], A, P, 18); S.loft([[2.1, 0.55, 0.55, 0, s * 3.7], [2.2, 0.5, 0.5, 0, s * 3.7]], [1, 0.45, 0.15], LAMP(4), 16); S.tube([s * 0.8, -1.1, -1.2], [s * 0.8, -1.35, -4.2], 0.17, 0.13, GUNMETAL, METAL, 10); S.box(s * 1.2, -0.9, 0.5, 0.12, 0.05, 2.2, [1, 0.1, 0.05], LAMP(3)); }); return S; },
  liftShip: () => { const S = new Shape(), A = [0.13, 0.17, 0.18], B = [0.07, 0.30, 0.30], P = [0.5, 0.1, 0]; S.loft([[-13, 1.0, 0.6, 7.2], [-10, 4.2, 1.9, 7.0], [-2, 6.0, 2.6, 7.0], [6, 5.8, 2.5, 7.0], [9, 5.0, 2.2, 7.1]], A, P, 26, 3.2); S.box(0, 6.6, 9.05, 3.6, 1.5, 0.12, [1, 0.70, 0.40], LAMP(0.55)); S.hull([[9.0, 5.0], [15.5, 0.15]].map(([z, y]) => [[-3, y, z], [3, y, z], [3, y - 0.35, z], [-3, y - 0.35, z]]), [0.07, 0.075, 0.08], P); S.both((s) => { S.box(s * 3.05, 5.0, 9.4, 0.12, 0.35, 0.8, B, P); for (let i = 0; i < 6; i++) S.box(s * 2.8, 4.75 - i * 0.86, 9.6 + i * 1.12, 0.10, 0.10, 0.22, [0.3, 1, 0.6], LAMP(4)); S.wing(s * 5.2, s * 11, 6, 2.6, 0.35, 0.12, 2, 4.5, B, P); S.loft([[1, 1.1, 1.1, 6.6, s * 8.4], [4, 1.5, 1.5, 6.6, s * 8.4], [7.5, 1.2, 1.2, 6.6, s * 8.4]], A, P, 18); S.loft([[7.5, 0.95, 0.95, 6.6, s * 8.4], [7.6, 0.9, 0.9, 6.6, s * 8.4]], [0.35, 0.85, 1], LAMP(5), 18); S.box(s * 5.7, 7.0, -1, 0.10, 0.22, 6, [0.3, 1, 0.8], LAMP(1.5)); }); S.box(0, 8.9, -7.6, 1.7, 0.35, 1.4, [0.012, 0.016, 0.024], LENS); return S; },
  metroCar: () => { const S = new Shape(); S.box(0, 1.9, 0, 1.45, 1.65, 9.6, [0.30, 0.33, 0.33], [0.45, 0.4, 0]); S.both((s) => { S.box(s * 1.46, 2.4, 0, 0.03, 0.55, 9.0, [1, 0.82, 0.55], LAMP(1.4)); S.box(s * 1.47, 1.2, 0, 0.03, 0.14, 9.4, [0.85, 0.08, 0.05], LAMP(0.8)); }); return S; },
});


const City = {
  __proto__: Speeder, on: false, ground: true, cockpit: false, gone: 0, foes: [], bolts: [], bits: [], booms: [], motes: [], tail: null, target: null, words: { jump: '跳ぶ', dash: '全力', duck: true, eye: '目線', arrive: '', unit: '人', body: '体力' },
  // 難しさ。5面から先は、ゆるやかに上がる
  get hard() { const n = Game.wave; return n <= 4 ? n : Math.min(8, 4 + (n - 4) * 0.25); },
  reset(keep) {
    this.pl = PLACES.find((p) => p.id === this.where) || PLACES[(Math.max(1, Game.wave) - 1) % PLACES.length]; Metro.use(this.pl); if (!keep) this.gone = 0; const s = CITY.start, g = Ways.frame(s);
    Object.assign(this, { at: s, u: 0, y: 0, vy: 0, vu: 0, air: false, buffer: 0, duck: 0, slideT: 0, held: false, stag: 0, breath: 1, stride: 0, yaw: g.yaw, spin: 0, speed: CITY.run, energy: 100, cool: 0, recoil: 0, flashT: 0, aimT: 0, burst: 0, target: null, wait: 3.2, tip: 0, cam: null, clear: 0, foes: [], bolts: [], bits: [], booms: [], combo: 0, comboT: 0, tail: null, hurtT: 0, run: 0, runT: 0, drawn: null, fade: 0, boat: null, boatDone: false, marks: [], train: -1, shipY: 60, left: 1, queue: 1, trail: [], side: 1, chase: 0, told: null, inZone: null, leap: false });
    Object.assign(Player, { p: Ways.at(s, 0, 0), v: g.f.map((x) => x * CITY.run), yaw: g.yaw, pitch: 0 }); this.plot();
  },
  // 夜の町の門から、ここへ続ける
  enterFrom(result) { const G = Game; this.on = true; G.scene = this; G.locked = null; G._guide = ''; input.jumpPressed = input.dashPressed = false; this.where = this.want || Deck.pick('city', PLACES.map((p) => p.id)); this.salt = Math.floor(Math.random() * 1000) * 7; Deck.mark('city', this.where); this.reset(true); Metro.init(); this.fade = 1; G.inv = 1; G.heal(35); labels(); G.banner(this.pl.name + 'へ出た!!', result); Sound.siren(); },
  flip() { this.cockpit = !this.cockpit; this.cam = null; store.set('runner', this.cockpit ? '1' : '0'); $('eye').textContent = this.cockpit ? 'うしろ' : '目線'; },
  // 壁ぎわの、店先の物や歩道の柵より内がわを走る
  rim(w) { return w < 7 ? 0.75 : lerp(1.9, 4.0, soft(11, 16, w)); },
  bird() {}, begin() {}, ready() { return this.breath; },
  // じゃま物と、通りの人を並べる
  plot() {
    const n = this.hard, R = makeRng(131 + Game.stage * 31 + n + (this.salt || 0)), T = this.things = [], G = Metro.guard, pl = this.pl, gap = Math.max(17, 27 - n * 1.3); let last = '';
    for (let s = CITY.start + 34; s < CITY.end - 26; s += gap + R() * 9) {
      if (Math.abs(s - this.pl.fall) < 30) continue; const z = Ways.near(s - 8, s + 14), zi = Ways.zone(s); if (z && !zi) continue; if (zi) { this.fill(zi, s, n, R); continue; } const g = Ways.frame(s), wide = g.L + g.R > 19; let k; do k = ['low', 'high', 'van', 'car', wide ? 'half' : 'low'][Math.floor(R() * 5)]; while (k === last); const foot = pl.foot && s > pl.foot; last = k;
      if (k === 'low' || k === 'high') T.push({ k, s }); else if (k === 'half') { const e = R() < 0.5 ? -1 : 1; T.push({ k, s, u: e * ((e > 0 ? g.R : g.L) - 4.7), hw: 4.6 }); } else if (k === 'van') { const e = R() < 0.5 ? -1 : 1; T.push({ k, s, u: e * ((e > 0 ? g.R : g.L) - (foot ? 3.4 : 3.3)), hw: foot ? 2.1 : 3.4, stall: foot }); }
      else if (Ways.near(s - 30, s + 90)) T.push({ k: R() < 0.5 ? 'low' : 'high', s }); else { const w = Math.min(g.L, g.R) - 2.2; T.push({ k: 'car', s: s + 55, u: clamp((R() - 0.5) * 9, -w, w), y: 0.9, v: foot ? -3.5 - R() * 2 : -8 - R() * 4, van: !foot && R() < 0.3, rick: foot }); }
    }
    for (const z of Ways.list()) for (const q of z.gaps || []) T.push({ k: 'gap', s: q }); T.push({ k: 'fall', s: this.pl.fall, e: R() < 0.5 ? -1 : 1, t: -1 }); T.sort((a, b) => a.s - b.s);
    this.folk = []; for (let s = CITY.start - 6; s < CITY.end - 60; s += Ways.frame(s).L < 13 ? 3.1 : 7) for (const e of [-1, 1]) { const g = Ways.frame(s), z = s + R() * 3; const Z = Ways.zone(z); if (Math.abs(z - G) < 28 || R() < 0.25 || Z && (Z.k === 'deck' || Z.k === 'lane' && R() < 0.75 || Z.k === 'under' && (z < Z.a + WAY.step || z > Z.b - WAY.step) || Z.k !== 'lane' && R() < 0.45) || Ways.near(z - 1, z + WAY.pull) && !Z) continue; this.folk.push({ s: z, e, u: e * ((e > 0 ? g.R : g.L) - 0.55 - R() * 1.1), k: Math.floor(R() * FOLK), z: 0.93 + R() * 0.13, seed: R() * 9, to: R() < 0.5 ? 0 : Math.PI, run: 0, step: 0 }); }
    if (pl.star) for (let i = 0; i < 46; i++) { const u = (R() - 0.5) * 30; this.folk.push({ s: pl.star + (R() - 0.5) * 26, e: u < 0 ? -1 : 1, u, k: Math.floor(R() * FOLK), z: 0.93 + R() * 0.13, seed: R() * 9, to: R() * 6.28, run: 0, step: 0 }); }
  },

  // 近道の中のじゃま物。場所ごとに、置く物が変わる
  fill(z, s, n, R) {
    const m = z.k === 'under' ? [WAY.step + 4, WAY.step + 6] : z.k === 'deck' ? [WAY.step + 3, 12] : [7, 6]; if (s < z.a + m[0] || s > z.b - m[1] || (z.gaps || []).some((q) => s > q - 12 && s < q + 13)) return;
    const q = R(), solid = z.block || Ways.block[z.k], [low, high] = Ways.skin[z.k]; if (!solid || q < 0.5) { this.things.push(q < 0.25 ? { k: 'low', s, skin: low } : { k: 'high', s, skin: high }); return; }
    const g = Ways.frame(s), w = Math.min(g.L, g.R), e = R() < 0.5 ? -1 : 1; this.things.push({ k: 'solid', s, skin: solid[0], hw: solid[1], u: z.k === 'lane' ? e * (w - solid[1] - 0.05) : e * (0.6 + R() * 1.6) }); if (z.k === 'hall') this.things.push({ k: 'solid', s: s + 7, skin: solid[0], hw: solid[1], u: -e * (0.8 + R() * 1.4) });
  },
  update(dt) {
    const G = Game, T = Touch.on, k = (...c) => c.some((x) => keys.has(x)) ? 1 : 0, c = { x: clamp(k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + Touch.r, -1, 1), low: k('ArrowDown', 'KeyS', 'KeyC') || Touch.duck || T && Touch.f < -0.65, fire: keys.has('Mouse') || keys.has('KeyE') || Touch.beam, dash: k('ShiftLeft', 'ShiftRight') };
    if (input.dashPressed) this.burst = 1.8; if (input.jumpPressed) this.buffer = 0.16; input.jumpPressed = input.dashPressed = false;
    if (G.dead) { G.deadT += dt; Object.assign(c, { x: 0, low: 0, fire: false, dash: 0 }); if (G.deadT > 2.1) { gameOver(); return; } }
    G.stop -= dt; dt = Math.min(dt, 0.1) * (G.dead ? 0.6 : G.stop > 0 && G.effects ? 0.25 : 1); const n = Math.max(1, Math.ceil(dt * 60 - 0.01)); for (let i = 0; i < n; i++) this.step(dt / n, c);
    G.shake = Math.max(0, G.shake - dt * 1.8); G.inv -= dt; G.beatT = G.hp > 0 && G.hp <= 30 ? (G.beatT || 0) - dt : 0; if (G.beatT < 0) { G.beatT = 1; Sound.beat(); } Sound.update(this.speed * 0.3, 0, true); Music.step();
  },
  step(dt, c) {
    const P = Player, A = CITY, G = Game; G.time += dt; this.tip += dt; this.hurtT -= dt; this.buffer -= dt; this.stag -= dt; this.burst -= dt; this.aimT -= dt; this.flashT -= dt; this.recoil = damp(this.recoil, 0, 12, dt); this.fade = Math.max(0, this.fade - dt * 1.5); if (this.clear) Object.assign(c, { x: 0, low: 0, fire: false, dash: 0 });
    const g = Ways.frame(this.at), left = A.end - this.at, calm = G.dead || !!this.clear;
    // 全力で走ると息が切れる。ふつうに走れば、もどる
    const dash = (c.dash || this.burst > 0) && !calm && !this.spent && this.breath > 0; this.breath = clamp(this.breath + (dash ? -A.breath : 0.2) * dt, 0, 1); if (this.breath <= 0) this.spent = true; else if (this.breath > 0.35) this.spent = false; this.fast = dash;
    const go = G.dead ? 0 : this.stag > 0 ? 3.6 : this.clear ? (this.at > A.end + 21 ? 0 : 8.5) : dash ? A.dash : A.run + Math.min(1.2, this.hard * 0.12); this.speed = damp(this.speed, go, G.dead ? 3 : this.stag > 0 ? 12 : 3.4, dt);
    // 左右。マウスは、向けた方へ寄る
    const rel = clamp(wrap(P.yaw - g.yaw), -0.5, 0.5), want = clamp(this.clear ? clamp(-this.u * 0.6, -1, 1) : c.x - rel * 3.2, -1, 1) * A.side * (this.air ? 0.8 : this.slideT > 0 ? 0.55 : 1); this.vu = damp(this.vu, G.dead ? 0 : want, this.air ? 5 : 11, dt);
    const ds = this.speed / clamp(1 + g.k * this.u, 0.6, 1.8) * dt, f0 = Ways.floor(this.at); this.at += ds; const f1 = Ways.floor(this.at); if (f0 - f1 > 0.8) { this.y += f0 - f1; this.vy = Math.max(this.vy, 1.5); this.air = true; this.slideT = 0; G.sfx('飛び降りた!!', 1.3); G.score += 100; Sound.whoosh(1); this.leap = true; } this.u += this.vu * dt; this.gone = Math.max(this.gone, this.at - A.start); const n = Ways.frame(this.at), turn = wrap(n.yaw - g.yaw), lo = this.rim(n.L) - n.L, hi = n.R - this.rim(n.R); if (this.u < lo || this.u > hi) { this.u = clamp(this.u, lo, hi); this.vu = 0; }
    P.yaw = n.yaw + rel * Math.exp(-2.4 * dt); P.pitch = damp(P.pitch, 0, 5, dt); const face = n.yaw - Math.atan2(this.vu, Math.max(5, this.speed)), dy = wrap(face - this.yaw - turn) * (1 - Math.exp(-10 * dt)); this.yaw += turn + dy; this.spin = turn / dt;
    // 跳ぶ、滑りこむ
    const down = c.low && !this.held; this.held = !!c.low; if (this.buffer > 0 && !this.air && !calm && this.stag <= 0) { this.buffer = 0; this.air = true; this.vy = A.jump; this.slideT = 0; Sound.whoosh(0.35); } if (this.air) { if (c.low) this.vy -= 22 * dt; this.vy -= A.g * dt; this.y += this.vy * dt; if (this.y <= 0) { this.y = this.vy = 0; this.air = false; Sound.thud(this.leap ? 0.9 : 0.25); if (this.leap) { this.leap = false; G.addShake(0.4); this.spark(P.p, 12, 6); } if (c.low) this.slide4(); } } else if (down && !calm && this.slideT <= 0) this.slide4();
    if (this.slideT > 0) { this.slideT -= dt; if (this.slideT <= 0 && c.low && this.slid < 1.3) { this.slideT = 0.05; } this.slid += dt; if (Math.random() < dt * 40) this.spark(plus(P.p, [0, 0.08, 0]), 1, 3); } this.duck = damp(this.duck, this.slideT > 0 ? 1 : 0, 16, dt);
    if (this.clear) this.y = lerp(0, 5.05, soft(A.end + 12.5, A.end + 19, this.at));
    const q = Ways.at(this.at, this.u, this.y); P.v = q.map((x, i) => clamp((x - P.p[i]) / dt, -40, 40)); P.p = q; const was = this.stride; if (!this.air && this.slideT <= 0) this.stride += this.speed * dt / 1.65; if (Math.floor(was) !== Math.floor(this.stride) && this.speed > 2) Sound.burst(0.05, 900, 240, 0.09, 'lowpass');
    // ニナは、通った跡を追ってくる
    this.trail.push({ s: this.at, u: this.u, y: this.y, d: this.duck, f: this.yaw }); while (this.trail.length > 2 && this.trail[1].s < this.at - 1.0) this.trail.shift(); if (this.side > 0 ? hi - this.u < 1.5 : this.u - lo < 1.5) this.side *= -1; this.sideN = damp(this.sideN ?? 1, this.clear ? 0 : this.side, 4, dt);

    { const z = Ways.near(this.at + 12, this.at + 17), i = Ways.zone(this.at); if (z && z !== this.told) { this.told = z; G.sfx(z.say || Ways.call[z.k], 1.5); Sound.tone(0.18, 700, 1100, 0.10, 'triangle'); } if (i !== this.inZone) { this.inZone = i; if (i && i.k === 'hall') { Sound.clank(); Sound.burst(0.5, 5200, 2400, 0.3, 'highpass'); this.spark(plus(this.chest(), g.f, 1.2), 26, 9); } } }
    this.obstacles(dt); this.crowd(dt); this.aim(); this.cool -= dt; this.energy = Math.min(100, this.energy + (c.fire ? 6 : 26) * dt);
    if (c.fire && this.cool <= 0 && !G.dead && !this.clear) { if (this.energy > 6) this.shoot(); else { this.cool = 0.5; Sound.empty(); } }
    for (const e of this.foes) if (e.boat) this.cruiseBoat(e, dt); else if (e.bike) this.rush(e, dt); else this.think(e, dt); this.fly(dt); this.foes = this.foes.filter((e) => e.hp > 0 && !e.off);
    for (const b of this.bits) { b.t += dt; b.v[1] -= 14 * dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; } this.bits = this.bits.filter((b) => b.t < b.life).slice(-300); for (const b of this.booms) b.t += dt; this.booms = this.booms.filter((b) => b.t < b.life);
    this.runT -= dt; if (this.runT <= 0) this.run = 0; if (this.pl.rail && this.train < 0 && this.at > 762) { this.train = 0; Sound.burst(1.6, 260, 90, 0.5, 'lowpass'); } if (this.train >= 0) this.train += dt; if (this.clear <= 0) this.shipY = 1.0 * lerp(0, 62, soft(24, 105, left)); if (G.dead) return;
    this.comboT -= dt; this.wait -= dt; if (this.wait <= 0 && !this.clear && left > 95 && this.foes.filter((e) => !e.boat).length < Math.min(Ways.near(this.at + 20, this.at + 64) ? (Ways.near(this.at + 20, this.at + 64).k === 'lane' ? 1 : 2) : 4, 1 + Math.ceil(this.hard / 2))) { this.wait = Math.max(2.0, 4.2 - this.hard * 0.2) + Math.random(); this.send(); }
    if (!this.boat && !this.boatDone && this.at > this.pl.sky[0] && !this.clear) this.sendBoat(); if (left < 0 && !this.clear) this.arrive5(); if (this.clear > 0) this.land(dt); this.tail = this.foes.find((e) => e.bike && e.s < this.at) || null;
  },
  slide4() { this.slideT = CITY.slide; this.slid = 0; Sound.burst(0.4, 1400, 300, 0.16, 'highpass'); },
  chest() { return plus(Player.p, [0, lerp(1.3, 0.5, this.duck), 0]); },
  hurt(d, at) { const G = Game; if (G.dead || G.inv > 0 || this.clear) return; d = Math.round(d); G.hp = Math.max(0, G.hp - d); G.inv = 0.5; Sound.hurt(); G.addShake(d > 15 ? 0.7 : 0.45); G.hpMove(-d); this.spark(at, 6, 8); if (G.hp <= 0) { G.dead = true; G.deadT = 0; this.air = false; this.y = 0; Sound.over(); } },
  arrive5() { this.clear = 6.0; for (const e of this.foes) { this.boom(plus(e.p, [0, 1, 0]), 2); e.hp = -99; } this.foes = []; this.boat = null; this.marks = []; this.bolts = []; Game.heal(30); Game.score += 1000; Sound.explode(0.6); Route.arrive('city'); },

  // ---- じゃま物 ----
  obstacles(dt) {
    const P = Player, G = Game, pass = (o) => { if (o.done || G.dead || this.clear) return; o.done = true; this.run++; this.runT = 5; G.score += 40 * Math.min(8, this.run); Sound.whoosh(0.5); if (this.run % 5 === 0) G.sfx('すり抜け ' + this.run + '連続', 1); }, hit = (o, d, msg) => { o.done = true; if (this.hurtT > 0 || G.dead || this.clear) return; this.hurtT = 0.7; this.hurt(d, this.chest()); this.stag = 0.45; this.run = 0; this.spark(this.chest(), 14, 8); Sound.thud(0.9); if (msg) G.sfx(msg, 1.1); };
    for (const o of this.things) {
      if (o.v && Ways.zone(o.s)) { o.done = o.off = true; continue; } if (o.v && o.s - this.at < 95) { o.s += o.v * dt; const w = Ways.frame(o.s); o.u = clamp(o.u, -w.L + 1.6, w.R - 1.6); for (const q of this.things) if (q.hw && Math.abs(q.s - o.s) < 9 && Math.abs(q.u - o.u) < q.hw + 1.6) o.u -= Math.sign(q.u) * 7 * dt; } const d = o.s - this.at; if (d < -20 || d > 200) continue;
      if (o.k === 'car') { const b = Math.abs(o.u - this.u); if (Math.abs(d) < (o.van ? 3.7 : 2.7) && b < 1.5 && this.y < 1.5) { if (!o.crash) { o.crash = true; hit(o, 14, 'ぶつかった!!'); this.u += Math.sign(this.u - o.u || 1) * 0.9; } } else if (d < -2.8 && !o.done) { if (b < 3) pass(o); else o.done = true; } }
      else if (o.k === 'gap') { if (d <= -0.35 && d > -WAY.gap + 0.3 && !o.done && !this.air) { o.done = true; this.at = o.s + WAY.gap + 0.3; this.y = 0.3; this.vy = 3.2; this.air = true; if (!G.dead && !this.clear) { this.hurt(12, P.p); this.stag = 0.5; this.run = 0; Sound.clank(); G.sfx('ふちにしがみついた!!', 1.3); } } else if (d < -WAY.gap && !o.done) { pass(o); G.sfx('すき間を跳んだ!!', 1.1); } }
      else if (o.k === 'low' || o.k === 'high') { if (d <= 0 && !o.done) (o.k === 'low' ? this.y < 0.42 : this.duck < 0.45) ? hit(o, 12, o.skin ? 'ぶつかった!!' : '光の柵に当たった!!') : pass(o); }
      else if (o.hw) { if (Math.abs(d) < 1.6 && Math.abs(o.u - this.u) < o.hw + 0.35) { if (!o.done) hit(o, 11, 'ぶつかった!!'); const e = -Math.sign(o.u) || 1; this.u = damp(this.u, o.u + e * (o.hw + 0.5), 12, dt); } else if (d < -1.8 && !o.done) pass(o); }
      else if (o.k === 'fall') {
        if (o.t < 0 && d < 25) { o.t = 0; Sound.explode(0.8); G.addShake(0.5); this.boom(Ways.at(o.s, o.e * 11, 18), 4); G.sfx('足場が落ちてくる!!', 1.3); Sound.burst(1.4, 200, 40, 0.9, 'lowpass'); }
        if (o.t >= 0) { const was = o.t; o.t += dt; if (was < 1.05 && o.t >= 1.05) { Sound.thud(1); Sound.explode(0.7); G.addShake(0.7); const p = Ways.at(o.s, o.e * 10, 0.5); this.spark(p, 40, 16); this.boom(p, 2.4); } }
        if (d <= 0 && !o.done) { const y = this.beamY(o, this.u) - 1.35; y < this.y + lerp(1.8, 0.8, this.duck) ? hit(o, 18, 'ぶつかった!!') : (pass(o), G.score += 200, G.sfx('くぐり抜けた!! +200', 1.3)); }
      }
    }
    this.things = this.things.filter((o) => !o.off); this.marks = this.marks.filter((m) => { m.t -= dt; if (m.t > 0) return true; const p = Ways.at(m.s, m.u, 0.4), d = Math.hypot(m.s - this.at, m.u - this.u); this.boom(p, 1.1); this.spark(p, 20, 14); Sound.explode(clamp(1.0 - d / 50, 0.2, 0.8)); if (d < 2.5 && !G.dead) this.hurt(12, P.p); return false; });
  },
  // 落ちた足場の高さ。e の側の端が道に着き、反対の側は高く残る
  beamY(o, u) { const k = soft(0, 1.05, Math.max(0, o.t)); return lerp(18, lerp(6.6, 0.8, clamp((u * o.e + 11) / 22, 0, 1)), k * k); },
  // 通りの人。近づくと、よけて道をあける
  crowd(dt) { for (const f of this.folk) { const d = f.s - this.at; if (d > 50 || d < -8) continue; const g = Ways.frame(f.s), edge = f.e * ((f.e > 0 ? g.R : g.L) - 0.4); f.fear = damp(f.fear || 0, d < 11 ? 1 : 0, 6, dt); if (d < 24 && Math.abs(f.u) < Math.abs(edge) - 3) { const w = Math.sign(f.u - this.u) || 1, far = this.u + w * 4.5; if (Math.abs(f.u - this.u) < 4.5) f.u = damp(f.u, far, d < 13 ? 5 : 1.5, dt); } else f.u = damp(f.u, d < 13 ? edge : f.u, 3, dt); if (d < 13 && !f.cry) { f.cry = true; if (Math.random() < 0.14) Sound.tone(0.12, 620 + Math.random() * 420, 880, 0.05, 'triangle'); } } },

  // ---- 追っ手 ----
  // 前から走ってきて撃つ兵と、後ろから突っこんでくるバイク
  send() {
    const n = this.hard, bike = this.tip > 8 && !Ways.near(this.at - 62, this.at + 85) && Math.random() < 0.42 && !this.foes.some((e) => e.bike), g = Ways.frame(this.at + 60), base = { p: [0, 0, 0], v: [0, 0, 0], yaw: 0, roll: 0, shots: 0, flash: 0, t: 0, over: 0, seed: Math.random() * 9 };
    if (bike) { const e = { ...base, bike: true, s: Math.max(4, this.at - 58), u: this.u, y: 0.75, r: 1.3, hp: 2 + (n >> 2), role: 'tail' }; e.p = Ways.at(e.s, e.u, e.y); this.foes.push(e); Sound.surge(); Game.sfx('うしろ!!', 1.2); return; }
    const w = Math.min(g.L, g.R) - 1.6, e = { ...base, s: this.at + 62, u: clamp((Math.random() - 0.5) * 11, -w, w), y: 0, r: 0.75, hp: 2 + (n >> 2), role: 'ward', cool: 0.5 + Math.random() * 0.6, sp: 0, stride: Math.random() * 4, size: 1.04 }; e.p = Ways.at(e.s, e.u, 0); this.foes.push(e);
  },
  think(e, dt) {
    const n = this.hard, G = Game, ah = e.s - this.at, g = Ways.frame(e.s); e.t += dt; e.cool -= dt; e.flash -= dt; e.kick = damp(e.kick || 0, 0, 9, dt); if (ah < -7) { e.off = true; return; }
    const v = ah > 34 && !G.dead ? 4.4 : 0; e.sp = damp(e.sp, v, 6, dt); e.s -= e.sp * dt; e.stride += e.sp * dt * 0.62; e.u = clamp(e.u, -g.L + 0.9, g.R - 0.9); for (const o of this.things) if (o.hw && Math.abs(o.s - e.s) < 2.4 && Math.abs(o.u - e.u) < o.hw + 0.6) e.u = damp(e.u, o.u - Math.sign(o.u) * (o.hw + 1), 5, dt);
    e.p = Ways.at(e.s, e.u, 0); e.v = g.f.map((x) => -x * e.sp); const w = minus(Player.p, e.p); e.yaw = Math.atan2(-w[0], -w[2]);
    if (Math.abs(ah) < 1.1 && Math.abs(e.u - this.u) < 0.95 && !G.dead && !this.clear) { if (this.slideT > 0) { G.sfx('足払い!! +150', 1.3); G.score += 150; this.down(e, 100); } else if (this.y < 0.9) { this.hurt(9, this.chest()); this.stag = 0.35; e.hp = 0; Sound.thud(0.8); } return; }
    // 兵の弾の強さと、撃つ間。ease が小さい街ほど、やさしい
    const z = this.pl.ease || 1; if (e.cool <= 0 && ah > 6 && ah < 46 && !G.dead && !this.clear) { const m = plus(e.p, plus([0, 1.45, 0], V.norm(w), 0.8)), T = V.len(minus(this.chest(), m)) / 46, miss = Math.max(0.35, 1.3 - n * 0.09), d = V.norm(minus(this.chest(), m).map((x, i) => x + Player.v[i] * T * 0.9 + (Math.random() - 0.5) * miss)); this.bolts.push({ p: m, v: d.map((x) => x * 46), t: 0, life: 1.8, mine: false, damage: (5 + Math.min(6, n * 0.5)) * z }); e.kick = 1; Sound.shot(0.3); e.cool = ++e.shots % 3 ? 0.17 : Math.max(0.9, 1.7 - n * 0.08) / z; }
  },
  rush(e, dt) {
    const G = Game, ah = e.s - this.at, g = Ways.frame(e.s); e.t += dt; e.flash -= dt; if (ah > 75 || Ways.zone(e.s)) { e.off = true; return; } const v = ah < -18 ? 27 : ah < 3 ? 22 : 30; e.speed = damp(e.speed || 26, v, 5, dt); e.s += e.speed * dt; const was = e.u; if (ah < -13 && !G.dead) e.u += clamp(this.u - e.u, -5 * dt, 5 * dt); e.u = clamp(e.u, -g.L + 1, g.R - 1); for (const o of this.things) if (o.hw && o.s > e.s && o.s - e.s < 16 && Math.abs(o.u - e.u) < o.hw + 1.1) e.u -= Math.sign(o.u) * 9 * dt;
    const p = Ways.at(e.s, e.u, e.y + Math.sin(e.t * 6) * 0.05); e.v = e.p.map((x, i) => clamp((p[i] - x) / dt, -60, 60)); e.p = p; e.yaw = g.yaw; e.roll = damp(e.roll, clamp((was - e.u) / dt * 0.06, -0.4, 0.4), 6, dt);
    if (!e.hit && Math.abs(ah) < 1.5 && Math.abs(e.u - this.u) < 1.05 && this.y < 1.15 && !G.dead && !this.clear) { e.hit = true; this.hurt(14, this.chest()); this.stag = 0.5; Sound.clank(); } if (!e.hit && !e.miss && ah > 1.6) { e.miss = true; G.score += 60; Sound.whoosh(1); }
  },
  sendBoat() { const hp = 9 + Math.min(12, this.hard), s = this.at + 95, e = this.boat = { boat: true, s, u: 0, y: 40, p: Ways.at(s, 0, 40), v: [0, 0, 0], yaw: this.yaw, roll: 0, r: 4.2, hp, max: hp, role: 'boat', t: 0, cool: 2.4, flash: 0, seed: 3, over: 0 }; this.foes.push(e); Game.sfx('飛行艇だ!!', 1.3); Sound.burst(1.2, 160, 60, 0.6, 'lowpass'); },
  // 飛行艇。道に赤い印を付けて撃ってくる
  cruiseBoat(e, dt) {
    e.t += dt; e.cool -= dt; e.flash -= dt; const n = this.hard, leave = this.at > this.pl.sky[1] || Game.dead || this.clear, off = leave ? 260 : 33 + Math.sin(e.t * 0.7) * 4; e.s = damp(e.s, this.at + off, leave ? 0.8 : 2.2, dt); if (e.s < this.at + 18) e.s = this.at + 18; const g = Ways.frame(e.s); e.u = damp(e.u, Math.sin(e.t * 0.8) * Math.min(g.L, g.R) * 0.45, 2, dt); e.y = damp(e.y, leave ? 90 : 14.5 + Math.sin(e.t * 1.3) * 1.2, leave ? 0.7 : 1.2, dt);
    const p = Metro.at(e.s, e.u, e.y); e.v = e.p.map((x, i) => clamp((p[i] - x) / dt, -110, 110)); e.p = p; e.yaw = damp(e.yaw, e.yaw + wrap(g.yaw + Math.PI - e.yaw), 5, dt); e.roll = Math.sin(e.t * 0.8) * 0.15; if (leave && e.y > 70) { e.hp = -99; this.boat = null; this.boatDone = true; return; }
    if (e.cool <= 0 && !leave) { const m = Math.min(4, 1 + Math.ceil(n / 3)); e.cool = Math.max(1.7, 2.7 - n * 0.1); for (let i = 0; i < m; i++) { const T = 1.25 + i * 0.16, s = this.at + this.speed * T, w = Ways.frame(s); if (Math.abs(s - this.pl.fall) < 14) continue; this.marks.push({ s, u: clamp(i ? this.u + (Math.random() - 0.5) * 11 : this.u + this.vu * 0.3, -w.L + 2, w.R - 2), t: T, T }); } Sound.tone(0.25, 520, 1500, 0.13, 'square'); }
  },
  down(e, pt) {
    if (e.hp < -50) return; if (e.boat) { for (let i = 0; i < 5; i++) this.boom(plus(e.p, [(Math.random() - 0.5) * 6, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 6]), 3 + Math.random() * 2); this.boat = null; this.boatDone = true; this.marks = []; Speeder.down.call(this, e, 600); Game.sfx('飛行艇を撃墜!!', 1.4); return; } if (e.bike) { Speeder.down.call(this, e, 200); return; }
    e.hp = -99; Game.kills++; this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 5; Game.score += pt * Math.min(5, this.combo); this.spark(plus(e.p, [0, 1.2, 0]), 14, 8); Sound.ko(0.5); this.fallen = [...(this.fallen || []).filter((b) => b.t0 > Game.time - 3), { p: e.p.slice(), yaw: e.yaw, t0: Game.time }]; if (this.combo > 1) Game.sfx(this.combo + '人連続', 1.1);
  },
  mid(e) { return plus(e.p, [0, e.boat ? 0 : e.bike ? 0.4 : 1.2, 0]); },
  // 前にいる、いちばん近い敵をねらう
  aim() { let best = null, m = 1e9; for (const e of this.foes) { const d = e.s - this.at; if (e.hp <= 0 || d < 3 || d > (e.boat ? 60 : 52)) continue; const k = d + (e.boat ? 26 : 0) + Math.abs(e.u - this.u); if (k < m) { m = k; best = e; } } this.target = Game.dead || this.clear ? null : best; },
  aimDir() { const T = this.target, m = plus(this.chest(), [0, 0.12, 0]); if (!T) return this.dir(Player.yaw, 0.01); const c = this.mid(T), l = V.len(minus(c, m)) / 120; return V.norm(minus(plus(c, T.v, l), m)); },
  shoot() { const d = this.aimDir(), m = plus(plus(this.chest(), [0, 0.12, 0]), d, 0.9); this.bolts.push({ p: m, v: d.map((x) => x * 120), t: 0, life: 0.7, mine: true }); this.cool = 0.15; this.energy -= 5; this.recoil = 1; this.aimT = 0.7; this.flashT = 0.05; Sound.shot(0.5); },
  fly(dt) {
    const close = (b, c, r) => { const v = minus(b.v, b.mine ? [0, 0, 0] : Player.v), w = minus(c, b.p), t = clamp(V.dot(w, v) / V.dot(v, v), 0, dt); return V.len(plus(w, v, -t)) < r; };
    for (const b of this.bolts) { b.t += dt; if (b.mine) { const e = this.foes.find((e) => e.hp > 0 && close(b, this.mid(e), e.r)); if (e) { b.t = 99; e.hp--; e.flash = 0.08; this.spark(b.p, 5, 6); if (e.hp <= 0) this.down(e, 100); else Sound.clank(); } } else if (close(b, this.chest(), lerp(0.5, 0.36, this.duck))) { b.t = 99; this.hurt(b.damage, this.chest()); }
      b.p = plus(b.p, b.v, dt); if (b.t > 50) continue; const q = Metro.locate(b.p, this.at), g = Ways.frame(q.s); const fl = Ways.floor(q.s); if (b.p[1] < fl - 0.3 || b.p[1] < fl + 9 && (q.u < -g.L || q.u > g.R) || !b.mine && this.things.some((o) => o.hw && Math.abs(o.s - q.s) < 1.3 && Math.abs(o.u - q.u) < o.hw && b.p[1] < fl + 2.4)) { this.spark(b.p, 3, 5); b.t = 99; } } this.bolts = this.bolts.filter((b) => b.t <= b.life);
  },
  land(dt) { if (this.clear < 2.7) this.shipY = damp(this.shipY, 70, 0.55, dt); if ((this.clear -= dt) > 0) return; this.clear = 0; this.on = false; Town.last = ''; Town.led = false; Game.next(); },

  // ---- 描く ----
  // 走る足。1めぐりの中の [前後, 高さ]。けり上げ、ひざを前へ出し、かかとから着く
  gait(c) { const K = [[0.46, -0.76], [0.52, -0.52], [0.24, -0.46], [-0.20, -0.56], [-0.45, -0.74], [-0.40, -0.845], [-0.16, -0.855], [0.12, -0.855], [0.34, -0.835]], x = (c - Math.floor(c)) * 9, i = Math.floor(x), f = x - i, g = (k) => K[(i + k + 9) % 9]; return [0, 1].map((j) => { const [a, b, d, e] = [-1, 0, 1, 2].map((k) => g(k)[j]); return b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))); }); },
  // 走る姿。ph は歩み（1で片足ぶん）、o に y 高さ、k 伏せぐあい、air、vy、gun ねらう向き、low よろけ
  runner(kind, p, yaw, ph, o) {
    const to = o.to || Metro, a = ph * Math.PI, k = o.k || 0, air = o.air ? 1 : 0, z = o.size || 1, st = o.stag > 0 ? Math.sin(clamp(o.stag / 0.45, 0, 1) * Math.PI) : 0, bob = (1 - air) * (1 - k) * Math.abs(Math.sin(a + 0.6)) * 0.06, q = Q.mul(Q.yaw(yaw), Space.turnTo(0, lerp(-0.20 - st * 0.45, 0.75, k), (o.bank || 0) * (1 - k))), pel = plus(p, [0, (lerp(0.94, 0.34, k) + bob - st * 0.14) * z, 0]), at = (v) => plus(pel, Q.rot(q, v.map((x) => x * z)));
    const leg = (s) => { const f = a + (s > 0 ? Math.PI : 0), g = this.gait(f / 6.28318), run = [s * 0.085, g[1], g[0]], up = s < 0 ? [-0.11, -0.58, -0.46] : [0.11, -0.70, 0.36], sl = s < 0 ? [-0.12, -0.72, -0.52] : [0.14, -0.50, -0.30]; return run.map((x, i) => lerp(lerp(x, up[i], air), sl[i], k)); };
    const arm = (s) => { const f = a + (s > 0 ? 0 : Math.PI), w = Math.cos(f), run = [s * (0.27 - Math.max(0, -w) * 0.08), 0.20 + Math.max(0, -w) * 0.22 + st * 0.2, w * 0.34 - 0.10 - st * 0.3], up = [s * 0.46, 0.50, -0.14], sl = [s * 0.42, 0.10, 0.34]; return at(run.map((x, i) => lerp(lerp(x, up[i], air), sl[i], k))); };
    Swinger.figure(kind, pel, q, { to, size: z / VINE.size, L: arm(-1), R: o.gun ? null : arm(1), gun: o.gun || null, kick: o.kick || 0, hintL: [-0.32, -0.35, 1], hintR: [0.32, -0.35, 1], legL: leg(-1), legR: leg(1), twist: Math.cos(a) * 0.20 * (1 - k) * (1 - air), sway: Math.sin(a * 1 + 0.8) * 0.30 * (1 - k), stream: -0.55 - Math.abs(Math.sin(a + 0.4)) * 0.25, headYaw: o.look || 0, headPitch: lerp(0.12, -0.5, k) }, { flash: o.flash || 0, glow: 1 }); return pel;
  },
  draw() {
    const P = Player, G = Game, t = G.time, dt = clamp(t - (this.drawn ?? t), 0, 0.1), M = Metro, X = Cosmos; this.drawn = t; M.init(); const inside = this.cockpit && !G.dead && !this.clear, wide = innerWidth / innerHeight, tall = wide < 0.8, ahead = M.mix(M.Y, this.at + 7), wy = ahead + clamp(wrap(P.yaw - M.mix(M.Y, this.at)), -0.5, 0.5) * 0.4, c = this.cam || (this.cam = { yaw: wy, y: P.p[1], u: this.u, fov: 0, back: inside ? 0 : 1 });
    c.yaw += wrap(wy - c.yaw) * (1 - Math.exp(-7 * dt)); c.y = damp(c.y, P.p[1], this.air ? 5 : 11, dt); c.u = damp(c.u, this.u, 7, dt); c.fov = damp(c.fov, this.fast ? 1 : 0, 3, dt); c.back = damp(c.back, inside ? 0 : 1, 9, dt); c.tilt = damp(c.tilt || 0, (Ways.floor(this.at + 6) - Ways.floor(this.at)) / 6 > -0.6 ? (Ways.floor(this.at + 6) - Ways.floor(this.at)) / 6 * 0.55 : -0.16, 5, dt);
    const sh = G.effects && !G.calm ? G.shake * G.shake : 0, step = G.calm || G.dead || this.air || this.slideT > 0 ? 0 : Math.sin(this.stride * Math.PI * 2) * clamp(this.speed / 9, 0, 1), pitch = -0.085 * c.back + c.tilt + step * 0.0035 + Math.sin(t * 57) * sh * 0.03, yaw = c.yaw + Math.cos(t * 49) * sh * 0.03;
    let fwd = this.dir(yaw, pitch), right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = V.cross(right, fwd); const far = (tall ? 6.2 : 4.5) + c.fov * 0.5, bs = this.at - far * c.back; let eye; { const g = Ways.frame(bs), e = Ways.at(bs, clamp(lerp(this.u, c.u * 0.86, c.back), -g.L + 0.5, g.R - 0.5), 0); eye = [e[0], c.y + lerp(1.62 - this.duck * 0.95, 2.35 - this.duck * 0.25, c.back) + step * 0.02, e[2]]; const f = Ways.floor(bs); eye[1] = clamp(eye[1], f + 0.6, Math.max(f + 0.7, Ways.lid(bs) - 0.35)); }
    if (this.clear) { const k = soft(6, 4.6, this.clear), e2 = Ways.at(CITY.end + 1, -8, 2.6), look = Ways.at(CITY.end + 20, 0, 3.5 + this.shipY * 0.85), w = V.norm(minus(look, e2)); eye = eye.map((x, i) => lerp(x, e2[i], k)); fwd = V.norm(fwd.map((x, i) => lerp(x, w[i], k))); right = V.norm(V.cross(fwd, [0, 1, 0])); up = V.cross(right, fwd); }
    const fov = ((tall ? 82 : 64) + c.fov * (G.calm ? 4 : 9)) * Math.PI / 180; G.cam = { eye, right, up, fwd, ty: Math.tan(fov / 2), tx: Math.tan(fov / 2) * wide };
    X.begin(); M.items.length = 0; const blink = G.inv > 0 && !G.dead && Math.sin(t * 50) > 0.3 ? 0.35 : 0, gone = this.clear && this.clear < 2.7, bank = clamp(-this.vu * 0.03 + this.spin * 0.12, -0.25, 0.25);
    if (!gone) {
      if (G.dead) { const k = Math.min(1, G.deadT / 0.5), a = k * k, q = Q.mul(Q.yaw(this.yaw), Space.turnTo(0, -a * 1.45, 0)), pel = plus(P.p, [0, lerp(0.94, 0.17, a), 0]), at = (v) => plus(pel, Q.rot(q, v)); Swinger.figure(this.guise, pel, q, { to: M, size: 1 / VINE.size, L: at([-0.42, 0.75, -0.15]), R: at([0.45, 0.6, -0.12]), hintL: [-0.8, 0, 0.3], hintR: [0.8, 0, 0.3], legL: [-0.14, -0.88, 0.05], legR: [0.16, -0.84, -0.08] }, { glow: 1 }); }
      else if (c.back > 0.35) this.runner(this.guise, P.p, this.yaw, this.stride, { k: this.duck, air: this.air, stag: this.stag, bank, gun: this.aimT > 0 ? this.aimDir() : null, kick: this.recoil, flash: blink });
      const n = this.trail[0] || { s: this.at, u: this.u, y: 0, d: 0, f: this.yaw }, ns = Math.min(n.s, this.at - (G.dead ? 1.2 : this.clear ? 1.7 : 0.8)), g = Ways.frame(ns), np = Ways.at(ns, clamp(n.u + this.sideN * 1.5, -g.L + 0.7, g.R - 0.7), n.y); this.ninaAt = [ns, clamp(n.u + this.sideN * 1.5, -g.L + 0.7, g.R - 0.7), n.y]; if (c.back > 0.35 && (!this.clear || true)) this.runner('nina', np, n.f, this.speed > 1 ? this.stride + 0.45 : 0.5, { size: 0.95, k: n.d, air: n.y > 0.12, bank });
    }
    for (const e of this.foes) {
      if (e.boat) { M.put('gunBoat', e.p, Space.turnTo(e.yaw, -0.12, e.roll), 1, { flash: e.flash > 0 ? 0.5 : 0, r: 8 }); X.light(plus(e.p, [0, -1, 0]), 2.0, [1.6, 0.3, 0.12]); const w = minus(Ways.at(e.s - 20, this.u, 0), e.p); X.light(plus(e.p, w, 0.5), 1.3, [0.20, 0.045, 0.03], 0, w.map((x) => x * 0.5)); }
      else if (e.bike) { const g = Space.turnTo(e.yaw, 0, e.roll), o = { glow: 4, flash: e.flash > 0 ? 0.6 : 0 }; M.put('foeBike', e.p, g, 1, o); M.put('foeRider', e.p, g, 1, { ...o, glow: 1 }); X.light(plus(e.p, Q.rot(g, [0, 0.04, 1.75])), 0.42, [2.4, 0.55, 0.16]);
        // 来る前に、通る所を赤い光で知らせる
        if (e.s < this.at + 1) for (let i = 0; i < 9; i++) { const s = Math.max(e.s + 2, this.at - 3) + i * 2.6, k = 0.35 + 0.65 * Math.max(0, Math.sin(t * 16 - i * 0.8)), f = Ways.frame(s).f; X.light(Ways.at(s, e.u, 0.1), 0.13, [6 * k, 0.7 * k, 0.25 * k], 0, f.map((x) => x * 0.8)); } }
      else this.ward(e, t);
    }
    for (const b of this.fallen || []) { const k = Math.min(1, (t - b.t0) / 0.4), a = k * k; if (t - b.t0 > 3) continue; const q = Q.mul(Q.yaw(b.yaw), Space.turnTo(0, a * 1.48, 0)), pel = plus(b.p, [0, lerp(1, 0.17, a), 0]), at = (v) => plus(pel, Q.rot(q, v)); Swinger.figure('ward', pel, q, { to: M, size: 1.04 / VINE.size, L: at([-0.55, 0.45, 0.05]), R: at([0.5, 0.2, 0.05]), legL: [-0.16, -0.88, 0], legR: [0.2, -0.8, -0.1] }, { glow: 0.2 }); }
    this.people(t, eye, fwd); this.props(t); const hot = BEAM_COLOR.map((x) => x * x * 7 + 0.4), red = [8, 1.3, 0.3]; for (const b of this.bolts) { const v = V.norm(b.v); X.light(plus(b.p, v, -0.5), b.mine ? 0.035 : 0.06, b.mine ? hot : red, 0, v.map((x) => x * (b.mine ? 0.8 : 0.5))); X.light(b.p, 0.4, (b.mine ? hot : red).map((x) => x * 0.10)); } if (this.flashT > 0) X.light(plus(plus(this.chest(), [0, 0.12, 0]), this.aimDir(), 0.8), 0.35, hot);
    for (const b of this.bits) { const k = 1 - b.t / b.life; X.light(b.p, 0.03 * (0.5 + b.s), [6 * k + 0.3, 2.4 * k * k, 0.6 * k * k * k], 0, b.v.map((x) => x * 0.02)); }
    // 足もとの影。近い物から14まで（道のり、横、前後の長さ、左右の幅）
    { const A = [], put = (s, u, l, w, y = 0) => { const k = 1 / (1 + Math.max(0, y) * 0.9); if (y < 3) A.push([s, u, l / k ** 0.5, w / k ** 0.5]); }, floor = Ways.floor(this.at); if (!gone) { put(this.at, this.u, 0.52, 0.46, P.p[1] - floor); put(this.ninaAt[0], this.ninaAt[1], 0.50, 0.44, this.ninaAt[2]); } for (const e of this.foes) if (!e.boat) put(e.s, e.u, e.bike ? 1.4 : 0.5, 0.45); for (const o of this.things) if (o.k === 'car') put(o.s, o.u, o.van ? 3.2 : 2.6, 1.15); else if (o.k === 'solid') put(o.s, o.u, 0.9, 0.9); else if (o.k === 'van') put(o.s, o.u, 1.2, 3.4); for (const f of this.folk) put(f.s, f.u, 0.42, 0.40);
      M.shade = A.filter((q) => q[0] > bs - 3 && q[0] < bs + 75).sort((a, b) => a[0] - b[0]).slice(0, 14); }
    this.blasts(); M.frame3({ p: eye, right, up, fwd, fov }, t, { head: plus(P.p, [0, 1.4, 0]), dir: this.dir(this.yaw, -0.12), alarm: 0 }); this.hud(); $('reticle').style.opacity = this.clear ? 0 : 0.6;
  },
  // 兵
  ward(e, t) {
    const z = e.size, g = Q.yaw(e.yaw), go = clamp(e.sp / 3, 0, 1), a = e.stride * Math.PI, pel = plus(e.p, [0, (1 + Math.abs(Math.sin(a)) * 0.04 * go) * z, 0]), at = (v) => plus(pel, Q.rot(g, v.map((x) => x * z))), w = minus(this.chest(), plus(e.p, [0, 1.35 * z, 0])), hp = Math.asin(clamp(w[1] / (V.len(w) || 1), -1, 1)), f = Space.turnTo(e.yaw, hp, 0), sh = at([0.13, 0.50, -0.10]), pt = (v) => plus(sh, Q.rot(f, v.map((x) => x * z))), look = { flash: e.flash > 0 ? 0.6 : 0, glow: 1.6 }, leg = (s) => { const b = a + (s > 0 ? Math.PI : 0); return [s * 0.12, -0.90 + Math.max(0, Math.sin(b)) * 0.28 * go, Math.cos(b) * 0.38 * go + (1 - go) * s * 0.14]; };
    Swinger.figure('ward', pel, g, { to: Metro, size: z / VINE.size, L: pt([0, -0.03, -0.42]), R: pt([0, -0.12, -0.02]), hintR: [0.8, -0.6, 0.2], legL: leg(-1), legR: leg(1), headPitch: hp }, look); Metro.put('rifle', plus(sh, Q.rot(f, [0, 0, (e.kick || 0) * 0.06])), f, z, look); if (e.kick > 0.6) Cosmos.light(pt([0, 0.02, -0.95]), 0.4, [7, 2, 0.5]); Cosmos.light(plus(e.p, [0, 2.3, 0]), 0.05, [6, 0.6, 0.25], 0, [0, 0.13, 0]);
  },
  people(t, eye, F) {
    const X = Cosmos, M = Metro; for (const f of this.folk) { const d = f.s - this.at; if (d > 48 || d < -7) continue; const p = Ways.at(f.s, f.u), w = minus(p, eye); if (w[0] * F[0] + w[2] * F[2] < 0.3) continue; const g = Ways.frame(f.s), fear = f.fear || 0, yaw = fear > 0.4 ? g.yaw + f.e * 1.4 + Math.PI : g.yaw + f.to + Math.sin(t * 0.4 + f.seed) * 0.4; const old = this.pl.id === 'asakusa' && f.k < 3; if (old) for (const s of [-1, 1]) M.put('folkLeg', plus(p, Q.rot(Q.yaw(yaw), [s * 0.085, 0, 0])), Q.yaw(yaw), f.z, { r: 1.5 }); M.put((old ? 'folk' : 'walk') + f.k, plus(p, [0, -fear * 0.12, 0]), Space.turnTo(yaw, fear * 0.16, Math.sin(t * 0.9 + f.seed) * 0.015), f.z, { r: 1.5 }); }
  },
  // 車、門、落ちる通路、電車、空の車の列、待っている船
  props(t) {
    const X = Cosmos, M = Metro, C = [[1, 1, 1], [2.2, 0.5, 0.45], [0.5, 1.3, 2.0], [2, 1.7, 0.7]];
    for (const o of this.things) {
      const d = o.s - this.at; if (d < -25 || d > 330) continue; const g = Ways.frame(o.s), q = Q.yaw(g.yaw);
      if (o.k === 'car') { const back = o.v < 0, z = Q.yaw(g.yaw + (back ? Math.PI : 0)), p = Ways.at(o.s, o.u, 0); M.put(o.rick ? 'rick' : o.van ? 'cargo' : 'taxi', p, z, 1, { r: 5 }); const f = g.f, w = (s, h) => plus(plus(p, g.r, s), f, h); if (o.rick) X.light(w(0.5, -0.4), 0.3, [1.2, 0.7, 0.2]); else if (back) for (const s of [-0.7, 0.7]) X.light(w(s, -2.7), 0.9, [1.6, 1.5, 1.2]); else for (const s of [-0.7, 0.7]) X.light(w(s, -2.7), 0.5, [1.6, 0.12, 0.06]); }
      else if (o.k === 'solid') M.put(o.skin, Ways.at(o.s, o.u, 0), Q.yaw(g.yaw + (o.skin === 'heap' ? Math.PI / 2 : 0)), 1, { r: 3 });
      else if (o.k === 'gap') { if (d > 0 && d < 60) for (let i = 0; i < 3; i++) { const k = 0.4 + 1.8 * Math.max(0, Math.sin(t * 7 - i * 1.1)); for (const s of [-1, 1]) X.light(Ways.at(o.s, s * 0.3, 1.8 + i * 0.35), 0.04, [0.4 * k, 3.2 * k, 1.4 * k], 0, plus(g.r.map((x) => x * s * 0.3), [0, -0.12, 0])); } }
      else if (o.k === 'low' || o.k === 'high') { const on = 0.75 + 0.25 * Math.sin(t * 22 + o.s), a = -g.L + 0.4, b = g.R - 0.4, m = (a + b) / 2, h = (b - a) / 2, ys = o.k === 'low' ? [0.22, 0.46, 0.70] : [1.12, 1.55, 2.0, 2.5, 3.0, 3.5], col = o.k === 'low' ? [5.5, 0.5, 0.2] : [5.5, 0.35, 2.0]; if (o.skin && o.k === 'high' && d < 0.2) continue; if (o.skin) M.put(o.skin, Ways.at(o.s, m, 0), q, [o.skin === 'ticketRow' ? h / 4.4 : h + 0.35, 1, 1], { r: 6 }); else for (const u of [a, b]) M.put('gatePost', Ways.at(o.s, u), q, [0.55, 0.38, 0.55], { r: 5 }); if (!o.skin) for (const y of ys) { X.light(Ways.at(o.s, m, y), 0.035, col.map((x) => x * on), 0, g.r.map((x) => x * h)); X.light(Ways.at(o.s, m, y), 0.25, col.map((x) => x * 0.10 * on), 0, g.r.map((x) => x * h)); }
        if (d > 0 && d < 60) for (let i = 0; i < 3; i++) { const y0 = o.k === 'low' ? 1.9 + i * 0.35 : 0.85 - i * 0.22, e = o.k === 'low' ? -0.24 : 0.16, k = 0.4 + 1.8 * Math.max(0, Math.sin(t * 7 - i * 1.1)); for (const s of [-1, 1]) X.light(plus(Ways.at(o.s, s * 0.3 + m, y0 + e * 0.5), [0, 0, 0]), 0.04, [0.4 * k, 3.2 * k, 1.4 * k], 0, plus(g.r.map((x) => x * s * 0.3), [0, e * 0.5, 0])); } }
      else if (o.k === 'van') { const p = Ways.at(o.s, o.u, 0), z = Q.yaw(g.yaw + Math.PI / 2); M.put(o.stall ? 'yatai' : 'cargo', p, z, 1, { r: 5 }); if (!o.stall) for (const s of [-1, 1]) X.light(plus(p, plus(g.r.map((x) => x * s * 3.3), [0, 0.9, 0])), 0.35, [2.6, 0.9, 0.12].map((x) => x * (Math.sin(t * 10 + s) > 0 ? 1 : 0.15))); }
      else if (o.k === 'half') { M.put('blockTruck', Ways.at(o.s, o.u), q, 1, { r: 9, glow: 0.7 + 0.5 * Math.sin(t * 9) }); for (const s of [-3.9, 3.9]) X.light(Ways.at(o.s, o.u + s, 6.4), 1.5, [2.6, 0.25, 0.12].map((x) => x * (Math.sin(t * 9 + s) > 0 ? 1 : 0.2))); }
      else if (o.k === 'fall') { const y0 = this.beamY(o, o.e * -20), y1 = this.beamY(o, o.e * 11), A = Ways.at(o.s, o.e * -14, this.beamY(o, o.e * -11) + 0.6 * (o.t >= 0 ? 1 : 0)), B = Ways.at(o.s, o.e * 11, y1), w = minus(B, A), l = V.len(w), m = plus(A, w, 0.5), f = g.f, x = w.map((v) => v / l), z = V.norm(V.cross(x, V.norm(V.cross(f, x)))); M.put('fallSpan', m, Q.basis ? Q.mul(Q.yaw(g.yaw + (o.e < 0 ? Math.PI : 0)), [0, 0, Math.sin(Math.asin(clamp((y1 - y0) / l, -1, 1)) / 2), Math.cos(Math.asin(clamp((y1 - y0) / l, -1, 1)) / 2)]) : q, [l / 2, 1, 0.6], { r: 24 }); if (o.t >= 0) for (let i = 0; i < 4; i++) X.light(Ways.at(o.s, o.e * (10 - i * 2), 0.8 + i * 0.3), 1.4, [1.6, 0.6, 0.15].map((v) => v * (0.6 + 0.4 * Math.sin(t * 17 + i * 2)))); }
    }
    for (const m of this.marks) { const k = 1 - m.t / m.T, p = Ways.at(m.s, m.u, 0.12); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, r = 2.4; X.light([p[0] + Math.cos(a) * r, 0.15, p[2] + Math.sin(a) * r], 0.09, [6, 0.7, 0.2].map((x) => x * (0.5 + k)), 0, [-Math.sin(a) * 0.46, 0, Math.cos(a) * 0.46]); } if (m.t < 0.22) { const h = 8; X.light([p[0], h, p[2]], 0.35, [7, 1.4, 0.4], 0, [0, h, 0]); } else X.light([p[0], 6 * (1 - k) + 0.4, p[2]], 0.05, [3, 0.4, 0.15], 0, [0, 6 * (1 - k) + 0.3, 0]); }
    // 頭の上の線路を走る電車
    if (this.train >= 0 && this.train < 9) { const g = Ways.frame(M.guard), q = Q.yaw(g.yaw + Math.PI / 2); for (let i = 0; i < 8; i++) { const u = -95 + this.train * 30 - i * 20; if (Math.abs(u) < 62) M.put('metroCar', Metro.at(M.guard - 6, u, 12.6), q, 1, { r: 11 }); } }
    // ビルの間を流れる、空の車の列
    for (let i = 0; i < 56; i++) { const l = i % 4, s0 = [240, 470, 700, 1000][l], y = 48 + l * 17, k = ((t * (16 + l * 4) + i * 37) % 520) - 260, a = Ways.frame(s0), p = plus(plus(a.p, a.r, k), a.f, (l % 2 ? 1 : -1) * 5 + 60); X.light([p[0], y + Math.sin(i * 7) * 1.5, p[2]], 0.55, i % 2 ? [2.2, 1.9, 1.4] : [2.2, 0.25, 0.12]); }
    for (const p of M.tips || []) X.light(p, 2.0, [2.4, 0.22, 0.10].map((x) => x * (Math.sin(t * 2.2 + p[0]) > 0.2 ? 1 : 0.15))); for (const p of M.twins || []) { X.light(p, 5, [2.6, 0.25, 0.12].map((x) => x * (0.7 + 0.3 * Math.sin(t * 3)))); for (let i = 0; i < 2; i++) { const a = t * 0.23 + i * 3.14 + p[0] * 0.1, d = V.norm([Math.cos(a) * 0.75, 0.55, Math.sin(a) * 0.75]); X.light(plus(p, d, 210), 9, [0.10, 0.030, 0.026], 0, d.map((x) => x * 210)); } }
    // 待っている味方の船
    const left = CITY.end - this.at; if (left < 230) { const g = Ways.frame(CITY.end + 28), p = Ways.at(CITY.end + 28, 0, this.shipY + Math.sin(t * 1.4) * 0.12), q = Q.yaw(g.yaw), w = (a, b, c) => plus(p, Q.rot(q, [a, b, c])); M.put('liftShip', p, q, 1, { r: 20 }); for (const s of [-1, 1]) { X.light(w(s * 8.4, 6.6, 8.2), 1.2, [0.25, 0.7, 1.0]); for (let i = 0; i < 5; i++) X.light(w(s * 3.4, 0.4, 17 + i * 9), 0.5 + Math.max(0, Math.sin(t * 6 + i)) * 0.5, [0.3, 2.6, 1.1]); } X.light(w(0, 6.4, 9.6), 3, [0.16, 0.10, 0.05]); if (this.shipY < 6) for (let i = 0; i < 6; i++) X.light(w((i - 2.5) * 3, 0.6, 2), 3, [0.03, 0.035, 0.045], 4, null, (t * 0.5 + i * 0.17) % 1, i / 6); }
  },

  // ---- 画面の数字 ----
  get goalD() { return CITY.end; },
  route() { const A = CITY.start, L = CITY.end - A; return { id: 'city', end: L, d: this.at - A, seed: Game.stage, line: () => Array.from({ length: 101 }, (_, i) => { const p = Ways.frame(A + i / 100 * L).p; return [p[0], -p[2]]; }), spot: Ways.at(CITY.end + 24, 0, 5) }; },
  tips() {
    const T = Touch.on, n = this.hard, o = this.things.find((o) => o.s > this.at && o.s - this.at < 26 && ['low', 'high', 'fall', 'gap'].includes(o.k)); if (this.tail && this.tail.s > this.at - 45) return '<b>うしろからバイクだ！</b>赤い光の線からよけるか、跳びこえろ';
    if (o && o.k === 'fall' && o.t >= 0) return o.e > 0 ? '<b>落ちてくる！</b>左へよけて、下をくぐれ' : '<b>落ちてくる！</b>右へよけて、下をくぐれ'; if (this.marks.length && n < 4) return '<b>飛行艇だ！</b>赤い輪から離れろ。撃ち落とすこともできる';
    if (this.tip > 6 && this.tip < 60 && n < 4 && o) { if (o.k === 'gap') return T ? '<b>足場のすき間</b>黄色いふちで「跳ぶ」' : '<b>足場のすき間</b>黄色いふちで、スペースで跳びこえろ'; if (o.skin) return o.k === 'low' ? (T ? '<b>低い所をふさがれた</b>「跳ぶ」で跳びこえろ' : '<b>低い所をふさがれた</b>スペースで跳びこえろ') : (T ? '<b>頭の上がふさがれた</b>「伏せる」で滑りこめ' : '<b>頭の上がふさがれた</b>↓ で滑りこめ'); if (o.k === 'low') return T ? '<b>低い光の柵</b>「跳ぶ」で跳びこえろ' : '<b>低い光の柵</b>スペースで跳びこえろ'; if (o.k === 'high') return T ? '<b>高い光の柵</b>「伏せる」で滑りこめ' : '<b>高い光の柵</b>↓ で滑りこめ'; }
    if (CITY.end - this.at < 130) return '<b>カイ</b>' + this.pl.goal + 'に船を降ろす。飛び乗れ！'; if (this.tip < 6) return '<b>カイ</b>船で迎えに行く！ ' + this.pl.goal + 'まで走れ'; return this.tip < 13 && n < 3 ? (T ? '<b>走って逃げろ！</b>スティックの左右でよける。前に倒すと全力で走る' : '<b>走って逃げろ！</b>←→ かマウスでよける。Shift で全力、クリックか E で撃つ') : '';
  },
};
GOALS.city = { name: '迎えの船', see: '迎えの船が降りてくる', win: '人質を救い出した!!', text: 'ニナと、味方の船に飛び乗った', op: ['人質を救い出した!!', 'ニナと、味方の船に飛び乗った'] };
