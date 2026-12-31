'use strict';
// 惑星。戦闘機で空から降り、川の流れる谷を低く飛び抜けて、開けた盆地の敵の基地をたたく。地形の絵は js/land.js
//   降下（dive）→ 谷（run）→ 盆地の空中戦（open）。谷の中では、手を離すと機首が川にそって向く
//   谷では、岩の橋をくぐり、岩の柱をよける。がけより高く飛ぶと、ねらい撃ちされる。水面すれすれは、エネルギーと得点が増える
//   盆地では、宇宙（js/space.js）と同じ戦い。アンテナ3本と、敵の編隊を倒すと終わり
const SKIM = { cruise: 84, dive: 175, open: 66, len: 4200, from: 1350, top: 640, clouds: 400, low: 8.5, crash: 14, base: 1050 };
SHIPS.mast = { hp: 14, r: 12, speed: 0, turn: 0, damage: 0, score: 800 }; KIND_COLOR.mast = [0.4, 0.42, 0.45]; if (!KIND_COLOR.turret) KIND_COLOR.turret = [0.4, 0.42, 0.45];
Object.assign(SHAPES, {
  // 敵の通信アンテナ。足もとが原点、高さ約 27m
  mast() {
    const S = new Shape(), W = [0.30, 0.31, 0.32], D = [0.13, 0.135, 0.15], E = [1.0, 0.16, 0.05]; S.tower(0, 0, [[-6, 7.2], [1.2, 6.6], [1.8, 5.4], [3.4, 5.0], [3.9, 3.2]], W, DULL, 8); S.tower(0, 0, [[2.3, 5.36], [2.75, 5.24]], E, LAMP(2.6), 8);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, b = a + Math.PI / 2, at = (q, y) => [Math.cos(q) * lerp(2.6, 0.7, y / 20), 3.6 + y, Math.sin(q) * lerp(2.6, 0.7, y / 20)]; S.path([at(a, 0), at(a, 20)], [0.22, 0.13], W, STEEL, 6); for (let k = 0; k < 6; k++) { const y = k * 3.33; S.path([at(a, y), at(b, y + 3.33)], [0.09, 0.09], D, STEEL, 5); S.path([at(b, y), at(a, y + 3.33)], [0.09, 0.09], D, STEEL, 5); } }
    for (const [y, r, t] of [[18, 3.4, 0.35], [12.5, 2.4, 2.6]]) { const f = [Math.sin(t), 0.25, -Math.cos(t)], c = [f[0] * 1.2, y, f[2] * 1.2], n = V.norm(f), u = V.norm(V.cross([0, 1, 0], n)), v = V.cross(n, u), ring = (k, z) => Array.from({ length: 20 }, (_, j) => { const a = j / 20 * Math.PI * 2; return plus(plus(plus(c, u, Math.cos(a) * r * k), v, Math.sin(a) * r * k), n, z); }); S.hull([ring(0.02, 0), ring(0.35, 0.10), ring(0.7, 0.42), ring(1, 0.95), ring(1.02, 0.88), ring(0.7, 0.28), ring(0.3, -0.12), ring(0.02, -0.2)], W, PAINTED, false); S.path([c, plus(c, n, 1.7)], [0.08, 0.05], D, STEEL, 6); S.box(...plus(c, n, 1.8), 0.22, 0.22, 0.22, E, LAMP(2)); }
    S.path([[0, 23.4, 0], [0, 27.5, 0]], [0.16, 0.05], W, STEEL, 6); S.box(0, 24, 0, 0.8, 0.35, 0.8, D, DULL); S.box(0, 27.6, 0, 0.28, 0.28, 0.28, E, LAMP(5)); return S;
  },
});
const Skim = {
  __proto__: Space,
  words: { jump: '宙返り', eye: '操縦席', arrive: '' }, far: 7600, near: 0.5, phase: 'dive', planet: 'forest', len: SKIM.len, cruise: SKIM.dive,
  get cockpit() { return Space.cockpit; }, set cockpit(v) { Space.cockpit = v; },
  pick() { const n = Space.pick.call(this); return n === 'climb' ? 'slash' : n; },      // 地面の下からは来ない
  world() { const L = Object.keys(LANDS), solo = Game.mode === 'sky' || Game.mode === 'base'; return L[(solo ? Math.floor(Game.mode === 'base' ? LEVELS.findIndex((l) => l.wave === Game.wave) : Game.wave - 1) : +store.get('planet', '0')) % 3] || L[0]; },
  brief() { return `${LANDS[this.planet].name}へ降りる。谷を抜け、敵の基地をたたけ`; },
  // 進んだ距離と、川のまん中からの横のずれ
  get d() { return -Player.p[2]; },
  reset() { Space.reset.call(this); this.rocks = []; },
  begin() {
    const P = Player, n = Game.wave, S = SKIM; this.planet = this.world(); this.len = Game.mode === 'base' ? S.len - 900 : S.len; Land.go(this.planet, this.len);
    P.p = [0, S.top, S.from]; P.yaw = this.yaw = 0; P.pitch = this.pitch = -0.40; this.spin = this.roll = 0; this.speed = this.cruise = S.dive; P.v = this.dir().map((x) => x * this.speed); this.cam = null; this.six = this.tail = null; this.loopT = -9;
    Object.assign(this, { phase: 'dive', wallT: 0, lowT: 0, lowN: 0, high: 0, flak: 0, raid: 5, told: false, foes: [], bolts: [], passed: 0 }); this.queue = [];
    this.wing = Array.from({ length: Math.min(13, 4 + n) }, (_, i) => i % 4 === 3 && n > 1 ? 'ace' : 'dart'); this.left = this.total = this.wing.length + 3; this.build(n);
  },
  // 岩の橋、岩の柱、川岸の砲台
  build(n) {
    const R = Math.random, L = this.len, step = Math.max(200, 330 - n * 14); let i = 0;
    for (let d = 560; d < L - 220; d += step * (0.85 + R() * 0.3), i++) {
      const x = Land.cx(d), a = Land.yaw(d), put = (o) => Land.big.push({ y: -3, z: -o.d, a, s: R(), sx: 1, ...o }); if (i % 5 === 4 && R() < 0.4) continue;
      if (i % 2 === 0) { const w = 41 + R() * 7, h = Math.max(24, 52 - n * 2) * (0.62 + R() * 0.5); put({ kind: 'arch', d, x, m: w, sy: h / w, w, h: h - 3 }); }
      else { const s = R() < 0.5 ? -1 : 1, two = n > 1 && R() < 0.5; for (const [u, e] of two ? [[s * 21, 0], [-s * 14, 75]] : [[s * (4 + R() * 12), 0]]) { const r = 6 + R() * 3.5, h = 46 + R() * 34, D = d + e; put({ kind: 'spire', d: D, x: Land.cx(D) + u, a: R() * 6, m: r, sy: h / r, r, h: h - 3 }); } }
    }
    for (let d = 480, s = 1; d < L; d += Math.max(150, 330 - n * 22) * (0.75 + R() * 0.5)) { s = -s; const u = s * (Land.river(d) + 13), x = Land.cx(d) + u, hp = SHIPS.turret.hp + Math.floor(n / 3); this.foes.push({ kind: 'turret', r: SHIPS.turret.r, hp, max: hp, p: [x, Land.top(x, -d) + 0.4, -d], f: [0, 0, 1], roll: 0, cool: 0.6 + R(), shots: 0, flash: 0, seed: R() * 9, t: 0, state: 'gun', extra: true, hot: 0 }); }
  },
  // 盆地へ出た。基地と、待ちかまえる編隊
  arrive() {
    const L = this.len + SKIM.base, n = Game.wave, x = Land.cx(L), R = Math.random; this.phase = 'open'; this.cruise = SKIM.open; this.foes = this.foes.filter((e) => e.p[2] < Player.p[2] + 40); Game.heal(25); Sound.heal();
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, px = x + Math.cos(a) * 150 + 90, pz = -L + Math.sin(a) * 170, y = Land.top(px, pz), hp = SHIPS.mast.hp + n; this.foes.push({ kind: 'mast', r: 12, hp, max: hp, foot: y, p: [px, y + 14, pz], f: [0, 1, 0], roll: 0, cool: 9, shots: 0, flash: 0, seed: i, t: 0, state: 'mast', hot: 0, sp: 0, face: a }); }
    for (let i = 0; i < 2 + Math.min(4, n >> 1); i++) { const a = R() * 6.28, r = 60 + R() * 170, px = x + 90 + Math.cos(a) * r, pz = -L + Math.sin(a) * r, hp = SHIPS.turret.hp; if (Land.at(px, pz) < 0.5) continue; this.foes.push({ kind: 'turret', r: SHIPS.turret.r, hp, max: hp, p: [px, Land.top(px, pz) + 0.4, pz], f: [0, 0, 1], roll: 0, cool: 1 + R(), shots: 0, flash: 0, seed: R() * 9, t: 0, state: 'gun', extra: true, hot: 0 }); }
    this.queue = []; const w = this.wing.slice(); while (w.length) this.queue.push(w.splice(0, 4)); this.wait = 1.5; Game.banner('敵の基地だ!!', 'アンテナ3本と、敵の編隊をすべて落とせ'); Sound.siren?.();
  },

  somersault() { if (!Game.dead && this.loopCool <= 0) for (const e of this.foes) if (e.state === 'chase') { e.state = 'pass'; e.t = 0; this.shook = true; } Space.somersault.call(this); if (this.shook) { this.shook = false; Game.sfx('立場逆転!!', 1.3); } },
  step(dt, c) {
    const P = Player, G = Game, S = SKIM, d = this.d, dive = this.phase === 'dive', open = this.phase === 'open';
    if (!G.dead && !this.looping()) {
      if (!open) {      // 川にそって、機首がゆっくり向く
        const y = Land.yaw(d + 110) + clamp((P.p[0] - Land.cx(d)) * 0.006, -0.28, 0.28) * (c.x ? 0 : 1), e = wrap(y - P.yaw); if (!c.x) P.yaw += e * Math.min(1, 2.3 * dt); if (Math.abs(e) > 0.85) P.yaw += e - Math.sign(e) * 0.85;
        const to = dive ? Math.atan2(34 - P.p[1], Math.max(120, 330 - d)) : 0; if (!c.y) P.pitch = damp(P.pitch, to, dive ? 2.5 : 1.7, dt);
        this.cruise = dive ? lerp(S.dive, S.cruise + 20, Land.soft(-500, 200, d)) : S.cruise;
      } else { const w = [Land.cx(this.len + S.base) - P.p[0], 0, -(this.len + S.base) - P.p[2]], l = Math.hypot(w[0], w[2]); if (l > 1300) { const e = wrap(Math.atan2(-w[0], -w[2]) - P.yaw); P.yaw += clamp(e, -1, 1) * Math.min(1, (l - 1300) / 500) * 1.6 * dt; } if (P.p[1] > 430) P.pitch = damp(P.pitch, -0.3, 2, dt); }
    }
    Space.step.call(this, dt, c); if (G.scene !== this) return; const on = !G.dead && this.d > -900; this.wallT -= dt; this.touchdown(dt);
    if (this.phase === 'dive' && this.d > 120) { this.phase = 'run'; if (!G.dead) G.sfx('川の上を飛べ!!', 1.4); Sound.whoosh(1); }
    if (this.phase === 'run') { if (on) { this.pillars(); if (this.d > 420) this.watch(dt); } if (!G.dead && this.d > this.len + 160) this.arrive(); }
    for (const e of this.foes) if (e.extra && (e.p[2] > P.p[2] + 70 && this.phase !== 'open' && e.kind === 'turret' || e.state === 'leave' && e.t > 3)) e.hp = -1; this.foes = this.foes.filter((e) => e.hp > 0);
    if (this.phase === 'open' && this.left <= 0 && !this.queue.length) for (const e of this.foes) if (e.extra) { this.boom(e.p, 5); e.hp = -1; }      // 残った砲台は、基地といっしょに止まる
    const back = this.foes.find((e) => e.state === 'chase'); if (back) { this.tail = back; if (this.alarm <= 0) { this.alarm = 0.9; Sound.tone(0.16, 1250, 820, 0.12, 'square'); } }
  },
  // 地面、がけ、水面
  touchdown(dt) {
    const P = Player, G = Game, p = P.p, open = this.phase === 'open'; let hit = 0, wet = false, N = null;
    for (let i = 0; i < 4; i++) { const g = Land.at(p[0], p[2]), w = g < 0.3, m = Math.max(g, 0) + (w ? 1.7 : 2.7), k = m - p[1]; if (k <= 0) break; const n = w ? [0, 1, 0] : Land.normal(p[0], p[2], 3), s = Math.min(14, k * n[1] + 0.1); for (let j = 0; j < 3; j++) p[j] += n[j] * s; hit = 1; wet = w; N = n; }
    if (hit && G.dead) return;
    if (hit) {
      if (N[1] > 0.6) { P.pitch = Math.max(P.pitch, 0.13); this.pitch = Math.max(this.pitch, 0.05); } else { const y = open ? Math.atan2(-N[0], -N[2]) : Land.yaw(this.d + 60) + Math.sign(p[0] - Land.cx(this.d)) * 0.22, e = wrap(y - this.yaw) * (open ? 0.35 : 0.8); this.yaw += e; P.yaw = this.yaw; }
      if (this.wallT <= 0) { this.wallT = 0.55; if (wet) { Sound.burst(0.4, 1400, 500, 0.35); this.speed *= 0.95; } else { G.inv = 0; this.hurt(8, plus(p, N, -2)); Sound.clank(); G.addShake(0.5); this.speed *= 0.82; } }
    }
    // 水面すれすれ
    const low = p[1] < SKIM.low && Land.at(p[0], p[2]) < 0 && !this.looping() && !G.dead; this.wet = damp(this.wet || 0, low ? 1 : 0, 8, dt);
    if (low) { this.lowT += dt; this.energy = Math.min(100, this.energy + 25 * dt); if (this.lowT > 2.2) { this.lowT = 0; this.lowN++; G.score += 200; G.sfx('水面すれすれ!! +200', 1.2); } if ((this.hiss = (this.hiss || 0) - dt) < 0) { this.hiss = 0.16; Sound.burst(0.09, 2600, 1500, 0.22); } } else this.lowT = Math.max(0, this.lowT - dt);
    if (!open) { const roof = Land.k.wall + 60; if (this.phase === 'run' && p[1] > roof) { p[1] = damp(p[1], roof, 3, dt); P.pitch = Math.min(P.pitch, damp(P.pitch, -0.15, 3, dt)); } }
  },
  // 岩の橋と、岩の柱
  pillars() {
    const P = Player, p = P.p, G = Game;
    for (const b of Land.big) {
      const x = p[0] - b.x, z = p[2] - b.z; if (b.done || Math.abs(z) > 60) continue; if (z < -22) { b.done = true; continue; } const c = Math.cos(b.a), s = Math.sin(b.a), u = x * c - z * s, v = x * s + z * c; let hit = false;
      if (b.kind === 'arch') { const e = Math.hypot(u / (b.w - 1.5), Math.max(0, p[1]) / (b.h - 1.2)); if (Math.abs(v) < b.m * 0.28 + 1.5) { if (e > 1 && e < 1.52) hit = true; else if (e <= 1 && v < 0) { b.done = true; if (!b.hit) { G.score += 100; this.passed++; Sound.whoosh(0.9); G.sfx('くぐり抜けた!! +100', 1.15); } } } }
      else { const t = clamp(p[1] / b.h, 0, 1); hit = p[1] < b.h && Math.hypot(x, z) < b.r * (1.28 - 0.5 * t) + 1.6; }
      if (hit && !b.hit) { b.hit = true; G.inv = 0; this.hurt(SKIM.crash, p); this.speed *= 0.62; const q = plus(p, P.v, 0.06); this.boom(q, 5); this.spark(q, 26, 40, C.yellow); Sound.explode(0.7); G.addShake(0.9); if (!G.dead) G.sfx(b.kind === 'arch' ? '岩の橋に激突!!' : '岩の柱に激突!!', 1.3); if (b.kind === 'spire') { const l = Math.hypot(x, z) || 1; p[0] += x / l * 5; } }
    }
  },
  // 高く飛ぶと、ねらい撃ちされる。ときどき敵機も来る
  watch(dt) {
    const P = Player, G = Game, R = Math.random, over = P.p[1] > Land.k.wall + 8, n = Game.wave; this.high = damp(this.high, over ? 1 : 0, 3, dt);
    if (over) { if (!this.seen) { this.seen = true; G.sfx('見つかった!! 谷へ降りろ', 1.4); } if ((this.flak -= dt) < 0) { this.flak = Math.max(0.16, 0.34 - n * 0.02); const d = this.d + 330 + R() * 90, u = (R() < 0.5 ? -1 : 1) * (130 + R() * 90), x = Land.cx(d) + u, a = [x, Land.top(x, -d) + 4, -d]; this.fire(a, 210, 5, 5); } } else this.seen = false;
    if ((this.raid -= dt) < 0 && this.d < this.len - 700 && this.foes.filter((e) => e.kind !== 'turret').length < 3) {
      this.raid = Math.max(6, 11 - n * 0.6) + R() * 3; const front = R() < 0.5, hp = 2 + Math.floor(n / 4);
      for (let i = 0; i < (n > 3 ? 3 : 2); i++) { const kind = n > 1 && i === 0 ? 'ace' : 'dart', d = this.d + (front ? 560 + i * 45 : -75 - i * 26); this.foes.push({ kind, r: SHIPS[kind].r, hp: hp + (kind === 'ace' ? 2 : 0), max: hp, d, u: (i - 0.5) * 18, h: 30 + R() * 14, p: [Land.cx(d), 40, -d], f: [0, 0, front ? 1 : -1], roll: 0, state: front ? 'front' : 'chase', t: 0, cool: 1.1 + R(), shots: 0, flash: 0, seed: R() * 9, sp: 0, hot: 0, extra: true }); }
      G.sfx(front ? '前から敵機' : '後ろから敵機', 1); Sound.tone(0.12, 220, 440, 0.35, 'sawtooth');
    }
  },
  fire(from, v, miss, hurt, lead = 0.9) { const P = Player, l = V.len(minus(P.p, from)), t = l / v, d = V.norm(P.p.map((x, i) => x + P.v[i] * t * lead - from[i] + (Math.random() - 0.5) * miss * 2)); this.bolts.push({ p: from.slice(), v: d.map((x) => x * v), t: 0, life: 3, mine: false, damage: hurt }); if (l < 260) Sound.shot(0.3 * (1 - l / 320)); },

  think(e, dt) {
    const P = Player, G = Game, n = G.wave, R = Math.random;
    if (e.kind === 'mast') { e.flash -= dt; e.t += dt; return; }
    if (e.kind === 'turret') {
      e.t += dt; e.cool -= dt; e.flash -= dt; const w = minus(plus(P.p, [0, -2, 0]), e.p), l = V.len(w); e.f = V.norm(e.f.map((x, i) => lerp(x, w[i] / l, Math.min(1, dt * 5)))); e.sp = 0;
      if (e.cool <= 0 && l < 400 && l > 40 && !G.dead && this.phase !== 'dive' && (this.phase === 'open' || w[2] > 40)) { this.fire([e.p[0] + e.f[0] * 5, e.p[1] + 2.4 + e.f[1] * 5, e.p[2] + e.f[2] * 5], 170, Math.max(3, 6 - n * 0.3), SHIPS.turret.damage * 0.6 + Math.min(4, n * 0.3)); e.cool = ++e.shots % 3 ? 0.2 : Math.max(1.3, 2.6 - n * 0.14) + R(); } return;
    }
    if (!e.d) { Space.think.call(this, e, dt); const g = Land.top(e.p[0], e.p[2]) + 26; if (e.p[1] < g) { e.p[1] = damp(Math.max(e.p[1], g - 20), g, 3, dt); e.f = V.norm([e.f[0], Math.max(e.f[1], 0.3), e.f[2]]); } if (e.p[1] > 400) e.f = V.norm([e.f[0], Math.min(e.f[1], -0.2), e.f[2]]); return; }
    // 谷を飛ぶ敵。川にそって動く
    const o = e.p.slice(); e.t += dt; e.cool -= dt; e.flash -= dt; const x = e.d - this.d;
    if (e.state === 'chase') { e.d += (this.speed + clamp((-48 - (e.seed % 1) * 12 - x) * 1.2, -40, 60)) * dt; if (e.t > 7) { e.state = 'pass'; e.t = 0; } }
    else if (e.state === 'pass') { e.d += (this.speed + clamp((120 - x) * 0.9, -30, 80)) * dt; if (e.t > 9) { e.state = 'leave'; e.t = 0; } }
    else if (e.state === 'front') { e.d -= 55 * dt; if (x < -40) e.hp = -1; }
    else { e.d += this.speed * 1.2 * dt; e.h += 45 * dt; }
    let u = Math.sin(e.t * 0.8 + e.seed) * 19, h = 27 + Math.sin(e.t * 0.6 + e.seed * 2) * 11; for (const b of Land.big) { const y = Math.abs(b.d - e.d); if (y > 110) continue; if (b.kind === 'arch') { u *= 0.5; h = Math.min(h, b.h * 0.55); } else { const c = b.x - Land.cx(b.d); if (Math.abs(u - c) < b.r + 9) u = c + (c > 0 ? -1 : 1) * (b.r + 11); } }
    if (e.state !== 'leave') { e.u = damp(e.u, u, 1.9, dt); e.h = damp(e.h, h, 1.9, dt); } e.p = [Land.cx(e.d) + e.u, e.h, -e.d]; const v = minus(e.p, o), k = V.len(v); if (k > 0.01) { const f = v.map((q) => q / k), was = Math.atan2(-e.f[0], -e.f[2]); e.f = V.norm(e.f.map((q, i) => damp(q, f[i], 8, dt))); e.roll = damp(e.roll, clamp(wrap(Math.atan2(-e.f[0], -e.f[2]) - was) / dt * 1.4, -1, 1), 4, dt); } e.sp = k / dt;
    const l = V.len(minus(P.p, e.p)); if (e.cool <= 0 && !G.dead && l < 330 && l > 25 && (e.state === 'chase' || e.state === 'front')) { const c = e.state === 'chase'; this.fire(plus(e.p, e.f, 5), c ? 190 + this.speed : 160, Math.max(3, (c ? 5.5 : 6.5) - n * 0.3), SHIPS[e.kind].damage * 0.65, c ? 1 : 0.9); e.cool = ++e.shots % 3 ? 0.2 : Math.max(1.3, 2.4 - n * 0.12) + R(); }
  },
  hit(e, d, at) { const was = this.left; Space.hit.call(this, e, d, at); if (e.hp > 0) return; if (e.extra) this.left = was; else if (e.kind === 'mast') { this.boom(plus(e.p, [0, 8, 0]), 11); this.boom(plus(e.p, [0, -9, 0]), 13); this.spark(e.p, 40, 60, C.yellow); Sound.explode(1); Game.addShake(0.6); Game.sfx('アンテナ破壊!!', 1.4); } if (!this.left && !this.queue.length && Game.mode !== 'sky' && Game.mode !== 'base') store.set('planet', String((+store.get('planet', '0') + 1) % 3)); },
  fly(dt) { for (const b of this.bolts) { if (b.t > b.life) continue; const p = b.p; if (p[1] < 130 || this.phase === 'open') { if (Math.max(0, Land.at(p[0], p[2])) > p[1]) { b.t = 99; if (b.mine) this.spark(p, 3, 14, C.yellow); } } } Space.fly.call(this, dt); },

  // ---- 描く ----
  hold(eye) { eye[1] = Math.max(eye[1], Land.top(eye[0], eye[2]) + 1.5); return eye; },
  around(t, eye) {
    const X = Cosmos, P = Player, y = eye[1]; X.land = Land; Land.cloud = this.phase === 'dive' ? Math.exp(-Math.pow((y - SKIM.clouds) / 52, 2)) : 0;
    if (Land.cloud > 0.02 || this.phase === 'dive' && Math.abs(y - SKIM.clouds) < 200) for (let i = 0; i < 26; i++) { const r = (n) => ((Math.sin(i * 17.9 + n * 63.2) * 43758.5) % 1 + 1) % 1, z = P.p[2] - 40 - ((r(1) * 500 + (SKIM.from - P.p[2])) % 500), q = [P.p[0] + (r(2) - 0.5) * 380, SKIM.clouds + (r(3) - 0.5) * 70, z]; X.light(q, 40 + r(4) * 45, [0.78, 0.82, 0.88], 5, null, 0.25 + r(5) * 0.4, r(6)); }
    if (this.wet > 0.05) { const f = V.norm([P.v[0], 0, P.v[2]]), s = [-f[2], 0, f[0]]; for (let i = 0; i < 16; i++) { const a = (t * 1.6 + i / 16) % 1, k = i % 2 ? 1 : -1, q = plus(plus(P.p, f, 3 - a * 34), s, k * (1.6 + a * 5)); q[1] = 0.3 + Math.sin(a * 3.1) * 2.2; X.light(q, 0.9 + a * 3.0, [0.70, 0.78, 0.82].map((x) => x * this.wet), 5, null, 0.25 + a * 0.75, (i * 0.37) % 1); } }
  },
  foe(e, t) {
    const o = { seed: e.seed, flash: e.flash > 0 ? 0.55 : 0, r: 30 };
    if (e.kind === 'mast') { if (V.len(minus(e.p, Player.p)) < 2600) { Cosmos.put('mast', [e.p[0], e.foot, e.p[2]], Q.yaw(e.face), 1, o); Cosmos.light([e.p[0], e.foot + 27.6, e.p[2]], 3 + Math.sin(t * 5 + e.seed) * 1.4, [3, 0.4, 0.1]); } return; }
    if (e.kind === 'turret') { if (V.len(minus(e.p, Player.p)) < 1000) { const q = this.turnTo(Math.atan2(-e.f[0], -e.f[2]), Math.asin(clamp(e.f[1], -1, 1)), 0); Cosmos.put('turretBase', e.p, [0, 0, 0, 1], 1.15, o); Cosmos.put('turretGun', plus(e.p, [0, 2.3, 0]), q, 1.15, o); } return; }
    Space.foe.call(this, e, t);
  },
  count() { return this.phase === 'dive' ? `川まで<b>${Math.max(0, Math.ceil((120 - this.d) / 10) * 10)}</b>m` : this.phase === 'run' ? `出口まで<b>${Math.max(0, Math.ceil((this.len + 160 - this.d) / 10) * 10)}</b>m` : `あと<b>${this.left}</b>`; },
  tips() {
    const T = Touch.on; if (this.tail) return Space.tips.call(this); if (this.phase === 'dive') return `<b>${LANDS[this.planet].name}</b>雲を抜けて、谷の川へ降りる`;
    if (this.phase === 'run') return this.high > 0.3 ? '<b>見つかった！</b>がけより低く飛べば、ねらわれない' : this.d < 900 ? (T ? '<b>谷を飛べ！</b>スティックでよける。水面すれすれは、得点とエネルギーが増える' : '<b>谷を飛べ！</b>矢印キーでよける。水面すれすれは、得点とエネルギーが増える') : '';
    return this.foes.some((e) => e.kind === 'mast') && this.tip < 60 && this.d < this.len + 900 ? '<b>敵の基地だ！</b>赤い光のアンテナを、3本ともこわせ' : Space.tips.call(this);
  },
};
