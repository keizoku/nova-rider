'use strict';
// 夜の町の呼び笛。見つかると、見張りが「ピピーーッ」と笛を吹き、まわりの兵と応援が大勢集まってくる（js/town.js への追加）
//   笛をくわえてから鳴るまでに、わずかな間がある。その間に当てれば、吹かせずに済む
//   集まった兵は、笛が鳴った時に主人公のいた所へ走り、手分けして探す。姿を隠せば、しばらくして引き上げる
//   大勢いても、同時に撃ってくるのは数人だけ
const PIP = { wind: 0.55, len: 1.25, reach: 30, wait: 15, run: 3.7, near: 7, far: 17, most: 8 };

// 笛の音。中で玉が転がる、ふるえた高い音に、息の音を混ぜる。near は近さ（0〜1）、pan は左右
Sound.pip = function (near = 1, pan = 0, beats = [[0, 0.13], [0.19, 0.85]]) {
  if (!this.ctx) return;
  const c = this.ctx, t0 = c.currentTime + 0.01, out = c.createGain(), far = c.createBiquadFilter(), side = c.createStereoPanner ? c.createStereoPanner() : c.createGain(), key = 0.96 + Math.random() * 0.08;
  if (side.pan) side.pan.value = clamp(pan, -1, 1); far.type = 'lowpass'; far.frequency.value = 2200 + near * 4200; out.gain.value = 0.07 + near * 0.23; out.connect(far); far.connect(side); side.connect(this.out);
  for (const [wait, k] of [[0.16, 0.30], [0.37, 0.14]]) { const d = c.createDelay(1), g = c.createGain(); d.delayTime.value = wait; g.gain.value = k * (1.3 - near * 0.6); far.connect(d); d.connect(g); g.connect(this.out); }      // 家なみに返る、こだま
  for (const [at, len] of beats) {
    const t = t0 + at, end = t + len, g = c.createGain(), roll = c.createOscillator(), deep = c.createGain(), beat = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + 0.018); g.gain.setValueAtTime(1, end - 0.05); g.gain.exponentialRampToValueAtTime(0.001, end + 0.03); g.connect(out);
    const body = c.createGain(); body.gain.value = 0.72; body.connect(g); roll.type = 'triangle'; roll.frequency.setValueAtTime(30, t); roll.frequency.linearRampToValueAtTime(44, t + Math.min(0.2, len)); deep.gain.value = 95; beat.gain.value = 0.28; roll.connect(deep); roll.connect(beat); beat.connect(body.gain);
    for (const [f, v] of [[2080, 0.62], [2490, 0.42], [4160, 0.07]]) { const o = c.createOscillator(), w = c.createGain(); w.gain.value = v; deep.connect(o.frequency); o.frequency.setValueAtTime(f * key * 0.86, t); o.frequency.linearRampToValueAtTime(f * key, t + 0.045); o.connect(w); w.connect(body); o.start(t); o.stop(end + 0.05); }
    const s = c.createBufferSource(), b = c.createBiquadFilter(), n = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = 2900; b.Q.value = 1.2; n.gain.value = 0.28; s.connect(b); b.connect(n); n.connect(body); s.start(t, Math.random()); s.stop(end + 0.05); roll.start(t); roll.stop(end + 0.05);
  }
};

const TownOld = { begin: Town.begin, step: Town.step, tips: Town.tips, drawTown: Town.drawTown };
Object.assign(Town, {
  begin() { Object.assign(this, { blower: null, pipT: 0, raid: false, sent: 0, waves: [], replies: [], turn: 0 }); TownOld.begin.call(this); },
  step(dt, c) { TownOld.step.call(this, dt, c); this.chase(dt); },
  room4() { return 2 + Math.min(2, Game.wave >> 2); },      // 一度に来る応援の人数
  // 同時に追ってくる人数の上限。近い兵から順に、あいている分だけ選ぶ
  crowd4() { return 4 + Math.min(3, Game.wave >> 2); },
  // もう大勢に追われている時は、遠くの兵までは加わらない（撃たれた兵と、すぐそばの兵は別）
  rouse(e) { if (e.state !== 'fight' && !(e.flash > 0) && this.foes.filter((o) => o.state === 'fight').length >= this.crowd4() && Math.hypot(e.p[0] - Player.p[0], e.p[2] - Player.p[2]) > 4) { e.note = Math.min(e.note, 0.7); return; } Spy.rouse.call(this, e); },
  spare() { return Math.max(0, this.crowd4() - this.foes.filter((e) => e.state === 'fight' || e.call).length); },
  enlist(list) { const P = Player.p, l = (e) => (e.rein ? -99 : 0) + Math.hypot(e.p[0] - P[0], e.p[2] - P[2]); return list.filter((e) => e.state === 'fight' || e.call).sort((a, b) => l(a) - l(b)).slice(0, this.crowd4()).concat(list.filter((e) => e.state !== 'fight' && !e.call).sort((a, b) => l(a) - l(b)).slice(0, this.spare())); },
  chase(dt) {
    const P = Player, G = Game; this.pipT -= dt; for (const w of this.waves) w.t += dt; this.waves = this.waves.filter((w) => w.t < 1.1);
    for (const r of this.replies) if ((r.t -= dt) <= 0 && !r.done) { r.done = true; Sound.pip(r.near, r.pan, [[0, 0.45]]); } this.replies = this.replies.filter((r) => !r.done);
    if (G.dead || this.clear) { if (this.blower) this.blower.blow = 0; this.blower = null; return; }
    const F = this.foes.filter((e) => e.state === 'fight' && !(e.hold > 0)), b = this.blower;
    if (b) {
      if (b.hp <= 0 || !this.foes.includes(b) || !b.blown && b.stun > 0) { if (!b.blown) { G.score += 200; G.sfx('笛を止めた!!', 1.3); this.pipT = 6; } b.blow = 0; this.blower = null; }
      else { b.blow -= dt; if (!b.blown && b.blow <= PIP.len) { b.blown = true; this.blast(b); } if (b.blow <= 0) this.blower = null; }
    } else if (this.pipT <= 0) {
      const e = F.filter((e) => e.lostT < 0.3 && e.kind === 'ward' && e.windup <= 0).sort((x, y) => V.len(minus(x.p, P.p)) - V.len(minus(y.p, P.p)))[0];
      if (e) { this.pipT = PIP.wait; this.blower = e; e.blow = PIP.wind + PIP.len; e.blown = false; e.windup = 0; }
    }
    // 引き上げる。応援は、主人公から見えない所まで離れたら、いなくなる
    for (const e of this.foes) if (e.call && e.state !== 'fight' && !e.hunt) e.call = false;
    if (this.raid && !F.length && this.hot <= 0 && !this.watchedBy() && !this.foes.some((e) => e.call)) { this.raid = false; G.score += 300; G.sfx('追っ手をまいた!!', 1.3); }
    if (!this.raid) this.foes = this.foes.filter((e) => !(e.rein && e.state !== 'fight' && !e.hunt && Math.hypot(e.p[0] - P.p[0], e.p[2] - P.p[2]) > 15 && !Depot.sees(P.p, e.p, this.y + 1.6, 1.6)));
  },
  // 地面で、p にいちばん近いマス。屋根の上にいても、その下へ兵を集められる
  street(p) { const S = Depot.spots; let b = S[0], m = 1e9; const [i, k] = Depot.cellOf(p); for (const c of S) { const l = Math.hypot(c[0] - i, c[1] - k); if (l < m) { m = l; b = c; } } return b; },
  heard(p) { const w = minus(p, Player.p), l = Math.hypot(w[0], w[2]) || 1, y = Player.yaw; return { near: clamp(1.1 - l / 45, 0.12, 1), pan: clamp((w[0] * Math.cos(y) - w[2] * Math.sin(y)) / l, -1, 1) * 0.8 }; },
  // 笛が鳴った。まわりの兵が走りだし、見えない所から応援が来る
  blast(b) {
    const P = Player, h = this.heard(b.p), c0 = this.street(P.p), D0 = Depot.field(c0), W = DEPOT.W, steps = (c) => D0[c[1] * W + c[0]]; Sound.pip(h.near, h.pan); Game.sfx('ピピーーッ!!', 1.6); this.waves.push({ e: b, t: 0 }); this.raid = true;
    const have = this.foes.filter((e) => e.rein).length, want = Math.min(this.room4() - have, PIP.most - this.sent, this.spare());
    const S = Depot.spots.filter((c) => steps(c) >= PIP.near && steps(c) <= PIP.far && !Depot.sees(P.p, Depot.at(...c), this.y + 1.6, 1.7)); for (let i = 0; i < want && S.length; i++) {
      const [c] = S.splice(Math.random() * S.length | 0, 1), p = Depot.at(...c), e = this.send(Depot.rooms.find((o) => o.r && c[1] >= o.k0 && c[1] <= o.k1) || Depot.rooms[1], 'ward'); e.p = [p[0], 0, p[2]]; e.rein = true; e.hold = Math.random() * 1.6; this.sent++; const q = this.heard(p); if (i < 2) this.replies.push({ t: 1.3 + i * 0.7 + Math.random() * 0.4, near: q.near * 0.45, pan: q.pan });
    }
    // 手分けして探す。半分は主人公のいた所へ、残りはそのまわりへ
    const near = Depot.spots.filter((c) => steps(c) >= 0 && steps(c) < 5); let n = 0; for (const e of this.enlist(this.foes.filter((e) => e !== b && e.state !== 'fight' && (e.rein || Math.hypot(e.p[0] - P.p[0], e.p[2] - P.p[2]) <= PIP.reach)))) { const c = n++ % 2 ? near[Math.random() * near.length | 0] || c0 : c0; e.call = true; e.wait = 0; e.pause = 0.15 + Math.random() * 0.5; e.heard = Game.time; e.hunt = { p: Depot.at(...c), D: c === c0 ? D0 : Depot.field(c), t: 3 + Math.random() * 3 }; }
  },
  calm(e, ...a) { const r = Spy.calm.call(this, e, ...a); if (e.call && e.hunt && r[0]) r[1] = PIP.run + Math.min(0.8, Game.wave * 0.1); return r; },
  think(e, dt) {
    if (e.blow > 0 && !(e.hold > 0) && e.stun <= 0) {      // 立ち止まって、笛を吹く
      const w = minus(Player.p, e.p), a = Math.atan2(-w[0], -w[2]) - e.yaw; e.t += dt; e.flash -= dt; e.stun -= dt; e.last = Player.p.slice(); e.lostT = 0; e.cool = Math.max(e.cool, 0.6); e.yaw += clamp(Math.atan2(Math.sin(a), Math.cos(a)), -7 * dt, 7 * dt); e.v = [0, 0, 0]; e.sp = damp(e.sp || 0, 0, 8, dt); Gait.step(e.gait || (e.gait = {}), e.p[0], -e.p[2], 0, 0, e.yaw, dt, { wide: 0.12 }); return;
    }
    // 撃つのは順番に。初めのうちは1人ずつ、間もあける
    const n = Game.wave; if (this.raid && e.state === 'fight' && e.windup <= 0 && e.cool < 0.2 && (Game.time < (this.turn || 0) || this.foes.filter((o) => o !== e && o.state === 'fight' && o.windup > 0).length >= 1 + ((n + 2) >> 2))) e.cool = 0.2 + Math.random() * 0.4;
    const w0 = e.windup; Spy.think.call(this, e, dt); if (this.raid && w0 <= 0 && e.windup > 0 && !(e.shots % 3)) this.turn = Game.time + Math.max(0.15, 1.3 - n * 0.16);
  },
  drawTown(t, spots, eye) {
    TownOld.drawTown.call(this, t, spots, eye); const X = Cosmos, r = Game.cam.right, u = Game.cam.up; for (const w of this.waves) { const m = plus(w.e.p, [0, 1.62, 0]); for (const d of [0, 0.22, 0.44]) { const k = (w.t - d) / 0.6; if (k <= 0 || k >= 1) continue; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, q = 0.25 + k * 1.5; X.light(m.map((x, j) => x + (r[j] * Math.cos(a) + u[j] * Math.sin(a)) * q), 0.03, [3.4, 2.5, 0.9].map((x) => x * (1 - k)), 0, r.map((x, j) => (-x * Math.sin(a) + u[j] * Math.cos(a)) * q * 0.14)); } } }
  },
  tips() {
    if (!this.box && !this.can?.[0] && this.blower && !this.blower.blown) return '<b>笛を吹かれる！</b>仲間を呼ばれるぞ'; if (this.raid && !this.box) return this.foes.some((e) => e.state === 'fight') ? '<b>笛で敵が集まってくる！</b>走って角を曲がり、姿を消せ' : '<b>追っ手が探している</b>暗がりか屋根の上で、やり過ごせ'; return TownOld.tips.call(this);
  },
});
