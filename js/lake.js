'use strict';
// 雪山の、凍った湖。坂がいったん平らになり、広い氷の上を渡る。氷はすべるので、向きを変えても、体はしばらく前の向きへ流れる
//   Gorge.lake = { a, b, A, B, pools }。a〜b で谷が開け、A〜B が平らな氷。iceAt、flatAt（GLSL、js/frost.js）と Gorge.icy、Gorge.flat は同じ形
//   pools は氷が割れた穴 { d, u, r }。落ちると冷たい水で体力が減る。まわりに氷のかけらを立てて、遠くからも見えるようにする
const LAKE = { len: 780, in: 50, out: 120, r: 40, grip: 1.05, hurt: 14, gap: 44, far: 38, chase: 42.6, end: 210, brink: 10.5, swamp: 35, row: 38, step: 27, first: 95 };
{ const part = (x, r) => { const t = x / r; return x <= 0 ? 0 : x < r ? r * (t * t * t - t * t * t * t / 2) : x - r / 2; };
  const floor = Gorge.floor, fall = Gorge.fall, things = Gorge.things, open = Gorge.open, reset = Strider.reset, R = LAKE.r;
  Object.assign(Gorge, {
    lake: null,
    flat(d) { const l = this.ice && this.lake; return l ? soft(l.A, l.A + R, d) * (1 - soft(l.B, l.B + R, d)) : 0; },
    // もとの坂より、どれだけ高いか
    level(d) { const l = this.lake; return l ? FROST_SLOPE * (part(d - l.A, R) - part(d - l.B, R)) : 0; },
    icy(d, u) { const l = this.ice && this.lake; if (!l || d < l.A || d > l.B + 20) return 0; const W = this.wide(d, u < 0 ? -1 : 1); return soft(l.A + 30, l.A + 55, d) * (1 - soft(l.B - 10, l.B + 20, d)) * (1 - soft(W - 12, W - 8, Math.abs(u) + 2 * Math.sin(d * 0.11) + 1.3 * Math.sin(d * 0.27))); },
    floor(d, u) { const y = floor.call(this, d, u); if (!this.ice || !this.lake) return y; const k = this.flat(d); return y + this.level(d) - k * (Math.sin(d * 0.035) + 0.55 * Math.sin(d * 0.083 + u * 0.12)); },
    fall(d) { const l = this.ice && this.lake; return fall.call(this, d) - (l ? FROST_SLOPE * (soft(0, R, d - l.A) - soft(0, R, d - l.B)) : 0); },
    things(k) {
      const has = this.cells.has(k), L = things.call(this, k), l = this.ice && this.lake; if (has || !l || k * 16 < l.a - 16 || k * 16 > l.b) return L;
      const F = L.filter((o) => o.d < l.a || o.d > l.b); for (const o of l.posts) if (Math.floor(o.d / 16) === k) F.push(o); this.cells.set(k, F); return F;
    },
    // 穴のふち。角ごとに、少しでこぼこ
    pool(d, u, m = 0) { const l = this.ice && this.lake; if (l && d > l.A && d < l.B) for (const h of l.pools) { const x = u - h.u, z = d - h.d; if (Math.abs(z) > 9 || Math.abs(x) > 9) continue; const a = Math.atan2(z, x); if (Math.hypot(x, z) < h.r * (1 + 0.10 * Math.sin(a * 3 + h.d) + 0.06 * Math.sin(a * 7 + h.u)) - m) return h; } return l && d > l.A && d < l.B ? Rift.at(l, d, u, m) : null; },
    // 湖を置く。a は入口
    freeze(a) {
      const l = this.lake = { a, b: a + LAKE.len, lake: true, wood: false, told: false, A: a + LAKE.in, B: a + LAKE.len - LAKE.out, pools: [], posts: [], rifts: [] };
      for (let i = 0, d = l.A + LAKE.first; d < l.B - 25; i++, d += LAKE.row) for (let j = -2; j <= 2; j++) { const r = (n) => this.rnd(i * 8 + j + 3, 950 + n), u = (j + (i % 2 ? 0.5 : 0)) * LAKE.step + (r(0) - 0.5) * 7, at = d + (r(1) - 0.5) * 12; if (Math.abs(u) > 66) continue;
        if (i > 1 && r(5) < 0.5) continue; if (r(2) < 0.17) l.posts.push({ d: at, u, r: 1.4, h: 6 + r(3) * 5, tall: true, a: r(4) * 6, s: r(5), id: 95e4 + i * 8 + j + 2 }); else l.pools.push({ d: at, u, r: 3.6 + r(3) * 2.2 }); }
      l.rifts = []; return l;
    },
  });
  Strider.reset = function (keep) { Gorge.lake = null; reset.call(this, keep); };
}

// 走ってくる割れ目。side は横から走って道を横切り、跳び越えるしかない。ほかは、うしろから追いこしながら、こちらへ寄ってくる
//   along にそってのびる。{ side, a0 始まり, c0 始まりの横位置, k 傾き, sd 種, s 向き, L 今の長さ, max, v のびる速さ, w 幅 }。形は riftAt（GLSL、js/frost.js）と同じ
const RIFT = { max: 8, first: 1.3, every: 2.5, wide: 3.4 };
const Rift = {
  tri: (x) => Math.abs(x - Math.floor(x) - 0.5) * 4 - 1,
  zig(t, sd) { return 1.7 * this.tri(t * 0.067 + sd) + 0.75 * this.tri(t * 0.21 + sd * 3.1); },
  mid(r, t) { return r.c0 + r.k * t + this.zig(t, r.sd); },
  half(r, t) { return t < 0 || t > r.L ? 0 : r.w * 0.5 * Math.min(1, (r.L - t) / 16) * Math.min(1, (t + 3) / 5); },
  at(l, d, u, m) { for (const r of l.rifts) { const t = ((r.side ? u : d) - r.a0) * r.s, h = this.half(r, t); if (h > 0.3 && Math.abs((r.side ? d : u) - this.mid(r, t)) < h - Math.min(m, h * 0.5)) return r; } return null; },
  // 線の上の点（氷の上の場所）
  spot(r, t, off = 0) { const a = r.a0 + r.s * t, c = this.mid(r, t) + off; return r.side ? [c, a] : [a, c]; },
};
Object.assign(BEASTS, { floe() { const S = new Shape(), P = [[-1.1, -0.5], [-0.5, -0.8], [0.5, -0.62], [1.15, -0.1], [0.7, 0.62], [-0.35, 0.8], [-1.0, 0.35]]; S.hull([[-0.17, 0.93, [0.20, 0.44, 0.55]], [0.13, 1.0], [0.17, 0.95]].map(([y, k]) => P.map(([x, z]) => [x * k, y, z * k])), [0.42, 0.60, 0.68], [0.62, 0, 0]); S.hull([[0.168, 0.94], [0.20, 0.86]].map(([y, k]) => P.map(([x, z]) => [x * k, y, z * k])), [0.70, 0.76, 0.81], [0.95, 0, 0]); return S; } });

{ const S0 = { step: Sled.step, tips: Sled.tips, reset: Sled.reset, blasts: Sled.blasts };
Object.assign(Sled, {
  glide: 0, icyK: 0,
  reset(keep) { S0.reset.call(this, keep); this.glide = this.icyK = 0; this.dip = 0; },
  // 横へ進む速さ。雪の上では、向いた方へすぐ進む。氷の上では、ゆっくりとしか変わらない
  onIce(v, dt) { const k = this.icyK = this.air ? this.icyK : Gorge.icy(this.d, this.u); this.glide = damp(this.glide, v, k > 0.02 ? lerp(14, LAKE.grip, Math.sqrt(k)) : 60, dt); return k > 0.02 ? this.glide : v; },
  step(dt, c) {
    const l = Gorge.lake, G = Game, was = this.speed; if (!l || this.clear || this.d < l.a - 60 || this.d > l.b + 40) { this.icyK = 0; return S0.step.call(this, dt, c); }
    if (!l.told && this.d > l.A - 25 && !G.dead) { l.told = true; G.sfx('凍った湖だ!!', 1.5); Sound.tone(0.16, 1500, 300, 0.7); }
    this.wait = Math.max(this.wait, 1); this.dip -= dt; S0.step.call(this, dt, c); if (G.dead || this.drop) return; this.shatter(l, dt); const k = this.air ? 0 : this.icyK;
    if (k > 0.1) {
      if (this.speed < was) this.speed = lerp(this.speed, was, 0.6 * k);      // ブレーキも、ききにくい
      const side = Math.abs(this.glide + Math.sin(this.yaw - this.py) * this.speed); if ((this.scrapeT = (this.scrapeT || 0) - dt) < 0) { this.scrapeT = 0.14; Sound.burst(0.05 + Math.min(0.16, side * 0.014), 7200, 3400, 0.18); }
      if (side > 4 && Math.random() < dt * side * 4) this.puff([Player.p[0] - Math.sign(this.glide) * 0.4, this.h + 0.1, Player.p[2] + 0.8], 0.7);      // 横すべりで舞う、けずれた氷
      if ((this.creak = (this.creak ?? 1.5) - dt) < 0) { this.creak = 1.6 + Math.random() * 2; Sound.tone(0.12, 1300 + Math.random() * 700, 170, 0.5); Sound.burst(0.12, 3000, 700, 0.12); }
    }
    if (!this.air && this.dip <= 0 && Gorge.pool(this.d, this.u, 0.7)) {
      this.dip = 1.6; this.gush(Player.p, 1); G.inv = 0; this.hurt(LAKE.hurt, Player.p); this.speed *= 0.6; this.glide *= 0.4; this.air = true; this.vh = 9; if (!G.dead) G.sfx('冷たい水に落ちた!', 1.2); G.addShake(0.6);
    }
    for (const e of this.foes) if (e.hp > 0 && e.kind !== 'hawk' && !e.air && Gorge.pool(e.d, e.u, 0.8)) { this.gush(Gorge.at(e.d, e.u), 0.8); G.sfx('敵が湖に落ちた!!', 1.2); this.harm(e, 99, [0, 2, 0]); }
    if (!l.done && this.d > l.B + 25) { l.done = true; G.score += 600; G.heal(10); G.sfx('湖を渡りきった!!', 1.3); Sound.heal(); }
  },
  // 氷の亀裂。うしろから割れながら追ってくる。追いつかれると、冷たい水に落ちる。ひびは前まで走り、ときどき前にも穴があく
  shatter(l, dt) {
    const G = Game, L = LAKE; let c = l.crack; if (!c) { if (!(l.blown || this.d > l.A + 190) || this.d > l.B - 60) return; c = l.crack = { x: this.d - L.gap, t: 0, snap: 0.5, boom: 0.2, hole: 1.6, hit: 0 }; G.sfx('湖が割れはじめた!!', 1.7); this.split(1.3); G.addShake(0.7); }
    if (c.end) return; c.t += dt; c.snap -= dt; c.boom -= dt; c.hole -= dt; const near = this.d - c.x, k = clamp(1 - near / 55, 0, 1);
    if (this.d > l.B + 8) { c.end = 1; this.split(1.2); G.addShake(0.6); if (!c.hit) { G.score += 400; G.sfx('割れる氷から逃げきった!!', 1.4); } return; }
    this.rend(l, c, dt);
    // 前かがみの全速なら、少しずつ引き離せる。ゆるめれば、すぐ追いつかれる。岸の手前では、全速でも、すぐうしろまで迫る
    const lean = Math.hypot(1, FROST_SLOPE); let v = (L.chase + Math.min(0.8, G.wave * 0.1) - 3 * (l.sunk || 0)) * lean; if (this.d > l.B - L.end) { v = Math.max(v, Math.min((SLED.boost + 3) * lean, this.pace + (near - L.brink - 6 * (l.sunk || 0)) * 0.7)); if (!c.last) { c.last = 1; G.sfx('岸まで、あと少し!!', 1.5); G.addShake(0.6); } }
    c.x += v * Math.min(1, c.t / 1.6) * dt; c.x = Math.max(c.x, this.d - (c.t < 2 ? L.gap : L.far));
    if (near < 17 && !G.dead && (c.bell = (c.bell || 0) - dt) < 0) { c.bell = lerp(0.16, 0.42, clamp((near - 4) / 13, 0, 1)); Sound.tone(0.13, 1400, 900, 0.09, 'square'); }
    if (c.snap < 0) { c.snap = 0.12 + Math.random() * lerp(0.75, 0.25, k); this.split(0.35 + 0.5 * k + Math.random() * 0.3); const d = this.d + 6 + Math.random() * 34, u = this.u + (Math.random() - 0.5) * 30; if (Gorge.icy(d, u) > 0.5) { const p = Gorge.at(d, u); for (let i = 0; i < 6; i++) this.puff(plus(p, [(Math.random() - 0.5) * 2.4, 0.3 + Math.random() * 1.4, (Math.random() - 0.5) * 2.4]), 1.0); this.chips(plus(p, [0, 0.3, 0]), 7); } }
    if (c.boom < 0) { c.boom = lerp(1.5, 0.7, k) + Math.random() * 0.5; Sound.burst(0.75, 150, 48, 1.3, 'lowpass'); Sound.tone(0.34, 62, 34, 1.0); G.addShake(0.16 + 0.24 * k); } if (!G.calm) G.shake = Math.max(G.shake, 0.08 + 0.22 * k);
    // 前の氷が、とつぜんぬける
    if (c.hole < 0 && this.d < l.B - 95) { c.hole = Math.max(2.4, 3.6 - G.wave * 0.12) + Math.random() * 0.6; const d = this.d + 62, u = clamp(this.u + (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random() * 7), -55, 55); if (!l.pools.some((h) => Math.hypot(h.d - d, h.u - u) < 9) && !l.posts.some((h) => Math.hypot(h.d - d, h.u - u) < 6)) { l.pools.push({ d, u, r: 0.5, to: 3.4 + Math.random() * 1.6 }); l.pools.sort((a, b) => a.d - b.d); this.gush(Gorge.at(d, u), 0.7); this.split(1); } }
    for (const h of l.pools) if (h.to) h.r = damp(h.r, h.to, 5, dt); for (const e of this.foes) if (e.hp > 0 && e.kind !== 'hawk' && e.d < c.x) { this.gush(Gorge.at(e.d, e.u), 0.8); this.harm(e, 99, [0, 2, 0]); }
    if (near < 2.5 && !G.dead) this.founder(l);      // のまれて、湖に沈む（js/plume.js）
  },
  // 割れ目を走らせる
  rend(l, c, dt) {
    const G = Game, n = G.wave, R = Math.random, live = !G.dead && this.d < l.B - 84; c.rift = (c.rift ?? RIFT.first) - dt; c.pari = (c.pari || 0) - dt;
    if (c.pari < 0) { c.pari = 0.05 + R() * 0.13; Sound.burst(0.07 + R() * 0.10, 6500 + R() * 2500, 2600, 0.035); if (R() < 0.3) Sound.tone(0.05, 2600 + R() * 1400, 900, 0.07); }
    // うしろの氷が割れて、かけらがとび散る
    if (this.d - c.x < 34 && R() < dt * 16) { const p = Gorge.at(this.d - 1 + R() * 5, this.u + (R() < 0.5 ? -1 : 1) * (2.5 + R() * 5)); this.chips(plus(p, [0, 0.3, 0]), 5); this.puff(plus(p, [0, 0.6, 0]), 1.0); }
    if (c.rift < 0 && live) {
      c.rift = Math.max(1.7, RIFT.every - n * 0.08) + R() * 0.5; c.n = (c.n || 0) + 1; const side = c.n % 2 === 1;
      if (side) {
        const s = R() < 0.5 ? 1 : -1, k = (R() - 0.5) * 0.24; let d0 = this.d + 72, best = 99; for (let q = 0; q < 8; q++) { const d = this.d + 62 + q * 3.5, bad = [...l.pools, ...l.posts].filter((h) => h.d > d - 26 && h.d < d + 40 && Math.abs(h.u - this.u) < 7).length + q * 0.05; if (bad < best) { best = bad; d0 = d; } }
        const a0 = this.u - s * 46, sd = R(); l.rifts.push({ side: true, a0, c0: d0 - k * 46 - Rift.zig(46, sd), k, sd, s, L: 0, max: 92, v: 82, w: 0.7, to: RIFT.wide + Math.min(1.2, n * 0.14), d0, t: 0 }); G.sfx(s > 0 ? '左から割れてくる!!' : '右から割れてくる!!', 1.4);
      } else for (const s of n > 2 ? [-1, 1] : [R() < 0.5 ? -1 : 1]) { const off = s * (5 + R() * 3), sd = R(); l.rifts.push({ side: false, a0: this.d - 24, c0: this.u + off, k: -s * (0.045 + R() * 0.03), sd, s: 1, L: 0, max: 118 + R() * 25, v: this.speed + 34, w: 0.5, to: 1.7 + R() * 0.7, d0: -99, t: 0 }); if (s < 0 || n < 3) G.sfx('割れ目が追ってくる!!', 1.3); }
      this.split(1.2); G.addShake(0.35); while (l.rifts.length > RIFT.max) l.rifts.shift();
    }
    for (const r of l.rifts) {
      r.t += dt; const run = r.L < r.max; r.L = Math.min(r.max, r.L + r.v * dt); r.w = damp(r.w, r.L > r.max * 0.45 ? r.to : 0.7, 3.2, dt);
      if (run) { const [d, u] = Rift.spot(r, r.L), p = Gorge.at(d, u); if (R() < dt * 42) { this.chips(plus(p, [0, 0.3, 0]), 6); this.puff(plus(p, [(R() - 0.5) * 2, 0.5 + R() * 1.2, (R() - 0.5) * 2]), 1.3); } if ((r.z = (r.z || 0) - dt) < 0) { r.z = 0.07 + R() * 0.05; Sound.burst(0.30, 5600, 900, 0.07); Sound.tone(0.08, 1700 + R() * 1500, 260, 0.12); } }
      if (r.side && !r.over && this.d > r.d0 + 5) { r.over = true; if (this.air && this.dip <= 0 && !G.dead) { G.score += 200; G.sfx('割れ目を跳び越えた!! +200', 1.3); Sound.tone(0.12, 880, 1320, 0.16, 'triangle'); } }
    }
  },
  // 割れ目のふちで、めくれ上がる氷の板
  drawRifts(l) {
    for (const r of l.rifts) for (let t = 1.5 + r.sd * 2; t < r.L - 2; t += r.side ? 3.4 : 4.6) for (const e of [-1, 1]) {
      const n = (k) => { const x = Math.sin((t * 12.9 + e * 3.7 + r.sd * 91 + k * 78.2)) * 43758.5; return x - Math.floor(x); }; if (n(1) < 0.30) continue; const h = Rift.half(r, t), m = 0.65 + n(2) * 0.85, [d, u] = Rift.spot(r, t + n(3) * 2, e * (h + 0.35 * m)); if (d < this.d - 6 || d > this.d + 125) continue;
      const age = clamp((r.L - t) / 26, 0, 1), tip = e * (0.26 + n(4) * 0.52) * age, p = Gorge.at(d, u), q = Q.mul(Q.yaw((r.side ? 0 : Math.PI / 2) + (n(5) - 0.5) * 0.9), Space.turnTo(0, r.side ? -tip : tip, (n(6) - 0.5) * 0.25)); Dune.put('floe', plus(p, [0, 0.02 + Math.abs(tip) * m * 0.55, 0]), q, [m, m, m], { lit: Gorge.lit(plus(p, [0, 0.4, 0])), seed: t });
    }
  },
  // 氷が裂ける音。するどい破裂と、遠くへ走る高い響き
  split(k) { k = Math.min(1.2, k); Sound.burst(0.55 * k, 5200, 700, 0.09); Sound.burst(0.35 * k, 1500, 160, 0.28); Sound.tone(0.15 * k, 1900 + Math.random() * 900, 140 + Math.random() * 80, 0.42); if (k > 0.6) setTimeout(() => Sound.burst(0.4 * k, 3600, 500, 0.12), 70 + Math.random() * 60); },
  gush(p, k) { Sound.splash(k); for (let i = 0; i < 26; i++) this.puff(plus(p, [(Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4]), 1.6); this.chips(plus(p, [0, 0.6, 0]), 26); },
  tips() { const l = Gorge.lake, T = Touch.on; if (l && !this.drop && !Game.dead && !this.clear && this.d > l.A - 25 && this.d < l.B) return l.crack ? l.rifts.some((r) => r.side && r.d0 > this.d && r.d0 < this.d + 75) ? `<b>割れ目が横切る！</b>${T ? '「ジャンプ」' : 'スペース'}で跳び越えろ` : this.d - l.crack.x < 15 && this.d < l.B - LAKE.end ? `<b>のまれる！ 速く！</b>${T ? 'スティックを上へ倒せ' : '↑ を押し続けろ'}。遅いと、湖に沈む` : `<b>氷が割れる！ 止まるな！</b>${T ? 'スティックを上へ倒して' : '↑ を押して'}全速で走れ。ゆるめると、湖に沈む` : this.d < l.A + 90 ? `<b>凍った湖だ！</b>氷はすべる。${T ? 'スティックを' : '← → を'}早めに、小さく動かせ` : '<b>氷の穴に気をつけろ！</b>黒い水をよけて渡れ。ジャンプでも越えられる'; return S0.tips.call(this); },
  // 穴から上がる、白い湯気
  blasts() {
    const l = Gorge.lake, C = Game.cam; if (l && C && this.d > l.a - 60 && this.d < l.b) { const t = Game.time; for (const h of l.pools) { if (h.d < this.d - 8 || h.d > this.d + 170) continue; for (let i = 0; i < 3; i++) { const r = (n) => ((Math.sin(h.d * 3.1 + i * 17.9 + n * 63.2) * 43758.5) % 1 + 1) % 1, a = (t * 0.22 + r(1)) % 1; Cosmos.light(plus(Gorge.at(h.d, h.u), [(r(2) - 0.5) * h.r * 1.3 + a * 1.5, 0.4 + a * 3.2, (r(3) - 0.5) * h.r]), 1.0 + a * 1.9, [0.42, 0.47, 0.54], 5, null, 0.45 + a * 0.55, r(4)); } } }
    if (l) this.drawRifts(l); S0.blasts.call(this);
  },
}); }
