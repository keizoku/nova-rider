'use strict';
// 列車が渡る、深い谷と古い鉄橋
//   Gorge.vals = [{ a, b, tilts, g0, g1 }]。a〜b の地面が深く落ちこみ、線路は細い橋の上を走る
//   橋は2か所で傾いている（tilts）。そこを通る車両も傾き、人も敵も低い方へすべる。先の方では橋が途切れ（g0〜g1）、列車ごと跳び越える
const BRIDGE = { deep: 70, seg: 5, pier: 20, len: 200, lean: 0.27, span: 34, hop: 2.5, gap: 15 };
Object.assign(BEASTS, {
  brDeck() { const S = new Shape(), L = BRIDGE.seg / 2; S.both((s) => { S.box(s * 1.75, -0.35, 0, 0.13, 0.42, L + 0.04, PACK_RUST, DULL, 1); S.box(s * 1.75, -2.05, 0, 0.10, 0.12, L + 0.04, PACK_RUST, DULL, 1); S.tube([s * 1.75, -0.5, -L], [s * 1.75, -2.0, 0], 0.07, 0.07, STEEL, DULL, 6); S.tube([s * 1.75, -2.0, 0], [s * 1.75, -0.5, L], 0.07, 0.07, STEEL, DULL, 6); }); for (const z of [-1.7, 0, 1.7]) S.box(0, -0.12, z, 2.05, 0.09, 0.2, [0.13, 0.08, 0.05], [0.9, 0, 0]); S.box(0, -2.05, 0, 1.75, 0.07, 0.08, PACK_RUST, DULL); return S; },
  brPier() { const S = new Shape(), H = BRIDGE.deep + 6, x = (y) => 1.7 + 5.0 * y / H, z = (y) => 0.9 + 2.2 * y / H; for (const s of [-1, 1]) for (const e of [-1, 1]) S.tube([s * x(0), -1.8, e * z(0)], [s * x(H), -H, e * z(H)], 0.17, 0.26, PACK_RUST, DULL, 8); S.box(0, -1.9, 0, 2.1, 0.2, 1.1, GUNMETAL, DULL);
    for (let y = 2; y < H - 6; y += 8) { const y1 = y + 8; for (const e of [-1, 1]) { S.tube([-x(y), -y, e * z(y)], [x(y1), -y1, e * z(y1)], 0.075, 0.075, STEEL, DULL, 5); S.tube([x(y), -y, e * z(y)], [-x(y1), -y1, e * z(y1)], 0.075, 0.075, STEEL, DULL, 5); S.tube([-x(y1), -y1, e * z(y1)], [x(y1), -y1, e * z(y1)], 0.10, 0.10, PACK_RUST, DULL, 6); } for (const s of [-1, 1]) S.tube([s * x(y1), -y1, -z(y1)], [s * x(y1), -y1, z(y1)], 0.09, 0.09, PACK_RUST, DULL, 5); } return S; },
  // 途切れた所の、曲がった骨組み
  brTorn() { const S = new Shape(), R = makeRng(12); S.both((s) => { S.tube([s * 1.75, -0.3, 0], [s * 1.6, -1.3, -2.2], 0.14, 0.10, PACK_RUST, DULL, 7); S.tube([s * 1.6, -1.3, -2.2], [s * 1.9, -3.4, -2.9], 0.10, 0.05, PACK_RUST, DULL, 7); S.tube([s * 0.74, 0.2, 0], [s * 0.9, 0.0, -1.5], 0.06, 0.05, STEEL, METAL, 6); S.tube([s * 0.9, 0.0, -1.5], [s * 1.1, -1.0, -2.6], 0.05, 0.04, STEEL, METAL, 6); S.box(s * 2.05, 0.7, 0.2, 0.17, 0.17, 0.05, [1.0, 0.12, 0.04], LAMP(3)); S.tube([s * 2.05, -0.2, 0.25], [s * 2.05, 0.6, 0.25], 0.05, 0.05, STEEL, METAL, 6); }); for (let i = 0; i < 5; i++) S.box((R() - 0.5) * 2.4, -0.3 - i * 0.35, -0.5 - i * 0.45, 0.5 + R() * 0.5, 0.05, 0.13, [0.13, 0.08, 0.05], [0.9, 0, 0]); return S; },
});
Object.assign(Gorge, {
  vals: [],
  val(d, m = 0) { return this.rails || this.rope || this.rift ? this.vals.find((v) => d > v.a - m && d < v.b + m) || null : null; },
  // ふちは、まっすぐでなく入り組む
  rag: (u) => { const k = soft(4, 14, Math.abs(u)); return k * (4 * Math.sin(u * 0.071) + 2.2 * Math.sin(u * 0.23 + 1)); },
  dip(d, u) { const v = this.val(d, 10); if (!v) return 0; const q = d + this.rag(u); return soft(v.a, v.a + 15, q) * (1 - soft(v.b - 15, v.b, q)) * (this.rope || this.rift ? 1 - soft(46, 72, u * (this.rope || this.rift).side) : 1); },
  valley(d) { const v = this.rails || this.rope || this.rift ? this.vals.find((v) => d < v.b + 60) : null; return v ? [v.a, v.b] : [0, 0]; },
  land(x, z) { const d = -z, u = x - this.cx(d), k = this.dip(d, u), w = Math.max(this.wall(d, u), this.tuns.length ? this.cap(d, u) : 0); return this.floor(d, u) + w - k * (BRIDGE.deep + 0.9 * w); },
  // 最初の1つは、走りだしてすぐ。そのあとは、トンネルと交互に
  carve() {
    this.vals = []; const put = (a, L) => { L = Math.floor(L / BRIDGE.pier) * BRIDGE.pier; if (L < 160) return; const s = this.rnd(a | 0, 77) < 0.5 ? -1 : 1, g0 = a + Math.round(L * 0.76 / BRIDGE.seg) * BRIDGE.seg; this.vals.push({ a, b: a + L, tilts: [[a + L * 0.22, s], [a + L * 0.49, -s]], g0, g1: g0 + BRIDGE.gap }); };
    if (Rail.trip.bridge) put(270, BRIDGE.len); for (let j = 1; j < 14; j += 2) { const b = this.mains[j], n = this.mains[j + 1], a = b.s + b.L + 40; put(a, Math.min(BRIDGE.len + 20, n.s - 30 - a)); }
  },
});
Object.assign(Rail, {
  flat: Rail.track,
  // 橋の傾き。右が正
  lean(d) { const v = Gorge.val(d); if (!v) return 0; let r = 0; for (const [c, s] of v.tilts) { const x = Math.abs(d - c) / BRIDGE.span; if (x < 1) r += s * BRIDGE.lean * Math.cos(x * Math.PI / 2) ** 2; } return r; },
  // 跳び越える時の、浮き上がる高さ。line は線路だけの高さ
  rise(d) { const v = Gorge.val(d); if (!v || d < v.g0 - 26 || d > v.g1 + 9) return 0; const H = BRIDGE.hop, m = v.g0 + BRIDGE.gap * 0.45; return d < m ? H * soft(v.g0 - 26, m, d) : H * (1 - ((d - m) / (v.g1 + 9 - m)) ** 2); },
  track(d) { return Rail.flat(d) + Rail.hill(d) + (Gorge.rails && Gorge.vals.length ? Rail.rise(d) : 0); },
  line(d) { const v = Gorge.val(d); return Rail.flat(d) + Rail.hill(d) + (v && d <= v.g0 + 0.1 ? Rail.rise(d) : 0); },
  torn(d) { const v = Gorge.val(d); return !!v && d > v.g0 - 0.1 && d < v.g1 - 0.1; },
  span() { Gorge.carve(); this.bridge = null; this.slideT = 0; this.leapt = null; this.landed = null; },
  viaduct(dt) {
    const d = this.base + this.s, v = Gorge.val(d), G = Game, next = Gorge.val(d + 70);
    if (next && next.told !== this.gone0) { next.told = this.gone0; if (!this.clear) G.sfx('谷だ! 橋がゆれるぞ!', 1.2); for (const w of [0, 330, 660]) setTimeout(() => Sound.tone(0.13, 392, 385, w ? 0.3 : 0.55, 'sawtooth'), w); }
    if (v !== this.bridge) { this.bridge = v; Sound.whoosh(0.7); if (v) v.warned = v.heard = 0; }
    for (const e of this.foes) if (e.kind === 'bike' && e.hp > 0 && !e.gone && Gorge.dip(this.base + e.s, e.u) > 0.3) { G.sfx('谷へ落ちた!', 1.2); this.down(e, 60); }
    if (!v) { this.slideT = 0; return; }
    this.nextGate = Math.max(this.nextGate, 1.5); const k = this.lean(d);
    if ((v.heard -= dt) < 0) { v.heard = 0.35 + Math.random() * 0.5; Sound.tone(0.10, 150 + Math.random() * 90, 70, 0.5, 'sawtooth'); Sound.burst(0.10, 900, 260, 0.3, 'lowpass'); if (Math.random() < 0.5) for (const s of [-1, 1]) this.spark(this.W(this.s + 3 + Math.random() * 14, s * 1.1, 0.4), 4, 5); }
    // 低い方へすべる
    if (!this.clear && !G.dead && this.fall <= 0 && !this.haul) {
      if (!this.air && !this.grip) { const g = this.roof(this.s, this.u), u = clamp(this.u + k * (this.low ? 5 : 11.5) * dt, -RAIL.half + 0.2, RAIL.half - 0.2), y = this.roof(this.s, u); if (y !== null && y <= g + 0.3) this.u = u; if (Math.random() < Math.abs(k) * dt * 60) this.spark(this.W(this.s, this.u, this.h), 1, 2); }
      const low = !this.air && !this.grip && Math.abs(k) > 0.12 && this.u * Math.sign(k) > RAIL.half - 0.26; this.slideT = low ? this.slideT + dt : 0; if (this.slideT > 0.42) { this.slideT = 0; this.back = this.car(this.s).i; this.vh = 1; this.air = true; this.slip(); }
      for (const e of this.foes) { if (e.kind !== 'ward' || e.hide || e.hp <= 0) continue; const q = this.lean(this.base + e.s); if (Math.abs(q) < 0.08) continue; e.u = clamp(e.u + q * 9 * dt, -1.25, 1.25); e.windup = 0; e.cool = Math.max(e.cool, 0.5); if (Math.abs(q) > 0.2 && e.u * Math.sign(q) > 1.1 && Math.random() < dt * 0.9) { Sound.tone(0.12, 520, 180, 0.6, 'sawtooth'); this.down(e, 0); } }
    }
    // 途切れた所。伏せていないと、はね上げられる
    const a = v.g0 - d; if (a < 80 && a > 0 && !v.warned) { v.warned = 1; if (!this.clear) G.sfx('橋が途切れてる!!', 1.4); for (const w of [0, 200, 400]) setTimeout(() => Sound.tone(0.16, 880, 880, 0.13, 'square'), w); }
    if (a <= 0 && this.leapt !== v) { this.leapt = v; Sound.whoosh(1); if (!this.clear && !G.dead && this.fall <= 0 && !this.haul) { if (this.low || this.air) { G.score += 150; G.sfx('跳んだ!!', 1.4); } else { this.grip = null; G.inv = 0; this.hurt(10, Player.p); if (!G.dead) G.sfx('はね上げられた!', 1.1); this.back = this.car(this.s).i; this.vh = 8; this.vs = -1; this.air = true; } } }
    if (d > v.g1 + 7 && this.landed !== v) { this.landed = v; G.addShake(0.9); Sound.thud(1); Sound.clank(); Sound.explode(0.45); for (const s of [-1, 1]) this.spark(this.W(this.s, s * 1.1, 0.3), 12, 9); }
  },
  bridgeTip() {
    const d = this.base + this.s, v = Gorge.val(d); if (!v || this.clear) return ''; const T = Touch.on, a = v.g0 - d; if (a > -4 && a < 72) return `<b>橋が途切れている！</b>${T ? '「伏せる」を押して' : '↓ を押して'}伏せて、つかまれ`;
    const k = this.lean(d + 14) || this.lean(d); if (Math.abs(k) > 0.03) return `<b>${k > 0 ? '右' : '左'}へ傾く！</b>${T ? `スティックを${k > 0 ? '左' : '右'}へ倒して` : k > 0 ? '← で' : '→ で'}、ふんばれ`; return '';
  },
  drawBridge(near) {
    const t = Game.time, B = BRIDGE, d0 = this.base + this.s, v = Gorge.vals.find((v) => d0 < v.b + 30 && d0 > v.a - 330); if (!v) return; const at = (d) => [Gorge.cx(d), this.line(d), -d];
    for (let a = v.a - 5; a < v.b + 4.9; a += B.seg) { if (this.torn(a + 1)) continue; const A = at(a), E = at(a + B.seg - 0.01), w = minus(E, A), m = plus(A, w, 0.5), k = this.lean(a + 2.5); if (!near(m, 330)) continue; Dune.put('brDeck', m, Space.turnTo(Math.atan2(-w[0], -w[2]), Math.atan2(w[1], Math.hypot(w[0], w[2])), -k), [1, 1, V.len(w) / B.seg], { lit: Gorge.lit(m), seed: a }); }
    for (let a = v.a + 10; a < v.b - 5; a += B.pier) { const p = at(a); if (this.torn(a) || !near(p, 330)) continue; Dune.put('brPier', p, Q.mul(Q.yaw(Gorge.yaw(a)), [0, 0, Math.sin(-this.lean(a) * 0.35), Math.cos(-this.lean(a) * 0.35)]), 1, { lit: Gorge.lit(plus(p, [0, -3, 0])), seed: a }); }
    const glow = Math.sin(t * 18) > 0 ? 3 : 0.5; for (const [d, r] of [[v.g0, 0], [v.g1, Math.PI]]) { const p = at(d); if (near(p, 330)) { Dune.put('brTorn', p, Q.yaw(Gorge.yaw(d) + r), 1, { lit: Gorge.lit(p), glow }); if (!r && glow > 1) for (const s of [-1, 1]) Cosmos.light(plus(p, [s * 2.05, 0.7, 0.4]), 1.0, [2.6, 0.32, 0.1]); } }
  },
});
