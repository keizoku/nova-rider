'use strict';
// 森の道をふさぐ巨大な倒木と、向こうから突っこんでくる敵（js/speeder.js と js/grove.js への追加）
//   倒木は、地面に横たわる物（over）は上を越え、宙にかかる物（under）は下をくぐる。道の左右へ長く、横からは回りこめない
//   置き場所は面ごとに決まっている。木の幹は、横たわる向きと傾きを、その場の地面に合わせる
const FALLEN = { first: 330, gap: 300, half: 80, over: 2.5, under: 3.3, clear: 2.75, call: 92, head: { first: 13, gap: 15, far: 215, v: 34 } };
const Fallen = {
  list: [],
  plot() {
    const S = Speeder, R = makeRng(211 + Game.stage * 17 + (Game.short ? 5 : 0)); this.list = []; this.passed = 0; let i = Math.floor(R() * 2);
    for (let d = FALLEN.first + R() * 60; d < S.goalD - 260; d += FALLEN.gap + R() * 110 - Math.min(80, Game.wave * 12), i++) {
      const high = i % 2 === 1, r = high ? FALLEN.under : FALLEN.over; let best = null;
      // まわりの地面が、なるべく平らな所と向きをえらぶ
      for (let k = 0; k < 24; k++) {
        const q = d + (k % 8) * 8 - 28, x = S.trail(q), z = -q, h = Math.atan2(S.trail(q + 5) - S.trail(q - 5), 10), a = -h + (Math.floor(k / 8) - 1) * 0.24, c = Math.cos(a), s = -Math.sin(a), g = (u) => landAt(x + c * u, z + s * u); let n = 0, m = 0, sl = 0, sq = 0; for (let u = -24; u <= 24; u += 4) { m += g(u); sl += g(u) * u; sq += u * u; n++; } m /= n; sl /= sq; let bad = 0; for (let u = -24; u <= 24; u += 3) bad = Math.max(bad, Math.abs(g(u) - m - sl * u)); bad += Math.abs(sl) * 4;
        if (!best || bad < best.bad) best = { bad, d: q, x, z, a, sl, m };
      }
      const t = { ...best, high, r, s: R(), done: false }; t.y = high ? 0 : t.m + r * 0.70; if (high) { t.sl *= 0.9; let top = -1e9; for (let u = -14; u <= 14; u += 2) for (const o of [-3, 0, 3]) top = Math.max(top, landAt(t.x + Math.cos(t.a) * u - Math.sin(t.a) * o, t.z - Math.sin(t.a) * u - Math.cos(t.a) * o) - t.sl * u); t.y = top + FALLEN.clear + r; }
      this.list.push(t);
    }
  },
  // p が幹のどこにいるか。along 幹にそった位置、off 幹からの水平のずれ（道の先が正）、y その所の幹の高さ
  at(t, x, z) { const c = Math.cos(t.a), s = -Math.sin(t.a), dx = x - t.x, dz = z - t.z, along = dx * c + dz * s; return { along, off: dx * s - dz * c, y: t.y + t.sl * along }; },
  // 幹のまわりには、木を立てない。手前は、見て動けるだけ空ける
  bare(x, z, r) { for (const t of this.list) { if (Math.abs(z - t.z) > 90) continue; const q = this.at(t, x, z); if (Math.abs(q.along) < FALLEN.half && Math.abs(q.off) < t.r + r + 1.2) return true; if (Math.abs(q.along) < 9 + r && q.off > -34 && q.off < 22) return true; } return false; },
  // 前にある、いちばん近い倒木までの距離。f は進む向き
  next(p, f, m) { let best = null; for (const t of this.list) { const q = this.at(t, p[0], p[2]), k = f[0] * Math.sin(-t.a) - f[2] * Math.cos(t.a); if (Math.abs(q.along) > FALLEN.half || k < 0.25) continue; const d = -q.off / k; if (d > -6 && d < m && (!best || d < best.d)) best = { t, d }; } return best; },
  near(d, a, b) { return this.list.some((t) => t.d > d + a && t.d < d + b); },
  step(dt) {
    const S = Speeder, P = Player, G = Game, f = S.dir(), base = landAt(P.p[0], P.p[2]), n = this.next(P.p, f, FALLEN.call);
    if (n && !n.t.told && !S.clear && !G.dead) { n.t.told = true; G.sfx(n.t.high ? 'くぐれ!!' : '跳び越えろ!!', 1.35); this.say = { high: n.t.high, t: 2.4 }; Sound.tone(0.16, n.t.high ? 660 : 440, n.t.high ? 330 : 880, 0.28, 'triangle'); }
    if (this.say && (this.say.t -= dt) < 0) this.say = null;
    for (const t of this.list) {
      const q = this.at(t, P.p[0], P.p[2]); if (Math.abs(q.along) > FALLEN.half) continue; q.y = t.high ? Math.max(q.y, base + t.r + 2.6) : Math.min(q.y, base + 4.3 - t.r); const up = P.p[1] + 0.35 - q.y, R = t.r + 0.55;      // 地面の起伏で、通れなくなる所を作らない
      if (Math.hypot(q.off, up) < R && !G.dead) {      // ぶつかった。越える側か、くぐる側へ、はじき出す
        if (S.hurtT <= 0) { S.hurt(22, P.p); S.hurtT = 0.9; S.speed *= 0.45; S.chips(P.p, 30); Sound.thud(1); Sound.snap(1); t.hit = true; }
        const w = Math.sqrt(Math.max(0, R * R - q.off * q.off)); if (t.high) { P.pitch = -0.5; P.p[1] = Math.max(base + 0.35, q.y - w - 0.35); } else { P.pitch = 0.6; P.p[1] = q.y + w - 0.35; } S.lift = P.p[1] - base;
      }
      if (!t.done && q.off > t.r + 1) { t.done = true; if (!t.hit && !G.dead && !S.clear) { this.passed++; const tight = t.high ? 1.2 - (q.y - t.r - P.p[1] - 1) : 1.4 - (up - t.r); G.score += tight > 0.4 ? 120 : 80; G.sfx(t.high ? 'くぐり抜けた!' : '跳び越えた!', 1.1); Sound.whoosh(1); } }
      // 弾は、幹で止まる
      for (const b of S.bolts) { const o = this.at(t, b.p[0], b.p[2]), e = this.at(t, b.p[0] + b.v[0] * dt, b.p[2] + b.v[2] * dt); if (o.off * e.off <= 0 && Math.abs(o.along) < FALLEN.half && Math.abs(b.p[1] - o.y) < t.r) { S.spark(b.p, 4, 7); b.t = 99; } }
    }
  },
  // 敵の高さ。幹の近くでは、上を越えるか、下をくぐる
  lift(e, f) { const n = this.next(e.p, f, 34); if (!n) return null; const q = this.at(n.t, e.p[0], e.p[2]), g = landAt(e.p[0], e.p[2]); return n.t.high ? 1.0 : q.y + n.t.r + 1.0 - g; },
  // 絵。大きな幹、折れた枝、上に生えたシダ、支えになっている岩
  draw(put, see) {
    const L = FALLEN.half; for (const t of this.list) {
      if (!see(t.x, t.z, 260, 40)) continue; const g = Math.atan(t.sl), q = Q.mul(Q.yaw(t.a), [0, 0, Math.sin((Math.PI / 2 + g) / 2), Math.cos((Math.PI / 2 + g) / 2)]), c = Math.cos(t.a), s = -Math.sin(t.a), rnd = (i) => { const h = Math.sin((i + t.s * 90) * 127.1) * 43758.5; return h - Math.floor(h); };
      put('log', [t.x, t.y, t.z], [t.r / 0.93, L * 2, t.r / 0.93], q, t.s);
      const on = (u, a, k = 1) => { const y = t.y + t.sl * u + Math.cos(a) * t.r * k, o = Math.sin(a) * t.r * k; return [t.x + c * u + s * o, y, t.z + s * u - c * o]; };
      for (let i = 0; i < 26; i++) { const u = (i / 25 - 0.5) * 74 + rnd(i) * 2, a = (rnd(i + 40) - 0.5) * 1.5, z = 0.7 + rnd(i + 80) * 0.9; put(i % 3 ? 'fern' : 'weed', on(u, a, 0.93), [z, z, z], Q.yaw(rnd(i + 9) * 6.28), rnd(i + 3)); }
      // 折れた枝。通り道の側には出さない
      for (let i = 0; i < 9; i++) { const u = (i / 8 - 0.5) * 120 + 3, a = t.high ? (rnd(i + 5) - 0.5) * 1.6 : (rnd(i + 5) < 0.5 ? -1 : 1) * (1.0 + rnd(i) * 0.5), l = Math.abs(u) < 14 && !t.high ? 0.7 : 1.6 + rnd(i + 7) * 3.4, w = 0.16 + rnd(i + 2) * 0.22; put('stick', on(u, a, 0.85), [w, l + t.r * 0.15, w], Q.mul(Q.yaw(t.a), Q.mul([Math.sin(-a / 2), 0, 0, Math.cos(-a / 2)], [0, 0, Math.sin((rnd(i + 6) - 0.5) * 0.5), 1])), rnd(i)); }
      if (t.high) for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const u = e * (21 + i * 7), x = t.x + c * u + s * (rnd(i + e) - 0.5) * 4, z = t.z + s * u - c * (rnd(i + e) - 0.5) * 4, y = landAt(x, z), H = Math.max(1.5, t.y + t.sl * u - t.r - y); put('rock', [x, y + H * 0.42, z], [2.6 + rnd(i) * 1.6, H * 0.66, 2.4 + rnd(i + 4) * 1.4], Q.yaw(rnd(i + 8) * 6), rnd(i + 1)); }
    }
  },
};
// 向こうから来る敵。2、3台が並び、撃ちながら正面からすれちがう
const Onrush = {
  wait: 0, count: 0,
  reset() { this.wait = FALLEN.head.first + Math.random() * 4; this.count = 0; this.say = 0; },
  send() {
    const S = Speeder, d0 = -Player.p[2] + FALLEN.head.far, n = Math.min(3, 1 + Math.floor((Game.wave + this.count) / 2)), x0 = S.trail(d0), yaw = Math.atan2(S.trail(d0) - S.trail(d0 - 20), 20), hp = 2 + Math.floor(Game.wave / 5); this.count++; this.say = 3;
    for (let i = 0; i < n; i++) { const lat = (i - (n - 1) / 2) * 7 + (Math.random() - 0.5) * 2, p = [x0 + lat, 0, -d0 - Math.abs(i - (n - 1) / 2) * 9]; p[1] = landAt(p[0], p[2]) + 1.7; S.foes.push({ p, v: [0, 0, 0], yaw: Math.PI - yaw, roll: 0, r: 1.8, hp, max: hp, role: 'head', t: 0, lat, off: 0, cool: 0.5 + i * 0.35, shots: 0, flash: 0, wild: 0, over: 0, seed: Math.random() * 9, lift: 1.6, up: 1.6, speed: FALLEN.head.v, nudge: 0, past: false }); }
    Game.sfx('前から来る!!', 1.3); Sound.tone(0.16, 880, 1320, 0.16, 'square'); Sound.tone(0.12, 1320, 880, 0.3, 'square');
  },
  step(dt) {
    const S = Speeder, G = Game, d = -Player.p[2]; this.say -= dt; if (G.dead || S.clear || Rear.on) return; this.wait -= dt;
    if (this.wait <= 0 && S.goalD - d > 520 && !Wild.herd.length && !Fallen.near(d, 60, 200) && !S.foes.some((e) => e.role === 'head')) { this.wait = FALLEN.head.gap + Math.random() * 6 - Math.min(4, G.wave * 0.5); this.send(); }
  },
  think(e, dt) {
    const S = Speeder, P = Player, G = Game; e.t += dt; e.cool -= dt; e.flash -= dt; const f = S.dir(), r = [Math.cos(S.yaw), 0, -Math.sin(S.yaw)], w = minus(e.p, P.p), ah = w[0] * f[0] + w[2] * f[2], sd = w[0] * r[0] + w[2] * r[2], F = S.dir(e.yaw), Rr = [Math.cos(e.yaw), 0, -Math.sin(e.yaw)];
    // 遠いうちは正面をねらい、近づくと、わきへ抜ける
    let want = e.past ? e.yaw : ah > 48 ? Math.atan2(w[0] - r[0] * e.lat * 0.55, w[2] - r[2] * e.lat * 0.55) : e.yaw, dodge = 0; if (!e.past && ah < 48 && ah > 0) { const s = w[0] * Rr[0] + w[2] * Rr[2], gap = 3.0 - Math.abs(s); if (gap > 0) dodge -= (Math.sign(s || 1) * gap * 0.10); }
    Grove.around(e.p[0] + F[0] * 18, e.p[2] + F[2] * 18, 26, (t) => { const x = t.x - e.p[0], z = t.z - e.p[2], a = x * F[0] + z * F[2], s = x * Rr[0] + z * Rr[2], g = t.r * 1.1 + 2.1 - Math.abs(s); if (a > 0 && a < 44 && g > 0) dodge += Math.sign(s || 1) * g * 0.42 * (1.15 - a / 44); });
    const dy = clamp(wrap(want + clamp(dodge, -0.8, 0.8) - e.yaw) * (1 - Math.exp(-5 * dt)), -2 * dt, 2 * dt); e.yaw += dy; e.roll = damp(e.roll, clamp(dy / dt * 0.7, -1, 1), 7, dt);
    const go = this.dirOf(e.yaw); e.v = [go[0] * e.speed, 0, go[2] * e.speed]; e.p[0] += e.v[0] * dt; e.p[2] += e.v[2] * dt; let up = e.lift; Grove.logs(e.p[0], e.p[2], 24, (g) => { if (!g.high) up = Math.max(up, 2.9); }); up = Fallen.lift(e, go) ?? up; e.up = damp(e.up, up, 4, dt); const y = landAt(e.p[0], e.p[2]) + e.up; e.v[1] = clamp((y - e.p[1]) / dt, -12, 12); e.p[1] = damp(e.p[1], y, 10, dt);
    Grove.around(e.p[0], e.p[2], 7, (t) => { const x = e.p[0] - t.x, z = e.p[2] - t.z, l = Math.hypot(x, z), R = t.r + 0.55; if (l < R) { e.p[0] = t.x + x / l * R; e.p[2] = t.z + z / l * R; } });
    // 正面から撃つ。近すぎる時と、すれちがったあとは撃たない
    if (e.cool <= 0 && ah > 42 && ah < 125 && !G.dead && !S.clear) { const v = 95, t = V.len(w) / (v + S.speed), miss = Math.max(1.3, 3.2 - G.wave * 0.16), d = V.norm(w.map((x, i) => -x + P.v[i] * t + (Math.random() - 0.5) * 2 * miss)); S.bolts.push({ p: plus(e.p, d, 2.4), v: d.map((x) => x * v), t: 0, life: 2, mine: false, damage: 5 + Math.min(3, G.wave * 0.3) }); Sound.shot(0.3); e.cool = ++e.shots % 3 ? 0.18 : Math.max(0.7, 1.3 - G.wave * 0.06); }
    // 正面衝突
    if (!e.past && Math.abs(ah) < 2.8 && Math.abs(sd) < 1.35 && Math.abs(w[1]) < 1.5 && !G.dead) { S.hurt(20, P.p); S.speed *= 0.5; S.slide = -Math.sign(sd || 1) * 9; Sound.clank(); Sound.thud(1); G.sfx('正面衝突!!', 1.3); S.down(e, 50); return; }
    if (!e.past && ah < -1) { e.past = true; Sound.whoosh(1); if (Math.abs(sd) < 4 && !G.dead && !S.clear) { G.score += 50; G.sfx('すれちがい!', 1); } }
    if (ah < -70 || e.t > 11) e.hp = -99;      // 後ろへ走り去る
  },
  dirOf(y) { return [-Math.sin(y), 0, -Math.cos(y)]; },
};
{
  const old = { plot: Speeder.plot, step: Speeder.step, reset: Speeder.reset, think: Speeder.think, tips: Speeder.tips, down: Speeder.down }, mine = (S) => S === Speeder, G0 = { tree: Grove.tree, log: Grove.log }, W = { send: Wild.send }, drive = Rear.drive, here = () => Game.scene === Speeder && Fallen.list.length;
  Speeder.plot = function () { old.plot.call(this); if (mine(this)) Fallen.plot(); };
  Speeder.reset = function (keep) { Fallen.list = []; Fallen.say = null; old.reset.call(this, keep); if (mine(this)) Onrush.reset(); };
  Speeder.step = function (dt, c) { old.step.call(this, dt, c); if (mine(this)) { Fallen.step(dt); Onrush.step(dt); } };
  Speeder.think = function (e, dt) { if (!mine(this)) return old.think.call(this, e, dt); if (e.role === 'head') return Onrush.think(e, dt); const l = Fallen.lift(e, this.dir(e.yaw)); if (l === null) return old.think.call(this, e, dt); const was = e.lift; e.lift = l; old.think.call(this, e, dt); e.lift = was; };
  Speeder.down = function (e, pt) { const head = mine(this) && e.role === 'head' && !e.past && e.hp <= 0 && e.hp > -50; old.down.call(this, e, head ? 200 : pt); if (head) Game.sfx('正面撃破!!', 1.3); };
  Speeder.tips = function () {
    if (mine(this) && Fallen.say && Fallen.passed < 4) return Fallen.say.high ? (Touch.on ? '<b>倒れた巨木だ！</b>スティックを下へ。低く飛んで、下をくぐれ' : '<b>倒れた巨木だ！</b>↓ で低く飛んで、下をくぐれ') : (Touch.on ? '<b>倒れた巨木だ！</b>スティックを上へ。高く上がって、跳び越えろ' : '<b>倒れた巨木だ！</b>↑ で高く上がって、跳び越えろ');
    if (mine(this) && Onrush.say > 0 && Onrush.count < 3 && this.foes.some((e) => e.role === 'head')) return '<b>前から敵だ！</b>すれちがう前に撃て。ぶつからないよう、横へよけろ';
    return old.tips.call(this);
  };
  Grove.tree = function (i, k) { const key = i * 100003 + k, had = this.trees.has(key); let t = G0.tree.call(this, i, k); if (!had && t && here() && Fallen.bare(t.x, t.z, t.r)) { t = null; this.trees.set(key, t); } return t; };
  Grove.log = function (i, k) { const g = G0.log.call(this, i, k); return g && here() && Fallen.list.some((t) => Math.abs(g.x - t.x) < 70 && Math.abs(g.z - t.z) < 50) ? null : g; };
  Wild.send = function () { if (Fallen.near(-Player.p[2], WILD.ahead - 45, WILD.ahead + 60) || Speeder.foes.some((e) => e.role === 'head')) { this.wait = 1; return; } W.send.call(this); };
  // 向こうから来る敵の、前照灯。霧の向こうでも見える
  const lamps = Speeder.blasts; Speeder.blasts = function () { if (mine(this)) for (const e of this.foes) if (e.role === 'head') { const F = this.dir(e.yaw), d = V.len(minus(e.p, Player.p)), k = clamp(d / 60, 0.25, 1); for (const s of [-1, 1]) Cosmos.light(plus(plus(e.p, F, 2.2), [F[2] * -0.34 * s, 0.1, F[0] * 0.34 * s]), 0.22 + d * 0.006, [9 * k, 3.2 * k, 1.4 * k]); Cosmos.light(plus(e.p, F, 2.4), 1.2 + d * 0.02, [0.8 * k, 0.16 * k, 0.05 * k]); } lamps.call(this); };
  // 後ろを向いている間の自動運転も、倒木をよける
  Rear.drive = function (S, dt) { const n = Fallen.next(Player.p, S.dir(), 62); if (!n) return drive.call(this, S, dt); drive.call(this, S, dt); this.up = n.t.high ? -0.5 : 0.62; Player.pitch = damp(Player.pitch, this.up, 9, dt); S.lift = damp(S.lift, n.t.high ? 1.0 : 5.8, 5, dt); };
}
