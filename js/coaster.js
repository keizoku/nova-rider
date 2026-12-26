'use strict';
// 列車の上り下り。トンネルと鉄橋の間に、トロッコのような木組みの高架を通す
//   hills = [{ a, b, H }]。ゆっくり上り、頂上から一気に落ち、もう一度小さく跳ねる。線路の高さ track に足すので、車両も人も自然に傾く
//   上りでは樽が転がってくる。頂上をこえると体が浮く。伏せてつかまれば浮かない
const COAST = { high: 17, hump: 6, seg: 5, slow: 1.05, keg: 1.0, roll: 8 };
const TIMBER = [0.20, 0.125, 0.065], TIMBER2 = [0.145, 0.09, 0.048], WOODY = [0.88, 0, 0];
Object.assign(BEASTS, {
  coDeck() { const S = new Shape(), L = COAST.seg / 2; S.both((s) => { S.box(s * 1.0, -0.28, 0, 0.17, 0.24, L + 0.05, TIMBER, WOODY, 1); S.box(s * 1.95, -0.16, 0, 0.09, 0.09, L + 0.05, TIMBER2, WOODY, 1); }); for (let i = 0; i < 5; i++) S.box(0, -0.04, -L + 0.5 + i, 2.15 + (i % 2) * 0.12, 0.06, 0.16, i % 2 ? TIMBER : TIMBER2, WOODY); return S; },
  coPier() {
    const S = new Shape(), H = 26, x = (y, s) => s * (1.0 + y * 0.17); S.box(0, -0.66, 0, 2.2, 0.16, 0.2, TIMBER, WOODY);
    for (const s of [-1, 1]) { S.tube([x(0, s), -0.6, 0], [x(H, s), -H, 0], 0.16, 0.19, TIMBER, WOODY, 7); S.tube([s * 0.35, -0.6, 0], [s * 0.6, -H, 0], 0.14, 0.16, TIMBER2, WOODY, 7); }
    for (let y = 0.8; y < H - 4; y += 4.2) { const z = y + 4.2; S.box(0, -z, 0.17, x(z, 1) + 0.25, 0.12, 0.06, TIMBER, WOODY); S.tube([x(y, -1), -y, -0.16], [x(z, 1), -z, -0.16], 0.075, 0.075, TIMBER2, WOODY, 5); S.tube([x(y, 1), -y, 0.2], [x(z, -1), -z, 0.2], 0.075, 0.075, TIMBER2, WOODY, 5); } return S;
  },
  keg() { const S = new Shape(); S.disc([[-0.46, 0.27], [-0.42, 0.30], [-0.2, 0.385], [0.2, 0.385], [0.42, 0.30], [0.46, 0.27]], [0.26, 0.15, 0.07], [0.7, 0, 0], 18, 0, 0); for (const x of [-0.3, 0.3]) S.disc([[x - 0.035, 0.372], [x + 0.035, 0.372]], PACK_RUST, DULL, 18, 0, 0); S.box(0.47, 0, 0, 0.012, 0.05, 0.24, [0.6, 0.12, 0.04], PACK_ARMOR); S.box(-0.47, 0, 0, 0.012, 0.05, 0.24, [0.6, 0.12, 0.04], PACK_ARMOR); return S; },
});
Object.assign(Rail, {
  hills: [], kegs: [],
  lift() {
    this.kegs = []; this.nextKeg = 1; this.onHill = null; this.floated = null; const F = [...Gorge.vals.map((v) => [v.a, v.b]), ...Gorge.tuns].sort((a, b) => a[0] - b[0]); this.hills = [];
    F.slice(1).forEach((f, i) => { const a = F[i][1] + 10, b = f[0] - 10, L = b - a; if (L >= 165) this.hills.push({ a, b, L, H: COAST.high * clamp(L / 215, 0.7, 1.15) }); });
  },
  hillAt(d, m = 0) { return this.hills.find((h) => d > h.a - m && d < h.b + m) || null; },
  hill(d) { const h = this.hillAt(d); if (!h) return 0; const u = (d - h.a) / h.L; return u < 0.70 ? h.H * soft(0, 0.36, u) * (1 - soft(0.41, 0.70, u)) : COAST.hump * h.H / COAST.high * soft(0.70, 0.85, u) * (1 - soft(0.85, 1, u)); },
  slope(d) { return (this.hill(d + 3) - this.hill(d - 3)) / 6; },
  // 体にかかる重さ。頂上で軽くなる（谷で重くすると、すき間を跳べなくなる）
  weight(d = this.base + this.s) { return this.hillAt(d) ? clamp(RAIL.g + this.v * this.v * (this.hill(d + 7) - 2 * this.hill(d) + this.hill(d - 7)) / 49 * 1.15, 3.2, RAIL.g) : RAIL.g; },
  // 列車の速さ。上りで遅く、下りで速い
  pace() { const d = this.base + this.s; return clamp(1 - this.slope(d) * COAST.slow - this.slope(d + 8) * 0.25, 0.62, 1.55); },
  coast(dt) {
    const d = this.base + this.s, h = this.hillAt(d), G = Game, k = this.slope(d), next = this.hills.find((h) => h.a > d && h.a < d + 55), live = !this.clear && !G.dead && this.fall <= 0 && !this.haul;
    if (next && !next.told) { next.told = true; this.nextKeg = 0.2; if (!this.clear) G.sfx('急な上りだ!', 1.2); Sound.tone(0.13, 392, 385, 0.5, 'sawtooth'); }
    if (h) {
      const u = (d - h.a) / h.L; if (k > 0.05 && (h.z = (h.z || 0) - dt) < 0) { h.z = 0.15; Sound.burst(0.09, 2400, 1300, 0.03); Sound.tone(0.06, 210, 150, 0.04, 'square'); }
      if (u > 0.37 && !h.top) { h.top = true; if (live) G.sfx('落ちるぞ!!', 1.6); Sound.burst(0.4, 300, 1900, 1.4); }
      if (k < -0.08) { if ((h.w = (h.w || 0) - dt) < 0) { h.w = 0.24; Sound.burst(0.10 - k * 0.35, 1500 + this.v * 30, 700, 0.42); } G.shake = Math.max(G.shake, -k * 0.75); if (Math.random() < dt * 40) for (const s of [-1, 1]) this.spark(this.W(this.s + 2 + Math.random() * 10, s * 0.95, 0.3), 2, 9); }
      if (u > 0.70 && !h.dip) { h.dip = true; Sound.thud(1); Sound.clank(); G.addShake(0.6); for (const s of [-1, 1]) this.spark(this.W(this.s + 3, s, 0.3), 14, 10); if (live) G.score += 200; }
      // 体が浮く。伏せていれば、つかまっていられる
      const w = this.weight(d), id = u < 0.70 ? 1 : 2; if (live && !this.air && !this.grip && !this.low && w < 8.5 && h.up !== id) { h.up = id; this.vh = 3.4; this.air = true; this.coyote = 0; this.back = this.car(this.s).i; Sound.whoosh(0.5); G.sfx('体が浮く!!', 1.3); }
      if (w < 9) for (const e of this.foes) if (e.kind === 'ward' && !e.hide && e.hp > 0) { e.windup = 0; e.cool = Math.max(e.cool, 0.6); if (Math.abs(e.s - this.s) < 26 && Math.random() < dt * 0.22) { Sound.tone(0.12, 520, 180, 0.6, 'sawtooth'); this.down(e, 0); } }
    }
    // 樽。上りの間、前から転がってくる
    const calm = !live || this.wreck || this.cut || this.lost && !this.across || this.grip || this.look > 0; if (h && k > 0.12 && d < h.a + h.L * 0.3 && !calm && this.cars[this.cars.length - 1].s - this.s > 14) { if ((this.nextKeg -= dt) < 0) { this.nextKeg = Math.max(0.6, COAST.keg - G.wave * 0.06) * (0.8 + Math.random() * 0.4); const n = [-0.85, 0, 0.85][Math.random() * 3 | 0]; this.kegs.push({ s: Math.min(this.s + 27, this.cars[this.cars.length - 1].s - 1), u: Math.random() < 0.5 ? n : clamp(this.u, -0.9, 0.9), v: COAST.roll * 0.6, a: 0, h: null, vh: 0 }); if (!h.keg) { h.keg = true; G.sfx('樽が転がってくる!', 1.2); } } }
    for (const b of this.kegs) {
      b.v = clamp(b.v + (this.slope(this.base + b.s) * 14 - 0.6) * dt, 0, 12); b.s -= b.v * dt; b.a += b.v * dt / 0.38; const c = this.on(b.s), y = c ? c.top : null; if (b.h === null) b.h = y ?? 4; if (y !== null && b.h <= y + 0.01) { b.h = y; b.vh = 0; } else { b.vh -= RAIL.g * dt; b.h += b.vh * dt; if (y !== null && b.h < y) { if (b.h < y - 0.7) b.off = true; b.h = y; if (b.vh < -2) Sound.thud(0.15); b.vh = Math.max(0, -b.vh * 0.25); } }
      if (y === null && this.on(b.s - 1.5) && b.h > 2.5 && b.vh <= 0) b.vh = 2.6;      // すき間は、はねて越える
      const box = c && c.box.some((q) => Math.abs(q.s - b.s) < q.b + 0.35 && Math.abs(q.u - b.u) < q.a + 0.4), shot = this.bolts.find((q) => q.mine && q.t < 90 && Math.abs(q.q[0] - b.s) < 0.75 && Math.abs(q.q[1] - b.u) < 0.6 && q.q[2] < b.h + 1.7), hit = live && Math.abs(b.s - this.s) < 0.55 && Math.abs(b.u - this.u) < 0.62 && this.h < b.h + 0.62 && this.h > b.h - 0.8;
      if (shot) { shot.t = 99; G.score += 60; } if (hit) { this.hurt(8, Player.p); this.vs = -5; } if (box || shot || hit || b.off || b.s < this.s - 12 || b.v < 0.3) { b.gone = true; if (!b.off && b.s > this.s - 11) { this.spark(this.W(b.s, b.u, b.h + 0.4), 9, 6); Sound.thud(0.35); Sound.burst(0.2, 1500, 400, 0.1); } }
    } this.kegs = this.kegs.filter((b) => !b.gone);
  },
  drawCoast(near) {
    const X = Cosmos, d0 = this.base + this.s, t = Game.time; for (const h of this.hills) { if (h.a > d0 + 300 || h.b < d0 - 40) continue; const C = COAST; for (let a = h.a; a < h.b - C.seg; a += C.seg) { const y = this.hill(a + C.seg / 2); if (y < 0.12) continue; const at = (d) => [Gorge.cx(d), this.line(d) - 0.02, -d], A = at(a), B = at(a + C.seg), w = minus(B, A), m = plus(A, w, 0.5); if (!near(m, 300)) continue; const lit = Gorge.lit(plus(m, [0, 0.5, 0])); Dune.put('coDeck', m, Space.turnTo(Math.atan2(-w[0], -w[2]), Math.atan2(w[1], Math.hypot(w[0], w[2])), 0), [1, 1, V.len(w) / C.seg], { lit, seed: a }); if (y > 0.9) Dune.put('coPier', A, Q.yaw(Gorge.yaw(a)), 1, { lit, seed: a }); } }
    for (const b of this.kegs) { const c = this.car(b.s), p = this.W(b.s, b.u, b.h + 0.39); if (near(p, 80)) Dune.put('keg', p, Q.mul(c.q, Space.turnTo(0, b.a, 0)), 1, { lit: c.lit ?? 1, seed: b.u }); }
    const k = -this.slope(d0); if (k > 0.1 && !Game.dead) for (let i = 0; i < 16; i++) { const f = (t * 2.2 + i * 0.381) % 1, a = i * 2.4, r = 2.4 + (i % 5) * 0.7, p = this.W(this.s + 16 - f * 24, Math.cos(a) * r, 5.2 + Math.sin(a) * r * 0.7); if (!near(p, 3)) X.light(p, 0.018, [0.9, 0.8, 0.65].map((x) => x * Math.min(1, k * 3) * Math.sin(f * Math.PI)), 0, this.dir(this.car(this.s).yaw).map((x) => x * 1.5)); }
  },
  coastTip() { const d = this.base + this.s, h = this.hillAt(d), T = Touch.on; if (!h || this.clear) return ''; const u = (d - h.a) / h.L; if (this.kegs.some((b) => b.s > this.s && b.s < this.s + 24)) return `<b>樽が来る！</b>横へよけるか、${T ? '「ジャンプ」' : 'スペース'}で跳びこえろ`; if (u > 0.27 && u < 0.55) return `<b>一気に落ちるぞ！</b>${T ? 'スティックをいっぱいに下へ倒して' : '↓ を押して'}、つかまれ`; return ''; },
});
