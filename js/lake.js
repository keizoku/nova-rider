'use strict';
// 雪山の、凍った湖。坂がいったん平らになり、広い氷の上を渡る。氷はすべるので、向きを変えても、体はしばらく前の向きへ流れる
//   Gorge.lake = { a, b, A, B, pools }。a〜b で谷が開け、A〜B が平らな氷。iceAt、flatAt（GLSL、js/frost.js）と Gorge.icy、Gorge.flat は同じ形
//   pools は氷が割れた穴 { d, u, r }。落ちると冷たい水で体力が減る。まわりに氷のかけらを立てて、遠くからも見えるようにする
const LAKE = { len: 480, in: 50, out: 120, r: 40, grip: 1.05, hurt: 14, row: 38, step: 27, first: 95 };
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
    pool(d, u, m = 0) { const l = this.ice && this.lake; if (l && d > l.A && d < l.B) for (const h of l.pools) { const x = u - h.u, z = d - h.d; if (Math.abs(z) > 9 || Math.abs(x) > 9) continue; const a = Math.atan2(z, x); if (Math.hypot(x, z) < h.r * (1 + 0.10 * Math.sin(a * 3 + h.d) + 0.06 * Math.sin(a * 7 + h.u)) - m) return h; } return null; },
    // 湖を置く。a は入口
    freeze(a) {
      const l = this.lake = { a, b: a + LAKE.len, lake: true, wood: false, told: false, A: a + LAKE.in, B: a + LAKE.len - LAKE.out, pools: [], posts: [] };
      for (let i = 0, d = l.A + LAKE.first; d < l.B - 25; i++, d += LAKE.row) for (let j = -2; j <= 2; j++) { const r = (n) => this.rnd(i * 8 + j + 3, 950 + n), u = (j + (i % 2 ? 0.5 : 0)) * LAKE.step + (r(0) - 0.5) * 7, at = d + (r(1) - 0.5) * 12; if (Math.abs(u) > 66) continue;
        if (r(2) < 0.17) l.posts.push({ d: at, u, r: 1.4, h: 6 + r(3) * 5, tall: true, a: r(4) * 6, s: r(5), id: 95e4 + i * 8 + j + 2 }); else l.pools.push({ d: at, u, r: 3.6 + r(3) * 2.2 }); }
      return l;
    },
  });
  Strider.reset = function (keep) { Gorge.lake = null; reset.call(this, keep); };
}

{ const S0 = { step: Sled.step, tips: Sled.tips, reset: Sled.reset, blasts: Sled.blasts };
Object.assign(Sled, {
  glide: 0, icyK: 0,
  reset(keep) { S0.reset.call(this, keep); this.glide = this.icyK = 0; this.dip = 0; },
  // 横へ進む速さ。雪の上では、向いた方へすぐ進む。氷の上では、ゆっくりとしか変わらない
  onIce(v, dt) { const k = this.icyK = this.air ? this.icyK : Gorge.icy(this.d, this.u); this.glide = damp(this.glide, v, k > 0.02 ? lerp(14, LAKE.grip, Math.sqrt(k)) : 60, dt); return k > 0.02 ? this.glide : v; },
  step(dt, c) {
    const l = Gorge.lake, G = Game, was = this.speed; if (!l || this.clear || this.d < l.a - 60 || this.d > l.b + 40) { this.icyK = 0; return S0.step.call(this, dt, c); }
    if (!l.told && this.d > l.A - 25 && !G.dead) { l.told = true; G.sfx('凍った湖だ!!', 1.5); Sound.tone(0.16, 1500, 300, 0.7); }
    this.wait = Math.max(this.wait, 1); this.dip -= dt; S0.step.call(this, dt, c); if (G.dead || this.drop) return; const k = this.air ? 0 : this.icyK;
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
  gush(p, k) { Sound.splash(k); for (let i = 0; i < 26; i++) this.puff(plus(p, [(Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4]), 1.6); this.chips(plus(p, [0, 0.6, 0]), 26); },
  tips() { const l = Gorge.lake, T = Touch.on; if (l && !this.drop && !Game.dead && !this.clear && this.d > l.A - 25 && this.d < l.B) return this.d < l.A + 90 ? `<b>凍った湖だ！</b>氷はすべる。${T ? 'スティックを' : '← → を'}早めに、小さく動かせ` : '<b>氷の穴に気をつけろ！</b>黒い水をよけて渡れ。ジャンプでも越えられる'; return S0.tips.call(this); },
  // 穴から上がる、白い湯気
  blasts() {
    const l = Gorge.lake, C = Game.cam; if (l && C && this.d > l.a - 60 && this.d < l.b) { const t = Game.time; for (const h of l.pools) { if (h.d < this.d - 8 || h.d > this.d + 170) continue; for (let i = 0; i < 3; i++) { const r = (n) => ((Math.sin(h.d * 3.1 + i * 17.9 + n * 63.2) * 43758.5) % 1 + 1) % 1, a = (t * 0.22 + r(1)) % 1; Cosmos.light(plus(Gorge.at(h.d, h.u), [(r(2) - 0.5) * h.r * 1.3 + a * 1.5, 0.4 + a * 3.2, (r(3) - 0.5) * h.r]), 1.0 + a * 1.9, [0.42, 0.47, 0.54], 5, null, 0.45 + a * 0.55, r(4)); } } }
    S0.blasts.call(this);
  },
}); }
