'use strict';
// 雪の森の段差。平らにせり出した雪のふちから、ストンと落ちる。そりはふちで跳ね、着地で2回はずんで、次の段差へ向かう
//   Gorge.plains の雪の森の入口からの場所 lips（js/trips.js の woods）に、高さ high の段差を置く。lipAt（GLSL、js/frost.js）と Gorge.lip は同じ形
const MOGUL = { high: 2.4, up: 13, down: 2.6, kick: 4.6, hop: [3.6, 2.1] };
{ const floor = Gorge.floor, things = Gorge.things;
  Object.assign(Gorge, {
    woods() { return this.ice ? this.plains.find((p) => p.wood) : null; },
    // i 番目のふちの場所。横へ行くと、少し波うつ
    edge(p, i, u) { return p.a + p.lips[i] - 2 * Math.sin(u * 0.10 + i * 2.1); },
    lip(d, u) { const p = this.woods(); if (!p || d < p.a + 50 || d > p.b) return 0; let y = 0; for (let i = 0; i < p.lips.length; i++) { const x = d - this.edge(p, i, u); if (x > -MOGUL.up && x < MOGUL.down) y += MOGUL.high * soft(-MOGUL.up, 0, x) * (1 - soft(0, MOGUL.down, x)); } return y; },
    floor(d, u) { const y = floor.call(this, d, u); return this.ice && this.plains.length ? y + this.lip(d, u) : y; },
    // ふちの上と、すぐ先には木を生やさない
    things(k) { const has = this.cells.has(k), L = things.call(this, k), p = !has && this.woods(); if (!p || k * 16 < p.a || k * 16 > p.b) return L; const F = L.filter((o) => !p.lips.some((_, i) => { const x = o.d - this.edge(p, i, o.u); return x > -7 && x < 7; })); this.cells.set(k, F); return F; },
  });
}
{ const S0 = { step: Sled.step, tips: Sled.tips, goal: Sled.drawGoal, reset: Sled.reset };
Object.assign(Sled, {
  hopN: 0,
  reset(keep) { S0.reset.call(this, keep); this.hopN = 0; },
  // 跳ね上がる。k は、坂にそった速さに足す、上向きの速さ
  spring(k) { this.air = true; this.vh = -Gorge.fall(this.d) * this.pace + k; },
  snowBurst(n, r) { for (let i = 0; i < n; i++) this.puff(plus(Player.p, [(Math.random() - 0.5) * 3.4, 0.2 + Math.random() * 0.8, (Math.random() - 0.2) * 3]), r); },
  step(dt, c) {
    const p = Gorge.woods(), G = Game, was = this.d, up = this.air; S0.step.call(this, dt, c); if (!p || this.d < p.a || this.d > p.b + 40 || this.clear || this.drop || G.dead) { this.hopN = 0; return; }
    // 着地して、はずむ
    if (up && !this.air && this.hopN > 0) { const i = MOGUL.hop.length - this.hopN--; this.spring(MOGUL.hop[i]); this.crouch = 0.75 - i * 0.2; Sound.thud(0.8 - i * 0.25); Sound.burst(0.35, 900, 200, 0.2, 'lowpass'); G.addShake(0.34 - i * 0.12); this.snowBurst(14 - i * 5, 1.8); return; }
    for (let i = 0; i < p.lips.length; i++) { const e = Gorge.edge(p, i, this.u); if (was > e || this.d <= e || this.air) continue; if (!p.bump) { p.bump = true; G.sfx('段差だ!!', 1.4); } this.spring(MOGUL.kick); this.hopN = MOGUL.hop.length; G.score += 50; Sound.whoosh(0.8); G.addShake(0.12); this.snowBurst(10, 1.5); }
  },
  // ふちの両わきに立つ、赤い灯りの旗
  drawGoal(t) {
    S0.goal.call(this, t); const p = Gorge.woods(); if (!p || this.d < p.a - 100 || this.d > p.b) return;
    p.lips.forEach((_, i) => { for (const s of [-1, 1]) { const u = s * 11, d = Gorge.edge(p, i, u) - 1; if (d < this.d - 8 || d > this.d + 130) continue; const q = Gorge.at(d, u), k = 0.5 + 0.8 * Math.max(0, Math.sin(t * 7 - i)); Dune.put('flagpole', q, Q.yaw(Gorge.yaw(d)), [s, 1, 1], { lit: 1, glow: 0.7 }); Cosmos.light(plus(q, [0, 3.45, 0]), 1.0, [1.7 * k, 0.28 * k, 0.06 * k]); } });
  },
  tips() { const p = Gorge.woods(); if (p && !this.drop && !Game.dead && !this.clear && !this.slip) for (const at of p.lips) { const x = p.a + at - this.d; if (x > -45 && x < 40 && !p.lips.some((q) => q < at && at - q < 50)) return '<b>雪の段差だ！</b>はずんでいる間は曲がりにくい。先の木を見て、早めに向きを変えろ'; } return S0.tips.call(this); },
}); }
