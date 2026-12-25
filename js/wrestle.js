'use strict';
// 列車の屋根での取っ組み合い。赤い目の大男（brute）が走ってきて、つかみかかる
//   つかまったら、ジャンプかビームを連打して押し返す。押しきれば屋根から投げ落とし、押し負けると投げ飛ばされる
//   組み合ったまま、はりや門の下に来たら伏せる。大男だけが頭をぶつけて落ちる
const WRESTLE = { reach: 0.95, gap: 0.72, tap: 0.10, hold: 0.24, start: 0.45, pull: 0.17, rise: 0.012 };
Object.assign(Rail, {
  // 車両に1人ずつ、ところどころに置く
  // 最初の1人は、横からよじ登ってくる（hide）。そのあとは、交互に、前から走ってくる
  brutes() { let m = 0; const n = Game.wave, N = this.cars.length - 1; for (const c of this.cars.slice(2, N)) { if (c.i % (n > 7 ? 2 : 3) !== 2 % (n > 7 ? 2 : 3)) continue; const hide = m++ % 2 === 0, s = c.s + (hide ? 8.5 : RAIL.len - 2.2), side = m % 4 < 2 ? 1 : -1, u = hide ? side * 1.05 : [0, 0.7, -0.7].find((x) => this.roof(s, x) === c.top); if (u === undefined) continue; this.add('brute', { car: c, s, u, h: c.top, hide, side, hp: 11 + Math.floor(n / 2), size: 1.16, r: 0.6 }); } },
  brute(e, dt, calm) {
    const ds = this.s - e.s, du = this.u - e.u, l = Math.hypot(ds, du), here = this.on(this.s) === e.car; e.rest = Math.max(0, (e.rest || 0) - dt); if (this.grip?.e === e) return;
    if (e.hide) { if (!calm && !this.grip && here && ds > -5.5 && ds < 0) { e.hide = false; e.up = 0.6; const t = this.s + 2.4; if ((this.roof(t, e.u) ?? 9) <= e.car.top + 0.1 && t < e.car.s + RAIL.len - 0.6) e.s = t; if ((this.roof(e.s, e.u) ?? 9) > e.car.top + 0.1) { e.side *= -1; e.u *= -1; } Sound.clank(); Sound.tone(0.28, 170, 85, 0.5, 'sawtooth'); Game.sfx('横から登ってきた!', 1.1); } return; }
    if (e.up > 0) { e.up = Math.max(0, e.up - dt); const k = 1 - e.up / 0.6; e.h = e.car.top - 1.7 * (1 - k) ** 1.5; e.u = e.side * lerp(1.75, 1.05, k * k); e.wait = 0.12; e.rush = true; return; }
    if (calm || e.stun > 0 && e.hp > 0 && !e.rush) return;
    if (!here || e.rest > 0 || l > 13) { e.rush = false; return; }
    if (!e.rush) { e.rush = true; e.wait = 0.45; Sound.tone(0.28, 170, 85, 0.5, 'sawtooth'); } if ((e.wait -= dt) > 0) return;      // ほえてから走りだす
    const sp = 5.4 + Math.min(1.6, Game.wave * 0.12), s = clamp(e.s + ds / l * sp * dt, e.car.s + 0.6, e.car.s + RAIL.len - 0.6), u = clamp(e.u + du / l * sp * dt, -1.1, 1.1), ok = (a, b) => (this.roof(a, b) ?? 9) <= e.h + 0.1; if (ok(s, e.u)) e.s = s; else { const w = e.u > 0 ? -1.1 : 1.1; if (ok(e.s, damp(e.u, w, 4, dt))) e.u = damp(e.u, w, 4, dt); } if (ok(e.s, u)) e.u = u;      // 荷物はよけて回る
    if (this.air && this.vh < 0 && Math.abs(ds) < 0.95 && Math.abs(du) < 0.85 && this.h > e.h + 0.7) { this.vh = 6; e.hp -= 3; e.stun = 0.5; e.rest = 1.0; e.flash = 0.1; Sound.ko(0.5); Game.sfx('踏みつけ!!', 1.2); if (e.hp <= 0) this.down(e, 80); return; }
    if (l < WRESTLE.reach && !this.air && Math.abs(this.h - e.h) < 0.3 && !this.grip && this.fall <= 0 && !this.haul) this.grab(e);
  },
  grab(e) { this.grip = { e, k: WRESTLE.start, t: 0, hit: 0, sway: 0 }; this.vs = this.vu = 0; this.buffer = 0; this.mash = 0; Sound.thud(0.7); Sound.clank(); Game.addShake(0.4); Game.sfx('つかまれた!', 1.3); },
  // 組み合っている間。k は押し合いの目もり（1 で勝ち、0 で負け）
  tussle(dt, c) {
    const g = this.grip, e = g.e, n = Game.wave, W = WRESTLE; if (Game.dead || this.clear || e.hp <= 0) { this.grip = null; return; } g.t += dt; g.hit = Math.max(0, g.hit - dt * 5);
    const car = this.car(this.s), ok = (s) => s > car.s + 0.3 && s < car.s + RAIL.len - 0.3 && (this.roof(s, this.u) ?? 9) <= car.top + 0.05; if (!ok(this.s + W.gap)) this.s = Math.max(car.s + 0.4, this.s - 2.5 * dt); this.u = damp(this.u, clamp(this.u, -0.75, 0.75), 6, dt); e.s = damp(e.s, this.s + W.gap, 16, dt); e.u = damp(e.u, this.u, 16, dt); e.h = this.h; e.yaw = this.way + Math.PI; e.vs = e.vu = 0;
    if (this.mash > 0) { g.k += W.tap * this.mash; g.hit = 1; this.mash = 0; Sound.thud(0.25); if (Math.random() < 0.4) Sound.tone(0.08, 210, 150, 0.12, 'sawtooth'); } if (c.fire) g.k += W.hold * dt; g.k -= (W.pull + Math.min(0.16, n * W.rise)) * dt * (g.t < 0.7 ? 0.3 : 1); g.sway = Math.sin(g.t * 5.2) * 0.5 + Math.sin(g.t * 8.7 + 1) * 0.3;
    if (g.k >= 1) { this.grip = null; Game.sfx('投げ落とした!!', 1.5); Sound.whoosh(0.9); this.down(e, 160); Game.heal(8); } else if (g.k <= 0) { this.grip = null; e.rest = 2.6; e.rush = false; this.toss(e); }
  },
  // 投げ飛ばされる。屋根からは落ちない
  toss(e) { Game.inv = 0; this.hurt(12, Player.p); if (Game.dead) return; const c = this.car(this.s); Game.sfx('投げられた!', 1.2); this.back = c.i; this.s = Math.max(c.s + 0.6, this.s - 0.4); this.vs = this.s - c.s > 4 ? -6.5 : -1.5; this.vh = 4.2; this.air = true; Game.inv = 1.4; Sound.thud(0.9); },
  // 組み合ったまま、はりの下を通る。伏せていれば true
  bonk() { const e = this.grip.e; this.grip = null; if (this.low) { Game.sfx('頭をぶつけた!!', 1.5); Sound.clank(); Sound.thud(1); this.down(e, 260); Game.heal(8); return true; } e.rest = 2.2; e.rush = false; return false; },
  // 2人の姿。手と手を組み、押す方へ体が傾く
  pose() { const g = this.grip; if (!g) return null; const e = g.e, m = this.W(this.s + WRESTLE.gap / 2, this.u, this.h + lerp(1.42, 0.95, this.duck)), r = Q.rot(Q.yaw(this.way), [1, 0, 0]), f = this.dir(this.way), push = (g.k - 0.45) * 0.30 + g.hit * 0.05, at = (s, y) => plus(plus(plus(m, r, s * 0.24 + g.sway * 0.10), f, push), [0, y + g.sway * s * 0.10, 0]); return { L: at(-1, 0), R: at(1, 0), tilt: -0.20 - (g.k - 0.45) * 0.35 - g.hit * 0.06, foe: 0.20 - (g.k - 0.45) * 0.55 - g.hit * 0.05, roll: g.sway * 0.10 }; },
  drawBrute(e, t, look) {
    if (e.hide) return; const g = this.grip?.e === e ? this.pose() : null, go = g ? 0.25 : e.up > 0 ? 0.6 : e.rush && e.wait <= 0 ? 1 : 0, a0 = g ? t * 7 : e.stride * Math.PI, S = e.size, roar = e.up > 0 || e.rush && e.wait > 0 ? 1 : 0, q = Q.mul(Q.yaw(e.yaw), Space.turnTo(0, g ? -g.foe - 0.28 : -0.22 * go + roar * 0.22, g ? -g.roll : 0)), pel = plus(e.p, [0, (1.0 - (g ? 0.08 : 0)) * S + Math.abs(Math.sin(a0)) * 0.05 * go, 0]), at = (v) => plus(pel, Q.rot(q, v.map((x) => x * S)));
    const leg = (s) => { const a = a0 + (s > 0 ? Math.PI : 0); return g ? [s * 0.17, -0.84, s * 0.26 + Math.sin(a) * 0.06] : [s * 0.13, -0.88 + Math.max(0, Math.sin(a)) * 0.34 * go, -Math.cos(a) * 0.46 * go + (1 - go) * s * 0.12]; }, wide = roar ? 0.75 : 0.36;
    Swinger.figure('brute', pel, q, { to: Dune, size: S / VINE.size, L: g ? g.R : at([-wide, 0.42 + roar * 0.35, -0.42 + roar * 0.3]), R: g ? g.L : at([wide, 0.42 + roar * 0.35, -0.42 + roar * 0.3]), hintL: [-0.9, -0.3, 0.2], hintR: [0.9, -0.3, 0.2], legL: leg(-1), legR: leg(1), headPitch: g ? 0.15 : 0.1 }, { ...look, glow: g ? 0.8 : 1.2 + (roar ? 4 : go * 1.2) }); if (roar) Cosmos.light(at([0, 0.72, -0.2]), 0.6, [1.3, 0.18, 0.05]);
  },
});
