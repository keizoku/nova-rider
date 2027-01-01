'use strict';
// 雪山の大渓谷。雪のジャンプ台から、深い谷を跳び越える。台の先での速さが足りないと、谷へ落ちる
//   Gorge.chasm = { a, b, skip, … }。a が台の先、a〜b の地面が深く落ちこむ（地形は js/bridge.js の深い谷と同じ）
//   谷の幅は、need の速さでちょうど届くように、先に飛んでみて決める。雪崩は谷へ落ち、向こう岸で、もう一度起きる
const VAULT = { ramp: 34, skirt: 18, high: 5.5, half: 7, lane: 4.6, need: 41.7, aim: 43, g: 11, run: 200, cruise: 35, boost: 50, slip: 5, kick: 1.8 };
// 台の表面が、ふつうの坂よりどれだけ高いか。z は台の先までの距離。手前のすそは、雪の下へもぐる
VAULT.rise = (z) => z < VAULT.ramp ? VAULT.high * ((VAULT.ramp - z) / VAULT.ramp) ** 2 : -3.8 * ((z - VAULT.ramp) / VAULT.skirt) ** 2;
VAULT.up = 2 * VAULT.high / VAULT.ramp - FROST_SLOPE;      // 台の先の、上向きの傾き
Object.assign(BEASTS, {
  // 雪のジャンプ台。台の先の地面が原点、前が -Z
  vaultRamp() {
    const S = new Shape(), V0 = VAULT, N = 20, top = (z) => FROST_SLOPE * z + V0.rise(z), zs = Array.from({ length: N + 1 }, (_, i) => (V0.ramp + V0.skirt) * (1 - i / N)), W = V0.half, SNOW = [0.66, 0.72, 0.80], ICE = [0.24, 0.45, 0.60];
    for (let i = 0; i < N; i++) S.hull([zs[i], zs[i + 1]].map((z) => { const y = top(z), k = Math.max(0, y - FROST_SLOPE * z); return [[-W - 0.5 - k * 0.5, y - k - 3, z], [-W, y, z], [W, y, z], [W + 0.5 + k * 0.5, y - k - 3, z]]; }), i === N - 1 ? ICE : SNOW, [0.9, 0, 0]);
    // 前へ向いた、オレンジの矢じるし
    for (let j = 0; j < 5; j++) { const z0 = 29 - j * 6, P = (x, z) => [x, top(z) + 0.05, z], Q0 = (x, z) => [x, top(z) - 0.05, z]; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x0 = s * i * 1.3, x1 = s * (i + 1) * 1.3, a = z0 + i * 1.1, b = z0 + (i + 1) * 1.1; S.hull([[x0, a], [x1, b]].map(([x, z]) => [Q0(x, z - 1.3), P(x, z - 1.3), P(x, z), Q0(x, z)]), [0.85, 0.26, 0.04], PAINTED); } }
    S.box(0, top(0) - 0.12, 0, W, 0.10, 0.22, [0.95, 0.35, 0.06], LAMP(1.3)); return S;
  },
});

// ---- 場所を決める。曲がり角を1つ休ませて、長い助走と谷を空ける ----
Object.defineProperty(Gorge, 'rift', { get() { return this.ice && !this.rails ? this.chasm : null; } });
Object.assign(Gorge, {
  chasm: null,
  cleave() {
    this.chasm = null; const j = this.short0 ? 1 : Sled.trip.rift || 2, p = Bend.get(j - 1); if (!p) return; const V0 = VAULT, a = Math.round(p.s + p.L + V0.run), ya = this.floor(a, 0), yaw = this.yaw(a);
    let d = a, h = ya + V0.high, v = V0.aim * V0.up; for (let i = 0; i < 600 && !(d > a + 20 && h <= this.floor(d, 0)); i++) { d += V0.aim / Math.hypot(1, this.slope(d)) / 60; v -= V0.g / 60; h += v / 60; }
    const b = d + 2.2; this.chasm = { a, b, ya, yaw, skip: j, side: Math.sign(p.k), x: this.cx(a), hole: { c: (a + b) / 2, h: (b - a) / 2, big: true }, told: 0 }; this.vals = [{ a, b, tilts: [], g0: 1e9, g1: 1e9 }]; this.cells.clear();
  },
  // 台の上から見た場所。f は台の先まで（手前がマイナス）、s は横
  onRamp(r, d, u) { const x = this.cx(d) + u - r.x, z = d - r.a, c = Math.cos(r.yaw), n = Math.sin(r.yaw); return { f: z * c - x * n, s: x * c + z * n }; },
});
{ const get = Bend.get, gap = Gorge.gap, things = Gorge.things, over = Gorge.over, reset = Strider.reset;
  Bend.get = function (j) { return Gorge.rift?.skip === j ? null : get.call(this, j); };
  Gorge.gap = function (k) { const g = gap.call(this, k), r = this.rift; return g && r && g.c > r.a - 215 && g.c < r.b + 130 ? null : g; };
  Gorge.things = function (k) { const has = this.cells.has(k), L = things.call(this, k), r = this.rift; if (has || !r) return L; const F = L.filter((o) => o.d < r.a - (o.tall ? 110 : 150) || o.d > r.b + (o.tall ? 95 : 70)); this.cells.set(k, F); return F; };
  Gorge.over = function (d, u) { const r = this.rift; return r && d > r.a && d < r.b && this.dip(d, u) > 0.06 ? r.hole : over.call(this, d, u); };
  Strider.reset = function (keep) { Gorge.chasm = null; reset.call(this, keep); };
}

// ---- 助走、踏み切り、飛ぶ、届く、落ちる ----
{ const S0 = { step: Sled.step, tips: Sled.tips, reset: Sled.reset, route: Sled.route, goal: Sled.drawGoal };
Object.assign(Sled, {
  flying: false, rush: false, pitchUp: 0, sail: 0,
  reset(keep) { S0.reset.call(this, keep); Gorge.short0 = Game.short; Gorge.cleave(); Object.assign(this, { flying: false, rush: false, pitchUp: 0, sail: 0, tapped: -9, across: false, again: false, wind: 0 }); },
  route() { const r = S0.route.call(this), c = Gorge.rift; if (c && this.d < c.b) r.marks.push({ d: (c.a + c.b) / 2, c: 'gap', r: 4 }); return r; },
  // ジャンプ台の高さ。台の外では、とても低い値
  kicker(d, u) { const r = Gorge.rift; if (!r || this.flying || d < r.a - 72 || d > r.a + 10) return -1e9; const { f, s } = Gorge.onRamp(r, d, u); return f < -VAULT.ramp - VAULT.skirt || f > 0.3 || Math.abs(s) > VAULT.half ? -1e9 : r.ya - FROST_SLOPE * f + VAULT.rise(-f); },
  // 雪崩が落ちていく、がけのふち
  brink() { const r = Gorge.rift, L = Gorge.last; return r && !this.again ? r.a - 3 : L.c - L.h + 2; },
  step(dt, c) {
    const r = Gorge.rift, V0 = VAULT, G = Game; if (!r || this.clear || this.d > r.b + 260) { this.rush = false; this.sail = damp(this.sail, 0, 3, dt); return S0.step.call(this, dt, c); }
    const left = r.a - this.d; this.rush = left > 0 && left < V0.run - 5; if (left < 230 && this.d < r.b + 90) this.wait = Math.max(this.wait, 2);
    if (this.rush && !r.told && !G.dead) { r.told = 1; G.sfx('大渓谷だ!!', 1.4); for (const w of [0, 180, 360]) setTimeout(() => Sound.tone(0.15, 587, 587, 0.13, 'square'), w); }
    if (this.rush && !this.air) {
      const at = Gorge.onRamp(r, this.d, this.u), to = lerp(V0.lane, 15, clamp((-at.f - V0.ramp - 14) / 50, 0, 1)); if (Math.abs(at.s) > to) this.u += damp(at.s, Math.sign(at.s) * to, 7, dt) - at.s;      // 台の口へ、自然に寄せる
      if (at.f > -75) { if (this.buffer > 0) this.tapped = G.time; this.buffer = 0; }
    }
    const was = this.d, flew = this.flying; S0.step.call(this, dt, c); if (G.dead && !flew) return;
    const k = Gorge.onRamp(r, this.d, this.u); this.pitchUp = damp(this.pitchUp, !this.air && k.f > -V0.ramp && k.f < 1 ? Math.atan(2 * V0.high * (k.f + V0.ramp) / V0.ramp ** 2) : 0, 14, dt);
    if (this.rush && k.f > -V0.ramp && !this.air && Math.random() < dt * 50) this.puff(plus(Player.p, [(Math.random() - 0.5) * 2, 0.2, 1]), 1.5);
    // 踏み切り
    if (was <= r.a && this.d > r.a && !flew) {
      const good = G.time - this.tapped < 0.42; this.flying = this.air = true; this.from = this.d; this.coyote = 0; this.h = Math.max(this.h, r.ya + V0.high - 0.4); this.vh = this.speed * V0.up + (good ? V0.kick : 0); Sound.whoosh(1); Sound.thud(0.5); G.addShake(0.35); for (let i = 0; i < 14; i++) this.puff(plus(Player.p, [(Math.random() - 0.5) * 4, Math.random(), Math.random() * 3]), 1.9);
      G.sfx(good ? '踏み切り成功!!' : this.speed < V0.need - 2 ? '速さが足りない!' : '跳んだ!!', 1.4); if (good) { G.score += 200; Sound.tone(0.14, 880, 1320, 0.18, 'triangle'); }
    }
    if (this.flying) {
      if ((this.wind -= dt) < 0) { this.wind = 0.2; Sound.burst(0.13, 900 + this.speed * 18, 500, 0.36); }
      if (!this.air) this.touch(r);
    }
    if (!this.air) this.flying = false; if (this.d > r.a - 60 && this.d < r.b + 200) this.plunge(); this.sail = damp(this.sail, this.flying ? 1 : 0, this.flying ? 2.4 : 3.5, dt);
    // 谷の向こうの斜面も、くずれだす
    if (!this.again && !this.air && this.d > r.b + 92) { this.again = true; this.over = 0; this.snow = r.b + 6; G.sfx('こっちの山もくずれた!!', 1.3); G.addShake(0.7); Sound.collapse(); }
  },
  // 向こう岸に着いた
  touch(r) {
    const G = Game, m = Math.round((this.d - this.from) * Math.hypot(1, Gorge.slope(this.d))); this.flying = false; if (this.across) return; this.across = true; G.addShake(this.short1 ? 0.9 : 0.6); Sound.thud(1); Sound.heal(); this.crouch = 0.8; for (let i = 0; i < 26; i++) this.puff(plus(Player.p, [(Math.random() - 0.5) * 6, Math.random() * 1.5, (Math.random() - 0.3) * 5]), 2.4);
    if (this.short1) { this.speed *= 0.6; G.score += 600; G.sfx(`ぎりぎり届いた!! ${m}m`, 1.3); } else { G.score += 1000 + Math.max(0, m - 100) * 10; G.sfx(`とび越えた!! ${m}m`, 1.4); } G.heal(10);
  },
  tips() {
    const r = Gorge.rift, T = Touch.on, left = r ? r.a - this.d : -1; if (this.flying) return this.drop ? '' : '<b>大渓谷</b>向こう岸まで届け！'; if (!this.rush || this.drop || this.whirl > 0 || left < 0) return S0.tips.call(this);
    const need = Math.round(VAULT.need * 3.6 / 5) * 5, now = Math.round(this.speed * 3.6 / 5) * 5; return this.speed >= VAULT.need ? `<b>いける！ ${now}km/h</b>${T ? '台の先で「ジャンプ」を押すと' : '台の先でスペースを押すと'}、もっと跳べる` : `<b>大渓谷！ ${need}km/h ないと落ちる</b>いま ${now}km/h。${T ? 'スティックを前に倒せ' : '↑ で加速しろ'}`;
  },
  drawGoal(t) { S0.goal.call(this, t); this.drawVault(t); },
  // 台と、助走の旗。速さが足りると、灯りが赤から緑に変わる
  drawVault(t) {
    const r = Gorge.rift; if (!r || this.d < r.a - 330 || this.d > r.a + 40) return; const X = Cosmos, ok = this.speed >= VAULT.need, p0 = [r.x, r.ya, -r.a], q = Q.yaw(r.yaw), w = (v) => plus(p0, Q.rot(q, v)); Dune.put('vaultRamp', p0, q, 1, { lit: Gorge.lit(plus(p0, [0, 7, 0])), glow: 1 });
    const lamp = (p, i) => { const k = 0.45 + 0.9 * Math.max(0, Math.sin(t * 9 + i * 0.8)); X.light(p, 1.3, ok ? [0.05 * k, 2.4 * k, 0.45 * k] : [1.7 * k, 0.28 * k, 0.06 * k]); };
    for (let i = 0; i < 5; i++) { const z = i * 8, y = FROST_SLOPE * z + VAULT.high * ((VAULT.ramp - z) / VAULT.ramp) ** 2; for (const s of [-1, 1]) { const p = w([s * 6.7, y, z]); Dune.put('flagpole', p, q, [s, 1, 1], { lit: 1, glow: ok ? 0.06 : 0.7 }); lamp(plus(p, [0, 3.45, 0]), i); } }
    for (let i = 0; i < 5; i++) { const d = r.a - 56 - i * 25; for (const s of [-1, 1]) { const p = Gorge.at(d, s * (9 + i * 0.9)); Dune.put('flagpole', p, Q.yaw(Gorge.yaw(d)), [s, 1, 1], { lit: 1, glow: ok ? 0.06 : 0.7 }); lamp(plus(p, [0, 3.45, 0]), i + 6); } }
  },
}); }
