'use strict';
// 森の民。苔のころもと、三つ目の木の面をつけた異星の射手。巨木の見張り台から、石の矢を、ピュンピュンと続けて放つ
//   Archers.from〜to の間、道の左右の木に立つ。矢は1本ずつ飛び、端から順にはらう（sweep）、すき間を1つ残す（fence）、ねらい続ける（snipe）の3通り
//   ビームを当てると、木から飛び降りて逃げる
const ARCHER = { len: 400, tight: 230, every: 24, size: 1.95, near: 34, far: 120, T: 0.98, g: 13, gap: 0.15, hurt: 6, hit: 1.15, rest: 1.05 };
{ const F = [0.92, 0, 0], SKIN = [0.75, 0, 0], HUE = { hide: [0.085, 0.115, 0.098], moss: [[0.060, 0.100, 0.026], [0.105, 0.130, 0.040], [0.150, 0.120, 0.050], [0.045, 0.070, 0.030]], wood: [0.36, 0.265, 0.155], ash: [0.055, 0.040, 0.028], bow: [0.135, 0.070, 0.032], flint: [0.20, 0.215, 0.225] };
  const limb = (S, P, r, c, m = SKIN) => { const L = Nomad.curve(P.map((p, i) => [...p, r[i]]), P.length * 4); S.path(L.map((p) => p.slice(0, 3)), L.map((p) => p[3]), c, m, 12); };
  const body = (drawn) => {
    const S = new Shape(), R = makeRng(77), H = HUE, L = [-0.14, 1.50, -0.80], W = drawn ? [0.13, 1.56, -0.10] : [0.40, 1.52, 0.16];
    // 足。ひざを曲げて、ふんばる
    for (const [s, z] of [[-1, -0.24], [1, 0.22]]) { limb(S, [[s * 0.12, 0.98, 0], [s * 0.24, 0.62, z - 0.10], [s * 0.21, 0.30, z + 0.07], [s * 0.22, 0.07, z]], [0.105, 0.082, 0.058, 0.045], H.hide); for (const a of [-0.45, 0, 0.45]) limb(S, [[s * 0.22, 0.06, z], [s * 0.22 + Math.sin(a) * 0.12, 0.045, z - 0.12], [s * 0.22 + Math.sin(a) * 0.22, 0.02, z - 0.23]], [0.042, 0.032, 0.012], H.hide); }
    // 体と、葉を重ねたころも
    const rows = [[0.62, 0.36, 0.33], [0.85, 0.33, 0.29], [1.10, 0.275, 0.235], [1.35, 0.265, 0.200], [1.52, 0.225, 0.165], [1.64, 0.115, 0.105], [1.72, 0.07, 0.07]], at = (y) => { let i = 0; while (i < rows.length - 2 && rows[i + 1][0] < y) i++; const a = rows[i], b = rows[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
    S.hull(rows.map(([y, w, d]) => Array.from({ length: 24 }, (_, j) => { const a = j / 24 * 6.2832; return [Math.cos(a) * w * 0.94, y, Math.sin(a) * d * 0.94]; })), H.ash, F, false);
    for (let i = 0; i < 15; i++) { const y = 0.74 + i * 0.066, [w, d] = at(y), n = Math.round(14 + w * 34); for (let j = 0; j < n; j++) { const a = (j + (i % 2) * 0.5 + R() * 0.4) / n * 6.2832, c = Math.cos(a), s = Math.sin(a), k = H.moss[Math.floor(R() * 4)], m = 0.7 + R() * 0.7; S.plume([c * w * 0.96, y, s * d * 0.96], [c * 0.42, -1, s * 0.42], [c, 0.35, s], 0.17 + R() * 0.12, 0.036 + R() * 0.02, k.map((x) => x * m * 0.7), k.map((x) => x * m * 1.35), 0.16); } }
    limb(S, [[0, 1.60, 0], [0, 1.72, -0.03], [0, 1.80, -0.05]], [0.07, 0.062, 0.07], H.hide);
    // 長いうで
    limb(S, [[-0.21, 1.50, -0.02], [-0.27, 1.42, -0.28], [-0.20, 1.46, -0.55], [-0.15, 1.50, -0.78]], [0.070, 0.054, 0.042, 0.036], H.hide); limb(S, drawn ? [[0.21, 1.50, 0.02], [0.46, 1.50, 0.16], [0.40, 1.56, -0.02], [0.17, 1.56, -0.11]] : [[0.21, 1.50, 0.02], [0.42, 1.42, 0.18], [0.44, 1.47, 0.18], W], [0.070, 0.054, 0.042, 0.034], H.hide);
    for (const [p, d] of [[L, [0, 0, -1]], [W, [-0.5, 0, -0.8]]]) for (let i = 0; i < 4; i++) limb(S, [plus(p, [0, 0.045 - i * 0.03, 0]), plus(plus(p, d, 0.05), [0.03, 0.045 - i * 0.03, 0]), plus(plus(p, d, 0.03), [0.065, 0.04 - i * 0.03, 0])], [0.018, 0.016, 0.009], H.hide);
    // 三つ目の面。木をくりぬき、筋を彫ってある
    const face = (z, k) => Array.from({ length: 36 }, (_, j) => { const a = j / 36 * 6.2832, s = Math.sin(a), w = (0.205 - 0.075 * soft(0.1, -1, s) + 0.012 * Math.cos(a * 6)) * k; return [Math.cos(a) * w, 1.955 + s * 0.315 * k, z + 0.10 * (1 - k * k) * -1 + 0.05 * Math.cos(a) ** 2]; });
    S.hull([face(-0.02, 0.93), face(-0.075, 1.0), face(-0.115, 0.95), face(-0.125, 0.72), face(-0.122, 0.42), face(-0.118, 0.10)], H.wood, [0.72, 0, 0]);
    for (const [x, y, r] of [[-0.088, 1.985, 0.034], [0.088, 1.985, 0.034], [0, 2.115, 0.026]]) { S.loft([[-0.245, r * 1.6, r * 1.25, y, x], [-0.200, r * 1.75, r * 1.4, y, x], [-0.150, r * 1.7, r * 1.4, y, x]], H.ash, F, 16); S.loft([[-0.262, r * 0.3, r * 0.3, y, x], [-0.254, r * 0.95, r * 0.8, y, x], [-0.230, r, r * 0.85, y, x]], [1.0, 0.56, 0.12], LAMP(1.6), 14); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) S.path([[s * 0.045, 1.86 - i * 0.055, -0.232 + i * 0.012], [s * (0.115 - i * 0.022), 1.885 - i * 0.058, -0.200 + i * 0.012]], [0.0085, 0.004], H.ash, F, 6); S.path([[0, 2.06, -0.228], [0, 1.93, -0.250], [0, 1.80, -0.225]], [0.012, 0.020, 0.010], H.wood.map((x) => x * 0.8), F, 8);
    // 枝のかんむりと、後ろの葉
    for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.0, l = 0.34 + 0.16 * Math.cos(a * 1.6) + (i % 2) * 0.08, o = [Math.sin(a) * 0.17, 2.03 + Math.cos(a) * 0.20, -0.02], d = [Math.sin(a) * 0.9, Math.cos(a) * 0.8 + 0.25, 0.18]; limb(S, [o, plus(o, d, l * 0.45), plus(plus(o, d, l), [Math.sin(a) * 0.05, 0.03, 0.03])], [0.017, 0.012, 0.003], H.bow, F); const m = plus(o, d, l * 0.55); limb(S, [m, plus(m, [d[0] * 0.05 + (i % 2 ? 0.07 : -0.07), 0.11, 0.02])], [0.009, 0.002], H.bow, F); }
    for (let i = 0; i < 46; i++) { const a = R() * 3.1416, y = 1.72 + R() * 0.42, c = Math.cos(a), s = Math.sin(a), k = H.moss[i % 4]; S.plume([c * 0.15, y, 0.02 + s * 0.12], [c * 0.5, -0.8, s * 0.7 + 0.2], [c, 0.3, s], 0.24 + R() * 0.12, 0.034, k.map((x) => x * 0.7), k, 0.2); } S.loft([[-0.04, 0.17, 0.26, 1.95], [0.06, 0.16, 0.22, 1.95], [0.14, 0.09, 0.13, 1.93]], H.ash, F, 18);
    // 弓。人の背より長い
    const bend = drawn ? 0.30 : 0.14, B = []; for (let i = 0; i <= 24; i++) { const t = i / 12 - 1; B.push([-0.13, 1.50 + t * 1.12, -0.84 + bend * t * t * 1.25 - 0.13 * soft(0.78, 1, Math.abs(t)) + 0.05 * (1 - Math.abs(t))]); } S.path(B, B.map((_, i) => 0.026 - 0.016 * Math.abs(i / 12 - 1)), H.bow, [0.6, 0, 0], 10); for (const i of [5, 9, 15, 19]) S.path([plus(B[i], [0, -0.035, 0]), plus(B[i], [0, 0.035, 0])], [0.028, 0.028], [0.42, 0.33, 0.20], F, 10);
    const s0 = B[1], s1 = B[23], mid = drawn ? W : s0.map((x, i) => (x + s1[i]) / 2); for (const e of [s0, s1]) S.path([e, mid], [0.0055, 0.0055], [0.55, 0.50, 0.40], F, 5);
    // 矢筒
    S.path([[0.16, 0.95, 0.27], [0.02, 1.42, 0.27], [-0.05, 1.62, 0.27]], [0.055, 0.068, 0.072], H.bow, F, 12); for (let i = 0; i < 5; i++) { const o = [-0.05 + (i - 2) * 0.022, 1.60, 0.25 + (i % 2) * 0.04]; S.path([o, plus(o, [-0.07, 0.27, 0])], [0.007, 0.007], H.wood, F, 5); S.plume(plus(o, [-0.05, 0.17, 0]), [-0.25, 1, 0.1], [0, 0.2, 1], 0.12, 0.022, [0.50, 0.16, 0.04], [0.62, 0.30, 0.08], 0); }
    return S;
  };
  Object.assign(BIKES, {
    archAim: () => { const S = body(true); arrow(S, [0.10, 1.56, -0.14], V.norm([-0.24, -0.06, -0.80])); return S; }, archLoose: () => body(false),
    // 石の矢。先が -Z
    flint: () => { const S = new Shape(); arrow(S, [0, 0, 0.55], [0, 0, -1]); return S; },
    // 見張り台。幹が原点の後ろ（+Z）にある
    perch() { const S = new Shape(), R = makeRng(5); for (let i = -4; i <= 4; i++) S.box(i * 0.24, -0.05 + R() * 0.02, 0.1 + (R() - 0.5) * 0.12, 0.112, 0.045, 1.0 - 0.10 * Math.abs(i) * 0.6, HUE.wood.map((x) => x * (0.35 + R() * 0.25)), F); for (const z of [-0.55, 0.6]) S.path([[-1.12, -0.14, z], [1.12, -0.14, z]], [0.06, 0.055], HUE.bow, F, 8); for (const s of [-1, 1]) { S.path([[s * 0.85, -0.16, -0.55], [s * 0.40, -0.95, 0.45], [s * 0.22, -1.35, 0.95]], [0.055, 0.06, 0.06], HUE.bow, F, 8); S.path([[s * 1.0, -0.1, -0.6], [s * 1.03, 0.45, -0.62], [s * 0.98, 0.85, -0.6]], [0.045, 0.038, 0.028], HUE.bow, F, 8); } S.path([[-1.0, 0.70, -0.6], [0, 0.58, -0.68], [1.0, 0.70, -0.6]], [0.020, 0.018, 0.020], [0.42, 0.33, 0.20], F, 7);
      for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * 2.1, k = HUE.moss[i % 4]; S.plume([x, -0.10, -0.66], [(R() - 0.5) * 0.3, -1, -0.1], [0, 0.1, -1], 0.25 + R() * 0.45, 0.04, k.map((q) => q * 0.8), k, 0.1); } return S; },
  });
  const arrow = (S, o, d) => { const L = 1.18, tip = plus(o, d, L), u = V.norm(V.cross(d, [0, 1, 0.01])), w = V.cross(d, u); S.path([o, plus(o, d, L * 0.5), tip], [0.013, 0.014, 0.012], [0.40, 0.29, 0.16], F, 7); const T = (t, a, b) => plus(plus(plus(tip, d, t), u, a), w, b); S.hull([[-0.03, 0.022, 0.016], [0.02, 0.062, 0.020], [0.09, 0.050, 0.017], [0.17, 0.026, 0.010], [0.235, 0.003, 0.003]].map(([t, a, b]) => [T(t, a, 0), T(t, a * 0.3, b), T(t, -a * 0.35, b * 0.9), T(t, -a, 0), T(t, -a * 0.3, -b), T(t, a * 0.35, -b * 0.9)]), HUE.flint, [0.35, 0, 0]); for (const a of [0, 2.09, 4.19]) { const n = plus(u.map((x) => x * Math.cos(a)), w, Math.sin(a)); S.plume(plus(plus(o, d, 0.26), n, 0.01), plus(d.map((x) => -x), n, 0.28), V.cross(d, n), 0.27, 0.034, [0.52, 0.15, 0.035], [0.66, 0.34, 0.10], 0); } };
}
const Archers = {
  from: 0, to: 0, list: [], shafts: [], queue: [],
  on() { return Game.scene === Speeder && this.to > 0; },
  // 谷、がけ、嵐の木、巨獣とぶつからない所をえらぶ
  plot() {
    Object.assign(this, { from: 0, to: 0, list: null, shafts: [], queue: [], wait: 0.6, told: 0, n: 0, hits: 0, downs: 0, done: false, say: 0, drum: 0 }); if (Trips.want.archers === 0) return; const S = Speeder, R = makeRng(619 + Grove.seed * 11), T = Storm.tree, Y = Tyrant;
    const bad = (a, b) => Cliff.pits.some((p) => p.c + 50 > a && p.c - 60 < b) || Cliff.drop && Cliff.drop.d + 130 > a && Cliff.drop.d - 60 < b || T && T.d + 80 > a && T.d - 110 < b || Y.from && Y.from - TYRANT.omen < b && Y.to + 120 > a; for (const L of [ARCHER.len, ARCHER.tight]) { const C = []; for (let q = 240; q < S.goalD - 300 - L; q += 10) if (!bad(q, q + L)) C.push(q); if (!C.length) continue; this.from = C[Math.floor(R() * C.length)]; this.to = this.from + L; break; }
    if (this.to) Fallen.list = Fallen.list.filter((t) => t.storm || t.d < this.from - 40 || t.d > this.to + 30);
  },
  // 道のわきの太い木に、見張り台をかける
  post() {
    this.list = []; const R = makeRng(631 + Grove.seed * 11); let side = R() < 0.5 ? -1 : 1; for (let d = this.from + 44; d < this.to + 10; d += ARCHER.every, side = -side) { const at = Wild.spot(d); let best = null, cost = 99; Grove.around(at.p[0], at.p[1], 24, (t) => { const x = t.x - at.p[0], z = t.z - at.p[1], u = (x * at.r[0] + z * at.r[1]) * side, a = Math.abs(x * at.r[1] - z * at.r[0]); if (u < 5.5 + t.r || u > 14.5 || a > 13 || this.list.some((q) => q.tree === t.x)) return; const c = u + a * 0.7; if (c < cost) { cost = c; best = t; } });
      const back = V.norm([Math.sin(0), 0, 1]); let p, yaw, high; if (best) { const e = Wild.spot(d - 34), v = V.norm([e.p[0] - best.x, 0, e.p[1] - best.z]); high = 3.6 + R() * 3.2; p = [best.x + v[0] * (best.r + 1.1), landAt(best.x, best.z) + high, best.z + v[2] * (best.r + 1.1)]; yaw = Math.atan2(-v[0], -v[2]); } else { const u = side * 8.5, x = at.p[0] + at.r[0] * u, z = at.p[1] + at.r[1] * u; if (!Wild.free(x, z, 0.8)) continue; p = [x, landAt(x, z), z]; yaw = Speeder.yaw; high = 0; }
      this.list.push({ p, yaw, base: yaw, tree: best ? best.x : 0, high, draw: 0, loose: 9, down: 0, vy: 0, seed: R(), d }); }
  },
  step(dt) {
    if (!this.on()) return; const S = Speeder, G = Game, P = Player.p, d = -P[2]; if (d < this.from - 170 || d > this.to + 160) return; for (const k of ['archAim', 'archLoose', 'flint', 'perch']) if (!Cosmos.mesh[k]) { Cosmos.add(k, BIKES[k]()); return; } if (!this.list) this.post();
    const in4 = d > this.from - 60 && d < this.to; this.say -= dt; if (in4) { S.wait = Math.max(S.wait, 2); Wild.wait = Math.max(Wild.wait, 3); Onrush.wait = Math.max(Onrush.wait, 4); Flock.wait = Math.max(Flock.wait, 4); }
    if (!this.told && d > this.from - 60) { this.told = 1; G.sfx('森に、だれかいる…', 1.2); this.say = 3; } if (in4 && !G.dead && (this.drum -= dt) < 0) { this.n4 = (this.n4 || 0) + 1; this.drum = [0.34, 0.17, 0.17, 0.52][this.n4 % 4]; Sound.tone(0.26, 128, 62, 0.20); Sound.burst(0.12, 420, 130, 0.10, 'lowpass'); if (this.n4 % 8 === 0) Sound.tone(0.05, 610, 560, 0.5, 'triangle'); }
    const f = S.dir(), r = [Math.cos(S.yaw), 0, -Math.sin(S.yaw)], ahead = (a) => (a.p[0] - P[0]) * f[0] + (a.p[2] - P[2]) * f[2];
    for (const a of this.list) { a.loose += dt; if (a.down) { a.down += dt; a.vy -= 15 * dt; a.p[1] += a.vy * dt; a.p[0] += a.vx * dt; a.p[2] += a.vz * dt; const y = landAt(a.p[0], a.p[2]); if (a.p[1] < y) { a.p[1] = y; if (!a.ran) { a.ran = 1; Sound.thud(0.3); S.chips(plus(a.p, [0, 0.3, 0]), 6); } a.vy = 4.5; a.vx *= 1.05; a.vz *= 1.05; } continue; } const w = minus(P, a.p); if (Math.hypot(w[0], w[2]) < 140) a.yaw += wrap(Math.atan2(-w[0], -w[2]) - a.yaw) * (1 - Math.exp(-6 * dt)); }
    if (!G.dead && !S.clear && d > this.from - 30 && d < this.to - 24 && !this.queue.length && (this.wait -= dt) < 0) this.volley(ahead);
    for (const q of this.queue) if ((q.t -= dt) < 0) { q.go = 1; if (!q.a.down) this.fire(q, f, r); } else if (q.t < 0.45) q.a.draw = 1; if (this.queue.length) { this.queue = this.queue.filter((q) => !q.go); if (!this.queue.length) this.wait = Math.max(0.55, ARCHER.rest - G.wave * 0.08) + Math.random() * 0.4; }
    this.flight(dt); this.shot(); if (!this.done && d > this.to && !G.dead) { this.done = true; const clean = !this.hits; G.score += clean ? 800 : 300; G.sfx(clean ? '矢を、すべてかわした!! +800' : '矢の森を抜けた!! +300', 1.4); if (clean) G.heal(8); }
  },
  volley(ahead) {
    const L = this.list.filter((a) => !a.down && ahead(a) > ARCHER.near + 22 && ahead(a) < ARCHER.far).sort((a, b) => ahead(a) - ahead(b)); if (!L.length) { this.wait = 0.3; return; } const n = this.n++, kind = n % 3, s = Math.random() < 0.5 ? -1 : 1, two = L.slice(0, 2 + (Game.wave > 3 ? 1 : 0)), pick = (i) => two[i % two.length]; let lanes; if (kind === 0) lanes = [-7, -3.6, -0.4, 2.8].map((x) => x * s); else if (kind === 1) { const g = (Math.floor(Math.random() * 3) - 1) * 4; lanes = [-8, -4, 0, 4, 8].filter((x) => x !== g); } else lanes = [0, 0, 0, 0].slice(0, 3 + (Game.wave > 2 ? 1 : 0));
    lanes.forEach((u, i) => this.queue.push({ a: pick(kind === 0 ? 0 : i), t: 0.45 + i * (kind === 2 ? 0.30 : ARCHER.gap), u, aim: kind === 2 })); Sound.tone(0.10, 300, 520, 0.4, 'triangle'); if (n < 2) this.say = 3;
  },
  fire(q, f, r) {
    const S = Speeder, P = Player, a = q.a, T = clamp(V.len(minus(a.p, P.p)) / 105, 0.62, ARCHER.T), o = plus(a.p, [-Math.sin(a.yaw) * 1.2, 1.5 * ARCHER.size, -Math.cos(a.yaw) * 1.2]), side = q.aim ? P.v[0] * r[0] + P.v[2] * r[2] : 0, to = plus(plus(P.p, f, S.speed * T), r, q.u + side * T * 0.6); to[1] = landAt(to[0], to[2]) + 1.0 + (P.p[1] - landAt(P.p[0], P.p[2]) > 4 ? P.p[1] - landAt(P.p[0], P.p[2]) - 1.5 : 0); const v = minus(to, o).map((x) => x / T); v[1] += 0.5 * ARCHER.g * T;
    this.shafts.push({ p: o, v, t: 0, stuck: 0 }); a.loose = 0; a.draw = 0; const k = 1; Sound.tone(0.16 * k, 2300, 1050, 0.17, 'triangle'); Sound.burst(0.16 * k, 5200, 1500, 0.13); Sound.tone(0.12, 210, 140, 0.10, 'triangle'); if (this.shafts.length > 60) this.shafts.shift();
  },
  flight(dt) {
    const S = Speeder, G = Game, P = Player; for (const s of this.shafts) {
      s.t += dt; if (s.stuck) { s.stuck += dt; continue; } const was = s.p; s.v[1] -= ARCHER.g * dt; s.p = plus(s.p, s.v, dt);
      // 動く相手から見た道すじで、当たりを調べる
      const rel = minus(s.v, P.v), w = minus(P.p, was), t = clamp(V.dot(w, rel) / (V.dot(rel, rel) || 1), 0, dt), l = V.len(minus(w, rel.map((x) => x * t))); if (l < ARCHER.hit && !s.hit && !G.dead) { s.hit = 1; s.t = 99; s.stuck = 99; this.hits++; S.hurt(ARCHER.hurt, P.p); Sound.thud(0.5); S.spark(P.p, 6, 8); continue; } if (l < 3 && !s.buzz) { s.buzz = 1; Sound.burst(0.22, 4200, 900, 0.10); }
      let hit = s.p[1] < landAt(s.p[0], s.p[2]) + 0.1; if (hit) { s.p[1] = landAt(s.p[0], s.p[2]) + 0.12; S.chips(s.p.slice(), 4); } else Grove.around(s.p[0], s.p[2], 4, (q) => { if (s.t > 0.12 && Math.hypot(q.x - s.p[0], q.z - s.p[2]) < q.r) hit = true; }); if (hit) { s.stuck = 0.001; Sound.burst(0.14 * clamp(1 - V.len(minus(s.p, P.p)) / 60, 0, 1), 900, 200, 0.06); }
    } this.shafts = this.shafts.filter((s) => s.t < 20 && s.stuck < 14);
  },
  // ビームが当たると、台から飛び降りて逃げていく
  shot() { const S = Speeder; for (const b of S.bolts) if (b.mine && b.t < 90) for (const a of this.list) { if (a.down) continue; const m = minus(plus(a.p, [0, 1.35, 0]), b.p), t = clamp(V.dot(m, b.v) / V.dot(b.v, b.v), 0, 1 / 50); if (V.len(minus(m, b.v.map((x) => x * t))) > 1.7) continue; b.t = 99; a.down = 0.01; a.vy = 4; const w = V.norm([a.p[0] - Player.p[0], 0, a.p[2] - Player.p[2]]); a.vx = w[0] * 5; a.vz = w[2] * 5; this.downs++; Game.score += 100; Game.sfx('射手が逃げ出した! +100', 1.1); S.spark(plus(a.p, [0, 1.4, 0]), 8, 8); break; } },
  draw() {
    if (!this.on() || !this.list || !Cosmos.mesh.perch) return; const P = Player.p, X = Cosmos, t = Game.time;
    for (const a of this.list) { const w = minus(a.p, P), l = Math.hypot(w[0], w[2]); if (l > 210 || a.down > 5) continue; if (a.high) Grove.put('perch', a.down ? (a.home ||= a.p0) : (a.p0 = a.p.slice()), Q.yaw(a.base), 1.65, { seed: a.seed }); const bow = a.draw || a.loose > 0.5, k = a.draw ? 1 : 0.35, q = Q.yaw(a.down ? Math.atan2(-a.vx, -a.vz) : a.yaw); Grove.put(bow && !a.down ? 'archAim' : 'archLoose', plus(a.p, [0, a.down ? 0 : 0.02 * Math.sin(t * 2 + a.seed * 9), 0]), q, ARCHER.size, { seed: a.seed * 5, glow: 0.8 + k * 1.6 });
      if (!a.down) X.light(plus(a.p, Q.rot(q, [0, 2.02 * ARCHER.size, -0.34 * ARCHER.size])), 0.22 + l * 0.0062, [3.6, 1.65, 0.30].map((x) => x * k)); }
    for (const s of this.shafts) { if (s.hit) continue; const d = V.norm(s.v), q = Q.mul(Q.yaw(Math.atan2(-d[0], -d[2])), [Math.sin(Math.asin(clamp(d[1], -1, 1)) / 2), 0, 0, Math.cos(Math.asin(clamp(d[1], -1, 1)) / 2)]), z = 2.3; Grove.put('flint', plus(s.p, d, s.stuck ? -1.1 : 0), q, z, { seed: s.t < 1 ? 1 : 1 }); if (!s.stuck) { for (let i = 0; i < 16; i++) X.light(plus(s.p, d, -1.4 - i * 0.55), 0.20 - i * 0.010, [2.6, 1.9, 0.9].map((x) => x * (1 - i / 17))); X.light(plus(s.p, d, 1.5), 0.42, [3.2, 2.2, 0.9]); } }
  },
  tips() { return this.say > 0 ? this.told && this.n < 1 ? '<b>太鼓の音がする…</b>木の上から、だれかが見ている' : `<b>石の矢だ！</b>${Touch.on ? 'スティックの左右' : '← →'}でかわせ。射手は、ビームで追いはらえる` : ''; },
};
{ const old = { reset: Storm.reset, step: Speeder.step, blasts: Speeder.blasts, tips: Speeder.tips }, mine = (S) => S === Speeder;
  Storm.reset = function () { old.reset.call(this); Archers.plot(); };
  Speeder.step = function (dt, c) { old.step.call(this, dt, c); if (mine(this)) Archers.step(dt); };
  Speeder.blasts = function () { if (mine(this)) Archers.draw(); old.blasts.call(this); };
  Speeder.tips = function () { const t = mine(this) && !Game.dead && Archers.on() && !Rear.back(this) && Archers.tips(); return t || old.tips.call(this); };
}
