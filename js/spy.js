'use strict';
// 銃一丁の潜入。敵の基地に忍びこみ、奥の端末からデータを抜く。景色は js/depot.js、人の形は js/jungle.js
//   警備兵は前の方しか見えない。目に入ると黄色い印がのび、いっぱいになると見つかる。気づかれる前なら、一発で倒せる
//   低い箱のそばで止まると、自動でかがんで隠れる。弾は箱の上を通りすぎる
//   弾は12発。なくなるか、しばらく撃たないと、自動で込める
const SPY = {
  walk: 4.7, run: 7.4, turn: 2.3, roll: 0.46, rollWait: 0.95, rollRun: 10.5,
  mag: 12, fire: 0.23, reload: 1.05, idle: 2.2, bolt: 95, range: 40,
  see: 17, cone: 0.95, hear: 6.5, size: 1.0, hack: 5,
};
const WARDEN = { ward: { hp: 3, pt: 100 }, heavy: { hp: 13, pt: 600 } };

const Spy = {
  __proto__: Speeder, ground: true, words: { jump: '転がる', eye: '目線', arrive: '敵の基地へ潜入。', unit: 'm', body: '体力' },
  cockpit: false, gone: 0, foes: [], bolts: [], bits: [], booms: [], tail: null, target: null,
  get left() { const g = Depot.goal; return g ? Math.max(0, Math.round(Math.hypot(Depot.at(...g)[0] - Player.p[0], Depot.at(...g)[2] - Player.p[2]) - 1.5)) : 0; }, set left(v) {},
  get quiet() { return !this.hot; },
  flip() { this.cockpit = !this.cockpit; this.cam = null; store.set('eyes', this.cockpit ? '1' : '0'); $('eye').textContent = this.cockpit ? 'うしろ' : '目線'; },

  reset(keep) {
    if (!keep) this.gone = 0; const n = Game.wave; Depot.build(Math.random() * 1e6 | 0, n); const r = Depot.rooms[0], p = Depot.at(r.enter, r.k0);
    Object.assign(Player, { p: [p[0], 0, p[2]], v: [0, 0, 0], yaw: 0, pitch: 0 });
    Object.assign(this, { yaw: 0, spin: 0, speed: 0, energy: 100, ammo: SPY.mag, load: 0, idle: 0, cool: 0, rollT: -1, rollCool: 0, rollD: [0, 0, -1], burst: 0, crouch: 0, hide: false, stride: 0, recoil: 0, flashT: 0, foes: [], bolts: [], bits: [], booms: [], bodies: [], tail: null, target: null, combo: 0, comboT: 0, cam: null, clear: 0, tip: 0, hot: 0, seen: 0, silent: true, hackT: 0, hacking: false, field: null, fcell: '', beamT: 0, hum: 0, drawn: null, kills: 0, room: 0, moveD: [0, 0, 0] }); this.begin();
  },
  begin() {
    const n = Game.wave, R = Math.random; for (const o of Depot.rooms) { if (!o.r) continue; const core = o.kind === 'core', m = core ? 1 + Math.min(2, n >> 1) : Math.min(4, 1 + (R() < 0.35 + n * 0.1 ? 1 : 0) + (n > 3 && R() < 0.5 ? 1 : 0) + (n > 7 ? 1 : 0)); for (let i = 0; i < m; i++) this.send(o, 'ward'); if (core && n % 3 === 0) this.send(o, 'heavy'); }
  },
  send(o, kind, alert = false) {
    const S = Depot.spots.filter(([, k]) => k >= o.k0 + (o.r === 1 ? 3 : 2) && k <= o.k1), c = S[Math.random() * S.length | 0], hp = WARDEN[kind].hp + (kind === 'heavy' ? Game.wave : Math.floor(Game.wave / 5)), p = Depot.at(...c);
    const e = { kind, hp, max: hp, r: kind === 'heavy' ? 0.62 : 0.48, size: kind === 'heavy' ? 1.28 : 1, p, v: [0, 0, 0], yaw: Math.random() * 6.28, look: 0, room: o, state: alert ? 'fight' : 'walk', note: 0, wait: Math.random() * 2, cool: 0.6 + Math.random(), windup: 0, shots: 0, flash: 0, stun: 0, stride: 0, seed: Math.random() * 9, t: 0, lostT: 0, goal: null, last: null }; if (!alert) this.stroll(e); else e.last = Player.p.slice(); this.foes.push(e); return e;
  },
  // 見回りの行き先
  stroll(e) { const S = Depot.spots.filter(([, k]) => k >= e.room.k0 && k <= e.room.k1), c = S[Math.random() * S.length | 0]; e.goal = c; e.field = Depot.field(c, false); },

  update(dt) {
    const G = Game, k = (...c) => c.some((x) => keys.has(x)) ? 1 : 0, T = Touch.on;
    const c = { f: clamp(k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') + Touch.f, -1, 1), s: clamp(k('KeyD') - k('KeyA') + Touch.r * 0.55, -1, 1), x: clamp(k('ArrowRight') - k('ArrowLeft') + Touch.r * (Math.abs(Touch.r) > 0.25 ? 0.62 : 0), -1, 1), fire: keys.has('Mouse') || keys.has('KeyE') || Touch.beam, run: k('ShiftLeft', 'ShiftRight') };
    if (input.dashPressed && T) this.burst = 2.4; if (input.jumpPressed) this.tumble(c); input.jumpPressed = input.dashPressed = false;
    if (G.dead) { G.deadT += dt; c.f = c.s = c.x = 0; c.fire = false; if (G.deadT > 2.1) { gameOver(); return; } }
    G.stop -= dt; dt = Math.min(dt, 0.1) * (G.dead ? 0.6 : G.stop > 0 && G.effects ? 0.25 : 1); const n = Math.max(1, Math.ceil(dt * 60 - 0.01)); for (let i = 0; i < n; i++) this.step(dt / n, c);
    G.shake = Math.max(0, G.shake - dt * 2.2); G.inv -= dt; G.beatT = G.hp > 0 && G.hp <= 30 ? (G.beatT || 0) - dt : 0; if (G.beatT < 0) { G.beatT = 1; Sound.beat(); } Sound.update(0, 0); Music.step(); if ((this.hum -= dt) < 0) { this.hum = 2.6; Sound.tone(0.05, 55, 54, 3.4, 'triangle'); if (Math.random() < 0.25) Sound.tone(0.012, 2400, 2300, 0.12, 'sine'); }
  },
  tumble(c) {
    if (Game.dead || this.rollCool > 0) return; const H = this.dir(Player.yaw), R = [-H[2], 0, H[0]], d = [0, 1, 2].map((i) => H[i] * (c.f || (c.s ? 0 : 1)) + R[i] * c.s); this.rollD = V.norm(d); this.rollT = 0; this.rollCool = SPY.rollWait; Sound.whoosh(0.35); Sound.burst(0.2, 500, 180, 0.3, 'lowpass');
  },

  step(dt, c) {
    const P = Player, S = SPY, G = Game; G.time += dt; this.tip += dt; this.cool -= dt; this.idle += dt; this.rollCool -= dt; this.burst -= dt; this.comboT -= dt; this.flashT -= dt; this.beamT -= dt; this.recoil = Math.max(0, this.recoil - dt * 6);
    P.yaw -= c.x * S.turn * dt; P.pitch = clamp(P.pitch, -0.6, 0.5); const H = this.dir(P.yaw), R = [-H[2], 0, H[0]], run = (c.run || this.burst > 0) && !this.hide;
    // 歩く、走る、転がる
    let want = [0, 1, 2].map((i) => H[i] * c.f * (c.f < 0 ? 0.75 : 1) + R[i] * c.s), l = V.len(want); if (l > 1) want = want.map((x) => x / l); want = want.map((x) => x * (run ? S.run : S.walk)); if (this.rollT >= 0) { this.rollT += dt; want = this.rollD.map((x) => x * S.rollRun); if (this.rollT > S.roll) this.rollT = -1; }
    const was = P.p.slice(); P.v = P.v.map((x, i) => damp(x, G.dead ? 0 : want[i], this.rollT >= 0 ? 22 : 12, dt)); P.p[0] += P.v[0] * dt; P.p[2] += P.v[2] * dt; Depot.slide(P.p); P.p[1] = 0; const mv = [P.p[0] - was[0], 0, P.p[2] - was[2]]; this.speed = V.len(mv) / dt; this.gone = Math.max(this.gone, 0) + V.len(mv);
    if (this.speed > 0.4) this.moveD = this.moveD.map((x, i) => damp(x, mv[i] / dt / this.speed, 10, dt)); const st = this.stride; this.stride += this.speed * dt * (run ? 0.36 : 0.44); if (Math.floor(st) !== Math.floor(this.stride) && this.rollT < 0) { Sound.burst(run ? 0.22 : 0.07, 900, 300, 0.05, 'lowpass'); Sound.tone(run ? 0.06 : 0.02, 190, 90, 0.05); }
    this.noise = run && this.speed > 5 ? S.hear : 0;
    // 低い物のそばで止まると、かがむ
    { let by = false; if (this.speed < 0.6 && !G.dead) for (let i = 0; i < 8; i++) { const a = i * 0.785, h = Depot.over([P.p[0] + Math.cos(a) * 0.95, 0, P.p[2] + Math.sin(a) * 0.95]); if (h > 0.9 && h < 1.6) by = true; } this.stillT = by ? (this.stillT || 0) + dt : 0; this.hide = this.stillT > 0.18 && this.idle > 0.35; this.crouch = damp(this.crouch, this.hide ? 1 : this.rollT >= 0 ? 0.8 : 0, 10, dt); }
    this.spin = 0; this.yaw += Math.atan2(Math.sin(P.yaw - this.yaw), Math.cos(P.yaw - this.yaw)) * (1 - Math.exp(-14 * dt));
    { const [i, k] = Depot.cellOf(P.p), key = i + '/' + k; if (key !== this.fcell) { this.fcell = key; this.field = Depot.field([i, k]); } }
    this.doors(dt); this.traps(dt); this.aim();
    // 撃つ、込める
    if (this.load > 0) { this.load -= dt; if (this.load <= 0) { this.ammo = S.mag; Sound.tone(0.12, 900, 1300, 0.05, 'square'); Sound.burst(0.2, 3200, 1500, 0.05); } } else if (this.ammo <= 0 || this.ammo < S.mag && this.idle > S.idle) { this.load = S.reload; Sound.burst(0.2, 2200, 900, 0.07); }
    this.energy = this.load > 0 ? (1 - this.load / S.reload) * 100 : this.ammo / S.mag * 100; if (c.fire && this.cool <= 0 && !G.dead && this.rollT < 0) { if (this.ammo > 0 && !(this.load > 0 && this.ammo <= 0)) { this.load = 0; this.shoot(); } else { this.cool = 0.4; Sound.empty(); } }
    for (const e of this.foes) this.think(e, dt); this.fly(dt); this.foes = this.foes.filter((e) => e.hp > 0); for (const e of this.bodies) e.t += dt; this.bodies = this.bodies.filter((e) => e.t < 60).slice(-10);
    for (const b of this.bits) { b.t += dt; b.v[1] -= 12 * dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; if (b.p[1] < 0.02) { b.p[1] = 0.02; b.v = [b.v[0] * 0.5, Math.abs(b.v[1]) * 0.35, b.v[2] * 0.5]; } } this.bits = this.bits.filter((b) => b.t < b.life).slice(-240); for (const b of this.booms) b.t += dt; this.booms = this.booms.filter((b) => b.t < b.life);
    const fight = this.foes.some((e) => e.state === 'fight'); this.hot = fight ? 5 : Math.max(0, this.hot - dt); this.alarmK = damp(this.alarmK || 0, this.hot > 0 ? 1 : 0, 2.5, dt); this.seen = Math.max(0, ...this.foes.map((e) => e.state === 'fight' ? 1 : e.note)); this.tail = null; if (G.dead) return;
    for (const k of Depot.kits) if (!k.got && Math.hypot(k.p[0] - P.p[0], k.p[2] - P.p[2]) < 1.0 && G.hp < 100) { k.got = true; G.heal(30); Sound.heal(); }
    this.goal(dt);
    if (this.clear > 0 && (this.clear -= dt) <= 0) { this.clear = 0; G.heal(35); if (!G.next()) { G.trip = Math.max(G.trip, 0); const s = [G.score, G.kills]; this.reset(true); [G.score, G.kills] = s; G.banner(G.label(), G.news()); } }
  },
  // 奥の端末。そばにいる間、データを抜く
  goal(dt) {
    if (this.clear || Game.trip > 0) return; const g = Depot.at(...Depot.goal), d = Math.hypot(g[0] - Player.p[0], g[2] + 1.5 - Player.p[2]); this.hacking = d < 2.2;
    if (this.hacking) {
      if (!this.hackT) { Game.banner('データを抜き出し中', '端末のそばを離れるな！ 警備兵が来る'); Sound.siren(); this.hot = 6; for (const e of this.foes) if (e.room === Depot.rooms[Depot.rooms.length - 1]) this.rouse(e); const o = Depot.rooms[Depot.rooms.length - 1], d = Depot.doors[Depot.doors.length - 1], m = 1 + Math.min(3, Math.ceil(Game.wave / 2)); for (let i = 0; i < m; i++) { const e = this.send(o, 'ward', true); e.p = plus(d.p, [0, 0, 2.2 + i * 0.1]); if (Depot.over(e.p)) e.p = plus(d.p, [0, 0, 0]); e.hold = i * 0.9; } }
      const was = this.hackT; this.hackT += dt; if (Math.floor(was * 4) !== Math.floor(this.hackT * 4)) Sound.tone(0.05, 900 + (this.hackT * 4 | 0) % 5 * 160, 1200, 0.05, 'square');
      if (this.hackT >= SPY.hack) { this.clear = 2.6; Sound.heal(); const sure = this.silent, G = Game; if (sure) G.score += 1000; G.score += 500; G.banner(G.label() + ' 突破!!', sure ? '一度も見つからずに到達！ +1000' : `データを手に入れた ・ 得点 ${G.score}`); for (const e of this.foes) { e.state = 'walk'; e.note = e.windup = 0; e.room = Depot.roomOf(e.p); this.stroll(e); } }
    } else if (this.hackT) this.hackT = Math.max(0.01, this.hackT - dt * 0.5);
  },
  doors(dt) {
    for (const d of Depot.doors) { const near = (p, r) => Math.hypot(p[0] - d.p[0], p[2] - d.p[2]) < r, on = near(Player.p, 2.9) || this.foes.some((e) => e.state !== 'walk' && near(e.p, 2.2)) || this.bodies.some((e) => near(e.p, 1.2)); if (on && !d.want) Sound.burst(0.30, 900, 2600, 0.28); if (!on && d.want) Sound.burst(0.24, 2200, 700, 0.3); d.want = on; d.open = clamp(d.open + (on ? 3.6 : -2.6) * dt, 0, 1); Depot.setDoor(d, d.open > 0.45); }
  },
  // 通路の光線。点いている時にふれると、痛いうえに気づかれる
  traps(dt) {
    for (const b of Depot.beams) { b.t += dt; b.on = b.live && b.t % 2.7 < 1.45; b.soon = b.live && b.t % 2.7 > 2.2; const p = Depot.at(b.i, b.k); if (b.on && this.beamT <= 0 && !Game.dead && Math.abs(Player.p[2] - p[2]) < 0.32 && Math.abs(Player.p[0] - p[0]) < 1.1 && this.rollT < 0) { this.beamT = 0.8; Game.inv = 0; this.hurt(12, plus(Player.p, [0, 1, 0])); this.alarm(p, 24); } }
  },
  alarm(p, r) { for (const e of this.foes) if (Math.hypot(e.p[0] - p[0], e.p[2] - p[2]) < r && e.hp > 0) this.rouse(e); if (this.hot <= 0) Sound.siren(); },
  // 見つかった。同じ部屋の仲間にも伝わる
  rouse(e) { if (e.state === 'fight') return; const first = this.hot <= 0 && !this.foes.some((o) => o.state === 'fight'); e.state = 'fight'; e.note = 1; e.last = Player.p.slice(); e.cool = 0.45 + Math.random() * 0.5; e.lostT = 0; this.silent = false; if (first) { Sound.tone(0.22, 700, 1400, 0.22, 'square'); Sound.tone(0.18, 1050, 2100, 0.3, 'square'); Game.sfx('見つかった!!', 1.2); } for (const o of this.foes) if (o !== e && o.state !== 'fight' && Math.hypot(o.p[0] - e.p[0], o.p[2] - e.p[2]) < 9 && Depot.sees(e.p, o.p, 2)) this.rouse(o); },

  // ---- 撃つ ----
  mid(e) { return plus(e.p, [0, 1.25 * e.size, 0]); },
  chest() { return plus(Player.p, [0, lerp(1.38, 0.85, this.crouch), 0]); },
  aim() {
    const P = Player.p, d = this.dir(Player.yaw); let best = null, m = Touch.on ? 0.55 : 0.40; for (const e of this.foes) { const w = minus(e.p, P), l = Math.hypot(w[0], w[2]); if (l > 30 || l < 0.2) continue; const a = Math.acos(clamp((w[0] * d[0] + w[2] * d[2]) / l, -1, 1)) + l * 0.006 - (e === this.target ? 0.06 : 0); if (a < m && Depot.sees(P, e.p, 1.55)) { m = a; best = e; } }
    for (const b of Depot.drums) { if (b.gone) continue; const w = minus(b.p, P), l = Math.hypot(w[0], w[2]); if (l > 20 || l < 4) continue; const a = Math.acos(clamp((w[0] * d[0] + w[2] * d[2]) / l, -1, 1)); if (a < 0.07 && a < m && Depot.sees(P, b.p, 1.5, 1.2)) { m = a; best = b; } } this.target = best;
  },
  aimPoint() { const T = this.target; return T ? T.kind ? plus(this.mid(T), T.v, 0.06) : plus(T.p, [0, 0.8, 0]) : plus(plus(Player.p, [0, 1.35, 0]), this.dir(Player.yaw, Player.pitch), 20); },
  shoot() {
    const o = plus(plus(Player.p, [0, 1.38, 0]), [Math.cos(this.yaw), 0, -Math.sin(this.yaw)], 0.19), d = V.norm(minus(this.aimPoint(), o)); this.idle = 0; this.cool = SPY.fire; this.ammo--; this.recoil = 1; this.flashT = 0.06; this.muzzle = plus(o, d, 0.95);
    const near = this.foes.find((e) => e.hp > 0 && Math.hypot(e.p[0] - Player.p[0], e.p[2] - Player.p[2]) < 1.5 && V.dot(V.norm(minus(e.p, Player.p)), this.dir(Player.yaw)) > 0.5); if (near) this.hitFoe(near, 2, d, true);
    this.bolts.push({ p: plus(o, d, 0.3), v: d.map((x) => x * SPY.bolt), t: 0, life: SPY.range / SPY.bolt, mine: true, from: Player.p.slice() }); Sound.burst(0.32, 2600, 700, 0.07); Sound.tone(0.10, 520, 130, 0.08, 'triangle');
  },
  hitFoe(e, n, d, punch) {
    const calm = e.state !== 'fight' && e.kind !== 'heavy'; if (calm) { n = 99; Game.sfx('不意打ち!!', 1.2); Game.score += 100; } e.hp -= n; e.flash = 0.08; e.stun = punch ? 0.7 : 0.16; e.windup = punch ? 0 : e.windup; this.spark(this.mid(e), punch ? 8 : 5, 5); Sound.clank();
    if (e.hp <= 0) { this.down(e, d); return; } this.rouse(e);
  },
  down(e, d) { if (e.hp < -500) return; e.hp = -999; Game.kills++; this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 5; Game.score += WARDEN[e.kind].pt * Math.min(5, this.combo); Sound.ko(0.45); Game.stop = 0.05; if (this.combo > 1) Game.sfx(this.combo + '人連続', 1 + this.combo * 0.06); this.bodies.push({ ...e, t: 0, fall: V.norm([d[0], 0, d[2]]) }); if (e.kind === 'heavy') { Game.sfx('隊長を倒した!!', 1.4); Game.addShake(0.5); } },
  hurt(d, at) { const G = Game; if (G.dead || G.inv > 0 || this.rollT >= 0 || this.clear) return; d = Math.round(d); G.hp = Math.max(0, G.hp - d); G.inv = 0.35; Sound.hurt(); G.addShake(0.4); G.hpMove(-d); this.spark(at, 5, 5); if (G.hp <= 0) { G.dead = true; G.deadT = 0; Sound.over(); } },
  burstDrum(b) { if (b.gone) return; b.gone = true; Depot.clearCell(b.i, b.k); this.boom(plus(b.p, [0, 0.8, 0]), 2.1); this.spark(plus(b.p, [0, 0.8, 0]), 26, 11); Sound.explode(0.9); Game.addShake(0.7); this.flare = { p: plus(b.p, [0, 1.2, 0]), t: Game.time }; for (const e of this.foes) { const l = Math.hypot(e.p[0] - b.p[0], e.p[2] - b.p[2]); if (l < 5 && e.hp > 0) { e.hp -= l < 3.4 ? 6 : 3; e.flash = 0.1; const d = V.norm(minus(e.p, b.p)); if (e.hp <= 0) this.down(e, d); } } const l = Math.hypot(Player.p[0] - b.p[0], Player.p[2] - b.p[2]); if (l < 4) this.hurt(24 - l * 4, this.chest()); for (const o of Depot.drums) if (o !== b && !o.gone && Math.hypot(o.p[0] - b.p[0], o.p[2] - b.p[2]) < 4) { o.hp = 0; o.fuse = 0.18; } this.alarm(b.p, 16); },
  fly(dt) {
    for (const o of Depot.drums) if (o.fuse > 0 && (o.fuse -= dt) <= 0) this.burstDrum(o);
    for (const b of this.bolts) {
      b.t += dt; const L = V.len(b.v) * dt, n = Math.ceil(L / 0.35), body = (q, c, r, h) => Math.hypot(q[0] - c[0], q[2] - c[2]) < r && q[1] > 0 && q[1] < h;
      for (let i = 0; i < n && b.t < 90; i++) {
        b.p = plus(b.p, b.v, dt / n); const q = b.p;
        if (b.mine) { const e = this.foes.find((e) => e.hp > 0 && body(q, e.p, e.r + 0.12, 1.95 * e.size)); if (e) { b.t = 99; this.hitFoe(e, 1, V.norm(b.v)); break; } } else if (body(q, Player.p, 0.40, lerp(1.8, 1.05, this.crouch)) && this.rollT < 0) { b.t = 99; this.hurt(b.damage, q); break; }
        const h = Depot.over(q); if (q[1] < h && !(h < 1.6 && Math.hypot(q[0] - b.from[0], q[2] - b.from[2]) < 2.4)) { b.t = 99; const back = plus(q, V.norm(b.v), -0.35); this.spark(back, 4, 4); if (b.mine) { const c = Depot.cellOf(q), o = Depot.drums.find((o) => !o.gone && o.i === c[0] && o.k === c[1]); if (o && --o.hp <= 0) this.burstDrum(o); else if (o) Sound.clank(); } break; }
        if (q[1] < 0.02 || q[1] > DEPOT.top) { b.t = 99; this.spark(q, 3, 4); }
      }
    } this.bolts = this.bolts.filter((b) => b.t <= b.life);
  },

  // ---- 警備兵 ----
  think(e, dt) {
    const P = Player, G = Game, n = G.wave, S = SPY; e.t += dt; e.flash -= dt; e.cool -= dt; e.stun -= dt; const w = minus(P.p, e.p), l = Math.hypot(w[0], w[2]), was = e.p.slice(), f = [-Math.sin(e.yaw), 0, -Math.cos(e.yaw)], tall = this.hide ? 0.95 : 1.55, face = (y, r) => { e.yaw += clamp(Math.atan2(Math.sin(y - e.yaw), Math.cos(y - e.yaw)), -r * dt, r * dt); }, to = Math.atan2(-w[0], -w[2]);
    if (e.hold > 0) { e.hold -= dt; return; }
    const clearV = l < (e.state === 'fight' ? 30 : S.see + 3) && !G.dead && Depot.sees(e.p, P.p, 1.6, tall), a = Math.acos(clamp((w[0] * f[0] + w[2] * f[2]) / (l || 1), -1, 1)); let go = null, sp = 0; const step = (d) => { if (d) go = d; };
    if (e.state !== 'fight') {
      const sees = clearV && l < S.see && a < S.cone && !this.clear; if (sees) e.note = Math.min(1, e.note + dt * (l < 4 ? 3.4 : lerp(1.7, 0.55, l / S.see)) * (1 + n * 0.05) * (this.speed < 0.5 ? 0.7 : 1)); else e.note = Math.max(0, e.note - dt * 0.35);
      if (l < Math.max(this.noise, 1.1) && !this.clear && !G.dead && Math.abs(P.p[2] - e.p[2]) < 9) { e.note = Math.max(e.note, 0.35); e.alertY = to; e.wait = 1.6; }
      if (e.note >= 1) { this.rouse(e); return; }
      if (e.note > 0.3) { face(sees ? to : e.alertY ?? to, 2.6); if (sees) e.alertY = to; if (!e.huh) { e.huh = true; Sound.tone(0.10, 480, 720, 0.16, 'triangle'); } }
      else { e.huh = false; if (e.wait > 0) { e.wait -= dt; face(e.base ?? (e.base = e.yaw) , 0.1); e.yaw += Math.sin(e.t * 1.3 + e.seed) * 0.9 * dt; } else { e.base = undefined; const d = Depot.downhill(e.field, e.p); if (!d) { e.wait = 1 + Math.random() * 2.4; this.stroll(e); } else { step(d); sp = 1.7; face(Math.atan2(-d[0], -d[2]), 3.2); } } }
    } else {
      if (clearV) { e.last = P.p.slice(); e.lostT = 0; } else e.lostT += dt; const big = e.kind === 'heavy';
      if (e.stun <= 0) {
        if (clearV) {
          face(to, 7); if (!e.goal || (e.think = (e.think || 0) - dt) <= 0) { e.think = 1.4 + Math.random() * 1.6; e.side = Math.random() < 0.5 ? -1 : 1; } const u = w.map((x) => x / (l || 1)), near = big ? 4 : 5.5, far = big ? 9 : 11, k = l < near ? -0.8 : l > far ? 1 : 0; sp = e.windup > 0 ? 0.5 : big ? 1.7 : 2.7; go = V.norm([u[0] * k - u[2] * e.side * 0.8, 0, u[2] * k + u[0] * e.side * 0.8]);
          if (e.windup > 0) { if ((e.windup -= dt) <= 0) this.enemyFire(e, l, big); } else if (e.cool <= 0 && !this.clear) { e.windup = e.shots % (big ? 2 : 3) ? 0.13 : Math.max(0.42, 0.72 - n * 0.02); if (e.shots % (big ? 2 : 3) === 0) Sound.tone(0.08, 700, 1300, 0.35, 'triangle'); }
        } else { e.windup = 0; if (e.lostT < 9 && e.last) { const D = this.field, d = D && Depot.downhill(D, e.p); step(d); sp = 3.3; if (d) face(Math.atan2(-d[0], -d[2]), 6); } else { e.state = 'walk'; e.note = 0.2; e.wait = 1.5; this.stroll(e); if (!e.field || e.field[Depot.cellOf(e.p)[1] * DEPOT.W + Depot.cellOf(e.p)[0]] < 0) { e.room = Depot.roomOf(e.p); this.stroll(e); } } }
      }
    }
    for (const o of this.foes) if (o !== e) { const x = e.p[0] - o.p[0], z = e.p[2] - o.p[2], q = Math.hypot(x, z); if (q < 1 && q > 1e-3) { e.p[0] += x / q * dt * 1.5; e.p[2] += z / q * dt * 1.5; } }
    if (go && sp) { e.p[0] += go[0] * sp * dt; e.p[2] += go[2] * sp * dt; } Depot.slide(e.p, e.r * 0.85); e.v = e.p.map((x, i) => (x - was[i]) / dt); const v = V.len(e.v); e.sp = damp(e.sp || 0, v, 8, dt); e.stride += v * dt * 0.44;
  },
  enemyFire(e, l, big) {
    const n = Game.wave, o = plus(e.p, [0, 1.32 * e.size, 0]), sp = 21 + Math.min(12, n), at = plus(this.chest(), Player.v, l / sp * 0.55), shots = big ? [-0.16, -0.08, 0, 0.08, 0.16] : [0], miss = Math.max(0.04, 0.10 - n * 0.006); for (const s of shots) { const d = V.norm(minus(at, o)), a = s + (Math.random() - 0.5) * 2 * miss, q = V.norm([d[0] * Math.cos(a) - d[2] * Math.sin(a), d[1], d[0] * Math.sin(a) + d[2] * Math.cos(a)]); this.bolts.push({ p: plus(o, q, 0.8), v: q.map((x) => x * sp), t: 0, life: 40 / sp, mine: false, damage: 8 + Math.min(7, n * 0.6), from: e.p.slice() }); } Sound.shot(clamp(1.1 - l / 30, 0.3, 0.8)); e.kick = 1; e.shots++; const m = big ? 2 : 3; e.windup = e.shots % m ? 0.16 : 0; if (!(e.shots % m)) e.cool = Math.max(1, 2.1 - n * 0.08) + Math.random() * 0.6; e.glint = 0.06;
  },

  // ---- 描く ----
  draw() {
    const P = Player, G = Game, t = G.time, dt = clamp(t - (this.drawn ?? t), 0, 0.1), X = Cosmos, D = Depot; this.drawn = t; if (!D.ready) D.init(); X.begin(); D.items.length = 0;
    const inside = this.cockpit && !G.dead, wide = innerWidth / innerHeight, tall = wide < 0.8, c = this.cam || (this.cam = { back: inside ? 0 : 1, y: 1.7, d: 2.6, off: 0.6 }), H = this.dir(P.yaw), R = [-H[2], 0, H[0]]; c.back = damp(c.back, inside ? 0 : 1, 9, dt); c.y = damp(c.y, lerp(1.74, inside ? 1.32 : 1.5, this.crouch), 8, dt);
    const sh = G.effects && !G.calm ? G.shake * G.shake : 0, pitch = P.pitch * 0.75 - 0.10 * c.back - this.recoil * 0.008 + Math.sin(t * 57) * sh * 0.03, fwd = this.dir(P.yaw + Math.cos(t * 49) * sh * 0.02, pitch), pivot = [P.p[0], c.y, P.p[2]], want = (tall ? 3.3 : 2.7) * c.back, side = (tall ? 0.42 : 0.62) * c.back;
    const reach = (o, d, l, gap = 0.35) => { for (let s = 0.1; s <= l + gap; s += 0.1) { const q = plus(o, d, s); if (D.over(q) > q[1] - 0.15 || q[1] > DEPOT.top - 0.12) return Math.max(0, s - gap); } return l; }, off = reach(pivot, R, side, 0.62), p1 = plus(pivot, R, off), bk = fwd.map((x) => -x), dd = reach(p1, bk, want); c.off = damp(c.off, off, off < c.off ? 30 : 6, dt); c.d = damp(c.d, dd, dd < c.d ? 30 : 5, dt); const eye = plus(plus(pivot, R, Math.min(c.off, off + 0.05)), bk, Math.min(c.d, dd + 0.05)); eye[1] = clamp(eye[1] + 0.22 * c.back * Math.min(1, c.d / 2), 0.25, DEPOT.top - 0.15);
    const right = V.norm(V.cross(fwd, [0, 1, 0])), up = V.cross(right, fwd), fov = (tall ? 82 : 66) * Math.PI / 180; G.cam = { eye, right, up, fwd, ty: Math.tan(fov / 2), tx: Math.tan(fov / 2) * wide };
    const close = c.d < 0.9 && c.back > 0.5, spots = [], blobs = [];
    // 主人公
    { const aimP = this.aimPoint(), sq = this.crouch * 0.42 + (this.rollT >= 0 ? 0.15 : 0), ro = this.rollT >= 0 ? this.rollT / SPY.roll * 6.283 : 0, go = clamp(this.speed / 4, 0, 1), a0 = this.stride * Math.PI, py = 1.0 - sq + Math.abs(Math.sin(a0)) * 0.03 * go, dead = G.dead ? clamp(G.deadT * 1.8, 0, 1) : 0, ls = Q.rot(Q.inv(Q.yaw(this.yaw)), this.moveD), q = ro ? Q.mul(Q.yaw(Math.atan2(-this.rollD[0], -this.rollD[2])), Space.turnTo(0, -ro, 0)) : Q.mul(Q.yaw(this.yaw), Space.turnTo(0, -0.08 * go * (ls[2] < 0 ? 1 : -0.5) - this.crouch * 0.25 + dead * 1.45, 0)), pel = [P.p[0], lerp(ro ? 0.55 : py, 0.16, dead), P.p[2]], leg = (s) => { if (ro) return [s * 0.1, -0.42, -0.42]; const a = a0 + (s > 0 ? Math.PI : 0), z = -Math.cos(a) * 0.40 * go; return [s * 0.10 + z * -ls[0] * 0.9, -0.90 + sq + Math.max(0, Math.sin(a)) * 0.24 * go, (z * -ls[2]) + (1 - go) * s * 0.16 * (1 + this.crouch)]; }, d = V.norm(minus(aimP, plus(pel, [0, 0.45, 0]))), here = Q.rot(Q.inv(q), d), s = 1 / VINE.size;
      const sh2 = plus(pel, Q.rot(q, [0.185, 0.455, 0])), gun = plus(sh2, d, 0.52); const own = inside || close; Swinger.figure('hero', own ? plus(minus([eye[0], pel[1], eye[2]], R.map((x) => x * 0.10)), H, close ? 0.12 : 0.05) : pel, q, { to: D, size: s, gun: G.dead || ro ? null : d, kick: this.recoil, R: G.dead || ro ? plus(pel, Q.rot(q, [0.25, 0.2, -0.35])) : null, L: G.dead ? plus(pel, Q.rot(q, [-0.6, 0.5, -0.1])) : ro ? plus(pel, Q.rot(q, [-0.25, 0.2, -0.35])) : plus(gun, [0, -0.07, 0]), hintL: [-0.7, -0.8, 0.1], legL: leg(-1), legR: leg(1), headYaw: clamp(Math.atan2(-here[0], -here[2]), -0.8, 0.8), headPitch: clamp(Math.asin(clamp(here[1], -1, 1)), -0.4, 0.4), noHead: close || inside && c.back < 0.5, noLegs: close || inside && c.back < 0.3 }, { flash: G.inv > 0 && Math.sin(t * 50) > 0.2 && this.rollT < 0 ? 0.15 : 0, glow: 1 }); blobs.push([P.p[0], P.p[2], 5]); }
    if (this.flashT > 0 && this.muzzle) { X.light(this.muzzle, c.d < 1.2 || inside ? 0.12 : 0.30, [1.6, 3.2, 4.4]); spots.push({ p: this.muzzle, r: 8, c: [3, 8, 12] }); } if (this.flare && t - this.flare.t < 0.7) { const k = 1 - (t - this.flare.t) / 0.7; spots.push({ p: this.flare.p, r: 14, c: [60, 26, 8].map((x) => x * k * k) }); }
    // 警備兵。手にした灯りが、見ている方を照らす
    const list = this.foes.filter((e) => V.len(minus(e.p, eye)) < 45 && !(e.hold > 0)).sort((a, b) => V.len(minus(a.p, eye)) - V.len(minus(b.p, eye))); list.forEach((e, i) => { e.kick = Math.max(0, (e.kick || 0) - dt * 6); this.guard(e, t, spots, i < 3); blobs.push([e.p[0], e.p[2], 4.5]); }); for (const e of this.bodies) { this.body(e); const k = Math.min(1, e.t / 0.45); blobs.push([e.p[0] + e.fall[0] * k * 0.2, e.p[2] + e.fall[2] * k * 0.2, 2.2]); }
    for (const b of D.drums) if (!b.gone) { D.put('drum', b.p, Q.yaw(b.turn), 1); blobs.push([b.p[0], b.p[2], 3]); } for (const k of D.kits) if (!k.got) { D.put('medkit', plus(k.p, [0, 0.55 + Math.sin(t * 2 + k.p[0]) * 0.06, 0]), Q.yaw(t * 1.4), 1); X.light(plus(k.p, [0, 0.55, 0]), 0.7, [0.02, 0.22, 0.07]); }
    for (const d of D.doors) if (Math.abs(d.p[2] - P.p[2]) < 40) for (const s of [0, 1]) { const o = smooth(0, 1, d.open) * 0.96; D.put('leaf2', plus(d.p, [(s ? -1 : 1) * o, 0, 0]), s ? [0, 1, 0, 0] : [0, 0, 0, 1], [1, 1, 1], { glow: 1 }); }
    { const g = D.at(...D.goal), k = 0.6 + 0.4 * Math.sin(t * 4); D.put('desk', plus(g, [0, 0, -0.45]), [0, 0, 0, 1], 1, { glow: 0.8 + (this.hacking ? 0.5 * k : 0) }); spots.push({ p: plus(g, [0, 1.7, 0.7]), r: 6, c: this.hacking ? [0.6, 4 * k, 2] : [0.5, 2.4, 1.9] }); if (!this.clear) { X.light(plus(g, [0, 0.06, 1.3]), 1.5, [0.02, 0.30 * k, 0.12 * k]); X.light(plus(g, [0, 1.3, 1.3]), 0.10, [0.1, 0.55 * k, 0.25 * k], 0, [0, 1.3, 0]); } }
    for (const b of D.beams) { const p = D.at(b.i, b.k); for (const y of [0.35, 0.85, 1.35, 1.85]) { for (const s of [-1, 1]) X.light(plus(p, [s * 0.96, y, 0]), 0.09, b.live ? [2.5, 0.25, 0.1] : [0.2, 0.2, 0.2]); if (b.on || b.soon && Math.sin(t * 60) > 0) X.light(plus(p, [0, y, 0]), b.on ? 0.05 : 0.015, b.on ? [9, 0.7, 0.3] : [2, 0.2, 0.1], 0, [1, 0, 0]); } if (b.on) spots.push({ p: plus(p, [0, 1.1, 0]), r: 5, c: [4, 0.25, 0.1] }); }
    for (const b of this.bolts) { const v = V.norm(b.v), h = b.mine ? [1.2, 4.6, 7] : [8, 2.0, 0.3]; X.light(plus(b.p, v, -0.4), b.mine ? 0.045 : 0.06, h, 0, v.map((x) => x * 0.45)); X.light(b.p, 0.4, h.map((x) => x * 0.08)); }
    { const near = this.bolts.filter((b) => !b.mine).sort((a, b) => V.len(minus(a.p, P.p)) - V.len(minus(b.p, P.p)))[0]; if (near) spots.push({ p: near.p, r: 5, c: [3.6, 0.9, 0.2] }); }
    for (const b of this.bits) { const k = 1 - b.t / b.life; X.light(b.p, 0.018 * (0.5 + b.s), [7 * k + 0.3, 3 * k * k, 0.8 * k * k * k], 0, b.v.map((x) => x * 0.018)); }
    for (let i = 0; i < 40; i++) { const r = (n) => ((Math.sin(i * 91.7 + n * 37.3) * 43758.5) % 1 + 1) % 1, m = [r(1) * 14 + Math.sin(t * 0.2 + i) * 0.6, r(2) * 3.2, r(3) * 14 + t * 0.05].map((x, k) => k === 1 ? x : x - Math.round((x - eye[k]) / 14) * 14); if (V.len(minus(m, eye)) > 1) X.light(m, 0.005, [0.10, 0.11, 0.12]); }
    for (const l of D.lamps) { if (l.dead || Math.hypot(l.p[0] - eye[0], l.p[2] - eye[2]) > 34) continue; const w = l.small ? 0.3 : 0.72, on = l.flick ? (Math.sin(t * 23 + l.s) + Math.sin(t * 7.1 + l.s * 3) > -0.6 ? 1 : 0.12) : 1, c = l.c.map((x, i) => lerp(x, [7, 0.7, 0.35][i], this.alarmK * 0.72) * on); X.light(plus(l.p, [0, 0.02, 0]), 0.13, c.map((x) => x * 0.55), 0, [w, 0, 0]); X.light(plus(l.p, [0, -0.2, 0]), 1.5, c.map((x) => x * 0.012)); }
    const { keep } = D.choose(eye, t, spots, this.alarmK || 0); this.blasts(); D.frame({ p: eye, right, up, fwd, fov }, t, { lights: keep, blobs, alarm: this.alarmK || 0 }); this.hud();
  },
  guard(e, t, spots, lamp) {
    const X = Cosmos, D = Depot, z = e.size, fight = e.state === 'fight', go = clamp((e.sp || 0) / 2, 0, 1), a0 = e.stride * Math.PI, g = Q.yaw(e.yaw), w = minus(this.chest(), plus(e.p, [0, 1.35 * z, 0])), hp = fight ? Math.asin(clamp(w[1] / (V.len(w) || 1), -1, 1)) : -0.55, pel = plus(e.p, [0, (1.0 + Math.abs(Math.sin(a0)) * 0.03 * go) * z, 0]), at = (v) => plus(pel, Q.rot(g, v.map((x) => x * z))), f = Space.turnTo(e.yaw, hp, 0), sh = at([0.13, fight ? 0.50 : 0.36, -0.10]), pt = (v) => plus(sh, Q.rot(f, v.map((x) => x * z))), look = { flash: e.flash > 0 ? 0.6 : 0, glow: 1 + (e.windup > 0 ? 2 : 0) }, vl = Q.rot(Q.inv(g), V.norm(e.v)), leg = (s) => { const a = a0 + (s > 0 ? Math.PI : 0), q = -Math.cos(a) * 0.36 * go; return [s * 0.11 - q * vl[0], -0.90 + Math.max(0, Math.sin(a)) * 0.20 * go, -q * vl[2] + (1 - go) * s * 0.12]; };
    Swinger.figure('ward', pel, g, { to: D, size: z / VINE.size, L: pt([0, -0.03, -0.42 + (e.kick || 0) * 0.05]), R: pt([0, -0.12, -0.02 + (e.kick || 0) * 0.05]), hintR: [0.8, -0.6, 0.2], legL: leg(-1), legR: leg(1), headPitch: fight ? hp : 0 }, look); D.put('rifle', plus(sh, Q.rot(f, [0, 0, (e.kick || 0) * 0.06])), f, z, look);
    const d = Q.rot(Space.turnTo(e.yaw, fight ? hp * 0.6 : -0.16, 0), [0, 0, -1]), tip = plus(plus(e.p, [0, 1.42 * z, 0]), d, 0.55); if (lamp) spots.push({ p: tip, r: 13, c: fight ? [11, 6, 4] : [9, 8.6, 7.4], dir: d, cut: 0.86 }); X.light(tip, 0.22, [2.2, 2.0, 1.6]); for (let i = 1; i < 5; i++) X.light(plus(tip, d, i * 0.7), 0.35 + i * 0.28, [0.020, 0.019, 0.016].map((x) => x * (5 - i)));
    if (e.windup > 0) { const m = pt([0, 0.02, -0.9]); X.light(m, 0.3, [3, 0.8, 0.2]); if (e.shots % 3 === 0 || e.kind === 'heavy') { const q = minus(this.chest(), m); X.light(plus(m, q, 0.5), 0.008, [1.6, 0.15, 0.05], 0, q.map((x) => x / 2)); } }
    const y = 2.18 * z, m = plus(e.p, [0, y, 0]); if (fight) { const c = [6, 0.6, 0.25]; X.light(plus(m, [0, 0.20, 0]), 0.055, c, 0, [0, 0.13, 0]); X.light(plus(m, [0, -0.02, 0]), 0.07, c); } else if (e.note > 0.02) { const c = [4.5, 2.8, 0.3], h = 0.30 * e.note; X.light(plus(m, [0, h / 2, 0]), 0.06, c, 0, [0, h / 2 + 0.01, 0]); X.light(plus(m, [0, 0.17, 0]), 0.02, [0.5, 0.35, 0.1], 0, [0, 0.17, 0]); }
    if (e.kind === 'heavy' && fight) { const r = Game.cam.right, k = e.hp / e.max; X.light(plus(m, [0, 0.45, 0]), 0.03, [5, 0.5, 0.2], 0, r.map((x) => x * 0.45 * k)); }
  },
  // 倒れた兵。撃たれた向きへ、あおむけに倒れる
  body(e) { const k = Math.min(1, e.t / 0.45), a = k * k, y = Math.atan2(e.fall[0], e.fall[2]), q = Q.mul(Q.yaw(y), Space.turnTo(0, a * 1.48, 0)), pel = [e.p[0] + e.fall[0] * a * 0.5, lerp(1.0, 0.16, a) * e.size, e.p[2] + e.fall[2] * a * 0.5], at = (v) => plus(pel, Q.rot(q, v.map((x) => x * e.size))); Swinger.figure('ward', pel, q, { to: Depot, size: e.size / VINE.size, L: at([-0.55, 0.35 + a * 0.2, 0.05]), R: at([0.5, 0.2, 0.05]), legL: [-0.16, -0.88, 0], legR: [0.2, -0.8, -0.15 * (1 - a) - 0.05] }, { glow: Math.max(0, 1 - e.t * 2) }); },
  ready() { return this.hackT ? this.hackT / SPY.hack : this.seen; },      // 照準の輪。ふだんは見つかりぐあい、端末ではデータの進みぐあい
  tips() {
    const T = Touch.on, n = this.foes.filter((e) => e.state === 'fight').length; if (this.hacking) return `<b>データを抜き出し中 ${Math.min(100, Math.round(this.hackT / SPY.hack * 100))}%</b>端末のそばを離れるな`; if (this.hackT) return '<b>端末に戻れ！</b>離れるとデータが減る';
    if (n && Game.kills < 6) return `<b>見つかった！</b>${T ? '「転がる」' : 'スペースで転がって'}かわし、箱の後ろで止まって隠れる`; const e = this.foes.find((e) => e.note > 0.25 && e.state !== 'fight'); if (e) return '<b>怪しまれている！</b>物の後ろへ隠れるか、気づかれる前に撃て';
    if (Depot.beams.some((b) => b.live && Math.abs(Depot.at(b.i, b.k)[2] - Player.p[2]) < 5 && Depot.at(b.i, b.k)[2] < Player.p[2])) return '<b>赤い光線</b>消えている間に通り抜けろ。転がれば、ふれずに抜けられる'; if (this.hide && Game.kills < 5) return '<b>隠れている</b>弾は頭の上を通りすぎる。撃つと立ち上がる';
    return this.tip < 9 ? (T ? '<b>基地の中</b>左のスティックで歩き、右側をなぞって見回す' : '<b>基地の中</b>↑↓ で歩き、←→ かマウスで見回す。A D で横歩き') : this.tip < 17 ? '<b>見つかるな</b>警備兵の灯りに入らず、気づかれる前に撃てば一発で倒せる' : this.tip < 24 ? `<b>走ると足音がひびく</b>${T ? '「加速」' : 'Shift'}で走れるが、近くの兵が振り向く` : '';
  },
};
