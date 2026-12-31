'use strict';
// 凍った湖の爆撃。敵の爆撃機が、うしろから低く飛びこえながら爆弾を落とし、氷をふき飛ばす。最初の爆撃で、湖全体が割れはじめる（js/lake.js の shatter）
//   落ちる所には、先に赤い輪が出る。爆発のあとは大きな穴があき、まわりの氷は板に割れ（Gorge.lake.blows、GLSL は js/frost.js の blowAt）、氷の板が空へ飛び散る
const RAID = { first: 18, every: 5.2, up: 15, T: 1.35, ahead: 34, step: 21, wide: 27, slabs: 110 };
Object.assign(BEASTS, {
  // 爆撃機。前が -Z、はば約19m
  bomber() {
    const S = new Shape(), A = [0.115, 0.125, 0.14], B = [0.075, 0.082, 0.095], P = PACK_ARMOR;
    S.loft([[-9.6, 0.05, 0.05, -0.25], [-9.0, 0.32, 0.26, -0.20], [-7.6, 0.72, 0.58, -0.08], [-5.6, 1.02, 0.86, 0.04], [-2.5, 1.30, 1.00, 0.05], [2.5, 1.38, 0.98, 0.05], [6.0, 1.05, 0.80, 0.12], [8.4, 0.62, 0.52, 0.22], [9.2, 0.30, 0.30, 0.26]], A, P, 22, 2.5);
    S.loft([[-7.5, 0.10, 0.06, 0.48], [-6.9, 0.40, 0.34, 0.56], [-5.9, 0.50, 0.46, 0.68], [-4.8, 0.40, 0.30, 0.84], [-4.0, 0.10, 0.06, 0.94]], [0.03, 0.045, 0.06], LENS, 16);
    S.box(0, -0.93, 0.6, 0.62, 0.07, 2.6, [0.02, 0.02, 0.024], DULL);
    S.both((s) => {
      S.wing(s * 0.9, s * 9.4, 6.0, 2.0, 0.34, 0.07, 0.4, 5.0, A, P); S.wing(s * 5.2, s * 6.4, 3.98, 3.42, 0.215, 0.185, 2.72, 3.36, PACK_RED, P);
      S.wing(s * 0.5, s * 3.7, 2.7, 1.2, 0.13, 0.05, 7.6, 9.0, B, P);
      S.hull([[0.4, 6.0, 9.0, 0.10, 0.75], [2.9, 8.2, 9.7, 0.045, 1.25]].map(([y, z0, z1, t, x]) => [[s * x - t, y, z0 + 0.6], [s * x, y, z0], [s * x + t, y, z0 + 0.6], [s * x + t, y, z1 - 0.4], [s * x, y, z1], [s * x - t, y, z1 - 0.4]]), B, P);
      for (const [x, z] of [[2.6, 0.2], [4.6, 1.5]]) { S.loft([[z - 2.0, 0.40, 0.40, -0.72, s * x], [z - 1.6, 0.50, 0.50, -0.72, s * x], [z + 0.8, 0.50, 0.50, -0.72, s * x], [z + 2.0, 0.36, 0.36, -0.70, s * x]], B, P, 16); S.loft([[z - 2.04, 0.34, 0.34, -0.72, s * x], [z - 1.9, 0.30, 0.30, -0.72, s * x]], [0.012, 0.012, 0.014], DULL, 14); S.loft([[z + 1.98, 0.30, 0.30, -0.70, s * x], [z + 2.06, 0.26, 0.26, -0.70, s * x]], [1.0, 0.42, 0.12], LAMP(3.2), 14); S.box(s * x, -0.30, z + 0.1, 0.07, 0.28, 0.9, B, P); }
      S.box(s * 9.35, 0, 5.0, 0.06, 0.05, 0.25, [1.0, 0.10, 0.04], LAMP(3)); S.box(s * 0.42, -0.42, -8.4, 0.06, 0.05, 0.16, [1.0, 0.14, 0.04], LAMP(3));
    }); return S;
  },
  // 爆弾。前が -Z、長さ約2m
  bomb() {
    const S = new Shape(), A = [0.10, 0.11, 0.10]; S.loft([[-1.05, 0.03, 0.03], [-0.92, 0.15, 0.15], [-0.60, 0.27, 0.27], [0.0, 0.31, 0.31], [0.5, 0.24, 0.24], [0.95, 0.11, 0.11]], A, PACK_ARMOR, 16); S.loft([[-0.52, 0.289, 0.289], [-0.38, 0.302, 0.302]], [0.62, 0.40, 0.03], PACK_ARMOR, 16);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), n = Math.sin(a), t = 0.018; S.hull([[0.06, 0.55, 1.0], [0.36, 0.80, 1.12]].map(([r, z0, z1]) => [[c * r - n * t, n * r + c * t, z0], [c * r + n * t, n * r - c * t, z0], [c * r + n * t, n * r - c * t, z1], [c * r - n * t, n * r + c * t, z1]]), A, PACK_ARMOR); } return S;
  },
});

{ const S0 = { step: Sled.step, shatter: Sled.shatter, sow: Sled.sow, blasts: Sled.blasts, tips: Sled.tips, reset: Sled.reset, mines: Sled.drawMines }, R = Math.random;
Object.assign(Sled, {
  raid: null, slabs: [],
  reset(keep) { this.raid = null; this.slabs = []; S0.reset.call(this, keep); },
  step(dt, c) { const l = Gorge.lake; if (l && !l.warm && this.d > l.a - 260) { const k = ['bomber', 'bomb', 'floe'].find((k) => !Cosmos.mesh[k]); k ? Route.mesh(k) : l.warm = true; } S0.step.call(this, dt, c); if (this.slabs.length) this.toss(dt); },
  shatter(l, dt) {
    const G = Game; if (l.next === undefined) { l.next = l.A + RAID.first; l.blows = []; l.wait = 0; l.runs = 0; }
    l.wait -= dt; if (!this.raid && !G.dead) { if (l.runs ? l.wait <= 0 && this.d < l.B - 150 : this.d > l.next) this.scramble(l); }
    if (this.raid) this.bombing(l, this.raid, dt); S0.shatter.call(this, l, dt); const c = l.crack; if (!c || c.end || G.dead) return;
    // 走る所のわきで、氷がつぎつぎにはじけ飛ぶ
    if ((l.pop = (l.pop ?? 0.4) - dt) < 0) { const last = this.d > l.B - LAKE.end; l.pop = (0.34 + R() * 0.42) * (last ? 0.6 : 1); const d = this.d + 16 + R() * 42, s = R() < 0.5 ? -1 : 1, u = this.u + s * (9 + R() * 16); if (Gorge.icy(d, u) > 0.6 && !l.posts.some((h) => Math.hypot(h.d - d, h.u - u) < 5)) { this.heave(d, u, 6, 0.85); this.plume(d, u, 0.42 + R() * 0.25); this.split(0.8); Sound.burst(0.5, 260, 60, 0.5, 'lowpass'); G.addShake(0.14); if (d < l.B - 20) this.hole(l, d, u, 2.2 + R() * 1.6); } }
  },
  // 爆撃機を呼ぶ。1回目は両わきへ、2回目からは行く手へ落とす
  scramble(l) {
    const n = Game.wave, first = !l.runs++, N = first ? 4 : 3 + Math.min(2, n >> 2); l.wait = Math.max(3.6, RAID.every - n * 0.12); let s = R() < 0.5 ? -1 : 1; const aim = [];
    for (let i = 0; i < N; i++, s = -s) aim.push(first ? { a: RAID.ahead + (i >> 1) * 24 + (i % 2) * 5, u: s * (11 + R() * 4) } : { a: RAID.ahead + i * RAID.step, u: i ? s * (4.5 + R() * 4) : 0 });
    this.raid = { t: 0, d: this.d - 95, u: this.u + s * 3, h: 30, yaw: 0, roll: 0, aim, first, v: 0 }; Game.sfx('爆撃機だ!!', 1.6); for (const w of [0, 170, 340]) setTimeout(() => Sound.tone(0.15, 988, 740, 0.13, 'square'), w); Sound.burst(0.8, 160, 700, 1.5, 'lowpass'); Sound.tone(0.24, 70, 150, 1.5, 'sawtooth');
  },
  bombing(l, r, dt) {
    const G = Game; r.t += dt; const past = r.d - this.d; r.v = this.pace + (past < 60 ? 72 : 95); r.d += r.v * dt; r.u = damp(r.u, this.u, past < 0 ? 1.2 : 0.2, dt); r.roll = damp(r.roll, past > 70 ? 0.35 : Math.sin(r.t * 2.2) * 0.07, 2, dt); r.h = past > 80 ? r.h + (past - 80) * 0.30 * dt : damp(r.h, RAID.up, 1.8, dt);
    const at = Gorge.at(r.d, r.u); r.p = [at[0], Math.max(Gorge.floor(r.d, r.u), at[1]) + r.h, at[2]];
    if (!r.near && past > -18) { r.near = true; Sound.explode(0.35); Sound.burst(1.0, 900, 110, 1.4, 'lowpass'); G.addShake(0.45); for (let i = 0; i < 14; i++) this.puff(plus(Player.p, [(R() - 0.5) * 16, 0.4, (R() - 0.5) * 14]), 1.5); }
    while (r.aim.length && past > r.aim[0].a - 38 && !G.dead) { const q = r.aim.shift(), T = RAID.T, d = this.d + this.pace * T + q.a, u = clamp(this.u + q.u, -56, 56); if (d < l.B - 12 && !Gorge.pool(d, u, -1)) { this.drops({ p: r.p }, T, d, u); const m = this.mines[this.mines.length - 1]; if (m) m.ice = true; } }
    if (past > 300) this.raid = null;
  },
  sow(dt) { const L = this.mines.filter((m) => m.ice); S0.sow.call(this, dt); const l = Gorge.lake; if (l) for (const m of L) if (m.done) this.blow(l, m); },
  // 氷の上の爆発
  blow(l, m) {
    const G = Game, p = m.to, far = Math.hypot(m.d - this.d, m.u - this.u), k = clamp(1.25 - far / 110, 0.25, 1); l.blown = true; this.boom([p[0], p[1] + 1.8, p[2]], 4.4); this.spark([p[0], p[1] + 1, p[2]], 60, 38); this.heave(m.d, m.u, 22, 2.0); this.plume(m.d, m.u, 1.55 + R() * 0.35); for (const s of [-1, 1]) this.plume(m.d + (R() - 0.5) * 6, m.u + s * (4 + R() * 2), 0.6 + R() * 0.25); this.jolt(m, far);
    // 水と雪の柱
    for (let i = 0; i < 20; i++) { const a = R() * 6.283, q = R() * 2.2, up = 7 + R() * 17; this.dust.push({ p: [p[0] + Math.cos(a) * q, p[1] + R() * 2, p[2] + Math.sin(a) * q], v: [Math.cos(a) * (1.5 + R() * 3), up, Math.sin(a) * (1.5 + R() * 3)], r: 2.0 + R() * 2.0, t: 0, life: 0.7 + R() * 0.6, s: R() }); }
    this.hole(l, m.d, m.u, 4.6 + R() * 1.4); l.blows.push({ d: m.d, u: m.u, r: RAID.wide }); l.blows.sort((a, b) => a.d - b.d); Sound.explode(1.0 * k); Sound.splash(0.9 * k); this.split(1.2); Sound.burst(0.9 * k, 120, 34, 1.5, 'lowpass'); G.addShake(1.35 * k); setTimeout(() => Sound.splash(0.8 * k), 900); Sound.tone(0.4 * k, 46, 22, 1.4);
    for (const e of this.foes) if (e.hp > 0 && Math.hypot(e.d - m.d, e.u - m.u) < 6 && Math.abs(e.p[1] - p[1]) < 5) { G.sfx('敵の爆弾で、敵がふき飛んだ!!', 1.2); this.harm(e, 99, [0, 8, 0]); }
  },
  hole(l, d, u, r) { if (l.pools.some((h) => Math.hypot(h.d - d, h.u - u) < (h.to || h.r) + r * 0.6)) return; l.pools.push({ d, u, r: 0.5, to: r }); l.pools.sort((a, b) => a.d - b.d); },
  // 氷の板をはね上げる
  heave(d, u, n, k) {
    const p = Gorge.at(d, u); for (let i = 0; i < n; i++) { const a = R() * 6.283, q = 0.6 + R() * 2.6 * k, m = (0.42 + R() * R() * 0.9) * Math.min(1.25, k + 0.2); this.slabs.push({ p: [p[0] + Math.cos(a) * q, p[1] + 0.3, p[2] + Math.sin(a) * q], v: [Math.cos(a) * (2 + R() * 7) * k, (6 + R() * 9) * (0.55 + 0.45 * k), Math.sin(a) * (2 + R() * 7) * k], a: R() * 6, w: (R() - 0.5) * 9, y: R() * 6, b: (R() - 0.5) * 1.2, m, t: 0 }); }
    this.chips(plus(p, [0, 0.5, 0]), Math.round(14 * k)); for (let i = 0; i < 6 * k; i++) this.puff(plus(p, [(R() - 0.5) * 4, R() * 2, (R() - 0.5) * 4]), 1.9); if (this.slabs.length > RAID.slabs) this.slabs.splice(0, this.slabs.length - RAID.slabs);
  },
  toss(dt) {
    for (const s of this.slabs) {
      s.t += dt; if (s.rest) { s.a = damp(s.a, s.lie, 9, dt); if (s.wet) s.p[1] -= 0.5 * dt; continue; } s.v[1] -= 21 * dt; for (let i = 0; i < 3; i++) s.p[i] += s.v[i] * dt; s.a += s.w * dt;
      const d = -s.p[2], u = s.p[0] - Gorge.cx(d), y = Gorge.floor(d, u) + 0.12; if (s.v[1] > 0 || s.p[1] > y) continue; s.p[1] = y;
      if (Gorge.pool(d, u, 0)) { s.rest = s.wet = true; s.lie = Math.round(s.a / Math.PI) * Math.PI + 0.25; for (let i = 0; i < 3; i++) this.puff(plus(s.p, [R() - 0.5, 0.4, R() - 0.5]), 1.0); } else if (s.v[1] < -5) { s.v = [s.v[0] * 0.5, -s.v[1] * 0.28, s.v[2] * 0.5]; s.w *= -0.5; if (Math.abs(d - this.d) < 40) Sound.burst(0.10, 2600, 500, 0.08); } else { s.rest = true; s.lie = Math.round(s.a / Math.PI) * Math.PI + (R() - 0.5) * 0.3; }
    }
    this.slabs = this.slabs.filter((s) => s.t < 7 && -s.p[2] > this.d - 12);
  },
  drawMines() {
    const X = Cosmos, L = this.mines, T = Game.time; this.mines = L.filter((m) => !m.ice); S0.mines.call(this); this.mines = L;
    for (const m of L) if (m.ice && m.p) {
      const k = clamp(m.t / m.T, 0, 1), on = Math.sin(T * 26) > 0, r = 5.2; Dune.put('bomb', m.p, Space.turnTo(0, -0.25 - k * 1.15, 0), 1.35, { glow: 1, lit: 1 });
      for (let j = 0; j < 8; j++) X.light(plus(m.to, [0, 0.4 + j * 1.0, 0]), 0.85 - j * 0.07, (on ? [3.2, 0.26, 0.06] : [1.6, 0.13, 0.03]).map((x) => x * (1 - j / 9)));      // 遠くからも見える、赤い光の柱
      for (let i = 0; i < 30; i++) { const a = T * 1.2 + i / 30 * Math.PI * 2, x = m.to[0] + Math.cos(a) * r, z = m.to[2] + Math.sin(a) * r; X.light([x, Gorge.land(x, z) + 0.2, z], 0.36, on ? [7.5, 0.6, 0.14] : [4.2, 0.35, 0.10]); const q = r * (1 - k), x1 = m.to[0] + Math.cos(-a) * q, z1 = m.to[2] + Math.sin(-a) * q; if (i % 2) X.light([x1, Gorge.land(x1, z1) + 0.16, z1], 0.24, [6, 2.2, 0.4]); }
    }
  },
  blasts() {
    const r = this.raid, X = Cosmos; for (const s of this.slabs) Dune.put('floe', s.p, Q.mul(Q.yaw(s.y), Space.turnTo(0, s.a, s.b * (s.rest ? 0.15 : 1))), [s.m, s.m, s.m], { lit: 1, seed: s.m * 9 });
    if (r && r.p) { const q = Space.turnTo(Gorge.yaw(r.d), r.d - this.d > 80 ? 0.16 : 0, r.roll); Dune.put('bomber', r.p, q, 1, { lit: 1, glow: 1.4 }); for (const [x, z] of [[2.6, 2.4], [4.6, 3.7]]) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) X.light(plus(r.p, Q.rot(q, [s * x, -0.70, z + i * 0.7])), 0.75 - i * 0.18, [5 - i, 1.9 - i * 0.4, 0.5]); }
    S0.blasts.call(this);
  },
  tips() { const l = Gorge.lake; if (l && this.mines.some((m) => m.ice && m.d > this.d) && !Game.dead && !this.drop) return `<b>爆撃だ！</b>赤い輪の所に、大きな穴があく。${Touch.on ? 'スティックで' : '← → で'}早めによけろ`; return S0.tips.call(this); },
}); }
