'use strict';
// 要塞の種類。ステージごとに順番に出る。飛び方、当たり、ミサイルは js/fortress.js にあり、ここには姿と仕掛けだけを置く
//   黒い月（球の中心まで貫く丸い穴）、鉄の王冠（表面の溝）、光の輪（宙に浮く橋と巨大な輪）、岩の巣（小惑星の洞窟）
//   round は丸い穴の半径。hall は、奥に広がる炉心の間。溝と同じく、まん中は x=0, y=-20
const TUBE = 22, HALL = 780, AXIS = -20 / 12;

// ---- 形を組み立てる道具 ----（1 が 12m）
Object.assign(Shape.prototype, {
  quad(P, n, col, mat) { for (const k of [0, 1, 2, 0, 2, 3]) this.d.push(...P[k], ...(Array.isArray(n[0]) ? n[k] : n), ...col, ...mat); return this; },
  // 内側を見せる筒。path は [z, 半径]。bump(角度, z) で、でこぼこにする
  pipe(path, col, mat, seg = 28, bump = null) {
    const at = (i, j) => { const a = j / seg * Math.PI * 2, [z, r] = path[i], q = r + (bump ? bump(a, z, r) : 0); return [Math.cos(a) * q, AXIS + Math.sin(a) * q, z]; }, nor = (i, j) => { const u = at(Math.min(path.length - 1, i + 1), j).map((x, k) => x - at(Math.max(0, i - 1), j)[k]), w = at(i, j + 1).map((x, k) => x - at(i, j - 1)[k]); return V.norm(V.cross(u, w)); };
    for (let i = 0; i + 1 < path.length; i++) for (let j = 0; j < seg; j++) { const P = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; this.quad(P, bump ? [nor(i, j), nor(i + 1, j), nor(i + 1, j + 1), nor(i, j + 1)] : V.norm(V.cross(P[1].map((x, k) => x - P[0][k] + 1e-7), P[2].map((x, k) => x - P[0][k]))), col, mat); }
    return this;
  },
  // 板のような輪
  hoop(cy, r0, r1, z0, z1, col, mat, seg = 40) {
    const at = (r, z, i) => { const a = i / seg * Math.PI * 2; return [Math.cos(a) * r, cy + Math.sin(a) * r, z]; };
    for (let i = 0; i < seg; i++) for (const [a, b] of [[[r1, z0], [r1, z1]], [[r1, z1], [r0, z1]], [[r0, z1], [r0, z0]], [[r0, z0], [r1, z0]]]) { const P = [at(...a, i), at(...b, i), at(...b, i + 1), at(...a, i + 1)]; this.quad(P, V.norm(V.cross(P[1].map((x, k) => x - P[0][k]), P[2].map((x, k) => x - P[0][k]))), col, mat); }
    return this;
  },
  // fn で置いた物を、(0, cy) を中心に a だけ回す
  spun(a, cy, fn) {
    const from = this.d.length, c = Math.cos(a), s = Math.sin(a); fn();
    for (let i = from; i < this.d.length; i += 12) { const x = this.d[i], y = this.d[i + 1] - cy, u = this.d[i + 3], v = this.d[i + 4]; this.d[i] = x * c - y * s; this.d[i + 1] = cy + x * s + y * c; this.d[i + 3] = u * c - v * s; this.d[i + 4] = u * s + v * c; }
    return this;
  },
  spike(x, y, z, r, h, col, mat, lean = 0) { return this.hull([[0, 1], [0.35, 0.78], [1, 0.03]].map(([k, w]) => Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2; return [x + Math.cos(a) * r * w + lean * k * h, y + k * h, z + Math.sin(a) * r * w]; })), col, mat); },
});
const COAL = [0.115, 0.12, 0.14], BASALT = [0.15, 0.135, 0.12], JADE = [0.10, 0.95, 0.55], AQUA = [0.25, 0.75, 1.0], STONE = [0.95, 0, 0];
const lumps = (v) => (a, z, r) => { const w = Math.pow(Math.sin((z + 5) / 10 * Math.PI), 2); return -0.10 * r * (0.5 + 0.5 * Math.sin(a * 3 + 1)) * 0.6 + r * w * (0.09 * Math.sin(a * 5 + z * 1.3 + v * 2) + 0.07 * Math.sin(a * 7 - z * 2.1 + v)); };

Object.assign(SHAPES, {
  // ---- 黒い月 ----
  moon() {      // 半径 100 の球。模様と割れ目は cosmos.js の uSeed>199
    const S = new Shape(), U = 112, W = 72, at = (i, j) => { const a = i / W * Math.PI, b = j / U * Math.PI * 2; return [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)]; };
    for (let i = 0; i < W; i++) for (let j = 0; j < U; j++) { const n = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; S.quad(n.map((p) => p.map((x) => x * 100)), n, COAL, [0.62, 0.35, 0]); } return S;
  },
  orbit() {      // 月をとりまく輪。半径 100
    const S = new Shape(), R = makeRng(6); S.hoop(0, 97.6, 100, -1.5, 1.5, IRON, PLATE, 120); S.hoop(0, 97.3, 97.5, -0.25, 0.25, EMBER, LAMP(2.4), 120); S.hoop(0, 100.1, 100.3, -0.5, 0.5, WARM, LAMP(1.2), 120);
    for (let i = 0; i < 46; i++) S.spun(R() * 6.283, 0, () => S.slab(0, 100.4, (R() - 0.5) * 2, 0.5 + R() * 2.6, 0.3 + R() * 0.9, 0.3 + R() * 0.8, R() < 0.2 ? RUST : IRON2, PLATE)); return S;
  },
  eye() {      // 月の入口。せり上がった輪と、放射状のひれ
    const S = new Shape(), R = makeRng(21); for (const [r0, r1, z] of [[2.0, 2.7, 0.9], [4.6, 5.3, 1.6], [9, 10.2, 2.2], [17, 18.6, 2.8]]) { S.hoop(AXIS, r0, r1, -3, z, IRON, PLATE, 48); S.hoop(AXIS, r0 - 0.06, r0 + 0.10, z - 0.1, z + 0.08, EMBER, LAMP(3), 48); }
    for (let i = 0; i < 16; i++) S.spun(i / 16 * Math.PI * 2, AXIS, () => { S.slab(0, AXIS + 6.8, 0, 0.12, 1.9, 1.2, IRON2, PLATE); S.slab(0, AXIS + 13.4, 0.2, 0.25, 3.4, 1.6, i % 2 ? IRON : RUST, PLATE); S.slab(0, AXIS + 13.4, 1.85, 0.05, 3.0, 0.05, WARM, LAMP(1.6)); S.hull([[-2, 1.2], [3, 0.9], [9 + i % 2 * 5, 0.08]].map(([z, w]) => [[w, w], [-w, w], [-w, -w], [w, -w]].map(([x, y]) => [x, AXIS + 21 + y + z * 0.25, z])), IRON2, PLATE); });
    for (let i = 0; i < 90; i++) S.spun(R() * 6.283, AXIS, () => S.slab(0, AXIS + 3 + R() * 20, 0.1, 0.1 + R() * 0.8, 0.1 + R() * 0.8, 0.2 + R() * 0.7, R() < 0.2 ? RUST : IRON2, PLATE)); return S;
  },
  ...Object.fromEntries([0, 1, 2].map((v) => ['tube' + v, () => {
    const S = new Shape(), R = makeRng(60 + v); S.pipe([[-5, 2.02], [5, 2.02]], IRON2, PLATE, 24);
    for (const z of [-4.4, -1.1, 2.2]) { S.hoop(AXIS, 1.86, 2.05, z - 0.2, z + 0.2, IRON, PLATE, 24); if (z === -1.1) S.hoop(AXIS, 1.84, 1.87, z - 0.03, z + 0.03, EMBER, LAMP(2.2), 24); }
    for (let i = 0; i < 90; i++) S.spun(R() * 6.283, AXIS, () => S.slab(0, AXIS + 1.98, -4.9 + R() * 9.8, 0.05 + R() * 0.2, 0.03 + R() * 0.08, 0.1 + R() * R() * 1.2, R() < 0.16 ? RUST : R() < 0.5 ? IRON : IRON2, PLATE));
    for (let i = 0; i < 6; i++) S.spun(i / 6 * Math.PI * 2 + 0.3, AXIS, () => { S.slab(0, AXIS + 1.93, 0, 0.07, 0.05, 5, STEEL, DULL); for (let k = 0; k < 4; k++) S.slab(0.25, AXIS + 1.95, -4 + k * 2.6 + v * 0.3, 0.02, 0.03, 0.35, i % 3 ? WARM : AQUA, LAMP(2)); }); return S;
  }])),
  fan() { const S = new Shape(); for (const s of [-1, 1]) { S.slab(0, s * 1.05, 0, 0.21, 0.86, 0.14, IRON, PLATE); for (const x of [-0.18, 0.18]) S.slab(x, s * 1.05, 0.15, 0.022, 0.84, 0.02, [1.0, 0.5, 0.08], LAMP(3.5)); } S.hoop(0, 0, 0.3, -0.2, 0.25, RUST, PLATE, 12); S.hoop(0, 0.1, 0.18, 0.25, 0.28, EMBER, LAMP(4), 12); return S; },
  shut() {      // 半円の板。ゆっくり回る
    const S = new Shape(), arc = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return [Math.cos(a) * 1.96, Math.sin(a) * 1.96]; }); S.hull([-0.16, 0.16].map((z) => arc.map(([x, y]) => [x, y, z])), IRON, PLATE); S.slab(0, 0.03, 0.17, 1.9, 0.03, 0.02, [1.0, 0.5, 0.08], LAMP(3.5));
    for (let i = 0; i < 5; i++) { const x = -1.4 + i * 0.7, h = Math.sqrt(3.6 - x * x) * 0.42; S.slab(x, 0.15 + h, 0.17, 0.26, h * 0.85, 0.05, IRON2, PLATE); S.slab(x, 0.15 + h, 0.23, 0.18, 0.03, 0.02, EMBER, LAMP(2)); } return S;
  },
  vault() {      // 炉心の間。手前の z=0 が入口、奥行き 100
    const S = new Shape(), R = makeRng(31); S.pipe([[0.2, 2], [-0.6, 9], [-5, 17], [-13, 21.4], [-85, 21.4], [-95, 14], [-100, 0.4]], IRON2, PLATE, 36); for (let i = 0; i < 6; i++) { const z = -14 - i * 14; S.hoop(AXIS, 19.8, 21.6, z - 0.7, z + 0.7, IRON, PLATE, 36); S.hoop(AXIS, 19.7, 19.85, z - 0.12, z + 0.12, i % 2 ? WARM : EMBER, LAMP(2), 36); }
    for (let i = 0; i < 18; i++) S.spun(i / 18 * Math.PI * 2, AXIS, () => { S.slab(0, AXIS + 20.6, -49, 0.5, 0.6, 36, i % 3 ? IRON : RUST, PLATE); for (let k = 0; k < 9; k++) S.slab(1.6 + R(), AXIS + 21, -16 - k * 8 + R() * 3, 0.6 + R() * 0.8, 0.4 + R() * 1.4, 0.7 + R() * 2, IRON2, PLATE), S.slab(-1.2, AXIS + 20.9, -16 - k * 8, 0.07, 0.07, 1.4, WARM, LAMP(2)); }); return S;
  },
  reactor() {      // 宙づりの炉心。z=0 が口
    const S = new Shape(), y = -1.5; S.hoop(y, 1.05, 1.5, -1.4, 0.5, STEEL, METAL, 32); S.hoop(y, 0.8, 1.04, -1.2, 0.3, RUST, PAINTED, 32); S.hoop(y, 0.62, 0.78, -1.2, 0.12, EMBER, LAMP(3), 32); S.loft([[-0.25, 0.6, 0.6, y], [-0.12, 0.6, 0.6, y]], [1.0, 0.36, 0.10], LAMP(5), 28);
    for (const s of [-1, 1]) { S.tower(0, -4.2, [[y + s * 4.6, 1.2], [y + s * 7, 2.0], [y + s * 13, 1.3], [y + s * 20.5, 3.2]], IRON, PLATE, 12); for (let i = 0; i < 6; i++) S.tower(0, -4.2, [[y + s * (6 + i * 2.2), 2.15], [y + s * (6 + i * 2.2) + 0.12, 2.15]], EMBER, LAMP(2.4), 12); }
    for (let i = 0; i < 8; i++) S.spun((i + 0.5) / 8 * Math.PI * 2, y, () => { S.slab(0, y + 2.4, -0.6, 0.14, 1.0, 0.3, IRON, PLATE); S.slab(0, y + 3.9, -2.4, 0.2, 0.3, 2.0, IRON2, PLATE); }); return S;
  },
  ball() { const S = new Shape(), n = 20, at = (i, j) => { const a = i / 12 * Math.PI, b = j / n * Math.PI * 2; return [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; }; for (let i = 0; i < 12; i++) for (let j = 0; j < n; j++) { const P = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; S.quad(P, P, [1.0, 0.42, 0.14], LAMP(1.6)); } return S; },
  cage() { return new Shape().hoop(0, 0.94, 1, -0.05, 0.05, STEEL, METAL, 48).hoop(0, 0.93, 0.945, -0.015, 0.015, EMBER, LAMP(3), 48); },

  // ---- 光の輪 ----
  wheel() {      // 巨大な輪。半径 100
    const S = new Shape(), R = makeRng(14); S.hoop(0, 91, 100, -4, 4, IRON, PLATE, 96); S.hoop(0, 90.4, 91, -1.4, 1.4, AQUA, LAMP(1.5), 96); for (const z of [-4.1, 4.1]) { S.hoop(0, 94.6, 95.0, z - 0.1, z + 0.1, AQUA, LAMP(2.2), 96); S.hoop(0, 98.2, 98.4, z - 0.1, z + 0.1, WARM, LAMP(1.4), 96); }
    for (let i = 0; i < 260; i++) S.spun(R() * 6.283, 0, () => { const s = R() < 0.6 ? 1 : -1; S.slab(0, 91.5 + R() * 8, s * 4.1, 0.4 + R() * 1.8, 0.2 + R() * 0.9, 0.2 + R() * 0.7, R() < 0.12 ? RUST : IRON2, PLATE); if (R() < 0.5) S.slab(R(), 92 + R() * 7, s * 4.9, 0.4, 0.07, 0.06, WARM, LAMP(2)); });
    for (let i = 0; i < 6; i++) S.spun(i / 6 * Math.PI * 2, 0, () => { S.slab(0, 49, 0, 1.5, 43, 1.1, IRON, PLATE); for (const x of [-1.55, 1.55]) S.slab(x, 49, 0, 0.07, 42, 0.12, AQUA, LAMP(1.8)); for (let k = 0; k < 5; k++) S.slab(0, 18 + k * 16, 0, 2.6, 0.8, 1.6, k % 2 ? RUST : IRON2, PLATE); }); return S;
  },
  hub() {      // 輪の中心
    const S = new Shape(), y = -1.5; S.loft([[-22, 5, 5, y], [-16, 13, 13, y], [-6, 15, 15, y], [-3, 12, 12, y], [-2.6, 6, 6, y]], IRON, PLATE, 24, 2, true); for (const [r, z] of [[15.1, -8], [12.2, -3.4], [8.6, -2.7]]) S.hoop(y, r - 0.1, r + 0.12, z - 0.2, z + 0.2, AQUA, LAMP(2.4), 48);
    for (let i = 0; i < 12; i++) S.spun(i / 12 * Math.PI * 2, y, () => { S.slab(0, y + 9, -3, 0.5, 3, 1.1, i % 2 ? RUST : IRON2, PLATE); S.slab(0, y + 9, -1.85, 0.06, 2.6, 0.05, WARM, LAMP(2)); }); return S;
  },
  ...Object.fromEntries([0, 1].map((v) => ['rail' + v, () => {      // 宙に浮く橋。壁の切れ目から宇宙が見える
    const S = new Shape(), R = makeRng(80 + v);
    S.both((s) => {
      S.slab(s * 2.22, -0.12, 0, 0.22, 0.14, 5, IRON, PLATE); S.slab(s * 2.22, -3.3, 0, 0.22, 0.14, 5, IRON, PLATE); S.slab(s * 1.98, -0.12, 0, 0.02, 0.03, 5, AQUA, LAMP(2.6)); S.slab(s * 1.98, -3.3, 0, 0.02, 0.03, 5, AQUA, LAMP(2.6));
      for (let i = 0; i < 6; i++) { const z = -4.4 + i * 1.7; S.slab(s * 2.2, -1.7, z, 0.16, 1.6, 0.12, IRON2, PLATE); if ((i + v) % 3) S.slab(s * 2.24, -1.7 + (i % 2 ? 0.7 : -0.6), z + 0.85, 0.06, 0.85, 0.7, i % 2 ? IRON : IRON2, PLATE); }
      for (let i = 0; i < 26; i++) S.slab(s * 2.06, -0.4 - R() * 2.7, -5 + R() * 10, 0.05 + R() * 0.08, 0.05 + R() * 0.2, 0.06 + R() * 0.4, R() < 0.2 ? RUST : IRON2, PLATE);
    });
    for (const y of [0.25, -3.75]) { S.slab(0, y, 0, 2.5, 0.10, 0.22, IRON, PLATE); S.slab(0, y, 0.24, 2.2, 0.02, 0.02, WARM, LAMP(2)); } return S;
  }])),
  prong() { const S = new Shape(); S.both((s) => { S.hull([[0, 0.9, 2.1], [4, 0.6, 1.7], [12, 0.05, 0.2]].map(([z, a, b]) => [[a, b], [-a, b], [-a, -b], [a, -b]].map(([x, y]) => [s * (2.9 + z * 0.12) + x, -1.7 + y, z])), IRON, PLATE); S.slab(s * 2.02, -1.7, 1.4, 0.03, 1.5, 0.05, AQUA, LAMP(4)); }); return S; },
  lens() { const S = new Shape(); S.box(0, 0, 0, 0.16, 0.22, 0.22, IRON2, PLATE); S.box(0, 0, 0, 0.18, 0.08, 0.08, EMBER, LAMP(4)); return S; },

  // ---- 岩の巣 ----
  world() {      // 巨大な小惑星。正面の表面が z=0 に来るよう、位置を覚えておく
    const S = asteroid(6); let f = 0; for (let i = 0; i < S.d.length; i += 12) if (Math.abs(S.d[i]) < 0.09 && Math.abs(S.d[i + 1]) < 0.09) f = Math.max(f, S.d[i + 2]); FORT_FACE.z = f || 1; return S;
  },
  ...Object.fromEntries([0, 1, 2].map((v) => ['cave' + v, () => {
    const S = new Shape(), R = makeRng(90 + v), b = lumps(v); S.pipe(Array.from({ length: 17 }, (_, i) => [-5 + i * 0.625, 2.22]), BASALT, STONE, 30, b);
    for (let i = 0; i < 9; i++) { const a = R() * 6.283, z = -4.4 + R() * 8.8; for (let k = 0; k < 3; k++) S.spun(a + (R() - 0.5) * 0.25, AXIS, () => S.spike((R() - 0.5) * 0.2, AXIS - 2.25, z + (R() - 0.5) * 0.4, 0.05 + R() * 0.07, 0.35 + R() * 0.4, i % 4 ? JADE : AQUA, LAMP(1.5), (R() - 0.5) * 0.5)); }
    for (let i = 0; i < 16; i++) S.spun(R() * 6.283, AXIS, () => S.spike(0, AXIS - 2.3, -4.6 + R() * 9, 0.14 + R() * 0.2, 0.4 + R() * 0.35, BASALT, STONE, (R() - 0.5) * 0.4)); return S;
  }])),
  grotto() {
    const S = new Shape(), R = makeRng(41), P = []; for (let i = 0; i <= 40; i++) { const k = i / 40; P.push([0.2 - k * 100, 2.2 + 19 * Math.pow(Math.sin(Math.min(1, k * 1.6 + 0.0) * Math.PI / 2), 0.7) * (k > 0.8 ? Math.sqrt(Math.max(0, 1 - Math.pow((k - 0.8) / 0.2, 2))) : 1)]); }
    S.pipe(P, BASALT, STONE, 40, (a, z, r) => (r - 2.2) * (0.07 * Math.sin(a * 4 + z * 0.13) + 0.05 * Math.sin(a * 9 - z * 0.31) + 0.03 * Math.sin(a * 15 + z * 0.7)));
    for (let i = 0; i < 70; i++) { const z = -14 - R() * 70, lamp = i % 2; S.spun(R() * 6.283, AXIS, () => S.spike(0, AXIS - 20.5, z, lamp ? 0.5 + R() * 0.8 : 1 + R() * 1.6, lamp ? 3 + R() * 5 : 4 + R() * 8, lamp ? JADE : BASALT, lamp ? LAMP(0.55) : STONE, (R() - 0.5) * 0.4)); } return S;
  },
  heart() {      // 結晶の炉心
    const S = new Shape(), y = -1.5, R = makeRng(17); S.hoop(y, 1.05, 1.5, -1.2, 0.5, STEEL, METAL, 32); S.hoop(y, 0.62, 0.78, -1, 0.12, JADE, LAMP(3), 32); S.loft([[-0.25, 0.6, 0.6, y], [-0.12, 0.6, 0.6, y]], JADE, LAMP(4), 28);
    for (let i = 0; i < 22; i++) S.spun(i / 22 * Math.PI * 2 + R() * 0.2, y, () => S.hull([[0, 0.5], [0.4, 0.62], [1, 0.02]].map(([k, w]) => { const l = 3.5 + (i * 7 % 5) * 1.3; return Array.from({ length: 6 }, (_, j) => { const a = j / 6 * Math.PI * 2; return [Math.cos(a) * w, y + 1.3 + k * l, -2.2 - k * 1.5 + Math.sin(a) * w]; }); }), i % 3 ? JADE : AQUA, LAMP(0.7))); return S;
  },
  tooth() { return new Shape().hull([[-0.4, 1.2], [0.3, 1.0], [1.1, 0.7], [1.75, 0.35], [2.0, 0.04]].map(([y, w], i) => Array.from({ length: 9 }, (_, j) => { const a = j / 9 * Math.PI * 2; return [Math.cos(a) * w * 0.24 * (1 + 0.2 * Math.sin(j * 4 + i)), y, Math.sin(a) * w * 0.24]; })), BASALT, STONE, false); },
});
const FORT_FACE = { z: 1 };

// 壁に沿う砲台の位置。丸い穴では、下の半分に置く
const onTube = (R) => { const x = (R() - 0.5) * 22; return [x, -20 - Math.sqrt(19.5 * 19.5 - x * x)]; };
const spinZ = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
const FORTS = [
  { id: 'moon', name: '黒い月', brief: '球体の中心まで、穴を貫いて飛べ', tip: '<b>黒い月</b>赤く光る目が入口だ。中心まで突き進め', deep: '<b>月の内部</b>回る羽根のすき間を抜けろ', start: 10500, round: TUBE, hall: true, lamp: [3.4, 0.95, 0.42], out: (L) => L + 5200, size: (L) => L,
    place(n, d, add, R) { const w = (R() < 0.5 ? -1 : 1) * (0.32 + Math.min(0.4, n * 0.05) + R() * 0.15); if (R() < 0.6) { add('fan', 0, -20, [2.6, 23, 2.2], { w }); if (n > 4) add('fan', 0, -20, [2.6, 23, 2.2], { w, turn: Math.PI / 2 }); } else add('shut', 0, -20, [23, 11.4, 2.4], { w, oy: 11.6 }); },
    draw(F, t, X, put, segs, z, L) {
      const hot = F.cut ? 1 + (F.t - 1.8) * 1.6 : 1; if (F.cut || z > -300) { X.put('moon', [0, -20, -L], [0, 0, 0, 1], L / 100, { r: L, seed: 200, hole: F.cut ? 0 : 26, glow: hot }); for (const [k, a, b, s] of [[1.26, 0.62, 0.5, 0.03], [1.42, -0.75, -0.35, -0.02]]) X.put('orbit', [0, -20, -L], Q.mul(Q.mul(Q.yaw(a), [Math.sin(b / 2), 0, 0, Math.cos(b / 2)]), spinZ(t * s)), L * k / 100, { r: L * k, seed: 101 }); if (!F.cut) put('eye', 0, 2, { r: 700, seed: 101, glow: 0.6 }); }
      if (!F.cut) { for (const [d, i, c] of segs) if (c > -L + HALL && c < 0 && d < 2200) put('tube' + i % 3, 0, c - 0, { r: 90 }); if (z < 200) { put('vault', 0, -L + HALL, { r: 1300 }); F.core(t, 'reactor', [1.0, 0.34, 0.10]); } }
    } },
  { id: 'crown', name: '鉄の王冠', brief: '表面の溝に飛び込み、炉心を撃て', tip: '<b>鉄の王冠</b>表面の溝に飛び込め', deep: '<b>溝</b>光る梁と柱をよけて、奥へ進め', start: 5200, lamp: [3.0, 1.6, 0.75], out: () => 2100, size: (L) => L * 0.5,
    place(n, d, add, R, last) {
      let k = ['bar', 'post', 'door', 'bar'][Math.floor(R() * 4)]; if (k === last) k = k === 'bar' ? 'post' : 'bar';
      if (k === 'bar') { const ys = R() < 0.5 && n > 1 ? [-7, -31] : [[-9, -19, -30][Math.floor(R() * 3)]]; for (const y of ys) add('bar', 0, y, [24, 2.4, 2.9]); }
      else if (k === 'post') { const xs = R() < 0.35 + n * 0.08 ? [-12, 12] : [(R() - 0.5) * 22]; for (const x of xs) add('post', x, -20, [2.7, 20.4, 2.9], { move: n > 2 && xs.length < 2 ? 9 : 0 }); }
      else { const s = R() < 0.5 ? -1 : 1; add('door', s * 12, -20, [12, 20.4, 2], { move: n > 1 && R() < 0.5 ? 12 : 0 }); }
      return k;
    },
    draw(F, t, X, put, segs, z, L) {
      for (const [d, i, c] of segs) if (c > -L && d < 2600) put('pit' + i % 3, 0, c, { r: 90 }); put('gate', 0, -L, { r: 160, glow: 0.8 + Math.sin(t * 6) * 0.25 });
      for (const [d, i, c] of segs) { put('hulk', 0, c, { seed: 100 + i }); if (d < (Touch.on ? 1300 : 2400) || F.cut) put('deck' + (i * 7 % 5) % 2, 0, c); } put('bow', 0, 60); put('crown', 0, -L - 60, { r: 900 });
    } },
  { id: 'wheel', name: '光の輪', brief: '宙に浮く橋を渡り、輪の中心を撃て', tip: '<b>光の輪</b>橋の先は、巨大な輪の中心につながっている', deep: '<b>橋</b>点滅する光線は、消えたすきに抜けろ', start: 9500, open: true, lamp: [0.9, 2.0, 3.2], out: () => 5200, size: () => 2600,
    place(n, d, add, R) {
      const k = R(); if (k < 0.34) { const y = [-9, -20, -31][Math.floor(R() * 3)]; add('laser', 0, y, [24, 0.7, 0.8], { pulse: 0 }); add('laser', 0, y > -15 ? -20 : -9, [24, 0.7, 0.8], { pulse: 0.42 }); }
      else if (k < 0.60) add('laser', 0, -20, [24, 0.7, 0.8], { rise: 13 }); else if (k < 0.82) for (const x of n > 3 ? [-14, 0, 14] : [-8, 8]) add('laser', x, -20, [0.7, 20, 0.8], { up: true, pulse: x < 0 ? 0 : 0.5 }); else { const x = (R() - 0.5) * 20; add('post', x, -20, [2.7, 20.4, 2.9]); }
    },
    draw(F, t, X, put, segs, z, L) {
      X.put('wheel', [0, -18, -L - 170], spinZ(t * 0.035), 26, { r: 2700, seed: 101, glow: F.cut ? 1.4 : 1 }); put('hub', 0, -L, { r: 330 }); put('gate', 0, -L, { r: 160, glow: 0.8 + Math.sin(t * 6) * 0.25 }); put('prong', 0, 60, { r: 200 });
      for (const [d, i, c] of segs) if (c > -L && c < 40 && (d < 2600 || F.cut)) put('rail' + i % 2, 0, c, { r: 90 });
    } },
  { id: 'nest', name: '岩の巣', brief: '小惑星の洞窟を抜け、結晶を撃て', tip: '<b>岩の巣</b>緑に光る穴が、洞窟の入口だ', deep: '<b>洞窟</b>ただよう岩は、ビームで砕ける', start: 9500, round: TUBE, hall: true, lamp: [0.55, 2.3, 1.35], out: (L) => L * 1.2 + 4800, size: (L) => L * 1.18,
    place(n, d, add, R) { if (R() < 0.62) for (let i = 0; i < 1 + (R() < 0.3 + n * 0.1); i++) { const r = 5.5 + R() * 3.5, a = R() * 6.283, q = R() * 13; add('rock', Math.cos(a) * q, -20 + Math.sin(a) * q, [r * 0.8, r * 0.8, r * 0.8], { r, hp: 4 + Math.floor(n / 2), move: n > 1 ? 5 : 0, m: Math.floor(R() * 4), dz: (i - 0.5) * 24 }); } else { const a = R() * 6.283, k = R() < 0.5; for (const o of k ? [0, Math.PI] : [0]) add('tooth', 0, -20, [2.4, k ? 7.5 : 11.5, 2.8], { turn: a + o, oy: k ? -15.5 : -11.5, big: k ? 0.68 : 1 }); } },
    draw(F, t, X, put, segs, z, L) {
      const s = L * 1.05, rock = { rock: true, seed: 3.3 };
      if (F.cut || z > -300) { if (!F.cut) for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, q = 54 + (i * 5 % 4) * 9; X.put('rock' + i % 4, [Math.cos(a) * q, -20 + Math.sin(a) * q, 18 + (i * 3 % 5) * 9], Q.yaw(i * 2), [24, 28, 34], { ...rock, tint: [1.9, 1.7, 1.45] }); X.light([Math.cos(a + 0.3) * 31, -20 + Math.sin(a + 0.3) * 31, 38], 26 + z * 0.012, [0.12, 0.9, 0.5]); } X.put('world', [0, -20, 26 - s * FORT_FACE.z], [0, 0, 0, 1], s, { ...rock, tint: [1.7, 1.5, 1.3], r: s * 1.3, hole: F.cut ? 0 : 34, seed: 9 }); }      // 手前の岩から描くと速い
      if (!F.cut) { for (const [d, i, c] of segs) if (c > -L + HALL && c < 0 && d < 2000) put('cave' + i % 3, 0, c, { r: 90, ...rock, tint: [1.5, 1.35, 1.2] }); if (z < 200) { put('grotto', 0, -L + HALL, { r: 1300, ...rock, tint: [1.5, 1.35, 1.2] }); F.core(t, 'heart', [0.15, 1.0, 0.55]); } }
    } },
];
// 次に出る要塞。一度飛んだら次の要塞へ進み、順番はページを閉じても覚えておく（最初から始めても、やられた後も、同じ要塞が続かない）
const FortTurn = {
  no: -1, used: false,
  next() {
    if (Game.mode === 'op') return SOL;
    if (this.no < 0) this.no = Math.max(0, Math.floor(+store.get('fort', 0)) || 0) % FORTS.length;
    return FORTS[(this.no + (this.used ? 1 : 0)) % FORTS.length];
  },
  take() { const K = this.next(); if (K === SOL) return K; this.no = FORTS.indexOf(K); this.used = false; return K; },
  fly() { if (!this.used && Game.mode !== 'op') { this.used = true; store.set('fort', (this.no + 1) % FORTS.length); } },      // 実際に飛び始めた
};
