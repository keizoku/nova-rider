'use strict';
// 荒野の砂漠にひそむ、巨大なすり鉢
//   砂漠の幅いっぱいに広がり、ふちはなだらかなので、ただの下り坂に見える。中ほどまで来ると砂が流れだし、底へ引きずられる
//   加速しながら横へ走ると、ふちを回って抜けられる。底まで落ちると、のまれて投げ飛ばされる
const PIT = { at: 235, r: 96, deep: 42, wake: 0.66, pull: 15, bite: 24, near: 8 };
{ const hew = Gorge.hew; Gorge.hew = function (short) { const end = hew.call(this, short), b = this.basin; if (b) { this.ant = { d: b.a + PIT.at, u: (this.rnd(2, 841) * 2 - 1) * 6, r: PIT.r, deep: PIT.deep }; this.cells.clear(); } return end; }; }
const Pit = {
  s: null,
  reset() { this.s = null; },
  // 今いる所。0 がふち、1 が底
  deep(S) { const A = Gorge.ant; return A ? clamp(1 - Math.hypot(A.d - S.d, A.u - S.u) / A.r, 0, 1) : 0; },
  step(S, dt) {
    const A = Gorge.ant, G = Game, C = PIT; if (!A || S.clear || G.dead) return; const x = A.d - S.d, y = A.u - S.u, far = Math.hypot(x, y) || 1, s = this.s || (this.s = { t: 0, bit: 0, sand: 0, on: 0, side: 0 }), P = Player.p; if (x > A.r && S.d > Gorge.basin.a - 40) S.wait = Math.max(S.wait, 1); if (Math.abs(x) > A.r + 40) return; s.t += dt; s.bit -= dt; S.wait = Math.max(S.wait, 1); S.trap = Math.max(S.trap, 4);
    const inn = far < A.r * C.wake; if (inn && !s.on && x > 0) { s.on = 1; G.sfx('しまった、すり鉢だ!!', 1.7); Wild.roar(0.5); G.addShake(0.5); Sound.burst(0.8, 260, 70, 1.8, 'lowpass'); } if (!s.on) return;
    const k = clamp(1 - far / (A.r * C.wake), 0, 1);
    // 底からふき上がる砂と、流れおちる砂
    if (Math.random() < dt * 40) { const a = Math.random() * 6.28, r = Math.random() * 6, d = A.d + Math.cos(a) * r, u = A.u + Math.sin(a) * r; S.puff([Gorge.cx(d) + u, Gorge.floor(d, u) + 0.6, -d], 2.6); const w = S.dust[S.dust.length - 1]; if (w) { w.v = [(Math.random() - 0.5) * 7, 7 + Math.random() * 10, (Math.random() - 0.5) * 7]; w.life = 1.3; } }
    if (inn && Math.random() < dt * (20 + k * 40)) { const d = S.d + 4 + Math.random() * 22, u = S.u + (Math.random() - 0.5) * 26, q = Math.hypot(A.d - d, A.u - u) || 1; S.puff([Gorge.cx(d) + u, Gorge.floor(d, u) + 0.3, -d], 1.2); const w = S.dust[S.dust.length - 1]; if (w) w.v = [(A.u - u) / q * 9, 0.6, -(A.d - d) / q * 9]; }
    if (inn && !S.air) {
      const f = C.pull * (0.30 + k * 0.75); S.u += y / far * f * dt; S.d += clamp(x / far, -1, 0.3) * f * dt * 0.8; s.sand -= dt; if (s.sand < 0) { s.sand = 0.22; Sound.burst(0.26 + k * 0.32, 900, 300, 0.3, 'lowpass'); } if (!G.calm) G.shake = Math.max(G.shake, 0.10 + k * 0.28);
      if (far < C.near && s.bit < 0) { s.bit = 5; G.inv = 0; S.hurt(C.bite, P); Sound.thud(1); Wild.roar(0.8); G.addShake(1); for (let i = 0; i < 26; i++) S.puff(plus(P, [(Math.random() - 0.5) * 8, Math.random() * 2, (Math.random() - 0.5) * 8]), 2.8); if (!G.dead) { G.sfx('のみこまれて、投げ飛ばされた!', 1.5); S.air = true; S.vh = 30; S.float = BIRD.glide; S.speed = 36; s.hit = 1; } }
    }
    if (!s.out && x < -A.r * 0.55) { s.out = 1; G.score += s.hit ? 100 : 500; G.sfx(s.hit ? 'すり鉢から抜け出した' : 'すり鉢を回りきった!!', 1.4); G.heal(20); }
    for (const e of S.foes) if (e.hp > 0 && !e.gone && e.kind !== 'hawk' && e.kind !== 'bike' && Math.hypot(e.d - A.d, e.u - A.u) < 22) { G.sfx('すり鉢に落ちた!!', 1.2); S.fell(e, [0, -4, 0]); }
  },
};
{ const S0 = { step: Strider.step, reset: Strider.reset, tips: Strider.tips }; Object.assign(Strider, {
  reset(keep) { Pit.reset(); S0.reset.call(this, keep); },
  step(dt, c) { S0.step.call(this, dt, c); if (this === Strider && Gorge.sandy()) Pit.step(this, dt); },
  tips() { const s = Pit.s, A = Gorge.ant; if (this !== Strider || !A || !s || !s.on || s.out || this.drop || Game.dead || this.clear) return S0.tips.call(this); const T = Touch.on, w = A.u > this.u ? 0 : 1; if (A.d - this.d < -20) return `<b>もう少しだ！</b>${T ? 'スティックの上' : '↑'}で、のぼりきれ`; return `<b>すり鉢だ！ 底へ流される</b>${T ? 'スティックを' + (w ? '右上' : '左上') + 'へ倒して' : (w ? '→' : '←') + ' と ↑ で'}、ふちを回れ`; },
}); }
