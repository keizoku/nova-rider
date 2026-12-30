'use strict';
// 雪山の巨大な白熊（js/sled.js への追加）。谷を横切る熊と、ほえてから正面へ突進してくる熊。どちらも、よけて進む
//   ビームでは倒せないが、続けて当てるとひるみ、立ち上がって追うのをやめる。近くを通る敵のバイクは、はね飛ばす
//   Gorge.dens = [{ d, D, kind }]。そりが d に来た時、D に熊が現れる。熊の通り道からは、木や氷の柱をどける
const POLAR = { size: 3.5, run: 13, cross: 10, ahead: 185, stride: 3.0, hits: 6, hurt: 20, fur: [1, 0, 0], coat: [0.66, 0.565, 0.40], pale: [0.72, 0.65, 0.50], dark: [0.020, 0.018, 0.020] };
{
  const P = POLAR, F = P.fur, C = P.coat, L = P.pale, K = P.dark, HARD = [0.5, 0, 0];
  Object.assign(BEASTS, {
    // 胴は背がしなるよう、前と後ろに分ける。原点は背骨のまん中、足もとから 1.15m。前は -Z
    polarFront() {
      const S = new Shape(); S.loft([[-1.00, 0.18, 0.20, 0.07], [-0.90, 0.36, 0.40, 0.04], [-0.66, 0.475, 0.535, -0.02], [-0.32, 0.525, 0.570, -0.07], [0.02, 0.550, 0.575, -0.08], [0.30, 0.49, 0.51, -0.05], [0.46, 0.20, 0.24, -0.02]], C, F, 26);
      S.both((s) => S.path([[s * 0.26, 0.28, -0.62], [s * 0.37, 0.04, -0.68], [s * 0.34, -0.20, -0.64]], [0.18, 0.24, 0.20], C, F, 16)); return S;
    },
    polarRear() { const S = new Shape(); S.loft([[-0.36, 0.18, 0.22, -0.04], [-0.18, 0.53, 0.555, -0.08], [0.14, 0.565, 0.590, -0.07], [0.48, 0.560, 0.575, -0.03], [0.78, 0.490, 0.500, -0.01], [0.99, 0.30, 0.32, -0.02], [1.09, 0.07, 0.08, -0.03]], C, F, 26); S.path([[0, 0.10, 1.00], [0, 0.03, 1.12], [0, -0.05, 1.16]], [0.07, 0.06, 0.02], L, F, 10); return S; },
    // 首は胸の上、頭は首の先が原点
    polarNeck() { const S = new Shape(); S.path([[0, -0.10, 0.26], [0, -0.02, 0.04], [0, 0.04, -0.16], [0, 0.08, -0.32]], [0.43, 0.405, 0.335, 0.255], C, F, 20); return S; },
    polarHead() {
      const S = new Shape(); S.path([[0, -0.03, 0.22], [0, 0.005, 0.10], [0, 0.035, 0.00], [0, 0.045, -0.13], [0, 0.015, -0.28]], [0.13, 0.186, 0.200, 0.188, 0.130], C, F, 20); S.path([[0, 0.015, -0.24], [0, -0.005, -0.40], [0, -0.012, -0.53], [0, -0.016, -0.575]], [0.125, 0.098, 0.082, 0.05], L, F, 16);
      S.path([[0, 0.030, -0.545], [0, 0.022, -0.600]], [0.048, 0.036], K, HARD, 12); S.box(0, -0.082, -0.42, 0.062, 0.012, 0.13, K, HARD);
      S.both((s) => { S.path([[s * 0.13, 0.155, 0.03], [s * 0.160, 0.225, 0.035]], [0.062, 0.044], C, F, 12); S.path([[s * 0.158, 0.195, -0.005], [s * 0.166, 0.225, 0.000]], [0.026, 0.020], [0.10, 0.075, 0.06], F, 8); S.loft([[-0.285, 0.012, 0.012, 0.094, s * 0.108], [-0.258, 0.027, 0.027, 0.098, s * 0.116], [-0.230, 0.012, 0.012, 0.102, s * 0.126]], K, [0.08, 0, 0], 10); S.tube([s * 0.045, -0.085, -0.515], [s * 0.042, -0.145, -0.520], 0.013, 0.002, [0.75, 0.70, 0.55], HARD, 6); }); return S;
    },
    // 下あご。付け根が原点
    polarJaw() { const S = new Shape(); S.path([[0, -0.015, 0.04], [0, -0.030, -0.10], [0, -0.030, -0.27], [0, -0.028, -0.34]], [0.088, 0.075, 0.060, 0.034], L, F, 14); S.box(0, 0.026, -0.20, 0.044, 0.014, 0.13, [0.26, 0.045, 0.050], HARD); S.both((s) => S.tube([s * 0.040, 0.020, -0.320], [s * 0.038, 0.075, -0.325], 0.012, 0.002, [0.75, 0.70, 0.55], HARD, 6)); return S; },
    // 足の骨。上の関節が原点で、下へのびる
    polarArm() { const S = new Shape(); S.path([[0, 0.14, 0], [0, 0, 0], [0, -0.26, 0], [0, -0.54, 0]], [0.17, 0.255, 0.215, 0.160], C, F, 16); return S; },
    polarFore() { const S = new Shape(); S.path([[0, 0.06, 0], [0, -0.10, 0], [0, -0.32, 0], [0, -0.52, 0]], [0.150, 0.182, 0.162, 0.150], C, F, 14); return S; },
    polarThigh() { const S = new Shape(); S.path([[0, 0.18, 0.02], [0, 0, 0], [0, -0.28, 0], [0, -0.56, 0]], [0.21, 0.320, 0.250, 0.168], C, F, 16); return S; },
    polarShin() { const S = new Shape(); S.path([[0, 0.07, 0], [0, -0.10, 0.01], [0, -0.32, 0.01], [0, -0.54, 0]], [0.155, 0.182, 0.150, 0.146], C, F, 14); return S; },
    polarPaw() { const S = new Shape(); S.loft([[0.13, 0.05, 0.03, -0.075], [0.07, 0.125, 0.085, -0.035], [-0.08, 0.155, 0.085, -0.045], [-0.20, 0.150, 0.062, -0.065], [-0.27, 0.10, 0.035, -0.085]], C, F, 16); for (let i = -2; i < 3; i++) S.tube([i * 0.055, -0.080, -0.245], [i * 0.062, -0.118, -0.325], 0.017, 0.003, K, HARD, 6); return S; },
  });
}

// ---- 熊の出る場所。急カーブ、大渓谷、激急斜面、湖、裂け目をさけて選ぶ ----
{ const things = Gorge.things, reset = Strider.reset; Object.assign(Gorge, {
  dens: [],
  // d から先が、見通しのよいまっすぐな谷か
  calm(d) {
    const A = POLAR.ahead + 20, hit = (a, b) => d < b && d + A > a, r = this.rift, s = this.steep; let ok = d + A < this.last.c - 60; Bend.near(d, 12, A + 15, () => { ok = false; }); if (r && hit(r.a - 215, r.b + 50) || s && hit(s.a - 70, s.b + 90)) return false;
    for (const p of this.plains) if (hit(p.a - 20, p.b)) return false; this.near(d + POLAR.ahead - 40, 62, (g) => { if (g.c + g.h > d + 85) ok = false; }); return ok;
  },
  settle(short) {
    const D = this.dens = [], n = Game.wave, add = (d, kind) => D.push({ d, D: d + POLAR.ahead, kind, side: this.rnd(D.length, 971) < 0.5 ? -1 : 1 }), want = short ? 2 : n > 2 ? 4 : 3; let turn = n % 2;
    for (let d = 230; d < this.last.c && D.length < want; d += 8) if (this.calm(d)) { add(d, turn++ % 2 ? 'cross' : 'charge'); d += 330; }
    const w = this.plains.find((p) => p.wood); if (w) add(w.a + 45, turn % 2 ? 'cross' : 'charge'); this.cells.clear();
  },
  things(k) {
    const has = this.cells.has(k), L = things.call(this, k); if (has || !this.ice || !this.dens.length) return L;
    const F = L.filter((o) => !o.tall || !this.dens.some((q) => o.d > q.d + 25 && o.d < q.D + 9 && Math.abs(o.u) < (o.d > q.D - 80 ? 17 : 12) || q.kind === 'cross' && Math.abs(o.d - q.D) < 8)); this.cells.set(k, F); return F;
  },
}); Strider.reset = function (keep) { Gorge.dens = []; reset.call(this, keep); }; }

const Polar = {
  list: [], told: 0,
  // 足の運び。[着く時, 離れる時, 前か, 左右]
  feet: [[0.00, 0.28, 0, -1], [0.10, 0.38, 0, 1], [0.44, 0.71, 1, 1], [0.54, 0.81, 1, -1]],
  reset() { this.list = []; this.told = 0; },
  come(q, S) {
    const D = q.D, W = (s) => Gorge.wide(D, s) - 2.2, s = q.side, u = q.kind === 'cross' ? clamp(S.u - s * 48, -W(-1), W(1)) : clamp(S.u + s * 3, -8, 8);
    this.list.push({ kind: q.kind, d: D, u, way: s, yaw: q.kind === 'cross' ? -s * Math.PI / 2 : Math.PI, sp: 0, v: [0, 0, 0], beast: true, hp: 1, run: Math.random() * 3, rise: 0, mouth: 0, t: 0, hits: 0, size: POLAR.size * (0.95 + Gorge.rnd(q.d | 0, 973) * 0.12), seed: Math.random() * 9, swing: 0, h: Gorge.floor(D, u) }); this.told = 3.2;
  },
  roar(k) { Wild.roar(k); },
  step(S, dt) {
    const G = Game; this.told -= dt; if (S.clear) { this.list = []; return; }
    for (const q of Gorge.dens) if (!q.done && S.d > q.d) { q.done = true; if (S.d < q.d + 25 && !G.dead && !S.drop && !S.flying) this.come(q, S); }
    for (const a of this.list) this.move(a, S, dt); this.list = this.list.filter((a) => a.d - S.d > -28 && a.t < 16);
  },
  move(a, S, dt) {
    const G = Game, P = POLAR, ah = a.d - S.d, T = ah / Math.max(18, S.pace || S.speed), du = S.u - a.u; a.t += dt; a.swing = Math.max(0, a.swing - dt * 1.6); a.daze = Math.max(0, (a.daze || 0) - dt); let go = 0, up = 0, vu = 0, vd = 0, face = a.yaw;
    if (ah > 0 && !G.dead) S.wait = Math.max(S.wait, 1.6);
    if (a.kind === 'charge') {
      if (!a.went && (ah < 150 || a.t > 1.5)) a.went = true; if (!a.mad && a.t > 0.25) { a.mad = true; this.roar(0.75); }
      up = a.daze > 0 || !a.went && a.t > 0.2 ? 1 : 0; go = up || !a.went ? 0 : a.shy ? 7 : P.run; const lock = 27 - Math.min(7, G.wave * 0.7); if (a.went && !up && !a.shy && ah > lock) a.vu = damp(a.vu || 0, clamp(du * 1.4, -4.2, 4.2), 4, dt); else a.vu = damp(a.vu || 0, a.shy && !up ? -a.shy * 6 : 0, 4, dt); vu = go ? a.vu : 0; vd = ah > -2 ? -go : -go * 0.4; if (ah > 0 && ah < 15 && !a.shy && !a.roar2) { a.roar2 = true; this.roar(1); a.swing = 1; }
    } else {
      // 着くころに、ちょうど前を横切る。すぐ前では、もう速さを変えない
      const lat = du * a.way; if (!a.mad && a.t > 0.3) { a.mad = true; this.roar(0.6); } if (!a.went && lat / P.cross > T - 0.15) a.went = true; if (a.went) { if (!a.v0) a.v0 = P.cross; if (T > 1.0 && lat > 0) a.v0 = damp(a.v0, clamp(lat / T, 7.5, 13.5), 3, dt); go = a.daze > 0 ? 3 : a.v0; }
      vu = go * a.way; const W = Gorge.wide(a.d, a.way) - 2.5; if (a.u * a.way > W - 5) { const k = clamp((a.u * a.way - W + 5) / 5, 0, 1); vu *= 1 - k; vd = go * k; }
    }
    a.sp = damp(a.sp, go, go ? 3.5 : 6, dt); const m = go ? a.sp / go : 0; vu *= m; vd *= m; a.d += vd * dt; a.u += vu * dt; a.v = [vu, 0, -vd]; { const w = Gorge.wide(a.d, a.u < 0 ? -1 : 1) - 1.8; a.u = clamp(a.u, -w, w); }
    if (Math.hypot(vu, vd) > 0.5) face = Math.atan2(-vu, vd); else if (a.kind === 'charge') face = Math.atan2(-du, -Math.max(1, ah)); a.turn = clamp(wrap(face - a.yaw) * 5, -3, 3); a.yaw += a.turn * dt; a.bank = damp(a.bank || 0, clamp(a.turn * a.sp * 0.012, -0.2, 0.2), 6, dt);
    a.rise = damp(a.rise, up, up ? 4 : 5, dt); a.mouth = damp(a.mouth, up || a.swing > 0 || a.t < 1.4 && a.mad ? 1 : 0.25, 7, dt); a.h = Gorge.floor(a.d, a.u); a.p = [Gorge.cx(a.d) + a.u, a.h, -a.d];
    // 足が着くたびに、雪けむりと地ひびき
    const q0 = a.run / (P.stride * a.size); a.run += a.sp * dt; const q1 = a.run / (P.stride * a.size), far = Math.hypot(ah, du); if (a.sp > 4) for (const at of [0.02, 0.48]) if (Math.floor(q1 - at) > Math.floor(q0 - at)) { for (let i = 0; i < 4; i++) S.puff(plus(a.p, [(Math.random() - 0.5) * 2.4, 0.3, (Math.random() - 0.5) * 2.4]), 1.3); if (far < 110) { Sound.thud(0.55 * (1 - far / 110)); if (far < 45 && !G.calm) G.shake = Math.max(G.shake, 0.28 * (1 - far / 45)); } }
    for (const e of S.foes) if (e.hp > 0 && e.kind !== 'hawk' && Math.abs(e.d - a.d) < 4.5 && Math.abs(e.u - a.u) < 3.4 && e.h - a.h < 4.5) { a.swing = 1; G.sfx('白熊にはね飛ばされた!!', 1.3); S.harm(e, 99, [Math.sign(e.u - a.u || 1) * 14, 9, 0]); }
    // ビーム。6発で、ひるむ
    for (const b of S.bolts) if (b.mine && b.t < b.life) { const w = [a.p[0] - b.p[0], a.p[1] + 1.1 * a.size - b.p[1], a.p[2] - b.p[2]], l = V.len(b.v), k = clamp(V.dot(w, b.v) / l, 0, l * dt); if (V.len(w.map((x, i) => x - b.v[i] / l * k)) > 0.85 * a.size) continue; b.t = 99; S.spark(b.p, 5, 8); S.puff(b.p, 0.7); a.flash = 0.1; if (ah < 0) continue;
      if (++a.hits === P.hits) { a.shy = Math.sign(du) || 1; a.daze = a.kind === 'charge' ? 0.7 : 1.2; G.score += 200; G.sfx('白熊がひるんだ!!', 1.3); this.roar(0.7); } }
    a.flash = Math.max(0, (a.flash || 0) - dt); if (a.done || G.dead || S.drop) return;
    // ぶつかったか、かわしたか
    const side = a.kind === 'cross', rd = side ? 2.5 : 3.7, ru = side ? 4.0 : 2.7, tall = (1.45 + a.rise * 1.1) * a.size;
    if (Math.abs(ah) < rd && Math.abs(du) < ru && S.h - a.h < tall) { a.done = true; a.swing = 1; S.hurt(P.hurt, S.p || Player.p); S.speed *= 0.5; S.slide = (Math.sign(du) || 1) * 13; Sound.thud(1); this.roar(0.8); G.addShake(0.8); G.sfx('白熊の一撃!!', 1.4); for (let i = 0; i < 10; i++) S.puff(plus(Player.p, [(Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3]), 1.6); }
    else if (ah < -rd) { a.done = true; const over = Math.abs(du) < ru; if (Math.abs(du) < 14) { G.score += over ? 300 : 150; G.sfx(over ? '白熊を跳び越えた!!' : '白熊をかわした!!', 1.2); Sound.whoosh(0.9); } }
  },
  draw() {
    const D = Dune, F0 = this.feet, TAU = Math.PI * 2, rx = (a) => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], rz = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
    for (const a of this.list) {
      if (!a.p) continue; const s = a.size, r = a.rise, pace = clamp(a.sp / 9, 0, 1.15), q = a.run / (POLAR.stride * s) % 1, wave = (at) => Math.cos((q - at) * TAU), g = Q.mul(Q.yaw(a.yaw), rz(a.bank || 0)), look = { lit: Gorge.lit(plus(a.p, [0, 1.6 * s, 0])), seed: a.seed, flash: a.flash > 0 ? 0.25 : 0, glow: 0 }, put = (m, p, q, o) => D.put(m, p, q, s, o ? { ...look, ...o } : look);
      const breath = Math.sin(a.t * 3) * 0.02 * (1 - pace), hop = 0.09 * pace * Math.max(0, wave(0.93)), nose = 0.13 * pace * wave(0.32) + r * 1.12 + breath, arch = 0.24 * pace * wave(0.88) - r * 0.20, fq = Q.mul(g, rx(nose)), hip = [0, lerp(1.05, 1.10, r) + hop - 0.04 * pace, 0.62 - r * 0.12];
      const c = minus(plus(a.p, Q.rot(g, hip.map((x) => x * s))), Q.rot(fq, [0, -0.10 * s, 0.62 * s])), at = (v) => plus(c, Q.rot(fq, v.map((x) => x * s))), hub = [0, 0, 0.05], rq = Q.mul(fq, rx(arch)), back = (v) => plus(at(hub), Q.rot(rq, v.map((x, i) => (x - hub[i]) * s)));
      put('polarFront', c, fq); put('polarRear', back([0, 0, 0]), rq);
      // 首と頭。走る時は低く前へ、立った時はこちらを見おろす。a.swing で大きく振る
      const sw = Math.sin(a.swing * Math.PI) * 0.35, nq = Q.mul(g, rx(nose * 0.35 - 0.16 * pace + 0.10 + r * 0.30 - 0.10 * pace * wave(0.6) + (1 - pace) * (1 - r) * 0.30 + sw)), nb = at([0, 0.10, -0.74]), tip = plus(nb, Q.rot(nq, [0, 0.09 * s, -0.34 * s])), hq = Q.mul(g, rx(-0.16 + 0.05 * wave(0.7) * pace - r * 0.32 + sw * 0.7 + a.mouth * 0.14));
      put('polarNeck', nb, nq); const h = s * 1.2; D.put('polarHead', tip, hq, h, look); D.put('polarJaw', plus(tip, Q.rot(hq, [0, -0.095 * h, -0.17 * h])), Q.mul(hq, rx(-0.06 - 0.50 * a.mouth)), h, look);
      const F = Q.rot(g, [0, 0, -1]), gi = Q.inv(g), fold = (v) => { const w = minus(v, a.p); return [(w[0] * F[0] + w[1] * F[1] + w[2] * F[2]) / s, w[1] / s]; }, move = clamp(a.sp / 5, 0, 1);
      for (const [on, off, front, e] of F0) {
        const len = (off - on) * POLAR.stride, root = front ? at([e * 0.33, -0.14, -0.63 + 0.06 * pace * wave(0.1)]) : back([e * 0.31, -0.10, 0.62]), [hx, hy] = fold(root), mid = front ? 0.68 : -0.54, home = front ? 0.63 + e * 0.07 : -0.60 - e * 0.09, p = (q - on + 1) % 1, down = off - on; let x, y, tilt;
        if (p < down) { const k = p / down; x = mid + len * (0.5 - k); y = 0; tilt = -0.55 * Math.max(0, k - 0.7) / 0.3; }
        else { const w = (p - down) / (1 - down), z = w * w * (3 - 2 * w); x = mid + len * (z - 0.5); y = Math.sin(Math.pow(w, 0.85) * Math.PI) * (front ? 0.36 : 0.30); tilt = -0.55 + 0.55 * z - 0.75 * Math.sin(w * Math.PI) * (1 - w * 0.6); }
        x = lerp(home, x, move); y = lerp(0, y, move) + 0.143; tilt *= move; if (front && r > 0.01) { const k = smooth(0.1, 0.8, r); x = lerp(x, hx + 0.50 + 0.10 * Math.sin(a.t * 7 + e), k); y = lerp(y, hy - 0.42 + 0.14 * Math.sin(a.t * 6 + e * 1.4), k); tilt = lerp(tilt, -0.45, k); }
        const l1 = 0.54, l2 = front ? 0.52 : 0.54, dx = x - hx, dy = y - hy, l0 = Math.hypot(dx, dy) || 0.01, L = clamp(l0, 0.2, l1 + l2 - 0.006), A = Math.atan2(dx, -dy) + (front ? -1 : 1) * Math.acos(clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1)), jx = hx + Math.sin(A) * l1, jy = hy - Math.cos(A) * l1, ex = hx + dx / l0 * L, ey = hy + dy / l0 * L, lx = Q.rot(gi, minus(root, a.p))[0];
        const pt = (X, Y) => { const v = plus(a.p, Q.rot(g, [lx, 0, -X * s])); v[1] = a.p[1] + Y * s; return v; }, bone = (n, from, dx, dy) => put(n, from, Q.mul(g, rx(Math.atan2(dx, -dy)))); bone(front ? 'polarArm' : 'polarThigh', root, jx - hx, jy - hy); bone(front ? 'polarFore' : 'polarShin', pt(jx, jy), ex - jx, ey - jy); D.put('polarPaw', pt(ex, ey), Q.mul(g, rx(tilt)), s * 1.15, look);
      }
      if (a.mouth > 0.6) { const m = plus(tip, Q.rot(hq, [0, -0.08 * s, -0.6 * s])), f = Q.rot(hq, [0, 0, -1]); for (let i = 0; i < 4; i++) { const k = (a.t * 0.9 + i / 4) % 1; Cosmos.light(plus(plus(m, f, k * 2.2), [0, k * 0.7, 0]), (0.18 + k * 0.7), [0.40, 0.45, 0.52].map((x) => x * (1 - k) * a.mouth), 5, null, 0.5 + k * 0.5, i / 4); } }      // 白い息
    }
  },
};
{ const S0 = { aim: Sled.aim, mid: Sled.mid, step: Sled.step, tips: Sled.tips, reset: Sled.reset, foes: Sled.drawFoes }; Object.assign(Sled, {
  reset(keep) { S0.reset.call(this, keep); Gorge.settle(Game.short); Polar.reset(); },
  step(dt, c) { S0.step.call(this, dt, c); Polar.step(this, dt); },
  // 敵がいなければ、白熊にねらいが合う
  aim() { S0.aim.call(this); if (this.target) return; const a = Polar.list.find((a) => a.p && !a.shy && a.d - this.d > 8 && a.d - this.d < 150), d = this.dir(Player.yaw); if (!a) return; const x = a.p[0] - Player.p[0], z = a.p[2] - Player.p[2], l = Math.hypot(x, z); if (Math.acos(clamp((x * d[0] + z * d[2]) / l, -1, 1)) < 0.12 + 3 / l) this.target = a; },
  mid(e) { return e.beast ? plus(e.p, [0, (1.1 + (e.rise || 0) * 0.5) * e.size, 0]) : S0.mid.call(this, e); },
  drawFoes(...a) { S0.foes.apply(this, a); Route.mesh('polarFront', 'polarRear', 'polarNeck', 'polarHead', 'polarJaw', 'polarArm', 'polarFore', 'polarThigh', 'polarShin', 'polarPaw'); Polar.draw(); },
  tips() { const a = Polar.list.find((a) => a.d > this.d + 6); return a && !this.drop && !Game.dead && !this.clear ? (a.kind === 'cross' ? '<b>巨大な白熊だ！</b>前を横切る。うしろ側へよけろ' : '<b>白熊が突進してくる！</b>ぎりぎりまで引きつけて、横へよけろ') : S0.tips.call(this); },
}); }
