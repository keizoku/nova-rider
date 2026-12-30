'use strict';
// 列車の終わり。先頭の車両で、秘密の箱（「黒い太陽」の設計図）を奪う
//   取ったとたんに列車が暴走する。線路の先の橋は落ちている。仲間の貨物列車が横に並ぶので、跳び移る
//   乗り移ると、暴走列車は横を追いこしていき、谷へ落ちて爆発する。貨物列車は、がけの小さなトンネルから、夜の町へ向かう
//   隣の線路は js/siding.js の yards と T をそのまま使う。箱を取った時に、まだ見えていない先の道を作りかえる
const HEIST = { sight: 475, len: 780, late: 300, lead: 122, speed: 1.42 };
Object.assign(BEASTS, {
  loot() { const S = new Shape(); S.box(0, 0.24, 0, 0.40, 0.22, 0.17, [0.24, 0.25, 0.27], METAL); S.both((s) => { S.box(s * 0.30, 0.24, 0, 0.035, 0.235, 0.185, [0.45, 0.32, 0.09], METAL); S.tube([s * 0.10, 0.46, 0], [s * 0.10, 0.54, 0], 0.017, 0.017, STEEL, METAL, 6); }); S.tube([-0.10, 0.54, 0], [0.10, 0.54, 0], 0.02, 0.02, STEEL, METAL, 6); for (const z of [-1, 1]) { S.box(0, 0.26, z * 0.175, 0.20, 0.03, 0.006, [0.15, 0.8, 1], LAMP(4)); S.disc([[z * 0.172, 0.05], [z * 0.18, 0.05]], [1, 0.45, 0.08], LAMP(3), 14, 0.13, 0); } return S; },
});
{ const S = { reset: Rail.reset, siding: Rail.siding, frames: Rail.frames, pace: Rail.pace, band: Rail.band, bounds: Rail.bounds, slip: Rail.slip, reel: Rail.reel, sideTip: Rail.sideTip, drawSide: Rail.drawSide, call: Rail.call };
Object.assign(Rail, {
  flee: null, fade: 0,
  reset(keep) { this.flee = null; this.fade = 0; S.reset.call(this, keep); },
  // 箱を取った
  take() {
    const G = Game, d = this.base + this.s; if (this.T) this.part(); G.score += 800; this.gates = this.gates.filter((g) => g.low); this.kegs = []; for (const e of this.foes) if (e.kind === 'bike') e.leave = true; G.addShake(0.7);
    this.flee = { t: 0, z: this.redraw(d), aboard: false, lead: 0, lv: 0, siren: 0.6, step: 0 }; for (const [w, f] of [[0, 660], [110, 880], [220, 1320]]) setTimeout(() => Sound.tone(0.13, f, f, 0.22, 'triangle'), w); setTimeout(() => { Sound.explode(0.6); Sound.clank(); }, 450);
    G.banner('秘密の設計図を奪った!!', 'ブレーキが壊れた！ この列車は、もう止まらない'); for (let i = 0; i < (G.wave > 3 ? 2 : 1); i++) this.add('hawk', { s: this.s + 45 + i * 8, u: i ? -4 : 3, h: 13, hp: 4, r: 1.0, dive: 0 });
  },
  // まだ見えていない先の道を、まっすぐな2本の線路と、落ちた橋に作りかえる
  redraw(d) {
    const T = Gorge.turns, edge = d + HEIST.sight, L = [...Gorge.tuns, ...Gorge.vals.map((v) => [v.a, v.b]), ...this.hills.map((h) => [h.a, h.b]), ...this.yards.map((z) => [z.a, z.b]), ...T.plan.map((b) => [b.s - 25, b.s + b.L + 25])]; let a = edge; for (let n = 0; n < 2; n++) for (const [p, q] of L) if (p < a && q + 20 > a && p < edge) a = q + 20;
    Gorge.tuns = Gorge.tuns.filter((t) => t[0] < edge); Gorge.vals = Gorge.vals.filter((v) => v.a < edge); this.hills = this.hills.filter((h) => h.a < edge); this.yards = this.yards.filter((z) => z.a < edge); T.plan = T.plan.filter((b) => b.s - 25 < edge); Gorge.dives = Gorge.dives.filter((v) => v[0] < a); this.gates = this.gates.filter((g) => g.d < edge);
    a = Math.ceil(a / 6) * 6; const b = a + HEIST.len, side = Math.random() < 0.5 ? -1 : 1, z = { a, b, side, kind: 'flee', step: 9, xa: Gorge.wide(a, side) + 2.4, xb: Gorge.wide(b, side) + 2.4 }; this.yards.push(z);
    Gorge.vals.push({ a: b + 6, b: b + 226, tilts: [], g0: b + 20, g1: b + 205, told: this.gone0 }); z.g0 = b + 20; Gorge.zones.push(z); for (const k of [...Gorge.cells.keys()]) if (k * 16 > d + 440) Gorge.cells.delete(k); return z;
  },
  siding(dt) { if (this.flee) this.flight(dt); else S.siding.call(this, dt); },
  flight(dt) {
    const F = this.flee, G = Game, z = F.z, d = this.base + this.s, loco = this.cars[this.cars.length - 1]; F.t += dt; this.nextGate = 9; let T = this.T;
    if (!F.aboard && !G.dead) { if ((F.siren -= dt) < 0) { F.siren = 1.5; for (const w of [0, 260]) setTimeout(() => Sound.tone(0.12, w ? 620 : 880, w ? 620 : 880, 0.24, 'square'), w); } G.shake = Math.max(G.shake, 0.16); }
    if (Math.random() < dt * 30) for (const s of [-1, 1]) this.spark(this.W0(loco.s + 2 + Math.random() * 11, s * 0.95, 0.3), 2, 9);
    if (F.step === 0 && z.g0 - d < 900) { F.step = 1; G.sfx('この先の橋は、落ちている!!', 1.3); }
    // 仲間の列車が追いつく
    if (!T && !F.done && d > z.a + 26) { T = this.make(z, 5, 0, 16, { hold: 38, friend: true }); this.move(this.s - 24 - this.tip2()); this.horn(0.9, 370); G.sfx('カイの列車だ!!', 1.5); }
    if (T) {
      if (this.aside && !this.air && !this.haul && !F.aboard) { F.aboard = true; F.left = d; G.score += 500; G.heal(15); Sound.thud(0.5); G.sfx('跳び移った!!', 1.6); for (const e of this.foes) e.leave = true; }
      const want = F.aboard ? 0 : clamp((T.hold - (T.front - this.s)) * 1.3, -9, 14); T.v = damp(T.v, want, 3, dt); const m = T.v * dt; this.shift(m); if (this.aside && !(this.air && this.leap) && !this.haul && this.fall <= 0) this.s += m;
      if ((T.z1 = (T.z1 || 0) - dt) < 0) { T.z1 = 0.34; Sound.burst(0.08, 700, 220, 0.2, 'lowpass'); Sound.tone(0.07, 120, 60, 0.07); }
      if (!F.aboard && !this.haul && !G.dead && d > z.b - HEIST.late) { G.inv = 0; this.grip = null; this.fall = 0; this.hurt(20, Player.p); if (!G.dead) { G.inv = 2; const c = T.cars[1]; this.haul = { t: 0, s: this.s, u: this.u, h: this.h, c: this.near2(this.s) || c, to: T.x }; this.air = true; G.sfx('ワイヤーで飛びつけ!', 1.2); Sound.whoosh(0.8); Sound.tone(0.2, 500, 1600, 0.5, 'sawtooth'); } }
    }
    // 暴走列車は、横を追いこして先へ行く
    if (F.aboard) { F.lv = damp(F.lv, F.lead < HEIST.lead ? 27 : 0, 1.3, dt); const m = F.lv * dt; F.lead += m; this.end += m; for (const c of this.cars) { c.s += m; c.mid += m; for (const b of c.box) b.s += m; } for (const e of this.foes) if (e.car && !e.car.T) e.s += m; }
    for (const c of this.cars) if (c.drop !== undefined) c.drop += dt; else if (this.base + c.mid > z.g0 + 3) { c.drop = 0; if (c === loco) { G.sfx('谷へ落ちる!!', 1.6); Sound.tone(0.2, 700, 90, 1.6, 'sawtooth'); if (!F.aboard && !G.dead) { G.hp = 1; G.inv = 0; this.hurt(20, Player.p); } } }
    for (const c of this.cars) if (c.drop > 0.75 && !c.burst) { c.burst = true; const big = c === loco; this.boom(plus(c.p, [0, 4, 0]), big ? 9 : 5.5); this.boom(plus(c.p, [2, 9, 3]), big ? 6 : 3); this.spark(c.p, big ? 70 : 24, 20); Sound.explode(big ? 1 : 0.6); G.addShake(big ? 0.9 : 0.4);
      if (big && !this.clear && !G.dead) { this.clear = 5; F.done = true; for (const e of this.foes) e.leave = true; G.banner(G.label() + ' 突破!!', `設計図を奪い、暴走列車からのがれた ・ 得点 ${G.score}`); } }
    this.fade = this.clear ? Math.max(soft(z.b - 24, z.b - 5, d), 1 - soft(0.1, 0.8, this.clear)) : 0;
  },
  W0(s, u, h) { const c = this.car(s); return plus(c.p, Q.rot(c.q, [u, h, c.mid - s])); },
  // 落ちていく車両
  frames() { S.frames.call(this); if (this.flee) for (const c of this.cars) if (c.drop > 0) { const t = c.drop; c.p = plus(c.p, [0, -1.5 * t - 10 * t * t, 0]); c.q = Q.mul(c.q, Space.turnTo(0, -Math.min(1.3, t * 0.75), (c.i % 2 ? 1 : -1) * t * 0.3)); } },
  pace() { const F = this.flee; return F ? Math.max(S.pace.call(this), F.done ? 0.5 : HEIST.speed) : S.pace.call(this); },
  band(u) { const T = this.T, w = RAIL.half - 0.2; return this.flee?.aboard && T ? clamp(u, T.x - w, T.x + w) : S.band.call(this, u); },
  bounds() { const b = S.bounds.call(this); if (this.flee && !this.aside) b[0] = this.cars[this.cars.length - 1].s + 0.4; return b; },
  slip() { const F = this.flee; if (F && this.aside && this.T) { const c = this.near2(this.s); this.s = clamp(this.s, c.s + 1.5, c.s + RAIL.len - 1.5); this.u = this.T.x; this.h = c.top; this.vh = 0; this.air = false; this.hurt(8, Player.p); return; } S.slip.call(this); },
  reel(dt) { const w = this.haul; if (w.to === undefined) { S.reel.call(this, dt); return; } const k = Math.min(1, (w.t += dt) / CUT.wire), e = k * k * (3 - 2 * k), at = w.c.s + 6; this.s = lerp(w.s, at, e); this.u = lerp(w.u, w.to, e); this.h = lerp(w.h, w.c.top, e) + Math.sin(k * Math.PI) * 1.6; this.vs = this.vu = this.vh = 0; if (k >= 1) { this.haul = null; this.h = w.c.top; this.air = false; Sound.thud(0.5); } },
  call() { if (!this.flee) S.call.call(this); },
  drawSide(near) {
    S.drawSide.call(this, near); const X = Cosmos, t = Game.time, F = this.flee, loco = this.cars[this.cars.length - 1];
    if (!F && !this.clear && near(loco.p, 120)) Dune.put('loot', this.W0(this.end + 0.6, 0, 4), loco.q, 1.5, { lit: loco.lit ?? 1, glow: 1.4 + Math.sin(t * 6) });
    if (!F) return; const g = Q.yaw(this.yaw); if (!this.cockpit && !Game.dead) Dune.put('loot', plus(Player.p, Q.rot(g, [0, lerp(1.10, 0.62, this.duck), 0.30])), g, 0.72, { lit: this.car(this.s).lit ?? 1, glow: 1.6 });
    // 暴走する機関車の、炎と黒いけむり
    if (near(loco.p, 175)) for (let i = 0; i < 34; i++) { const f = (t * 1.2 + i * 0.381) % 1, p = this.W0(loco.s + 9 - f * 13 + (i % 5) * 0.7, ((i * 0.618) % 1 - 0.5) * 2.2, 4.0 + f * (2.2 + (i % 4) * 0.5)), h = 1 - f; if (near(p, 2.5)) continue; if (i % 2) X.light(p, 0.8 + f * 1.9, [0.045, 0.04, 0.038], 4, null, 0.5 * h * Math.min(1, f * 5), i * 0.17); else X.light(p, 0.35 + 0.4 * h, [2.0 * h, 0.6 * h * h, 0.1 * h * h]); }
    // 仲間の列車の、緑の灯
    if (this.T) for (const c of this.T.cars) for (const s of [-1, 1]) { const p = plus(c.p, Q.rot(c.q, [s * 1.3, c.top + 0.15, 0])); if (near(p, 90)) X.light(p, 0.5, [0.05, 0.9, 0.3].map((x) => x * (0.7 + 0.3 * Math.sin(t * 5)))); }
    for (const c of this.cars) if (c.burst && c.drop < 7) for (let i = 0; i < 6; i++) { const f = (t * 0.35 + i * 0.17) % 1; X.light(plus(plus(c.p, [0, 10 * c.drop * c.drop + 1.5 * c.drop - 12, 0]), [Math.sin(i * 2.4) * 4, f * 26, Math.cos(i * 2.4) * 4]), 4 + f * 6, [0.10, 0.075, 0.06], 4, null, 0.5 * (1 - f) * Math.min(1, f * 4), i * 0.17); }
  },
  sideTip() {
    const F = this.flee; if (!F) return S.sideTip.call(this); if (this.clear || this.haul) return ''; const T = this.T, M = Touch.on; if (F.aboard) return '<b>助かった！</b>暴走列車は、落ちた橋へ向かっている';
    if (T && this.fits() && T.front > this.s + 22) return `<b>隣の列車へ跳べ！</b>${M ? `スティックを${T.side > 0 ? '右' : '左'}へ倒して「ジャンプ」` : `${T.side > 0 ? '→' : '←'} を押しながらスペース`}`; return T ? '<b>カイの列車が追いついてくる！</b>横に並ぶのを待て' : '<b>列車が止まらない！</b>この先の橋は落ちている。仲間を待て';
  },
}); 
Object.defineProperty(Rail, 'left', { get() { const F = this.flee; return F ? Math.max(0, Math.round(F.z.g0 - this.base - this.s)) : this.cars.length ? Math.max(0, Math.round(this.end - this.s)) : 0; }, set(v) {} }); }
