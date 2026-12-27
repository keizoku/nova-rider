'use strict';
// 小惑星帯。戦闘機で、岩と小さな惑星が散らばる曲がりくねった航路を通り抜け、味方の艦隊をめざす（js/space.js の場面を元にする）
//   航路は、進んだ道のり s で表す線。岩、惑星、トンネルは、その線のまわりに先に並べておき、近い分だけを動かして描く
//   何も押さなければ、機体は航路の先へゆっくり向く。航路の上にも岩があるので、よけるのは自分
const BELT = { cruise: 80, step: 10, see: 950, back: 90, wall: 165, graze: 8, swing: 36, tail: 900 };

// 小さな惑星。山と谷のある球。paint(p, h) は色と材質を返す
const planetoid = (seed, rough, paint, W = 68) => () => {
  const S = new Shape(), U = W * 2, G = [], at = (i, j) => { const a = i / W * Math.PI, b = j / U * Math.PI * 2; return [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; };
  for (let i = 0; i <= W; i++) for (let j = 0; j < U; j++) { const p = at(i, j), h = FBM(p.map((x) => x + seed), 2.4); G.push({ h, p: p.map((x) => x * (1 + (h - 0.5) * rough)), n: [0, 0, 0], q: p }); }
  const id = (i, j) => i * U + j % U, F = []; for (let i = 0; i < W; i++) for (let j = 0; j < U; j++) F.push([id(i, j), id(i + 1, j + 1), id(i + 1, j)], [id(i, j), id(i, j + 1), id(i + 1, j + 1)]);
  for (const f of F) { const [a, b, c] = f.map((k) => G[k].p), n = V.cross(minus(b, a), minus(c, a)), s = V.dot(n, a) < 0 ? -1 : 1; for (const k of f) G[k].n = plus(G[k].n, n, s); }
  for (const g of G) { const [c, m = [0.9, 0, 0]] = paint(g.q, g.h); g.d = [...g.p, ...V.norm(V.len(g.n) > 1e-9 ? g.n : g.q), ...c, ...m]; } for (const f of F) for (const k of f) S.d.push(...G[k].d); return S;
};
Object.assign(BEASTS, {
  p_ice: planetoid(3, 0.10, (p, h) => { const c = Math.abs(FBM(p, 3.3) - 0.5); return [mixc(mixc([0.20, 0.32, 0.44], [0.58, 0.66, 0.72], h * 2 - 0.4), [0.03, 0.16, 0.30], (0.03 - c) * 45), [0.4, 0, 0]]; }),
  p_lava: planetoid(8, 0.13, (p, h) => { const c = Math.abs(FBM(p.map((x) => x + 4), 3.0) - 0.5), k = clamp((0.026 - c) * 45, 0, 1); return [mixc(mixc([0.05, 0.035, 0.035], [0.16, 0.10, 0.08], h * 2 - 0.5), [1, 0.22, 0.03], k), [0.9, 0, k * 1.9]]; }, 110),
  p_moss: planetoid(14, 0.12, (p, h) => h < 0.44 ? [[0.02, 0.12, 0.17], [0.25, 0, 0]] : [mixc([0.05, 0.17, 0.04], [0.28, 0.26, 0.12], (h - 0.44) * 5), [0.9, 0, 0]]),
  p_sand: planetoid(21, 0.07, (p, h) => { const s = FBM([p[0], p[1] * 6, p[2]], 1.8); return [mixc(mixc([0.42, 0.20, 0.09], [0.72, 0.46, 0.22], s * 2 - 0.5), [0.20, 0.08, 0.05], (h - 0.58) * 6)]; }),
  p_violet: planetoid(33, 0.16, (p, h) => { const e = N3(p[0] * 11, p[1] * 11, p[2] * 11) > 0.84 && h > 0.5; return [e ? [0.45, 0.85, 1.0] : mixc([0.10, 0.06, 0.16], [0.34, 0.22, 0.42], h * 2 - 0.5), e ? [0.3, 0, 0.9] : [0.85, 0, 0]]; }),
  // 惑星の輪。小さな岩の集まり
  p_ring() {
    const S = new Shape(), R = makeRng(5); for (let i = 0; i < 1500; i++) { const k = R(), r = k < 0.62 ? 1.45 + R() * 0.32 : 1.88 + R() * 0.24, a = R() * 6.283, s = 0.006 + R() * R() * 0.022, c = [Math.cos(a) * r, (R() - 0.5) * 0.02, Math.sin(a) * r], g = 0.7 + R() * 0.6, C = [0.42 * g, 0.36 * g, 0.29 * g], q = Array.from({ length: 4 }, () => V.norm([R() - 0.5, R() - 0.5, R() - 0.5]).map((x) => x * s)); for (const t of [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]]) { const [x, y, z] = t.map((n) => plus(c, q[n])); let n = V.norm(V.cross(minus(y, x), minus(z, x))); if (V.dot(n, minus(x, c)) < 0) n = n.map((v) => -v); for (const v of [x, y, z]) S.d.push(...v, ...n, ...C, 0.9, 0, 0); } } return S;
  },
  mid0: () => asteroid(1, 3), mid1: () => asteroid(2, 3), mid2: () => asteroid(3, 3), mid3: () => asteroid(4, 3), low0: () => asteroid(1, 2), low1: () => asteroid(2, 2), low2: () => asteroid(3, 2), low3: () => asteroid(4, 2),
  // 航路の目印の浮き。まわりを照らす灯りつき
  buoy() { const S = new Shape(); S.tower(0, 0, [[-1.5, 0.12], [-0.9, 0.55], [-0.2, 0.75], [0.2, 0.75], [0.9, 0.55], [1.5, 0.12]], [0.34, 0.35, 0.36], PAINTED, 12); S.tower(0, 0, [[-0.22, 0.80], [0.22, 0.80]], [0.2, 1.0, 0.55], LAMP(3), 12); S.tube([0, 1.4, 0], [0, 3.2, 0], 0.05, 0.03, STEEL, METAL, 6); return S; },
  flagship: () => BASE_SHAPES.carrier(),
});
const WORLDS = [['p_ice', [0.10, 0.20, 0.32]], ['p_lava', [0.42, 0.11, 0.03]], ['p_moss', [0.08, 0.26, 0.24]], ['p_sand', [0.32, 0.18, 0.08]], ['p_violet', [0.22, 0.12, 0.36]]];

const Belt = {
  __proto__: Space, cruise: BELT.cruise, tense: true, gone: 0, words: { jump: '宙返り', eye: '操縦席', arrive: '小惑星帯へ。' },
  get cockpit() { return Space.cockpit; }, set cockpit(v) { Space.cockpit = v; },
  parts: ['p_ice', 'p_lava', 'p_moss', 'p_sand', 'p_violet', 'p_ring', 'mid0', 'mid1', 'mid2', 'mid3', 'low0', 'low1', 'low2', 'low3', 'buoy', 'flagship'],
  // 部品を作っておく。飛んでいる途中で作ると、画面が一瞬止まる。ハイパー空間を通る間に、1つずつ作る（one）
  make(one) { if (!Render.gl) return; if (!Cosmos.ready) Cosmos.init(); for (const k of this.parts) if (!Object.hasOwn(this.made, k)) { this.made[k] = Cosmos.mesh[k]; if (one) return; } }, made: {},
  reset() { this.make(); this.fresh = true; this.clear = 0; Space.reset.call(this); },
  // 次の面も小惑星帯の時は、新しい航路を最初から
  begin() { if (!this.fresh) { Route.again(this); return; } this.fresh = false; this.queue = []; this.total = this.left = 99; this.plot(); },

  // ---- 航路を作る ----
  plot() {
    const n = Game.wave, R = makeRng(613 + Game.stage * 37 + n * 5), Z = BELT.step, end = this.end = Game.short ? 3000 : 3900 + Math.min(6, n) * 260, N = Math.ceil((end + BELT.tail) / Z), T = [];
    // 大きな曲がり角。右と左へ、最大で約90度。上り下りもつける
    let sum = 0; for (let s = 380; s < end - 420; s += 480 + R() * 220) { const v = 0.65 + R() * 0.9, d = sum > 0.7 ? -1 : sum < -0.7 ? 1 : R() < 0.5 ? -1 : 1; T.push({ s, L: 230 + v * 90, v: v * d }); sum += v * d; }
    const a = R() * 6.28, b = R() * 6.28, yaw = (s) => T.reduce((q, t) => q + t.v * soft(t.s, t.s + t.L, s), 0) + 0.12 * Math.sin(s * 0.008 + a) * soft(0, 300, s), pitch = (s) => (0.24 * Math.sin(s * 0.0042 + b) + 0.10 * Math.sin(s * 0.011 + a)) * soft(80, 400, s) * (1 - soft(end - 500, end - 200, s));
    const C = this.C = [[0, 2000, 0]], D = this.D = []; for (let i = 0; i < N; i++) { const s = (i + 0.5) * Z, d = this.dir(yaw(s), pitch(s)); D.push(d); C.push(plus(C[i], d, Z)); } D.push(D[N - 1]); this.turnsAt = T;
    Object.assign(Player, { p: C[0].slice(), yaw: yaw(0), pitch: 0 }); this.yaw = Player.yaw; this.pitch = 0; this.at = 0; this.off = 0; this.easy = 0; this.seen = 0; this.near4 = 0; this.graze = 0; this.grazeT = 0; this.gT = 0; this.swingT = 0; this.told = {}; this.hint = 0;
    const all = this.all = [], far = (p, i0, w = 40) => { let m = 1e9; for (let i = Math.max(0, i0 - w); i <= Math.min(N, i0 + w); i++) m = Math.min(m, V.len(minus(C[i], p))); return m; }, put = (o, s) => { o.s = s; all.push(o); return o; }, place = (s, ang, d) => { const f = this.frame4(s); return plus(plus(f.p, f.r, Math.cos(ang) * d), f.u, Math.sin(ang) * d); }, stone = (p, r, s) => { const o = this.rock(p); Object.assign(o, { r, hp: Math.ceil(r / 4) + 1, m: Math.floor(R() * 4), a: R() * 6 }); return put(o, s); };
    // 区切りの並び。面によって順番が変わる
    const kinds = ['worlds', 'cave', 'dense', 'smash', 'worlds', 'dense']; const spin = Game.stage % 3; for (let i = 0; i < spin; i++) kinds.push(kinds.shift()); const zone = this.zone = kinds.map((k, i) => ({ k, a: lerp(0.10, 0.93, i / 6) * end, b: lerp(0.10, 0.93, (i + 1) / 6) * end })), at = (s) => zone.find((z) => s >= z.a && s < z.b)?.k || 'open';
    const worlds = [], world = (s, ang, r, gap, ring) => { const w = WORLDS[(worlds.length + Game.stage) % 5], p = place(s, ang, r + gap); if (far(p, Math.round(s / Z), 90) < r + Math.min(26, gap - 1) || worlds.some((o) => V.len(minus(o.p, p)) < (o.R + r) * 1.25)) return; const o = put({ p, planet: true, R: r, r: r / 0.85, hp: 1e9, q: Q.mul([Math.sin(R() * 0.4), 0, 0, 1].map((x, i, L) => x / Math.hypot(...L)), Q.yaw(R() * 6)), w: [0, 0.05 + R() * 0.05, 0], c: [0.4, 0.35, 0.3], kind: w[0], halo: w[1], ring, a: R() * 9, tilt: R() * 6 }, s); worlds.push(o); };
    let side = R() < 0.5 ? 0 : Math.PI; for (const z of zone) if (z.k === 'worlds') for (let s = z.a + 60; s < z.b - 40; s += 170 + R() * 50) { side = Math.PI - side; world(s, side + (R() - 0.5) * 1.3, 46 + R() * 52, 30 + R() * 12, R() < 0.4); }
    for (let s = 500; s < end + 200; s += 520 + R() * 260) world(s, R() * 6.28, 90 + R() * 130, 190 + R() * 160, R() < 0.5);      // 遠くに浮かぶ、少し大きな星
    // トンネル。輪に並んだ大岩の間を抜ける
    const free = 12 + Math.max(0, 7 - n) * 0.8, clear = (p, r, s, gap = free) => far(p, Math.round(s / Z)) > r * 0.9 + gap && !worlds.some((o) => V.len(minus(o.p, p)) < o.R + r + 6);
    for (const z of zone) if (z.k === 'cave') { z.a += 50; z.b -= 60; for (let s = z.a; s < z.b; s += 27) { const turn = R() * 6.28; for (let i = 0; i < 9; i++) { const r = 15 + R() * 5; stone(place(s + (R() - 0.5) * 14, turn + i / 9 * 6.283, 27 + r), r, s).w = [0, 0, 0]; } } }
    // 航路の上の岩。その横には、必ず抜ける所がある
    const block = []; for (let s = 330; s < end - 260; s += Math.max(95, 185 - n * 11) + R() * 60) { const k = at(s), cave = k === 'cave'; if (k === 'smash' || k === 'worlds' && R() < 0.6) continue; const r = cave ? 4 + R() * 2.5 : 8 + R() * Math.min(9, 4 + n), p = place(s, R() * 6.28, cave ? 9 + R() * 4 : R() * 6); if (worlds.some((o) => V.len(minus(o.p, p)) < o.R + r + 34)) continue; const o = stone(p, r, s); block.push(o); if (!cave && R() < 0.12 + n * 0.05) { const f = this.frame4(s), g = R() * 6.28; o.sway = { p: p.slice(), n: plus(f.r.map((x) => x * Math.cos(g)), f.u, Math.sin(g)), A: 26 + R() * 22, w: 0.5 + Math.min(0.5, n * 0.05), f: R() * 6 }; } }
    // まわりの岩
    for (let s = 150; s < end - 150; s += Z) { const k = at(s), m = { open: 0.35, worlds: 0.35, cave: 0, dense: 1.35, smash: 0.7 }[k] * (0.9 + Math.min(0.5, n * 0.06)) * (Game.short || Touch.on ? 0.8 : 1); for (let q = m; q > 0; q--) { if (R() > q) continue; const r = 3 + R() * R() * (k === 'dense' ? 27 : 20), u = R(), p = place(s + R() * Z, R() * 6.283, free + r + u * u * BELT.wall); if (clear(p, r, s) && !block.some((o) => Math.abs(o.s - s) < 60 && V.len(minus(o.p, p)) < o.r + r + 24)) stone(p, r, s); } }
    // ぶつかり合う大岩
    this.pairs = []; for (const z of zone) if (z.k === 'smash') for (let s0 = z.a + 110; s0 < z.b - 60; s0 += 250) { let s = s0, m = -1; for (let q = s0; q < s0 + 130; q += 10) { const v = V.dot(this.frame4(q - 130).f, V.norm(minus(this.frame4(q).p, this.frame4(q - 130).p))); if (v > m) { m = v; s = q; } } const f = this.frame4(s),      // 目の前で見えるように、まっすぐな所を選ぶ
      g = R() * 6.28, n0 = plus(f.r.map((x) => x * Math.cos(g)), f.u, Math.sin(g)), up = V.norm(V.cross(n0, f.f)), r = 22 + R() * 8, c = plus(f.p, up, 34 + R() * 8), L = [-1, 1].map((e) => { const o = stone(plus(c, n0, e * 150), r, s); o.big = true; return o; }); this.pairs.push({ s, c, n: n0, r, L, t: -1 }); }
    all.sort((x, y) => x.s - y.s); this.squads = [0.20, 0.42, 0.63, 0.80].slice(0, Game.short ? 2 : 2 + Math.min(2, n >> 1)).map((k) => k * end); this.rocks = []; this.pickT = 0; this.window4();
  },
  // 道のり s の所の、場所と向き（前 f、右 r、上 u）
  frame4(s) { const Z = BELT.step, k = clamp(s / Z, 0, this.C.length - 1.001), i = Math.floor(k), p = plus(this.C[i], this.D[i], (k - i) * Z), f = this.D[i], r = V.norm(V.cross(f, [0, 1, 0])); return { p, f, r, u: V.cross(r, f) }; },
  // 動かして描く分だけを選ぶ
  window4() { const a = this.at; this.all = this.all.filter((o) => !o.gone && o.s > a - 400); this.rocks = this.all.filter((o) => o.planet ? o.s > a - 200 - o.R && o.s < a + BELT.see * 1.9 : o.s > a - BELT.back && o.s < a + BELT.see); },

  // ---- 進める ----
  step(dt, c) {
    const P = Player, G = Game, A = (a) => Math.atan2(Math.sin(a), Math.cos(a)), Z = BELT.step; this.left = 99;
    // 航路のどこにいるか
    { let b = 0, m = 1e9; const i0 = Math.floor(this.at / Z); for (let i = Math.max(0, i0 - 4); i <= Math.min(this.C.length - 2, i0 + 14); i++) { const l = V.len(minus(P.p, this.C[i])); if (l < m) { m = l; b = i; } } const k = clamp(V.dot(minus(P.p, this.C[b]), this.D[b]), -Z, Z); this.at = clamp(b * Z + k, 0, (this.C.length - 2) * Z); this.off = V.len(minus(P.p, plus(this.C[b], this.D[b], k))); this.gone = Math.max(this.gone, Math.min(this.at, this.end)); }
    // 何も押していない時は、航路の先へ向く。遠くへそれた時は、押していても引きもどす
    this.easy = c.x || c.y ? 0.45 : this.easy - dt; const lost = this.off > BELT.wall, pull = this.clear ? 1.6 : lost ? 2.4 : this.easy > 0 ? 0 : this.six ? 0.5 : 1.25;
    if (pull && !G.dead && !this.looping()) { const g = this.frame4(this.at + 95 + this.off * 0.5).p, w = minus(g, P.p), l = V.len(w), k = 1 - Math.exp(-pull * dt); P.yaw += clamp(A(Math.atan2(-w[0], -w[2]) - P.yaw), -0.9, 0.9) * k; P.pitch += clamp(Math.asin(clamp(w[1] / l, -1, 1)) - P.pitch, -0.7, 0.7) * k; }
    if ((this.pickT -= dt) <= 0) { this.pickT = 0.2; this.window4(); }
    this.swingT -= dt; this.grazeT -= dt; this.gT -= dt; if (this.gT <= 0) this.graze = 0;
    if (this.clear) G.inv = Math.max(G.inv, 1); const was = this.clear; Space.step.call(this, dt, c); if (G.dead || G.scene !== this || was && !this.clear) return;
    for (const e of this.foes) if (V.len(minus(e.p, P.p)) > 620) e.hp = 0;
    this.meet(dt); if (this.squads.length && this.at > this.squads[0] && !this.clear) { this.squads.shift(); const n = G.wave, L = Array(Math.min(4, 2 + (n >> 2))).fill('dart'); if (n > 2) L[0] = 'ace'; this.send(L); }
    for (const z of this.zone) if (!z.told && this.at > z.a - 130) { z.told = true; const s = { cave: '岩のトンネルだ!', smash: '岩がぶつかり合う!!', dense: '岩が密集している!' }[z.k]; if (s) G.sfx(s, 1.15); }
    if (this.at >= this.end && !this.clear) this.arrive4();
  },
  // 艦隊に着いた。追ってきた敵は、味方の艦砲が撃ち落とす
  arrive4() { this.clear = 4.2; for (const e of this.foes) { this.boom(e.p, e.r); this.spark(e.p, 18, 40, C.yellow); e.hp = 0; } this.foes = []; this.tail = this.six = null; this.bolts = []; Game.heal(25); Game.score += 1000; Route.arrive('belt'); },
  // ぶつかり合う大岩。近づくと動きだし、目の前で砕けて、かけらが飛び散る
  meet(dt) {
    const P = Player; for (const m of this.pairs) {
      if (m.done) continue; if (m.t < 0) { if (this.at > m.s - 430) { m.t = 0; m.T = Math.max(2, (m.s - this.at - 115) / Math.max(60, this.speed)); } else continue; }
      m.t += dt; const k = Math.min(1, m.t / m.T), d = lerp(150, m.r * 0.86, k * k * 0.35 + k * 0.65); m.L.forEach((o, i) => { o.p = plus(m.c, m.n, (i ? 1 : -1) * d); }); if (k < 1) continue;
      m.done = true; for (const o of m.L) o.gone = true; this.boom(m.c, m.r * 0.75); this.spark(m.c, 60, 60, [0.5, 0.45, 0.4]); const near = clamp(1.25 - V.len(minus(m.c, P.p)) / 420, 0.2, 1); Sound.explode(near); Sound.burst(0.7 * near, 300, 45, 1.4, 'lowpass'); Game.addShake(0.6 * near); Game.sfx('激突!!', 1.4);
      for (let i = 0; i < 15; i++) { const v = V.norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]), r = 2.2 + Math.random() * 4, o = this.rock(plus(m.c, v, m.r * 0.8)); Object.assign(o, { r, hp: 1, s: m.s, v: v.map((x) => x * (9 + Math.random() * 22)), w: v.map((x) => x * 3) }); this.all.push(o); this.rocks.push(o); }
    }
  },
  // 岩と惑星。ぶつかれば痛いが、すれすれを抜けると得点と、ビームの力になる
  crash(dt) {
    const P = Player, G = Game, t = G.time; for (const r of this.rocks) {
      if (r.gone) continue; Q.integrate(r.q, r.w, dt); if (r.v) r.p = plus(r.p, r.v, dt); if (r.sway) { const s = r.sway; r.p = plus(s.p, s.n, Math.sin(t * s.w + s.f) * s.A); }
      const w = minus(P.p, r.p), l = V.len(w), body = r.planet ? r.R * 1.02 : r.r * 0.85, m = body + 2.2, gap = l - m;
      if (gap < 0) {
        const out = w.map((x) => x / (l || 1)), f = this.dir(), d = V.dot(f, out), hit = G.inv <= 0 && !this.looping(); P.p = plus(r.p, out, m + 0.6); r.hit = true; this.hurt(r.planet ? 16 : r.r < 6 ? 8 : 12, P.p); if (hit) { G.inv = 0.9; this.speed *= 0.55; Sound.thud?.(0.8); this.graze = 0; }
        if (d < 0.1 && !this.looping()) { let g = plus(f, this.frame4(this.at + 40).f, 0.9); g = V.norm(plus(plus(g, out, -V.dot(g, out)), out, 0.25));      // 岩の面にそって、航路の先の方へはじかれる
          this.yaw = P.yaw = Math.atan2(-g[0], -g[2]); this.pitch = P.pitch = clamp(Math.asin(clamp(g[1], -1, 1)), -SPACE.tilt, SPACE.tilt); } if (!r.planet && r.r < 14) r.v = out.map((x) => -x * 16);
      } else if (!r.hit && !this.clear && !G.dead) {
        if (r.planet) { if (gap < BELT.swing) { this.burst = Math.max(this.burst, 0.5); if (!r.sung) { r.sung = true; this.swingT = 2; G.score += 200; Sound.whoosh(1); G.sfx('重力で加速!! +200', 1.25); } } }
        else if (gap < BELT.graze) r.low = Math.min(r.low ?? 99, gap); else if (r.low !== undefined && !r.paid) { r.paid = true; this.gT = 3; this.graze++; const pt = 50 * Math.min(8, this.graze); G.score += pt; this.energy = Math.min(100, this.energy + 15); Sound.burst(0.22, 1400, 260, 0.28); if (this.grazeT <= 0) { this.grazeT = 0.7; G.sfx(this.graze > 1 ? `すれすれ ${this.graze}連続!!` : 'すれすれ!!', 1 + Math.min(0.4, this.graze * 0.05)); } }
      }
      for (const e of this.foes) if (e.hp > 0 && V.len(minus(e.p, r.p)) < (r.planet ? r.R : r.r * 0.8) + e.r * 0.5) { const near = V.len(minus(e.p, P.p)) < 260; this.hit(e, 99, e.p); if (near) G.sfx('敵が岩に激突!!', 1.2); }
    }
    for (const e of this.foes) if (e.hp > 0 && !this.looping() && V.len(minus(e.p, P.p)) < e.r + 2) { this.hurt(15, e.p); this.hit(e, 3, e.p); e.p = plus(e.p, V.norm(minus(e.p, P.p)), 5); }
  },

  // ---- 描く ----
  around(t, eye) {
    const X = Cosmos; for (const r of this.rocks) {
      if (r.gone) continue; const d = V.len(minus(r.p, eye));
      if (r.planet) {
        const k = soft(BELT.see * 1.9, BELT.see * 1.5, r.s - this.at), R = r.R * k; if (k <= 0) continue; X.put(r.kind, r.p, r.q, R, { rock: true, hole: 0.6, seed: r.a, tint: [1.7, 1.7, 1.7], glow: 1 + 0.25 * Math.sin(t * 1.4 + r.a), r: R * 1.2 }); if (r.ring) X.put('p_ring', r.p, Q.mul(Q.yaw(r.tilt), Q.mul([Math.sin(0.22), 0, 0, Math.cos(0.22)], Q.yaw(t * 0.02))), R, { rock: true, seed: r.a, tint: [1.8, 1.7, 1.5], r: R * 2.2 });
        X.light(plus(r.p, V.norm(minus(r.p, eye)), R * 0.4), R * 2.9, r.halo.map((x) => x * 0.55)); continue;
      }
      const grow = soft(BELT.see, BELT.see - 130, r.s - this.at), z = r.r / d, L = z > 0.17 ? 'rock' : z > 0.035 ? 'mid' : 'low'; if (grow > 0) X.put(L + r.m, r.p, r.q, r.k.map((x) => x * r.r * 1.1 * grow), { rock: true, tint: r.c.map((x) => x * 1.7), seed: r.a });
    }
    // 航路の灯り。先へ先へと順に光る
    for (let s = Math.max(1, Math.ceil(this.at / 110)) * 110, i = s / 110; s < Math.min(this.end + 1, this.at + 780); s += 110, i++) { const f = this.frame4(s), on = 0.35 + 2.4 * Math.pow(Math.max(0, Math.sin(t * 4 - i * 0.9)), 6); for (const e of [-1, 1]) { const p = plus(f.p, f.r, e * 21); X.put('buoy', p, [0, 0, 0, 1], 0.9, { r: 3, seed: -1, glow: on }); X.light(p, 2.6 + on * 1.6 + (s - this.at) * 0.006, [0.14, 1.3, 0.55].map((x) => x * (0.4 + on))); } }
    if (this.at > this.end - 1500) this.fleet(t);
  },
  // 出口で待つ艦隊。光の門と、大きな船
  fleet(t) {
    const X = Cosmos, f = this.frame4(this.end), y = Math.atan2(-f.f[0], -f.f[2]), at = (a, b, c) => plus(plus(plus(f.p, f.r, a), f.u, b), f.f, c), cheer = this.clear > 0;
    for (const [a, b, c, s, w] of [[-92, -10, 30, 2.6, 0.25], [118, 22, 90, 3.0, -0.3], [-160, 60, 260, 2.4, 0.3], [40, -84, 300, 2.8, 0.1]]) X.put('flagship', at(a, b + Math.sin(t * 0.3 + a) * 1.2, c), Q.yaw(y + Math.PI + w), s, { seed: 5 + s, r: 60 * s });
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, on = 0.5 + 0.5 * Math.sin(t * 5 - i * 0.9), p = at(Math.cos(a) * 30, Math.sin(a) * 30, 0); X.light(p, 1.6, [0.25, 1.9, 0.9].map((x) => x * (0.5 + on))); X.light(p, 0.22, [1.6, 5, 3], 0, plus(f.r.map((x) => -x * Math.sin(a) * 2.6), f.u, Math.cos(a) * 2.6)); }
    for (let i = 0; i < 3; i++) { const k = (t * 0.10 + i / 3) % 1; fighter(at(lerp(-190, 200, k), 40 + i * 9, 110 + i * 30), this.turnTo(y - Math.PI / 2, 0.05, 0.2), 0.3, 1.2, 2 + i, 1); }
    if (cheer) for (let i = 0; i < 6; i++) { const k = (t * 0.55 + i * 0.31) % 1, h = (m) => ((Math.sin((Math.floor(t * 0.55 + i * 0.31) + i * 13) * 91.7 + m * 37.3) * 43758.5) % 1 + 1) % 1, c = at((h(1) - 0.5) * 220, 30 + h(2) * 70, 260 + h(3) * 120), col = [[7, 3, 1], [1.2, 4, 7], [6, 1.4, 3], [2, 6, 2.4]][Math.floor(h(4) * 4)], g = 1 - Math.pow(1 - k, 3); for (let j = 0; j < 34; j++) { const q = 1 - 2 * (j + 0.5) / 34, u = Math.sqrt(1 - q * q), a = j * 2.4, d = [Math.cos(a) * u, q, Math.sin(a) * u]; X.light(plus(c, d, g * 26), 0.4, col.map((x) => x * (1 - k) * (1 - k)), 0, d.map((x) => x * 1.7 * (1 - k))); } }
  },

  // ---- 画面の数字 ----
  route() { return { id: 'belt', end: this.end, d: this.at, seed: Game.stage, line: () => Array.from({ length: 101 }, (_, i) => { const p = this.frame4(i / 100 * this.end).p; return [p[0], -p[2]]; }), spot: this.frame4(this.end).p }; },
  count() { return `出口へ<b>${Math.max(0, this.end - this.at).toFixed(0)}</b>m`; },
  tips() {
    if (this.off > BELT.wall * 0.8) return '<b>航路をそれている！</b>緑の灯りへもどれ'; if (this.tail) return Space.tips.call(this);
    if (this.tip < 8 && Game.wave < 4) return Touch.on ? '<b>小惑星帯</b>左のスティックで岩をよけ、緑の灯りをたどれ' : '<b>小惑星帯</b>マウスか矢印キーで岩をよけ、緑の灯りをたどれ。Shift で加速';
    if (Game.wave < 4 && this.rocks.some((r) => r.planet && !r.sung && r.s > this.at && r.s < this.at + 260 && r.R < 100)) return '<b>小さな惑星だ</b>すぐそばを飛ぶと、重力で加速する'; return '';
  },
};
GOALS.belt = { name: '味方の艦隊', see: '岩が晴れていく！ 味方の艦隊だ', win: '小惑星帯を抜けた!!', text: '味方の艦隊に合流した', op: ['小惑星帯を抜けた!!', '味方の艦隊に合流した'] };
