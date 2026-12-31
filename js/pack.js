'use strict';
// 荒野の追っ手のうち、2本足の機械とスピーダー以外の敵。姿と動きをここに置き、出し方は js/bird.js が決める
//   hawk   … 機械の鳥。前の空を飛び、光る輪の所へ爆弾を落とす。ときどき急降下してくる
//   roller … とげのある車輪。前と後ろを行き来して、ひきに来る。跳び越えるか、横へよける
//   truck  … 大型の砲車。前を走って砲を撃ち、爆発する樽を落とす
//   scout  … がけの上の砂漠の民。光る線でねらいをつけてから撃つ。通りすぎれば終わりで、残りの数には入らない
const PACK = {
  hawk: { hp: 4, mid: 0, tip: '<b>空の敵だ！</b>光る輪に爆弾が落ちる。輪から離れて、撃ち落とせ' },
  roller: { hp: 6, mid: 1.42, tip: '<b>車輪が来る！</b>赤く光ったら、横へよけるか、跳び越えろ' },
  truck: { hp: 34, mid: 2.2, size: 1.55, tip: '' },
  scout: { hp: 2, mid: 2.6, tip: '<b>がけの上だ！</b>砂漠の民がねらっている。光る線から横へ外れろ' },
};
const PACK_RED = [0.36, 0.035, 0.04], PACK_RUST = [0.30, 0.115, 0.045], PACK_SAND = [0.155, 0.085, 0.045], PACK_ARMOR = [0.42, 0.10, 0];
// 左右の軸のまわりに回した形。rows は [x, 半径]
Shape.prototype.disc = function (rows, col, mat, seg = 28, y = 0, z = 0) { return this.hull(rows.map(([x, r]) => Array.from({ length: seg }, (_, i) => { const a = i / seg * Math.PI * 2; return [x, y + Math.cos(a) * r, z + Math.sin(a) * r]; })), col, mat, false); };
Object.assign(BEASTS, {
  hawkBody() {
    const S = new Shape(), A = [0.10, 0.105, 0.115]; S.loft([[-1.0, 0.10, 0.10, 0.06], [-0.8, 0.24, 0.22, 0.04], [-0.2, 0.33, 0.30, 0], [0.5, 0.24, 0.22, 0.02], [1.2, 0.09, 0.09, 0.08]], A, PACK_ARMOR, 14, 2.8, true); S.hull([[-0.7, 0.10, 0.27], [-0.1, 0.20, 0.38], [0.8, 0.07, 0.24]].map(([z, w, y]) => [[w, y - 0.10, z], [w * 0.6, y, z], [-w * 0.6, y, z], [-w, y - 0.10, z]]), PACK_RED, PACK_ARMOR);
    S.loft([[-1.95, 0.015, 0.02, -0.04], [-1.55, 0.07, 0.08, 0.05], [-1.25, 0.15, 0.14, 0.10], [-0.95, 0.11, 0.11, 0.08]], STEEL, METAL, 12, 2.6, true); S.both((s) => { S.box(s * 0.115, 0.13, -1.38, 0.03, 0.035, 0.08, [1.0, 0.12, 0.04], LAMP(2.4)); S.tube([s * 0.14, -0.22, 0.1], [s * 0.20, -0.52, 0.35], 0.04, 0.03, STEEL, METAL, 8); for (const k of [-0.07, 0.07]) S.tube([s * 0.20 + k, -0.52, 0.35], [s * 0.20 + k, -0.66, 0.12], 0.026, 0.006, GUNMETAL, METAL, 7); S.loft([[0.55, 0.09, 0.09, -0.06, s * 0.27], [1.0, 0.11, 0.11, -0.06, s * 0.27]], GUNMETAL, METAL, 12); S.loft([[0.98, 0.085, 0.085, -0.06, s * 0.27], [1.04, 0.08, 0.08, -0.06, s * 0.27]], [1.0, 0.38, 0.10], LAMP(2.2), 12); });
    for (let i = -2; i <= 2; i++) S.hull([[0, 0.05], [0.5, 0.11], [1, 0.02]].map(([t, w]) => { const x = i * 0.26 * t, z = 1.1 + t * (1.05 - Math.abs(i) * 0.12); return [[x + w, 0.09, z], [x, 0.115, z], [x - w, 0.09, z], [x, 0.075, z]]; }), i % 2 ? PACK_RED : A, PACK_ARMOR); return S;
  },
  // 骨と板のつばさ。根もとが原点、+X へのびる
  hawkWing() {
    const S = new Shape(); S.path([[0, 0, -0.35], [0.9, 0.12, -0.62], [1.7, 0.08, -0.45], [2.75, 0, 0.25]], [0.075, 0.06, 0.045, 0.015], STEEL, METAL, 9);
    for (let i = 0; i < 9; i++) { const t = i / 8, x = 0.12 + t * 2.35, z = -0.36 - Math.sin(t * 2.4) * 0.24 + t * t * 0.42, l = 1.25 - t * 0.35, a = 0.08 + t * 0.62, w = 0.175; S.hull([[0, 0.7], [0.55, 1], [1, 0.12]].map(([k, q]) => { const cx = x + Math.sin(a) * l * k, cz = z + Math.cos(a) * l * k, y = 0.05 - k * 0.05 + (i % 2) * 0.018; return [[cx + w * q, y, cz], [cx, y + 0.022, cz], [cx - w * q, y, cz], [cx, y - 0.012, cz]]; }), i % 3 === 1 ? PACK_RED : [0.16, 0.165, 0.17], PACK_ARMOR); } return S;
  },
  roller() {
    const S = new Shape(), N = 14; S.disc([[-0.50, 0.86], [-0.46, 1.0], [-0.30, 1.08], [0.30, 1.08], [0.46, 1.0], [0.50, 0.86]], [0.085, 0.085, 0.09], [0.6, 0.6, 0], 36);
    for (let i = 0; i < N; i++) for (const s of [-1, 0, 1]) { const a = (i + (s ? 0.5 : 0)) / N * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), at = (r, x, t) => [s * 0.30 + x, c * r - n * t, n * r + c * t]; S.hull([[1.04, 0.105], [1.16, 0.085], [1.36, 0.008]].map(([r, w]) => [at(r, w, w), at(r, w, -w), at(r, -w, -w), at(r, -w, w)]), s ? STEEL : PACK_RUST, METAL); }
    S.both((s) => { S.disc([[s * 0.48, 0.84], [s * 0.60, 0.66], [s * 0.62, 0.40]], PACK_RED, PACK_ARMOR, 10); S.disc([[s * 0.60, 0.40], [s * 0.67, 0.36], [s * 0.69, 0.25]], GUNMETAL, METAL, 20); S.disc([[s * 0.66, 0.25], [s * 0.72, 0.20]], [1.0, 0.16, 0.05], LAMP(2.4), 20); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; S.box(s * 0.60, Math.cos(a) * 0.60, Math.sin(a) * 0.60, 0.05, 0.075, 0.075, STEEL, METAL); } });
    for (const x of [-0.155, 0.155]) S.disc([[x - 0.025, 1.06], [x - 0.025, 1.10], [x + 0.025, 1.10], [x + 0.025, 1.06]], [1.0, 0.20, 0.06], LAMP(1.1), 36); return S;
  },
  truckBody() {
    const S = new Shape(), A = [0.13, 0.125, 0.12], R = makeRng(21); S.box(0, 0.98, 0.1, 0.80, 0.20, 2.75, GUNMETAL, DULL);
    S.hull([[-3.15, 0.55, 0.85, 1.20], [-2.7, 0.95, 0.80, 1.55], [-1.75, 1.05, 0.85, 1.75], [-1.55, 1.0, 0.95, 2.50], [-0.55, 1.0, 0.95, 2.62], [-0.35, 1.0, 0.95, 2.0]].map(([z, w, a, b]) => [[w, a, z], [w, b - 0.15, z], [w * 0.8, b, z], [-w * 0.8, b, z], [-w, b - 0.15, z], [-w, a, z]]), PACK_SAND, PACK_ARMOR); S.box(0, 2.18, -1.66, 0.78, 0.13, 0.05, [1.0, 0.14, 0.05], LAMP(1.6));
    S.box(0, 1.42, 1.25, 1.12, 0.26, 1.55, A, PACK_ARMOR); S.hull([[-3.55, 0.12, 0.62], [-3.2, 1.0, 0.95], [-3.0, 1.12, 1.0]].map(([z, w, h]) => [[w, 0.35, z], [w, h, z], [-w, h, z], [-w, 0.35, z]]), STEEL, METAL);
    S.both((s) => { S.hull([[-0.2, 1.0], [0.2, 1.25], [2.5, 1.25], [2.85, 1.0]].map(([z, k]) => [[s * 1.16, 1.15, z], [s * 1.30, 1.15, z], [s * 1.22, 0.85 + k, z], [s * 1.10, 0.85 + k, z]]), PACK_RED, PACK_ARMOR); S.path([[s * 0.92, 1.6, -0.2], [s * 1.10, 2.2, -0.16], [s * 1.10, 3.15, -0.05]], [0.085, 0.085, 0.10], STEEL, METAL, 12); S.loft([[2.78, 0.13, 0.10, 1.35, s * 0.72], [2.86, 0.12, 0.09, 1.35, s * 0.72]], [1.0, 0.20, 0.06], LAMP(1.8), 12); S.tube([s * 0.5, 0.95, 2.6], [s * 0.5, 0.80, 3.05], 0.10, 0.12, GUNMETAL, METAL, 12); });
    for (let i = 0; i < 5; i++) S.disc([[-0.95 + i * 0.4, 0.27], [-0.65 + i * 0.4, 0.27]], i % 2 ? PACK_RED : [0.24, 0.20, 0.10], PACK_ARMOR, 14, 1.92, 2.35); for (let i = 0; i < 22; i++) S.box((R() - 0.5) * 1.9, 1.70, 0.1 + R() * 1.7, 0.05 + R() * 0.12, 0.05 + R() * 0.06, 0.06 + R() * 0.14, R() < 0.4 ? STEEL : GUNMETAL, DULL); return S;
  },
  truckWheel() { const S = new Shape(), N = 16; S.disc([[-0.24, 0.52], [-0.20, 0.64], [0.20, 0.64], [0.24, 0.52]], [0.035, 0.032, 0.030], [0.9, 0, 0], 30); for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? 0.5 : 0)) / N * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), at = (r, x, t) => [s * 0.11 + x, c * r - n * t, n * r + c * t]; S.hull([[0.62, 0.05], [0.70, 0.045]].map(([r, w]) => [at(r, 0.12, w), at(r, 0.12, -w), at(r, -0.12, -w), at(r, -0.12, w)]), [0.045, 0.04, 0.038], [0.9, 0, 0]); } S.both((s) => { S.disc([[s * 0.22, 0.42], [s * 0.27, 0.30], [s * 0.31, 0.12]], PACK_SAND, PACK_ARMOR, 8); }); return S; },
  // 砲。回る軸が原点、-Z へのびる
  truckGun() { const S = new Shape(); S.loft([[-0.65, 0.34, 0.24, 0.16], [-0.35, 0.52, 0.36, 0.18], [0.45, 0.55, 0.38, 0.18], [0.75, 0.36, 0.26, 0.16]], PACK_RED, PACK_ARMOR, 10, 4, true); S.both((s) => { S.tube([s * 0.20, 0.18, -0.5], [s * 0.20, 0.18, -1.95], 0.085, 0.065, STEEL, METAL, 14); S.loft([[-2.15, 0.10, 0.10, 0.18, s * 0.20], [-1.9, 0.11, 0.11, 0.18, s * 0.20]], GUNMETAL, METAL, 14); S.loft([[-2.18, 0.055, 0.055, 0.18, s * 0.20], [-2.14, 0.06, 0.06, 0.18, s * 0.20]], [1.0, 0.16, 0.05], LAMP(1.4), 10); }); S.box(0, 0.62, 0.1, 0.14, 0.09, 0.16, [1.0, 0.12, 0.04], LAMP(1.5)); return S; },
  // 砂漠の民。強い日差しをさけて、色あせた布を頭からかぶり、口もとまで巻く。顔は布の影の中で見えない
  scout() {
    const S = new Shape(), R = makeRng(41), I = [0.030, 0.050, 0.150], D = [0.018, 0.026, 0.070], L = [0.43, 0.33, 0.21], M = [0.34, 0.25, 0.155], O = [0.50, 0.17, 0.03], N = [0.004, 0.004, 0.006]; S.path([[0, 0, 0.10], [0, 0.35, 0.07], [0, 0.85, 0.02], [0, 1.25, -0.02], [0, 1.46, -0.03]], [0.40, 0.33, 0.25, 0.27, 0.11], I, CLOTH, 18); S.path([[0, 0.98, 0.05], [0, 1.22, 0.01], [0, 1.44, -0.02], [0, 1.54, -0.03]], [0.38, 0.35, 0.25, 0.13], L, CLOTH, 18);
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, d = [Math.cos(a), 0, Math.sin(a)]; S.plume([d[0] * 0.33, 1.05, d[2] * 0.33 + 0.04], [d[0] * 0.25, -1, d[2] * 0.25 + 0.2], d, 0.40 + R() * 0.32, 0.075, i % 4 ? M : D, i % 4 ? L : I, 0.05); }
    S.path([[0, 1.48, -0.02], [0, 1.66, -0.03], [0, 1.82, -0.01], [0, 1.90, 0.03]], [0.10, 0.135, 0.13, 0.05], N, CLOTH, 16);      // 影になった頭
    const ring = (z, x, up, dn, y) => Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), f = 1 + 0.05 * Math.sin(a * 7 + z * 9); return [Math.sign(c) * Math.pow(Math.abs(c), 0.8) * x * f * (n < 0 ? 1 - n * 0.25 : 1), y + n * (n > 0 ? up : dn) * f, z - (n > 0 ? n * 0.09 : 0)]; });
    S.hull([ring(-0.13, 0.13, 0.13, 0.25, 1.74), ring(-0.20, 0.145, 0.145, 0.27, 1.74), ring(-0.27, 0.180, 0.185, 0.30, 1.74), ring(-0.25, 0.200, 0.205, 0.32, 1.74), ring(-0.12, 0.215, 0.225, 0.34, 1.735), ring(0.04, 0.220, 0.235, 0.37, 1.725), ring(0.18, 0.185, 0.195, 0.39, 1.70), ring(0.28, 0.09, 0.10, 0.34, 1.66)], L, CLOTH, false);      // かぶり布。ひさしのように前へ出る
    S.hull([ring(-0.17, 0.10, 0.10, 0.22, 1.74), ring(-0.155, 0.15, 0.15, 0.28, 1.74)], N, CLOTH, false);      // 顔のかわりに見える、暗い影
    S.path([[0, 1.46, -0.10], [0, 1.54, -0.135], [0, 1.62, -0.135], [0, 1.675, -0.115]], [0.19, 0.165, 0.145, 0.12], M, CLOTH, 18); S.path([[-0.20, 1.60, -0.06], [-0.09, 1.55, -0.27], [0.08, 1.50, -0.30], [0.20, 1.46, -0.12]], [0.035, 0.05, 0.05, 0.035], L, CLOTH, 10);      // 口もとに巻いた布
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.1; S.plume([Math.sin(a) * 0.20, 1.62, 0.08 + Math.cos(a) * 0.17], [Math.sin(a) * 0.35, -1, 0.35], [Math.sin(a), 0, Math.cos(a)], 0.55 + R() * 0.25, 0.085, L, M, 0.06); } S.plume([0.16, 1.55, 0.12], [0.55, -0.35, 1], [1, 0, 0], 1.05, 0.10, O, M, 0.25);      // 首すじをおおう布と、風になびく端
    S.both((s) => { S.path([[s * 0.24, 1.36, -0.02], [s * 0.34, 1.18, -0.22], [s * 0.12, 1.24, -0.44]], [0.11, 0.075, 0.05], I, CLOTH, 12); }); return S;
  },
  // 長い銃。肩が原点、-Z へのびる
  scoutGun() { const S = new Shape(), W = [0.13, 0.055, 0.022]; S.loft([[-0.62, 0.030, 0.035, 0], [0.10, 0.034, 0.048, -0.01], [0.42, 0.030, 0.085, -0.05]], W, HIDE, 10); S.tube([0, 0.035, 0], [0, 0.035, -1.75], 0.024, 0.018, STEEL, METAL, 10); S.loft([[-1.80, 0.032, 0.032, 0.035], [-1.70, 0.034, 0.034, 0.035]], BRASS, METAL, 10); S.tube([0, 0.10, -0.05], [0, 0.10, -0.34], 0.024, 0.030, BRASS, METAL, 10); for (const z of [-0.5, -0.95]) S.box(0, 0.02, z, 0.036, 0.036, 0.04, [0.50, 0.17, 0.03], CLOTH); return S; },
  // 爆弾と樽
  bombKeg() { const S = new Shape(); S.disc([[-0.42, 0.26], [-0.36, 0.33], [0.36, 0.33], [0.42, 0.26]], PACK_RED, PACK_ARMOR, 18); for (const x of [-0.2, 0.2]) S.disc([[x - 0.04, 0.33], [x - 0.03, 0.36], [x + 0.03, 0.36], [x + 0.04, 0.33]], STEEL, METAL, 18); S.disc([[-0.05, 0.335], [-0.05, 0.35], [0.05, 0.35], [0.05, 0.335]], [1.0, 0.20, 0.05], LAMP(2), 18); return S; },
});

Object.assign(Strider, {
  // この波に出る敵の順番。5体ごとに、違う種類がひと回りする
  plan(n, count) {
    const out = n === 1 ? ['bike', 'bike', 'mech', 'hawk', 'bike', 'roller', 'mech'] : []; while (out.length < count) { const p = ['bike', 'bike', 'mech', 'hawk', 'roller']; for (let i = 4; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } out.push(...p); }
    out.length = count; if (n % 3 === 0) out[count - 1] = n % 6 ? 'truck' : 'mech'; return out;
  },
  // がけの上に、2人か3人で待ちぶせる。棚の、谷に近いふちに立つ
  ambush() {
    const n = Game.wave, near = this.crags.find((c) => c.d - this.d > 82 && c.d - this.d < 125), side = near ? near.s : Math.random() < 0.5 ? -1 : 1, count = n < 3 ? 2 : 3; let put = 0;
    for (let i = 0; i < count; i++) { const s = n > 3 && i === 2 ? -side : side, d = near ? near.d + [-6, 6, 0][i] + (s !== side || i < 2 ? 0 : 9) : this.d + 88 + i * 7, W = Gorge.wide(d, s), a = this.ledge(d, s); if (a === null) continue;
      const u = s * (W + a + 0.35), p = [Gorge.cx(d) + u, 0, -d]; p[1] = Gorge.land(p[0], p[2]); this.foes.push({ kind: 'scout', extra: true, size: 1, d, u, h: p[1], p, v: [0, 0, 0], yaw: 0, roll: 0, hp: 2 + Math.floor(n / 5), role: 'scout', t: 0, cool: 0.2 + i * 0.8, windup: 0, flash: 0, seed: Math.random() * 9, slide: 0, phase: 0, speed: 0 }); put++; }
    if (put) { Sound.horn(); if (!this.met.scout) { this.met.scout = true; this.note = { tip: PACK.scout.tip, t: 4.5 }; } else if (!this.note) Game.sfx('がけの上!', 1); } return put;
  },
  gunAt(e) { const c = Math.cos(e.yaw), s = Math.sin(e.yaw); return [e.p[0] + 0.20 * c, e.p[1] + 3.04, e.p[2] - 0.20 * s]; },
  // 線は、当たる場所を指す。撃つ少し前に止まるので、そこで横へ外れればよい
  thinkScout(e, dt) {
    const P = Player, ah = e.d - this.d, o = this.gunAt(e); e.t += dt; e.flash -= dt; e.kickback = Math.max(0, (e.kickback || 0) - dt * 4); if (ah < -4) { e.hp = 0; e.gone = true; return; }
    const V0 = 125, u = e.windup > 0 && e.windup < 0.62 ? e.mark : this.u, top = Gorge.floor(this.d, this.u); let to = P.p, far = V.len(P.p.map((x, i) => x - o[i])); for (let i = 0; i < 4; i++) { to = Gorge.at(this.d + this.speed / Math.hypot(1, Gorge.slope(this.d)) * (far - 2.6) / V0, u); to[1] += Math.max(0, this.h - top) + 2.0; far = V.len(to.map((x, k) => x - o[k])); }      // 弾が届く時にいる場所
    e.mark = u; e.aim = to; const w = to.map((x, i) => x - o[i]); e.yaw = damp(e.yaw || Math.atan2(-w[0], -w[2]), Math.atan2(-w[0], -w[2]), 10, dt); e.tilt = Math.atan2(w[1], Math.hypot(w[0], w[2]));
    if (Game.dead || this.drop || this.clear > 0) { e.windup = 0; return; } if (e.windup > 0) { if ((e.windup -= dt) <= 0) { e.windup = 0; e.cool = Math.max(1.0, 1.8 - Game.wave * 0.06); e.kickback = 1; const d = V.norm(w); this.bolts.push({ p: o.map((x, i) => x + d[i] * 2.6), v: d.map((x) => x * V0), t: 0, life: 1.2, mine: false, damage: 7 + Math.min(4, Game.wave * 0.3) }); Sound.shot(0.4); Sound.burst(0.3, 1800, 300, 0.18); } }
    else if ((e.cool -= dt) <= 0 && ah > 16 && ah < 80) { e.windup = 1.35; Sound.tone(0.07, 1500, 2300, 0.18, 'sine'); }
  },
  // 種類ごとの、速さと横の動き。車輪と空の敵は、ここで決めて true を返す
  steerPack(e, dt, ah, sd) {
    if (e.kind === 'roller') {
      if (e.way < 0 && ah < -24) { e.way = 1; e.lock = false; } if (e.way > 0 && ah > 46) { e.way = -1; e.lock = false; }
      if (!e.lock && (e.way < 0 ? ah > 0 && ah < 27 : ah < 0 && ah > -17)) { e.lock = true; e.windup = 1.3; Sound.tone(0.16, 420, 1150, 0.35, 'square'); }
      e.speed = damp(e.speed, Math.max(4, this.speed + e.way * (e.way < 0 ? 19 : 17)), 3, dt); e.windup = Math.max(0, e.windup - dt); return e.lock ? 0 : clamp(-sd * 1.8, -7, 7);
    }
    if (e.kind === 'hawk') {
      if (e.dive > 0) { e.dive -= dt; const drop = e.dive < 2.1; e.speed = damp(e.speed, drop ? Math.max(2, this.speed - 17) : this.speed, 3, dt); e.alt = damp(e.alt, drop ? 2.5 : 8.5, drop ? 3.2 : 4, dt); if (ah < -9) e.dive = 0; return drop ? (ah > 13 ? clamp(-sd * 1.6, -7, 7) : 0) : clamp(-sd * 2, -8, 8); }
      e.alt = damp(e.alt, 7 + Math.sin(e.t * 1.7 + e.seed) * 0.8, 1.8, dt); e.speed = damp(e.speed, clamp(this.speed + clamp((e.off - ah) * 1.1, -10, 20), 6, 58), 4, dt); return clamp((this.u + Math.sin(e.t * 0.8 + e.seed) * 7 - e.u) * 1.6, -9, 9);
    }
    return null;
  },
  // 動いた後の攻撃
  actPack(e, dt, ah, sd) {
    const P = Player, n = Game.wave, calm = Game.dead || this.drop;
    if (e.kind === 'roller') {
      e.turn = (e.turn || 0) + e.speed * dt / 1.5; if (!e.air && Math.random() < dt * 16) this.puff([e.p[0], e.p[1] + 0.2, e.p[2] + 0.9], 0.8);
      e.hit = (e.hit || 0) - dt; if (!calm && e.hit <= 0 && Math.abs(ah) < 1.9 && Math.abs(sd) < 1.7) { e.hit = 1; if (this.h - e.h < 1.9) { this.hurt(11 + Math.min(4, n * 0.3), this.mid(e)); this.slide = -(Math.sign(sd) || 1) * 8; Sound.clank(); } else { Game.score += 50; Game.sfx('跳び越えた!', 1.05); } } return;
    }
    if (e.kind === 'hawk') {
      if (calm || this.tip < 4) return; if (e.dive > 0) { if (Math.abs(ah) < 1.9 && Math.abs(sd) < 1.7 && !e.struck && Math.abs(e.p[1] - P.p[1] - 1.8) < 2.0) { e.struck = true; this.hurt(9 + Math.min(4, n * 0.3), e.p); Sound.clank(); } return; }
      if (e.cool <= 0 && ah > 16 && ah < 48) { if (++e.shots % 4 === 0) { e.dive = 2.8; e.struck = false; e.windup = 0.7; e.cool = 3.6; Sound.tone(0.15, 1500, 500, 0.6, 'sawtooth'); } else { this.drops(e, 1.25, this.d + this.speed * 1.25 + (Math.random() - 0.3) * 4, this.u + (Math.random() - 0.5) * 3); e.cool = Math.max(1.3, 2.3 - n * 0.08); } }
      e.windup = Math.max(0, e.windup - dt); return;
    }
    // 砲車は、撃つ合間に樽を落とす
    e.turn = (e.turn || 0) + e.speed * dt / 0.98; if (Math.random() < dt * 20) this.puff([e.p[0] + (Math.random() - 0.5) * 3, e.p[1] + 0.3, e.p[2] + 4], 1.4); e.sow = (e.sow ?? 1.5) - dt; if (!calm && e.sow <= 0 && ah > 14 && ah < 60) { e.sow = Math.max(1.5, 2.6 - n * 0.06); this.drops(e, 0.7, e.d - 1, e.u + (Math.random() - 0.5) * 3, true); }
  },
  // 爆弾は落ちてすぐ、樽はふれると爆発する
  drops(e, T, d, u, keg = false) { const W = Gorge.wide(d, u < 0 ? -1 : 1) - 1.5; u = clamp(u, -W, W); if (Gorge.over(d, u)) return; this.mines.push({ from: [e.p[0], e.p[1] + (keg ? 2.4 : -0.4), e.p[2] + (keg ? 3.5 : 0)], to: Gorge.at(d, u), d, u, t: 0, T, keg, s: Math.random() }); Sound.tone(0.10, keg ? 300 : 1250, keg ? 180 : 420, keg ? 0.15 : T, 'sine'); },
  sow(dt) {
    const P = Player; for (const m of this.mines) {
      m.t += dt; const k = clamp(m.t / m.T, 0, 1); m.p = m.from.map((x, i) => i === 1 ? lerp(x, m.to[1] + 0.34, m.keg ? k * k * (3 - 2 * k) : k * k) : lerp(x, m.to[i], k)); const dd = Math.abs(m.d - this.d), du = Math.abs(m.u - this.u), low = this.h - m.to[1] < 1.5, near = m.keg ? dd < 1.5 && du < 1.5 : dd < 2.5 && du < 2.3;
      if (m.keg ? k >= 1 && near && low && !Game.dead : k >= 1) { m.done = true; if (near && low && !Game.dead) this.hurt(10 + Math.min(4, Game.wave * 0.3), P.p); const q = clamp(1.2 - dd / 60, 0.2, 1); this.boom([m.to[0], m.to[1] + 0.9, m.to[2]], 1.7); this.spark([m.to[0], m.to[1] + 0.6, m.to[2]], 14, 13); for (let i = 0; i < 4; i++) this.puff([m.to[0], m.to[1] + 0.5, m.to[2]], 1.6); Sound.explode(0.45 * q); Game.addShake(0.22 * q); }
      if (m.keg && this.d - m.d > 12) m.done = true;
    } this.mines = this.mines.filter((m) => !m.done);
  },
  drawPack(e, dt, dead = false) {
    const X = Cosmos, look = { flash: e.flash > 0 ? 0.6 : 0, seed: e.seed, glow: 1.6 + (e.windup > 0 ? 7 : 0), lit: Gorge.lit(e.p) }, spin = dead ? e.a : 0, base = Q.mul(Space.turnTo(e.yaw, spin * 0.4, (e.roll || 0) + spin), [0, 0, 0, 1]), at = (q, o, v, s = 1) => { const w = Q.rot(q, v.map((x) => x * s)); return o.map((x, i) => x + w[i]); }, rx = (a) => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)];
    if (e.kind === 'scout') {
      const s = 2.0, q = dead ? base : Q.yaw(e.yaw); look.glow = 1; look.lit = 1; Dune.put('scout', e.p, q, s, look); if (dead) return; const o = this.gunAt(e); Dune.put('scoutGun', o, Space.turnTo(e.yaw, e.tilt + (e.kickback || 0) * 0.25, 0), s, look); if (e.kickback > 0.7) X.light(o.map((x, i) => x + (e.aim[i] - x) * 0.05), 0.9, [5, 1.6, 0.4]);
      if (e.windup > 0 && e.aim) { const v = e.aim.map((x, i) => x - o[i]), hot = e.windup < 0.62, N = 14, c = hot ? [3.4, 0.30, 0.08] : [0.75, 0.07, 0.02]; for (let i = 0; i < N; i++) { const k = (i + 0.5) / N; X.light(o.map((x, j) => x + v[j] * k), hot ? 0.11 : 0.065, c, 0, v.map((x) => x / N * 0.52)); } X.light(e.aim, hot ? 0.9 : 0.5, c.map((x) => x * 0.8)); X.light(o, 0.7, c); } return;
    }
    if (e.kind === 'hawk') {
      const s = 1.9, dive = e.dive > 0 && e.dive < 2.1, q = Q.mul(base, rx(dive && !dead ? clamp((e.vy || 0) * 0.07, -0.7, 0.4) : 0.05)), beat = dive ? 0.75 : 0.12 + Math.sin(Game.time * 9 + e.seed) * 0.5; Dune.put('hawkBody', e.p, q, s, look); for (const k of [-1, 1]) Dune.put('hawkWing', at(q, e.p, [k * 0.24, 0.10, -0.1], s), Q.mul(q, [0, 0, Math.sin(k * beat / 2), Math.cos(k * beat / 2)]), [k * s, s, s], look);
      for (const k of [-1, 1]) X.light(at(q, e.p, [k * 0.27, -0.06, 1.15], s), 0.55, [2.4, 0.6, 0.16]); X.light(at(q, e.p, [0, 0.13, -1.5], s), e.windup > 0 ? 1.5 : 0.4, [3.4, 0.4, 0.12]);
    } else if (e.kind === 'roller') { const c = [e.p[0], e.p[1] + 1.42, e.p[2]]; Dune.put('roller', c, Q.mul(base, rx(-(e.turn || 0))), 1.25, look); if (e.windup > 0) X.light(c, 2.4, [0.9, 0.12, 0.04]); for (const k of [-1, 1]) X.light(at(base, c, [k * 0.94, 0, 0]), 0.36, [3, 0.45, 0.14]); }
    else {
      const s = 1.5, tilt = dead ? 0 : Math.atan((Gorge.floor(e.d + 2.5, e.u) - Gorge.floor(e.d - 2.5, e.u)) / 5), q = Q.mul(base, rx(tilt)), jolt = Math.sin(e.turn * 1.7) * 0.03, b = at(q, e.p, [0, jolt, 0]); Dune.put('truckBody', b, q, s, look); for (const z of [-2.15, 0.55, 2.0]) for (const k of [-1, 1]) Dune.put('truckWheel', at(q, e.p, [k * 0.98, 0.66 + Math.sin(e.turn * 2.3 + z * 3 + k) * 0.03, z], s), Q.mul(q, rx(-e.turn)), s, look);
      const o = at(q, b, [0, 1.72, 0.85], s), to = [Player.p[0] - o[0], Player.p[1] + 2 - o[1], Player.p[2] - o[2]], g = Space.turnTo(Math.atan2(-to[0], -to[2]), Math.atan2(to[1], Math.hypot(to[0], to[2])), 0); Dune.put('truckGun', o, dead ? q : g, s, look); for (const k of [-1, 1]) X.light(at(q, b, [k * 0.72, 1.35, 2.92], s), 0.4, [2.8, 0.45, 0.14]);
    }
  },
  drawMines() {
    const X = Cosmos, t = Game.time; for (const m of this.mines) { if (!m.p) continue; const k = clamp(m.t / m.T, 0, 1), on = Math.sin(t * 14 + m.s * 9) > 0; Dune.put('bombKeg', m.p, Q.mul(Q.yaw(m.s * 6), [Math.sin(m.t * (k < 1 ? 4 : 0)), 0, 0, Math.cos(m.t * (k < 1 ? 4 : 0))]), m.keg ? 1.35 : 0.9, { glow: on ? 5 : 1, seed: m.s }); X.light(m.p, 0.5, on ? [2.6, 0.4, 0.1] : [0.5, 0.08, 0.02]);
      const n = m.keg ? 12 : 22, r = m.keg ? 1.5 : 2.5, a0 = t * 1.5; for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2, x = m.to[0] + Math.cos(a) * r, z = m.to[2] + Math.sin(a) * r; X.light([x, Gorge.land(x, z) + 0.15, z], 0.26, [5.5, 0.45, 0.12]); if (!m.keg) { const q = r * (1 - k); X.light([m.to[0] + Math.cos(-a) * q, Gorge.land(m.to[0] + Math.cos(-a) * q, m.to[2] + Math.sin(-a) * q) + 0.12, m.to[2] + Math.sin(-a) * q], 0.16, [5, 1.8, 0.35]); } } }
  },
});
