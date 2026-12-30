'use strict';
// 隣の線路。隣を走る列車（twin）と、すれ違う列車（pass）
//   トンネルとトンネルの間の1区間から鉄橋を外し、二本目の線路を敷く。両はしで、がけの小さなトンネルへ入る
//   隣の車両 T.cars も s で並べ、T.v（こちらから見た速さ）で動かす。x は隣の線路の中心までのずれ。u がそちら側なら、足場も位置も隣の車両で決まる
//   twin: 敵の列車が追いついて並び、こちらの前の車両が燃える。隣へ跳び移り、火を通りこしてから戻る
//   pass: 急行が風を巻いて通り、次に、おそい貨物列車が来る。跳び移って回復の荷物を取り、うしろへ運ばれすぎる前に戻る
const SIDE = { x: 4.3, fan: 70, slot: [1, 3, 7, 11] };
Object.assign(BEASTS, {
  sidHole() { const S = new Shape(); S.box(0, 4, 0, 4.9, 4.4, 0.05, [0.004, 0.004, 0.005], [1, 0, 0]); return S; },
  sidCrate() { const S = new Shape(); S.box(0, 0.42, 0, 0.62, 0.42, 0.5, [0.34, 0.36, 0.33], PAINTED, 1); for (const s of [-1, 1]) { S.box(0, 0.46, s * 0.505, 0.28, 0.09, 0.012, [0.12, 1, 0.42], LAMP(2.6)); S.box(0, 0.46, s * 0.505, 0.09, 0.28, 0.012, [0.12, 1, 0.42], LAMP(2.6)); } S.box(0, 0.85, 0, 0.30, 0.012, 0.09, [0.12, 1, 0.42], LAMP(2.6)); S.box(0, 0.85, 0, 0.09, 0.012, 0.30, [0.12, 1, 0.42], LAMP(2.6)); return S; },
});
{ const carve = Gorge.carve, things = Gorge.things, lift = Rail.lift; Gorge.zones = [];
  Gorge.carve = function () {
    carve.call(this); Gorge.zones = []; if (!this.tuns.length) return; const t = this.tuns;
    SIDE.slot.forEach((j, i) => { const p = t[(j - 1) / 2], q = t[(j + 1) / 2]; if (!p || !q) return; const a = p[1] + 12, b = q[0] - 14, side = this.rnd(j, 905) < 0.5 ? -1 : 1; this.vals = this.vals.filter((v) => v.b < a || v.a > b); Gorge.zones.push({ a, b, side, kind: (i + Game.stage) % 2 ? 'twin' : 'pass', xa: this.wide(a, side) + 2.4, xb: this.wide(b, side) + 2.4 }); });
  };
  Gorge.things = function (k) { const has = this.cells.has(k), L = things.call(this, k); if (has || !this.rails || !Gorge.zones.length) return L; const F = L.filter((o) => !Gorge.zones.some((z) => o.d > z.a - 12 && o.d < z.b + 12 && o.u * z.side > 0 && Math.abs(o.u - z.side * Rail.fan(z, o.d)) < 7)); this.cells.set(k, F); return F; };
  Rail.lift = function () { lift.call(this); this.hills = this.hills.filter((h) => !Gorge.zones.some((z) => h.a < z.b && h.b > z.a)); this.yards = Gorge.zones.map((z) => ({ ...z, step: 0 })); this.T = this.burn = null; }; }
{ const W0 = Rail.W, frames = Rail.frames, roof = Rail.roof, loose = Rail.loose, call = Rail.call, pace = Rail.pace, slip = Rail.slip, brute = Rail.brute, R = Math.random;
Object.assign(Rail, {
  yards: [], T: null, burn: null,
  yard(d, m = 0) { return this.yards.find((z) => d > z.a - m && d < z.b + m) || null; },
  // 隣の線路の、まん中からの離れ方。両はしでは、がけの方へ開く
  fan(z, d) { return SIDE.x + (z.xa - SIDE.x) * (1 - soft(z.a, z.a + SIDE.fan, d)) + (z.xb - SIDE.x) * soft(z.b - SIDE.fan, z.b, d); },
  sideAt(z, d) { const w = Gorge.yaw(d), x = z.side * this.fan(z, d), X = Gorge.cx(d) + x * Math.cos(w), e = d + x * Math.sin(w); return [X, Gorge.floor(e, X - Gorge.cx(e)), -e]; },
  // この横位置は、隣の列車の側か
  over(u) { const T = this.T; return !!T && T.live && u * T.side > SIDE.x / 2; },
  seat(s) { if (!this.aside) return this.car(s); return this.near2(s); },
  near2(s) { let b = null, m = 1e9; for (const c of this.T.cars) { const l = Math.abs(s - c.mid); if (l < m) { m = l; b = c; } } return b; },
  slab(u) { return Math.abs(u) < RAIL.half || this.over(u) && Math.abs(u - this.T.x) < RAIL.half; },
  roof(s, u) {
    if (!this.over(u)) return Math.abs(u) > 1.65 ? null : roof.call(this, s, u); if (Math.abs(u - this.T.x) > 1.55) return null;
    const c = this.near2(s); if (s < c.s - 0.05 || s > c.s + RAIL.len + 0.05) return null; let y = c.top; for (const b of c.box) if (Math.abs(s - b.s) < b.b + 0.22 && Math.abs(u - b.u) < b.a + 0.22) y = Math.max(y, c.top + b.h); return y;
  },
  W(s, u, h) { const p = W0.call(this, s, u, h), T = this.T; if (!T || !T.live) return p; const k = soft(1.6, SIDE.x - 1.6, u * T.side); if (!k) return p; const c = this.near2(s), q = plus(c.p, Q.rot(c.q, [u - T.x, h, c.mid - s])); return p.map((x, i) => lerp(x, q[i], k)); },
  // 横へ動ける範囲。跳んでいる時だけ、隣との間をこえられる
  band(u) { const T = this.T, w = RAIL.half - 0.2; if (!T || !T.live || !this.fits()) return clamp(u, -w, w); if (this.air) return T.side > 0 ? clamp(u, -w, T.x + w) : clamp(u, T.x - w, w); return this.aside ? clamp(u, T.x - w, T.x + w) : clamp(u, -w, w); },
  fits() { const z = this.T.z, d = this.base + this.s; return d > z.a + SIDE.fan && d < z.b - SIDE.fan - 5 || this.aside; },
  bounds() { const last = this.cars[this.cars.length - 1]; if (!this.aside) return [this.across && this.lost ? this.cars[this.lost].s + 0.3 : this.cars[0].s + 0.4, last.s + 7.6]; const C = this.T.cars, f = C[C.length - 1]; return [(this.T.back ? C[1] : C[0]).s + 0.4, Math.min(last.s - 4, f.s + (this.T.back ? 14.6 : 7.6))]; },
  // 隣へ向けて跳んだ時は、横へ勢いをつける
  sidle(x) { const T = this.T; if (!T || !T.live || !this.fits()) return; const to = this.aside ? -T.side : T.side; if (x * to > 0.25 && [-3, 0, 3].some((q) => this.roof(this.s + q, this.aside ? 0 : T.x) !== null)) { this.vu = to * 6.4; this.leap = to; } else this.leap = 0; },
  frames() {
    frames.call(this); const T = this.T; if (!T) return; for (const c of T.cars) { const d = this.base + c.mid, A = this.sideAt(T.z, d - 5), B = this.sideAt(T.z, d + 5), w = minus(B, A); c.p = plus(A, w, 0.5); c.yaw = Math.atan2(-w[0], -w[2]); c.q = Space.turnTo(c.yaw, Math.atan2(w[1], Math.hypot(w[0], w[2])), Math.sin(Game.time * 2.7 + c.i * 2 + 1) * 0.007); }
  },
  make(z, n, s, v, o) {
    const T = { z, side: z.side, x: z.side * SIDE.x, v, at: 0, live: true, cars: [], ...o }, kinds = ['carFlat', 'carBox', 'carTank']; for (let i = 0; i < n; i++) { const kind = i === (T.back ? 0 : n - 1) ? 'loco' : T.prize?.includes(i) ? 'carFlat' : kinds[(i + (T.back ? 1 : 0)) % 3], a = s + i * (RAIL.len + RAIL.gap); T.cars.push({ i, T, kind, s: a, mid: a + RAIL.len / 2, top: kind === 'carFlat' ? 3.03 : 4, box: [] }); }
    this.T = T; this.frames(); return T;
  },
  guard(c, at) { const n = Game.wave, e = this.add('ward', { car: c, s: c.s + at, u: this.T.x, h: c.top, hp: 3 + Math.floor(n / 4), mid: this.T.x }); e.to = this.T.x; e.cool = 1.6; return e; },
  part() { for (const e of this.foes) if (e.car?.T) e.gone = true; this.T = null; },
  // 自分の列車で、降りてもよい車両
  mine() { let i = Math.max(this.car(this.s).i, this.lost && this.across ? this.lost : 0); if (this.burn && this.cars[i] === this.burn.c) i--; return Math.max(0, i); },
  rope(why) { const G = Game; this.grip = null; G.inv = 0; this.hurt(12, Player.p); if (G.dead) return; G.inv = 2; this.haul = { t: 0, s: this.s, u: this.u, h: this.h, c: this.cars[this.mine()] }; this.air = true; G.sfx(why, 1.2); Sound.whoosh(0.8); Sound.tone(0.2, 500, 1600, 0.5, 'sawtooth'); },
  horn(p = 1, f = 311) { for (const [w, l] of [[0, 0.35], [450, 0.9]]) setTimeout(() => { for (const k of [1, 1.26, 1.5]) Sound.tone(0.10 * p, f * k, f * k * 0.985, l, 'sawtooth'); }, w); },

  siding(dt) {
    const G = Game, d = this.base + this.s, z = this.yard(d), calm = this.clear > 0 || G.dead; let T = this.T; if (T && (T.z !== z || this.clear > 0 && !this.aside)) { if (this.aside && !calm && !this.haul && this.fall <= 0) this.rope('ワイヤーで戻れ!'); this.part(); T = null; }
    const F = this.burn; if (F) { F.t += dt; if (!T || F.t > 15) F.out = (F.out || 0) + dt; if (F.out > 1.6) this.burn = null; else this.blaze(F, dt); }
    if (!z || this.clear > 0) return;
    if (z.step === 0 && d > z.a + 26) { z.step = 1; for (const e of this.foes) if (e.kind === 'bike') e.leave = true; if (z.kind === 'twin') { T = this.make(z, 4 + (G.wave > 4 ? 1 : 0), 0, 14, { hold: 38 }); this.move(this.s - 24 - this.tip2()); this.guard(T.cars[T.cars.length - 2], 5); if (G.wave > 1) this.guard(T.cars[1], 9); if (G.wave > 5) this.guard(T.cars[0], 9); G.sfx('隣に敵の列車!!', 1.4); this.horn(0.8); } else { T = this.make(z, 6, this.s + 175, -50, { back: true, live: false }); G.sfx('前から列車だ!!', 1.4); this.horn(0.7, 370); } }
    if (!T && z.step === 2 && z.b - d > 330) { z.step = 3; T = this.make(z, 6, this.s + 55, -9, { back: true, prize: [1, 4] }); for (const i of T.prize) T.cars[i].prize = true; if (G.wave > 1) this.guard(T.cars[3], 9); G.sfx('貨物列車も来た!', 1.2); this.horn(0.7, 233); }
    if (!T) return;
    // 動かす。twin は並んで待ち、乗ると前へ運ぶ
    const aside = this.aside, last = this.cars[this.cars.length - 1]; if (!T.back) { const on = aside && !this.air; if (on) T.rode = true; const want = on ? (this.s > last.s - 14 ? 0 : 3.2) : clamp((T.hold - (T.front - this.s)) * 1.3, -9, 14); T.v = damp(T.v, want, 3, dt); }
    const m = T.v * dt; this.shift(m); if (aside && !(this.air && this.leap) && !this.haul && this.fall <= 0) this.s += m;
    // 音と風
    const near = this.s > T.cars[0].s - 6 && this.s < T.front + 6; if (near && (T.z1 = (T.z1 || 0) - dt) < 0) { T.z1 = T.live ? 0.34 : 0.17; Sound.burst(T.live ? 0.08 : 0.24, T.live ? 700 : 1300, 220, 0.2, 'lowpass'); Sound.tone(0.07, 120, 60, 0.07); }
    if (near && !T.live) { G.shake = Math.max(G.shake, 0.42); if (!this.air && this.fall <= 0) this.vu -= T.side * (this.low ? 5 : 15) * dt; if (!T.said) { T.said = true; Sound.whoosh(1); G.sfx('すごい風だ!', 1.1); } }
    // 火がつく
    if (z.kind === 'twin' && z.step === 1 && T.front > this.s + 8) { z.step = 2; this.light(); }
    // 荷物
    if (aside && !this.air) for (const c of T.cars) if (c.prize && Math.abs(this.s - c.s - 7.5) < 2) { c.prize = false; G.score += 500; G.heal(35); this.energy = 100; Sound.heal(); G.sfx('回復の荷物!! +500', 1.4); }
    // 戻りそこねた時
    if (aside && !this.haul && this.fall <= 0 && !G.dead) { if (d > z.b - SIDE.fan - 5 || d < z.a + SIDE.fan * 0.7 || this.s < this.cars[this.lost && this.across ? this.lost : 0].s + 3) this.rope('ワイヤーで戻れ!'); }
    if (T.back && T.front < this.s - 45) { const fast = !T.live; this.part(); if (fast) z.step = 2; }
  },
  tip2() { const C = this.T.cars; return C[C.length - 1].s + RAIL.len; },
  move(s) { this.shift(s); },
  shift(m) { const T = this.T; T.at += m; for (const c of T.cars) { c.s += m; c.mid += m; for (const b of c.box) b.s += m; } for (const e of this.foes) if (e.car?.T === T) e.s += m; T.front = T.cars[T.cars.length - 1].s + RAIL.len; },
  light() { if (this.cut || this.wreck || this.lost && !this.across || this.grip) return; const i = this.car(this.s).i, N = this.cars.length - 1; for (const k of [i + 1, i + 2]) { const c = this.cars[k]; if (k >= N || this.foes.some((e) => e.car === c && (e.hide || e.kind === 'brute')) || c.cutter) continue; for (const e of this.foes) if (e.car === c) this.down(e, 0); this.burn = { c, t: 0 }; const p = this.W(c.mid, 0, c.top); this.boom(p, 3); this.spark(p, 40, 13); Sound.explode(0.9); Game.addShake(0.7); Game.sfx('前の車両が燃えた!!', 1.4); return; } },
  // 燃える車両は通れない
  blaze(F, dt) {
    const c = F.c, x = this.s - c.s, G = Game; if ((F.z = (F.z || 0) - dt) < 0) { F.z = 0.22; if (Math.abs(this.s - c.mid) < 30) Sound.burst(0.07, 500, 160, 0.3, 'lowpass'); } if (F.out || this.aside || Math.abs(this.u) > 1.5 || x < 0.9 || x > RAIL.len - 0.9 || this.h > c.top + 1.9 || this.fall > 0 || this.haul || G.dead || this.clear) return;
    this.hurt(8, Player.p); this.air = false; this.h = c.top; this.vh = 0; if (x < 10) { this.s = c.s + 0.5; this.vs = -4; } else { this.s = c.s + RAIL.len - 0.6; this.vs = 3; } if (!(F.said > F.t)) { F.said = F.t + 2; G.sfx('熱い! 通れない!', 1.1); }
  },
  loose(c) { return !this.yard(this.base + this.s + 50, 110) && loose.call(this, c); },
  call() { if (this.yard(this.base + this.s, 60)) return; call.call(this); },
  pace() { const z = this.yard(this.base + this.s); return pace.call(this) * (z ? z.kind === 'twin' ? 0.86 : 0.72 : 1); },
  slip() { if (this.T) this.back = this.mine(); slip.call(this); if (this.T) this.back = this.mine(); },
  brute(e, dt, calm) { brute.call(this, e, dt, calm || this.aside); },

  // ---- 描く ----
  drawSide(near) {
    const X = Cosmos, d0 = this.base + this.s, t = Game.time; for (const z of this.yards) { if (z.a > d0 + 240 || z.b < d0 - 40) continue;
      for (let k = Math.max(Math.ceil(z.a / 6), Math.floor((d0 - 24) / 6)); k * 6 < Math.min(z.b, d0 + 180); k++) { const A = this.sideAt(z, k * 6), B = this.sideAt(z, k * 6 + 6), w = minus(B, A), m = plus(A, w, 0.5); Dune.put('railBed', m, Space.turnTo(Math.atan2(-w[0], -w[2]), Math.atan2(w[1], Math.hypot(w[0], w[2])), 0), [1, 1, V.len(w) / 6], { lit: Gorge.lit(plus(m, [0, 0.3, 0])) }); }
      for (const [d, r] of [[z.a, Math.PI], [z.b, 0]]) { const A = this.sideAt(z, d - 3), B = this.sideAt(z, d + 3), w = minus(B, A), p = plus(A, w, 0.5), q = Q.yaw(Math.atan2(-w[0], -w[2]) + r + Math.PI); if (!near(p, 260)) continue; Dune.put('tunMouth', p, q, [0.72, 0.78, 0.8], { lit: 0.6, glow: 1 }); Dune.put('sidHole', plus(p, Q.rot(q, [0, 0, 0.6])), q, [0.74, 0.8, 1], { lit: 0 }); } }
    const T = this.T; if (T) for (const c of T.cars) { const e = this.base + c.mid; if (e < T.z.a - 5 || e > T.z.b + 5 || !near(c.p, 220)) continue; const q = T.back ? Q.mul(c.q, Q.yaw(Math.PI)) : c.q, l = c.lit = (Gorge.lit(plus(c.p, Q.rot(c.q, [0, 4.2, -5]))) + Gorge.lit(plus(c.p, Q.rot(c.q, [0, 4.2, 5])))) / 2; Dune.put(c.kind, c.p, q, 1, { lit: l, seed: c.i + 3 }); for (const v of [-5.2, 5.2]) Dune.put('bogie', plus(c.p, Q.rot(c.q, [0, 0.20, v])), c.q, 1, { lit: l });
      if (c.prize) { const p = this.W(c.s + 7.5, T.x, c.top); Dune.put('sidCrate', p, c.q, 1.25, { lit: l, glow: 1.5 + Math.sin(t * 6) }); X.light(plus(p, [0, 0.9, 0]), 1.5, [0.06, 0.6, 0.22]); for (let i = 0; i < 5; i++) X.light(plus(p, [0, 1.4 + i * 0.75, 0]), 0.3, [0.05, 0.5 - i * 0.08, 0.2 - i * 0.03]); }
      if (c.kind === 'loco') { const f = (v) => plus(c.p, Q.rot(q, v)); if (T.back) { X.light(f([0, 2.9, -8]), 1.4, [7, 5.2, 3]); X.light(f([0, 2.9, -8.5]), 5, [0.5, 0.36, 0.2]); } for (const s of [-1, 1]) if (R() < 0.6) X.light(plus(f([s * 1.05, 4.9, 5.4]), this.dir(c.yaw), -R() * 3), 0.5 + R() * 0.7, [0.55, 0.20, 0.06]); } }
    const F = this.burn; if (F && near(F.c.p, 120)) { for (let i = 0; i < 6; i++) X.light(this.W(F.c.s + 1.5 + i * 2.4, 0, F.c.top + 0.8), 2.6, [0.55, 0.17, 0.03].map((x) => x * (0.8 + 0.2 * Math.sin(t * 13 + i * 2)) * (F.out ? 1 - F.out / 1.6 : 1))); const c = F.c, k = Math.min(1, F.t * 2) * (F.out ? 1 - F.out / 1.6 : 1); for (let i = 0; i < 96; i++) { const f = (t * (1.1 + (i % 5) * 0.12) + i * 0.381) % 1, s = c.s + 0.9 + (i * 5.77) % 13.4 - f * 1.8, u = ((i * 0.618) % 1 - 0.5) * 2.7, p = this.W(s, u + Math.sin(t * 5 + i) * 0.12, c.top + 0.15 + f * (2.2 + (i % 7) * 0.22)), h = (1 - f) * k; if (near(p, 2.5)) continue; if (i % 4 === 3) X.light(plus(p, [0, 1.2 + f * 1.6, 0]), 0.7 + f * 1.4, [0.05, 0.042, 0.038], 4, null, 0.55 * h * Math.min(1, f * 5), i * 0.17); else X.light(p, 0.45 + 0.55 * (1 - f), [2.0 * h, 0.62 * h * (1 - f * 0.6), 0.10 * h * h], 0, [0, 0.5 + f * 0.3, 0]); } }
  },
  sideTip() {
    const z = this.yard(this.base + this.s), T = this.T; if (!z || !T || this.clear || this.haul) return ''; const M = Touch.on, r = (k) => (k > 0 ? '右' : '左'), key = (k) => M ? `スティックを${r(k)}へ倒して「ジャンプ」` : `${k > 0 ? '→' : '←'} を押しながらスペース`, left = z.b - SIDE.fan - 5 - this.base - this.s;
    if (!T.live) return `<b>急行が来る！</b>${M ? '「伏せる」を押して' : '↓ を押して'}、風にたえろ`; if (this.aside) { if (left < 90) return `<b>線路が分かれる！</b>${key(-T.side)}で、もとの列車へ戻れ`; if (T.back) return T.cars.some((c) => c.prize && c.s + 9 > this.s - 25) ? '<b>緑の荷物を取れ！</b>うしろへ運ばれすぎる前に戻れ' : `<b>急いで戻れ！</b>${key(-T.side)}`; return this.burn && this.s < this.burn.c.s + RAIL.len + 1 ? '<b>火を通りこせ！</b>隣の列車が、前へ運んでくれる' : `<b>今だ、戻れ！</b>${key(-T.side)}`; }
    if (left < 60 || T.cars[0].s > this.s + 8 || T.front < this.s) return ''; if (T.back) return T.cars.some((c) => c.prize && c.s > this.s - 8) ? `<b>緑の荷物を積んでいる！</b>${key(T.side)}で、跳び移れ` : ''; return this.burn && this.s < this.burn.c.s + RAIL.len ? `<b>隣の列車へ跳べ！</b>${key(T.side)}` : '';
  },
}); 
Object.defineProperty(Rail, 'aside', { get() { return this.over(this.u); } }); }      // Object.assign は get を値にしてしまう
