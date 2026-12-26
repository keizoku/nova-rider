'use strict';
// 宇宙。翼が開く戦闘機で自由に飛び回り、敵の編隊を撃ち落とす。レベルの数字は「第何波」にあたる。
//   機体はいつも前へ進む。向きはマウスか矢印キー、スマホは左のスティック
//   狙いは、照準の近くにいる敵へ少しだけ自動で合い、動く先を読んで撃つ
//   敵の後ろを取るのが基本。まっすぐ向かって来る敵は同時に少しだけで（Space.turns）、ほかの敵は前を横切り、追われると逃げる
//   後ろを取ると、機体が敵の速さに合わせて食いつく（Space.six）。後ろから撃ち落とすと得点が2倍
//   宙返りは2通り。後ろにつかれた時は、追っ手が前へ通りすぎて立場が逆転する。敵が横や後ろにいる時は、その敵の後ろへ回りこむ。宙返り中は当たらない
// Game（js/main.js）が、いまの場面の update と draw を呼ぶ。
const SPACE = {
  cruise: 60, boost: 125,         // ふだんの速さ、加速した時 m/s
  yaw: 1.5, pitch: 1.15,          // キーやスティックで向きを変える速さ（ラジアン/秒）
  turn: 2.6, tilt: 1.2,           // 機体が向きを追う速さの上限と、上下に傾けられる角度
  fire: 0.1, bolt: 420, range: 620,      // 撃つ間隔（秒）、弾の速さ m/s、届く距離 m
  heat: 2.6, cool: 28, regen: 30, // 1発で減るエネルギー、休まず戻る量（毎秒）
  assist: 0.13, assistTouch: 0.2, // 狙いが自動で合う角度（ラジアン）
  loop: 1.15, loopWait: 2.2,      // 宙返りの長さと、次にできるまで（秒）
  rocks: 26, field: 460,          // 小惑星の数と、まわりにある範囲（半径 m）
};
const SHIPS = {      // r は当たりの大きさ m、turn は曲がる速さ
  dart: { hp: 2, r: 4.6, speed: 56, turn: 1.25, damage: 6, score: 100 },
  ace: { hp: 4, r: 4.8, speed: 70, turn: 1.7, damage: 8, score: 250 },
  whale: { hp: 14, r: 10, speed: 34, turn: 0.5, damage: 9, score: 600 },
};
const CHASE = { near: 270, cone: 0.88, back: 0.55, gap: 58, swing: 430 };      // 後ろを取ったと見なす距離、自分の向き、敵の向き。食いつく間合い m と、宙返りで回りこめる距離 m
const VIOLET = [0.52, 0.30, 0.74], CRIMSON = [0.82, 0.14, 0.20], ROCK_GRAY = [[0.56, 0.52, 0.58], [0.48, 0.45, 0.54], [0.62, 0.55, 0.52]];

const Space = {
    cockpit: false, yaw: 0, pitch: 0, roll: 0, spin: 0, speed: 60, open: 0, energy: 100, score: 0, dirs: null,
  foes: [], bolts: [], bits: [], booms: [], rocks: [], dust: [],

  // ---- 始める ----
  reset() {
    const P = Player, R = Math.random, F = SPACE.field;
    Object.assign(P, { p: [0, 0, 0], v: [0, 0, -SPACE.cruise], yaw: 0, pitch: 0 });
    Object.assign(this, { yaw: 0, pitch: 0, roll: 0, spin: 0, speed: SPACE.cruise, open: 0, energy: 100, cool: 0, side: 1, loopT: -9, loopCool: 0, burst: 0, target: null, wait: 1.2, tip: 0, cam: null, say: 0, foes: [], bolts: [], bits: [], booms: [], squad: 0, left: 0, combo: 0, comboT: 0, tail: null, alarm: 0, hunt: 22, six: null, sixT: 0, swing: null, waves: 0 });
    this.rocks = Array.from({ length: SPACE.rocks }, () => this.rock([(R() - 0.5) * 2 * F, (R() - 0.5) * F * 1.2, (R() - 0.5) * 2 * F])).filter((r) => V.len(r.p) > 90);
    this.dust = Array.from({ length: 70 }, () => [(R() - 0.5) * 180, (R() - 0.5) * 180, (R() - 0.5) * 180]);
    this.begin();
  },
  rock(p) {
    const R = Math.random, r = 6 + R() * R() * 26;
    return { p, r, m: Math.floor(R() * 4), hp: Math.ceil(r / 3), q: Q.yaw(R() * 6), w: [(R() - 0.5) * 0.5, (R() - 0.5) * 0.5, (R() - 0.5) * 0.5], c: ROCK_GRAY[Math.floor(R() * 3)], k: [0.75 + R() * 0.25, 0.6 + R() * 0.3, 0.7 + R() * 0.3], a: R() * 6 };
  },
  // この波で出てくる敵。4機ずつの編隊で、少しずつ間をあけて来る
  begin() {
    const n = Game.wave, list = [];
    for (let i = 0; i < Math.min(16, 4 + n * 2); i++) list.push('dart');
    for (let i = 0; i < Math.min(6, Math.floor(n / 2)); i++) list[(i * 5 + 3) % list.length] = 'ace';
    for (let i = 0; i < Math.min(3, Math.floor(n / 3)); i++) list.push('whale');
    if (Game.short) list.splice(0, Math.max(0, list.length - 9)); this.queue = []; while (list.length) this.queue.push(list.splice(0, 4));
    this.total = this.left = this.queue.reduce((s, q) => s + q.length, 0); this.squad = 0;
  },
  dir(yaw = this.yaw, pitch = this.pitch) { const c = Math.cos(pitch); return [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c]; },
  turnTo(yaw, pitch, roll) { return Q.mul(Q.mul(Q.yaw(yaw), [Math.sin(pitch / 2), 0, 0, Math.cos(pitch / 2)]), [0, 0, Math.sin(roll / 2), Math.cos(roll / 2)]); },

  // 編隊を、前の方の遠くに V 字で出す
  send(kinds) {
    // 現れ方は3通り。prey は前を背中を向けて飛ぶ、over は後ろから頭の上を追いこしていく、face は正面から来る
    const big = kinds.includes('whale'), n = this.waves++, way = big ? 'face' : n === 0 ? 'prey' : ['over', 'face', 'prey'][(n - 1) % 3], over = way === 'over', prey = way === 'prey';
    const P = Player.p, a = this.yaw + (Math.random() - 0.5) * (way !== 'face' ? 0.5 : Game.wave > 1 ? 1.9 : 0.7), b = way === 'face' ? (Math.random() - 0.5) * 0.5 : clamp(this.pitch, -0.6, 0.6), d = this.dir(a, b), D = over ? -150 : prey ? 230 : 420, back = d.map((x) => way === 'face' ? -x : x), side = V.norm(V.cross(d, [0, 1, 0])), hp = Math.floor(Game.wave / 4);
    kinds.forEach((kind, i) => {
      const row = Math.ceil(i / 2), s = i % 2 ? 1 : -1, K = SHIPS[kind];
      this.foes.push({ kind, r: K.r, hp: K.hp + (kind === 'whale' ? hp * 2 : hp), max: K.hp + (kind === 'whale' ? hp * 2 : hp), p: P.map((x, k) => x + d[k] * (D + row * 14) + side[k] * s * row * (kind === 'whale' ? 30 : 16) + (k === 1 ? row * 3 + (over ? 17 : 0) : 0)), f: back.slice(), roll: 0, state: way === 'face' ? 'form' : way, sp: over ? 150 : prey ? 50 : 0, trail: [], hot: 0, t: -row * 0.25, cool: 1.5 + Math.random(), shots: 0, flash: 0, seed: Math.random() * 9, goal: null });
    });
    Sound.tone(0.12, 220, 440, 0.35, 'sawtooth'); Game.sfx(over ? '頭上を通過!!' : prey ? '敵編隊を発見' : '編隊接近', 1); if (over) Sound.whoosh(1);
  },

  flip() { this.cockpit = !this.cockpit; this.cam = null; store.set('cockpit', this.cockpit ? '1' : '0'); $('eye').textContent = this.cockpit ? 'うしろ' : '操縦席'; },

  // ---- 進める ----
  update(dt) {
    const G = Game, k = (...c) => c.some((x) => keys.has(x)) ? 1 : 0;
    const x = clamp(k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + Touch.r, -1, 1), y = clamp(k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') + Touch.f, -1, 1);
    const ctl = { x, y, fire: keys.has('Mouse') || keys.has('KeyE') || Touch.beam, boost: k('ShiftLeft', 'ShiftRight') };
    if (input.dashPressed) this.burst = Math.max(this.burst, 1.3);
    if (input.jumpPressed) this.somersault();
    input.jumpPressed = input.dashPressed = false;
    if (G.dead) { G.deadT += dt; ctl.x = ctl.y = 0; ctl.fire = false; if (G.deadT > 1.9) { gameOver(); return; } }
    G.stop -= dt; dt = Math.min(dt, 0.1) * (G.dead ? 0.5 : G.stop > 0 && G.effects ? 0.15 : 1);
    const n = Math.max(1, Math.ceil(dt * 60 - 0.01));
    for (let i = 0; i < n; i++) this.step(dt / n, ctl);
    G.shake = Math.max(0, G.shake - dt * 1.8); G.inv -= dt;
    G.beatT = G.hp > 0 && G.hp <= 30 ? (G.beatT || 0) - dt : 0; if (G.beatT < 0) { G.beatT = 1; Sound.beat(); }
    Sound.update(this.speed * 0.55, 0); Music.step();
  },

  somersault() {
    if (Game.dead || this.loopCool > 0) return;
    this.loopT = 0; this.loopCool = SPACE.loop + SPACE.loopWait; Sound.whoosh(1);
    let shook = false; for (const e of this.foes) if (e.state === 'tail') { e.state = 'pass'; e.t = 0; e.hot = 7; shook = true; }      // 追っ手は、止まれずに前へ通りすぎる
    if (shook) { this.hunt = Math.max(this.hunt, 16); Game.sfx('立場逆転!!', 1.3); return; }
    // 横や後ろにいる敵の、うしろへ回りこむ
    const P = Player.p, f = this.dir(); let best = null, m = CHASE.swing; for (const e of this.foes) { const w = e.p.map((x, i) => x - P[i]), l = V.len(w); if (e.kind !== 'whale' && l < m && V.dot(w, f) / l < 0.8) { m = l; best = e; } }
    this.swing = best; if (best) { best.state = 'flee'; best.t = 0; best.hot = 7; best.base = null; }
  },
  looping() { return this.loopT >= 0 && this.loopT < SPACE.loop; },

  step(dt, c) {
    const P = Player, S = SPACE; Game.time += dt;
    // 向き。照準（P.yaw, P.pitch）を動かし、機体がそれを追う
    P.yaw -= c.x * S.yaw * dt; P.pitch += c.y * S.pitch * dt;
    P.yaw = clamp(P.yaw, this.yaw - 0.75, this.yaw + 0.75); P.pitch = clamp(clamp(P.pitch, this.pitch - 0.6, this.pitch + 0.6), -S.tilt, S.tilt);
    this.follow(dt, c);
    const max = S.turn * dt, dy = clamp((P.yaw - this.yaw) * (1 - Math.exp(-7 * dt)), -max, max), dp = clamp((P.pitch - this.pitch) * (1 - Math.exp(-7 * dt)), -max, max);
    this.yaw += dy; this.pitch += dp; this.spin = damp(this.spin, dy / dt, 8, dt); this.roll = damp(this.roll, clamp(this.spin * 0.62, -1.1, 1.1), 6, dt);
    // 速さと宙返り
    this.burst -= dt; this.loopCool -= dt; if (this.loopT >= 0) { this.loopT += dt; if (this.loopT > S.loop) { this.loopT = -9; this.swing = null; } }
    const fast = (c.boost || this.burst > 0) && !Game.dead; this.fast = fast;
    const hold = this.six && !fast ? clamp((this.six.sp || 50) + (this.sixL - CHASE.gap - this.six.r) * 0.55, 34, 100) : S.cruise;      // 後ろを取ったら、間合いを保って食いつく
    this.speed = damp(this.speed, fast ? S.boost : hold, fast ? 3.5 : 1.8, dt);
    const f = this.looping() ? this.dir(this.yaw, this.pitch + this.loopT / S.loop * Math.PI * 2) : this.dir();
    P.v = f.map((x) => x * this.speed); for (let i = 0; i < 3; i++) P.p[i] += P.v[i] * dt;
    this.open = damp(this.open, fast || Game.dead ? 0 : 1, 5, dt);      // 翼は、加速すると閉じ、戦う時は開く
    // 撃つ
    this.aim(); this.cool -= dt; this.energy = Math.min(100, this.energy + (c.fire ? S.cool * 0.35 : S.regen) * dt);
    if (c.fire && this.cool <= 0 && !this.looping() && !Game.dead) { if (this.energy > S.heat) this.shoot(); else { this.cool = 0.5; Sound.empty(); } }

    for (const e of this.foes) this.think(e, dt);
    this.fly(dt); this.crash(dt);
    this.foes = this.foes.filter((e) => e.hp > 0);
    for (const b of this.bits) { b.t += dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; } this.bits = this.bits.filter((b) => b.t < b.life); if (this.bits.length > 420) this.bits.splice(0, this.bits.length - 420);
    for (const b of this.booms) b.t += dt; this.booms = this.booms.filter((b) => b.t < b.life);
    if (Game.dead) { if (Math.random() < dt * 14) this.boom(P.p.map((x) => x + (Math.random() - 0.5) * 6), 3); return; }

    // 次の編隊、次の波
    this.comboT -= dt; this.tip += dt;
    this.wait -= dt;
    if (this.queue.length && this.wait <= 0 && this.foes.length <= 2 + Math.min(4, Game.wave)) { this.send(this.queue.shift()); this.wait = 5; }
    if (!this.queue.length && !this.foes.length && this.left <= 0 && !this.clear && Game.trip <= 0) { this.clear = 2.6; Game.heal(25); Sound.heal(); Game.banner(Game.label() + ' 撃破!!', `得点 ${Game.score} ・ 機体を少し修理した`); }
    if (this.clear > 0 && (this.clear -= dt) <= 0) { this.clear = 0; if (!Game.next()) { this.begin(); this.wait = 1.5; Game.banner(Game.label(), Game.news()); } }
    // ときどき1機が、後ろへ回りこむ
    if (!this.six && (this.hunt -= dt) <= 0 && !this.foes.some((e) => e.state === 'tail')) {
      const b = this.dir(), at = (e) => V.dot(e.p.map((x, i) => x - P.p[i]), b), e = this.foes.filter((e) => e.kind !== 'whale' && ['attack', 'away', 'roam'].includes(e.state) && e !== this.target).sort((x, y) => at(x) - at(y))[0];
      if (e) { e.state = 'tail'; e.t = 0; this.hunt = Math.max(14, 28 - Game.wave * 1.5); }
    }
    // 後ろにつかれた
    this.tail = this.foes.find((e) => e.state === 'tail' && V.len(e.p.map((x, i) => x - P.p[i])) < 190) || null; this.alarm -= dt;
    if (this.tail && this.alarm <= 0) { this.alarm = 0.9; Sound.tone(0.16, 1250, 820, 0.12, 'square'); }
  },

  // 後ろを取っている敵を調べる。取っている間は、照準が少しだけ相手についていく。宙返りの回りこみもここ
  follow(dt, c) {
    const P = Player, G = Game, f = this.dir(), A = (a) => Math.atan2(Math.sin(a), Math.cos(a)); let best = null, m = 1e9;
    for (const e of this.foes) { const w = e.p.map((x, i) => x - P.p[i]), l = V.len(w), d = V.dot(w, f) / l; e.six = l < CHASE.near && d > CHASE.cone && V.dot(e.f, w) / l > CHASE.back; if (e.six && l * (1.6 - d) - (e === this.six ? 60 : 0) < m) { m = l * (1.6 - d) - (e === this.six ? 60 : 0); best = e; this.sixL = l; } }
    if (G.dead || this.looping()) best = null; if (best !== this.six) { this.six = best; this.sixT = 0; } if (best) { this.sixT += dt; best.chased = (best.chased || 0) + dt; }
    if (best && this.sixT > 0.4 && !(best.told > G.time)) { best.told = G.time + 8; G.sfx('後ろを取った!!', 1.15); Sound.tone(0.12, 880, 1320, 0.09, 'triangle'); Sound.tone(0.16, 1320, 1760, 0.09, 'triangle'); }
    const e = this.looping() && this.swing?.hp > 0 ? this.swing : best; if (!e) return;
    const w = e.p.map((x, i) => x + e.f[i] * (e.sp || 0) * 0.12 - P.p[i]), l = V.len(w), y = A(Math.atan2(-w[0], -w[2]) - P.yaw), p = clamp(Math.asin(clamp(w[1] / l, -1, 1)), -SPACE.tilt, SPACE.tilt) - P.pitch;
    if (e === best) { if (Math.abs(y) < 0.4 && !c.x) P.yaw += y * Math.min(1, 1.3 * dt); if (Math.abs(p) < 0.4 && !c.y) P.pitch += p * Math.min(1, 1.3 * dt); return; }
    const k = clamp(dt / Math.max(dt, SPACE.loop * 0.86 - this.loopT), 0, 1); P.yaw += y * k; P.pitch += p * k; this.yaw += A(P.yaw - this.yaw) * Math.min(1, 14 * dt); this.pitch += (P.pitch - this.pitch) * Math.min(1, 14 * dt);
  },
  // 同時に向かって来る敵の数の上限
  get turns() { return 1 + Math.min(3, Math.floor(Game.wave / 3)); },

  // 照準にいちばん近い敵。少し先を読む
  aim() {
    const P = Player.p, d = this.dir(Player.yaw, Player.pitch); let best = null, m = Touch.on ? SPACE.assistTouch : SPACE.assist;
    for (const e of this.foes) {
      const w = e.p.map((x, i) => x - P[i]), l = V.len(w); if (l > SPACE.range) continue;
      const a = Math.acos(clamp(V.dot(w, d) / l, -1, 1)) - Math.atan(e.r / l) - (e === this.target ? 0.03 : 0);
      if (a < m) { m = a; best = e; }
    }
    this.target = best;
  },
  shoot() {
    const P = Player.p, S = SPACE, q = this.turnTo(this.yaw, this.pitch, this.roll), T = this.target; this.cool = S.fire; this.energy -= S.heat; this.side = -this.side;
    let to = this.dir(Player.yaw, Player.pitch).map((x, i) => P[i] + x * 400);
    if (T) { const t = V.len(T.p.map((x, i) => x - P[i])) / (S.bolt + this.speed); to = T.p.map((x, i) => x + T.f[i] * (T.sp || 0) * t); }
    for (const h of [0.5, -0.9]) { const g = Q.rot(q, [this.side * (3.6 - Math.abs(h) * 0.3), h * 1.2, -2]), o = P.map((x, i) => x + g[i]), d = V.norm(to.map((x, i) => x - o[i])); this.bolts.push({ p: o, v: d.map((x) => x * (S.bolt + this.speed)), t: 0, life: S.range / S.bolt, mine: true }); }
    Sound.tone(0.075, 1500, 260, 0.11, 'square'); Sound.burst(0.1, 3200, 900, 0.06);
  },

  // ---- 敵 ----
  think(e, dt) {
    const K = SHIPS[e.kind], P = Player, w = P.p.map((x, i) => x - e.p[i]), l = V.len(w), to = w.map((x) => x / l), n = Game.wave; e.t += dt; e.cool -= dt; e.flash -= dt;
    let want = to, sp = K.speed + Math.min(14, n * 1.2), rate = K.turn; e.hot -= dt;
    const go = (s) => { e.state = s; e.t = 0; };
    if (Game.dead) { want = e.f; }
    else if (e.state === 'form') { sp += 14; if (l < 170 || e.t > 7) go('attack'); }                    // 編隊のまま近づく
    else if (e.state === 'prey') { want = e.f; sp = 50; if (e.t > 6 + e.seed * 0.3 || l < 75 || l > 420 || e.flash > 0) go(e.six ? 'flee' : 'roam'); }      // 気づかずに、前を飛んでいる
    else if (e.state === 'over') { want = e.f; const ah = -V.dot(w, this.dir()); sp = ah > 60 ? 62 : 165; if (ah > 130 || e.t > 5) go('roam'); }              // 頭の上を追いこしていく
    else if (e.state === 'attack') {
      want = V.norm(w.map((x, i) => x + P.v[i] * l / 260)); if (l > 330) sp += 40;
      if (l < (e.kind === 'whale' ? 90 : 48)) { const a = Math.random() * 6.28; e.goal = V.norm([Math.cos(a), (Math.random() - 0.5) * 1.2, Math.sin(a)]); go('away'); }
    } else if (e.state === 'away') {                                                                     // すれ違って離れる
      want = e.goal; sp += 12;
      if (e.t > (e.kind === 'whale' ? 1.6 + e.seed * 0.12 : 1.1)) go(e.kind === 'whale' ? 'attack' : 'roam');
    } else if (e.state === 'roam' || e.state === 'flee') { [want, sp] = this.evade(e, w, l, sp, go);
    } else if (e.state === 'tail') {                                                                     // 後ろにつく
      const b = this.dir(), at = P.p.map((x, i) => x - b[i] * 62 + (i === 1 ? 5 : 0)), g = at.map((x, i) => x - e.p[i]), far = V.len(g);
      want = far > 26 ? V.norm(g) : b; sp = far > 26 ? this.speed + clamp(far * 0.5, 10, 70) : this.speed; rate = 2.8;
      if (e.t > 11) { e.goal = V.norm([Math.random() - 0.5, 0.6, Math.random() - 0.5]); go('away'); }
    } else { const b = this.dir(); want = V.norm(b.map((x, i) => x + (i === 1 ? -0.05 : 0))); rate = 2.2; sp = e.t < 0.9 ? 150 : 66; if (e.t > 1.9) { e.base = null; go('flee'); } }      // pass：宙返りで前へ出てしまった
    // 小惑星をよける。後ろにつくのに夢中な時は、よけそこねる
    if (e.state !== 'tail') for (const r of this.rocks) { const d = e.p.map((x, i) => x - r.p[i]), k = V.len(d), m = r.r + e.r + 26; if (k < m) want = V.norm(want.map((x, i) => x + d[i] / k * (m - k) / 14)); }
    for (const o of this.foes) if (o !== e) { const d = e.p.map((x, i) => x - o.p[i]), k = V.len(d); if (k < 13 + o.r && k > 0.1) want = V.norm(want.map((x, i) => x + d[i] / k * 0.5)); }
    const a = Math.acos(clamp(V.dot(e.f, want), -1, 1)), was = Math.atan2(-e.f[0], -e.f[2]);
    if (a > 0.001) { if (a > 3) want = V.norm([want[0] + 0.3, want[1] + 0.2, want[2] - 0.3]); const k = Math.min(1, rate * dt / a); e.f = V.norm(e.f.map((x, i) => lerp(x, want[i], k))); }
    const y = Math.atan2(-e.f[0], -e.f[2]), turn = Math.atan2(Math.sin(y - was), Math.cos(y - was)) / dt; e.roll = damp(e.roll, clamp(turn * 0.8, -1.2, 1.2), 4, dt);
    e.sp = damp(e.sp || sp, sp, 2, dt); for (let i = 0; i < 3; i++) e.p[i] += e.f[i] * e.sp * dt;
    // 撃つ。はじめは狙いがあまい
    if (e.cool <= 0 && l < 300 && l > 25 && e.state !== 'form' && !Game.dead && (e.kind === 'whale' || V.dot(e.f, to) > 0.97)) {
      const v = 165, t = l / v, miss = Math.max(3, 12 - n) * (e.state === 'tail' ? 0.7 : 1), aim = V.norm(w.map((x, i) => x + P.v[i] * t * 0.85 + (Math.random() - 0.5) * miss));
      this.bolts.push({ p: e.p.map((x, i) => x + aim[i] * (e.r + 1)), v: aim.map((x) => x * v), t: 0, life: 2.4, mine: false, damage: K.damage + Math.min(8, n * 0.6) });
      if (l < 220) Sound.shot(0.3 * (1 - l / 300));
      e.cool = ++e.shots % (e.kind === 'whale' ? 5 : 3) ? 0.18 : Math.max(1.1, 2.6 - n * 0.12) + Math.random();
    }
  },
  // 前を横切って飛ぶ（roam）、追われて逃げる（flee）。向かう先と速さを返す
  evade(e, w, l, sp, go) {
    const P = Player.p, R = Math.random, ace = e.kind === 'ace';
    if (e.state === 'roam') {
      if (e.six && e.chased > 0.3) { e.base = null; go('flee'); return [e.f, sp]; }
      const busy = this.foes.filter((o) => ['attack', 'form', 'tail'].includes(o.state) && o.kind !== 'whale').length; if (e.t > 4 + e.seed * 0.5 && busy < this.turns && !this.six) { go('attack'); return [e.f, sp]; }
      // 自分の前の方の、ななめ奥をめざす。着いたら次の場所へ
      const g = e.way && e.way.map((x, i) => x - e.p[i]); if (!g || V.len(g) < 45 || (e.wayT -= 1 / 60) <= 0) { const s = Math.sign(e.f[0] * Math.cos(this.yaw) - e.f[2] * Math.sin(this.yaw)) || 1, d = this.dir(this.yaw - s * (0.25 + R() * 0.6), clamp(this.pitch + (R() - 0.5) * 0.7, -0.9, 0.9)); e.way = P.map((x, i) => x + d[i] * (230 + R() * 150)); e.wayT = 3.5; }
      return [V.norm(e.way.map((x, i) => x - e.p[i])), (l > 330 ? sp + 50 : sp * 0.88)];
    }
    // 右へ左へ切り返しながら逃げる。エースは大きく切り返す
    if (!e.base) e.base = V.norm([e.f[0], e.f[1] * 0.4, e.f[2]]); if (e.six) e.hot = Math.max(e.hot, 2.5); if (e.hot <= 0) { e.chased = 0; e.way = null; go('roam'); }
    const u = e.base, side = [-u[2], 0, u[0]], a = Math.sin(e.t * (ace ? 1.35 : 0.95) + e.seed) * (ace ? 0.95 : 0.6), b = Math.sin(e.t * 0.8 + e.seed * 2) * (ace ? 0.5 : 0.3);
    return [V.norm(u.map((x, i) => x + side[i] * a + (i === 1 ? b : 0))), Math.min(sp, ace ? 74 : 62) * (l < 60 ? 1.1 : 0.94)];
  },
  hit(e, d, at) {
    e.hp -= d; e.flash = 0.09; this.spark(at, 5, 22, C.yellow);
    if (e.hp > 0) { Sound.clank(); return; }
    this.left--; Game.kills++; this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 2.5; const back = this === Space && e.six; Game.score += SHIPS[e.kind].score * Math.min(5, this.combo) * (back ? 2 : 1); if (back) { this.energy = 100; this.sixes = (this.sixes || 0) + 1; }
    this.boom(e.p, e.r); this.spark(e.p, 26, 46, KIND_COLOR[e.kind]); const near = clamp(1.2 - V.len(e.p.map((x, i) => x - Player.p[i])) / 420, 0.25, 1);
    Sound.explode(0.8 * near); Sound.ko(0.5 * near); Game.addShake(0.35 * near); Game.stop = 0.045;
    if (this.combo > 1) Game.sfx(this.combo + '機連続', Math.min(1.5, 1 + this.combo * 0.08)); else if (back) Game.sfx('背後から撃墜!!', 1.3);
  },
  hurt(d, at) {
    const G = Game; if (G.dead || G.inv > 0 || this.looping()) return;
    d = Math.round(d); G.hp = Math.max(0, G.hp - d); G.inv = 0.35; Sound.hurt(); G.addShake(0.5); G.hpMove(-d); this.spark(at, 8, 20, C.vermilion);
    if (G.hp <= 0) { G.dead = true; G.deadT = 0; Sound.over(); Sound.explode(1); this.boom(Player.p, 7); }
  },
  spark(p, n, v, c) { for (let i = 0; i < n; i++) { const d = V.norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]), s = v * (0.3 + Math.random()); this.bits.push({ p: p.slice(), v: d.map((x) => x * s), t: 0, life: 0.35 + Math.random() * 0.7, s: 0.2 + Math.random() * 0.5, q: Q.yaw(Math.random() * 6), c: Math.random() < 0.3 ? C.yellow : c }); } },
  boom(p, r) { this.booms.push({ p: p.slice(), r, t: 0, life: 0.9 + r * 0.06 }); },

  // 弾を進める。1こまで動いた線の上で、当たりを調べる
  fly(dt) {
    const P = Player, cross = (b, c, r) => { const w = c.map((x, i) => x - b.p[i]), l2 = V.dot(b.v, b.v), t = clamp(V.dot(w, b.v) / l2, 0, dt); return V.len(w.map((x, i) => x - b.v[i] * t)) < r; };
    for (const b of this.bolts) {
      b.t += dt; if (b.t > b.life) continue;
      const rock = this.rocks.find((r) => cross(b, r.p, r.r * 0.85));
      if (rock) { b.t = 99; this.spark(b.p, 3, 14, rock.c); if (b.mine && --rock.hp <= 0) { this.boom(rock.p, rock.r * 0.7); this.spark(rock.p, 18, 34, rock.c); Sound.explode(0.4); Game.score += 20; rock.gone = true; } }
      else if (b.mine) { const e = this.foes.find((e) => e.hp > 0 && cross(b, e.p, e.r + 0.8)); if (e) { b.t = 99; this.hit(e, 1, b.p); } }
      else if (cross(b, P.p, 2.3)) { b.t = 99; this.hurt(b.damage, P.p); }
      for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt;
    }
    this.bolts = this.bolts.filter((b) => b.t <= b.life);
  },
  // 小惑星。遠ざかったものは、行く手の側へ回す。ぶつかると痛い
  crash(dt) {
    const P = Player, F = SPACE.field;
    this.rocks.forEach((r, n) => {
      Q.integrate(r.q, r.w, dt);
      if (r.gone || V.len(r.p.map((x, i) => x - P.p[i])) > F * 1.5) { const a = this.yaw + (Math.random() - 0.5) * 2.4, d = this.dir(a, (Math.random() - 0.5) * 1.1); this.rocks[n] = this.rock(P.p.map((x, i) => x + d[i] * F * (1.1 + Math.random() * 0.3))); return; }
      const w = P.p.map((x, i) => x - r.p[i]), l = V.len(w), m = r.r * 0.85 + 2.2;
      if (l < m) { const out = w.map((x) => x / (l || 1)); for (let i = 0; i < 3; i++) P.p[i] = r.p[i] + out[i] * (m + 0.5); this.hurt(14, P.p); this.speed *= 0.6; }
      for (const e of this.foes) if (e.hp > 0 && V.len(e.p.map((x, i) => x - r.p[i])) < r.r * 0.8 + e.r * 0.5) { if (e.kind === 'whale') { r.gone = true; this.boom(r.p, r.r * 0.6); } else { this.hit(e, 99, e.p); } }
    });
    for (const e of this.foes) if (e.hp > 0 && !this.looping() && V.len(e.p.map((x, i) => x - P.p[i])) < e.r + 2) { this.hurt(15, e.p); this.hit(e, 3, e.p); const d = V.norm(e.p.map((x, i) => x - P.p[i])); e.p = e.p.map((x, i) => x + d[i] * 5); }
  },

  // ---- 描く ----
  draw() {
    const P = Player, G = Game, t = G.time, dt = clamp(t - (this.drawn ?? t), 0, 0.1); this.drawn = t;
    // カメラ。機体の少し後ろ上から。傾けないので酔いにくい。宙返りの間は、外から眺める
    const inside = this.cockpit && !this.looping() && !G.dead, want = { yaw: lerp(this.yaw, P.yaw, 0.55), pitch: lerp(this.pitch, P.pitch, 0.55) }, c = this.cam || (this.cam = { ...want, back: inside ? 0 : 1, p: P.p.slice() });
    c.yaw = damp(c.yaw, want.yaw, 14, dt); c.pitch = damp(c.pitch, want.pitch, 14, dt); c.back = damp(c.back, inside ? 0 : this.looping() ? 2.5 : 1, this.looping() ? 6 : 5, dt);
    c.p = this.looping() ? c.p.map((x, i) => damp(x, P.p[i], 7, dt)) : c.p.map((x, i) => lerp(damp(x, P.p[i], 22, dt), P.p[i], this.loopT < 0 ? 0.55 : 0));
    const sh = G.effects && !Game.calm ? G.shake * G.shake : 0, fwd = this.dir(c.yaw + Math.sin(t * 61) * sh * 0.03, c.pitch + Math.cos(t * 53) * sh * 0.03), right = [Math.cos(c.yaw), 0, -Math.sin(c.yaw)], up = V.cross(right, fwd), wide = innerWidth / innerHeight, far = (wide < 0.8 ? 19 : 15) + (this.speed - SPACE.cruise) * 0.04;
    let eye = c.p.map((x, i) => x - fwd[i] * far * c.back + up[i] * lerp(1.2, 4.4, c.back)), fov = (wide < 0.8 ? 78 : 64) * Math.PI / 180;
    eye = this.hold(eye); G.cam = { eye, right, up, fwd, ty: Math.tan(fov / 2), tx: Math.tan(fov / 2) * wide };
    Cosmos.begin(); this.around(t, eye); this.lights(t, eye, c); Warp.trail(this.dir());
    Cosmos.frame({ p: eye, right, up, fwd, fov, focus: P.p, near: inside ? 0.2 : this.near, far: this.far }, t);
    this.hud(fov);
  },
  // まわりの景色。要塞（js/fortress.js）では、ここが入れ替わる
  around() {
    for (const r of this.rocks) Cosmos.put('rock' + r.m, r.p, r.q, r.k.map((x) => x * r.r * 1.1), { rock: true, tint: r.c.map((x) => x * 1.7), seed: r.a });
  },
  // 流れるちり、敵、自分の機体、弾、火花、爆発
  lights(t, eye, c) {
    const P = Player; const l = clamp((this.speed - 40) * 0.03, 0.12, 3.2), way = V.norm(P.v), hot = BEAM_COLOR.map((x) => x * x * 7 + 0.4), red = [8, 1.5, 0.35];
    for (const d of this.dust) { for (let i = 0; i < 3; i++) { const x = d[i] - eye[i]; d[i] -= Math.round(x / 180) * 180; } Cosmos.light(d, 0.018, [0.5, 0.55, 0.65], 0, way.map((x) => x * l)); }      // 流れるちり。速いほど長くのびる
    for (const e of this.foes) this.foe(e, t); Wing.draw(t);
    if (c.back > 0.35) this.ship(t); else Cosmos.put('cockpit', eye, this.turnTo(c.yaw, c.pitch, clamp(this.roll * 0.10, -0.1, 0.1)), 1, { seed: -1 });
    for (const b of this.bolts) { const v = V.norm(b.v), a = b.p.map((x, i) => x - v[i] * (b.mine ? 4 : 3)); Cosmos.light(a, b.mine ? 0.26 : 0.42, b.mine ? hot : red, 0, v.map((x) => x * (b.mine ? 4.2 : 3))); if (!b.mine) Cosmos.light(b.p, 1.6, red.map((x) => x * 0.3)); }
    this.bits.forEach((b, i) => { const k = 1 - b.t / b.life; if (b.s > 0.52) Cosmos.put('shard', b.p, Q.mul(b.q, Q.yaw(b.t * 9)), b.s * 0.8, { glow: 0 }); Cosmos.light(b.p, 0.09 * (0.5 + b.s), [6 * k + 0.4, 2.6 * k * k, 0.7 * k * k * k], 0, b.v.map((x) => x * 0.028)); });
    let best = 1e9;
    for (const b of this.booms) {                                                                                                                                  // 爆発。閃光、ふくらむ火の玉、広がる輪
      const k = b.t / b.life, grow = 1 - Math.pow(1 - k, 3), near = V.len(b.p.map((x, i) => x - P.p[i]));
      if (b.t < 0.22) Cosmos.light(b.p, b.r * (3 + b.t * 14), [8, 6, 4.2].map((x) => x * (1 - b.t / 0.22)));
      for (let i = 0; i < 5; i++) { const a = i * 2.4 + b.r * 7, z = Math.sin(i * 1.9 + b.r), o = i ? b.r * (0.3 + 0.75 * grow) : 0, u = Math.sqrt(1 - z * z); Cosmos.light([b.p[0] + Math.cos(a) * u * o, b.p[1] + z * o, b.p[2] + Math.sin(a) * u * o], b.r * (i ? 0.8 : 1.35) * (0.45 + 0.95 * grow), [1, 1, 1], 2, null, clamp(k * 1.08 - i * 0.015, 0, 1), (b.r * 3.7 + i * 0.31) % 1); }
      Cosmos.light(b.p, b.r * (1 + grow * 4.5), [0.42, 0.24, 0.13], 3, null, k, b.r); Cosmos.light(b.p, b.r * 4, [0.5, 0.2, 0.07].map((x) => x * (1 - k) * (1 - k)));
      if (near < best && b.t < 0.7) { best = near; Cosmos.blast = { p: b.p, c: [9, 4.6, 1.8].map((x) => x * (1 - b.t / 0.7) * b.r / 5) }; }
    }
  },
  // 自分の戦闘機。扇のように3枚ずつ開く、鳥のつばさ
  ship(t) {
    const P = Player, pitch = this.pitch + (this.looping() ? this.loopT / SPACE.loop * Math.PI * 2 : 0), q = this.turnTo(this.yaw, pitch, this.roll + (Game.dead ? Game.deadT * 5 : 0)), o = { self: true, seed: 1.7, flash: Game.inv > 0 && Math.sin(t * 60) > 0 ? 0.25 : 0 }, k = this.open;
    const at = (v) => { const w = Q.rot(q, v); return P.p.map((x, i) => x + w[i]); }, back = Q.rot(q, [0, 0, 1]), glow = 0.85 + Math.sin(t * 43) * 0.08 + (this.fast ? 1.5 : 0);
    Cosmos.put('body', P.p, q, 1, { ...o, glow: 5 + glow * 5 });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) { const a = s * (i - 1) * 0.42 * k, w = Q.mul([0, 0, Math.sin(a / 2), Math.cos(a / 2)], Q.yaw(-s * (0.28 + (1 - k) * 0.5))); Cosmos.put('wing' + i, at([0, (1 - i) * 0.03, 0.4]), Q.mul(q, w), [s, 1, 1], { ...o, seed: i * 3.1 + s }); }
      const e = at([s * 0.92, -0.05, 3.0]), L = 0.4 + glow * 0.9; Cosmos.light(e, 0.6 + glow * 0.25, [0.25, 0.7, 1.5].map((x) => x * glow)); Cosmos.light(e.map((x, i) => x + back[i] * L * 0.85), 0.24, [0.35, 1.1, 2.6].map((x) => x * (0.4 + glow * 0.5)), 0, back.map((x) => x * L));
    }
  },
  foe(e, t) {
    if (e.trail) this.streak(e, t);
    const S = e.kind === 'whale' ? 1.7 : 1.4, q = this.turnTo(Math.atan2(-e.f[0], -e.f[2]), Math.asin(clamp(e.f[1], -1, 1)), e.roll), big = e.kind === 'whale', at = (v) => { const w = Q.rot(q, v.map((x) => x * S)); return e.p.map((x, i) => x + w[i]); }, back = Q.rot(q, [0, 0, 1]);
    Cosmos.put(e.kind, e.p, q, S, { seed: e.seed, flash: e.flash > 0 ? 0.55 : 0 });
    for (const s of [-1, 1]) { const o = at(big ? [s * 0.95, 0, 5.7] : [s * 0.45, 0, 2.5]), L = (big ? 3.4 : 2.0) + Math.sin(t * 37 + e.seed) * 0.2; Cosmos.light(o, big ? 2.6 : 1.3, [2.2, 0.8, 0.22]); Cosmos.light(o.map((x, i) => x + back[i] * L * 0.8), big ? 0.75 : 0.32, [4.5, 1.7, 0.5], 0, back.map((x) => x * L)); }
    if (!big) Cosmos.light(at([0, 0.1, -1.8]), 0.8, [0.6, 0.05, 0.02]);
  },

  // 翼の先から引く、白い筋。どちらへ曲がったかが見える
  streak(e, t) {
    const L = e.trail; if (!(t - e.mark < 0.07)) { const r = V.norm(V.cross(e.f, [0, 1, 0])), k = Math.cos(e.roll) * 3.2, h = -Math.sin(e.roll) * 3.2; L.push([-1, 1].map((s) => e.p.map((x, i) => x + r[i] * k * s + (i === 1 ? h * s : 0)))); e.mark = t; if (L.length > 17) L.shift(); }
    const m = e.six ? [0.30, 0.95, 1.25] : [0.42, 0.46, 0.56]; for (let i = 1; i < L.length; i++) for (const s of [0, 1]) { const a = L[i - 1][s], b = L[i][s], k = i / L.length; Cosmos.light(a.map((x, j) => (x + b[j]) / 2), 0.13, m.map((x) => x * k * k), 0, b.map((x, j) => (x - a[j]) / 2)); }
  },

  // ---- 画面の数字 ----
  near: 0.2, words: { jump: '宙返り', eye: '操縦席', arrive: '宇宙へ上がれ。' },
  hold: (eye) => eye,
  count() { return `あと<b>${this.left}</b>機`; },
  gauge() { return clamp(1 - this.loopCool / (SPACE.loop + SPACE.loopWait), 0, 1); },
  tips() {
    return this.tail ? (Touch.on ? '<b>後ろにつかれた！</b>「宙返り」で振り切れ' : '<b>後ろにつかれた！</b>スペースで宙返りして振り切れ')
      : this.six && Game.kills < 6 ? '<b>後ろを取った！</b>食いついたまま撃て。背後から落とすと得点2倍'
      : this.tip > 9 && this.tip < 60 && Game.kills < 10 && this.loopCool <= 0 && !this.target && this.foes.some((e) => e.kind !== 'whale' && V.len(e.p.map((x, i) => x - Player.p[i])) < CHASE.swing) ? (Touch.on ? '<b>回りこめ！</b>「宙返り」で、敵の後ろへ出る' : '<b>回りこめ！</b>スペースの宙返りで、敵の後ろへ出る')
      : this.tip < 9 && Game.kills < 3 ? (Touch.on ? '<b>宇宙</b>左のスティックで向きを変え、「ビーム」を押し続けて撃つ' : '<b>宇宙</b>マウスか矢印キーで向きを変え、クリックか E で撃つ。Shift で加速') : '';
  },
  hud() {
    const G = Game, P = Player, set = (id, v) => { if (G['_' + id] !== v) { G['_' + id] = v; $(id).innerHTML = v; return true; } };
    set('lv', Game.label()); set('left', this.count()); set('hpn', Math.ceil(G.hp)); set('score', `★<b>${Game.score}</b>`);
    for (const id of ['hp', 'lag']) $(id).style.transform = `scaleX(${G.hp / 100})`;
    const low = G.hp <= 30; $('life').classList.toggle('mid', G.hp <= 60 && !low); $('life').classList.toggle('low', low); $('danger').hidden = !low;
    $('ebar').style.transform = `scaleX(${this.energy / 100})`; $('en').classList.toggle('low', this.energy < 12);
    $('spd').textContent = (this.speed * 3.6).toFixed(0); $('kills').textContent = Game.kills;
    // 照準とロックオンの枠
    const d = this.dir(P.yaw, P.pitch), a = G.toScreen(P.p.map((x, i) => x + d[i] * 260)), T = this.target, s = T && G.toScreen(T.p), L = $('lock');
    $('reticle').style.opacity = 1; $('reticle').classList.remove('hot'); $('reticle').style.transform = a ? `translate(${a.x / 2 * innerWidth}px, ${-a.y / 2 * innerHeight}px)` : ''; $('ring').style.strokeDashoffset = 100 - this.gauge() * 100; $('reticle').classList.remove('full');
    if (L.hidden = !s) G.locked = null; else {
      L.style.transform = `translate(${(s.x + 1) / 2 * innerWidth}px, ${(1 - s.y) / 2 * innerHeight}px)`; L.style.setProperty('--s', Math.max(38, T.r * 2.4 / s.z / G.cam.ty * innerHeight / 2) + 'px');
      L.classList.toggle('six', this === Space && !!T.six);
      if (G.locked !== T) { G.locked = T; L.firstElementChild.getAnimations().forEach((x) => { x.cancel(); x.play(); }); }
    }
    // 画面の外の敵は、弧で向きを知らせる。赤は向かって来る敵、水色は追える敵
    const arcs = $('behind').children, R = Math.min(innerWidth, innerHeight) * 0.38, c = G.cam;
    const out = this.foes.map((e) => { const w = e.p.map((x, i) => x - c.eye[i]), q = G.toScreen(e.p); return { on: q && Math.abs(q.x) < 0.95 && Math.abs(q.y) < 0.95, a: Math.atan2(V.dot(w, c.right), V.dot(w, c.up)), d: V.len(w), tail: e === this.tail, prey: this === Space && e.state !== 'attack' && e.state !== 'tail' && e.state !== 'form' }; }).filter((o) => !o.on && !G.dead).sort((x, y) => x.d - y.d);
    for (let i = 0; i < 4; i++) { const o = out[i], el = arcs[i]; el.style.display = o ? 'block' : 'none'; if (!o) continue; el.style.transform = `rotate(${o.a}rad) translateY(${-R}px)`; el.style.opacity = clamp(1.05 - o.d / 420, 0.3, 1).toFixed(2); el.classList.toggle('close', o.tail); el.classList.toggle('prey', !!o.prey); }
    arcs[4].hidden = !this.tail || G.dead;
    const tip = G.dead || this.clear ? '' : this.tips();
    $('guide').hidden = !tip; if (tip && set('guide', tip)) G.replay($('guide')); if (!tip) G._guide = '';
    $('tunnel').style.opacity = Game.calm ? clamp((Math.abs(this.spin) - 1) * 0.35, 0, 0.45) : 0;
  },
};
const KIND_COLOR = { dart: VIOLET, ace: CRIMSON, whale: [0.30, 0.42, 0.50] };
