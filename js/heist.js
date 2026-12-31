'use strict';
// 列車の終わり。先頭の車両で、秘密の箱（「黒い太陽」の設計図）を奪う
//   取ったとたんに列車が暴走する。先の線路は、高い所へ登ったまま途中で終わっている。直前にそれが見え、仲間の列車が横に並ぶので、跳び移る
//   乗り移ると、暴走列車は横を追いこして坂を登り、線路の端から谷へ飛び出す。仲間の列車は、低い橋で谷を渡り、味方の待つ駅で止まる
//   F.view は、見せ場のカメラ。end は途切れた線路、fall は落ちる列車、home は駅。その間は時間をおそくする
//   隣の線路は js/siding.js の yards と T をそのまま使う。箱を取った時に、まだ見えていない先の道を作りかえる
const gaze = (w) => { const fwd = V.norm(w), right = V.norm(V.cross(fwd, [0, 1, 0])); return { fwd, right, up: V.cross(right, fwd) }; };
const HEIST = { sight: 475, tell: 655, ramp: 200, k: 0.15, ease: 60, late: 215, gorge: 210, st: 520, tail: 190, lead: 70, speed: 1.42, plat: 54 };
Object.assign(BEASTS, {
  // 線路を支える、細い鉄の足。長さは谷底まであり、余りは地面の下にかくれる
  flBent() { const S = new Shape(), H = 98, N = 12, x = (y) => 1.25 + 0.75 * y / H; S.both((s) => { for (const z of [-0.7, 0.7]) S.tube([s * 1.25, -0.4, z], [s * 2.0, -H, z * 1.5], 0.14, 0.19, PACK_RUST, DULL, 8); }); for (let i = 0; i < N; i++) { const a = 0.8 + i * 8, b = a + 8; for (const z of [-0.8, 0.8]) { S.tube([-x(a), -a, z], [x(b), -b, z], 0.07, 0.07, STEEL, DULL, 5); S.tube([x(a), -a, z], [-x(b), -b, z], 0.07, 0.07, STEEL, DULL, 5); } S.box(0, -b, 0, x(b) + 0.1, 0.12, 0.9, PACK_RUST, DULL); } S.box(0, -0.5, 0, 1.6, 0.16, 0.8, GUNMETAL, DULL); return S; },
  // 駅のホーム。1つ12メートル
  stPlat() { const S = new Shape(), L = 6.02; S.box(0, 0.42, 0, 3.6, 0.62, L, [0.30, 0.27, 0.23], [0.85, 0, 0], 1); S.box(0, 1.08, 0, 3.72, 0.07, L, [0.235, 0.205, 0.17], [0.85, 0, 0], 1); S.both((s) => { S.box(s * 3.05, 1.156, 0, 0.10, 0.008, L, [0.50, 0.33, 0.05], [0.7, 0, 0], 1); for (let i = 0; i < 4; i++) S.box(s * 3.62, 0.42, -4.5 + i * 3, 0.04, 0.55, 0.16, [0.20, 0.18, 0.16], [0.9, 0, 0]); }); return S; },
  stLamp() { const S = new Shape(); S.tower(0, 0, [[0, 0.16], [0.12, 0.15], [0.16, 0.08], [3.3, 0.055]], GUNMETAL, METAL, 14); S.path([[0, 3.25, 0], [0, 3.62, 0], [0.3, 3.78, 0], [0.62, 3.66, 0]], [0.05, 0.045, 0.04, 0.035], GUNMETAL, METAL, 10); S.tower(0.62, 0, [[3.40, 0.24], [3.46, 0.23], [3.62, 0.09], [3.68, 0.03]], GUNMETAL, METAL, 18); S.tower(0.62, 0, [[3.24, 0.02], [3.28, 0.10], [3.36, 0.13], [3.42, 0.12]], [1, 0.72, 0.36], LAMP(4), 14); S.box(-0.02, 2.55, 0.35, 0.02, 0.55, 0.28, [0.04, 0.30, 0.17], CLOTH); S.box(-0.02, 2.62, 0.35, 0.024, 0.09, 0.28, [0.62, 0.60, 0.52], CLOTH); S.tube([0, 3.12, 0], [0, 3.12, 0.68], 0.02, 0.02, STEEL, METAL, 6); return S; },
  // 駅の建物。石の土台、しっくいの壁、かわらの屋根、灯のともる窓
  stHouse() {
    const S = new Shape(), W = [0.50, 0.43, 0.34], M = [0.88, 0, 0], B = [0.17, 0.10, 0.055], WD = [0.75, 0, 0], X = 3.4, L = 10, H = 5.2; S.box(0, -1.4, 0, X + 0.2, 2.3, L + 0.2, [0.27, 0.24, 0.21], M, 1); S.box(0, 0.9 + (H - 0.9) / 2, 0, X, (H - 0.9) / 2, L, W, M, 1);
    S.hull([[-L - 0.9], [L + 0.9]].map(([z]) => [[X + 0.9, H - 0.25, z], [X + 0.9, H - 0.05, z], [0, H + 2.3, z], [-X - 0.9, H - 0.05, z], [-X - 0.9, H - 0.25, z]]), [0.26, 0.095, 0.055], M); for (let i = 0; i < 15; i++) S.both((s) => S.tube([s * (X + 0.95), H - 0.02, -L - 0.7 + i * 1.53], [0, H + 2.36, -L - 0.7 + i * 1.53], 0.07, 0.07, [0.20, 0.07, 0.04], M, 6));
    S.both((s) => { for (const z of [-7.8, -4.8, 4.8, 7.8]) { S.box(s * X, 2.9, z, 0.05, 0.95, 0.75, [1.0, 0.62, 0.26], LAMP(1.5)); for (const [y, dz, h, w] of [[3.9, 0, 0.09, 0.95], [1.9, 0, 0.09, 1.0], [2.9, -0.8, 1.0, 0.08], [2.9, 0.8, 1.0, 0.08], [2.9, 0, 0.95, 0.035], [3.1, 0, 0.035, 0.75]]) S.box(s * (X + 0.06), y, z + dz, 0.07, h, w, B, WD); }
      S.box(s * X, 2.25, 0, 0.06, 1.35, 1.5, [1.0, 0.58, 0.22], LAMP(1.0)); for (const z of [-1.55, 0, 1.55]) S.box(s * (X + 0.07), 2.25, z, 0.08, 1.4, 0.09, B, WD); S.box(s * (X + 0.07), 3.68, 0, 0.1, 0.12, 1.7, B, WD); S.box(s * (X + 0.05), 4.45, 0, 0.09, 0.42, 1.9, [0.04, 0.26, 0.15], PAINTED); for (const z of [-1.2, 0, 1.2]) S.box(s * (X + 0.15), 4.45, z, 0.012, 0.2, 0.2, [0.7, 1, 0.8], LAMP(1.6));
      S.hull([[-6], [6]].map(([z]) => [[s * X, 4.0, z], [s * (X + 2.1), 3.55, z], [s * (X + 2.1), 3.65, z], [s * X, 4.12, z]]), [0.22, 0.13, 0.07], WD); for (const z of [-5.6, -2.2, 2.2, 5.6]) S.tube([s * (X + 1.9), 0.9, z], [s * (X + 1.9), 3.6, z], 0.09, 0.08, B, WD, 10); S.box(s * (X + 1.1), 0.98, 0, 1.2, 0.1, 6.2, [0.36, 0.32, 0.27], M, 1); });
    for (const e of [-1, 1]) for (const x of [-1.6, 1.6]) { S.box(x, 2.9, e * L, 0.7, 0.95, 0.05, [1.0, 0.62, 0.26], LAMP(1.5)); for (const [dx, y, w, h] of [[0, 3.9, 0.9, 0.09], [0, 1.9, 0.95, 0.09], [-0.75, 2.9, 0.08, 1.0], [0.75, 2.9, 0.08, 1.0], [0, 2.9, 0.035, 0.95], [0, 3.1, 0.7, 0.035]]) S.box(x + dx, y, e * (L + 0.06), w, h, 0.07, B, WD); }
    S.box(1.5, H + 2.1, 6.2, 0.5, 1.3, 0.5, [0.33, 0.20, 0.14], M); S.box(1.5, H + 3.4, 6.2, 0.6, 0.12, 0.6, [0.24, 0.20, 0.18], M); return S;
  },
  loot() { const S = new Shape(); S.box(0, 0.24, 0, 0.40, 0.22, 0.17, [0.24, 0.25, 0.27], METAL); S.both((s) => { S.box(s * 0.30, 0.24, 0, 0.035, 0.235, 0.185, [0.45, 0.32, 0.09], METAL); S.tube([s * 0.10, 0.46, 0], [s * 0.10, 0.54, 0], 0.017, 0.017, STEEL, METAL, 6); }); S.tube([-0.10, 0.54, 0], [0.10, 0.54, 0], 0.02, 0.02, STEEL, METAL, 6); for (const z of [-1, 1]) { S.box(0, 0.26, z * 0.175, 0.20, 0.03, 0.006, [0.15, 0.8, 1], LAMP(4)); S.disc([[z * 0.172, 0.05], [z * 0.18, 0.05]], [1, 0.45, 0.08], LAMP(3), 14, 0.13, 0); } return S; },
});
// 駅で待つ味方。[姿, 前後, 左右, 手（1 片手、2 両手を上げて跳ねる）]
const WELCOME = [['kai', 1.5, 1.5, 2], ['walk2', -1.2, 0.9, 1], ['kai', 5.2, 0.6, 1], ['walk5', 3.4, 1.6, 2], ['walk4', -4.6, 1.4, 1], ['walk5', -7.4, 0.8, 1], ['kai', -10.5, 1.5, 2], ['walk4', 8.6, 1.3, 1], ['walk2', -14, 1.2, 1], ['walk2', 12.6, 1.5, 2], ['walk5', -18, 1.5, 1], ['kai', -22, 0.9, 1]];
// 出番の前に、人の部品を少しずつ用意する。いっぺんに作ると、画面が止まるため
const Crowd = { left: null, next() { if (!this.left) this.left = [...new Set(WELCOME.map((w) => w[0]))].flatMap((n) => Object.keys(FOLKS).filter((k) => k.startsWith(n) && /^[A-Z]/.test(k.slice(n.length)))); const k = this.left.pop(); if (k && !Cosmos.mesh[k]) Cosmos.add(k, FOLKS[k]()); return !!k; }, put(k, p, q, s, o) { if (!Cosmos.mesh[k]) Cosmos.add(k, FOLKS[k]()); Dune.put(k, p, q, s, o); } };
{ const S = { reset: Rail.reset, siding: Rail.siding, frames: Rail.frames, pace: Rail.pace, band: Rail.band, bounds: Rail.bounds, slip: Rail.slip, reel: Rail.reel, sideTip: Rail.sideTip, drawSide: Rail.drawSide, call: Rail.call, update: Rail.update, hill: Rail.hill, slope: Rail.slope, torn: Rail.torn, viaduct: Rail.viaduct, bridgeTip: Rail.bridgeTip, drawBridge: Rail.drawBridge, things: Gorge.things };
// 駅のまわりには、岩や草を置かない
Gorge.bare = function (d) { return this.rails && this.zones.some((z) => z.kind === 'flee' && Math.abs(d - z.st) < 90); };
Gorge.things = function (k) { const has = this.cells.has(k), L = S.things.call(this, k); if (has || !this.rails) return L; const z = this.zones.find((z) => z.kind === 'flee'); if (!z || Math.abs(k * 16 + 8 - z.st) > HEIST.plat + 40) return L; const F = L.filter((o) => Math.abs(o.d - z.st) > HEIST.plat + 12 || Math.abs(o.u) > 18); this.cells.set(k, F); return F; };
Object.assign(Rail, {
  flee: null, fade: 0,
  reset(keep) { this.flee = null; this.fade = 0; S.reset.call(this, keep); },
  // 箱を取った
  take() {
    const G = Game, d = this.base + this.s; if (this.T) this.part(); G.score += 800; this.gates = this.gates.filter((g) => g.low); this.kegs = []; for (const e of this.foes) if (e.kind === 'bike') e.leave = true; G.addShake(0.7);
    this.flee = { t: 0, z: this.redraw(d), aboard: false, lead: 0, lv: 0, siren: 0.6, step: 0 }; for (const [w, f] of [[0, 660], [110, 880], [220, 1320]]) setTimeout(() => Sound.tone(0.13, f, f, 0.22, 'triangle'), w); setTimeout(() => { Sound.explode(0.6); Sound.clank(); }, 450);
    G.banner('秘密の設計図を奪った!!', 'ブレーキが壊れた！ この列車は、もう止まらない'); for (let i = 0; i < (G.wave > 3 ? 2 : 1); i++) this.add('hawk', { s: this.s + 45 + i * 8, u: i ? -4 : 3, h: 13, hp: 4, r: 1.0, dive: 0 });
  },
  // まだ見えていない先の道を、まっすぐな2本の線路と、落ちた橋に作りかえる
  redraw(d) {
    const T = Gorge.turns, edge = d + HEIST.sight, L = [...Gorge.tuns, ...Gorge.vals.map((v) => [v.a, v.b]), ...this.hills.map((h) => [h.a, h.b]), ...this.yards.map((z) => [z.a, z.b]), ...T.plan.map((b) => [b.s - 25, b.s + b.L + 25])]; let a = edge; for (let n = 0; n < 2; n++) for (const [p, q] of L) if (p < a && q + 20 > a && p < edge) a = q + 20;
    Gorge.tuns = Gorge.tuns.filter((t) => t[0] < edge); Gorge.vals = Gorge.vals.filter((v) => v.a < edge); this.hills = this.hills.filter((h) => h.a < edge); this.yards = this.yards.filter((z) => z.a < edge); T.plan = T.plan.filter((b) => b.s - 25 < edge); Gorge.dives = Gorge.dives.filter((v) => v[0] < a); this.gates = this.gates.filter((g) => g.d < edge);
    a = Math.ceil(a / 6) * 6; const g0 = a + HEIST.tell + 12, st = g0 + HEIST.st, b = Math.ceil((st + HEIST.tail) / 6) * 6, side = Math.random() < 0.5 ? -1 : 1, z = { a, b, g0, st, side, kind: 'flee', step: 9, xa: Gorge.wide(a, side) + 2.4, xb: Gorge.wide(b, side) + 2.4 }; this.yards.push(z);
    z.va = g0 - 26; z.vb = g0 + HEIST.gorge; Gorge.vals.push({ a: z.va, b: z.vb, tilts: [], g0: 1e9, g1: 1e9, told: this.gone0, flee: true }); Gorge.zones.push(z); for (const k of [...Gorge.cells.keys()]) if (k * 16 > d + 440) Gorge.cells.delete(k); return z;
  },
  // 途切れるまで登っていく坂。端から先は、そのまま空へのびる（飛び出す車両の通り道）
  hill(d) { const F = this.flee; return S.hill.call(this, d) + (F && d > F.z.g0 - HEIST.ramp ? HEIST.k * ramp(d - F.z.g0 + HEIST.ramp, HEIST.ease) : 0); },
  slope(d) { return this.flee && this.aside ? 0 : S.slope.call(this, d); },
  torn(d) { const F = this.flee; return F && d > F.z.g0 - 0.1 || S.torn.call(this, d); },
  viaduct(dt) { const F = this.flee; if (F && this.base + this.s > F.z.a) { this.bridge = null; this.slideT = 0; return; } S.viaduct.call(this, dt); },
  bridgeTip() { const F = this.flee; return F && this.base + this.s > F.z.a ? '' : S.bridgeTip.call(this); },
  // 見せ場の間は、時間をおそくする
  update(dt) {
    const V = this.flee?.view; if (V && !Game.dead) { V.t += Math.min(dt, 0.1); if (V.k === 'end' && V.t > 1.7 && !V.cried) { V.cried = true; Game.sfx('線路が、ない!!', 1.9); for (const w of [0, 170, 340]) setTimeout(() => Sound.tone(0.2, 880, 880, 0.12, 'square'), w); Sound.explode(0.4); } if (V.t > V.T) this.flee.view = null; if (V.slow < 1) { input.jumpPressed = input.dashPressed = false; Game.inv = Math.max(Game.inv, 0.3); } dt = Math.min(dt, 0.1) * V.slow; if (!this.flee.view) this.cam = null; } S.update.call(this, dt);
  },
  see(k, T, slow) { this.flee.view = { k, T, slow, t: 0 }; },
  // 見せ場のカメラ
  shot(wide) {
    const F = this.flee, V = F?.view; if (!V || Game.dead) return null; const z = F.z, s = z.side, tall = wide < 0.8, f = clamp(V.t / V.T, 0, 1), at = (d, u, h) => plus(Gorge.at(d, 0), [u, h, 0]); let eye, to, fov = tall ? 84 : 62;
    if (V.k === 'end') { const e = soft(0, 0.62, f), d = lerp(z.g0 - 205, z.g0 - 15, e), g = [Gorge.cx(z.g0), this.line(z.g0 - 0.2), -z.g0], k = soft(0.52, 0.95, f); eye = [Gorge.cx(d) - s * lerp(1.2, 3.2, e), this.line(d) + lerp(4.6, 5.0, e), -d]; to = plus(g, [0, lerp(0.5, -9, k), -lerp(0, 9, k)]); }
    else if (V.k === 'fall') { const L = this.cars[this.cars.length - 1]; eye = at(z.g0 + 62, -s * 30, 15); const p = L.hit || L.p; to = V.to = V.to ? V.to.map((x, i) => lerp(x, p[i], 0.3)) : p.slice(); }
    else { const e = soft(1.6, 5.2, V.t), p = plus(Player.p, [0, 0.2, 0]); eye = at(z.st + lerp(28, 9.5, e), -s * lerp(1.2, 1.9, e), lerp(4.6, 2.65, e)); to = at(z.st - 12, -s * 2.0, 2.4).map((x, i) => lerp(x, lerp(at(z.st + 0.5, s * 1.4, 2.4)[i], p[i], 0.62), e)); }
        return { eye, ...gaze(minus(to, eye)), fov: fov * Math.PI / 180 };
  },
  siding(dt) { if (this.flee) this.flight(dt); else S.siding.call(this, dt); },
  flight(dt) {
    const F = this.flee, G = Game, z = F.z, d = this.base + this.s, loco = this.cars[this.cars.length - 1]; F.t += dt; this.nextGate = 9; if (F.t > 1 && (F.warm = (F.warm || 0) + 1) % 4 === 0) Crowd.next(); let T = this.T;
    if (!F.aboard && !G.dead) { if ((F.siren -= dt) < 0) { F.siren = 1.5; for (const w of [0, 260]) setTimeout(() => Sound.tone(0.12, w ? 620 : 880, w ? 620 : 880, 0.24, 'square'), w); } G.shake = Math.max(G.shake, 0.16); }
    if (Math.random() < dt * 30) for (const s of [-1, 1]) this.spark(this.W0(loco.s + 2 + Math.random() * 11, s * 0.95, 0.3), 2, 9);
    // 直前で、線路が途中で終わっているのが見える
    if (F.step === 0 && z.g0 - d < HEIST.tell && !G.dead) { F.step = 1; for (const e of this.foes) e.leave = true; this.bolts = []; this.see('end', 3.4, 0.06); Sound.tone(0.22, 330, 82, 1.8, 'sawtooth'); Sound.whoosh(1); }
    // 仲間の列車が追いつく
    if (!T && !F.done && F.step && !F.view && d > z.a + 26) { T = this.make(z, 5, 0, 16, { hold: 38, friend: true }); this.move(this.s - 24 - this.tip2()); this.horn(0.9, 370); G.sfx('カイの列車だ!!', 1.5); T.v = 14; }
    if (T) {
      if (this.aside && !this.air && !this.haul && !F.aboard) { F.aboard = true; F.left = d; G.score += 500; G.heal(15); Sound.thud(0.5); G.sfx('跳び移った!!', 1.6); for (const e of this.foes) e.leave = true; }
      const want = F.aboard ? 0 : clamp((T.hold - (T.front - this.s)) * 1.3, -9, 14); T.v = damp(T.v, want, 3, dt); const m = T.v * dt; this.shift(m); if (this.aside && !(this.air && this.leap) && !this.haul && this.fall <= 0) this.s += m;
      if ((T.z1 = (T.z1 || 0) - dt) < 0) { T.z1 = 0.34; Sound.burst(0.08, 700, 220, 0.2, 'lowpass'); Sound.tone(0.07, 120, 60, 0.07); }
      if (!F.aboard && !this.haul && !G.dead && d > z.g0 - HEIST.late) { G.inv = 0; this.grip = null; this.fall = 0; this.hurt(20, Player.p); if (!G.dead) { G.inv = 2; const c = T.cars[1]; this.haul = { t: 0, s: this.s, u: this.u, h: this.h, c: this.near2(this.s) || c, to: T.x }; this.air = true; G.sfx('ワイヤーで飛びつけ!', 1.2); Sound.whoosh(0.8); Sound.tone(0.2, 500, 1600, 0.5, 'sawtooth'); } }
    }
    // 暴走列車は、横を追いこして先へ行く
    if (F.aboard) { F.lv = damp(F.lv, F.lead < HEIST.lead ? 27 : 0, 1.3, dt); const m = F.lv * dt; F.lead += m; this.end += m; for (const c of this.cars) { c.s += m; c.mid += m; for (const b of c.box) b.s += m; } for (const e of this.foes) if (e.car && !e.car.T) e.s += m; }
    if (F.aboard && !F.seen && this.base + loco.s > z.g0 - 34) { F.seen = true; this.see('fall', 4.6, 0.62); }
    for (const c of this.cars) if (c.drop !== undefined) c.drop += dt; else if (this.base + c.mid > z.g0 + 1) { c.drop = 0; Sound.clank(); if (c === loco) { G.sfx('谷へ落ちる!!', 1.6); Sound.tone(0.2, 700, 90, 2.2, 'sawtooth'); if (!F.aboard && !G.dead) { G.hp = 1; G.inv = 0; this.hurt(20, Player.p); } } }
    for (const c of this.cars) if (c.drop > 0 && !c.burst && c.p[1] < Gorge.floor(z.g0 + 60, 0) - BRIDGE.deep + 4) { c.burst = true; c.hit = c.p.slice(); const big = c === loco; this.bang(plus(c.p, [0, 5, 0]), big ? 15 : 8); this.bang(plus(c.p, [3, 12, 3]), big ? 11 : 5); this.spark(c.p, big ? 70 : 24, 26); Sound.explode(big ? 1 : 0.6); G.addShake(big ? 0.9 : 0.35);
      if (big && !F.done && !G.dead) { F.done = true; F.doneT = 0; G.score += 1000; this.foes = this.foes.filter((e) => e.kind !== 'hawk'); setTimeout(() => { if (this.flee === F) G.sfx('間に合った!!', 1.5); }, 900); } }
    // 谷を渡り、味方の駅へ
    if (F.done && !G.dead) {
      F.doneT += dt; const rem = z.st - d; if (F.doneT > 3.5 && !F.near && rem < 260) { F.near = true; G.sfx('味方の駅だ!!', 1.5); this.horn(0.8, 370); }
      if (rem < 230) { this.v = Math.min(this.v, Math.sqrt(2 * 5.2 * Math.max(0, rem)) + 0.12); if (rem > 2 && (F.sq = (F.sq || 0) - dt) < 0 && rem < 120) { F.sq = 0.22; Sound.tone(0.035, 2300 + Math.random() * 200, 2100, 0.3, 'triangle'); Sound.burst(0.09, 3200, 1500, 0.24); if (Math.random() < 0.7) this.spark(this.W(this.s + (Math.random() - 0.3) * 14, this.T ? this.T.x + (Math.random() < 0.5 ? -1 : 1) * 0.8 : 0, 0.3), 3, 5); } }
      if (rem < 62 && !F.home) { F.home = true; this.see('home', 1e9, 1); }
      if (F.home && !this.clear && (rem < 0.4 || this.v < 0.35)) { this.clear = 6.5; this.v = 0; Sound.thud(0.5); Sound.burst(0.5, 5200, 1800, 1.3); Sound.arrive(); G.banner(G.label() + ' 突破!!', `味方の駅に着いた！ 設計図は、もう安全だ ・ 得点 ${G.score}`); }
    }
    this.fade = this.clear ? 1 - soft(0.1, 0.8, this.clear) : 0;
  },
  // 遠くの爆発。列車といっしょには動かない
  bang(p, r) { const n = this.booms.length; this.boom(p, r); for (const b of this.booms.slice(n)) b.still = true; },
  W0(s, u, h) { const c = this.car(s); return plus(c.p, Q.rot(c.q, [u, h, c.mid - s])); },
  // 落ちていく車両
  frames() { S.frames.call(this); if (this.flee) for (const c of this.cars) if (c.hit) c.p = c.hit; else if (c.drop > 0) { const t = c.drop; c.p = plus(c.p, [0, -8.5 * t * t, 0]); c.q = Q.mul(c.q, Space.turnTo(0, -Math.min(1.25, t * t * 0.28), (c.i % 2 ? 1 : -1) * t * 0.16)); } },
  pace() { const F = this.flee; return F ? Math.max(S.pace.call(this), F.done ? 0.95 : HEIST.speed) : S.pace.call(this); },
  band(u) { const T = this.T, w = RAIL.half - 0.2; return this.flee?.aboard && T ? clamp(u, T.x - w, T.x + w) : S.band.call(this, u); },
  bounds() { const b = S.bounds.call(this); if (this.flee && !this.aside) b[0] = this.cars[this.cars.length - 1].s + 0.4; return b; },
  slip() { const F = this.flee; if (F && this.aside && this.T) { const c = this.near2(this.s); this.s = clamp(this.s, c.s + 1.5, c.s + RAIL.len - 1.5); this.u = this.T.x; this.h = c.top; this.vh = 0; this.air = false; this.hurt(8, Player.p); return; } S.slip.call(this); },
  reel(dt) { const w = this.haul; if (w.to === undefined) { S.reel.call(this, dt); return; } const k = Math.min(1, (w.t += dt) / CUT.wire), e = k * k * (3 - 2 * k), at = w.c.s + 6; this.s = lerp(w.s, at, e); this.u = lerp(w.u, w.to, e); this.h = lerp(w.h, w.c.top, e) + Math.sin(k * Math.PI) * 1.6; this.vs = this.vu = this.vh = 0; if (k >= 1) { this.haul = null; this.h = w.c.top; this.air = false; Sound.thud(0.5); } },
  call() { if (!this.flee) S.call.call(this); },
  drawSide(near) {
    S.drawSide.call(this, near); const X = Cosmos, t = Game.time, F = this.flee, loco = this.cars[this.cars.length - 1];
    if (!F && !this.clear && near(loco.p, 120)) Dune.put('loot', this.W0(this.end + 0.6, 0, 4), loco.q, 1.5, { lit: loco.lit ?? 1, glow: 1.4 + Math.sin(t * 6) });
    if (!F) return; const g = Q.yaw(this.yaw); if (!this.cockpit && !Game.dead) Dune.put('loot', plus(Player.p, Q.rot(g, [0, lerp(1.10, 0.62, this.duck), 0.30])), g, 0.72, { lit: this.car(this.s).lit ?? 1, glow: 1.6 });
    // 暴走する機関車の、炎と黒いけむり
    if (near(loco.p, 175)) for (let i = 0; i < 34; i++) { const f = (t * 1.2 + i * 0.381) % 1, p = this.W0(loco.s + 9 - f * 13 + (i % 5) * 0.7, ((i * 0.618) % 1 - 0.5) * 2.2, 4.0 + f * (2.2 + (i % 4) * 0.5)), h = 1 - f; if (near(p, 2.5)) continue; if (i % 2) X.light(p, 0.8 + f * 1.9, [0.045, 0.04, 0.038], 4, null, 0.5 * h * Math.min(1, f * 5), i * 0.17); else X.light(p, 0.35 + 0.4 * h, [2.0 * h, 0.6 * h * h, 0.1 * h * h]); }
    // 仲間の列車の、緑の灯
    if (this.T) for (const c of this.T.cars) for (const s of [-1, 1]) { const p = plus(c.p, Q.rot(c.q, [s * 1.3, c.top + 0.15, 0])); if (near(p, 90)) X.light(p, 0.5, [0.05, 0.9, 0.3].map((x) => x * (0.7 + 0.3 * Math.sin(t * 5)))); }
    for (const c of this.cars) if (c.hit && near(c.hit, 260)) for (let i = 0; i < 8; i++) { const f = (t * 0.3 + i * 0.125) % 1, p = plus(c.hit, [Math.sin(i * 2.4) * 4, 2 + f * 34, Math.cos(i * 2.4) * 4]); X.light(p, 4 + f * 8, [0.10, 0.075, 0.06], 4, null, 0.5 * (1 - f) * Math.min(1, f * 4), i * 0.17); if (i % 2) X.light(plus(c.hit, [Math.sin(i * 3) * 5, 1.5 + f * 5, Math.cos(i * 3) * 5]), 3.2, [1.5 * (1 - f), 0.4 * (1 - f), 0.05]); }
    this.drawEnd(near);
  },
  drawBridge(near) { const F = this.flee; if (F && this.base + this.s > F.z.a) return; const v = Gorge.vals, own = v.filter((x) => !x.flee); Gorge.vals = own; S.drawBridge.call(this, near); Gorge.vals = v; },
  // 途切れた坂、低い橋、味方の駅
  drawEnd(near) {
    const X = Cosmos, t = Game.time, z = this.flee.z, B = BRIDGE, e0 = -Game.cam.eye[2], me = this.base + this.s, lay = (m, A, E, k, name, L, o = {}) => { const w = minus(E, A), p = plus(A, w, 0.5); if (near(p, 330)) Dune.put(name, plus(p, [0, k, 0]), Space.turnTo(Math.atan2(-w[0], -w[2]), Math.atan2(w[1], Math.hypot(w[0], w[2])), 0), [m, 1, V.len(w) / L], { lit: Gorge.lit(plus(p, [0, 0.4, 0])), seed: p[2], ...o }); }, main = (d) => [Gorge.cx(d), this.line(d), -d], bent = (p, h, d) => { if (h > 1.2 && near(p, 330)) Dune.put('flBent', plus(p, [0, -0.6, 0]), Q.yaw(Gorge.yaw(d)), 1, { lit: Gorge.lit(plus(p, [0, -2, 0])), seed: d }); };
    if (z.a > e0 + 420) return; const deep = (d) => Gorge.dip(d, 0) * B.deep;
    // 登っていく坂
    for (let a = z.g0 - HEIST.ramp + 30; a < z.g0 - 0.1; a += B.seg) { lay(1, main(a), main(Math.min(a + B.seg, z.g0 - 0.12)), 0, 'brDeck', B.seg); }
    for (let a = z.g0 - HEIST.ramp + 40; a < z.g0; a += 10) { const p = main(a); bent(p, p[1] - Gorge.floor(a, 0) + deep(a) + 1, a); }
    { const p = main(z.g0 - 0.15), q = Space.turnTo(Gorge.yaw(z.g0), Math.atan(HEIST.k), 0), on = Math.sin(t * 18) > 0; if (near(p, 330)) { Dune.put('brTorn', p, q, 1, { lit: Gorge.lit(p), glow: on ? 3 : 0.5 }); if (on) for (const s of [-1, 1]) X.light(plus(p, Q.rot(q, [s * 2.05, 0.7, 0.4])), 1.3, [2.6, 0.32, 0.1]); } }
    // 仲間の線路の、低い橋
    for (let a = z.va - 5; a < z.vb + 4.9; a += B.seg) lay(0.92, this.sideAt(z, a), this.sideAt(z, a + B.seg), 0, 'brDeck', B.seg); for (let a = z.va + 5; a < z.vb; a += 15) { const h = deep(a); if (h > 2) bent(this.sideAt(z, a), h + 1, a); }
    if (this.flee.view) for (let k = Math.floor((e0 - 180) / 6); k < (e0 + 180) / 6; k++) { const d = k * 6; if (d < z.a || d >= z.b || d >= me - 24 - 5 && d < me + 180 - 5) continue; lay(1, this.sideAt(z, d), this.sideAt(z, d + 6), 0, 'railBed', 6); }
    // 駅
    if (Math.abs(z.st - e0) > 420) return; const N = HEIST.plat, s = z.side, u0 = -s * 0.95, on = (d, u, h) => plus(Gorge.at(d, 0), [u, h, 0]);
    for (let a = z.st - N; a < z.st + N - 0.1; a += 12) { lay(1, on(a, u0, 0), on(a + 12, u0, 0), 0, 'stPlat', 12); const p = on(a + 6, -s * 3.6, 1.12); if (!near(p, 300)) continue; Dune.put('stLamp', p, Q.yaw(s > 0 ? 0 : Math.PI), 1, { lit: Gorge.lit(plus(p, [0, 2, 0])), glow: 1.2 }); X.light(plus(p, [s * 0.62, 3.32, 0]), 1.5, [0.95, 0.58, 0.24]); }
    { const h = on(z.st - 16, -s * 10.4, 0); if (near(h, 320)) Dune.put('stHouse', h, Q.yaw(Gorge.yaw(z.st - 16)), 1, { lit: 1, glow: 1.2 }); }
    // 手をふる味方
    WELCOME.forEach(([n, x, u, w], i) => { const d = z.st + x, p = on(d, s * u, 1.15); if (!near(p, 130)) return; const v = minus(this.T ? this.W(clamp(d - this.base, this.s - 14, this.s + 14), this.T.x, 4) : Player.p, p), y = Math.atan2(-v[0], -v[2]), q = Q.yaw(y), a = t * 6.5 + i * 1.9, hop = w > 1 ? Math.max(0, Math.sin(a * 0.9)) * 0.13 : 0, pel = plus(p, [0, 0.92 + hop, 0]), pt = (v) => plus(pel, Q.rot(q, v)), up = (k) => pt([k * (0.36 + Math.sin(a + k) * 0.17), 0.98, -0.06]), lit = Gorge.lit(plus(p, [0, 1.2, 0]));
      Swinger.figure(n, pel, q, { to: Crowd, size: 1 / VINE.size, R: up(1), L: w > 1 ? up(-1) : pt([-0.24, -0.10, -0.06]), hintR: [0.9, 0.1, 0.3], hintL: w > 1 ? [-0.9, 0.1, 0.3] : [-0.4, 0, 1], legL: [-0.12, -0.86 + hop * 0.5, -0.04], legR: [0.12, -0.86 + hop * 0.5, 0.05], headPitch: 0.22 }, { lit, glow: 1, seed: i }); });
  },
  sideTip() {
    const F = this.flee; if (!F) return S.sideTip.call(this); if (this.clear || this.haul) return ''; const T = this.T, M = Touch.on; if (F.done) return F.near ? '<b>味方の駅だ！</b>みんなが待っている' : '<b>このまま、味方の駅へ行くぞ！</b>設計図をしっかり持っていろ'; if (F.aboard) return '<b>跳び移った！</b>暴走列車は、途切れた線路へ向かっている'; if (F.view) return '<b>線路が途中で終わっている！</b>このままでは、谷へ落ちる';
    if (T && this.fits() && T.front > this.s + 22) return `<b>隣の列車へ跳べ！</b>${M ? `スティックを${T.side > 0 ? '右' : '左'}へ倒して「ジャンプ」` : `${T.side > 0 ? '→' : '←'} を押しながらスペース`}`; return T ? '<b>カイの列車が追いついてくる！</b>並んだら、すぐに跳び移れ' : F.step ? '<b>この先に、線路がない！</b>早く乗りかえないと、谷へ落ちる' : '<b>列車が止まらない！</b>ブレーキがきかない。先のようすに気をつけろ';
  },
}); 
Object.defineProperty(Rail, 'left', { get() { const F = this.flee; return F ? Math.max(0, Math.round((F.aboard ? F.z.st : F.z.g0) - this.base - this.s)) : this.cars.length ? Math.max(0, Math.round(this.end - this.s)) : 0; }, set(v) {} }); }
