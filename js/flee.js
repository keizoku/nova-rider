'use strict';
// 屋根の逃げ道の、ロープ以外の渡り方（js/roofs.js と js/escape.js への追加。並べ方は js/escape.js の pave）
//   日よけ awn：通りに張った天幕の上で跳ねる。次の天幕に届くように、跳ねる高さを合わせる
//   板の橋 wood：幅1ますの、古い板。踏むと崩れるので、止まらずに渡る（もろい瓦 tins と同じ仕組み）
//   大屋根すべり chute：高い家から、長い瓦屋根をお尻ですべり降りる。左右で煙突をよけ、跳ぶこともできる
//   気球 balloon：広告の気球にぶら下がり、大通りを飛び越える。追っ手はついて来られないが、途中で撃ちぬかれる
//   すべり台と気球は、ロープ（Z.ropes）の仲間として並べ、ride の印で見分ける
const FLEE = { half: 2.9, side: 2.2, fast: 14, bend: 1.9, hop: 5.2, hit: 8, rise: 3.4, fly: 6.2, slack: 1.25 };
Object.assign(SHAPES, {
  // 日よけ。幅6m、奥行き4m。上の面のまん中が y=0
  awnA() { const S = new Shape(), M = [0.9, 0, 0.012]; for (let j = 0; j < 10; j++) { const x = -2.7 + j * 0.6, c = j % 2 ? [0.50, 0.46, 0.38] : [0.46, 0.06, 0.05]; for (let i = 0; i < 6; i++) { const z = -1.65 + i * 0.66, d = (Math.abs(z) / 2) ** 2 * 0.22; S.slab(x, -0.03 + d, z, 0.302, 0.035, 0.34, c, M); } for (const s of [-1, 1]) S.slab(x, -0.02, s * 2.0, 0.27, 0.24, 0.02, c, M); } return S; },
  awnB() { const S = new Shape(), M = [0.9, 0, 0.012]; for (let j = 0; j < 10; j++) { const x = -2.7 + j * 0.6, c = j % 2 ? [0.50, 0.46, 0.38] : [0.05, 0.22, 0.24]; for (let i = 0; i < 6; i++) { const z = -1.65 + i * 0.66, d = (Math.abs(z) / 2) ** 2 * 0.22; S.slab(x, -0.03 + d, z, 0.302, 0.035, 0.34, c, M); } for (const s of [-1, 1]) S.slab(x, -0.02, s * 2.0, 0.27, 0.24, 0.02, c, M); } return S; },
  // 古い板の橋、1ます分
  plankBad() { const S = new Shape(), M = [0.9, 0, 0.012]; for (let i = 0; i < 6; i++) { const d = (i * 7 % 5) / 5; S.slab((d - 0.5) * 0.14, -0.04 - d * 0.02, -0.83 + i * 0.333, 0.80 + d * 0.12, 0.035, 0.14, [0.27, 0.17, 0.09].map((x) => x * (0.6 + d * 0.6)), M); } for (const s of [-1, 1]) S.slab(s * 0.6, -0.13, 0, 0.05, 0.06, 1, [0.14, 0.085, 0.045], M); return S; },
  // 広告の気球。つかまる所が原点で、上へのびる
  adBal() {
    const S = new Shape(), M = [0.45, 0, 0.012], N = 28, R = 2.0, y0 = 3.5, col = (a) => Math.floor(a / N * 8) % 2 ? [0.62, 0.55, 0.42] : [0.62, 0.10, 0.04], at = (u, v) => { const a = v / N * Math.PI * 2, b = u / 14 * Math.PI, r = Math.sin(b) * R; return [Math.cos(a) * r, y0 - Math.cos(b) * R * 1.08, Math.sin(a) * r]; }, n = (p) => V.norm([p[0], p[1] - y0, p[2]]);
    for (let u = 0; u < 14; u++) for (let v = 0; v < N; v++) { const q = [at(u, v), at(u + 1, v), at(u + 1, v + 1), at(u, v + 1)]; for (const i of [0, 1, 2, 0, 2, 3]) S.d.push(...q[i], ...n(q[i]), ...col(v), ...M); }
    S.tube([0, 0, 0], [0, y0 - R, 0], 0.03, 0.03, [0.10, 0.09, 0.08], M, 6); S.slab(0, 0.02, 0, 0.34, 0.03, 0.03, [0.35, 0.33, 0.30], [0.4, 0.6, 0.012]); return S;
  },
});
Object.assign(Depot, {
  // すべり台と気球の道筋。s は手前からの長さ、x は横のずれ
  rideAt(r, s, x = 0) { const u = clamp(s / r.L, 0, 1), p = plus(r.a, minus(r.b, r.a), u); if (r.ride === 'chute') p[1] = r.b[1] + (r.a[1] - r.b[1]) * Math.pow(1 - u, FLEE.bend); else p[1] += FLEE.rise * 4 * u * (1 - u); p[0] += -r.f[2] * x; p[2] += r.f[0] * x; return p; },
  awnOf(i, k) { const Z = this.roofs; return Z && Z.awn && Z.awn.find((a) => k >= a.k && k <= a.k + 1 && Math.abs(i - a.m) <= 1); },
});
{ const D0 = { roofing: Depot.roofing, shapeTown: Depot.shapeTown, tileWork: Depot.tileWork };
Object.assign(Depot, {
  roofing(R, wave) { D0.roofing.call(this, R, wave); const Z = this.roofs; Z.dry = Z.dry.filter((d) => !d.r.ride); Z.lines = Z.lines.filter((l) => { const k = -l.a[2] / 2; return !(Z.awn || []).some((a) => k > a.k - 5 && k < a.k + 6) && !Z.ropes.some((r) => r.ride && k > r.k0 - 6 && k < r.k1 + 4); }); },
  shapeTown() { const Z = this.roofs, W = DEPOT.W; if (!Z || !Z.awn) return D0.shapeTown.call(this); const L = []; for (const a of Z.awn) for (let k = a.k; k < a.k + 2; k++) for (let i = a.m - 1; i <= a.m + 1; i++) { L.push(k * W + i); this.H[k * W + i] = 0; } const S = D0.shapeTown.call(this); let n = 0; for (const a of Z.awn) for (let j = 0; j < 6; j++) this.H[L[n++]] = a.h; return S; },
  tileWork(S) {
    const Z = this.roofs, all = Z.ropes, M = [0.9, 0, 0.012], T = [0.34, 0.12, 0.06], WD = [0.17, 0.10, 0.055]; Z.ropes = all.filter((r) => !r.ride); D0.tileWork.call(this, S); Z.ropes = all; const quad = (a, b, c, d, n, col) => { for (const p of [a, b, c, a, c, d]) S.d.push(...p, ...n, ...col, ...M); };
    // 日よけの柱と、つなの張り
    for (const a of Z.awn || []) { const p = this.at(a.m, a.k); for (const s of [-1, 1]) for (const z of [1, -3]) S.tube([p[0] + s * 2.95, 0, p[2] + z], [p[0] + s * 2.95, a.h + 0.16, p[2] + z], 0.06, 0.05, WD, M, 6); for (const z of [1, -3]) S.tube([p[0] - 3, a.h + 0.12, p[2] + z], [p[0] + 3, a.h + 0.12, p[2] + z], 0.04, 0.04, WD, M, 6); }
    // 板の橋の両はしの柱と、手すりのつな
    for (const b of Z.bits) if (b.wood) { const p = this.at(b.m, b.k0), z0 = p[2] + 1, z1 = this.at(b.m, b.k1)[2] - 1; for (const s of [-1, 1]) { const x = p[0] + s * 1.02, at = (t) => [x, b.h + 0.95 - Math.sin(t * Math.PI) * 0.35, lerp(z0, z1, t)]; for (const z of [z0, z1]) S.tube([x, b.h - 0.3, z], [x, b.h + 1.05, z], 0.055, 0.05, WD, M, 6); for (let i = 0; i < 10; i++) S.tube(at(i / 10), at((i + 1) / 10), 0.02, 0.02, [0.40, 0.34, 0.24], M, 5); } }
    // すべり降りる大屋根。瓦、丸瓦、わきの壁、煙突
    for (const r of all) { if (r.ride !== 'chute') continue; const N = 14, H = FLEE.half, P = Array.from({ length: N + 1 }, (_, i) => plus(this.rideAt(r, r.L * i / N), [0, -0.06, 0])); for (let i = 0; i < N; i++) { const a = P[i], b = P[i + 1], n = V.norm([0, a[2] - b[2], a[1] - b[1] ? -(b[1] - a[1]) * -1 : 0]); n[2] = -(a[1] - b[1]) / Math.hypot(a[1] - b[1], a[2] - b[2]); n[1] = Math.sqrt(Math.max(0, 1 - n[2] * n[2])); n[0] = 0; const w = 14; for (let j = 0; j < w; j++) { const x0 = a[0] - H + j * 2 * H / w, x1 = x0 + 2 * H / w, g = 0.62 + ((i * 5 + j * 3) % 7) / 16; quad([x0, a[1], a[2]], [x1, a[1], a[2]], [x1, b[1], b[2]], [x0, b[1], b[2]], n, T.map((v) => v * g)); S.tube([x0, a[1], a[2]], [x0, b[1] + 0.03, b[2]], 0.05, 0.065, T.map((v) => v * g * 1.3), M, 6); } for (const s of [-1, 1]) { const x = a[0] + s * H; quad([x, a[1], a[2]], [x, b[1], b[2]], [x, 0, b[2]], [x, 0, a[2]], [s, 0, 0], [0.24, 0.19, 0.13]); S.tube([x, a[1] + 0.06, a[2]], [x, b[1] + 0.06, b[2]], 0.11, 0.11, [0.40, 0.16, 0.08], M, 8); } }
      for (const o of r.ob) { const p = this.rideAt(r, o.s, o.x); S.slab(p[0], p[1] + 0.35, p[2], 0.30, 0.75, 0.30, [0.27, 0.16, 0.11], M); S.slab(p[0], p[1] + 1.12, p[2], 0.36, 0.05, 0.36, [0.20, 0.12, 0.08], M); S.slab(p[0], p[1] + 0.92, p[2] + 0.31, 0.30, 0.05, 0.012, [0.85, 0.55, 0.05], [0.6, 0, 0.35]); } }
  },
}); }
{ const T0 = {}; for (const k of ['able', 'tumble', 'hang', 'haul', 'foot', 'step', 'trail4', 'pose', 'drawTown', 'tips', 'ninaFig', 'plunge']) T0[k] = Town[k];
const ride = (S) => S.line && S.line.r.ride;
const ADD = {
  able() { const a = T0.able.call(this); if (a[0] === 'rope' && a[2].ride === 'chute') return ['rope', 'すべる', a[2]]; return ride(this) === 'chute' ? ['none', '跳ぶ'] : a; },
  tumble(c) { if (ride(this) === 'chute') { const l = this.line; if (!Game.dead && !l.up) { l.up = 0.01; l.uv = FLEE.hop; Sound.whoosh(0.3); } return; } T0.tumble.call(this, c); },
  hang(r) {
    if (!r.ride) return T0.hang.call(this, r); const P = Player, w = minus(P.p, r.a), chute = r.ride === 'chute'; this.line = { r, s: clamp(w[0] * r.f[0] + w[2] * r.f[2], 0.1, 1.4), v: chute ? 5 : 2.5, t: 0, x: clamp(w[0] * -r.f[2] + w[2] * r.f[0], -FLEE.side, FLEE.side), xv: 0, up: 0, uv: 0, from: [P.p[0], this.y, P.p[2]], sw: chute ? null : 0, told: false }; this.air = false; this.vy = 0; P.v = [0, 0, 0]; for (const o of r.ob || []) o.hit = false;
    if (chute) { Sound.whoosh(0.7); Game.sfx('すべり降りろ!!', 1.4); } else { r.cut = true; r.gone = 0; Sound.clank(); Sound.whoosh(0.6); Game.sfx('気球で飛べ!!', 1.5); }
  },
  haul(dt, c) {
    if (!ride(this)) return T0.haul.call(this, dt, c); const P = Player, l = this.line, r = l.r, G = Game, was = [P.p[0], this.y, P.p[2]]; l.t += dt; Gait.lost(this.gait); if (G.dead) { P.v = [0, 0, 0]; this.line = null; this.air = true; this.vy = 0; this.fell = this.y; return; } P.yaw += wrap(r.yaw - P.yaw) * Math.min(1, dt * 5);
    if (r.ride === 'chute') {
      l.v = Math.min(FLEE.fast, l.v + 9 * dt); l.xv = damp(l.xv, c.x * 5.2, 7, dt); if (l.up) { l.uv -= CLIMB.g * dt; l.up = Math.max(0, l.up + l.uv * dt); if (!l.up) { Sound.thud(0.4); G.addShake(0.15); } } else if ((l.z = (l.z || 0) - dt) < 0) { l.z = 0.10; Sound.burst(0.11, 1500 + Math.random() * 500, 700, 0.13); }
      for (const o of r.ob) if (!o.hit && Math.abs(o.s - l.s) < 0.55 && Math.abs(o.x - l.x) < 0.66) { o.hit = true; if (l.up < 1.05) { G.inv = 0; this.hurt(FLEE.hit, this.chest()); if (!G.dead) G.inv = 0.5; l.v = 4; l.xv = (Math.sign(l.x - o.x) || 1) * 6; Sound.thud(0.9); G.addShake(0.45); G.sfx('煙突だ!', 1.2); } else { G.score += 100; G.sfx('跳び越えた!! +100', 1.2); } }
    } else {
      l.v = damp(l.v, l.hit ? 8.2 : FLEE.fly, 1.6, dt); l.xv = damp(l.xv, c.x * 3 + Math.sin(l.t * 1.7) * 0.7, 2.2, dt); if (!l.hit && l.s > r.L * 0.56) { l.hit = l.t; Sound.burst(0.5, 2600, 300, 0.4); Sound.tone(0.12, 900, 260, 1.4, 'sawtooth'); G.addShake(0.4); G.sfx('気球が撃たれた!! 落ちるぞ!!', 1.6); this.spark(plus([P.p[0], this.y, P.p[2]], [0, 5.4, 0]), 14, 5); }
    }
    l.x = clamp(l.x + l.xv * dt, -FLEE.side, FLEE.side); l.s += l.v * dt; const p = Depot.rideAt(r, l.s, l.x), k = Math.min(1, l.t / 0.2); if (l.hit) { const w = l.t - l.hit; p[0] += Math.sin(w * 9) * 0.35 * Math.min(1, w * 2) * clamp((r.L - l.s) / 3, 0, 1); } p[1] += l.up; P.p[0] = lerp(l.from[0], p[0], k); P.p[2] = lerp(l.from[2], p[2], k); this.y = P.p[1] = lerp(l.from[1], p[1], k); P.v = [0, 0, 0]; l.dp = [P.p[0] - was[0], this.y - was[1], P.p[2] - was[2]].map((x) => x / dt);
    if (l.s >= r.L - 0.1) { const v = Math.min(6.3, l.v); this.line = null; this.y = P.p[1] = r.b[1] + l.up; P.v = r.f.map((x) => x * v); this.fell = this.y; this.air = !!l.up; this.vy = l.up ? l.uv : 0; this.squat = 0.8; Sound.thud(0.6); G.addShake(0.25); G.score += 300; G.sfx(r.ride === 'chute' ? '着地!! +300' : '飛び越えた!! +300', 1.4); if (r.ride === 'balloon') { r.fall = 0; for (const e of this.foes) if (e.roof && !e.zip) e.hp = -999; } }
  },
  // 日よけに降りたら、次の足場へ届くように跳ねる
  foot(dt, c) {
    T0.foot.call(this, dt, c); const Z = Depot.roofs; if (!Z || !Z.awn || this.line || this.air || this.busy() || Game.dead) return; const P = Player, [i, k] = Depot.cellOf(P.p), a = Depot.awnOf(i, k); if (!a || Math.abs(this.y - a.h) > 0.15) return;
    a.hit = 0; const next = Z.awn.find((b) => b.k > a.k && b.k < a.k + 6), roof = Z.bits.find((b) => b.k0 > a.k), to = next && (!roof || next.k < roof.k0) ? { z: Depot.at(next.m, next.k)[2] - 1, h: next.h } : roof && { z: Depot.at(roof.m, roof.k0)[2] - 0.6, h: roof.h }; let vy = 9; if (to && c.f > 0.1) { const t = clamp((P.p[2] - to.z) / 6.2, 0.7, 1.5), d = to.h - a.h; vy = clamp((d + 0.5 * CLIMB.g * t * t) / t, Math.sqrt(2 * CLIMB.g * Math.max(0.3, d + 0.7)), 13); }
    this.air = true; this.vy = vy; this.fell = this.y; this.late = 0; Sound.tone(0.14, 120, 300, 0.22, 'triangle'); Sound.burst(0.1, 700, 300, 0.12, 'lowpass'); Game.score += 50; Game.sfx('ぼよん!', 1.15);
  },
  plunge() { const Z = Depot.roofs; for (const r of Z.ropes) r.fall = null; T0.plunge.call(this); },
  step(dt, c) { const Z = Depot.roofs; if (Z && Z.mild) this.leapt = true; T0.step.call(this, dt, c); if (!Z || !Z.awn) return; for (const a of Z.awn) a.hit += dt; for (const r of Z.ropes) if (r.fall != null && r.fall < 5) r.fall += dt; },
  // 気球が画面に入るように、カメラを引く
  get far4() { return ride(this) === 'balloon' && this.line.s < this.line.r.L * 0.86 ? 8.8 : ride(this) === 'chute' ? 2.6 : 0; },
  // すべり台の跡は、追っ手が跳び降りる形でたどる
  trail4() { T0.trail4.call(this); if (ride(this) === 'chute') { const q = this.crumb[this.crumb.length - 1]; if (q) { q.r = null; q.air = true; } } },
  sit(p, yaw, pitch, t, side = 0) { const q = Space.turnTo(yaw, 0.30 + pitch, side), pel = [p[0], p[1] + 0.30, p[2]], at = (v) => plus(pel, Q.rot(q, v)), w = Math.sin(t * 11) * 0.05; return { pel, q, L: at([-0.62, 0.42 + w, 0.10]), R: at([0.62, 0.42 - w, 0.10]), legL: [-0.16, -0.16 + w, -0.80], legR: [0.16, -0.10 - w, -0.78], hintL: [-0.8, -0.3, 0.4], hintR: [0.8, -0.3, 0.4] }; },
  pose(t) { const k = ride(this); if (!k) return T0.pose.call(this, t); const l = this.line, p = [Player.p[0], this.y, Player.p[2]]; if (k === 'chute') { const d = l.dp || [0, 0, -1]; return this.sit(p, l.r.yaw, Math.atan2(d[1], Math.hypot(d[0], d[2]) || 1) * (l.up ? 0.3 : 1), t, -l.xv * 0.05); } return this.dangle(p, l.r, t, 0, true); },
  ninaFig(N, t, o) { if (!o && N.k === 'rope' && N.r && N.r.ride === 'chute') { const v = N.v || [0, 0, -1]; return T0.ninaFig.call(this, N, t, this.sit(N.p, N.yaw, Math.atan2(v[1], Math.hypot(v[0], v[2]) || 1), t + 1)); } T0.ninaFig.call(this, N, t, o); },
  drawTown(t, spots, eye) {
    const D = Depot, Z = D.roofs, X = Cosmos; if (!Z || !Z.awn) return T0.drawTown.call(this, t, spots, eye); const all = Z.ropes, tins = Z.tins; Z.ropes = all.filter((r) => !r.ride); Z.tins = tins.filter((c) => !c.wood); T0.drawTown.call(this, t, spots, eye); Z.ropes = all; Z.tins = tins; if (this.run !== null || -eye[2] / 2 < Z.k0 - 28) return; for (const k of ['awnA', 'awnB', 'plankBad', 'adBal']) if (!X.mesh[k]) X.add(k, SHAPES[k]());
    Z.awn.forEach((a, n) => { const p = D.at(a.m, a.k), h = a.hit < 1.2 ? -Math.cos(a.hit * 16) * Math.exp(-a.hit * 4) * 0.45 : Math.sin(t * 1.7 + n) * 0.03; D.put(n % 2 ? 'awnB' : 'awnA', [p[0], a.h + h, p[2] - 1], [0, 0, 0, 1], 1); });
    for (const c of tins) { if (!c.wood || c.y < -13) continue; const p = D.at(c.i, c.k), k = c.t >= 0 && !c.gone ? c.t / TILE.crack : 0; D.put('plankBad', [p[0] + Math.sin(t * 60 + c.s) * 0.03 * k, c.h + c.y - k * 0.12, p[2]], Space.turnTo(0, c.gone ? c.y * 0.16 * Math.sin(c.s) : 0, c.gone ? c.y * 0.22 * Math.cos(c.s) : Math.sin(c.s * 9) * 0.03), 1); }
    for (const r of all) { if (!r.ride) continue; const L = this.line && this.line.r === r ? this.line : null, k = 0.6 + 0.4 * Math.sin(t * 5); if (!r.cut && !L) X.light(plus(r.a, [0, r.ride === 'chute' ? 0.5 : SPIRE.hang + 0.1, 0]), 0.24, [0.10, 1.5 * k, 0.6 * k]);
      if (r.ride === 'balloon') { const sway = Math.sin(t * 1.3) * 0.05; let p = plus(r.a, [0, SPIRE.hang, 0]), z = 1, q = Space.turnTo(r.yaw, 0, sway); if (L) { const w = L.hit ? L.t - L.hit : 0; p = [Player.p[0], this.y + SPIRE.hang, Player.p[2]]; q = Space.turnTo(r.yaw, -0.12, sway - L.xv * 0.06 + Math.sin(w * 11) * 0.16 * Math.min(1, w * 3)); z = [1 - Math.min(0.35, w * 0.25), 1, 1 - Math.min(0.35, w * 0.25)]; } else if (r.fall != null) { if (r.fall > 4) continue; p = [r.b[0] + r.fall * 5, r.b[1] + 2.2 + r.fall * 2 - r.fall * r.fall * 2.2, r.b[2] - 2 - r.fall * 3]; q = Space.turnTo(r.fall * 4, r.fall * 2, r.fall * 3); z = [0.6, 0.9, 0.6]; } else if (r.cut) continue; D.put('adBal', p, q, z); if (!L) X.light(plus(p, [0, 3.5, 0]), 0.9, [0.10, 0.05, 0.02]); } }
  },
  tips() { const T = Touch.on, k = ride(this); if (k === 'chute') return `<b>大屋根すべり！</b>${T ? 'スティックの左右' : '← →'}で煙突をよけろ。${T ? '「跳ぶ」' : 'スペース'}で跳び越えてもいい`; if (k) return '<b>気球で空へ！</b>はなすな'; if (this.run == null && !this.box && this.can?.[0] === 'rope' && this.can[2]?.ride) return this.can[2].ride === 'chute' ? '<b>大屋根だ！</b>そのまま走って、すべり降りろ' : `<b>気球だ！</b>${T ? '「つかまる」' : 'スペース'}か、そのまま走って飛びつけ`; return T0.tips.call(this); },
};
Object.defineProperties(Town, Object.getOwnPropertyDescriptors(ADD)); }
