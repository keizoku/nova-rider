'use strict';
// 宇宙の途中で通り抜ける、小惑星の空間
//   波の半ばまで敵を落とすと、行く手に岩がまばらに広がる。岩は1つずつ離れていて、ゆっくり回り、少しずつ流れている
//   どちらへ飛んでも、岩は行く手に現れる。決まった道のりを飛ぶと抜けて、残りの敵が来る
const DRIFT = { n: 62, len: 1900, short: 1100, cruise: 88, a: 430, b: 670, side: 250, gap: 48, hurt: 10, graze: 7 };
Object.assign(BEASTS, { far0: () => asteroid(1, 3), far1: () => asteroid(2, 3), far2: () => asteroid(3, 3), far3: () => asteroid(4, 3) });
const Drift = {
  on: false, done: false, left: 0, mark: 0,
  reset() { this.on = this.done = false; this.left = 0; Space.cruise = 0; if (Render.gl && Cosmos.ready) for (let i = 0; i < 4; i++) void Cosmos.mesh['far' + i]; },
  // 行く手のどこかに、ほかの岩から離して1つ置く。離れた所が見つからなければ、今回は置かない
  place(S, a = DRIFT.a, b = DRIFT.b) {
    const P = Player.p, R = Math.random, D = DRIFT, r = 5 + R() * R() * 30;
    for (let k = 0; k < 7; k++) {
      const f = S.dir(), s = V.norm(V.cross(f, [0, 1, 0])), u = V.cross(s, f), g = R() * 6.283, q = Math.pow(R(), 0.75) * D.side, p = plus(plus(plus(P, f, a + R() * (b - a)), s, Math.cos(g) * q), u, Math.sin(g) * q);
      if (S.rocks.some((o) => V.len(minus(o.p, p)) < (o.R || o.r) + r + D.gap)) continue;
      const o = S.rock(p), w = 0.25 + 5 / r; Object.assign(o, { belt: true, R: r, r: 0.1, hp: Math.ceil(r / 3), w: o.w.map(() => (R() - 0.5) * 2 * w), v: [0, 0, 0].map(() => (R() - 0.5) * 9), near: 0 }); return o;
    }
    return null;
  },
  begin(S) {
    this.on = true; this.left = this.all = Game.short ? DRIFT.short : DRIFT.len; S.cruise = DRIFT.cruise; S.rocks = S.rocks.filter((r) => V.len(minus(r.p, Player.p)) < 330);
    for (let i = 0; i < DRIFT.n; i++) { const o = this.place(S, 300, DRIFT.b); if (o) S.rocks.push(o); }
    Game.sfx('小惑星の空間だ!!', 1.6); Sound.burst(0.6, 300, 90, 1.6, 'lowpass');
  },
  step(S, dt) {
    const P = Player.p, G = Game; if (G.dead) return;
    // 波の半ばで、出ている敵を落としきったら始まる。それまで次の編隊は待つ
    if (!this.on && !this.done && G.trip <= 0 && !S.clear && S.queue.length && S.queue.length <= this.mark) { S.wait = Math.max(S.wait, 0.5); if (!S.foes.length && (this.lull += dt) > 1.2) this.begin(S); }
    if (this.on) {
      S.wait = Math.max(S.wait, 1); this.left -= S.speed * dt;
      let n = 0; for (const r of S.rocks) if (r.belt) n++; if (this.left > 420) for (let k = 0; k < 3 && n < DRIFT.n; k++) { const o = this.place(S); if (o) { S.rocks.push(o); n++; } }
      if (this.left <= 0) { this.on = false; this.done = true; S.cruise = 0; S.wait = 2.5; G.score += 500; G.heal(15); G.sfx('小惑星の空間を抜けた!!', 1.5); Sound.heal(); }
    }
    const f = S.dir(); let drop = false;
    for (const r of S.rocks) if (r.belt) {
      r.r = Math.min(r.R, r.r + r.R * dt * 0.9); for (let i = 0; i < 3; i++) r.p[i] += r.v[i] * dt; const w = minus(r.p, P), l = V.len(w), ah = V.dot(w, f);
      if (l > 680 || ah < -110) drop = r.gone = true;
      // すれすれでかわすと得点
      else if (!r.near && ah < 0 && l < r.r + 40) { r.near = 1; const k = l - r.r * 0.85 - 2.2; if (k < DRIFT.graze + 4 && !S.looping()) { G.score += 50; Sound.burst(0.4, 1500, 300, 0.35, 'bandpass'); G.addShake(0.12); } else Sound.burst(clamp(0.24 - k * 0.006, 0.04, 0.24), 900, 200, 0.4, 'bandpass'); }
    }
    if (drop) S.rocks = S.rocks.filter((r) => !(r.belt && r.gone));
  },
};
{ const S0 = { step: Space.step, reset: Space.reset, begin: Space.begin, around: Space.around, tips: Space.tips, count: Space.count, hurt: Space.hurt }; Object.assign(Space, {
  reset() { if (this === Space) Drift.reset(); S0.reset.call(this); },
  begin() { S0.begin.call(this); if (this === Space) { Drift.reset(); Drift.lull = 0; Drift.mark = Math.max(1, Math.floor(this.queue.length / 2)); } },
  step(dt, c) { S0.step.call(this, dt, c); if (this === Space && Game.scene === Space) Drift.step(this, dt); },
  around(...a) { if (this !== Space) return S0.around.apply(this, a); const P = Player.p; for (const r of this.rocks) Cosmos.put((V.len(minus(r.p, P)) > 200 + r.r * 4 ? 'far' : 'rock') + r.m, r.p, r.q, r.k.map((x) => x * r.r * 1.1), { rock: true, tint: r.c.map((x) => x * 1.7), seed: r.a }); },
  count() { return this === Space && Drift.on ? `抜けるまで<b>${Math.max(0, Math.ceil(Drift.left / 10) * 10)}</b>m` : S0.count.call(this); },
  tips() { return this === Space && Drift.on && Drift.left > Drift.all - 700 ? '<b>小惑星の空間</b>岩の間を抜けろ。じゃまな岩は、ビームで砕ける' : S0.tips.call(this); },
}); }
