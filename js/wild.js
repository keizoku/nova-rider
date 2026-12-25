'use strict';
// 森の動物。道を横切る鹿の群れと、道に立ちはだかる熊。どちらも敵ではない。左右か上へよけて走る
//   ビームは当たっても傷つけず、驚いて逃げるだけ。熊は、近くを通る敵のスピーダーもはたき落とす
//   出す所と動きは Wild、姿は BIKES に足した部品。森（Speeder）の時だけ動く
const WILD = { ahead: 165, deer: 10.5, bound: 5.6, first: 10, gap: 10, fur: [0.92, 0, 0], tan: [0.46, 0.235, 0.095], pale: [0.72, 0.58, 0.40], dark: [0.055, 0.032, 0.020], bear: [0.150, 0.080, 0.042], horn: [0.34, 0.25, 0.15] };
{
  const W = WILD, F = W.fur, eye = (S, x, y, z, r) => S.both((s) => S.loft([[z - r, r * 0.5, r * 0.5, y, s * x], [z, r, r, y, s * x], [z + r, r * 0.5, r * 0.5, y, s * x]], [0.9, 0.75, 0.35], LAMP(0.5), 8));
  Object.assign(BIKES, {
    // 鹿。体は腰の高さ 1.05m が原点。前は -Z
    deerBody() { const S = new Shape(); S.loft([[-0.80, 0.05, 0.07, 0.10], [-0.70, 0.13, 0.19, 0.06], [-0.45, 0.19, 0.27, 0.00], [-0.10, 0.20, 0.25, 0.00], [0.25, 0.185, 0.22, 0.03], [0.55, 0.19, 0.215, 0.05], [0.75, 0.12, 0.15, 0.07], [0.83, 0.03, 0.05, 0.08]], W.tan, F, 18); S.loft([[-0.55, 0.10, 0.05, -0.225], [-0.1, 0.13, 0.05, -0.215], [0.35, 0.10, 0.04, -0.165]], W.pale, F, 12); S.loft([[0.74, 0.10, 0.12, 0.06], [0.85, 0.05, 0.08, 0.07]], W.pale, F, 12); S.tube([0, 0.17, 0.80], [0, 0.10, 0.97], 0.045, 0.02, W.pale, F, 8); return S; },
    deerHead() {
      const S = new Shape(); S.path([[0, -0.08, 0.10], [0, 0.18, -0.12], [0, 0.44, -0.26], [0, 0.66, -0.34]], [0.19, 0.145, 0.105, 0.085], W.tan, F, 14); S.path([[0, -0.10, -0.02], [0, 0.20, -0.20], [0, 0.44, -0.33]], [0.12, 0.09, 0.05], W.pale, F, 10);
      S.path([[0, 0.72, -0.27], [0, 0.72, -0.40], [0, 0.66, -0.56], [0, 0.60, -0.72]], [0.06, 0.098, 0.068, 0.042], W.tan, F, 14); S.path([[0, 0.595, -0.70], [0, 0.585, -0.76]], [0.044, 0.026], W.dark, F, 10); eye(S, 0.080, 0.725, -0.46, 0.021);
      S.both((s) => { S.tube([s * 0.07, 0.78, -0.33], [s * 0.25, 0.86, -0.30], 0.045, 0.012, W.tan, F, 8); }); return S;
    },
    antlers() { const S = new Shape(), H = W.horn; S.both((s) => { S.path([[s * 0.045, 0.79, -0.36], [s * 0.16, 0.98, -0.28], [s * 0.32, 1.18, -0.24], [s * 0.36, 1.42, -0.36]], [0.024, 0.021, 0.017, 0.006], H, F, 7); for (const [a, b] of [[[0.08, 0.86, -0.33], [0.11, 0.98, -0.54]], [[0.19, 1.02, -0.27], [0.27, 1.13, -0.48]], [[0.31, 1.17, -0.24], [0.47, 1.34, -0.20]]]) S.tube([s * a[0], a[1], a[2]], [s * b[0], b[1], b[2]], 0.016, 0.005, H, F, 6); }); return S; },
    deerThigh() { const S = new Shape(); S.path([[0, 0.10, 0], [0, -0.10, 0], [0, -0.32, 0.03], [0, -0.52, 0.02]], [0.085, 0.105, 0.062, 0.038], W.tan, F, 10); return S; },
    deerShin() { const S = new Shape(); S.path([[0, 0.02, 0], [0, -0.25, 0], [0, -0.46, 0]], [0.038, 0.026, 0.028], W.tan, F, 8); S.path([[0, -0.45, 0], [0, -0.54, -0.03]], [0.032, 0.042], W.dark, F, 8); return S; },
    // 熊。後ろ足の付け根が原点。前は -Z
    bearBody() { const S = new Shape(); S.loft([[-1.62, 0.12, 0.16, 0.16], [-1.48, 0.30, 0.34, 0.12], [-1.12, 0.43, 0.48, 0.10], [-0.70, 0.45, 0.47, 0.02], [-0.25, 0.47, 0.46, 0.00], [0.15, 0.45, 0.44, 0.00], [0.42, 0.28, 0.30, 0.02], [0.55, 0.08, 0.10, 0.04]], W.bear, F, 22); S.loft([[-1.42, 0.10, 0.08, 0.46], [-1.12, 0.24, 0.16, 0.50], [-0.75, 0.12, 0.08, 0.44]], W.bear, F, 14); return S; },
    bearHead() { const S = new Shape(), B = W.bear, L = B.map((x) => x * 1.8); S.path([[0, -0.04, 0.22], [0, 0.03, -0.05], [0, 0.08, -0.26], [0, 0.06, -0.42]], [0.30, 0.29, 0.245, 0.15], B, F, 18); S.path([[0, 0.02, -0.34], [0, -0.01, -0.55], [0, -0.02, -0.66]], [0.135, 0.105, 0.075], L, F, 12); S.box(0, 0.035, -0.68, 0.05, 0.035, 0.03, [0.01, 0.01, 0.01], F); S.path([[0, -0.13, -0.36], [0, -0.15, -0.58]], [0.075, 0.05], L, F, 10); eye(S, 0.115, 0.145, -0.42, 0.024); S.both((s) => S.path([[s * 0.17, 0.25, -0.10], [s * 0.215, 0.36, -0.09]], [0.085, 0.060], B, F, 10)); return S; },
    bearThigh() { const S = new Shape(); S.path([[0, 0.14, 0], [0, -0.10, 0], [0, -0.34, 0], [0, -0.52, 0]], [0.18, 0.225, 0.175, 0.13], W.bear, F, 12); return S; },
    bearShin() { const S = new Shape(), C = [0.16, 0.13, 0.10]; S.path([[0, 0.04, 0], [0, -0.22, 0], [0, -0.40, -0.02]], [0.135, 0.12, 0.125], W.bear, F, 12); S.loft([[-0.27, 0.10, 0.05, -0.43], [-0.10, 0.14, 0.075, -0.42], [0.12, 0.11, 0.07, -0.42]], W.bear, F, 12); for (let i = -2; i < 3; i++) S.tube([i * 0.045, -0.43, -0.25], [i * 0.05, -0.48, -0.36], 0.016, 0.004, C, F, 6); return S; },
  });
}

const Wild = {
  herd: [], wait: 0, told: null,
  reset() { this.herd = []; this.wait = WILD.first + Math.random() * 4; this.count = 0; this.told = null; this.say = 0; },
  // 道の d m 先の点と、そこでの右向き
  spot(d) { const T = (q) => [Speeder.trail(q), -q], a = T(d - 4), b = T(d + 4), l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = T(d); return { p, r: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }; },
  // いま道からどれだけ横にずれて走っているか
  drift() { const at = this.spot(-Player.p[2]); return clamp((Player.p[0] - at.p[0]) * at.r[0] + (Player.p[2] - at.p[1]) * at.r[1], -14, 14) * 0.8; },
  free(x, z, r) { let ok = true; Grove.around(x, z, 12, (t) => { if (Math.hypot(t.x - x, t.z - z) < t.r * 1.2 + r) ok = false; }); return ok; },
  send() {
    const S = Speeder, n = Game.wave, d0 = -Player.p[2] + WILD.ahead, bear = this.count % 3 === 2 || this.count && Math.random() < 0.25; this.count++;
    if (bear) for (let k = 0; k < 8; k++) { const at = this.spot(d0 + k * 5), u = this.drift() + (Math.random() - 0.5) * 4, p = [at.p[0] + at.r[0] * u, 0, at.p[1] + at.r[1] * u]; if (!this.free(p[0], p[2], 1.4)) continue; p[1] = landAt(p[0], p[2]); this.herd.push({ kind: 'bear', p, yaw: Math.atan2(at.r[0], at.r[1]) * 1 + (Math.random() < 0.5 ? 0 : Math.PI), rise: 0, swing: 0, t: Math.random() * 5, gone: 0, v: 0.9, size: 1.5 + Math.random() * 0.2, go: 0 }); this.told = 'bear'; this.say = 4.5; return; }
    // 群れ。まん中の鹿が、こちらの着くころに道を渡る。木の間を通れる所をさがす
    const side = Math.random() < 0.5 ? -1 : 1, off0 = this.drift(), many = Math.min(6, 2 + Math.floor(Math.random() * 2) + Math.floor(n / 3)), when = WILD.ahead / Math.max(46, S.speed);
    for (let k = 0; k < 10; k++) {
      const at = this.spot(d0 + k * 4); at.p = at.p.map((x, i) => x + at.r[i] * off0); const way = at.r.map((x) => -x * side); let clear = true; for (let u = -26; u < 27; u += 2.5) if (!this.free(at.p[0] + at.r[0] * u, at.p[1] + at.r[1] * u, 0.8)) clear = false; if (!clear && k < 9) continue;
      for (let i = 0; i < many; i++) { const back = WILD.deer * when + (i - (many - 1) / 2) * (4.6 + Math.random() * 1.6), off = (i % 2 ? 1 : -1) * (0.8 + Math.random() * 1.8), x = at.p[0] - way[0] * back - way[1] * off, z = at.p[1] - way[1] * back + way[0] * off; this.herd.push({ kind: 'deer', p: [x, landAt(x, z), z], yaw: Math.atan2(-way[0], -way[1]), run: Math.random() * 6, v: WILD.deer, size: 1.36 + Math.random() * 0.22, stag: i === 0 || Math.random() < 0.3, t: 0, hop: 0, go: 0, rank: (i - (many - 1) / 2) * 5.4 }); }
      break;
    }
    this.told = 'deer'; this.say = 4;
  },
  roar(p) { Sound.tone(0.42 * p, 92, 58, 1.15, 'sawtooth'); Sound.tone(0.30 * p, 141, 74, 0.95, 'sawtooth'); Sound.burst(0.75 * p, 520, 170, 1.2, 'lowpass'); Sound.burst(0.32 * p, 1100, 420, 0.8); },
  // 驚いて、こちらと反対へ走る
  scare(a) { if (a.go) return; a.go = 1; if (a.kind === 'deer') { a.v = 15; Sound.burst(0.25, 900, 500, 0.14); } else { this.roar(0.4); a.v = 7; const w = [a.p[0] - Player.p[0], a.p[2] - Player.p[2]], r = [Math.cos(Speeder.yaw), -Math.sin(Speeder.yaw)], s = Math.sign(w[0] * r[0] + w[1] * r[1]) || 1; a.aim = Math.atan2(-r[0] * s, -r[1] * s); } },
  step(dt) {
    const S = Speeder, P = Player.p, G = Game, left = S.goalD + P[2]; this.say -= dt;
    if (!G.dead && !S.clear && left > 430 && (this.wait -= dt) <= 0 && !this.herd.length) { this.wait = WILD.gap + Math.random() * 5 - Math.min(3, G.wave * 0.3); this.send(); }
    const f = S.dir(), low = P[1] - landAt(P[0], P[2]);
    for (const a of this.herd) {
      a.t += dt; const w = [a.p[0] - P[0], a.p[2] - P[2]], ah = w[0] * f[0] + w[1] * f[2], far = Math.hypot(w[0], w[1]); if (ah < -14) { a.gone = 1; continue; }
      if (a.kind === 'deer') {
        let turn = 0; const F = S.dir(a.yaw); Grove.around(a.p[0] + F[0] * 5, a.p[2] + F[2] * 5, 9, (t) => { const x = t.x - a.p[0], z = t.z - a.p[2], b = x * F[0] + z * F[2], c = x * -F[2] + z * F[0], g = t.r * 1.15 + 0.9 - Math.abs(c); if (b > -1 && b < 11 && g > 0) turn += Math.sign(c || 1) * g * 1.5; }); a.yaw += clamp(turn, -2.6, 2.6) * dt;
        // 着くころに渡れるよう、早めに足を速めたりゆるめたりする。すぐ前では、もう変えない
        const T = ah / Math.max(20, S.speed), lat = w[0] * -f[2] + w[1] * f[0], run = F[0] * -f[2] + F[2] * f[0]; if (!a.go && T > 0.8 && T < 3.2 && Math.abs(run) > 0.5) a.v = damp(a.v, clamp((-lat * Math.sign(run) - a.rank) / T, 7, 14.5), 3, dt);
        a.run += a.v * dt; const q = a.run / WILD.bound % 1; a.hop = Math.max(0, Math.sin((q - 0.22) / 0.78 * Math.PI)) * (q > 0.22 ? 1.0 : 0); a.p[0] += F[0] * a.v * dt; a.p[2] += F[2] * a.v * dt; a.p[1] = landAt(a.p[0], a.p[2]); a.q = q;
        if (q < (a.was ?? 0) && far < 60) Sound.step(0.5 * (1 - far / 60)); a.was = q;
      } else {
        // こちらに気づくと、立ち上がってほえる
        const face = Math.atan2(w[0], w[1]), up = !a.go && far < 105; if (up && !a.mad) { a.mad = 1; this.roar(0.85); } if (up) a.yaw += clamp(wrap(face - a.yaw), -2.4 * dt, 2.4 * dt); if (a.go && a.aim !== undefined) a.yaw += clamp(wrap(a.aim - a.yaw), -4 * dt, 4 * dt);
        a.rise = damp(a.rise, up ? 1 : 0, up ? 3.4 : 5, dt); const T = ah / Math.max(20, S.speed), lat = w[0] * -f[2] + w[1] * f[0], slip = up && T > 0.8 ? -clamp(lat, -1, 1) * 2.4 : 0, go = up ? 0 : a.v, F = S.dir(a.yaw), x = a.p[0] + (F[0] * go - f[2] * slip) * dt, z = a.p[2] + (F[2] * go + f[0] * slip) * dt; if (this.free(x, z, 0.7)) { a.p[0] = x; a.p[2] = z; a.run = (a.run || 0) + go * dt; } a.p[1] = landAt(a.p[0], a.p[2]); a.swing = Math.max(0, a.swing - dt * 1.7);
        if (far < 16 && !a.swing && !a.hit && a.rise > 0.5) { a.swing = 1; a.hit = 1; Sound.whoosh(0.8); }
        for (const e of S.foes) if (e.hp > 0 && Math.hypot(e.p[0] - a.p[0], e.p[2] - a.p[2]) < 2.6 && e.p[1] - a.p[1] < 3.4) { a.swing = 1; G.sfx('熊にはたかれた!!', 1.3); this.roar(0.6); S.down(e, 200); }
      }
      // ぶつかったか、ぎりぎりでかわしたか
      const bear = a.kind === 'bear', R = bear ? 1.75 : 1.3, tall = bear ? (1.35 + 1.75 * a.rise) * a.size : 1.75 * a.size * 0.95 + a.hop, side = Math.abs(w[0] * -f[2] + w[1] * f[0]);
      if (a.done || G.dead || S.clear) continue;
      if (Math.abs(ah) < 1.5 && side < R && low < tall) { a.done = 1; S.hurt(bear ? 24 : 14, P); S.speed *= bear ? 0.35 : 0.6; S.slide = (Math.sign(w[0] * -f[2] + w[1] * f[0]) || 1) * -9; Sound.thud(bear ? 1 : 0.7); if (bear) a.swing = 1; else a.v = 13; G.sfx(bear ? '熊の一撃!!' : '鹿にぶつかった!', 1.2); }
      else if (ah < 0) { a.done = 1; if (side < 4.5) { const over = side < R; G.score += over ? 60 : 40; if (!this.last || G.time - this.last > 0.8) G.sfx(over ? '跳び越えた!' : bear ? '熊をかわした!' : '鹿をかわした!', 1); this.last = G.time; } }
    }
    // ビームが近くをかすめると、驚いて逃げる
    for (const b of S.bolts) if (b.mine) for (const a of this.herd) { if (a.go) continue; const w = [a.p[0] - b.p[0], a.p[1] + 1 - b.p[1], a.p[2] - b.p[2]], l = V.len(b.v), k = clamp(V.dot(w, b.v) / l, 0, l * dt); if (V.len(w.map((x, i) => x - b.v[i] / l * k)) < 2.4) this.scare(a); }
    this.herd = this.herd.filter((a) => !a.gone && a.t < 14);
  },
  // 遠くでは、バイクの灯りに目が光って見える
  shine(p, q, s, v) { const P = Player.p, d = Math.hypot(p[0] - P[0], p[2] - P[2]), k = clamp((d - 12) / 45, 0, 1); if (k) for (const e of [-1, 1]) Cosmos.light(plus(p, Q.rot(q, [v[0] * e * s, v[1] * s, v[2] * s])), 0.05 + d * 0.0032, [1.5, 1.2, 0.5].map((x) => x * k)); },
  draw() {
    const put = (m, p, q, s, o) => Grove.put(m, p, q, s, o), rx = (a) => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], rz = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
    const leg = (names, root, q, a, b, len, s, o) => { const u = Q.mul(q, rx(a)), k = plus(root, Q.rot(u, [0, -len * s, 0])); put(names + 'Thigh', root, u, s, o); put(names + 'Shin', k, Q.mul(u, rx(b)), s, o); };
    for (const a of this.herd) {
      const s = a.size, g = Q.yaw(a.yaw), o = { glow: 1.6, seed: a.size * 7 };
      if (a.kind === 'deer') {
        // 後ろ足でけって跳び、前足で降りる
        const w = a.q * Math.PI * 2, nose = Math.cos((a.q - 0.22) / 0.78 * Math.PI) * (a.q > 0.22 ? 0.24 : -0.24 + 0.48 * a.q / 0.22), q = Q.mul(g, rx(nose)), c = plus(a.p, [0, (1.02 + a.hop) * s, 0]), at = (v) => plus(c, Q.rot(q, v.map((x) => x * s)));
        put('deerBody', c, q, s, o); const hq = Q.mul(q, rx(-nose * 0.75 - 0.12)); put('deerHead', at([0, 0.12, -0.62]), hq, s, o); this.shine(at([0, 0.12, -0.62]), hq, s, [0.080, 0.725, -0.48]); if (a.stag) put('antlers', at([0, 0.12, -0.62]), hq, s, { ...o, glow: 0 });
        for (const e of [-1, 1]) { const fold = clamp(a.hop * 1.3, 0, 1), f = lerp(0.75 * Math.cos(w + e * 0.35), 0.95, fold * 0.7), h = lerp(0.8 * Math.cos(w + 2.3 + e * 0.3), a.q < 0.6 ? -1.0 : 0.35, fold * 0.8); leg('deer', at([e * 0.13, -0.10, -0.52]), q, f, -0.25 - fold * 1.35, 0.52, s, o); leg('deer', at([e * 0.13, -0.05, 0.55]), q, h, 0.25 + fold * (a.q > 0.6 ? 0.9 : 0.2), 0.52, s, o); }
      } else {
        const r = soft(0, 1, a.rise), sway = Math.sin(a.t * 2.2) * 0.05 * r, step = (a.run || 0) * 2.4, q = Q.mul(Q.mul(g, rz(sway)), rx(r * 1.28)), c = plus(a.p, [0, (0.92 + 0.05 * r) * s, 0]), at = (v) => plus(c, Q.rot(q, v.map((x) => x * s))), sw = Math.sin(Math.min(1, a.swing) * Math.PI);
        put('bearBody', c, q, s, o); const hq = Q.mul(q, rx(-r * 1.32 + 0.10 * Math.sin(a.t * 3) - 0.05)); put('bearHead', at([0, 0.20, -1.62]), hq, s, o); this.shine(at([0, 0.20, -1.62]), hq, s, [0.115, 0.145, -0.45]);
        for (const e of [-1, 1]) { const k = Math.sin(step + (e > 0 ? 0 : Math.PI)) * 0.45 * (1 - r); leg('bear', at([e * 0.28, -0.06, 0.08]), Q.mul(g, rz(e * 0.08 * r)), k, 0.05, 0.50, s, o); const up = r * (0.85 + 0.25 * Math.sin(a.t * 5 + e)) + (e > 0 ? sw * 1.2 : 0); leg('bear', at([e * 0.36, -0.10, -1.18]), Q.mul(q, rz(e * (0.35 * r) - (e > 0 ? sw * 0.7 : 0))), -k * (1 - r) + up, 0.05 + r * 0.55, 0.50, s, o); }
      }
    }
  },
};
{
  const old = { step: Speeder.step, reset: Speeder.reset, blasts: Speeder.blasts, tips: Speeder.tips }, mine = (S) => S === Speeder;
  Speeder.step = function (dt, c) { old.step.call(this, dt, c); if (mine(this)) Wild.step(dt); };
  Speeder.reset = function (keep) { old.reset.call(this, keep); if (mine(this)) Wild.reset(); };
  Speeder.blasts = function () { if (mine(this)) Wild.draw(); old.blasts.call(this); };
  Speeder.tips = function () {
    if (mine(this) && Wild.say > 0 && Wild.herd.length && Wild.count < 5) return Wild.told === 'bear' ? '<b>熊だ！</b>立ち上がった。横へよけるか、高く上がって越えろ' : '<b>鹿の群れだ！</b>道を渡っている。間を抜けるか、上を越えろ';
    return old.tips.call(this);
  };
}
