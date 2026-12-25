'use strict';
// 森の小鳥の群れ（js/speeder.js への追加）。茂みからいっせいに飛び立ち、一瞬だけ前をふさぐ。ぶつかっても痛くない。ビームを撃つと、驚いて散る
{
  const TOP = [0.42, 0.20, 0.065], DARK = [0.17, 0.085, 0.035], PALE = [0.85, 0.42, 0.14], F = [0.9, 0, 0];
  Object.assign(BIKES, {
    // 体は前が -Z。頭、くちばし、尾
    finch: () => { const S = new Shape(); S.loft([[-0.115, 0.010, 0.010, 0.030], [-0.095, 0.032, 0.032, 0.030], [-0.060, 0.040, 0.040, 0.026], [-0.025, 0.046, 0.045, 0.008], [0.030, 0.050, 0.046, 0], [0.080, 0.030, 0.028, 0.006], [0.110, 0.012, 0.010, 0.012]].map(([z, w, h, y]) => [z, w, h, y]), TOP, F, 12); S.tube([0, -0.018, -0.045], [0, -0.022, 0.060], 0.034, 0.028, PALE, F, 10); S.tube([0, 0.028, -0.110], [0, 0.024, -0.145], 0.010, 0.002, [0.30, 0.20, 0.08], F, 6); S.box(0, 0.014, 0.155, 0.022, 0.004, 0.055, DARK, F); S.both((s) => S.box(s * 0.030, 0.040, -0.084, 0.005, 0.006, 0.006, [0.01, 0.01, 0.01], [0.1, 0, 0])); return S; },
    finchWing: () => { const S = new Shape(); S.hull([[0, 0.060, -0.045], [0.10, 0.068, -0.055], [0.19, 0.045, -0.030], [0.26, 0.010, 0.030]].map(([x, c, z]) => [[x, 0.006, z], [x, 0.004, z + c * 1.7], [x, -0.004, z + c * 1.7], [x, -0.006, z]]), DARK, F); return S; },
    finchWingL: () => { const S = new Shape(); S.hull([[-0.26, 0.010, 0.030], [-0.19, 0.045, -0.030], [-0.10, 0.068, -0.055], [0, 0.060, -0.045]].map(([x, c, z]) => [[x, 0.006, z], [x, 0.004, z + c * 1.7], [x, -0.004, z + c * 1.7], [x, -0.006, z]]), DARK, F); return S; },
  });
}
const Flock = {
  wait: 9, t: -1, birds: [], told: 0,
  reset() { this.wait = 8 + Math.random() * 6; this.t = -1; this.birds = []; },
  // 飛び立つ。1羽ごとに、目の前を通る場所と時刻を決める
  burst() {
    const n = 16 + Math.min(8, Game.wave), side = Math.random() < 0.5 ? -1 : 1; this.t = 0; this.side = side; this.scared = 0; Sound.flutter();
    this.birds = Array.from({ length: n }, (_, i) => ({ d: Math.random() * 0.45, near: 2.6 + Math.random() * 3.4, u: (Math.random() - 0.5) * 3.4, h: (Math.random() - 0.5) * 1.9, from: side * (2 + Math.random() * 5), out: (Math.random() < 0.7 ? -side : side) * (5 + Math.random() * 6), w: 15 + Math.random() * 6, a: Math.random() * 6.3, size: 1.25 + Math.random() * 0.5, q: null }));
  },
  step(dt) {
    const S = Speeder, G = Game, left = S.goalD + Player.p[2];
    if (this.t < 0) { if (!G.dead && !S.clear && left > 330 && !Rear.back(S) && !Wild.herd.length && S.speed > 34 && (this.wait -= dt) <= 0) this.burst(); return; }
    this.t += dt; if (!this.scared && this.t > 0.25 && S.bolts.some((b) => b.mine && b.t < 0.05)) { this.scared = this.t; Sound.flutter(0.6); }
    if (this.t > 2.9 || Rear.back(S)) { this.t = -1; this.birds = []; this.wait = 17 + Math.random() * 12 - Math.min(5, G.wave * 0.5); }
  },
  // 目から見た場所。前から近づき、少しの間ただよい、横と上へ抜ける
  spot(b, t) {
    const k = t - b.d, come = soft(0, 0.75, k), off = Math.max(0, k - 1.45), run = this.scared ? Math.max(0, t - this.scared) : 0, go = off * off * 3.2 + run * run * 9 + run * 2;
    return [b.near + (1 - come) * 30 - off * 1.5, lerp(b.from, b.u, come) + Math.sin(t * 4.1 + b.a) * 0.45 + b.out * go * 0.55, lerp(-2.1, b.h, come) + Math.sin(t * 5.3 + b.a * 2) * 0.28 + go * 1.5];
  },
  draw() {
    if (this.t < 0 || !Game.cam) return; const c = Game.cam, f = V.norm([c.fwd[0], 0, c.fwd[2]]), r = [-f[2], 0, f[0]], t = this.t;
    const at = (b, t) => { const [z, x, y] = this.spot(b, t); return [0, 1, 2].map((i) => c.eye[i] + f[i] * z + r[i] * x + (i === 1 ? y : 0)); }, rz = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
    for (const b of this.birds) {
      if (t < b.d) continue; const [z] = this.spot(b, t); if (z < 0.9) continue; const p = at(b, t), n = this.spot(b, t + 0.05), o = this.spot(b, t), vx = (n[1] - o[1]) / 0.05, vy = (n[2] - o[2]) / 0.05;
      if (p[1] < landAt(p[0], p[2]) + 0.15) p[1] = landAt(p[0], p[2]) + 0.15;
      const yaw = Math.atan2(-f[0], -f[2]) - clamp(vx * 0.16, -1.2, 1.2), up = clamp(vy * 0.09, -0.4, 0.8), q = Space.turnTo(yaw, up, clamp(-vx * 0.10, -0.7, 0.7)), flap = Math.sin(t * b.w * 2.6 + b.a) * 0.95 + 0.18, s = b.size, sh = (x) => { const w = Q.rot(q, [x * s, 0.022 * s, -0.01 * s]); return p.map((v, i) => v + w[i]); }, g = { seed: b.a };
      Grove.put('finch', p, q, s, g); Grove.put('finchWing', sh(0.03), Q.mul(q, rz(flap)), s, g); Grove.put('finchWingL', sh(-0.03), Q.mul(q, rz(-flap)), s, g);
    }
  },
};
Object.assign(Sound, {
  // たくさんの羽音と、短いさえずり
  flutter(k = 1) {
    if (!this.ctx) return; const c = this.ctx, r = Math.random; for (let i = 0; i < 26; i++) this.grain(this.side(r() * 1.6 - 0.8), i * 0.032 + r() * 0.03, 0.035 + r() * 0.03, 'bandpass', 900 + r() * 1100, 500, 0.9, 0.34 * k * Math.sin(Math.PI * (i + 1) / 28));
    for (let i = 0; i < 7; i++) { const t = c.currentTime + 0.05 + r() * 0.9, o = c.createOscillator(), g = c.createGain(), f = 2300 + r() * 1100; o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * (1.12 + r() * 0.15), t + 0.05); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.022 * k, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.08); o.connect(g); g.connect(this.side(r() * 1.4 - 0.7)); o.start(t); o.stop(t + 0.09); }
  },
});
{
  const old = { step: Speeder.step, reset: Speeder.reset, blasts: Speeder.blasts, tips: Speeder.tips };
  Speeder.step = function (dt, c) { old.step.call(this, dt, c); if (this === Speeder) Flock.step(dt); };
  Speeder.reset = function (keep) { old.reset.call(this, keep); if (this === Speeder) Flock.reset(); };
  Speeder.blasts = function () { if (this === Speeder) Flock.draw(); old.blasts.call(this); };
  Speeder.tips = function () { if (this === Speeder && Flock.t >= 0 && Flock.told < 3) { if (!Flock.t0) { Flock.t0 = 1; Flock.told++; } return '<b>小鳥の群れだ！</b>前が見えない。ビームを撃てば散る'; } Flock.t0 = 0; return old.tips.call(this); };
}
