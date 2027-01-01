'use strict';
// 凍った湖の、水柱と、沈む場面。水柱は、つぶの1つずつが重さで落ちる。割れ目に追いつかれると、そりごと沈み、湖の手前からやり直す
const GEYSER = { g: 15, max: 620, sink: 2.7, up: 23, tall: 30, warm: 0.02 };
{ const S0 = { step: Sled.step, blasts: Sled.blasts, reset: Sled.reset, ready: Sled.ready, tips: Sled.tips, shatter: Sled.shatter }, R = Math.random;
Object.assign(Sled, {
  spray: [], jets: [], under: null,
  reset(keep) { this.spray = []; this.jets = []; if (this.under) this.pitchUp = 0; this.under = null; S0.reset.call(this, keep); },
  // 水柱。k は大きさ。まん中は高く細く、まわりは低く外へ開く
  plume(d, u, k) {
    const p = Gorge.at(d, u), n = Math.round((Touch.on ? 18 : 30) * Math.min(1.2, 0.35 + k * 0.7)), rise = GEYSER.up * Math.sqrt(k), S = this.spray;
    { const T = GEYSER.tall * Math.pow(k, 0.72) * (0.9 + R() * 0.25), L = 1.5 + 1.5 * Math.sqrt(k); this.jets.push({ p: p.slice(), T, t: 0, life: L, s: R() }); if (k > 0.8 && !Touch.on) this.jets.push({ p: [p[0] + (R() - 0.5) * 5, p[1], p[2] + 1.5], T: T * 0.62, t: -0.10, life: L * 0.85, s: R() }); while (this.jets.length > (Touch.on ? 7 : 11)) this.jets.shift(); }
    for (let i = 0; i < n; i++) {
      const c = i / n, a = R() * 6.283, core = c < 0.55, out = core ? R() * 1.5 : 4.5 + R() * 5.5, up = core ? rise * (0.28 + 0.72 * Math.sqrt(R())) : rise * (0.22 + R() * 0.30), q = (core ? 0.5 : 1.8) * R() * k;
      S.push({ p: [p[0] + Math.cos(a) * q, p[1] + 0.2, p[2] + Math.sin(a) * q], v: [Math.cos(a) * out * k, up, Math.sin(a) * out * k], r: (core ? 0.9 + R() * 1.1 : 0.7 + R() * 0.9) * (0.45 + 0.7 * k), t: -R() * 0.10, life: up / GEYSER.g * 2 + 0.25, s: R(), fine: i % 3 === 0 });
    }
    if (S.length > GEYSER.max) S.splice(0, S.length - GEYSER.max); Sound.splash(0.45 * k); Sound.burst(0.35 * k, 900, 200, 0.9, 'lowpass');
  },
  // 爆風で、そりがゆれて、はね上がる
  jolt(m, far) { if (far > 30 || Game.dead || this.under) return; const k = 1 - far / 30; this.slide += Math.sign(this.u - m.u || 1) * 5 * k; if (!this.air && this.dip <= 0) { this.air = true; this.vh = 2.5 + 3.5 * k; } },
  // 沈みはじめる
  founder(l) {
    if (this.under) return; const G = Game, p = Player.p; l.crack.hit = 1; l.sunk = (l.sunk || 0) + 1; G.inv = 0; this.under = { t: 0, l, h: Gorge.floor(this.d, this.u), roll: (R() < 0.5 ? -1 : 1) * 0.5 }; this.air = this.flying = false; this.speed = 0; this.vh = 0; this.spin = 0; this.bolts = [];
    l.pools = l.pools.filter((h) => Math.hypot(h.d - this.d, h.u - this.u) > 9); l.pools.push({ d: this.d, u: this.u, r: 4.5, to: 7.5 }); l.pools.sort((a, b) => a.d - b.d); this.heave(this.d, this.u, 12, 1.1); this.plume(this.d + 6, this.u - 5, 0.5); this.plume(this.d + 5, this.u + 5, 0.5); this.gush(p, 1); this.split(1.2); Sound.splash(1.1); Sound.burst(0.8, 520, 70, 1.5, 'lowpass');
    this.hurt(LAKE.swamp, p); G.inv = GEYSER.sink + 2; G.sfx('湖にのまれた!!', 1.8); G.addShake(1);
  },
  drown(dt) {
    const G = Game, U = this.under, P = Player, k = clamp((U.t - 0.7) / (GEYSER.sink - 0.7), 0, 1); U.t += dt; G.time += dt; if (G.dead) G.deadT += dt; const l = U.l;
    this.h = U.h - 0.75 * Math.min(1, U.t / 0.3) + 0.22 * Math.sin(U.t * 7) * (1 - k) - 5.2 * k * k; P.p = [Gorge.cx(this.d) + this.u, this.h, -this.d]; P.v = [0, 0, 0]; this.pitchUp = 0.75 * Math.min(1, U.t / 0.8); this.roll = U.roll * Math.min(1, U.t / 1.4) + 0.1 * Math.sin(U.t * 5); this.crouch = 0; this.fast = false;
    for (const h of l.pools) if (h.to) h.r = damp(h.r, h.to, 5, dt); if (R() < dt * 22) this.puff([P.p[0] + (R() - 0.5) * 2.4, U.h + 0.2, P.p[2] + (R() - 0.5) * 2.4], 0.9); if ((U.b = (U.b || 0) - dt) < 0) { U.b = 0.12 + R() * 0.16; Sound.tone(0.12, 170 + R() * 130, 420 + R() * 260, 0.10); if (R() < 0.35) this.split(0.4); }
    this.drift(dt); this.toss(dt); for (const e of this.foes) if (e.hp > 0) e.d += 26 * dt; this.fade = clamp((U.t - GEYSER.sink + 0.7) / 0.6, 0, 1); if (U.t < GEYSER.sink) return; if (G.dead) { if (!U.over) { U.over = true; gameOver(); } return; }
    // 湖の手前へ、もどす。割れた所は、はじめの氷にもどす
    this.under = null; this.pitchUp = 0; this.roll = 0; Object.assign(l, { crack: null, blown: false, rifts: [], blows: [], next: undefined, told: false, warm: true, pop: 0.4, pools: l.pools.filter((h) => !h.to) }); this.raid = null; this.slabs = []; this.spray = []; this.jets = []; this.mines = []; this.foes = []; this.bolts = [];
    this.d = l.a - 6; this.u = 0; this.h = Gorge.floor(this.d, 0); this.yaw = this.py = P.yaw = Gorge.yaw(this.d); this.speed = 34; this.glide = 0; this.dip = 0; this.snow = this.d - 60; this.cam = null; this.fade = 1; this.wait = 6; P.p = Gorge.at(this.d, 0); Dune.was = null; G.inv = 2; G.sfx('もう一度、湖へ!', 1.4);
  },
  step(dt, c) {
    if (this.spray.length) { for (const s of this.spray) { s.t += dt; if (s.t < 0) continue; s.v[1] -= GEYSER.g * dt; for (let i = 0; i < 3; i++) s.p[i] += s.v[i] * dt; } this.spray = this.spray.filter((s) => s.t < s.life && -s.p[2] > this.d - 9); }
    if (this.jets.length) { for (const j of this.jets) j.t += dt; this.jets = this.jets.filter((j) => j.t < j.life && -j.p[2] > this.d - 1); }
    if (this.under) return this.drown(dt); S0.step.call(this, dt, c);
  },
  shatter(l, dt) {
    const c0 = l.crack; S0.shatter.call(this, l, dt); const c = l.crack; if (!c || Game.dead || this.under) return;
    // 岸に着いた時、うしろの湖が、いっせいにふき上がる
    if (c.end && !c.bye) { c.bye = true; for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, d = this.d + 2 + i * 3, u = this.u + s * (10 + i * 2.4); setTimeout(() => { if (Game.scene === Sled && Gorge.lake === l) this.plume(d - 6, u, 0.8); }, i * 90); } Sound.explode(0.8); return; }
    if (c.end) return;
    // すぐうしろで、氷がつぎつぎに持ち上がる。追いつかれるほど、近くではじける
    if ((c.gey = (c.gey ?? 0.5) - dt) < 0) { const near = this.d - c.x; c.gey = 0.22 + 0.028 * clamp(near, 0, 30) * (0.7 + R() * 0.6); const s = R() < 0.5 ? -1 : 1, d = this.d + 3 + R() * 12, u = this.u + s * (6.5 + clamp(near, 0, 30) * 0.35 + R() * 6); if (Gorge.icy(d, u) > 0.4) { this.plume(d, u, 0.3 + R() * 0.2); this.heave(d, u, 4, 0.7); } }
  },
  ready() { const l = Gorge.lake, c = l && l.crack; return c && !c.end ? clamp(1 - (this.d - c.x) / LAKE.gap, 0, 1) : S0.ready.call(this); },
  tips() { return this.under ? '<b>湖に沈む…！</b>氷の上では、全速をゆるめるな' : S0.tips.call(this); },
  blasts() {
    const X = Cosmos, e = Game.cam && Game.cam.eye; for (const j of [...this.jets].sort((a, b) => a.p[2] - b.p[2])) if (j.t > 0) X.light([j.p[0], j.p[1] + j.T * 0.5 - 0.4, j.p[2]], j.T * 0.5, [0.80, 0.90, 1.0], 6, null, j.t / j.life, j.s);
    for (const s of this.spray) { if (s.t < 0) continue; const k = s.t / s.life, near = e ? clamp((V.len(minus(s.p, e)) - 2) / 4, 0, 1) : 1, w = near * (0.75 + 0.45 * s.s); X.light(s.p, s.r * (0.6 + k * 1.1), [0.50 * w, 0.64 * w, 0.76 * w], 4, null, clamp(0.02 + k * 0.62 + (1 - near) * 0.5, 0, 1), s.s); if (s.fine && k < 0.9) { const v = V.norm(s.v); X.light(s.p, 0.10, [0.55, 0.7, 0.8].map((x) => x * near * (1 - k)), 0, v.map((x) => x * 0.9)); } }
    S0.blasts.call(this);
  },
}); }
