'use strict';
// 巨大要塞。Space（js/space.js）の機体、弾、爆発をそのまま使い、飛ぶ場所と敵だけを入れ替える。
//   接近 approach → 溝 trench → 狙い lock → 命中 blow。外したら retry で、溝の終わりの手前へ戻る
//   溝は -Z の方へまっすぐ。要塞の表面が y=0、溝の底が y=-40、炉心の口が z=-this.len
// 要塞の種類ごとの姿と仕掛けは js/forts.js。遠くに見える所から始まり、近づくほど速さが落ちる
const FORT_SET = {
  cruise: 80, boost: 122, wide: 24, deep: 40, rush: 0.3,      // 速さ、溝の半分の幅、深さ、遠くから迫る時の速さ（距離に対する割合）
  yaw: 0.44, pitch: 0.40,                       // 溝の中で向けられる角度
  port: [0, -18], lockFrom: 800, lockTo: 175, lock: 1.15,        // 炉心の口の位置、狙える距離、ロックオンにかかる秒
  cone: 0.085, coneTouch: 0.13,                 // 照準に入ったとみなす角度
  roll: 0.7, rollWait: 1.7,
};
Object.assign(SHIPS, { turret: { hp: 3, r: 4.2, damage: 7, score: 150 } });
KIND_COLOR.turret = [0.5, 0.5, 0.55];

// ---- 形 ----（1 が 12m）
const IRON = [0.15, 0.16, 0.18], IRON2 = [0.10, 0.108, 0.125], RUST = [0.30, 0.075, 0.04], PLATE = [0.6, 0.45, 0], WARM = [1.0, 0.66, 0.30], EMBER = [1.0, 0.20, 0.05];
Shape.prototype.slab = function (x, y, z, a, b, c, col, mat) {
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
    const n = [0, 0, 0]; n[k] = s; const h = [a, b, c], o = [x, y, z], u = (k + 1) % 3, w = (k + 2) % 3;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const p = o.slice(); p[k] += s * h[k]; p[u] += i * h[u]; p[w] += j * h[w]; this.d.push(...p, ...n, ...col, ...mat); }
  }
  return this;
};
Shape.prototype.tower = function (x, z, rings, col, mat = PLATE, seg = 8) { return this.hull(rings.map(([y, w, d]) => Array.from({ length: seg }, (_, i) => { const a = (i + 0.5) / seg * Math.PI * 2; return [x + Math.cos(a) * w, y, z + Math.sin(a) * (d ?? w)]; })), col, mat); };
Object.assign(SHAPES, {
  // 要塞の胴。左右で1つ。長さ 10（120m）
  hulk() { const S = new Shape(); S.both((s) => { S.hull([5, -5].map((z) => [[2, 0], [46, 0], [53, -6], [36, -22], [2, -22]].map(([x, y]) => [s * x, y, z])), IRON, PLATE); for (const y of [-7.5, -9.5, -13]) S.slab(s * (y < -9 ? 48 + (y + 9) * 0.9 : 51.6), y, 0, 0.5, 0.12, 5, WARM, LAMP(0.5)); }); return S; },
  bow() { const S = new Shape(), R = makeRng(8); S.both((s) => { for (let i = 0; i < 90; i++) { const x = 3 + R() * 40, y = -1 - R() * 17; if (R() < 0.5) S.slab(s * x, y, 0.1, 0.3 + R() * 2.4, 0.2 + R() * 1.1, 0.1 + R() * 0.7, R() < 0.2 ? RUST : IRON2, PLATE); else S.slab(s * x, y, 0.2, 0.1 + R() * 0.9, 0.06, 0.06, WARM, LAMP(1.6)); } S.tower(s * 3.4, 0.6, [[-6, 1.2], [0, 1.2], [2.6, 0.7]], IRON2); S.slab(s * 2.12, -1.6, 0.3, 0.07, 1.6, 0.1, EMBER, LAMP(4)); }); return S; },
  ...Object.fromEntries([0, 1, 2].map((v) => ['pit' + v, () => {      // 溝の内側
    const S = new Shape(), R = makeRng(40 + v); S.slab(0, -3.5, 0, 2.05, 0.17, 5, IRON2, PLATE);
    for (let i = 0; i < 4; i++) { const x = -1.3 + i * 0.85 + R() * 0.2, r = 0.05 + R() * 0.08; S.loft([[-5, r, r, -3.24, x], [5, r, r, -3.24, x]], i % 2 ? STEEL : RUST, DULL, 8); }
    for (let i = 0; i < 26; i++) S.slab(-1.9 + R() * 3.8, -3.32 + R() * 0.05, -5 + R() * 10, 0.08 + R() * 0.3, 0.04 + R() * 0.12, 0.1 + R() * 0.5, R() < 0.2 ? RUST : IRON, PLATE);
    S.both((s) => {
      S.slab(s * 1.99, -0.10, 0, 0.09, 0.10, 5, IRON, PLATE); S.slab(s * 1.97, -1.15 - v * 0.12, 0, 0.08, 0.05, 5, IRON2, PLATE); S.slab(s * 1.93, -2.55, 0, 0.12, 0.09, 5, IRON2, PLATE);
      for (let i = 0; i < 62; i++) { const b = 0.05 + R() * R() * 0.5, t = 0.03 + R() * 0.13; S.slab(s * (2 - t * 0.5), -0.25 - b - R() * 2.6, -5 + R() * 10, t, b, 0.06 + R() * R() * 1.1, R() < 0.14 ? RUST : R() < 0.5 ? IRON : IRON2, PLATE); }
      for (let i = 0; i < 5; i++) { const z = -4.6 + i * 2.2 + R() * 0.5; S.slab(s * 1.9, -1.7, z, 0.13, 1.5, 0.09, IRON2, PLATE); }
      for (let i = 0; i < 20; i++) S.slab(s * 1.83, -0.5 - Math.floor(R() * 5) * 0.42, -5 + R() * 10, 0.02, 0.022, 0.05 + R() * 0.22, R() < 0.2 ? [0.4, 0.8, 1.0] : WARM, LAMP(1.7));
      for (const z of [-2.5, 2.5]) { S.slab(s * 1.80, -2.25, z, 0.07, 0.05, 0.42, WARM, LAMP(2.6)); S.slab(s * 1.86, -2.25, z, 0.09, 0.11, 0.5, IRON2, DULL); }      // 作業灯。光は cosmos.js の uPit
    });
    return S;
  }])),
  ...Object.fromEntries([0, 1].map((v) => ['deck' + v, () => {      // 表面の建物
    const S = new Shape(), R = makeRng(70 + v);
    S.both((s) => {
      for (let i = 0; i < 26; i++) S.slab(s * (2.25 + R() * 0.7), 0.08, -5 + R() * 10, 0.08 + R() * 0.22, 0.06 + R() * 0.24, 0.1 + R() * 0.6, R() < 0.2 ? RUST : IRON2, PLATE);
      for (let i = 0; i < 95; i++) { const x = 3.4 + R() * 41, z = -5 + R() * 10, h = 0.08 + R() * R() * R() * 2.6, a = 0.2 + R() * 1.3, c = 0.2 + R() * 1.1; S.slab(s * x, h, z, a, h, c, R() < 0.1 ? RUST : R() < 0.5 ? IRON : IRON2, PLATE); if (h > 0.5) for (let k = 0; k < 4; k++) S.slab(s * x, h * (0.5 + k * 0.4), z + c, a * 0.8, 0.035, 0.03, WARM, LAMP(1.4)); }
      for (let i = 0; i < 22; i++) S.slab(s * (3.2 + R() * 42), 0.05, -5 + R() * 10, R() < 0.5 ? 0.05 : 0.8, 0.05, R() < 0.5 ? 0.9 : 0.05, R() < 0.3 ? EMBER : WARM, LAMP(1.6));
    });
    return S;
  }])),
  gate() {      // 溝の突きあたり。まん中が炉心の口
    const S = new Shape(), R = makeRng(3), y = -1.5; S.slab(0, 0.6, -1.4, 5, 4.2, 1.2, IRON, PLATE); S.slab(0, 5, -1.6, 3.4, 0.6, 1, IRON2, PLATE);
    const ring = (r0, r1, z0, z1, col, mat) => { const at = (r, z) => Array.from({ length: 32 }, (_, i) => { const a = i / 32 * Math.PI * 2; return [Math.cos(a) * r, y + Math.sin(a) * r, z]; }); for (const [a, b] of [[at(r1, z0), at(r1, z1)], [at(r1, z1), at(r0, z1)], [at(r0, z1), at(r0, z0)]]) for (let i = 0; i < 32; i++) { const j = (i + 1) % 32, P = [a[i], b[i], b[j], a[j]], n = V.norm(V.cross(P[1].map((x, k) => x - P[0][k]), P[2].map((x, k) => x - P[0][k]))); for (const k of [0, 1, 2, 0, 2, 3]) S.d.push(...P[k], ...n, ...col, ...mat); } };
    ring(1.05, 1.42, -0.2, 0.55, STEEL, METAL); ring(0.80, 1.02, -0.2, 0.30, RUST, PAINTED); ring(0.62, 0.76, -0.2, 0.12, EMBER, LAMP(3)); S.loft([[-0.25, 0.60, 0.60, y], [-0.12, 0.60, 0.60, y]], [1.0, 0.36, 0.10], LAMP(5), 28);
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); S.slab(c * 1.62, y + s * 1.62, 0.1, 0.12, 0.12, 0.5, IRON2, DULL); }
    S.both((s) => { S.tower(s * 3.4, 0, [[-1, 1.1], [5, 1.0], [7, 0.55], [11, 0.12]], IRON2); for (const h of [1.2, 2.2, 3.2, 4.2]) S.slab(s * 1.3, h, -0.18, 0.9, 0.05, 0.05, WARM, LAMP(1.8)); S.slab(s * 1.80, -1.6, -0.1, 0.05, 1.6, 0.12, EMBER, LAMP(3)); for (let i = 0; i < 24; i++) S.slab(s * (1.5 + R() * 3), 0.2 + R() * 4, -0.15, 0.08 + R() * 0.4, 0.05 + R() * 0.3, 0.05 + R() * 0.2, R() < 0.25 ? RUST : IRON2, PLATE); });
    return S;
  },
  crown() {      // 奥にそびえる、王冠のような塔
    const S = new Shape(), R = makeRng(12);
    for (let i = 0; i < 9; i++) { const k = (i - 4) / 4, x = k * 34, z = -34 + k * k * 16, h = 46 - Math.abs(k) * 20 + (i % 2) * 6, w = 4.2 - Math.abs(k) * 1.2; S.tower(x, z, [[-1, w * 1.5], [h * 0.12, w * 1.25], [h * 0.14, w], [h * 0.55, w * 0.72], [h * 0.58, w * 0.95], [h * 0.63, w * 0.9], [h * 0.66, w * 0.5], [h, 0.12]], i % 2 ? IRON : IRON2); for (let j = 0; j < 9; j++) S.tower(x, z, [[h * (0.18 + j * 0.04), w * 1.0 - j * 0.02], [h * (0.18 + j * 0.04) + 0.10, w * 1.0 - j * 0.02]], WARM, LAMP(1.1)); S.tower(x, z, [[h * 0.60, w * 0.97], [h * 0.612, w * 0.97]], EMBER, LAMP(3)); }
    S.tower(0, -18, [[-1, 15, 9], [2.5, 14, 8], [6, 10, 6], [8, 5, 3.5], [8.6, 2, 1.5]], IRON, PLATE, 16); for (const y of [1.6, 3.4, 5]) S.tower(0, -18, [[y, 14.6 - y * 0.85 + 0.3, 8.8 - y * 0.42], [y + 0.12, 14.6 - y * 0.85 + 0.3, 8.8 - y * 0.42]], WARM, LAMP(1.2), 16);
    return S;
  },
  bar() { const S = new Shape(), R = makeRng(4); S.slab(0, 0, 0, 2, 0.2, 0.24, IRON, PLATE); for (const y of [-0.17, 0.17]) S.slab(0, y, 0.25, 2, 0.022, 0.02, [1.0, 0.5, 0.08], LAMP(3.5)); for (let i = 0; i < 14; i++) S.slab(-1.9 + R() * 3.8, (R() - 0.5) * 0.3, 0.24, 0.05 + R() * 0.2, 0.05, 0.06, R() < 0.4 ? RUST : IRON2, PLATE); return S; },
  post() { const S = new Shape(); S.slab(0, 0, 0, 0.22, 1.7, 0.24, IRON, PLATE); for (const x of [-0.19, 0.19]) S.slab(x, 0, 0.25, 0.022, 1.7, 0.02, [1.0, 0.5, 0.08], LAMP(3.5)); for (let i = 0; i < 6; i++) S.slab(0, -1.4 + i * 0.56, 0.02, 0.27, 0.06, 0.27, i % 2 ? RUST : IRON2, PLATE); return S; },
  door() { const S = new Shape(); S.slab(0, 0, 0, 1, 1.7, 0.16, IRON, PLATE); for (const x of [-0.95, 0.95]) S.slab(x, 0, 0.17, 0.03, 1.66, 0.02, [1.0, 0.5, 0.08], LAMP(3.5)); for (let i = 0; i < 4; i++) { S.slab(0, -1.25 + i * 0.83, 0.17, 0.8, 0.30, 0.05, IRON2, PLATE); S.slab(0, -1.25 + i * 0.83, 0.23, 0.6, 0.03, 0.02, EMBER, LAMP(2)); } return S; },
  turretBase() { const S = new Shape(); S.tower(0, 0, [[-1, 3.0], [0.4, 2.7], [0.9, 2.0], [1.4, 1.9]], IRON, PLATE, 10); S.tower(0, 0, [[0.95, 2.08], [1.12, 2.08]], EMBER, LAMP(3), 10); return S; },
  turretGun() { const S = new Shape(); S.loft([[-1.5, 0.8, 0.7], [-1.0, 1.4, 1.1], [1.0, 1.5, 1.2], [1.6, 0.9, 0.8]], [0.24, 0.25, 0.28], PLATE, 12, 4); S.both((s) => { S.loft([[-5.4, 0.20, 0.20, 0.1, s * 0.6], [-1.2, 0.26, 0.26, 0.1, s * 0.6]], STEEL, METAL, 10); }); S.box(0, 0.5, -1.35, 0.4, 0.12, 0.1, EMBER, LAMP(4)); return S; },
  missile() { const S = new Shape(); S.loft([[-1.6, 0.02, 0.02], [-1.2, 0.14, 0.14], [-0.7, 0.18, 0.18], [1.1, 0.18, 0.18], [1.3, 0.13, 0.13]], PAINT, PAINTED, 14); S.box(0, 0, 0.9, 0.5, 0.03, 0.3, RED, PAINTED); S.box(0, 0, 0.9, 0.03, 0.5, 0.3, RED, PAINTED); return S; },
});

const Fortress = {
  __proto__: Space,
  words: { jump: '回転', eye: '操縦席', arrive: '' }, far: 34000, K: null, rush: 0, get near() { return Player.p[2] > 700 || this.cut ? 3 : 0.8; }, boxes: [], shots: [], phase: 'approach', tense: true, fade: 0,
  get cockpit() { return Space.cockpit; }, set cockpit(v) { Space.cockpit = v; },
  looping: () => false,
  get hard() { return 1 + Math.floor((Game.wave - 1) / 2); },      // 難しさ。いろいろな要塞を見てまわれるように、2つごとに上がる
  rolling() { return this.rollT >= 0; },

  reset() {
    Space.reset.call(this); const n = this.hard, F = FORT_SET;
    this.K = FortTurn.take(); this.rush = 0; this.rocks = []; this.len = Game.short ? 3000 : 3000 + Math.min(1600, n * 300); this.boxes = []; this.shots = []; this.phase = 'approach'; this.t = 0; this.lock = 0; this.ammo = 2; this.rollT = -9; this.spinR = 0; this.pull = false; this.fade = 0; this.gone = this.told = this.over = this.cut = false; this.white = 0; this.wallT = 0; this.wave1 = 3; this.beep = 0; this.speed = F.cruise;
    const K = this.K, low = !!(K.round || K.open); Player.p = [0, low ? K.start * 0.09 : 900, K.start]; Player.pitch = this.pitch = -0.1; Player.v = [0, 0, -F.cruise];
    this.build(n); if (Game.hp > 0) Game.heal(30);      // 突入の前に、少し修理
  },
  begin() { this.queue = []; this.total = this.left = 0; },
  // 梁、柱、壁と、砲台を並べる。終わりの方は、狙いをつけるために空けておく
  build(n) {
    const F = FORT_SET, K = this.K, R = Math.random, step = Math.max(105, 165 - n * 9), last = this.len - 880; let was = '';
    for (let d = 330; d < last; d += step * (0.85 + R() * 0.35)) {
      const add = (kind, x, y, h, o = {}) => this.boxes.push({ kind, p: [x, y, -d + (o.dz || 0)], h, x0: x, y0: y, move: 0, seed: R() * 6, a: (o.turn || 0) + (o.w ? d * 0.013 : 0), ...o });
      was = K.place(n, d, add, R, was);
    }
    for (let d = 200; d < this.len - (K.hall ? HALL + 60 : 120); d += Math.max(105, 170 - n * 7) * (K.round ? 1.25 : K.open ? 1.7 : 1.1) * (0.7 + R() * 0.6)) {
      const s = R() < 0.5 ? -1 : 1, floor = !K.open && R() < 0.45, hp = SHIPS.turret.hp + Math.floor(n / 3);
      this.foes.push({ kind: 'turret', r: SHIPS.turret.r, hp, max: hp, p: K.round ? [...onTube(R), -d] : floor ? [s * (8 + R() * 9), -37.5, -d] : [s * 29.5, 1.6, -d], f: [0, 0, 1], roll: 0, cool: 0.5 + R(), shots: 0, flash: 0, seed: R() * 9, t: 0, state: 'gun' });
    }
  },
  // 点 (x, y) が、しかけ b にふれているか。px, py は当たりを広げる幅。羽根や岩の牙は、まん中を軸に回っている
  touch(b, x, y, px = 0, py = 0) {
    if (b.kind === 'laser' && !b.on) return false;
    if (b.a === undefined || (!b.w && !b.oy)) return Math.abs(x - b.p[0]) < b.h[0] + px && Math.abs(y - b.p[1]) < b.h[1] + py;
    const c = Math.cos(b.a), s = Math.sin(b.a), u = x - b.p[0], v = y - b.p[1], m = Math.min(px, 2.2); return Math.abs(u * c + v * s) < b.h[0] + m && Math.abs(-u * s + v * c - (b.oy || 0)) < b.h[1] + m;
  },
  // しかけを動かす
  stir(b, dt) {
    const t = Game.time; if (b.w) b.a += b.w * dt;
    if (b.kind === 'laser') { b.on = b.pulse === undefined || (t * 0.55 + b.pulse + b.seed * 0) % 1 < 0.5; if (b.rise) b.p[1] = b.y0 + Math.sin(t * 1.1 + b.seed) * b.rise; }
    else if (b.move) b.p[0] = b.kind === 'door' ? Math.sin(t * 0.8 + b.seed) * 12 : b.kind === 'rock' ? b.x0 + Math.sin(t * 0.7 + b.seed) * b.move : b.x0 * 0.4 + Math.sin(t * 0.9 + b.seed) * b.move;
  },
  // 丸い穴の半径。奥の炉心の間では、広くなる
  bore(z) { return this.K.round + (this.K.hall && this.phase !== 'flee' ? clamp((-this.len + HALL - 12 - z) * 1.5, 0, 205) : 0); },

  // スペース：ふだんは回転して弾をはじく。炉心を狙える所では、ミサイル
  somersault() {
    if (Game.dead || this.phase === 'blow' || this.pull) return;
    if (this.phase === 'lock') { this.launch(); return; }
    if (this.loopCool > 0) return;
    this.rollT = 0; this.rollS = this.spin > 0.05 ? 1 : this.spin < -0.05 ? -1 : Math.random() < 0.5 ? 1 : -1; this.loopCool = FORT_SET.roll + FORT_SET.rollWait; Sound.whoosh(1);
    for (const e of this.foes) if (e.state === 'chase') { e.state = 'pass'; e.t = 0; }
  },
  goal() { const [x, y] = FORT_SET.port; return [x, y, -this.len]; },
  launch() {
    if (this.ammo <= 0 || this.shots.length) return;
    const sure = this.lock >= 1; this.ammo--; const d = this.dir(Player.yaw, Player.pitch), P = Player.p;
    this.shots.push({ p: [P[0], P[1] - 1.2, P[2] - 3], v: d.map((x) => x * 150), dir: d, sure, t: 0 }); Sound.missile(); Game.addShake(0.4); Game.sfx(sure ? 'ミサイル発射!!' : '狙いが甘い!', 1.2);
  },

  step(dt, c) {
    const P = Player, F = FORT_SET, G = Game; G.time += dt; this.t += dt; this.tip += dt;
    this.tense = this.phase !== 'blow'; if (this.t > 1.5) FortTurn.fly();
    this.rollT = this.rollT >= 0 ? this.rollT + dt : -9; if (this.rollT > F.roll) this.rollT = -9; this.loopCool -= dt; this.burst -= dt; this.wallT -= dt; this.comboT -= dt;
    if (this.phase === 'blow') { this.blow(dt); this.sweep(dt); return; }
    const z = P.p[2], free = clamp((z - 40) / 420, 0, 1);      // 1 は要塞の外、0 は溝の中
    // 向き。溝の中では前だけ。手を離すと、まっすぐに戻る
    P.yaw -= c.x * SPACE.yaw * 0.9 * dt; P.pitch += c.y * SPACE.pitch * 0.9 * dt; if (!c.x) P.yaw = damp(P.yaw, 0, 1.1, dt); if (!c.y) P.pitch = damp(P.pitch, 0, 1.1, dt);
    P.yaw = clamp(P.yaw, -F.yaw, F.yaw); P.pitch = clamp(P.pitch, -F.pitch, F.pitch);
    const wy = this.pull ? 0 : P.yaw, wp = this.pull ? 1.0 : P.pitch - (this.K.round || this.K.open ? 0 : free * (z > 900 ? 0.12 : 0.2)), dy = (wy - this.yaw) * (1 - Math.exp(-7 * dt)); this.yaw += dy; this.pitch = damp(this.pitch, wp, this.pull ? 3.2 : 7, dt);
    this.spin = damp(this.spin, dy / dt, 8, dt); this.roll = damp(this.roll, clamp(this.yaw * 1.1 + this.spin * 0.45, -1.1, 1.1), 6, dt);
    const fast = (c.boost || this.burst > 0) && !G.dead; this.fast = fast; this.speed = damp(this.speed, (fast ? F.boost : F.cruise) + (this.phase === 'flee' ? 26 : 0), fast ? 3.5 : 1.8, dt); this.open = damp(this.open, fast || G.dead ? 0 : 1, 5, dt);
    const f = this.dir(); this.rush = G.dead ? 0 : Math.max(0, z - 450) * F.rush; P.v = f.map((x) => x * (this.speed + this.rush)); for (let i = 0; i < 3; i++) { P.p[i] += P.v[i] * dt; if (this.cam) this.cam.p[i] += f[i] * this.rush * dt; }
    this.walls(free, dt);
    // 撃つ
    this.aim(); this.cool -= dt; this.energy = Math.min(100, this.energy + (c.fire ? SPACE.cool * 0.35 : SPACE.regen) * dt);
    if (c.fire && this.cool <= 0 && !G.dead && !this.pull) { if (this.energy > SPACE.heat) { this.speed += this.rush; this.shoot(); this.speed -= this.rush; } else { this.cool = 0.5; Sound.empty(); } }
    for (const b of this.boxes) this.stir(b, dt);
    for (const e of this.foes) this.think(e, dt);
    this.fly(dt); this.sweep(dt); this.boxes = this.boxes.filter((b) => !b.gone && b.p[2] < P.p[2] + 90);
    for (const e of this.foes) if (e.hp > 0 && (e.kind === 'turret' ? e.p[2] > P.p[2] + 60 : e.state === 'leave' && e.t > 3)) e.hp = -1;
    this.foes = this.foes.filter((e) => e.hp > 0);
    if (G.dead) { if (Math.random() < dt * 14) this.boom(P.p.map((x) => x + (Math.random() - 0.5) * 6), 3); return; }
    this.missiles(dt); if (this.phase === 'blow') return;
    // 進みぐあい
    const left = P.p[2] + this.len; if (this.phase === 'flee') { this.escape(dt, left); return; }
    if (this.phase === 'approach' && P.p[2] < 0) { this.phase = 'trench'; Sound.whoosh(1); }
    if (this.phase === 'trench') {
      if ((this.wave1 -= dt) <= 0 && left > F.lockFrom + 250) { this.wave1 = Math.max(6.5, 11 - this.hard * 0.7) + Math.random() * 3; this.squadron(); }
      if (left < F.lockFrom) { this.phase = 'lock'; this.lock = 0; this.ammo = 2; Sound.siren(); G.banner('炉心を狙え!!', Touch.on ? '赤い枠を照準に入れ続け、「ミサイル」' : '赤い枠を照準に入れ続け、スペースでミサイル'); }
    }
    if (this.phase === 'lock' && !this.pull) {
      const g = this.goal().map((x, i) => x - P.p[i]), a = Math.acos(clamp(V.dot(V.norm(g), this.dir(P.yaw, P.pitch)), -1, 1)), on = a < (Touch.on ? F.coneTouch : F.cone), was = this.lock;
      this.lock = clamp(this.lock + (on ? dt / F.lock : -dt * 0.5), 0, 1); this.off = a;
      if (was < 1 && this.lock >= 1) Sound.tone(0.2, 1700, 1700, 0.45, 'square'); else if (on && this.lock < 1 && (this.beep -= dt) <= 0) { this.beep = 0.2 - this.lock * 0.12; Sound.tone(0.12, 1100, 1100, 0.06, 'square'); }
      if (left < F.lockTo) { this.pull = true; this.pullT = 0; if (!this.shots.length) { Sound.whoosh(1); G.sfx('上昇!!', 1.3); } }
    }
    if (this.pull) { this.pullT += dt; this.fade = this.shots.length ? 0 : clamp((this.pullT - 0.9) / 0.5, 0, 1); if (!this.shots.length && this.pullT > 1.5) this.retry(); } else this.fade = Math.max(0, this.fade - dt * 1.6);
    this.tail = this.foes.find((e) => e.state === 'chase') || null; this.alarm -= dt; if (this.tail && this.alarm <= 0) { this.alarm = 0.9; Sound.tone(0.16, 1250, 820, 0.12, 'square'); }
  },
  // 火花と爆発の時間を進める
  sweep(dt) {
    for (const b of this.bits) { b.t += dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; } this.bits = this.bits.filter((b) => b.t < b.life).slice(-420);
    for (const b of this.booms) b.t += dt; this.booms = this.booms.filter((b) => b.t < b.life);
  },
  // 壁、底、梁との当たり。外では、溝の入口へゆるやかに寄せる
  walls(free, dt) {
    const P = Player, F = FORT_SET, p = P.p, out = p[2] > 40, K = this.K, away = Math.max(0, p[2] - 460), x = lerp(F.wide - 4.3, 150, free) + away * 0.3, lo = out ? 14 + free * 130 : -F.deep + 3.2, hi = lerp(-3.5, 300, clamp((p[2] + 130) / 700, 0, 1)) + away * 0.25;
    if (this.pull) return;
    if (K.round || K.open && out) { this.funnel(out, dt); this.bump(p); return; }
    if (out) { const k = 1 - Math.exp(-3 * dt); p[0] += (clamp(p[0], -x, x) - p[0]) * k; p[1] += (clamp(p[1], lo, hi) - p[1]) * k; return; }
    if (p[1] > hi) p[1] = damp(p[1], hi, 5, dt); if (K.open && p[1] < lo) p[1] = damp(p[1], lo, 7, dt);                                                                // 溝の上へは出られない
    const side = Math.abs(p[0]) > x, low = p[1] < lo && !K.open;
    if (side || low) {
      if (side) { const s = Math.sign(p[0]); p[0] = s * x; P.yaw = s * Math.max(0.10, Math.abs(P.yaw) * 0.3); this.yaw = s * 0.06; } if (low) { p[1] = lo; P.pitch = Math.max(P.pitch, 0.1); this.pitch = Math.max(this.pitch, 0.04); }
      if (this.wallT <= 0) { this.wallT = 0.55; this.hurt(6, [p[0] + (side ? Math.sign(p[0]) * 4 : 0), p[1] - (low ? 1.5 : 0), p[2] - 4], true); Sound.clank(); this.speed *= 0.86; }
    }
    this.bump(p);
  },
  // 丸い穴。入口の外では、じょうごのように中心へ寄せる
  funnel(out, dt) {
    const P = Player, p = P.p, r = out ? 17 + (p[2] - 40) * 0.14 : this.bore(p[2]) - 4.6, x = p[0], y = p[1] + 20, l = Math.hypot(x, y); if (l <= r) return;
    if (out) { const k = 1 - Math.exp(-4 * dt), q = lerp(1, r / l, k); p[0] = x * q; p[1] = -20 + y * q; return; }
    p[0] = x / l * r; p[1] = -20 + y / l * r; const nx = x / l, ny = y / l; if (-Math.sin(P.yaw) * nx > -0.1) P.yaw = this.yaw = nx * 0.12; if (Math.sin(P.pitch) * ny > -0.1) P.pitch = this.pitch = -ny * 0.12;
    if (this.wallT <= 0) { this.wallT = 0.55; this.hurt(6, [p[0] + nx * 4, p[1] + ny * 2, p[2] - 4], true); Sound.clank(); this.speed *= 0.86; }
  },
  bump(p) {
    for (const b of this.boxes) if (!b.gone && Math.abs(p[2] - b.p[2]) < b.h[2] + 2.5 && this.touch(b, p[0], p[1], 3.0, 0.9)) {      // 突き破る。光線は素通しで、痛い
      if (b.kind === 'laser') { if (this.wallT <= 0) { this.wallT = 0.7; Game.inv = 0; this.hurt(12, p, true); this.spark(p, 20, 40, C.vermilion); Game.addShake(0.5); } continue; }
      b.gone = true; Game.inv = 0; this.hurt(18, p, true); this.speed *= 0.6; const q = [p[0], p[1], b.p[2] - 8]; this.boom(q, 5); this.spark(q, 30, 40, C.yellow); Sound.explode(0.8); Game.addShake(0.8);
    }
  },
  hurt(d, at, hard) { if (this.phase === 'blow' || this.pull) return; if (!hard && this.rolling()) { Sound.clank(); this.spark(at, 6, 26, C.yellow); return; } Space.hurt.call(this, d, at); },
  fly(dt) {
    const F = FORT_SET;
    for (const b of this.bolts) { const p = b.p; if (b.t > b.life || p[2] > 0) continue; if ((this.K.round ? Math.hypot(p[0], p[1] + 20) > this.bore(p[2]) + 1 : Math.abs(p[0]) > F.wide && p[1] < 0 || p[1] < -F.deep && !this.K.open) || p[2] < -this.len || this.boxes.some((o) => o.kind !== 'laser' && Math.abs(p[2] - o.p[2]) < o.h[2] + 4 && this.touch(o, p[0], p[1]) && (this.chip(o, b), true))) { if (b.mine) this.spark(p, 3, 14, C.yellow); b.t = 99; } }
    Space.fly.call(this, dt);
  },

  // 岩は、撃ち続けると砕ける
  chip(o, b) { if (o.kind !== 'rock' || !b.mine || o.gone || --o.hp > 0) return; o.gone = true; this.boom(o.p, o.r * 0.9); this.spark(o.p, 22, 36, C.yellow); Sound.explode(0.5); Game.score += 50; },

  // ---- 敵 ----
  squadron() {      // 後ろから2機、ときどき前からも
    const n = this.hard, R = Math.random, front = R() < 0.4, hp = SHIPS.dart.hp + Math.floor(n / 4);
    for (let i = 0; i < (n > 4 ? 3 : 2); i++) { const kind = n > 1 && i === 0 ? 'ace' : 'dart'; this.foes.push({ kind, r: SHIPS[kind].r, hp: hp + (kind === 'ace' ? 2 : 0), max: hp, p: [0, 0, 0], o: [(i - 0.5) * 16, -14 - R() * 14, front ? -520 - i * 40 : 130 + i * 22], f: [0, 0, front ? 1 : -1], roll: 0, state: front ? 'front' : 'chase', t: 0, cool: 1.6 + R(), shots: 0, flash: 0, seed: R() * 9, sp: 0 }); }
    Game.sfx(front ? '前から敵機' : '後ろから敵機', 1); Sound.tone(0.12, 220, 440, 0.35, 'sawtooth');
  },
  think(e, dt) {
    const P = Player, n = this.hard, R = Math.random; e.t += dt; e.cool -= dt; e.flash -= dt;
    if (e.kind === 'turret') {
      const w = P.p.map((x, i) => x - e.p[i] - (i === 1 ? 2 : 0)), l = V.len(w); e.f = V.norm(e.f.map((x, i) => lerp(x, w[i] / l, Math.min(1, dt * 5)))); e.sp = 0;
      if (e.cool <= 0 && w[2] > 30 && l < 380 && !Game.dead && !this.pull && this.sees(e.p)) this.gun(e, [e.p[0] + e.f[0] * 5, e.p[1] + 2 + e.f[1] * 5, e.p[2] + e.f[2] * 5], l, 7, ++e.shots % 3 ? 0.2 : Math.max(1.2, 2.5 - n * 0.14) + R());
      return;
    }
    const o = e.o, was = e.p[0]; let vz = -this.speed;
    if (e.state === 'chase') { o[2] = damp(o[2], 46 + (e.seed % 1) * 12, 1.4, dt); if (e.t > 10) { e.state = 'pass'; e.t = 0; } }
    else if (e.state === 'pass') { o[2] = Math.max(-125, o[2] - 85 * dt); if (e.t > 9) { e.state = 'leave'; e.t = 0; } }
    else if (e.state === 'front') { o[2] += (this.speed + 45) * dt; vz = 45; if (o[2] > 40) e.hp = -1; }
    else o[1] += 45 * dt;
    if (this.pull && e.state !== 'leave') { e.state = 'leave'; e.t = 0; }
    let tx = Math.sin(e.t * 0.9 + e.seed) * 13, ty = -19 + Math.sin(e.t * 0.7 + e.seed * 2) * 9, hurry = 1.6; const zc = P.p[2] + o[2];
    for (const b of this.boxes) { const d = (zc - b.p[2]) * (e.f[2] < 0 ? 1 : -1); if (d < -4 || d > 95 || !['bar', 'post', 'door', 'rock'].includes(b.kind)) continue; hurry = 3; if (b.kind === 'bar') { if (Math.abs(ty - b.p[1]) < 8) ty = b.p[1] > -20 ? b.p[1] - 10 : b.p[1] + 10; } else if (Math.abs(tx - b.p[0]) < b.h[0] + 6) tx = b.p[0] > 0 ? b.p[0] - b.h[0] - 7 : b.p[0] + b.h[0] + 7; }
    if (e.state !== 'leave') { const m = this.K.round ? 5 : 0; o[0] = damp(o[0], clamp(tx, -18 + m, 18 - m), hurry, dt); o[1] = damp(o[1], clamp(ty, -35 + m, -5 - m * 0.6), hurry, dt); }
    e.p = [o[0], o[1], zc]; e.sp = Math.abs(vz); e.roll = damp(e.roll, clamp(-(e.p[0] - was) / dt * 0.05 * -e.f[2], -1, 1), 5, dt);
    for (const b of this.boxes) if (e.state !== 'leave' && ['bar', 'post', 'door', 'rock'].includes(b.kind) && Math.abs(e.p[2] - b.p[2]) < b.h[2] + 1 && Math.abs(e.p[0] - b.p[0]) < b.h[0] + 1 && Math.abs(e.p[1] - b.p[1]) < b.h[1] + 0.5) { Game.sfx('激突!', 1); this.hit(e, 99, e.p); return; }
    const w = P.p.map((x, i) => x - e.p[i]), l = V.len(w);
    if (e.cool <= 0 && !Game.dead && !this.pull && l < 330 && (e.state === 'chase' || e.state === 'front') && l > 25) this.gun(e, e.p.map((x, i) => x + e.f[i] * 5), l, e.state === 'chase' ? 6 : 8, ++e.shots % 3 ? 0.2 : Math.max(1.3, 2.4 - n * 0.12) + R());
    if (l < e.r + 2) { this.hurt(12, e.p); this.hit(e, 99, e.p); }
  },
  // 梁の向こうは見えない
  sees(p) { const P = Player.p; return !this.boxes.some((b) => { const k = (b.p[2] - p[2]) / (P[2] - p[2]); return k > 0 && k < 1 && b.kind !== 'laser' && this.touch(b, lerp(p[0], P[0], k), lerp(p[1], P[1], k)); }); },
  gun(e, from, l, miss, wait) {
    const P = Player, v = e.state === 'chase' ? 190 : 150, t = l / (v + (e.state === 'chase' ? -20 : 60)), m = Math.max(3.5, miss - this.hard * 0.3), d = V.norm(P.p.map((x, i) => x + (e.state === 'chase' && i === 2 ? 0 : P.v[i] * t * 0.9) - from[i] + (Math.random() - 0.5) * m)), extra = e.state === 'chase' ? this.speed : 0;
    this.bolts.push({ p: from, v: d.map((x) => x * (v + extra)), t: 0, life: 2.4, mine: false, damage: SHIPS[e.kind].damage * 0.65 + Math.min(4, this.hard * 0.3) }); if (l < 220) Sound.shot(0.3 * (1 - l / 300)); e.cool = wait;
  },

  // ---- ミサイルと、要塞の最期 ----
  missiles(dt) {
    const g = this.goal();
    for (const m of this.shots) {
      m.t += dt; const w = g.map((x, i) => x - m.p[i]), l = V.len(w), sp = 170 + Math.min(260, m.t * 420), d = m.sure ? V.norm(m.dir.map((x, i) => lerp(x, w[i] / l, Math.min(1, dt * 5)))) : m.dir; m.dir = d;
      for (let i = 0; i < 3; i++) m.p[i] += d[i] * sp * dt;
      this.bits.push({ p: m.p.slice(), v: d.map((x) => -x * 14 + (Math.random() - 0.5) * 5), t: 0, life: 0.7, s: 0.45, q: [0, 0, 0, 1], c: C.yellow });
      if (m.p[2] < -this.len + 6) {
        m.gone = true; const off = Math.hypot(m.p[0] - g[0], m.p[1] - g[1]);
        if (m.sure || off < 8) { this.win(); return; }
        this.boom(m.p, 9); this.spark(m.p, 24, 40, C.yellow); Sound.explode(0.7); Game.sfx('外れた!', 1.3);
      } else if (this.K.round ? Math.hypot(m.p[0], m.p[1] + 20) > this.bore(m.p[2]) + 2 : !this.K.open && (Math.abs(m.p[0]) > FORT_SET.wide || m.p[1] < -FORT_SET.deep)) { m.gone = true; this.boom(m.p, 7); Sound.explode(0.6); Game.sfx('外れた!', 1.3); }
    }
    this.shots = this.shots.filter((m) => !m.gone);
  },
  retry() {      // 外したので、もう一度まわりこむ
    const P = Player; this.pull = false; this.phase = 'trench'; P.p = [0, -18, -this.len + FORT_SET.lockFrom + 420]; P.yaw = P.pitch = this.yaw = this.pitch = this.spin = this.roll = 0; this.cam = null; this.lock = 0; this.bolts = []; this.foes = this.foes.filter((e) => e.kind === 'turret'); this.wave1 = 1.5; this.squadron();
    Game.banner('もう一度!!', '引き返して、炉心を狙い直せ');
  },
  win() {
    if (this.K.flee && this.phase !== 'flee') { this.flee(); return; }
    const g = this.goal(); this.phase = 'blow'; this.t = 0; this.pull = true; this.fade = 0; this.cut = false; this.bolts = []; this.foes = []; this.shots = []; this.tail = this.target = null; Game.score += 3000 + Game.wave * 1000; Game.kills++;
    this.boom([g[0], g[1], g[2] + 8], 26); this.spark([g[0], g[1], g[2] + 10], 60, 90, C.yellow); Sound.explode(1); Game.addShake(1); Game.stop = 0.12; Game.sfx('命中!!', 1.9);
  },
  // 上へ逃げ、外から爆発を眺める
  blow(dt) {
    const P = Player, t = this.t, L = this.len, R = Math.random; this.open = damp(this.open, 0, 4, dt); this.fast = true;
    if (!this.cut) {
      this.pitch = damp(this.pitch, 1.05, 3.4, dt); this.yaw = damp(this.yaw, 0, 4, dt); this.roll = damp(this.roll, 0, 4, dt); this.speed = damp(this.speed, 170, 2, dt); P.yaw = this.yaw; P.pitch = this.pitch; const f = this.dir(); P.v = f.map((x) => x * this.speed); for (let i = 0; i < 3; i++) P.p[i] += P.v[i] * dt;
      if (R() < dt * 22) this.boom([(R() - 0.5) * 60, -10 - R() * 20, P.p[2] - 60 + R() * 200], 6 + R() * 10); this.fade = clamp((t - 1.5) * 3.5, 0, 1);
      if (t > 1.85) { this.cut = true; this.cam = null; P.p = this.K.id === 'crown' ? [0, 520, -L - 2100] : [0, this.K.size(L) * 0.12, -L - this.K.out(L)]; this.yaw = this.pitch = this.roll = P.yaw = P.pitch = 0; this.booms = []; this.bits = []; this.fuse = 0; Sound.whoosh(1); }
      return;
    }
    this.fade = Math.max(0, this.fade - dt * 2.5); this.white = Math.max(0, this.white - dt * 0.7); this.speed = 150; P.v = [0, 0, -150]; P.p[2] -= 150 * dt; this.roll = Math.sin(t * 1.3) * 0.15;
    const mid = -L * 0.5, big = this.K.size(L); if (this.K.id !== 'crown') { this.burn(dt, t, big); return this.close(); }
    if (t < 5.2) { if ((this.fuse -= dt) <= 0) { this.fuse = 0.34 - (t - 1.85) * 0.075; this.boom([(R() - 0.5) * 900, 20 + R() * 160, -L * R() - R() * 300], 45 + R() * 70); Sound.explode(0.45); Game.addShake(0.12); } }
    else if (!this.gone) { this.gone = true; this.white = 1; Sound.collapse(); Game.addShake(1); for (let i = 0; i < 9; i++) this.boom([(R() - 0.5) * 900 * (i ? 1 : 0), (R() - 0.3) * 260, mid - (R() - 0.5) * L * 0.9], i ? 260 + R() * 220 : 720); for (let i = 0; i < 130; i++) { const d = V.norm([R() - 0.5, R() - 0.4, R() - 0.5]); this.bits.push({ p: [d[0] * 300, 60 + d[1] * 100, mid - 600 + d[2] * 700], v: d.map((x) => x * (160 + R() * 420)), t: 0, life: 3 + R() * 2, s: 14 + R() * 26, q: Q.yaw(R() * 6), c: C.yellow, big: true }); } }
    this.close();
  },
  // 球や輪の最期。表面のあちこちで火をふき、最後に全体がはじける
  burn(dt, t, big) {
    const R = Math.random, L = this.len, at = () => { const a = R() * 6.283, z = this.K.id === 'wheel' ? 0 : R(), u = Math.sqrt(1 - z * z); return [Math.cos(a) * u * big * 0.96, -20 + Math.sin(a) * u * big * 0.96, -L - z * big * 0.98]; };
    if (t < 5.2) { if ((this.fuse -= dt) <= 0) { this.fuse = 0.30 - (t - 1.85) * 0.07; this.boom(at(), big * (0.05 + R() * 0.06)); this.booms.at(-1).life = 1.6; Sound.explode(0.45); Game.addShake(0.12); } }
    else if (!this.gone) { this.gone = true; this.white = 1; Sound.collapse(); Game.addShake(1); for (let i = 0; i < 12; i++) { const p = at(); this.boom(i ? [p[0] * 0.7, p[1] * 0.7, lerp(-L, p[2], 0.6)] : [0, -20, -L], big * (i ? 0.24 + R() * 0.2 : 0.62)); this.booms.at(-1).life = 4 + R() * 2; } for (let i = 0; i < 130; i++) { const d = V.norm([R() - 0.5, R() - 0.5, R() - 0.5]); this.bits.push({ p: [d[0] * big * 0.5, -20 + d[1] * big * 0.5, -L + d[2] * big * 0.5], v: d.map((x) => x * big * (0.08 + R() * 0.22)), t: 0, life: 3 + R() * 2, s: big * (0.006 + R() * 0.014), q: Q.yaw(R() * 6), c: C.yellow, big: true }); } }
  },
  close() {
    if (this.gone && this.t > 6.3 && !this.told) { this.told = true; Game.heal(40); Sound.heal(); Game.banner(this.K.name + ' 撃破!!', `得点 ${Game.score} ・ 機体を修理した`); }
    if (this.t > 9.6 && Game.trip <= 0 && !this.over) { this.over = true; if (!Game.next()) { this.reset(); Game.banner(Game.label(), Game.news()); } }
  },

  // ---- 描く ----
  hold(eye) {
    const F = FORT_SET, z = eye[2]; if (this.phase === 'blow' && this.cut) return eye;
    if (this.K.round) { const r = this.bore(z) - 1.8, x = eye[0], y = eye[1] + 20, l = Math.hypot(x, y); if (z < 60 && l > r) { eye[0] = x / l * r; eye[1] = -20 + y / l * r; } return eye; }
    if (z < 60 && !this.pull) { eye[0] = clamp(eye[0], -F.wide + 2.6, F.wide - 2.6); eye[1] = Math.max(eye[1], -F.deep + 2.4); }
    return eye;
  },
  draw() {
    if (this.rolling()) { const r = this.roll, k = this.rollT / FORT_SET.roll; this.roll = r + this.rollS * (k * k * (3 - 2 * k)) * Math.PI * 2; this.camRoll = r; Space.draw.call(this); this.roll = r; } else if (this.phase === 'blow' && this.cut) this.finale(); else Space.draw.call(this);
  },
  // 要塞を背に飛び去る機体を、前から映す
  finale() {
    const P = Player, G = Game, t = G.time, wide = innerWidth / innerHeight, sh = G.effects && !G.calm ? G.shake * G.shake : 0, eye = [P.p[0] + 7, P.p[1] + 1.5 + Math.sin(t * 57) * sh * 0.5, P.p[2] - 19], fwd = V.norm([-0.20 + Math.sin(t * 61) * sh * 0.02, -0.05, 1]), right = V.norm(V.cross(fwd, [0, 1, 0])), up = V.cross(right, fwd), fov = (wide < 0.8 ? 76 : 56) * Math.PI / 180;
    G.cam = { eye, right, up, fwd, ty: Math.tan(fov / 2), tx: Math.tan(fov / 2) * wide };
    Cosmos.begin(); this.around(t, eye); this.lights(t, eye, { back: 1, yaw: 0, pitch: 0 });
    for (const b of this.bits) if (b.big) Cosmos.put('shard', b.p, Q.mul(b.q, [Math.sin(b.t), 0, 0, Math.cos(b.t)]), b.s, { glow: 0 });
    const crown = this.K.id === 'crown', mid = crown ? [0, 80, -this.len * 0.5] : [0, -20, -this.len], m = crown ? 1 : this.K.size(this.len) / 1500;
    if (this.white > 0) { Cosmos.light(mid, m * 5200 * (1.2 - this.white * 0.5), [7, 5.2, 3.6].map((x) => x * this.white)); Cosmos.light(mid, m * (900 + (1 - this.white) * 5200), [2.4, 1.3, 0.6].map((x) => x * this.white), 3, null, 1 - this.white, 3); }
    Cosmos.frame({ p: eye, right, up, fwd, fov, focus: P.p, near: 3, far: this.far }, t); this.hud(fov);
  },
  around(t, eye) {
    if (this.gone) return; const X = Cosmos, K = this.K, U = 12, I = [0, 0, 0, 1], L = this.len, z = eye[2], put = (k, y, d, o) => X.put(k, [0, y, d], I, U, { r: 700, seed: 101, ...o });
    if (!this.cut) { X.pit = [FORT_SET.wide, K.open || K.round ? 0 : 60]; X.lamp = [...K.lamp, K.hall ? -L + HALL : 0]; }
    const segs = []; for (let i = 0; i * 120 < L + 520; i++) { const c = -i * 120 - (K.round || K.open ? 60 : 0); if (this.cut || c < z + 200) segs.push([Math.abs(c - z), i, c]); } segs.sort((a, b) => a[0] - b[0]);      // 手前から描くと速い
    K.draw(this, t, X, put, segs, z, L);
    if (!this.cut) for (const b of this.boxes) if (b.p[2] > z - 1500) this.box(b, t, X, U);
    if (this.cut || this.phase === 'flee') return; const g = this.goal(), glow = K.id === 'nest' ? [0.2, 1.5, 0.75] : [1.5, 0.5, 0.16]; if (z < 700 || !K.hall) X.light([g[0], g[1], g[2] + 6], 26 + Math.sin(t * 6) * 3, glow); X.blast = { p: [g[0], g[1], g[2] + 14], c: glow.map((x) => x * 17) };
    for (const m of this.shots) { const y = Math.atan2(-m.dir[0], -m.dir[2]), q = this.turnTo(y, Math.asin(clamp(m.dir[1], -1, 1)), t * 6), b = m.dir.map((x) => -x); X.put('missile', m.p, q, 1.3, { seed: 1 }); X.light(m.p.map((x, i) => x + b[i] * 2.6), 2.6, [4, 2.2, 0.9]); X.light(m.p.map((x, i) => x + b[i] * 5), 0.5, [7, 3.6, 1.2], 0, b.map((x) => x * 3.6)); }
  },
  // しかけの姿
  box(b, t, X, U) {
    const o = { r: 60, seed: 102 };
    if (b.kind === 'laser') {
      const ax = b.up ? [0, b.h[1], 0] : [b.h[0], 0, 0], w = b.on ? 1 + Math.sin(t * 50 + b.seed) * 0.12 : 0.12; X.light(b.p, 0.5, [7, 0.9, 0.35].map((x) => x * w), 0, ax); if (b.on) X.light(b.p, 2.4, [1.0, 0.10, 0.04], 0, ax);
      for (const s of [-1, 1]) X.put('lens', b.p.map((x, i) => x + ax[i] * s), b.up ? spinZ(Math.PI / 2) : [0, 0, 0, 1], U, o); return;
    }
    if (b.kind === 'rock') { X.put('rock' + b.m, b.p, Q.mul(Q.yaw(t * 0.3 + b.seed), [Math.sin(b.seed), 0, 0, Math.cos(b.seed)]), b.r * 1.15, { rock: true, seed: b.seed, tint: [2.0, 1.8, 1.55] }); return; }
    if (b.kind === 'tooth') { X.put('tooth', [b.p[0] + Math.sin(b.a) * 22.5, b.p[1] - Math.cos(b.a) * 22.5, b.p[2]], spinZ(b.a), [U, U * b.big * 0.95, U], { rock: true, seed: b.seed, tint: [1.8, 1.6, 1.4], r: 60 }); return; }
    X.put(b.kind, b.p, b.w ? spinZ(b.a) : [0, 0, 0, 1], U, o);
  },
  // 炉心の間に浮かぶ炉心。光る玉と、回る輪
  core(t, mesh, col) {
    const X = Cosmos, L = this.len, g = this.goal(), c = [0, g[1], -L - 50], k = 1 + Math.sin(t * 5) * 0.06; X.put(mesh, [0, 0, -L], [0, 0, 0, 1], 12, { r: 300, seed: 101, glow: 0.9 + Math.sin(t * 6) * 0.25 }); if (this.K.id !== 'moon' && this.K.id !== 'sol') { X.light(c, 90 * k, col.map((x) => x * 0.8)); return; }
    X.put('ball', c, [0, 0, 0, 1], 30 * k, { tint: [1, 1, 1], glow: 1.6, seed: -1, rock: false }); X.light(c, 95 * k, col.map((x) => x * 1.3)); X.light([0, g[1], -L + 2], 60, col.map((x) => x * 0.5));
    for (let i = 0; i < 3; i++) X.put('cage', c, Q.mul(Q.yaw(t * (0.5 + i * 0.17) + i * 2), [Math.sin(t * 0.3 + i), 0, 0, Math.cos(t * 0.3 + i)]), 46 + i * 11, { seed: 1, r: 80 });
  },
  foe(e, t) {
    if (e.kind !== 'turret') { Space.foe.call(this, e, t); return; }
    if (e.p[2] < Player.p[2] - 1300) return; const o = { seed: e.seed, flash: e.flash > 0 ? 0.55 : 0, r: 9 }, q = this.turnTo(Math.atan2(-e.f[0], -e.f[2]), Math.asin(clamp(e.f[1], -1, 1)), 0); Cosmos.put('turretBase', e.p, [0, 0, 0, 1], 1.15, o); Cosmos.put('turretGun', [e.p[0], e.p[1] + 2.3, e.p[2]], q, 1.15, o);
  },
  count() { const d = Player.p[2] + this.len; return this.phase === 'blow' ? '' : this.phase === 'flee' ? `出口へ<b>${Math.max(0, d).toFixed(0)}</b>m` : `炉心へ<b>${Math.max(0, d).toFixed(0)}</b>m`; },
  gauge() { return this.phase === 'flee' ? clamp(this.gap / 260, 0, 1) : this.phase === 'lock' ? this.lock : clamp(1 - this.loopCool / (FORT_SET.roll + FORT_SET.rollWait), 0, 1); },
  tips() {
    if (this.phase === 'blow' || this.pull) return ''; if (this.phase === 'flee') return Touch.on ? '<b>脱出!!</b>爆風が追ってくる。「加速」で引き離せ' : '<b>脱出!!</b>爆風が追ってくる。シフトの加速で引き離せ';
    if (this.phase === 'lock') return this.lock >= 1 ? (Touch.on ? '<b>ロックオン!!</b>「ミサイル」を押せ' : '<b>ロックオン!!</b>スペースでミサイル発射') : '<b>炉心</b>赤い枠を照準のまん中に入れ続けろ';
    if (this.tail) return Touch.on ? '<b>後ろに敵機！</b>「回転」で弾をはじき、前へ行かせろ' : '<b>後ろに敵機！</b>スペースの回転で弾をはじき、前へ行かせろ';
    if (this.phase === 'approach') return this.K.tip;
    return Player.p[2] > -520 ? this.K.deep : '';
  },
  hud(fov) {
    Space.hud.call(this, fov); const word = this.phase === 'lock' ? 'ミサイル' : '回転'; if (this.word !== word || this.words.jump !== word) { this.word = word; this.words.jump = word; document.querySelector('#touch .jump').textContent = word; }
    $('reticle').classList.toggle('hot', this.phase === 'lock' && this.lock >= 1); const show = this.phase !== 'blow'; $('reticle').style.opacity = show ? 1 : 0;
    if (this.phase !== 'lock' || this.pull) return; const s = Game.toScreen(this.goal()), L = $('lock'); if (!s) return;      // 炉心の口に枠を重ねる
    L.hidden = false; L.style.transform = `translate(${(s.x + 1) / 2 * innerWidth}px, ${(1 - s.y) / 2 * innerHeight}px)`; L.style.setProperty('--s', Math.max(46, 30 / s.z / Game.cam.ty * innerHeight / 2) + 'px'); Game.locked = null;
  },
};
