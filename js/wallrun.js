'use strict';
// 荒野の壁走り。加速したまま、がけへ寄りつづけると、鳥が勢いで壁をななめに駆け上がり、壁を走る
//   急カーブでは、外へふくらむ力（遠心力）で、外側のがけに自然に乗る。壁にいる間は、すべらない。裂け目も越えられる
//   this.wall = { s, y, v, t, … }。s は右が正、y は谷底からの高さ、grip は残りの踏んばり（1 から 0）
const WALLRUN = { speed: 28, press: 0.14, high: 7.2, up: 10.5, hold: 3.1, lean: 1.12, kick: 15, jump: 9.5, back: 0.9 };
{ const S0 = { reset: Strider.reset, step: Strider.step, tips: Strider.tips, climb: Strider.climb, tilt: Strider.tilt };
Object.assign(Gorge, {
  // がけの、高さ y の所が、谷のふちからどれだけ外か
  ledge(d, s, y) { const W = this.wide(d, s); let a = 0, b = 3.2; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (this.wall(d, s * (W + m)) < y) a = m; else b = m; } return a; },
});
Object.assign(Strider, {
  reset(keep) { this.wall = null; this.wallK = this.push = this.rest = this.camSide = 0; S0.reset.call(this, keep); },
  climb() { this.wall = null; S0.climb.call(this); },
  // 壁を走れる所か。橋、超急斜面、広い砂漠、ゴールの近くは除く
  wallable(d, s) { const R = Gorge.rope, c = Gorge.scarp; return !(R && !R.done && d > R.a - 45) && !(R && d > R.a - 45 && d < R.b + 12) && !(c && d > c.a - 45 && d < c.b + SCARP.r2 + 30) && Gorge.vast(d) < 0.04 && !(this.goalD && d > this.goalD - 40) && Gorge.notch(d, s) < 0.2 && Bend.now(d) * s < 0.3; },
  // bird.js の step から呼ばれる。壁にいる間は true
  wallrun(dt, c, lim) {
    if (this !== Strider) return false; const G = Game, P = Player; let w = this.wall; this.rest = (this.rest || 0) - dt;
    if (!w) {
      const s = this.u < 0 ? -1 : 1, out = -Bend.now(this.d) * s, press = c.x * s > 0.35 || out > 0.4 && c.x * s > -0.6; this.push = Math.abs(this.u) > lim - 0.35 && press && this.speed > WALLRUN.speed && !G.dead && !this.drop && !this.clear && this.whirl <= 0 && this.rest <= 0 && this.wallable(this.d + 6, s) ? this.push + dt : 0;
      if (this.push < (out > 0.4 ? 0.03 : WALLRUN.press)) return false; const y = this.air ? clamp(this.h - Gorge.floor(this.d, this.u), 0, 5) : 0.1; w = this.wall = { s, y, v: WALLRUN.up * (0.55 + 0.45 * clamp((this.speed - 26) / 10, 0, 1)), t: 0, d: this.d, bend: out > 0.4, rift: false }; this.air = this.gliding = false; this.push = 0; this.met.wall = true; this.skid = this.peak = 0;
      G.sfx('壁走り!!', 1.4); Sound.whoosh(0.8); this.squawk([0.08, 0.2], 1.1, 1, true); for (let i = 0; i < 8; i++) this.puff(plus(P.p, [w.s * 1.2, 0.4 + Math.random() * 1.5, (Math.random() - 0.5) * 2]), 1.3);
    }
    w.t += dt; const s = w.s, out = Math.max(0, -Bend.now(this.d) * s), jump = this.buffer > 0, held = c.x * s, tired = w.t > WALLRUN.hold + out * 0.8 || this.speed < 23;
    // 上は、がけへ押すほど高く。はなすと、ゆるやかに下りる
    const want = tired ? -1.5 : held > 0.3 || out > 0.4 ? WALLRUN.high * (0.72 + 0.28 * Math.max(held, out)) : held < -0.3 ? -1.5 : WALLRUN.high * 0.45; w.v = damp(w.v, clamp((want - w.y) * 3.2, -8.5, WALLRUN.up), tired ? 3 : 7, dt); w.y = Math.max(0, w.y + w.v * dt); this.skid = 0; this.slide = 0; if (Gorge.over(this.d, 0) && !w.rift) w.rift = true;
    const W = Gorge.wide(this.d, s), a = Gorge.ledge(this.d, s, w.y), k = soft(0, 2.6, w.y); this.u = s * lerp(lim, W + a - 0.25, k); this.h = Gorge.floor(this.d, s * W) * k + Gorge.floor(this.d, this.u) * (1 - k) + w.y; this.wallK = k;
    P.yaw = damp(P.yaw, this.py - s * clamp(w.v * 0.02, -0.12, 0.2), 8, dt); if (Math.random() < dt * 34) this.puff(plus(P.p, [s * 0.5, 0.2, 0.8]), 1.1); if (Math.random() < dt * 16) this.chips(plus(P.p, [s * 0.4, 0.2, 0.6]), 1);
    if (jump || w.y < 0.15 && w.t > 0.5 || G.dead || this.clear || !this.wallable(this.d + 3, s)) {
      const m = Math.round(this.d - w.d), pts = Math.min(600, m * 5) + (w.rift ? 200 : 0); this.wall = null; this.rest = WALLRUN.back; this.buffer = 0; if (G.dead) { this.air = true; this.vh = 0; return true; }
      if (w.y > 0.6) { this.air = true; this.vh = jump ? WALLRUN.jump : 2.5; this.float = BIRD.glide; this.slide = -s * (jump ? WALLRUN.kick : 7); this.u = s * Math.min(Math.abs(this.u), lim); if (jump) { Sound.wing(); Sound.whoosh(0.9); G.addShake(0.15); for (let i = 0; i < 6; i++) this.chips(plus(P.p, [s * 0.4, 0.3, 0]), 3); } } else this.u = s * lim;
      if (m > 25) { G.score += pts; G.sfx(w.rift ? `裂け目を、壁で越えた!! +${pts}` : `壁走り ${m}m!! +${pts}`, 1.2); Sound.tone(0.12, 880, 1320, 0.16, 'triangle'); }
    }
    return true;
  },
  // 走る向きに合わせて、体と目線をかたむける
  step(dt, c) {
    S0.step.call(this, dt, c); if (this !== Strider) return; const w = this.wall; if (!w) this.wallK = damp(this.wallK || 0, 0, 7, dt); const s = w ? w.s : this.wallS || 1; if (w) this.wallS = w.s;
    this.wallR = s * WALLRUN.lean * soft(0, 1, this.wallK); this.camSide = damp(this.camSide || 0, w ? -w.s * 3.4 * this.wallK : 0, 5, dt); if (w) { this.lift = damp(this.lift || 0, clamp(w.v * 0.035, -0.22, 0.3), 9, dt); this.wingK = damp(this.wingK, 0.55, 8, dt); }
  },
  tilt() { return S0.tilt.call(this) + (this === Strider ? this.wallR || 0 : 0); },
  tips() {
    const T = Touch.on; if (this === Strider && !this.drop && !Game.dead) { if (this.wall) return `<b>壁走り！</b>${T ? 'がけの方へ倒しつづけると高く走る。「ジャンプ」' : 'がけの方へ押しつづけると高く走る。スペース'}で、壁をけって跳ぶ`; if (!this.met.wall && this.tip > 9 && this.tip < 40 && !this.note && this.speed > 20 && this.wallable(this.d + 50, 1) && this.wallable(this.d + 50, -1) && !Gorge.over(this.d + 25, 0)) { const t = S0.tips.call(this); return t || `<b>がけを走れる！</b>${T ? 'スティックを上へ倒して加速し、そのまま左右のがけ' : '↑ で加速し、そのまま左右のがけ'}へ寄りつづけろ`; } } return S0.tips.call(this);
  },
}); }
