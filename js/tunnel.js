'use strict';
// 列車のトンネル。谷をふさぐ岩山（js/dune.js の capAt）に穴をあけ、中に壁、枠、天井の灯を並べる
//   急カーブのあとの、まっすぐな所にだけ置く。Gorge.tuns = [[入口, 出口], …]。中では暗くなり、低いはりが2本ある
const TUNNEL = { half: 5.0, spring: 4.4, top: 8.7, seg: 6, lamp: 18 };
const tunnelArch = (w) => { const T = TUNNEL, P = [[T.half + w, -0.3], [T.half + w, T.spring]]; for (let i = 1; i < 12; i++) { const a = i / 12 * Math.PI; P.push([Math.cos(a) * (T.half + w), T.spring + Math.sin(a) * (T.top - T.spring + w)]); } P.push([-T.half - w, T.spring], [-T.half - w, -0.3]); return P; };
const tunnelRing = (S, w0, w1, z0, z1, col, mat) => { const A = tunnelArch(w0), B = tunnelArch(w1); for (let i = 0; i + 1 < A.length; i++) S.hull([z0, z1].map((z) => [[...A[i], z], [...B[i], z], [...B[i + 1], z], [...A[i + 1], z]]), col, mat); return S; };
Object.assign(BEASTS, {
  tunWall() { const S = new Shape(), L = TUNNEL.seg / 2 + 0.03; tunnelRing(S, 0, 0.3, -L, L, [0.21, 0.185, 0.16], [0.92, 0, 0]); tunnelRing(S, -0.16, 0.05, -0.2, 0.2, [0.12, 0.115, 0.11], [0.75, 0.25, 0]); S.box(0, -0.16, 0, 5.1, 0.13, L, [0.13, 0.10, 0.08], [0.95, 0, 0], 1); S.both((s) => { S.box(s * 4.72, 2.9, 0, 0.09, 0.09, L, PACK_RUST, DULL, 1); S.box(s * 4.78, 3.25, 0, 0.05, 0.05, L, STEEL, METAL, 1); S.box(s * 4.5, 0.25, 0, 0.5, 0.3, L, [0.19, 0.17, 0.15], [0.9, 0, 0], 1); }); return S; },
  tunMouth() { const S = new Shape(); tunnelRing(S, -0.02, 1.9, -1.6, 5.5, [0.29, 0.245, 0.20], [0.9, 0, 0]); tunnelRing(S, -0.10, 0.55, -2.0, -1.5, [0.36, 0.31, 0.26], [0.88, 0, 0]); S.box(0, -0.16, 1.5, 6.6, 0.13, 3.6, [0.15, 0.115, 0.09], [0.95, 0, 0], 1); S.box(0, 9.7, -1.95, 0.75, 0.75, 0.28, [0.36, 0.31, 0.26], [0.88, 0, 0]); S.both((s) => { S.box(s * 5.35, 5.2, -2.1, 0.24, 0.24, 0.08, [1, 0.45, 0.10], LAMP(4)); for (let i = 0; i < 4; i++) S.box(s * 5.35, 0.8 + i * 0.75, -2.05, 0.3, 0.17, 0.03, i % 2 ? [0.05, 0.05, 0.05] : [0.62, 0.42, 0.04], PACK_ARMOR, 1); }); return S; },
  tunLamp() { const S = new Shape(); S.box(0, -0.10, 0, 0.55, 0.10, 0.22, GUNMETAL, DULL); S.box(0, -0.22, 0, 0.48, 0.05, 0.16, [1, 0.72, 0.38], LAMP(5)); return S; },
  tunBeam() { const S = new Shape(); S.box(0, 5.62, 0, 5.05, 0.24, 0.26, PACK_RUST, DULL, 1); S.both((s) => { S.tube([s * 2.2, 5.8, 0], [s * 2.2, 8.4, 0], 0.07, 0.07, STEEL, METAL, 8); S.box(s * 1.25, 5.56, 0.32, 0.17, 0.17, 0.05, [1.0, 0.12, 0.04], LAMP(3)); }); for (let i = -8; i < 9; i++) S.box(i * 0.55, 5.62, 0.27, 0.14, 0.23, 0.015, [0.62, 0.42, 0.04], PACK_ARMOR, 1); return S; },
});
Object.assign(Gorge, {
  tuns: [],
  under(d, m = 0) { return this.rails ? this.tuns.find((t) => d > t[0] - m && d < t[1] + m) || null : null; },
  capK(d) { const t = this.under(d, 2); return t ? soft(t[0] - 1, t[0] + 8, d) * (1 - soft(t[1] - 8, t[1] + 1, d)) : 0; },
  cap(d, u) { const k = this.capK(d); return k && k * (40 + 5 * Math.sin(u * 0.31 + d * 0.05) + 4 * Math.sin(u * 0.11 + 1)); },
  land(x, z) { const d = -z, u = x - this.cx(d); return this.floor(d, u) + Math.max(this.wall(d, u), this.tuns.length ? this.cap(d, u) : 0); },
  // カメラに近い1つだけを、画面に描く
  shown(d) { return this.rails ? this.tuns.find((t) => d < t[1] + 70) || null : null; },
  bore() { this.tuns = []; for (let j = 0; j < 14; j++) { if (j % 2) continue;      // 奇数番は鉄橋（js/bridge.js）
    const b = this.mains[j], n = this.mains[j + 1], a = b.s + b.L + 45, z = Math.min(a + (Rail.trip.at.includes(j) ? PLUNGE.len : 228), n.s - 35); this.tuns.push([a, a + Math.floor((z - a) / TUNNEL.seg) * TUNNEL.seg]); } },
});
Object.assign(Rail, {
  // 0 外、1 まっ暗。入口と出口の近くは、外の光が差す
  gloom(d = this.base + this.s) { const t = Gorge.under(d); return t ? soft(t[0], t[0] + 22, d) * (1 - soft(t[1] - 22, t[1], d)) : 0; },
  soon(back, ahead) { const d = this.base + this.s; return !!Gorge.tuns.find((t) => d + ahead > t[0] && d - back < t[1]); },
  bore() { Gorge.bore(); this.inTun = null; this.told = null; for (const [a, z] of Gorge.tuns) for (const k of [0.36, 0.80]) this.gates.push({ d: a + (z - a) * k, low: true }); },
  tunnel(dt) {
    const d = this.base + this.s, t = Gorge.under(d), next = Gorge.tuns.find((t) => t[0] > d && t[0] < d + 100); if (next && this.told !== next) { this.told = next; if (!this.clear) Game.sfx('トンネルだ!', 1.3); for (const w of [0, 330]) setTimeout(() => Sound.tone(0.13, 392, 385, 0.55, 'sawtooth'), w); }
    if (t !== this.inTun) { this.inTun = t; Sound.whoosh(1); Sound.burst(0.5, t ? 700 : 2600, t ? 120 : 600, 0.7, 'lowpass'); Game.addShake(0.25); }
    if (t && (this.echo = (this.echo || 0) - dt) < 0) { this.echo = 0.29; Sound.burst(0.13, 420, 110, 0.34, 'lowpass'); }
    for (const e of this.foes) if (e.kind === 'bike' && e.hp > 0 && !e.gone && Gorge.under(this.base + e.s)) { Game.sfx('壁に激突!', 1.2); this.down(e, 60); }      // 横を走る敵は、入口の岩にぶつかる
  },
  // カメラが、トンネルの壁や天井の外へ出ないようにする。直した場所を返す（そのままでよければ null）。入口の手前から、少しずつ下げる
  hold(eye) {
    const T = TUNNEL, d = -eye[2], t = Gorge.tuns.find((t) => d > t[0] - 16 && d < t[1] + 0.5); if (!t || this.base + this.s < t[0] - 6) return null; const out = Math.max(0, t[0] - d), x = eye[0] - Gorge.cx(d), y = eye[1] - this.track(d), lim = T.half - 0.75 + out * 0.4, a = clamp(x, -lim, lim), top = T.spring + (T.top - T.spring) * Math.sqrt(Math.max(0, 1 - (a / (T.half + out * 0.5)) ** 2)) - 0.55 + out * 0.3, b = Math.min(y, Math.max(top, 5.0));
    return a === x && b === y ? null : [Gorge.cx(d) + a, this.track(d) + b, eye[2]];
  },
  drawTunnel(near) {
    const T = TUNNEL, X = Cosmos, at = (d, h = 0) => [Gorge.cx(d), this.track(d) + h, -d], q = (d) => Q.yaw(Gorge.yaw(d)); const t = Gorge.shown(this.base + this.s); if (!t) return; const [a, z] = t;
    for (const [d, r] of [[a, 0], [z, Math.PI]]) { const p = at(d); if (near(p, 330)) Dune.put('tunMouth', p, Q.mul(q(d), Q.yaw(r + Math.PI)), 1, { lit: Gorge.lit(plus(p, [0, 6, r ? -4 : 4])), glow: 1 }); }
    for (let d = a; d < z - 0.1; d += T.seg) { const A = at(d), B = at(d + T.seg), w = minus(B, A), m = plus(A, w, 0.5); if (!near(m, 190)) continue; Dune.put('tunWall', m, Space.turnTo(Math.atan2(-w[0], -w[2]), Math.atan2(w[1], Math.hypot(w[0], w[2])), 0), [1, 1, V.len(w) / T.seg + 0.02 + 3.2 * Math.abs(Gorge.sheerAt(d + 8) - Gorge.sheerAt(d - 2))], { lit: 0 }); }      // 傾きが変わる所は長めにして、天井のすき間をふさぐ
    for (let d = a + T.lamp / 2; d < z; d += T.lamp) { const p = at(d, T.top - 0.05); if (!near(p, 170)) continue; Dune.put('tunLamp', p, q(d), 1, { lit: 0, glow: 1 }); X.light(plus(p, [0, -0.35, 0]), 1.1, [0.75, 0.40, 0.15]); }
  },
});
