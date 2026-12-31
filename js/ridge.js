'use strict';
// 雪山の細い尾根。両側が雲の海まで切れ落ちた、幅10mほどの雪の道。横風にあおられながら走りぬけ、その先の絶壁を駆け下りる
//   Gorge.ridge = { a, b, posts }。a〜b で谷の壁がひっくり返り、両側のがけになる。brow と crag は、GLSL（js/frost.js の browAt、cragAt）と同じ形
//   絶壁は、激急斜面（js/chute.js）の、もっと急な物。場所は js/steppe.js の spread が決める
const RIDGE = { len: 470, cliff: { len: 340, k: 1.9 }, wind: 5.2, blow: 1.5, warn: 0.75, every: 3.1, edge: 2.2, hold: 2.4 };
{ const wide = Gorge.wide, floor = Gorge.floor, wall = Gorge.wall, gap = Gorge.gap, things = Gorge.things, get = Bend.get, reset = Strider.reset, S = Math.sin;
  Object.assign(Gorge, {
    ridge: null,
    brow(d) { const r = this.ice && this.ridge; return r ? soft(r.a, r.a + 90, d) * (1 - soft(r.b + 10, r.b + 110, d)) : 0; },
    // 尾根と絶壁では、カメラを高く引いて、がけの下まで見せる
    perch(d) { const c = this.ice && this.ridge && this.steeps.find((s) => s.cliff); return c ? Math.max(this.brow(d), soft(c.a, c.a + 60, d) * (1 - soft(c.b - 60, c.b + 30, d))) : 0; },
    crag: (d, s, a) => (1 + 0.22 * S(d * 0.045 + s * 2) + 0.12 * S(d * 0.13 + s)) * (22 * soft(0, 3.6, a) + 30 * soft(3, 20, a) + 60 * soft(14, 58, a) + 40 * soft(45, 90, a)),
    wide(d, s) { const w = wide.call(Gorge, d, s), k = Gorge.brow(d); return k ? lerp(w, 5.6 + 0.8 * S(d * 0.037 + s * 2) + 0.5 * S(d * 0.13 + s * 5), k) : w; },
    floor(d, u) { const y = floor.call(this, d, u), k = this.ridge ? this.brow(d) : 0; if (!k) return y; const W = this.wide(d, u < 0 ? -1 : 1); return y - 1.6 * k * soft(W - 7, W + 1, Math.abs(u)); },
    wall(d, u) { const y = wall.call(this, d, u), k = this.ridge ? this.brow(d) : 0; if (!k) return y; const s = u < 0 ? -1 : 1, a = Math.abs(u) - this.wide(d, s); return a <= 0 ? 0 : lerp(y, -this.crag(d, s, a), k); },
    gap(k) { const g = gap.call(this, k), r = this.ice && this.ridge; return g && r && g.c > r.a - 40 && g.c < r.b + 40 ? null : g; },
    things(k) { const has = this.cells.has(k), L = things.call(this, k), r = this.ice && this.ridge; if (has || !r) return L; const F = L.filter((o) => o.d < r.a - 20 || o.d > r.b); for (const o of r.posts) if (Math.floor(o.d / 16) === k) F.push(o); this.cells.set(k, F); return F; },
    // a から始まる尾根。氷の柱は、左右のどちらかによせて立て、かならず片側を通れるようにする
    crest(a) {
      const b = a + RIDGE.len, posts = []; let side = this.rnd(1, 870) < 0.5 ? -1 : 1, i = 0; for (let d = a + 135; d < b - 85; d += 52 + this.rnd(i, 871) * 22, i++) { posts.push({ d, u: side * (3.2 + this.rnd(i, 872) * 0.9), r: 0.95, h: 5 + this.rnd(i, 873) * 3, tall: true, a: this.rnd(i, 874) * 6, s: this.rnd(i, 875), id: 92e4 + i }); if (this.rnd(i, 876) < 0.75) side = -side; }
      return { a, b, posts, told: 0, wind: null, next: 1.2, falls: 0 };
    },
  });
  Bend.get = function (j) { const b = get.call(this, j), r = Gorge.ice && Gorge.ridge; return b && r && b.s + b.L > r.a - 25 && b.s < r.b + 40 ? null : b; };
  Strider.reset = function (keep) { Gorge.ridge = null; reset.call(this, keep); };
}
{ const S0 = { step: Sled.step, tips: Sled.tips, blasts: Sled.blasts, route: Sled.route }, R = Math.random;
Object.assign(Sled, {
  route() { const r = S0.route.call(this), g = Gorge.ridge; if (g && this.d < g.b) r.marks.push({ d: (g.a + g.b) / 2, c: 'gap', r: 3 }); return r; },
  step(dt, c) {
    const r = Gorge.ridge, G = Game; if (r && !this.clear && !G.dead && !this.under) {
      const D = this.d; if (D > r.a - 60 && D < r.b + 60) this.wait = Math.max(this.wait, 1.5);
      if (!r.told && D > r.a + 20) { r.told = 1; G.sfx('両側が、がけだ!!', 1.6); Sound.whoosh(1); }
      if (D > r.a + 85 && D < r.b - 25 && !this.drop) {
        // 横風。吹く前に、雪けむりと音で向きを知らせる。よけやすいように、柱の近くでは休む
        const w = r.wind; if (!w) { if ((r.next -= dt) < 0 && !r.posts.some((o) => o.d > D + 4 && o.d < D + 34)) { r.wind = { s: R() < 0.5 ? -1 : 1, t: 0 }; Sound.burst(0.4, 500, 1500, 0.8); } }
        else { w.t += dt; const k = soft(RIDGE.warn, RIDGE.warn + 0.3, w.t) * (1 - soft(RIDGE.warn + RIDGE.blow - 0.3, RIDGE.warn + RIDGE.blow, w.t)); this.u += w.s * k * (RIDGE.wind + Math.min(1.2, G.wave * 0.15)) * dt; if (k > 0.3 && (w.n = (w.n || 0) - dt) < 0) { w.n = 0.25; Sound.burst(0.34, 1100, 600, 0.45); if (!G.calm) G.shake = Math.max(G.shake, 0.16); } if (w.t > RIDGE.warn + RIDGE.blow) { r.wind = null; r.next = RIDGE.every * (0.6 + R() * 0.7); } }
      } else r.wind = null;
    }
    S0.step.call(this, dt, c); if (!r || this.clear || G.dead || this.under) return; const k = Gorge.brow(this.d); if (k < 0.5) return;
    const s = this.u < 0 ? -1 : 1, m = Gorge.wide(this.d, s) - Math.abs(this.u); if (this.drop) { if (r.off) { this.u += r.off * 7 * dt; } return; } r.off = 0;
    // ふちに寄ると、足もとの雪がくずれる
    if (!this.air && m < RIDGE.edge) { this.u -= s * RIDGE.hold * clamp(1 - m / RIDGE.edge, 0, 1) * dt; if (R() < dt * 30) this.puff([Gorge.cx(this.d) + this.u + s * 0.6, this.h + 0.1, -this.d], 1); if ((r.beep = (r.beep || 0) - dt) < 0) { r.beep = 0.28; Sound.tone(0.10, 1150, 900, 0.08, 'square'); Sound.burst(0.2, 900, 300, 0.2); } }
    if (m < -0.25 && (!this.air || this.h < Gorge.floor(this.d, this.u))) { r.off = s; r.falls++; this.pit = null; this.air = this.drop = true; this.flying = false; this.vh = -Gorge.fall(this.d) * this.pace - 1; Sound.whoosh(0.9); G.sfx('足をふみ外した!!', 1.4); }
  },
  tips() {
    const r = Gorge.ridge, T = Touch.on; if (r && !this.drop && !this.clear && !Game.dead && this.d > r.a - 30 && this.d < r.b - 95) { const w = r.wind; if (w) return w.s > 0 ? `<b>左からの横風だ！</b>${T ? 'スティックを左' : '←'}に入れて、こらえろ` : `<b>右からの横風だ！</b>${T ? 'スティックを右' : '→'}に入れて、こらえろ`; return '<b>細い尾根だ！</b>両側は、がけ。まん中を走りぬけろ'; } return S0.tips.call(this);
  },
  blasts() {
    const r = Gorge.ridge, C = Game.cam; if (r && C && this.d > r.a - 120 && this.d < r.b + 40) {
      const E = C.eye, t = Game.time, N = Touch.on ? 26 : 44, list = [];
      // がけの下の、雲の海
      for (let i = 0; i < N; i++) { const q = (n) => ((Math.sin(i * 23.7 + n * 51.3) * 43758.5) % 1 + 1) % 1, span = 260, d0 = q(1) * span, d = d0 + Math.ceil((this.d - 20 - d0) / span) * span, s = i % 2 ? 1 : -1, k = Gorge.brow(d); if (k < 0.6) continue; const u = s * (34 + q(2) * 60 + 5 * Math.sin(t * 0.15 + i)), y = Gorge.floor(d, 0) - 52 - q(3) * 26, p = [Gorge.cx(d) + u, y, -d], w = minus(p, E), l = V.len(w); if (V.dot(w, C.fwd) < 10) continue; list.push([l, p, 15 + q(4) * 13, 0.62 * k, q(5)]); }
      list.sort((a, b) => b[0] - a[0]); for (const [, p, R0, k, q] of list) Cosmos.light(p, R0, [k * 0.92, k * 0.97, k], 5, null, 0.3, q);
      // 横風に流れる雪
      const w = r.wind; if (w) { const k = clamp(w.t / RIDGE.warn, 0.25, 1), v = 24 * w.s, M = Touch.on ? 40 : 80; for (let i = 0; i < M; i++) { const q = (n) => ((Math.sin(i * 77.1 + n * 19.9) * 43758.5) % 1 + 1) % 1, d = this.d + q(1) * 34 - 2, x = ((q(2) * 30 + t * v) % 30 + 30) % 30 - 15, p = [E[0] + x, Gorge.floor(d, 0) + 0.2 + q(3) * q(3) * 5, -d]; Cosmos.light(p, 0.02 + q(4) * 0.025, [0.75 * k, 0.8 * k, 0.88 * k], 0, [v * 0.05, 0, 0]); } }
    }
    S0.blasts.call(this);
  },
}); }
