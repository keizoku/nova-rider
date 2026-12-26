'use strict';
// 荒野の渓谷にかかる、縄の吊り橋。鳥で渡るとゆらゆら揺れ、途中で縄が切れはじめる
//   Gorge.rope = { a, b, … }。a〜b の地面が深く落ちこむ（地形は js/bridge.js の深い谷と同じ）。橋の上の場所は s（こちらの岸からの長さ m）で表す
//   1 渡る：板が揺れてかたむき、低い方へすべる。左右でふんばる  2 切れる：後ろから板が落ちてくる。走る
//   3 ぶら下がる：こちら側の縄が全部切れ、橋は向こう岸からぶら下がる。落ちてくる板に追いつかれる前に、駆け上がる
const ROPE = { len: 130, seg: 2.4, half: 1.65, sag: 7, slope: 1.04, cut: 0.30, snap: 0.66, lead: 15 };
const HEMP = [0.36, 0.25, 0.13], OLDWOOD = [0.20, 0.115, 0.06], COARSE = [0.92, 0, 0];
{ const seg = (skip, seed) => () => {
  const S = new Shape(), R = makeRng(seed), L = ROPE.seg / 2; for (let i = 0; i < 5; i++) { if (i === skip) continue; const z = -L + (i + 0.5) * ROPE.seg / 5, k = 0.7 + R() * 0.7; S.box((R() - 0.5) * 0.16, (R() - 0.5) * 0.03, z, 1.86 + R() * 0.16, 0.045, 0.17 + R() * 0.03, OLDWOOD.map((x) => x * k), COARSE); }
  S.both((s) => { S.tube([s * 1.72, -0.08, -L - 0.03], [s * 1.72, -0.08, L + 0.03], 0.06, 0.06, HEMP, COARSE, 6); S.tube([s * 2.12, 1.35, -L - 0.03], [s * 2.12, 1.35, L + 0.03], 0.055, 0.055, HEMP, COARSE, 6); S.tube([s * 2.06, 0.70, -L - 0.03], [s * 2.06, 0.70, L + 0.03], 0.028, 0.028, HEMP, COARSE, 5); for (const z of [-L / 2, L / 2]) { S.tube([s * 1.74, -0.1, z], [s * 2.12, 1.35, z], 0.028, 0.028, HEMP, COARSE, 5); S.box(s * 1.72, -0.03, z, 0.09, 0.09, 0.07, HEMP.map((x) => x * 0.8), COARSE); } S.tube([s * 1.74, -0.1, -L / 2], [s * 2.12, 1.35, L / 2], 0.018, 0.018, HEMP, COARSE, 4); }); return S; };
Object.assign(BEASTS, {
  ropeA: seg(-1, 3), ropeB: seg(2, 8), ropeC: seg(-1, 15),
  ropePlank() { return new Shape().box(0, 0, 0, 1.8, 0.045, 0.17, OLDWOOD, COARSE); },
  // 岸に立つ、丸太の門。-Z が谷の側
  ropeGate() {
    const S = new Shape(), R = makeRng(5), CL = [[0.42, 0.05, 0.03], [0.50, 0.33, 0.08], [0.03, 0.16, 0.17], [0.48, 0.42, 0.33]];
    S.both((s) => { S.path([[s * 2.62, -1.2, 0], [s * 2.55, 1.5, 0], [s * 2.42, 4.6, 0.05]], [0.27, 0.23, 0.18], OLDWOOD, COARSE, 10); for (const y of [0.02, 1.35, 3.9]) for (let i = 0; i < 3; i++) S.box(s * 2.5, y + i * 0.11 - 0.1, 0, 0.27, 0.05, 0.27, HEMP.map((x) => x * (0.75 + R() * 0.4)), COARSE); S.tube([s * 2.45, 4.2, 0], [s * 3.4, -0.4, 6.5], 0.055, 0.055, HEMP, COARSE, 6); S.path([[s * 3.4, -0.9, 6.7], [s * 3.4, 0.5, 6.4]], [0.17, 0.13], OLDWOOD, COARSE, 8); });
    S.path([[-3.3, 4.05, 0], [0, 4.2, 0.03], [3.3, 4.02, 0]], [0.15, 0.17, 0.14], OLDWOOD, COARSE, 10); for (let i = 0; i < 11; i++) { const x = -2.7 + i * 0.54, h = 0.5 + R() * 0.55, w = 0.15 + R() * 0.05; S.box(x, 4.0 - h, 0.05, w, h, 0.012, CL[i % 4].map((c) => c * (0.7 + R() * 0.5)), [0.95, 0, 0]); } return S;
  },
}); }

// ---- 場所を決める。曲がり角を1つ休ませて、まっすぐな谷を空ける ----
{ const get = Bend.get, gap = Gorge.gap, things = Gorge.things, R = () => Gorge.rails ? null : Gorge.rope;
  Bend.get = function (j) { return R() && R().skip === j ? null : get.call(this, j); };
  Gorge.gap = function (k) { const g = gap.call(this, k), r = R(); return g && r && g.c > r.a - 45 && g.c < r.b + 32 ? null : g; };
  Gorge.things = function (k) { const has = this.cells.has(k), L = things.call(this, k), r = R(); if (has || !r) return L; const F = L.filter((o) => o.d < r.a - 48 || o.d > r.b + 26); this.cells.set(k, F); return F; };
}
Object.assign(Gorge, {
  rope: null,
  // side は、手前の曲がり角の内側。その向こうは描けないので、渓谷をがけで閉じる
  lay() {
    const j = 1, b = Bend.get(j); this.rope = null; this.vals = []; if (!b) return; const a = Math.round(b.s + b.L + 46), A = a - 1, B = a + ROPE.len + 1;
    this.rope = { skip: j + 1, side: Math.sign(b.k), a, b: a + ROPE.len, A, B, S: B - A, ya: this.floor(A, 0), yb: this.floor(B, 0), xa: this.cx(A), xb: this.cx(B), s: 0, u: 0, z: 0, vz: 0, on: false, done: false, cut: -1, k: 0, hang: 0, fallen: new Map(), edge: 0, amp: 0.55, creak: 0, slips: [30, 13], told: 0, hop: 0, low: 0 };
    this.vals = [{ a, b: a + ROPE.len, tilts: [], g0: 1e9, g1: 1e9 }]; this.cells.clear();
  },
});
const Span = {
  // 橋の上の点。[横, 高さ, 奥, かたむき]。R.k で、張った形からぶら下がった形へ移る
  at(R, s) {
    const t = Game.time, f = clamp(s / R.S, 0, 1), m = Math.sin(f * Math.PI), q = R.S - s, w = t * 1.25 + s * 0.018, live = R.on || !R.done, near = Math.exp(-(((s - R.s) / 8) ** 2)) * (R.on ? 1 : 0);
    let x = lerp(R.xa, R.xb, f) + Math.sin(w) * R.amp * m, d = R.A + s, y = lerp(R.ya, R.yb, f) - ROPE.sag * 4 * f * (1 - f) + m * Math.sin(s * 0.42 - t * 5.2) * 0.13 * (R.amp + 0.3) - near * 0.4 * m, r = Math.sin(w + 0.7) * R.amp * 0.15 * m;
    if (R.k > 0) { const h = ROPE.slope + Math.sin(R.hang * 3.1) * 0.10 * Math.exp(-R.hang * 0.55), k = R.k; d = lerp(d, R.B - q * Math.cos(h), k); y = lerp(y, R.yb - q * Math.sin(h) + 3.5 * soft(0, 3.5, q) * (1 - soft(8, 26, q)), k); x = lerp(x, R.xb + Math.sin(t * 1.9) * q * 0.028, k); r = lerp(r, Math.sin(t * 1.9 + 0.6) * 0.13, k); }
    return [x, y, -d, live ? r : 0];
  },
  frame(R, s) { const a = this.at(R, s - 0.6), b = this.at(R, s + 0.6), p = this.at(R, s), w = minus(b, a).slice(0, 3); return { p: p.slice(0, 3), roll: p[3], yaw: Math.atan2(-w[0], -w[2]), pitch: Math.atan2(w[1], Math.hypot(w[0], w[2])) }; },
  snap(p, v = 1) { Sound.burst(0.9 * v, 3800, 500, 0.12); Sound.burst(0.5 * v, 900, 120, 0.35, 'lowpass'); Sound.tone(0.22 * v, 240, 60, 0.28, 'sawtooth'); if (p) Strider.chips(p, 9); },
};

// ---- 渡る ----
{ const S0 = { step: Strider.step, plot: Strider.plot, tips: Strider.tips, reset: Strider.reset, route: Strider.route };
Object.assign(Strider, {
  reset(keep) { Gorge.rope = null; Gorge.vals = []; this.lift = this.camUp = this.camFar = 0; S0.reset.call(this, keep); },
  plot() { S0.plot.call(this); Gorge.lay(); },
  route() { const r = S0.route.call(this), R = Gorge.rope; if (R && !R.done) r.marks = [{ d: (R.a + R.b) / 2, c: 'gap', r: 3.5 }]; return r; },
  step(dt, c) {
    const R = this === Strider ? Gorge.rope : null; this.camUp = damp(this.camUp || 0, R && R.on ? (R.k > 0 ? 0.40 : -0.13) : 0, 3.2, dt); this.camFar = damp(this.camFar || 0, R && R.on ? (R.k > 0 ? 2.6 : 1.4) : 0, 3, dt);
    if (!R || R.done || Game.dead && !R.on) { this.lift = damp(this.lift || 0, 0, 8, dt); return S0.step.call(this, dt, c); }
    if (R.on) return this.cross(dt, c, R);
    const left = R.A - this.d; if (left < 190) { this.wait = Math.max(this.wait, 2.5); this.trap = Math.max(this.trap, 4); this.crags = this.crags.filter((k) => k.d < R.a - 14 || k.d > R.b + 14); }
    this.plunge();
    if (left < 120 && !R.told) { R.told = 1; Game.sfx('吊り橋だ!', 1.2); Sound.tone(0.14, 392, 385, 0.5, 'sawtooth'); }
    if (left < 46) { const to = lerp(Gorge.cx(this.d), lerp(R.xa, R.xb, 0), 1) - Gorge.cx(this.d), m = lerp(1.1, 17, clamp((left - 5) / 41, 0, 1)), o = this.u - to; if (Math.abs(o) > m) this.u = damp(this.u, to + Math.sign(o) * m, 9, dt); this.burst = 0; this.skid = 0; if (left < 26) { c.boost = 0; this.buffer = 0; this.speed = damp(this.speed, 17, 2.2, dt); } }      // 橋の口へ、自然に寄せる
    S0.step.call(this, dt, c);
    if (this.d >= R.A && !this.drop && !Game.dead) { Object.assign(R, { on: true, s: this.d - R.A, u: clamp(this.u - (R.xa - Gorge.cx(this.d)), -1.2, 1.2), z: Math.max(0, this.h - R.ya), vz: this.air ? this.vh : 0 }); this.whirl = this.skid = 0; this.foes = this.foes.filter((e) => e.d < this.d); this.squawk([0.09, 0.09, 0.2], 1.1, 1, true); Sound.whoosh(0.7); }
  },
  // 谷へ走りこんだ敵は、落ちていく
  plunge() { for (const e of this.foes) if (e.hp > 0 && !e.gone && Gorge.dip(e.d, e.u) > 0.12) { if (e.kind === 'hawk' || e.kind === 'scout') { e.gone = true; e.hp = 0; continue; } Game.sfx('谷へ落ちた!', 1.1); this.fell(e, [0, -4, 0]); } this.foes = this.foes.filter((e) => e.hp > 0); },
  cross(dt, c, R) {
    const P = Player, G = Game, W = Math.min(8, G.wave), up = c.boost || this.burst > 0, hang = R.k > 0; G.time += dt; this.tip += dt; this.hurtT -= dt; this.kickCool -= dt; this.burst -= dt; this.safe -= dt; this.fade = Math.max(0, this.fade - dt * 1.6); this.recoil = Math.max(0, this.recoil - dt * 7); this.callT = Math.max(0, this.callT - dt); this.gone += this.speed * dt * 0.5; this.wait = Math.max(this.wait, 2); this.trap = Math.max(this.trap, 5); this.buffer -= dt; R.hop -= dt; R.low -= dt;
    if (!this.drop) {
      // 進む
      const hold = hang && R.k < 1, go = G.dead ? 0 : hold ? 0 : hang ? (c.slow ? 2.5 : up ? 8.6 : 4.6) : c.slow ? 7 : up ? 17.5 : 12.5; this.fast = !!up; this.speed = damp(this.speed, go, hang ? 5 : 1.9, dt); if (R.low > 0) this.speed = Math.min(this.speed, 0.4);
      if (this.buffer > 0 && R.hop <= 0 && !G.dead && !hold) { this.buffer = 0; if (hang) { R.hop = 0.34; R.jerk = 1.75; this.kickUp = 1; Sound.wing(); Sound.thud(0.25); this.chips(P.p, 4); } else if (R.z <= 0.02) { R.hop = 0.5; R.vz = 7.5; Sound.whoosh(0.4); Sound.wing(); } }
      if (R.jerk > 0) { const j = Math.min(R.jerk, 9 * dt); R.jerk -= j; R.s += j; }
      R.s += this.speed * dt; R.vz -= 24 * dt; R.z += R.vz * dt; if (R.z <= 0) { if (R.vz < -6) { Sound.thud(0.4); R.amp = Math.min(1.7, R.amp + 0.25); this.crouch = 0.4; } R.z = 0; R.vz = 0; }
      // 横へ。かたむいた方へすべる
      const F = Span.frame(R, R.s); if (!G.dead && R.z < 0.3) R.u += (c.x * (hang ? 3.6 : 4.8) + Math.sin(F.roll) * (hang ? 7 : 13)) * dt; const o = Math.abs(R.u) - ROPE.half; if (o > 0) { R.u = Math.sign(R.u) * ROPE.half; if (R.edge <= 0) { Sound.tone(0.12, 300, 160, 0.2, 'sawtooth'); this.squawk([0.09, 0.09], 1.2); } R.edge += dt; if (R.edge > 0.8 && c.x * R.u >= 0 && !G.dead) { G.sfx('足をすべらせた!!', 1.2); this.tumble(R); } } else R.edge = Math.max(0, R.edge - dt * 2);
      this.stage(dt, R, W, F);
      // 体を置く
      const g = Span.frame(R, R.s), cr = Math.cos(g.roll), q = Q.yaw(g.yaw), side = Q.rot(q, [R.u * cr, -Math.sin(g.roll) * R.u + 0.05, 0]), old = P.p; if (!this.drop) P.p = [g.p[0] + side[0], g.p[1] + side[1] + R.z, g.p[2] + side[2]]; P.v = P.p.map((x, i) => clamp((x - old[i]) / dt, -60, 60));
      this.d = -P.p[2]; this.h = P.p[1]; this.u = P.p[0] - Gorge.cx(this.d); this.vh = R.vz; this.air = R.z > 0.15 || hold; this.gliding = false; const was = this.yaw; this.yaw = damp(this.yaw, g.yaw - c.x * 0.2, 7, dt); P.yaw = damp(P.yaw, g.yaw, 6, dt); this.py = damp(this.py, g.yaw, 6, dt); this.spin = damp(this.spin, (this.yaw - was) / dt, 8, dt); this.roll = damp(this.roll, -g.roll * 1.15, 9, dt); this.lift = damp(this.lift || 0, g.pitch * (hang ? 0.92 : 0.8), 8, dt); this.twirl = damp(this.twirl, 0, 9, dt);
      this.crouch = damp(this.crouch, 0, 6, dt); this.wingK = damp(this.wingK, hold ? 1 : hang ? 0.75 + 0.25 * Math.sin(G.time * 9) : 0.35 + Math.min(0.5, R.edge) + R.amp * 0.15, 9, dt);
      if (!this.air && !G.dead) { this.phase += dt * GAIT.of(Math.max(this.speed, 5) * (hang ? 1.5 : 1), BIRD.size).cad; const s = Math.floor(this.phase * 2); if (s !== this.step0) { this.step0 = s; Sound.burst(0.20, 700, 180, 0.09, 'lowpass'); Sound.tone(0.10, 180 + Math.random() * 60, 90, 0.08, 'triangle'); if (R.cut >= 0 && Math.random() < 0.5) this.chips(plus(P.p, [0, -0.2, 0.6]), 2); } }
    } else { this.vh -= 24 * dt; this.h += this.vh * dt; const o = P.p; P.p = [o[0], this.h, o[2] + 1.5 * dt]; P.v = [0, this.vh, 0]; this.d = -P.p[2]; this.lift = damp(this.lift, -0.5, 2, dt); if (this.h < R.drop0 - 26) { R.on = false; R.done = true; this.pit = { c: R.B + 2, h: 0 }; this.lift = 0; this.climb(); this.py = this.yaw = P.yaw = Gorge.yaw(this.d); return; } }

    // 撃つ、火花、破片。地上の時と同じ
    this.aim(); this.cool -= dt; this.energy = Math.min(100, this.energy + (c.fire ? 9 : 34) * dt); if (c.fire && this.cool <= 0 && !G.dead && !this.drop) { if (this.energy > 4) this.shoot(); else { this.cool = 0.5; Sound.empty(); } }
    for (const e of this.foes) this.think(e, dt); this.plunge(); this.fly(dt); if (this.note && (this.note.t -= dt) <= 0) this.note = null; this.tail = null;
    for (const w of this.wrecks) { w.t += dt; w.v[1] -= 22 * dt; for (let i = 0; i < 3; i++) w.p[i] += w.v[i] * dt; w.a += w.w * dt; w.life = 2.6; } this.wrecks = this.wrecks.filter((w) => w.t < w.life);
    for (const b of this.bits) { b.t += dt; b.v[1] -= 14 * dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; } this.bits = this.bits.filter((b) => b.t < b.life).slice(-300); for (const b of this.booms) b.t += dt; this.booms = this.booms.filter((b) => b.t < b.life); for (const b of this.dust) { b.t += dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; } this.dust = this.dust.filter((b) => b.t < b.life);
  },
  // 切れて、落ちて、ぶら下がる
  stage(dt, R, W, F) {
    const G = Game, f = R.s / R.S; R.amp = Math.min(R.cut < 0 ? 1.15 : 1.5, R.amp + dt * (R.cut < 0 ? 0.13 : 0.25)); if ((R.creak -= dt) < 0) { R.creak = 0.4 + Math.random() * 0.6; Sound.tone(0.09, 130 + Math.random() * 110, 70, 0.4, 'sawtooth'); }
    if (R.cut < 0 && f > ROPE.cut) { R.cut = Math.max(0, R.s - 30); Span.snap(plus(F.p, [1.6, 1.2, 0])); G.sfx('縄が切れた!!', 1.5); G.addShake(0.5); R.amp = 1.5; this.squawk([0.09, 0.09, 0.09, 0.3], 1.25, 1, true); setTimeout(() => Span.snap(null, 0.7), 260); }
    if (R.cut >= 0) {
      if (R.k <= 0 || R.k >= 1) R.cut += (R.k > 0 ? 6.3 + W * 0.22 : 15.2 + W * 0.25) * dt; if (!G.dead && !(R.k > 0 && R.k < 1)) R.cut = Math.max(R.cut, R.s - (R.k > 0 ? 12.5 - W * 0.25 : 19)); for (let i = 0; i < Math.floor(R.cut / ROPE.seg); i++) if (!R.fallen.has(i)) { R.fallen.set(i, G.time); if (R.s - i * ROPE.seg < 40) { Sound.burst(0.28, 1300, 200, 0.16, 'lowpass'); if (i % 3 === 0) Span.snap(null, 0.35); } }
    }
    if (R.k <= 0 && f > ROPE.snap) { R.k = 0.0001; R.vk = 0.25; R.cut = Math.max(R.cut, R.s - ROPE.lead); G.sfx('橋が落ちる!!', 1.6); G.addShake(0.9); Span.snap(null, 1); setTimeout(() => Span.snap(null, 1), 150); Sound.collapse(); this.squawk([0.10, 0.5], 1.3, 1, true); }
    if (R.k > 0 && R.k < 1) { R.vk += dt * 1.6; R.k = Math.min(1, R.k + R.vk * dt); this.wingK = 1; if (R.k >= 1) { G.addShake(1); Sound.thud(1); Span.snap(null, 0.8); this.crouch = 0.8; this.chips(Player.p, 14); G.sfx('駆け上がれ!!', 1.6); } }
    if (R.k >= 1) {
      R.hang += dt; const q = R.S - R.s; if (R.slips.length && q < R.slips[0]) { R.slips.shift(); R.low = 0.38; R.s -= 1.9; R.jerk = 0; G.sfx('足場が抜けた!', 1.1); G.addShake(0.5); Sound.thud(0.6); this.chips(Player.p, 14); this.squawk([0.09, 0.16], 1.3, 1, true); R.planks = (R.planks || []).concat({ p: Player.p.slice(), t: G.time }); }
      if (q < 1.6 && !G.dead) { R.on = false; R.done = true; this.d = R.B + 0.4; this.h = Gorge.floor(this.d, this.u) + 0.4; this.vh = 10.5; this.air = true; this.float = BIRD.glide; this.speed = 22; this.py = Gorge.yaw(this.d); Player.p = [Gorge.cx(this.d) + this.u, this.h, -this.d]; for (let i = 0; i < Math.ceil(R.S / ROPE.seg); i++) if (!R.fallen.has(i)) R.fallen.set(i, G.time + i * 0.012); G.score += 1000; G.sfx('渡りきった!!', 1.5); G.heal(15); Sound.heal(); Sound.collapse(); this.squawk([0.10, 0.10, 0.10, 0.36], 1, 1, true); return; }
    }
    if (R.cut > R.s - 0.6 && !G.dead && !(R.k > 0 && R.k < 1)) { G.sfx('落ちる!!', 1.4); this.tumble(R); }
  },
  tumble(R) { this.drop = true; this.vh = 1.5; R.drop0 = this.h; this.wingK = 1; this.air = true; Sound.cry([0.10, 0.45], 0.9); Sound.whoosh(1); },
  tips() {
    const R = this === Strider && Gorge.rope, T = Touch.on; if (!R || R.done || this.drop) return S0.tips.call(this); if (!R.on) return R.A - this.d < 95 && R.A - this.d > 0 ? '<b>吊り橋だ！</b>ゆれるので、かたむく方と反対へふんばれ' : S0.tips.call(this);
    if (R.k > 0) return R.k < 1 ? '<b>つかまれ！</b>' : `<b>駆け上がれ！</b>${T ? '「加速」かスティックの上で走り、「ジャンプ」を連打' : '↑ で走り、スペースを連打'}`; if (R.cut >= 0) return `<b>橋が落ちていく！</b>${T ? '「加速」かスティックの上で' : '↑ か Shift で'}走れ`;
    const k = Span.at(R, R.s + 2)[3]; return Math.abs(k) > 0.05 ? `<b>${k > 0 ? '右' : '左'}へかたむく！</b>${T ? `スティックを${k > 0 ? '左' : '右'}へ` : k > 0 ? '← で' : '→ で'}ふんばれ` : '<b>ゆれる吊り橋</b>まん中を保って渡れ';
  },
  drawRope(t) {
    const R = Gorge.rope; if (!R || this.d < R.A - 330 || this.d > R.B + 60) return; const n = Math.ceil(R.S / ROPE.seg), L = R.S / n;
    for (const [d, x, y, r] of [[R.A - 0.8, R.xa, R.ya, 0], [R.B + 0.8, R.xb, R.yb, Math.PI]]) { const p = [x, y - 0.1, -d]; Dune.put('ropeGate', p, Q.yaw(Math.atan2(-(R.xb - R.xa), R.S) + r), 1, { lit: Gorge.lit(plus(p, [0, 2, 0])), seed: 3 }); }
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * L, cut = R.fallen.get(i), ft = cut === undefined ? -1 : t - cut; if (ft > 2.8) continue; const a = Span.at(R, i * L), b = Span.at(R, (i + 1) * L), w = minus(b, a), l = Math.hypot(w[0], w[1], w[2]), p = [0, 1, 2].map((k) => (a[k] + b[k]) / 2); let pitch = Math.atan2(w[1], Math.hypot(w[0], w[2])), roll = -(a[3] + b[3]) / 2;
      if (ft > 0) { p[1] -= 8 * ft * ft; p[2] += ft * 1.5; pitch -= ft * (0.8 + (i * 7 % 5) * 0.35); roll += ft * ((i * 3 % 5) - 2) * 0.5; } Dune.put(['ropeA', 'ropeB', 'ropeC'][i * 5 % 7 === 3 ? 1 : i % 2 * 2], p, Space.turnTo(Math.atan2(-w[0], -w[2]), pitch, roll), [1, 1, l / ROPE.seg * 1.01], { lit: ft > 0 ? 1 : Gorge.lit(p), seed: i });
    }
    for (const o of R.planks || []) { const f = t - o.t; if (f < 3) for (const s of [-1, 1]) Dune.put('ropePlank', plus(o.p, [s * f * 0.8, -8 * f * f, 1 + f * 2]), Space.turnTo(s * f, f * 4 * s, f * 3), 1, { lit: 1, seed: s }); }
  },
}); }
