'use strict';
// 密林のロープ渡り。川の上に下がるつるで大きく揺れ、放して、次のつるへ飛び移りながら戦う。景色は js/jungle.js。
//   見ている方へ揺れ、見ている方へ飛ぶ。引き寄せはしない。空中でも左右に少し動けるので、狙って手を届かせる
//   いま放せば届く時は、行き先のつるが光る。届かなければ川へ落ち、体力を失って、つるから登り直す
//   川の中には、上に乗れる木も立つ。枝の上は自動で走り、端では止まる。跳べば、次の枝にも、つるにも移れる
//   勢いよくぶつかると、足で蹴り飛ばす。片手は空いているので、揺れながら撃てる
const VINE = {
  g: 24, fall: 20, rope: 14, swing: 0.98, big: 1.24,      // 揺れている時と空中の重力、握る長さ m、揺れの大きさ（ラジアン）
  reach: 1.75, reachTouch: 2.2, leap: 11.5, hop: 4.2, steer: 15,
  foot: 2.55, wide: 1.45, wideTouch: 1.95, run: 9.6, dash: 13, jump: 9.2, hopRun: 12,      // 枝の上。手から足までの高さ、乗れる幅、走る速さ、跳ぶ強さ
  fire: 0.19, bolt: 200, range: 88, size: 1.12,
};
const TRIBE = { guard: { hp: 3, r: 0.95, pt: 100 }, raider: { hp: 5, r: 1.0, pt: 150 }, drone: { hp: 4, r: 1.1, pt: 120 }, snake: { hp: 16, r: 1.9, pt: 800 } };
// 縦横の軸から向きを作る。y は手足ののびる向き、back は体の後ろ
Q.basis = (y, back) => {
  y = V.norm(y); let z = back.map((v, i) => v - y[i] * V.dot(back, y)); if (V.len(z) < 1e-3) z = V.cross(y, [1, 0, 0]); z = V.norm(z); const x = V.cross(y, z), t = x[0] + y[1] + z[2]; let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; } else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; } else if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; } else { const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; } return q;
};
const plus = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), minus = (a, b) => a.map((x, i) => x - b[i]);

const Swinger = {
  __proto__: Speeder, ground: true,
  words: { jump: '飛ぶ', eye: '乗り手', arrive: '密林へ降下。', unit: '体', body: '体力' },
  cockpit: false, wrecks: [], drops: [], fade: 0, trek: 0, vine: null, limb: null, hand: [0, 13, 0], vel: [0, 0, 0],
  flip() { this.cockpit = !this.cockpit; this.cam = null; store.set('climber', this.cockpit ? '1' : '0'); $('eye').textContent = this.cockpit ? 'うしろ' : '乗り手'; },

  reset(keep) {
    if (!keep) this.trek = 0; Jungle.clear(keep ? 3 + Game.stage : 3); const v = Jungle.vines(0).find((o) => o.main), a = 0.62;
    Object.assign(this, { limb: null, walked: 0, lift: 0, squat: 0, stride: 0, along: 0, vine: v, len: VINE.rope, hand: [v.p[0], v.p[1] - VINE.rope * Math.cos(a), v.p[2] + VINE.rope * Math.sin(a)], vel: [0, 0, 0], yaw: Jungle.yaw(0), spin: 0, roll: 0, speed: 0, energy: 100, cool: 0, stopCool: 0, burst: 0, buffer: 0, airT: 0, sink: 0, last: null, lastT: 0, hops: 0, aimed: null, sure: false, kickT: 0, recoil: 0, tuck: 0, target: null, wait: 3, tip: 0, cam: null, clear: 0, foes: [], bolts: [], bits: [], booms: [], wrecks: [], drops: [], combo: 0, comboT: 0, tail: null, alarm: 0, hurtT: 0, drawn: null, fade: 0, callT: 2, met: 0, axis: [0, 1, 0], lost: 0 });
    Object.assign(Player, { p: plus(this.hand, [0, -1, 0]), v: [0, 0, 0], yaw: this.yaw, pitch: 0 }); this.plot(); this.boss = false; this.begin();
  },
  get d() { return -this.hand[2]; },
  begin() {
    const n = Game.wave, m = Game.short ? 5 : Math.min(15, 5 + Math.floor(n * 1.3)), R = Math.random; this.line = Array.from({ length: m }, (_, i) => i < 2 && n === 1 ? 'guard' : i === 2 ? 'raider' : i === 4 ? 'drone' : ['guard', 'raider', 'raider', 'drone'][R() * 4 | 0]); this.queue = this.left = this.line.length;
  },

  update(dt) {
    const G = Game, k = (...c) => c.some((x) => keys.has(x)) ? 1 : 0, y = clamp(k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') + Touch.f, -1, 1);
    const ctl = { x: clamp(k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + Touch.r, -1, 1), fire: keys.has('Mouse') || keys.has('KeyE') || Touch.beam, boost: k('ShiftLeft', 'ShiftRight') || y > 0.6, slow: y < -0.6 };
    if (input.dashPressed) this.burst = Math.max(this.burst, 2); if (input.jumpPressed) this.buffer = 0.14; input.jumpPressed = input.dashPressed = false;
    if (G.dead) { G.deadT += dt; ctl.x = 0; ctl.fire = ctl.boost = false; this.buffer = 0; this.vine = this.limb = null; if (G.deadT > 2.1) { gameOver(); return; } }
    G.stop -= dt; dt = Math.min(dt, 0.1) * (G.dead ? 0.6 : G.stop > 0 && G.effects ? 0.25 : 1);
    const n = Math.max(1, Math.ceil(dt * 60 - 0.01)); for (let i = 0; i < n; i++) this.step(dt / n, ctl); this.look();
    G.shake = Math.max(0, G.shake - dt * 1.8); G.inv -= dt; G.beatT = G.hp > 0 && G.hp <= 30 ? (G.beatT || 0) - dt : 0; if (G.beatT < 0) { G.beatT = 1; Sound.beat(); }
    Sound.update(8 + this.speed * 2.1, 0); Music.step(); if ((this.callT -= dt) < 0 && !G.dead) { this.callT = 2.5 + Math.random() * 5; Sound.wild(Math.random() * 4 | 0, Math.random(), Math.random() * 1.6 - 0.8); }
  },

  step(dt, c) {
    const P = Player, S = VINE, G = Game, base = Jungle.yaw(this.d); G.time += dt; this.tip += dt; this.hurtT -= dt; this.buffer -= dt; this.burst -= dt; this.fade = Math.max(0, this.fade - dt * 1.6); if (this.clear) { c.x = 0; c.fire = false; this.buffer = 0; } this.lastT -= dt; this.kickT = Math.max(0, this.kickT - dt); this.recoil = Math.max(0, this.recoil - dt * 7);
    // 向き。押すのをやめると、川の流れる方へゆっくり戻る。飛んでいる間は、狙ったつるからそれないように保つ
    P.yaw -= c.x * 1.7 * dt; let off = P.yaw - base; if (!c.x && (this.vine || this.limb || this.sink > 0)) off *= Math.exp(-(Touch.on || freeLook ? 1.1 : 0.55) * dt); P.yaw = base + clamp(off, -0.72, 0.72); P.pitch = damp(clamp(P.pitch, -0.5, 0.5), 0, 1, dt);
    const H = this.dir(P.yaw), R = [Math.cos(P.yaw), 0, -Math.sin(P.yaw)], v = this.vel, h = this.hand; this.fast = (c.boost || this.burst > 0) && !G.dead;
    if (this.sink > 0) this.climb(dt);
    else if (this.vine) {
      const o = this.vine, L = this.len = damp(this.len, S.rope, 1.6, dt); v[1] -= S.g * dt; let rel = minus(h, o.p);
      // 体を振って、揺れを大きくする。左右は、揺れる面を見ている方へ回す
      const sp = V.len(v), E = sp * sp / 2 + S.g * (rel[1] + L), want = S.g * L * (1 - Math.cos(this.fast ? S.big : c.slow ? 0.45 : S.swing)); if (sp > 0.5) { const k = E < want ? (this.fast ? 12 : 8) : c.slow ? -6 : -1.2; for (let i = 0; i < 3; i++) v[i] += v[i] / sp * k * dt; } else v[2] -= 2 * dt;
      const xs = V.dot(rel, R), vs = V.dot(v, R); for (let i = 0; i < 3; i++) v[i] -= R[i] * (xs * 3.2 + vs * 2.6) * dt;
      for (let i = 0; i < 3; i++) h[i] += v[i] * dt; rel = minus(h, o.p); const l = V.len(rel), u = rel.map((x) => x / l), out = V.dot(v, u); for (let i = 0; i < 3; i++) { h[i] = o.p[i] + u[i] * L; v[i] -= u[i] * out; }
      this.axis = this.axis.map((x, i) => damp(x, -u[i], 9, dt)); this.phase = V.dot(rel, H) / L; this.going = V.dot(v, H);
      if (this.going < 0 !== this.back) { this.back = this.going < 0; Sound.creak(0.6); }
      if (this.buffer > 0) this.release(H);
    } else if (this.limb) this.walk(dt, c, H);
    else {
      this.airT += dt; v[1] -= S.fall * dt; const vs = V.dot(v, R), hs = V.dot(v, H); if (!G.dead) for (let i = 0; i < 3; i++) v[i] += R[i] * clamp(-vs * 3.4, -S.steer, S.steer) * dt + H[i] * clamp(9.5 - hs, 0, 6) * dt * 0.8;
      for (let i = 0; i < 3; i++) h[i] += v[i] * dt; const lean = V.norm([H[0] * -0.35, 1, H[2] * -0.35].map((x, i) => x + (i === 1 ? 0 : v[i] * 0.03))); this.axis = this.axis.map((x, i) => damp(x, lean[i], 5, dt)); if (!G.dead) { this.reach(); if (!this.vine) this.perch(h, v, dt); }
      if (h[1] < 1.4) this.plunge();
    }
    // 岸の巨木より外へは出ない
    { const z = h[2], u = h[0] - Jungle.cx(z), m = 15.5; if (Math.abs(u) > m) { h[0] -= u - Math.sign(u) * m; if (v[0] * u > 0) v[0] *= -0.3; } }
    P.p = plus(h, V.norm(this.axis), -1.05 * S.size); P.v = v.slice(); this.speed = V.len(v); this.trek = Math.max(this.trek, 0) + Math.max(0, -v[2] * dt); this.yaw += clamp(P.yaw - this.yaw, -3 * dt, 3 * dt); this.tuck = damp(this.tuck, this.vine ? clamp(this.phase / 0.7, -1, 1) * (this.going > 0 ? 1 : 0.3) : 0, 6, dt);

    this.aim(); this.cool -= dt; this.energy = Math.min(100, this.energy + (c.fire ? 12 : 34) * dt); if (c.fire && this.cool <= 0 && !G.dead && this.sink <= 0) { if (this.energy > 4) this.shoot(); else { this.cool = 0.5; Sound.empty(); } }
    for (const e of this.foes) this.think(e, dt); this.fly(dt); this.foes = this.foes.filter((e) => e.hp > 0);
    for (const b of this.bits) { b.t += dt; b.v[1] -= 14 * dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; } this.bits = this.bits.filter((b) => b.t < b.life).slice(-260); for (const b of this.booms) b.t += dt; this.booms = this.booms.filter((b) => b.t < b.life); for (const b of this.drops) { b.t += dt; b.v[1] -= 9 * dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; } this.drops = this.drops.filter((b) => b.t < b.life).slice(-120);
    for (const e of this.wrecks) { e.t += dt; e.a += e.w * dt; e.v[1] -= (e.kind === 'snake' ? 9 : 20) * dt; e.p = plus(e.p, e.v, dt); if (e.p[1] < 0.3 && !e.wet) { e.wet = true; if (Jungle.floor(e.p[0], e.p[2]) < 0) this.splash(e.p, e.kind === 'snake' ? 2.4 : 1); else if (e.kind === 'drone') this.boom(e.p, 1.5); } } this.wrecks = this.wrecks.filter((e) => e.t < 4 && e.p[1] > -4);
    if (G.dead) return;
    this.comboT -= dt; this.wait -= dt;
    if (!this.queue) this.begin(); if (G.wave % 3 === 0 && !this.boss && this.d > this.goalD * 0.45) { this.boss = true; this.line.unshift('snake'); this.queue++; }      // 敵は、隠れ家が近づくまで現れ続ける
    if (!this.clear && this.d < this.goalD - 130 && this.wait <= 0 && this.foes.length < Math.min(6, 2 + Math.ceil(G.wave / 2))) { this.queue--; this.wait = 1.8; this.send(this.line.shift()); }
    if (!this.clear && G.trip <= 0 && this.limb !== this.deck && this.d > this.goalD + 3 && this.sink <= 0) { const D = this.deck, h = this.hand, x = h[0] - D.a[0], z = h[2] - D.a[2]; this.vine = null; this.limb = this.lastLimb = D; this.along = clamp(x * D.dir[0] + z * D.dir[2], 1, 4); this.side = clamp(-x * D.dir[2] + z * D.dir[0], -9, 9); this.lift = D.a[1] + VINE.foot - h[1]; this.pace = 5; this.squat = 0.6; Sound.thud(0.4); }      // 行きすぎそうな時も、デッキに乗る
    if (!this.clear && G.trip <= 0 && this.limb === this.deck) this.arrive();
    if (this.clear > 0) this.land(dt);
  },

  // ---- つる ----
  release(H) {
    const v = this.vel, S = VINE, f = V.dot(v, H), add = Math.max(f, S.leap) - f; this.buffer = 0; for (const i of [0, 2]) v[i] += H[i] * (f > -2 ? add : Math.min(add, 13)); v[1] = Math.max(v[1], -1) + S.hop; this.last = this.vine; this.lastT = 0.55; this.vine.sway = 1; this.vine = null; this.airT = 0; Sound.whoosh(0.7); Sound.rustle(1.4, 0);
  },
  // ---- 枝の上 ----
  // 足が枝の上の面を通りぬける時、横のずれが小さければ乗る。少し低くても、手をかけて登る
  over(o, h) { const x = h[0] - o.a[0], z = h[2] - o.a[2], s = x * o.dir[0] + z * o.dir[2], u = -x * o.dir[2] + z * o.dir[0], w = o.wide || (Touch.on ? VINE.wideTouch : VINE.wide); return s > -0.9 && s < o.L + 0.5 && Math.abs(u) < w ? { s: clamp(s, 0.15, o.L - 0.15), y: Jungle.deck(o, s)[1], u } : null; },
  hit(o, h, vy) { const q = vy <= 0 && this.over(o, h); return q && h[1] - VINE.foot <= q.y && h[1] > q.y - 0.4 ? q : null; },
  perch(h, v) {
    for (const o of this.limbsAt(this.d, 24)) {
      const q = this.hit(o, h, v[1]); if (!q) continue; const fresh = o !== this.lastLimb, low = q.y - (h[1] - VINE.foot); this.limb = this.lastLimb = o; this.along = q.s; this.side = q.u; this.lift = low; this.squat = Math.min(1, -v[1] / 16); this.pace = clamp(V.dot(v, o.dir), 0, 15) * (low > 1 ? 0.35 : 0.9); this.last = null;
      Sound.thud(0.35 + this.squat * 0.3); Sound.rustle(1.8, 0); Game.addShake(0.10 + this.squat * 0.12); for (let i = 0; i < 9; i++) this.leaf(plus(h, [0, -VINE.foot, 0])); if (low > 1) Sound.creak(0.8);
      if (fresh && this.airT > 0.2) this.hopped(); return;
    }
  },
  walk(dt, c, H) {
    const o = this.limb, S = VINE, want = c.slow || o.goal && this.along > 2.6 ? 0 : this.fast ? S.dash : S.run, left = o.L - 0.3 - this.along; this.pace = damp(this.pace, want, 5, dt); this.pace = Math.min(this.pace, Math.max(0, left * 9)); this.along += this.pace * dt; this.side = damp(this.side, 0, 5, dt); this.lift = damp(this.lift, 0, 9, dt); this.squat = damp(this.squat, 0, 6, dt);
    const was = Math.floor(this.stride); this.stride += this.pace * dt * 0.58; if (Math.floor(this.stride) !== was && this.pace > 2) { Sound.burst(0.16, 620, 240, 0.05, 'lowpass'); if (Math.random() < 0.3) this.leaf(plus(this.hand, [0, -S.foot, 0])); }
    const p = Jungle.deck(o, this.along), R = [-o.dir[2], 0, o.dir[0]]; this.hand = [p[0] + R[0] * this.side, p[1] + S.foot - this.lift, p[2] + R[2] * this.side]; this.vel = o.dir.map((x) => x * this.pace); const k = this.pace * 0.012; this.axis = V.norm(this.axis.map((x, i) => damp(x, i === 1 ? 1 : o.dir[i] * k, 9, dt))); this.airT = 0; this.phase = this.going = 0;
    if (this.buffer > 0) { this.buffer = 0; this.vel = this.spring(H); this.limb = null; this.tuckT = 1; Sound.whoosh(0.6); Sound.rustle(1.2, 0); for (let i = 0; i < 4; i++) this.leaf(plus(this.hand, [0, -S.foot, 0])); }
  },
  spring(H) { const f = Math.max(this.pace, VINE.hopRun); return [H[0] * f, VINE.jump, H[2] * f]; },
  hopped() { this.hops++; if (this.limb) this.walked = (this.walked || 0) + 1; const p = 20 * Math.min(10, this.hops); Game.score += p; if (this.hops % 5 === 0) Game.sfx('飛び移り ' + this.hops + '連続', 1); },
  // つるの、手が届く所。届けば、握る点までの上からの長さを返す
  near(o, h, more = 0) { const r = (Touch.on ? VINE.reachTouch : VINE.reach) + more, l = o.p[1] - h[1]; return Math.hypot(h[0] - o.p[0], h[2] - o.p[2]) < r && l > 5 && l < o.L + 1.2 ? Math.min(l, o.L) : 0; },
  reach() {
    const k = Math.floor(this.d / RIVER.row); for (let n = Math.max(0, k - 1); n <= k + 2; n++) for (const o of Jungle.vines(n)) { if (o === this.last && this.lastT > 0) continue; const l = this.near(o, this.hand); if (l) { this.grab(o, l); return; } }
  },
  grab(o, l) {
    const v = this.vel, H = this.dir(Player.yaw), f = V.dot(v, H), new1 = o !== this.last, k = Math.max(f, 13); this.vine = o; this.len = Math.max(l, 7); this.vel = [H[0] * k, Math.min(0, v[1] * 0.25), H[2] * k]; this.back = false; Sound.grab(); Game.addShake(0.12);
    if (new1 && this.airT > 0.25) this.hopped(); for (let i = 0; i < 5; i++) this.leaf(this.hand);
  },
  // いま放したら、どのつるに届くか。見ている方へまっすぐ飛ぶとして、先を計算する
  look() {
    this.sure = false; this.aimed = this.mark = null; if (Game.dead || this.sink > 0) return; const S = VINE, H = this.dir(Player.yaw), h = this.hand.slice(), v = this.vel.slice(), k = Math.floor(this.d / RIVER.row), list = [k, k + 1, k + 2].flatMap((n) => n < 0 ? [] : Jungle.vines(n)).filter((o) => o !== this.vine && !(o === this.last && this.lastT > 0));
    if (this.vine) { const f = V.dot(v, H); if (f > 1) { const a = Math.max(0, S.leap - f); for (const i of [0, 2]) v[i] += H[i] * a; v[1] = Math.max(v[1], -1) + S.hop; } else { this.aimed = this.next(list, H); return; } } else if (this.limb) this.spring(H).forEach((x, i) => { v[i] = x; });
    const trees = this.limbsAt(this.d + 10, 34).filter((o) => o !== this.limb);
    const R = [H[2] * -1, 0, H[0]], dt = 0.03; for (let t = 0; t < 1.7 && h[1] > 1.4; t += dt) { v[1] -= S.fall * dt; const vs = V.dot(v, R); for (let i = 0; i < 3; i++) { v[i] -= R[i] * clamp(vs * 3.4, -S.steer, S.steer) * dt; h[i] += v[i] * dt; } const o = list.find((o) => this.near(o, [h[0], h[1] - 0.7, h[2]], -0.5)); if (o) { this.aimed = o; this.sure = true; return; }
      for (const o of trees) { const q = this.hit(o, h, v[1]); if (q && Math.abs(q.u) < (o.wide || VINE.wide) - 0.35 && q.s > 0.2 && h[1] - VINE.foot > q.y - 1.4) { this.mark = { o, s: q.s }; this.sure = true; return; } } }
    this.aimed = this.next(list, H);
  },
  next(list, H) { let b = null, m = 0.5; for (const o of list) { const w = minus(o.p, this.hand), l = Math.hypot(w[0], w[2]); if (l < 9 || l > 34) continue; const a = Math.acos(clamp((w[0] * H[0] + w[2] * H[2]) / l, -1, 1)) + Math.max(0, l - 24) * 0.05; if (a < m) { m = a; b = o; } } return b; },
  splash(p, k) { Sound.splash(k); for (let i = 0; i < 26 * k; i++) { const a = Math.random() * 6.28, s = (2 + Math.random() * 3.5) * Math.sqrt(k); this.drops.push({ p: [p[0], 0.1, p[2]], v: [Math.cos(a) * s, 4 + Math.random() * 7 * Math.sqrt(k), Math.sin(a) * s], t: 0, life: 0.7 + Math.random() * 0.6, r: 0.35 + Math.random() * 0.7, s: Math.random() }); } },
  leaf(p) { this.bits.push({ p: plus(p, [Math.random() - 0.5, Math.random() * 2, Math.random() - 0.5]), v: [Math.random() * 3 - 1.5, 1, Math.random() * 3 - 1.5].map((x, i) => x + this.vel[i] * 0.2), t: 0, life: 1.4, s: 0.18, q: Q.yaw(Math.random() * 6), hot: false }); },
  plunge() {
    if (Game.dead) { if (!this.wet) { this.wet = true; this.splash(this.hand, 1.2); } this.vel = [0, -1, 0]; return; } this.wet = false; this.splash(this.hand, 1.3); this.lost++; this.hops = 0; Game.inv = 0; this.hurt(15, this.hand); if (Game.dead) return;
    const k = Math.max(0, Math.round(this.d / RIVER.row)), t = Jungle.near(this.d, 40).filter((o) => o.run).sort((a, b) => Math.abs(-(a.a[2] + a.b[2]) / 2 - this.d) - Math.abs(-(b.a[2] + b.b[2]) / 2 - this.d))[0], o = Jungle.vines(k).find((o) => o.main) || t; this.sink = 1.5; this.sinkFrom = this.hand.slice(); this.rise = o; Game.inv = 3;
  },
  // 川から、つるをつかんで登り直す
  climb(dt) {
    const o = this.rise, was = this.sink; this.sink -= dt; const t = clamp(1 - this.sink / 1.5, 0, 1), y0 = -1.6, to = o.p ? [o.p[0], o.p[1] - 15, o.p[2]] : plus(Jungle.deck(o, o.L * 0.4), [-o.dir[2] * 1.5 * o.side * (1 - smooth(0.75, 1, t)), VINE.foot, 0]), a = smooth(0, 0.45, t), b = smooth(0.35, 1, t); this.hand = [lerp(this.sinkFrom[0], to[0], a), lerp(y0, to[1], b), lerp(this.sinkFrom[2], to[2], a)]; this.vel = [0, 0, 0]; this.axis = [0, 1, 0]; if (was > 0.95 && this.sink <= 0.95) this.splash(to, 0.8);
    if (this.sink <= 0 && !o.p) { this.sink = 0; this.limb = this.lastLimb = o; this.along = o.L * 0.4; this.side = this.lift = this.squat = 0; this.pace = 2; this.last = null; Sound.thud(0.3); } else if (this.sink <= 0) { this.sink = 0; this.vine = o; this.len = 15; const H = this.dir(Player.yaw); this.vel = H.map((x) => x * 14); this.last = null; Sound.grab(); }
  },

  // ---- 撃つ、蹴る ----
  mid(e) { return e.p; },
  aim() { const P = Player.p, d = this.dir(Player.yaw); let best = null, m = Touch.on ? 0.55 : 0.42; for (const e of this.foes) { const w = minus(e.p, P), l = V.len(w); if (l > VINE.range || l < 1.5) continue; const a = Math.acos(clamp((w[0] * d[0] + w[2] * d[2]) / (Math.hypot(w[0], w[2]) || 1), -1, 1)) + l * 0.0022 - (e === this.target ? 0.05 : 0) - (e.windup > 0 ? 0.08 : 0); if (a < m) { m = a; best = e; } } this.target = best; },
  sight() { const d = this.dir(Player.yaw), T = this.target; if (!T) return V.norm([d[0], -0.04, d[2]]); const o = this.shoulder(), t = V.len(minus(T.p, o)) / VINE.bolt; return V.norm(minus(plus(T.p, T.v, t), o)); },
  shoulder() { const A = V.norm(this.axis), R = [Math.cos(this.yaw), 0, -Math.sin(this.yaw)]; return plus(plus(Player.p, A, 0.32 * VINE.size), R, 0.19 * VINE.size); },
  shoot() { const d = this.sight(), o = plus(this.shoulder(), d, 1.05); this.cool = VINE.fire; this.energy -= 4; this.recoil = 1; this.bolts.push({ p: o, v: d.map((x) => x * VINE.bolt), t: 0, life: VINE.range / VINE.bolt, mine: true }); Sound.tone(0.075, 1300, 230, 0.11, 'square'); Sound.burst(0.1, 3000, 800, 0.06); },
  kick(e) { this.kickT = 0.4; const d = V.norm(minus(e.p, Player.p)); Sound.thud(0.9); Sound.ko(0.7); Game.addShake(0.4); Game.stop = 0.08; Game.sfx('蹴り飛ばし!!', 1.2); Game.score += 50; Game.heal(6); this.harm(e, 3, plus(d.map((x) => x * 14), this.vel, 0.6)); this.cd = 0.5; },
  harm(e, n, push) { e.hp -= n; e.flash = 0.1; if (e.hp <= 0) this.down(e, push); else if (e.kind !== 'snake') e.windup = 0; },
  down(e, push = [0, 2, 0]) {
    if (e.hp < -50) return; e.hp = -99; this.left--; Game.kills++; this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 5; Game.score += TRIBE[e.kind].pt * Math.min(5, this.combo); const near = clamp(1.2 - V.len(minus(e.p, Player.p)) / 90, 0.3, 1); Sound.ko(0.6 * near); if (e.kind === 'drone') { this.boom(e.p, 1.8); Sound.explode(0.7 * near); } this.spark(e.p, 12, 9, e.v); Game.stop = Math.max(Game.stop, 0.04); if (this.combo > 1) Game.sfx(this.combo + '体連続', Math.min(1.5, 1 + this.combo * 0.08)); if (e.kind === 'snake') { Game.sfx('大蛇を倒した!!', 1.4); Sound.hiss(1); Game.addShake(0.8); this.splash([e.p[0], 0, e.p[2] - 4], 2.5); }
    this.wrecks.push({ ...e, p: e.p.slice(), v: plus(e.v.map((x) => x * 0.4), push).map((x, i) => i === 1 ? x + 3 : x), t: 0, a: 0, w: (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 4), wet: false });
  },
  hurt(d, at) { const G = Game; if (G.dead || G.inv > 0) return; d = Math.round(d); G.hp = Math.max(0, G.hp - d); G.inv = 0.5; Sound.hurt(); G.addShake(d > 18 ? 0.8 : 0.45); G.hpMove(-d); this.spark(at, 6, 9); if (G.hp <= 0) { G.dead = true; G.deadT = 0; this.wet = false; this.sink = 0; Sound.over(); } },
  fly(dt) {
    const P = Player, close = (b, c, r) => { const w = minus(c, b.p), t = clamp(V.dot(w, b.v) / V.dot(b.v, b.v), 0, dt); return V.len(plus(w, b.v, -t)) < r; };
    for (const b of this.bolts) {
      b.t += dt; if (b.mine) { const e = this.foes.find((e) => e.hp > 0 && close(b, e.p, e.r)); if (e) { b.t = 99; this.spark(b.p, 5, 8, e.v); Sound.clank(); this.harm(e, 1, b.v.map((x) => x * 0.03)); continue; } } else if (this.sink <= 0 && close(b, P.p, 0.85)) { b.t = 99; this.hurt(b.damage, P.p); continue; }
      b.p = plus(b.p, b.v, dt); const y = Jungle.floor(b.p[0], b.p[2]); if (b.p[1] < Math.max(0, y)) { if (y < 0) for (let i = 0; i < 4; i++) this.drops.push({ p: [b.p[0], 0.1, b.p[2]], v: [Math.random() - 0.5, 3 + Math.random() * 3, Math.random() - 0.5], t: 0, life: 0.6, r: 0.3, s: Math.random() }); else this.spark(b.p, 3, 5); b.t = 99; continue; }
      for (const o of Jungle.near(-b.p[2], 14)) { const q = this.over(o, b.p); if (q && Math.abs(q.u) < o.r && b.p[1] < q.y && b.p[1] > q.y - o.r * 2) { this.chips(b.p, 3); b.t = 99; } }
      const k = Math.round(-b.p[2] / RIVER.row), o = Jungle.row(Math.max(0, k)); if (Math.hypot(b.p[0] - o.x, b.p[2] - o.z) < o.r || Math.hypot(b.p[0] - o.X, b.p[2] - o.z) < o.R) { this.chips(b.p, 3); b.t = 99; }
    } this.bolts = this.bolts.filter((b) => b.t <= b.life);
  },

  // ---- 敵 ----
  send(kind) {
    const T = TRIBE[kind], n = Game.wave, hp = T.hp + (kind === 'snake' ? n : Math.floor(n / 4)), e = { kind, hp, max: hp, r: T.r, p: [0, 0, 0], v: [0, 0, 0], yaw: this.yaw, roll: 0, t: 0, cool: 1.6 + Math.random(), windup: 0, flash: 0, seed: Math.random() * 9, shots: 0 };
    if (kind === 'guard') this.post(e); else if (kind === 'raider') { e.d = this.d - 34; e.u = (Math.random() < 0.5 ? -1 : 1) * 8; e.want = 6 + Math.random() * 10; e.spd = 14; } else if (kind === 'drone') { e.p = plus(Player.p, [Math.random() * 20 - 10, 16, -46]); e.lat = Math.random() * 12 - 6; e.off = 22 + Math.random() * 9; } else { e.state = 'rise'; e.st = 0; e.ahead = 24; e.u = 0; e.p = [Jungle.cx(-this.d - 24), -3, -this.d - 24]; e.open = 0; Game.banner('大蛇が来る!!', 'かみつく前に光る。横のつるへ飛び移れ'); Sound.hiss(1); Game.addShake(0.6); }
    this.foes.push(e);
  },
  // 見張りを、先の木の台に立たせる
  post(e) {
    const T = Jungle.near(this.d + 76, 42).filter((o) => o !== this.limb && -o.a[2] > this.d + 34 && !this.foes.some((f) => f !== e && f.limb === o)); e.limb = null;      // 枝の上で待つ兵もいる
    if (T.length && Math.random() < 0.85) { const o = T[Math.random() * T.length | 0], p = Jungle.deck(o, o.L * 0.72); Object.assign(e, { limb: o, k: -1, s: 1, base: p, windup: 0, p: plus(p, [0, 1.15, 0]), v: [0, 0, 0], cool: 0.8 + Math.random() }); return; }
    let k = Math.floor(this.d / RIVER.row) + 3 + (Math.random() * 3 | 0); while (this.foes.some((o) => o !== e && o.kind === 'guard' && o.k === k)) k++; const o = Jungle.row(k), s = -o.s; Object.assign(e, { k, s, base: [o.c + s * 15.2, 11.6 + (e.seed % 1) * 2.5, o.z + 0.4], windup: 0 }); e.p = plus(e.base, [0, 1.15, 0]); e.v = [0, 0, 0]; e.cool = 0.8 + Math.random(); },
  think(e, dt) {
    const P = Player, G = Game, n = G.wave, live = !G.dead && this.sink <= 0; e.t += dt; e.cool -= dt; e.flash -= dt; const w = minus(P.p, e.p), l = V.len(w), was = e.p.slice();
    const fire = (sp, miss, dmg) => { const t = l / sp, to = plus(P.p, [P.v[0], P.v[1] * 0.4, P.v[2]], t * 0.85), d = V.norm(minus(to, e.p).map((x) => x + (Math.random() - 0.5) * 2 * miss)); this.bolts.push({ p: plus(e.p, d, 1.2), v: d.map((x) => x * sp), t: 0, life: 90 / sp, mine: false, damage: dmg }); Sound.shot(clamp(1 - l / 90, 0.15, 0.6)); e.kickback = 1; };
    if (e.kind === 'guard') {
      e.yaw = Math.atan2(-w[0], -w[2]); if (e.p[2] > P.p[2] + 14) { this.post(e); return; }
      if (e.windup > 0) { if ((e.windup -= dt) <= 0 && live) { fire(46 + n, Math.max(0.5, 2.4 - n * 0.15), 7 + Math.min(6, n * 0.5)); if (++e.shots % Math.min(3, 1 + Math.floor(n / 3))) e.windup = 0.2; else e.cool = Math.max(1.1, 2.6 - n * 0.12); } } else if (e.cool <= 0 && l < 62 && l > 9 && live) { e.windup = 0.65; Sound.tone(0.10, 620, 1250, 0.4, 'triangle'); }
    } else if (e.kind === 'drone') {
      const f = this.dir(Jungle.yaw(this.d)), r = [-f[2], 0, f[0]], a = Math.sin(e.t * 0.8 + e.seed) * 5 + e.lat, to = plus(plus([P.p[0], 14.5 + Math.sin(e.t * 1.7 + e.seed) * 2, P.p[2]], f, e.off), r, a); e.vv = (e.vv || [0, 0, 0]).map((x, i) => damp(x, clamp((to[i] - e.p[i]) * 1.7, -24, 24), 3, dt)); e.p = plus(e.p, e.vv, dt); e.yaw = Math.atan2(-w[0], -w[2]); e.roll = damp(e.roll, clamp(V.dot(e.vv, r) * -0.04, -0.5, 0.5), 5, dt);
      if (e.windup > 0) { if ((e.windup -= dt) <= 0 && live) { fire(52, Math.max(0.6, 2.2 - n * 0.12), 5 + Math.min(5, n * 0.4)); if (++e.shots % 3) e.windup = 0.16; else e.cool = Math.max(1.4, 3 - n * 0.12) + Math.random(); } } else if (e.cool <= 0 && l < 60 && live) { e.windup = 0.55; Sound.tone(0.07, 900, 1700, 0.4, 'square'); }
    } else if (e.kind === 'raider') this.raid(e, dt, l, live); else this.serpent(e, dt, l, live);
    if (dt > 0) e.v = e.p.map((x, i) => (x - was[i]) / dt); if (V.len(e.v) > 60) e.v = [0, 0, 0];
    // 勢いよくぶつかれば、蹴り飛ばす
    this.cd = (this.cd || 0) - dt / Math.max(1, this.foes.length); if (live && e.hp > 0 && e.kind !== 'snake' && l < 2.5 && this.cd <= 0 && !(e.lunge > 0) && this.speed > 6) this.kick(e);
  },
  // つるを渡って追ってくる兵。横に並ぶと、刀で斬りかかる
  raid(e, dt, l, live) {
    const P = Player, n = Game.wave, S = RIVER.row, me = P.p[0] - Jungle.cx(P.p[2]), ah = e.d - this.d;
    if (e.lunge > 0) { e.lunge -= dt; const t = 1 - e.lunge / 0.55; e.p = [0, 1, 2].map((i) => lerp(e.from[i], e.to[i], t) + (i === 1 ? Math.sin(t * Math.PI) * 1.4 : 0)); if (live && !e.struck && l < 1.9) { e.struck = true; this.hurt(12 + Math.min(8, n), P.p); Sound.burst(0.5, 4200, 1200, 0.15); this.vel[0] += Math.sign(P.p[0] - e.p[0]) * 4; } e.d = -e.p[2]; e.u = e.p[0] - Jungle.cx(e.p[2]); if (e.lunge <= 0) { e.cool = Math.max(2, 4.2 - n * 0.15); e.mix = 0.7; e.land = e.p.slice(); } return; }
    if (ah < -60 || ah > 70) e.d = this.d - 32;
    if (e.t > 9) { e.t = 0; e.want = e.want > 4 ? 0.5 : 7 + Math.random() * 12; e.u2 = clamp(Math.round(Math.random() * 2 - 1) * 8.2, -9, 9); } if (e.want < 4) e.u2 = clamp(me + (e.u > me ? 5.2 : -5.2), -12, 12);
    e.spd = damp(e.spd, clamp(12 + (e.want - ah) * 1.1, 4, 27), 3, dt); e.d += e.spd * dt; e.u += clamp(((e.u2 ?? e.u) - e.u), -5, 5) * dt; const k = Math.round(e.d / S), f = e.d / S - k, o = Jungle.row(Math.max(0, k)), z = -e.d, x = Jungle.cx(z) + e.u, L = 14, top = Jungle.bough(o, clamp(e.u, -13, 13)) - 0.35, on = Math.abs(f) < 0.34, gy = (q) => top - Math.sqrt(L * L - (q * S) ** 2);
    let y = on ? gy(f) : (() => { const t = f > 0 ? (f - 0.34) / 0.32 : (f + 0.66) / 0.32; return gy(0.34) + 4 * 1.7 * t * (1 - t); })(); e.rope = on ? [Jungle.cx(o.z) + e.u, top, o.z] : null; e.f = f; const p = [x, y - 1.15, z]; if (e.mix > 0) { e.mix -= dt; const m = smooth(0, 0.7, e.mix); e.p = p.map((q, i) => lerp(q, e.land[i], m)); } else e.p = p; e.yaw = damp(e.yaw, l < 14 ? Math.atan2(-(P.p[0] - e.p[0]), -(P.p[2] - e.p[2])) : Jungle.yaw(e.d), 6, dt);
    if (e.windup > 0) { if ((e.windup -= dt) <= 0 && live && l < 13) { e.lunge = 0.55; e.struck = false; e.from = e.p.slice(); e.to = plus(P.p, [P.v[0] * 0.5, 0, P.v[2] * 0.62]); const q = V.norm(minus(e.to, e.from)); e.to = plus(e.to, q, 1.5); Sound.whoosh(0.9); } } else if (e.cool <= 0 && l < 10.5 && live) { e.windup = 0.6; Sound.tone(0.14, 1500, 2300, 0.35, 'sawtooth'); } else if (e.cool <= 0 && l > 16 && l < 45 && ah > 6 && live) { e.cool = Math.max(1.4, 2.8 - n * 0.1); const d = V.norm(minus(plus(P.p, P.v, l / 48 * 0.8), e.p).map((x) => x + Math.random() * 2.4 - 1.2)); this.bolts.push({ p: plus(e.p, d, 1.2), v: d.map((x) => x * 48), t: 0, life: 1.6, mine: false, damage: 6 }); Sound.shot(0.3); }
  },
  // 大蛇。川の中を先回りし、首をもたげて、かみつく
  serpent(e, dt, l, live) {
    const P = Player, n = Game.wave, d = this.d; e.st += dt; const go = (s) => { e.state = s; e.st = 0; }, bd = d + 19, bx = Jungle.cx(-bd); e.bu = damp(e.bu ?? 0, Math.sin(e.t * 0.5) * 5, 1, dt); e.base = [bx + e.bu, -1.5, -bd - 3];
    const rest = [bx + e.bu * 0.6 + Math.sin(e.t * 1.3) * 2.6, 13.5 + Math.sin(e.t * 1.9) * 1.4, -bd + 3 + Math.sin(e.t * 0.9) * 1.5]; let rate = 3.2, to = rest;
    if (e.state === 'rise') { if (e.st > 1.6) go('rest'); rate = 1.6; } else if (e.state === 'rest') { if (e.cool <= 0 && e.st > 1.2 && live) { go('aim'); Sound.hiss(0.9); } } else if (e.state === 'aim') { to = plus(rest, [0, 2.2, -3.2]); if (e.st < 0.7) e.goal = plus(P.p, [P.v[0] * 0.55, 0, P.v[2] * 0.6]); if (e.st > 0.95) { go('bite'); e.from = e.p.slice(); e.struck = false; Sound.whoosh(1); Sound.thud(0.5); } } else if (e.state === 'bite') { const t = Math.min(1, e.st / 0.42), k = t * t * (3 - 2 * t); e.p = e.from.map((x, i) => lerp(x, e.goal[i], k)); if (live && !e.struck && V.len(minus(P.p, e.p)) < 2.2) { e.struck = true; this.hurt(15 + Math.min(12, n), P.p); this.vel[1] -= 3; } if (e.st > 0.55) { go('back'); if (!e.struck && live) { Game.score += 100; Game.sfx('かわした!', 1.1); } } } else if (e.state === 'back') { rate = 2.2; if (e.st > 1.2) { go('rest'); e.cool = Math.max(1.2, 2.6 - n * 0.08); } }
    if (e.state !== 'bite') { if (V.len(minus(e.p, to)) > 60) e.p = to.slice(); const lead = [P.v[0] * 0, 0, 0]; e.p = e.p.map((x, i) => damp(x, to[i] + lead[i], rate, dt)); }
    e.windup = e.state === 'aim' ? 1 : 0; e.open = damp(e.open, e.state === 'aim' ? 0.75 : e.state === 'bite' ? 1 : 0.08 + 0.06 * Math.sin(e.t * 3), 9, dt); const w = minus(e.state === 'bite' ? e.goal : P.p, e.p); if (V.len(w) > 1.5) { const y = Math.atan2(-w[0], -w[2]); e.yaw += clamp(Math.atan2(Math.sin(y - e.yaw), Math.cos(y - e.yaw)), -4 * dt, 4 * dt); e.tilt = damp(e.tilt || 0, clamp(Math.asin(clamp(w[1] / V.len(w), -1, 1)), -0.9, 0.6), 6, dt); }
  },

  // ---- 描く ----
  // 人の形。骨盤の位置と向きから、手足の関節を求めて並べる。手と足の行き先は、手は世界の点、足は体から見た点
  figure(n, p, q, o, look) {
    const s = VINE.size * (o.size || 1), at = (v) => plus(p, Q.rot(q, v.map((x) => x * s))), way = (v) => Q.rot(q, v), J = o.to || Jungle, back = way([0, 0, 1]);
    const joint = (a, b, l1, l2, hint) => { l1 *= s; l2 *= s; let w = minus(b, a), l = V.len(w) || 1e-3; const u = w.map((x) => x / l); l = clamp(l, Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.004); const c = (l1 * l1 + l * l - l2 * l2) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)); let k = minus(hint, u.map((x) => x * V.dot(hint, u))); k = V.norm(k); const m = plus(plus(a, u, c), k, h); return [m, plus(a, u, l)]; };
    const has = (k) => Body.has(n + k), tw = o.twist || 0, qc = tw ? Q.mul(q, Q.yaw(tw)) : q, qh = tw ? Q.mul(q, Q.yaw(-tw * 0.6)) : q, wide = DRESS[n]?.f ? 0.156 : has('Hip') ? 0.174 : 0.185;      // twist は、走る時の胸と腰のねじれ
    J.put(n + 'Torso', p, qc, s, look); if (has('Hip')) J.put(n + 'Hip', p, qh, s, look); if (!o.noHead) { const h = at([0, 0.60, 0.0]), hq = Q.mul(q, Space.turnTo(o.headYaw || 0, o.headPitch || 0, 0)); J.put(n + 'Head', h, hq, s, look); if (has('Tail')) { const z = Q.rot(hq, [0, 0, 1]), y = [0, 1, 0]; J.put(n + 'Tail', plus(h, Q.rot(hq, [0, 0.180 * s, 0.112 * s])), Q.mul(Q.basis(V.norm(plus(plus(y, Q.rot(hq, [0, 1, 0]), 0.5), z, o.stream || 0)), z), Space.turnTo(0, 0, o.sway || 0)), s, look); } }
    const arm = (sd, to, hint) => { const a = plus(p, Q.rot(qc, [sd * wide * s, 0.455 * s, 0.01 * s])), [m, e] = joint(a, to, 0.30, 0.30, way(hint || [sd * 0.5, -0.6, 0.6])); J.put(n + 'Arm', a, Q.basis(minus(m, a), back), s, look); J.put(n + (sd < 0 && has('ForeL') ? 'ForeL' : 'Fore'), m, Q.basis(minus(e, m), back), s, look); return e; };
    const leg = (sd, v) => { const a = plus(p, Q.rot(qh, [sd * 0.092 * s, -0.03 * s, 0])), [m, e] = joint(a, at(v), 0.43, 0.43, way(o.knee ? [sd, 0.3, -0.05] : [sd * 0.12, 0.12, -1])); const t = minus(m, a), f = minus(e, m); J.put(n + (sd < 0 && has('ThighL') ? 'ThighL' : 'Thigh'), a, Q.basis(t, back), s, look); J.put(n + 'Shin', m, Q.basis(f, plus(back, V.norm(t), -0.5)), s, look);
      if (has('Foot')) { const d = V.norm(f), dn = -d[1], k = o.ride || o.knee ? 0 : soft(0.35, 0.80, dn) * 0.86, y = o.ride ? V.norm(plus(d, [0, -1, 0], 1.6)) : V.norm([d[0] * (1 - k), d[1] * (1 - k) - k, d[2] * (1 - k)]); J.put(n + 'Foot', e, Q.basis(y, plus(back, y, -V.dot(back, y))), s, look); } };      // 足首。足が下にある時は、足の裏を地面に合わせる
    if (o.L) arm(-1, o.L, o.hintL); if (o.R) arm(1, o.R, o.hintR); if (!o.noLegs) { leg(-1, o.legL); leg(1, o.legR); }
    if (o.gun) { const a = at([0.185, 0.455, 0]), d = o.gun; J.put('gunArm', a, Space.turnTo(Math.atan2(-d[0], -d[2]), Math.asin(clamp(d[1], -1, 1)) + (o.kick || 0) * 0.22, 0), s, { ...look, glow: 1 + (o.kick || 0) * 6 }); } return at;
  },
  rope(a, b, r = 0.044, tail = 0) { const w = minus(b, a), l = V.len(w), q = Q.up(w); Jungle.put('vine', a, q, [r, l + tail, r], { seed: a[0] }); Jungle.put('tuft', plus(a, w, (l + tail) / l), q, 1.1, { seed: a[2] }); },

  draw() {
    const P = Player, G = Game, t = G.time, dt = clamp(t - (this.drawn ?? t), 0, 0.1); this.drawn = t; if (!Jungle.ready) Jungle.init(); const X = Cosmos; X.begin(); Jungle.items.length = 0;
    const inside = this.cockpit && !G.dead, wide = innerWidth / innerHeight, tall = wide < 0.8, base = Jungle.yaw(this.d), wy = lerp(base, P.yaw, 0.62), c = this.cam || (this.cam = { yaw: wy, p: P.p.slice(), fov: 0, back: inside ? 0 : 1 }), A = V.norm(this.axis);
    c.yaw = damp(c.yaw, wy, 7, dt); c.p = c.p.map((x, i) => damp(x, P.p[i] + P.v[i] * (i === 1 ? 0.02 : 0.05), i === 1 ? 6.5 : 11, dt)); c.fov = damp(c.fov, clamp((this.speed - 12) / 12, -0.3, 1), 3, dt); c.back = damp(c.back, inside ? 0 : 1, 9, dt);
    const sh = G.effects && !G.calm ? G.shake * G.shake : 0, pitch = lerp(P.pitch * 0.5 - 0.02, -0.10 + P.pitch * 0.35, c.back) + Math.sin(t * 57) * sh * 0.03, yaw = c.yaw + Math.cos(t * 49) * sh * 0.03, r1 = [Math.cos(yaw), 0, -Math.sin(yaw)], lean = G.calm ? 0 : clamp(-V.dot(A, r1), -0.6, 0.6) * (inside ? 0.45 : 0.22);
    const fwd = this.dir(yaw, pitch), u0 = V.cross(r1, fwd), cl = Math.cos(lean), sl = Math.sin(lean), right = r1.map((x, i) => x * cl + u0[i] * sl), up = u0.map((x, i) => x * cl - r1[i] * sl), far = (tall ? 8.2 : 6.1) + c.fov * 0.5, head = plus(P.p, A, 0.50 * VINE.size), eye = [0, 1, 2].map((i) => lerp(head[i], c.p[i], c.back) - fwd[i] * far * c.back + (i === 1 ? lerp(0.16, 1.35, c.back) : 0) + r1[i] * 0.75 * c.back * (tall ? 0.4 : 1)); eye[1] = Math.max(eye[1], Math.max(0, Jungle.floor(eye[0], eye[2])) + 0.7);
    const fov = ((tall ? 84 : 66) + c.fov * (G.calm ? 4 : 10)) * Math.PI / 180; G.cam = { eye, right, up, fwd, ty: Math.tan(fov / 2), tx: Math.tan(fov / 2) * wide };
    // つる。握っているつるは手まで張り、放したつるは揺れもどる
    const k0 = Math.floor(this.d / RIVER.row); for (let k = Math.max(0, k0 - 1); k <= k0 + (Touch.on ? 5 : 7); k++) for (const o of Jungle.vines(k)) {
      if (o === this.vine) { this.rope(o.p, this.hand, 0.044, Math.max(1.5, o.L - this.len)); continue; } if (this.sink > 0 && o === this.rise) { this.rope(o.p, [o.p[0], Math.max(0.2, o.p[1] - 26), o.p[2]]); continue; } o.sway = Math.max(0, o.sway - dt * 0.35); const w = o.sway * o.sway * 0.45, a = Math.sin(t * 1.3 + o.s * 9) * 0.02 - Math.sin((1 - o.sway) * 9) * w, b = Math.sin(t * 0.9 + o.s * 5) * 0.02; this.rope(o.p, plus(o.p, V.norm([b, -1, a]), o.L));
      if (o === this.aimed && !G.dead) { const y = clamp(this.hand[1] - 1, o.p[1] - o.L + 1, o.p[1] - 8), q = [o.p[0], y, o.p[2]], g = this.sure ? [0.4, 2.2, 0.7] : [0.5, 0.42, 0.16]; X.light(q, this.sure ? 0.16 : 0.10, g, 0, [0, this.sure ? 4.5 : 3, 0]); if (this.sure) X.light(q, 2.4 + Math.sin(t * 12) * 0.3, [0.05, 0.34, 0.10]); }
    }
    if (this.mark && !G.dead) for (let i = -2; i < 3; i++) { const q = Jungle.deck(this.mark.o, clamp(this.mark.s + i * 0.7, 0, this.mark.o.L)); X.light(plus(q, [0, 0.12, 0]), 0.13, [0.4, 2.2, 0.7], 0, plus([0, 0, 0], this.mark.o.dir, 0.3)); if (!i) X.light(plus(q, [0, 0.4, 0]), 1.7 + Math.sin(t * 12) * 0.25, [0.05, 0.34, 0.10]); }      // 降りられる枝
    for (let k = Math.max(0, k0 - 1); k <= k0 + 5; k++) { const o = Jungle.row(k); for (let i = 0; i < 4; i++) { const w = (o.w * 17 + i * 0.618) % 1, u = -12 + i * 7.5 + w * 3; Jungle.put('bloom', [o.c + u, Jungle.bough(o, u) + (i & 1 ? 0.45 : -0.5), o.z + (i & 1 ? -0.2 : -0.6)], Space.turnTo(w * 6, i & 1 ? 0 : -1.4, 0), 1.0 + w * 0.7, { seed: w }); } }
    // 主人公
    const blink = G.inv > 0 && this.sink <= 0 && Math.sin(t * 50) > 0.2 ? 0.16 : 0, look = { flash: blink, seed: 5 }, dead = G.dead ? G.deadT * 3 : 0, q0 = Q.mul(Q.up(A), Space.turnTo(this.yaw, 0, 0)), T = this.tuck, air = this.vine || this.limb || this.sink > 0 ? 0 : 1; this.airK = damp(this.airK || 0, air, 9, dt); const kk = smooth(0, 0.12, this.kickT) * (this.kickT > 0 ? 1 : 0), pitchB = this.vine ? T * 0.42 : -0.28 * this.airK, q = Q.mul(q0, Space.turnTo(0, pitchB + dead, 0)), pelvis = plus(P.p, Q.rot(q, [0, -0.34 * VINE.size, 0]));
    this.footK = damp(this.footK || 0, this.limb ? 1 : 0, 14, dt); const run = Math.sin(this.airT * 7), sw = this.airK, mix = (a, b, k) => a.map((x, i) => lerp(x, b[i], k)), hang = (s) => [s * 0.10, -0.74 + 0.10 * s * 0.5 + Math.max(0, T) * 0.12, lerp(0.34, -0.52, (T + 1) / 2) + s * 0.10], fly = (s) => [s * 0.14, -0.62, -0.10 - s * 0.42 * (0.7 + 0.3 * run)], kickL = (s) => [s * 0.09, -0.26, -0.80], fk = this.footK, go = clamp((this.pace || 0) / 6, 0, 1), sq = this.limb ? this.squat * 0.34 : 0, trot = (s) => { const a = this.stride * Math.PI + (s > 0 ? Math.PI : 0); return [s * 0.10, -0.87 + sq + Math.max(0, Math.sin(a)) * 0.40 * go + go * 0.04, lerp(-0.06 + s * 0.16, -Math.cos(a) * 0.52, go)]; }, legL = mix(mix(mix(hang(-1), fly(-1), sw), trot(-1), fk), kickL(-1), kk), legR = mix(mix(mix(hang(1), fly(1), sw), trot(1), fk), kickL(1), kk);
    if (this.limb) pelvis[1] += (Math.abs(Math.sin(this.stride * Math.PI)) * 0.09 * go - sq) * VINE.size;
    const H = this.dir(this.yaw), grip = this.limb ? plus(pelvis, Q.rot(q, [-0.34, 0.22 + 0.10 * go, -0.12 - Math.cos(this.stride * Math.PI) * 0.42 * go].map((x) => x * VINE.size))) : this.vine || this.sink > 0 ? this.hand : plus(plus(pelvis, Q.rot(q, [0, 1, 0]), 0.9), H, 0.55), aimD = this.sight(), here = Q.rot(Q.inv(q), aimD);
    if (this.sink <= 0 || this.hand[1] > 0) this.figure('hero', inside ? plus(pelvis, fwd, 0.12) : pelvis, q, { L: grip, hintL: [-1, -0.1, 0.3], gun: G.dead ? null : aimD, R: G.dead ? plus(pelvis, Q.rot(q, [0.6, 0.7, -0.2])) : null, kick: this.recoil, legL, legR, headYaw: clamp(Math.atan2(-here[0], -here[2]), -0.9, 0.9), headPitch: clamp(Math.asin(clamp(here[1], -1, 1)) - pitchB * 0.5, -0.5, 0.5), noHead: inside && c.back < 0.4, noLegs: inside && c.back < 0.2 && T < 0 }, look);
    if (this.recoil > 0.55) X.light(plus(this.shoulder(), aimD, 1.1), 0.5, [1.6, 3.2, 4.4]);
    for (const e of this.foes) this.show(e, t, dt); for (const e of this.wrecks) this.show(e, t, dt, true);
    const hot = BEAM_COLOR.map((x) => x * x * 7 + 0.4), red = [8, 2.2, 0.3]; for (const b of this.bolts) { const v = V.norm(b.v); X.light(plus(b.p, v, -0.9), b.mine ? 0.11 : 0.15, b.mine ? hot : red, 0, v.map((x) => x * 1.2)); X.light(b.p, b.mine ? 0.7 : 1.2, (b.mine ? hot : red).map((x) => x * (b.mine ? 0.10 : 0.16))); }
    for (const b of this.drops) { const k = b.t / b.life; X.light(b.p, b.r * (0.6 + k * 1.4), [0.40, 0.44, 0.38], 4, null, k, b.s); }
    for (const b of this.bits) { const k = 1 - b.t / b.life; if ((!b.hot || b.s > 0.5) && V.len(minus(b.p, eye)) > 2.5) Jungle.put('chip', b.p, Q.mul(b.q, [Math.sin(b.t * 7), 0, 0, Math.cos(b.t * 7)]), b.s * 0.3 * Math.min(1, k * 3), { glow: 0 }); if (b.hot) X.light(b.p, 0.035 * (0.5 + b.s), [6 * k + 0.3, 2.4 * k * k, 0.6 * k * k * k], 0, b.v.map((x) => x * 0.02)); }
    for (let i = 0; i < 46; i++) { const r = (n) => ((Math.sin(i * 91.7 + n * 37.3) * 43758.5) % 1 + 1) % 1, m = [r(1) * 46 + Math.sin(t * 0.5 + i) * 2, r(2) * 46 + Math.sin(t * 0.7 + i * 2) * 1.5, r(3) * 46 + t * 0.4].map((x, k) => x - Math.round((x - eye[k]) / 46) * 46); X.light(m, 0.02, i % 5 ? [0.5, 0.46, 0.24] : [0.7, 1.5, 0.3].map((x) => x * (0.6 + 0.4 * Math.sin(t * 5 + i)))); }      // 光の中を飛ぶ虫とほこり
    this.blasts(); this.drawGoal(t); Jungle.frame({ p: eye, right, up, fwd, fov }, t, G.effects ? (G.calm ? 0.25 : 0.6) : 0); this.hud();
  },
  show(e, t, dt, dead = false) {
    const X = Cosmos, look = { flash: e.flash > 0 ? 0.6 : 0, seed: e.seed, glow: 1 + (e.windup > 0 ? 2.2 : 0) }, tumble = dead ? Space.turnTo(0, e.a, e.a * 0.3) : [0, 0, 0, 1], s = VINE.size;
    if (e.kind === 'drone') { const g = Q.mul(Space.turnTo(e.yaw, -0.08, e.roll), tumble); Jungle.put('drone', e.p, g, 1.15, look); for (const sd of [-1, 1]) Jungle.put('rotor', plus(e.p, Q.rot(g, [sd * 1.02 * 1.15, 0.12, 0])), Q.mul(g, Q.yaw(t * 31 * sd)), 1.15, { seed: 1 }); X.light(plus(e.p, Q.rot(g, [0, 0, -0.85])), e.windup > 0 ? 0.6 : 0.26, [3.4, 1.0, 0.14]); return; }
    if (e.kind === 'snake') { this.coil(e, t, dead, look); return; }
    if (e.windup > 0) X.light(plus(e.p, [0, 0.5, 0]), 0.8, [1.2, 0.3, 0.04]);
    const g = Q.mul(Q.yaw(e.yaw), tumble), pel = plus(e.p, Q.rot(g, [0, -0.25 * s, 0])), at = (v) => plus(pel, Q.rot(g, v.map((x) => x * s))), w = minus(Player.p, e.p), hp = clamp(Math.asin(clamp(w[1] / (V.len(w) || 1), -1, 1)), -0.7, 0.7);
    if (dead) { const k = Math.sin(e.t * 9); this.figure('raid', pel, g, { L: at([-0.6, 0.7 + k * 0.2, 0.1]), R: at([0.6, 0.6 - k * 0.2, -0.2]), legL: [-0.25, -0.65, -0.35 + k * 0.2], legR: [0.25, -0.6, 0.3 - k * 0.2] }, look); return; }
    if (e.kind === 'guard') { const f = Space.turnTo(e.yaw, hp, 0), sh = at([0.13, 0.50, -0.10]), pt = (v) => plus(sh, Q.rot(f, v.map((x) => x * s))); this.figure('raid', pel, g, { L: pt([0, -0.03, -0.42]), R: pt([0, -0.12, -0.02]), hintR: [0.8, -0.6, 0.2], legL: [-0.17, -0.86, -0.12], legR: [0.18, -0.85, 0.16], headPitch: hp }, look); Jungle.put('rifle', sh, f, s, look); if (e.limb) return; const Yk = Jungle.row(e.k); Jungle.put('perch', plus(e.base, [0, 0, 0]), Q.yaw(e.s * Math.PI / 2), [1, 1, 1.15], { seed: Yk.w * 9 }); return; }
    // つるを渡る兵
    const strike = e.lunge > 0, air = !e.rope, f = e.f || 0, gp = e.rope && !strike ? plus(e.p, [0, 1.15, 0]) : at([-0.35, 0.95, -0.35]), tk = clamp(f * 3, -1, 1), kn = strike ? at([0.15, 0.35, -0.62]) : e.windup > 0 ? at([0.45, 0.95, 0.1]) : at([0.42, 0.10, -0.30]); if (e.rope && !strike) this.rope(e.rope, gp, 0.042, 3);
    this.figure('raid', pel, Q.mul(g, Space.turnTo(0, strike ? -0.5 : tk * 0.3, 0)), { L: gp, hintL: [-1, -0.1, 0.3], R: kn, legL: air || strike ? [-0.14, -0.6, 0.30] : [-0.1, -0.76, -tk * 0.4], legR: air || strike ? [0.14, -0.58, -0.40] : [0.1, -0.7, -tk * 0.4 + 0.12] }, look); const kd = Q.rot(g, strike ? [0, 0.25, -1] : [0, 0.9, -0.45]); Jungle.put('knife', kn, Q.basis(kd, Q.rot(g, [0, 0, 1])), s * 1.25, look);
  },
  // 大蛇の体。川の中から頭まで、なめらかな曲線に節を並べる
  coil(e, t, dead, look) {
    const X = Cosmos, g = Space.turnTo(e.yaw, (e.tilt || 0) + (dead ? -e.a * 0.1 : 0), 0), hd = Q.rot(g, [0, 0, 1]), h = plus(e.p, hd, 1.5), b = e.base || e.p, dn = dead ? clamp(e.t * 0.8, 0, 1) * 6 : 0, p1 = plus(b, [0, 9 - dn, -4]), p2 = plus(plus(h, hd, 5.5), [0, -1.5, 0]), at = (u) => { const v = 1 - u; return [0, 1, 2].map((i) => v * v * v * b[i] + 3 * v * v * u * p1[i] + 3 * v * u * u * p2[i] + u * u * u * h[i] + (i === 0 ? Math.sin(u * 7 - t * 2.4) * 0.5 * u * v * 4 : 0)); }, N = 26, glow = { ...look, glow: 2 + (e.windup > 0 ? 8 : 0) };
    let a = at(0); for (let i = 1; i <= N; i++) { const q = at(i / N), w = minus(q, a), u = i / N, r = 1.15 * (0.80 + 0.38 * Math.sin(u * 2.3)) * (u > 0.85 ? lerp(1, 0.66, (u - 0.85) / 0.15) : 1); Jungle.put('snakeBody', a, Q.basis(w, [0, 1, 0.01]), [r, V.len(w), r], look); a = q; }
    for (let j = 0; j < 9; j++) { const k = j * 1.5 + 2, wob = (d) => [b[0] + Math.sin(d * 0.55 - t * 2) * 1.6, 0.15 + Math.sin(d * 0.9 - t * 1.6) * 0.75, b[2] - d], p = wob(k), q = wob(k + 1.5), w = minus(q, p); Jungle.put('snakeBody', p, Q.basis(w, [0, 1, 0]), [0.85 * (1 - j * 0.075), V.len(w) * 1.05, 0.85 * (1 - j * 0.075)], look); }      // 水面に見え隠れする胴
    Jungle.put('snakeHead', e.p, g, 1.75, glow); Jungle.put('snakeJaw', plus(e.p, Q.rot(g, [0, -0.02, 0.58])), Q.mul(g, Space.turnTo(0, -e.open * 0.85, 0)), 1.75, look); for (const s of [-1, 1]) X.light(plus(e.p, Q.rot(g, [s * 0.93, 0.65, -0.80])), e.windup > 0 ? 0.7 : 0.22, [3.2, 1.3, 0.1]); if (Math.random() < 0.25 && !dead) this.drops.push({ p: [b[0] + Math.random() * 2 - 1, 0.1, b[2] + Math.random() * 2], v: [0, 1.5, 0], t: 0, life: 0.6, r: 0.5, s: Math.random() });
  },
  tips() {
    const T = Touch.on, G = Game, snake = this.foes.find((e) => e.kind === 'snake'), near = this.foes.find((e) => e.kind === 'raider' && e.windup > 0), J = T ? '「飛ぶ」' : 'スペース'; if (this.sink > 0) return '<b>川へ落ちた！</b>つるが光った時に放すと、次のつるに届く';
    if (this.limb) { const end = this.limb.L - this.along < 3; if ((this.walked || 0) < 4 || this.lost > 2 && this.sure) return `<b>${this.sure ? 'いまだ！' : end ? '枝の先だ' : '木の上を走れ'}</b>${this.sure ? J + 'で、光った所へ跳べる' : end ? (T ? 'スティックの左右' : '← →') + 'で向きを合わせ、光ったら' + J : '次の枝やつるが光ったら、' + J + 'で跳ぶ'}`; }
    return snake && snake.windup > 0 && G.kills < 40 ? '<b>かみつきが来る！</b>左右へ動くか、別のつるへ飛べ' : near && G.kills < 10 ? '<b>斬りかかってくる！</b>飛んでかわすか、先に撃て' : this.hops < 3 && this.tip < 40 ? `<b>${this.sure ? 'いまだ！' : 'つるが光ったら'}</b>${J}で放して、${this.mark ? '木の枝へ飛び降りる' : '次のつるへ飛び移る'}` : this.hops < 7 && this.lost < 3 ? `<b>行き先</b>${T ? 'スティックの左右' : '← → かマウス'}で、見ている方へ揺れて飛ぶ` : G.kills < 3 ? (T ? '<b>片手で撃てる</b>揺れながら「ビーム」' : '<b>片手で撃てる</b>クリックか E') : G.kills < 6 && this.tip < 70 ? '<b>コツ</b>勢いよく敵にぶつかると、蹴り飛ばせる' : '';
  },
  ready() { return this.sure ? 1 : 0; },
};

// ---- 音 ----
Object.assign(Sound, {
  grab() { this.burst(0.5, 1500, 500, 0.07); this.tone(0.22, 170, 80, 0.10); this.creak(0.9); if (this.ctx) this.rustle(1.6, 0); },
  creak(k) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), p = 60 + Math.random() * 26; o.type = 'sawtooth'; o.frequency.setValueAtTime(p, t); o.frequency.linearRampToValueAtTime(p * 0.62, t + 0.32); f.type = 'bandpass'; f.frequency.value = 760; f.Q.value = 5; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.32 * k, t + 0.06); g.gain.exponentialRampToValueAtTime(0.001, t + 0.34); o.connect(f); f.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.36); },      // つるのきしみ
  splash(k) { this.burst(0.9 * k, 900, 260, 0.55 + 0.2 * k, 'lowpass'); this.burst(0.55 * k, 4200, 1300, 0.7 + 0.2 * k); this.tone(0.4 * k, 130, 48, 0.3); },
  hiss(k) { this.burst(0.7 * k, 5200, 3400, 0.95); this.burst(0.35 * k, 7800, 6200, 0.8); this.tone(0.22 * k, 92, 58, 0.8, 'sawtooth'); },
  // 密林の生き物の声。0 虫、1 鳥の笛、2 サルのような声、3 カエル
  wild(kind, near, pan) {
    if (!this.ctx) return; const c = this.ctx, t0 = c.currentTime + 0.02, out = c.createGain(), v = 0.05 + near * 0.09, d = c.createDelay(1), e = c.createGain(); out.connect(this.side(pan)); d.delayTime.value = 0.31; e.gain.value = 0.22; out.connect(d); d.connect(e); e.connect(this.out);
    const cry = (at, f0, f1, len, vol, type = 'sine') => { const o = c.createOscillator(), g = c.createGain(), t = t0 + at; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.25); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02); }, r = Math.random;
    if (kind === 0) for (let i = 0; i < 16; i++) cry(i * 0.052, 4300, 4150, 0.036, v * 0.4 * Math.sin((i + 1) / 17 * Math.PI)); else if (kind === 1) { const f = 1500 + r() * 900; [[0, 1, 1.35, 0.16], [0.22, 1.35, 0.95, 0.20], [0.50, 1.1, 1.7, 0.30]].forEach(([a, x, y, l]) => cry(a, f * x, f * y, l, v)); } else if (kind === 2) for (let i = 0; i < 6; i++) cry(i * (0.21 - i * 0.012), 380 + i * 34, 620 + i * 60, 0.13, v * 0.9, 'triangle'); else for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) cry(i * 0.42 + j * 0.032, 210, 170, 0.028, v * 1.1, 'square');
  },
});
