'use strict';
// 夜の町の見回りロボット。いつも2〜3機が、町の空をゆっくり回っている。光の輪に入ると気づかれる（js/whistle.js への追加）
//   気づくか、笛が鳴ると、屋根を越えて主人公を追い、居場所を兵に知らせ続ける。見失えば、しばらく探してから見回りに戻る
//   撃ってはこない。銃で撃ち落とすか、姿を隠せば、しばらく探してから帰る
//   目は暗い所に弱い。暗がりで止まっていれば、近くに来ないかぎり見つからない
const EYE = { hp: 2, see: 15, cone: 0.95, close: 3.0, keep: 5.5, speed: 5.4, lose: 3.0, seek: 8, tell: 0.7, calm: 2.3, look: 11, beam: 0.42 };
Object.assign(SHAPES, {
  // 丸い胴に、大きな一つ目と、3本の浮き輪。前は -Z
  eyeBot() {
    const S = new Shape(), B = [0.085, 0.095, 0.11]; S.tower(0, 0, [[-0.26, 0.05], [-0.22, 0.17], [-0.10, 0.29], [0.02, 0.33], [0.13, 0.28], [0.22, 0.15], [0.25, 0.04]], B, STEELM, 24); S.tower(0, 0, [[-0.02, 0.335], [0.0, 0.36], [0.05, 0.36], [0.07, 0.335]], GUNMETAL, STEELM, 24);
    S.tube([0, -0.03, -0.24], [0, -0.05, -0.40], 0.17, 0.14, GUNMETAL, STEELM, 18); S.slab(0, -0.052, -0.412, 0.085, 0.085, 0.010, [1, 0.16, 0.06], LAMP(4)); for (const a of [0, 1]) S.slab(0, -0.052, -0.408, a ? 0.110 : 0.055, a ? 0.055 : 0.110, 0.010, [1, 0.16, 0.06], LAMP(4));
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 1.047, d = [Math.sin(a), 0, -Math.cos(a)], at = (r, y) => [d[0] * r, y, d[2] * r]; S.tube(at(0.28, 0.03), at(0.56, 0.08), 0.035, 0.028, STEEL, STEELM, 8); const c = at(0.70, 0.08), n = 12; for (let j = 0; j < n; j++) { const p = (q) => [c[0] + Math.cos(q / n * 6.283) * 0.17, c[1], c[2] + Math.sin(q / n * 6.283) * 0.17]; S.tube(p(j), p(j + 1), 0.028, 0.028, B, STEELM, 6); } S.slab(c[0], c[1] - 0.02, c[2], 0.05, 0.03, 0.05, [0.3, 0.7, 1.0], LAMP(1.4)); }
    S.tube([0.10, 0.20, 0.08], [0.13, 0.52, 0.12], 0.010, 0.006, STEEL, METAL, 6); S.slab(0.13, 0.53, 0.12, 0.018, 0.018, 0.018, [1, 0.12, 0.05], LAMP(4)); return S;
  },
});
// ロボットのつぶやき。「むにゃむにゃ…」と、口を閉じた低い声が、意味の分からない言葉をつぶやき続ける
//   near は近さ（0〜1）、pan は左右、hot は追っている時（早口で、少し高く、せきたてる）。返り値は、つぶやきの長さ（秒）
Sound.mutter = function (near = 1, pan = 0, hot = false, key = 1) {
  if (!this.ctx) return 1;
  const c = this.ctx, t0 = c.currentTime + 0.02, out = c.createGain(), far = c.createBiquadFilter(), side = c.createStereoPanner ? c.createStereoPanner() : c.createGain(), beat = hot ? 0.115 : 0.165, pairs = hot ? 5 : 3 + (Math.random() * 3 | 0);
  if (side.pan) side.pan.value = clamp(pan, -1, 1); far.type = 'lowpass'; far.frequency.value = 700 + near * 3000; out.gain.value = near * near * (hot ? 1.8 : 1.5); out.connect(far); far.connect(side); side.connect(this.out);
  for (const [wait, k] of [[0.13, 0.32], [0.29, 0.20], [0.53, 0.10]]) { const d = c.createDelay(1), g = c.createGain(); d.delayTime.value = wait; g.gain.value = k; far.connect(d); d.connect(g); g.connect(this.out); }      // 路地にこもる響き
  // 口の形。[長さ, 声の大きさ, 低いひびき, 中のひびき, 高いひびき]
  const seq = []; for (let i = 0; i < pairs; i++) { const v = 0.85 + Math.random() * 0.3; seq.push([0.55, 0.30, 250, 900, 2200], [0.75 * v, 0.85, 330, 1050, 2150], [0.40, 0.32, 260, 1500, 2400], [0.30, 0.75, 310, 2100, 2750], [1.05 * v, 1.0, 690 + Math.random() * 90, 1330, 2500]); if (!hot && Math.random() < 0.25) seq.push([0.6, 0.02, 300, 1000, 2200]); }
  const total = seq.reduce((a, s) => a + s[0] * beat, 0), end = t0 + total, mix = c.createGain(), voice = c.createGain(), ring = c.createGain(), wob = c.createOscillator(), dep = c.createGain(); mix.gain.value = 0.0001; mix.connect(out);
  ring.gain.value = 0.68; wob.type = 'sine'; wob.frequency.value = hot ? 47 : 31; dep.gain.value = 0.32; wob.connect(dep); dep.connect(ring.gain); ring.connect(mix);      // 機械らしい、ざらついたふるえ
  const F = [[7, 1.0], [9, 0.62], [9, 0.22]].map(([q, v]) => { const b = c.createBiquadFilter(), g = c.createGain(); b.type = 'bandpass'; b.Q.value = q; g.gain.value = v * 1.9; voice.connect(b); b.connect(g); g.connect(ring); return b; });
  const base = (hot ? 122 : 92) * key, O = [[1, 0.6, 'sawtooth'], [1.013, 0.45, 'sawtooth'], [0.5, 0.35, 'square']].map(([m, v, type]) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; g.gain.value = v; o.connect(g); g.connect(voice); return [o, m]; }); let t = t0, n = 0;
  for (const [len, vol, ...f] of seq) { const l = len * beat, at = t + Math.min(0.035, l * 0.5); mix.gain.linearRampToValueAtTime(Math.max(0.001, vol), at); F.forEach((b, i) => b.frequency.linearRampToValueAtTime(f[i], at)); if (n++ % 5 === 0) { const p = base * (0.92 + Math.random() * 0.2 + (hot ? n * 0.006 : 0)); for (const [o, m] of O) o.frequency.linearRampToValueAtTime(p * m, at); } t += l; mix.gain.setValueAtTime(Math.max(0.001, vol), Math.max(at, t - 0.004)); F.forEach((b, i) => b.frequency.setValueAtTime(f[i], Math.max(at, t - 0.004))); }
  mix.gain.linearRampToValueAtTime(0.0001, end + 0.07); for (const [o, m] of O) { o.frequency.setValueAtTime(base * m, t0); o.start(t0); o.stop(end + 0.1); } wob.start(t0); wob.stop(end + 0.1); return total;
};
const EyeOld = { begin: Town.begin, blast: Town.blast, chase: Town.chase, aim: Town.aim, mid: Town.mid, fly: Town.fly, tips: Town.tips, drawTown: Town.drawTown };
Object.assign(Town, {
  begin() { Object.assign(this, { eyes: [], due: [], built: 0 }); EyeOld.begin.call(this); for (let i = 0; i < this.many(); i++) { const p = Depot.at(...this.street([i % 2 ? 7 : -7, 0, -2 * (15 + i * 13)])); this.eyes.push({ ...this.drone([p[0], 6, p[2]]), mode: 'patrol', slot: i }); this.built++; } },
  many() { return Game.wave > 3 ? 3 : 2; },
  drone(p) { return { kind: 'eye', eye: true, hp: EYE.hp + (Game.wave >> 2), size: 1, p, v: [0, 0, 0], yaw: Math.random() * 6.28, last: Player.p.slice(), note: 0, lostT: 0, tellT: 0, flash: 0, seed: Math.random() * 9 }; },
  // 見回りの行き先。1機ずつ受け持つ通りがあり、主人公に通りすぎられたら、前の方へ移る
  beat4(e) {
    const P = Player.p, n = this.many(), end = -2 * (Depot.L - 4); if (e.post === undefined) e.post = e.p[2]; if (e.post > P[2] + 13) { const front = Math.min(P[2], ...this.eyes.filter((o) => o !== e && o.mode === 'patrol' && o.post !== undefined).map((o) => o.post)); e.post = Math.max(end, Math.min(front, P[2] - 12) - 22 + n * 2); }
    e.side = -(e.side || (e.slot % 2 ? 1 : -1)); const g = Depot.at(...this.street([e.side * (4 + Math.random() * 8), 0, clamp(e.post + (Math.random() - 0.5) * 16, end, -4)])); e.goal = g; e.turnT = 9;
  },
  blast(b) {
    EyeOld.blast.call(this, b); const want = Math.min(this.many() - this.eyes.length - this.due.length, this.many() * 2 - this.built); for (let i = 0; i < want; i++) { this.built++; this.due.push(0.9 + i * 2.2 + Math.random() * 0.5); }
    for (const e of this.eyes) { e.last = Player.p.slice(); if (e.mode !== 'lock') this.search(e); }
  },
  chase(dt) { EyeOld.chase.call(this, dt); this.robots(dt); },
  // ロボットが追っている間は、まだ逃げ切れていない
  watchedBy() { return this.due.length > 0 || this.eyes.some((e) => e.mode === 'lock' || e.mode === 'search'); },
  search(e) { e.mode = 'search'; e.t = EYE.seek + Math.min(4, Game.wave * 0.4); e.turnT = 0; e.goal = e.last.slice(); },
  robots(dt) {
    const P = Player, G = Game, n = G.wave;
    this.due = this.due.map((t) => t - dt).filter((t) => { if (t > 0) return true; let p = null; for (let q = 0; q < 24; q++) { const a = Math.random() * 6.283, r = 17 + Math.random() * 6, c = [P.p[0] + Math.cos(a) * r, 0, P.p[2] + Math.sin(a) * r]; p = [clamp(c[0], -Depot.side, Depot.side), 9, clamp(c[2], -2 * (Depot.L - 3), -4)]; if (Math.hypot(p[0] - P.p[0], p[2] - P.p[2]) > 15) break; } const e = { ...this.drone(p), slot: this.built }; this.search(e); this.eyes.push(e); return false; });
    // 飛んでくる間は、兵が見ている所へまっすぐ向かう
    const told = this.foes.some((e) => e.state === 'fight' && e.lostT < 1 && !(e.hold > 0));
    let hum = 0; for (const e of this.eyes) {
      if (e.mode === 'search' && !e.near && (told || !e.once)) { e.once = told; e.last = P.p.slice(); }
      e.flash -= dt; const w = minus(P.p, e.p), l = Math.hypot(w[0], w[2]), to = Math.atan2(-w[0], -w[2]), turn = Math.atan2(Math.sin(to - e.yaw), Math.cos(to - e.yaw)), dark = this.light < 1 - HUSH.dark, still = this.speed < 0.6 && !this.air;
      const calm = e.mode === 'patrol', open = !G.dead && !this.clear && !this.box && !this.duct && l < (calm ? EYE.look : EYE.see) && (Math.abs(turn) < (calm ? EYE.beam : EYE.cone) || calm && l < 1.6) && Depot.sees(e.p, P.p, e.p[1], this.y + (this.hide ? 0.8 : 1.4)), sees = open && (l < EYE.close || !(dark && still)); e.sees = sees;
      if (calm) {
        // ゆっくり回り、光の輪に入った者に気づく。暗がりで止まるか、人ごみにまぎれていれば、見過ごす
        if (!e.goal || (e.turnT -= dt) <= 0 || Math.hypot(e.goal[0] - e.p[0], e.goal[2] - e.p[2]) < 1.4 || e.post > P.p[2] + 13) this.beat4(e);
        const hide = this.mix ? 0.25 : 1; e.note = sees ? Math.min(1, e.note + dt * hide * (dark ? 0.55 : 1.0 + Math.min(0.5, n * 0.05)) * (l < 5 ? 1.5 : 1)) : Math.max(0, e.note - dt * 0.5); if (e.note > 0.25 && !e.asked) { e.asked = true; const h = this.heard(e.p); Sound.tone(0.05 + h.near * 0.07, 420, 520, 0.16, 'triangle'); } if (e.note <= 0) e.asked = false;
        if (e.note > 0.25) e.goal = plus(e.p, V.norm([w[0], 0, w[2]]), Math.min(l, 3));
        if (e.note >= 1) { e.mode = 'lock'; e.lostT = e.tellT = 0; e.last = P.p.slice(); if (this.hot <= 0 && !this.foes.some((o) => o.state === 'fight')) { this.spotted++; G.harm += 12; this.silent = false; } this.hot = Math.max(this.hot, 3.5); Sound.tone(0.12, 330, 495, 0.22, 'triangle'); Sound.tone(0.08, 165, 248, 0.26, 'triangle'); G.sfx('ロボットに見つかった!!', 1.3); }
      } else if (e.mode === 'lock') {
        e.goal = plus(P.p, V.norm([-w[0], 0, -w[2]]), EYE.keep); if (sees) { e.lostT = 0; e.last = P.p.slice(); } else { e.lostT += dt; const back = minus(e.p, e.last), m = Math.hypot(back[0], back[2]) || 1; e.goal = [e.last[0] + back[0] / m * 5, 0, e.last[2] + back[2] / m * 5]; if (e.lostT > EYE.lose) { this.search(e); G.sfx('ロボットが見失った', 1.05); } }
        if ((e.tellT -= dt) <= 0 && sees) { e.tellT = EYE.tell; this.tell(e); }
      } else if (e.mode === 'search') {
        e.note = sees ? Math.min(1, e.note + dt * (dark ? 0.9 : 1.7)) : Math.max(0, e.note - dt * 0.6); if (e.note >= 1) { e.mode = 'lock'; e.lostT = e.tellT = 0; e.last = P.p.slice(); this.hot = Math.max(this.hot, 3.5); const h = this.heard(e.p); Sound.tone(0.05 + h.near * 0.08, 330, 495, 0.22, 'triangle'); Sound.tone(0.04 + h.near * 0.05, 165, 248, 0.26, 'triangle'); }
        else { if (!(e.note > 0.2)) e.t -= dt; if ((e.turnT -= dt) <= 0 || Math.hypot(e.goal[0] - e.p[0], e.goal[2] - e.p[2]) < 1.5 && e.t < EYE.seek - 2) { e.turnT = 2.4; const a = Math.random() * 6.283, r = 5 + Math.random() * 6; if (e.near) e.goal = [clamp(e.last[0] + Math.cos(a) * r, -Depot.side, Depot.side), 0, clamp(e.last[2] + Math.sin(a) * r, -2 * (Depot.L - 3), -4)]; } if (Math.hypot(e.last[0] - e.p[0], e.last[2] - e.p[2]) < 7) e.near = true; if (!e.near) { e.goal = e.last; e.t = Math.max(e.t, EYE.seek - 1); } if (e.t <= 0) { e.mode = 'patrol'; e.note = 0; e.near = false; e.post = undefined; e.goal = e.p.slice(); } }
      }
      if (G.dead || this.clear) e.mode = 'home';
      // 飛ぶ。行く手の屋根より高く上がってから越える
      const home = e.mode === 'home', d = home ? [e.p[0] < 0 ? -1 : 1, 0, 0.3] : minus(e.goal, e.p), far = home ? 9 : Math.hypot(d[0], d[2]), u = V.norm([d[0], 0, d[2]]); let roof = 0; for (const s of [0, 0.7, 1.6, 2.6, 3.8]) roof = Math.max(roof, ((q) => q === 9 ? 8 : q)(Depot.over(plus(e.p, u, Math.min(s, far))))); const ht = home ? 16 : Math.max(roof + 1.1, calm ? 4.2 : 0, this.y + 2.7) + Math.sin(G.time * 1.9 + e.seed) * 0.12, max = EYE.speed + Math.min(1.4, n * 0.15), sp = home ? 7 : Math.min(calm ? (far > 18 ? 4.2 : EYE.calm + Math.min(0.8, n * 0.08)) : max, far * 1.8);
      let want = u.map((x) => x * sp); const wall = Depot.over(plus(e.p, u, 0.9)); if (wall > e.p[1] - 0.45 && (wall > 9 || e.p[1] < 8.8)) want = [0, 0, 0]; for (const o of this.eyes) if (o !== e) { const q = minus(e.p, o.p), m = Math.hypot(q[0], q[2]); if (m < 3.5) want = plus(want, V.norm([q[0] || 0.1, 0, q[2]]), 2.5); }
      e.v = [damp(e.v[0], want[0], 3.2, dt), damp(e.v[1], clamp((ht - e.p[1]) * 2.6, -3.5, 5.5), 6, dt), damp(e.v[2], want[2], 3.2, dt)]; e.p = plus(e.p, e.v, dt); const sweep = Math.sin(G.time * 1.6 + e.seed) * 1.0, ty = e.mode === 'lock' || e.note > 0.2 ? to : far > 1.5 ? Math.atan2(-u[0], -u[2]) + sweep * (calm ? 0.55 : 0.8) : e.yaw + sweep; e.yaw += clamp(Math.atan2(Math.sin(ty - e.yaw), Math.cos(ty - e.yaw)), -3.2 * dt, 3.2 * dt); hum = Math.max(hum, 1 - l / 20);
      if (!home && (e.sayT = (e.sayT ?? Math.random() * 0.4) - dt) <= 0) { const near = clamp(1.12 - V.len(w) / 24, 0, 1), hot = e.mode === 'lock'; e.sayT = near > 0.05 ? Sound.mutter(near, this.heard(e.p).pan, hot, 0.9 + (e.seed % 1) * 0.25) + (hot ? 0.10 : calm ? 1.4 + Math.random() * 1.8 : 0.35 + Math.random() * 0.5) : 0.4; }
    }
    this.eyes = this.eyes.filter((e) => e.hp > 0 && !(e.mode === 'home' && e.p[1] > 14)); if (hum > 0 && (this.humT = (this.humT || 0) - dt) <= 0) { this.humT = 0.34; Sound.tone(0.035 * hum, 62, 58, 0.42, 'triangle'); }
  },
  // 居場所を知らせる。追っている兵は見失わず、近くの兵も走ってくる
  tell(b) {
    const P = Player, c = this.street(P.p), D = Depot.field(c), p = Depot.at(...c); this.hot = Math.max(this.hot, 3.5); this.raid = true;
    for (const e of this.enlist(this.foes.filter((e) => !(e.hold > 0) && e.hp > 0 && Math.hypot(e.p[0] - P.p[0], e.p[2] - P.p[2]) <= 19))) { if (e.state === 'fight') { if (e.lostT > 0) { e.last = p.slice(); e.lastD = D; e.lostT = Math.min(e.lostT, 0.4); } } else { e.call = true; e.wait = 0; if (!e.hunt) e.pause = 0.2; e.heard = Game.time; e.hunt = { p: p.slice(), D, t: 2.5 + Math.random() * 2 }; } }
  },
  mid(e) { return e.eye ? e.p.slice() : EyeOld.mid.call(this, e); },
  aim() {
    EyeOld.aim.call(this); if (!this.armed || !this.eyes.length) return; const P = Player.p, d = this.dir(Player.yaw), T = this.target, off = (e) => { const w = minus(e.p, P), l = Math.hypot(w[0], w[2]); return Math.acos(clamp((w[0] * d[0] + w[2] * d[2]) / (l || 1), -1, 1)) + l * 0.006; }; let best = T, m = T && T.kind ? off(T) + 0.04 : Touch.on ? 0.55 : 0.40;
    for (const e of this.eyes) { const w = minus(e.p, P), l = Math.hypot(w[0], w[2]); if (l > 26 || l < 0.5 || e.mode === 'home') continue; const a = off(e) - (e === this.lastEye ? 0.06 : 0); if (a < m && Depot.sees(P, e.p, P[1] + 1.55, e.p[1])) { m = a; best = e; } } this.target = best; this.lastEye = best && best.eye ? best : null;
  },
  fly(dt) {
    // 弾が1こまで進む間に、ロボットのそばを通るか
    for (const b of this.bolts) { if (!b.mine || b.t > 50) continue; const s = V.len(b.v) * dt, u = V.norm(b.v); for (const e of this.eyes) { const w = minus(e.p, b.p), k = clamp(V.dot(w, u), 0, s); if (e.hp > 0 && V.len(minus(w, u.map((x) => x * k))) < 0.55) { b.t = 99; this.strike(e); break; } } } EyeOld.fly.call(this, dt);
  },
  strike(e) {
    e.hp--; e.flash = 0.1; e.v = plus(e.v, V.norm(minus(e.p, Player.p)), 2.5); this.spark(e.p, 8, 5); Sound.clank(); if (e.mode !== 'home') { e.mode = 'lock'; e.lostT = 0; e.last = Player.p.slice(); } if (e.hp > 0) return;
    Game.score += 250; Game.kills++; this.boom(e.p.slice(), 1.1); this.spark(e.p, 24, 8); this.flare = { p: e.p.slice(), t: Game.time }; Sound.explode(0.45); Game.addShake(0.25); Game.sfx('撃ち落とした!!', 1.4);
  },
  drawTown(t, spots, eye) {
    EyeOld.drawTown.call(this, t, spots, eye); this.drawEyes(t, spots, eye);
  },
  drawEyes(t, spots, eye) {
    const X = Cosmos, P = Player; this.eyes.forEach((e, i) => {
      if (V.len(minus(e.p, eye)) > 60) return; const hot = e.mode === 'lock', c = hot ? [1, 0.22, 0.10] : e.note > 0.1 ? [1, 0.62, 0.15] : [0.55, 0.80, 1], down = hot && e.sees ? Math.atan2(e.p[1] - this.y - 1, Math.max(1, Math.hypot(P.p[0] - e.p[0], P.p[2] - e.p[2]))) : 0.62, q = Space.turnTo(e.yaw, -down * 0.45, clamp(e.v[0] * Math.cos(e.yaw) - e.v[2] * Math.sin(e.yaw), -5, 5) * -0.05), d = Q.rot(Space.turnTo(e.yaw, -down, 0), [0, 0, -1]), tip = plus(e.p, Q.rot(q, [0, -0.06, -0.56]));
      Depot.put('eyeBot', e.p, q, 1.25, { glow: 1, flash: e.flash > 0 ? 0.6 : 0 }); X.light(tip, 0.34, c.map((x) => x * 2.4)); let L = 1; while (L < 13 && Depot.over(plus(tip, d, L)) < tip[1] + d[1] * L) L += 0.5; if (i < 3) spots.push({ p: tip, r: 17, c: c.map((x) => x * 26), dir: d, cut: 0.90 }); for (let k = 1; k < 9; k++) { const s = L * k / 9; X.light(plus(tip, d, s), 0.22 + s * 0.17, c.map((x) => x * 0.030 * (1.15 - k / 9)), 0, d.map((x) => x * L / 9)); }
      for (let k = 0; k < 3; k++) { const a = k * 2.094 + 1.047; X.light(plus(e.p, Q.rot(q, [Math.sin(a) * 0.875, 0.04, -Math.cos(a) * 0.875])), 0.13, [0.25, 0.65, 1.1]); }
    });
  },
  tips() {
    if (!this.blower?.blow || this.blower.blown) { const near = this.eyes.filter((e) => e.mode === 'lock'); if (near.length && !this.box) return near.some((e) => e.sees) ? '<b>見回りロボットに追われている！</b>撃ち落とすか、建物のかげへ逃げこめ' : '<b>ロボットの目から外れた</b>そのまま、暗がりで止まれ'; if (this.eyes.some((e) => e.mode === 'search') && !this.box && !this.foes.some((e) => e.state === 'fight')) return '<b>ロボットが探している</b>暗がりで止まれば、見つからない'; if (!this.box && !this.hot && this.eyes.some((e) => e.mode === 'patrol' && Math.hypot(e.p[0] - Player.p[0], e.p[2] - Player.p[2]) < 12)) return this.eyes.some((e) => e.mode === 'patrol' && e.note > 0.2) ? '<b>ロボットがこちらを見ている！</b>光の外へ出ろ' : '<b>空の見回りだ</b>光の輪に入るな。暗がりで止まって、やり過ごせ'; } return EyeOld.tips.call(this);
  },
});
