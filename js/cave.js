'use strict';
// 昔の炭鉱の坑道。曲がりくねった1本の道に沿って、岩肌、支えの木、線路をまとめて作る。遊びは js/mine.js
//   s は入口からの道のり（m）、u は左右（右が +）、h は床からの高さ。W(s, u, h) で世界の点になる
//   灯りは js/depot.js の描き方を使う（ヘッドライト、ランプ、撃った時の光）
const CAVE_FS = DEPOT_FS
  .replace('if(uLevel>0.5 && em<0.01 && uMirror<0.5){', `if(uLevel>0.5 && vM.x>0.93){
    vec3 q = vW*1.3; float a = n3(q), b = n3(q*3.1+4.0), e = n3(q*9.0+7.0), k = a*0.5+b*0.32+e*0.18, r = 0.06; vec3 g = vec3(n3(q*3.1+vec3(r*4.0,0,0)+4.0)-b,n3(q*3.1+vec3(0,r*4.0,0)+4.0)-b,n3(q*3.1+vec3(0,0,r*4.0)+4.0)-b), g2 = vec3(n3(q*9.0+vec3(0.5,0,0)+7.0)-e,n3(q*9.0+vec3(0,0.5,0)+7.0)-e,n3(q*9.0+vec3(0,0,0.5)+7.0)-e);
    n = normalize(n-g*1.7-g2*0.55); alb *= mix(0.42,1.5,smoothstep(0.28,0.72,k)); float seam = smoothstep(0.55,0.62,n3(vec3(vW.x*0.35,vW.y*1.9+n3(vW*0.4)*2.5,vW.z*0.35))); alb = mix(alb,vec3(0.014,0.014,0.017),seam*0.85); ro = mix(0.95,0.62,seam); if(n3(vW*23.0)>0.86) ro = 0.36;
  } else if(vM.x>0.86 && vM.x<0.90){ float g = n3(vec3(vW.x*2.2,vW.y*2.2,vW.z*2.2)+n3(vW*0.8)*3.0), h = n3(vW*vec3(26.0,5.0,26.0)); alb *= (0.55+0.55*g)*(0.72+0.5*h); }
  if(false){`)
  .replace('bool floorQ = uLevel>0.5 && n.y>0.9 && vW.y<0.05;', 'bool floorQ = false;')
  .replace(/\n {2}\{ vec2 c = vec2\(vW\.x-uG\.x[^\n]*\n/, '\n')
  .replace('if(vW.y<0.6*n.y+0.3) for', 'for').replace('uMirror>0.5?1.0:vis(p,at)', '1.0').replace('exp(-d*0.016)', 'exp(-d*0.022)').replace('vec3(0.030,0.036,0.046)*ao', 'vec3(0.010,0.011,0.014)*ao');
const CAVE = { step: 1, seg: 26, lane: 1.15, top: 3.4 };
const PITWOOD = [0.17, 0.105, 0.055], PITWOOD2 = [0.10, 0.062, 0.035], WOODM = [0.88, 0, 0], RAILC = [0.26, 0.17, 0.12], RAILM = [0.42, 0.75, 0], PALEFLESH = [0.33, 0.275, 0.265], FLESHM = [0.42, 0, 0];

Object.assign(SHAPES, {
  // トロッコ。前は -Z、車輪の下が y=0
  minecart() {
    const S = new Shape(), I = [0.15, 0.135, 0.125], IM = [0.55, 0.6, 0], w = (y) => 0.46 + y * 0.12, l = (y) => 0.72 + y * 0.16; const quad = (a, b, c, d, n, col) => { for (const p of [a, b, c, a, c, d]) S.d.push(...p, ...n, ...col, ...IM); };
    for (const [k, col] of [[0, I], [-0.04, I.map((x) => x * 0.55)]]) for (const s of [-1, 1]) { const y0 = 0.34, y1 = 1.02, W = (y) => (w(y) + k) * s, L = (y) => (l(y) + k) * s; quad([W(y0), y0, -l(y0) - k], [W(y0), y0, l(y0) + k], [W(y1), y1, l(y1) + k], [W(y1), y1, -l(y1) - k], [k ? -s : s, 0, 0], col); quad([-w(y0) - k, y0, L(y0)], [w(y0) + k, y0, L(y0)], [w(y1) + k, y1, L(y1)], [-w(y1) - k, y1, L(y1)], [0, 0, k ? -s : s], col); }
    S.slab(0, 0.35, 0, 0.48, 0.03, 0.74, I, IM); for (const s of [-1, 1]) { S.slab(s * 0.59, 1.02, 0, 0.035, 0.035, 0.92, STEEL, METAL); S.slab(0, 1.02, s * 0.885, 0.62, 0.035, 0.035, STEEL, METAL); S.slab(s * 0.36, 0.27, 0, 0.05, 0.06, 0.80, I, IM); for (const z of [-0.5, 0, 0.5]) S.slab(s * 0.545, 0.68, z, 0.045, 0.34, 0.035, [0.22, 0.12, 0.07], [0.7, 0.3, 0]); for (const z of [-0.46, 0.46]) S.disc([[s * 0.40, 0.05], [s * 0.41, 0.17], [s * 0.45, 0.20], [s * 0.47, 0.20], [s * 0.48, 0.06]], [0.20, 0.19, 0.18], METAL, 18, 0.20, z); }
    S.slab(0, 0.45, -0.96, 0.10, 0.06, 0.12, STEEL, METAL); return S;
  },
  cartLamp() { const S = new Shape(); S.path([[0, 0, 0.10], [0, 0, 0], [0, 0, -0.10]], [0.05, 0.10, 0.12], [0.30, 0.17, 0.05], METAL, 14); S.path([[0, 0, -0.10], [0, 0, -0.115]], [0.10, 0.09], [1, 0.86, 0.6], LAMP(3), 14); return S; },
  headLamp() { const S = new Shape(); S.box(0, 0, 0, 0.055, 0.045, 0.04, [0.08, 0.08, 0.08], DULL); S.path([[0, 0, -0.03], [0, 0, -0.055]], [0.036, 0.032], [1, 0.95, 0.8], LAMP(4), 12); return S; },
  lantern() { const S = new Shape(); S.slab(0, 0, 0, 0.09, 0.02, 0.09, [0.2, 0.12, 0.06], METAL); S.slab(0, 0.30, 0, 0.09, 0.03, 0.09, [0.2, 0.12, 0.06], METAL); S.path([[0, 0.03, 0], [0, 0.15, 0], [0, 0.27, 0]], [0.06, 0.075, 0.05], [1, 0.55, 0.16], LAMP(2.4), 12); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) S.slab(x * 0.08, 0.15, z * 0.08, 0.008, 0.14, 0.008, STEEL, METAL); return S; },
  // 線路をふさぐ岩
  rubble() { const S = new Shape(), R = makeRng(21); for (let i = 0; i < 17; i++) { const r = 0.20 + R() * 0.42, a = R() * 6.28, d = R() * 0.62, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.9, y = r * 0.6 + (0.62 - d) * 0.75 * R(); S.hull([[-0.9, 0.35], [-0.35, 0.95], [0.4, 0.85], [0.9, 0.3]].map(([k, w]) => Array.from({ length: 6 }, (_, j) => { const b = j / 6 * 6.28 + i, q = r * w * (0.8 + R() * 0.4); return [x + Math.cos(b) * q, y + k * r, z + Math.sin(b) * q]; })), [0.11, 0.095, 0.085].map((c) => c * (0.7 + i % 4 * 0.2)), [0.95, 0, 0]); } return S; },
  // 落ちかけた梁。くぐる
  lowbeam() { const S = new Shape(); S.path([[-3.2, 1.98, 0.1], [0, 1.72, 0], [3.2, 1.86, -0.1]], [0.17, 0.19, 0.17], PITWOOD, WOODM, 9); S.path([[-3.2, 2.45, -0.3], [3.2, 2.12, 0.25]], [0.12, 0.13], PITWOOD2, WOODM, 9); for (const x of [-1.9, -0.7, 0.6, 1.8]) S.path([[x, 1.9, 0], [x + 0.08, 1.52, 0.04]], [0.05, 0.02], PITWOOD2, WOODM, 6); for (const s of [-1.15, 1.15]) S.slab(s, 1.74, 0.20, 0.36, 0.06, 0.012, [1, 0.42, 0.05], LAMP(1.1)); return S; },
  // 線路が切れている所の目印
  gapsign() { const S = new Shape(); S.slab(0, 0.6, 0, 0.05, 0.6, 0.05, PITWOOD, WOODM); S.slab(0, 1.30, 0, 0.42, 0.20, 0.03, PITWOOD, WOODM); for (let i = -1; i < 2; i++) S.slab(i * 0.24, 1.30, 0.035, 0.07, 0.14, 0.006, [1, 0.35, 0.05], LAMP(1.4)); return S; },
  stone() { const S = new Shape(), R = makeRng(3); S.hull([[-0.12, 0.05], [-0.05, 0.13], [0.06, 0.12], [0.12, 0.05]].map(([y, w]) => Array.from({ length: 6 }, (_, j) => { const a = j / 6 * 6.28, q = w * (0.8 + R() * 0.4); return [Math.cos(a) * q, y, Math.sin(a) * q]; })), [0.16, 0.14, 0.12], [0.9, 0, 0]); return S; },
});
// 地底人。闇に慣れた白い体、大きな光る目。関節の長さは、ほかの人の形と同じ
Object.assign(CLIMBERS, {
  delverTorso() { const S = new Shape(), C = PALEFLESH, D = C.map((x) => x * 0.6); S.path([[0, -0.12, 0.01], [0, -0.02, 0.01], [0, 0.10, 0.01], [0, 0.22, 0.02], [0, 0.36, 0.05], [0, 0.47, 0.06], [0, 0.54, 0.03]], [0.09, 0.125, 0.105, 0.125, 0.175, 0.165, 0.07], C, FLESHM, 18); for (let i = 0; i < 6; i++) { S.path([[-0.13, 0.16 + i * 0.05, -0.02], [0, 0.145 + i * 0.05, -0.10 - i * 0.004], [0.13, 0.16 + i * 0.05, -0.02]], [0.012, 0.016, 0.012], D, FLESHM, 6); S.box(0, 0.06 + i * 0.075, 0.115 + Math.sin(i * 0.6) * 0.07, 0.022, 0.026, 0.028, D, FLESHM); } S.path([[0, -0.02, 0.01], [0, -0.14, 0.01], [0, -0.26, 0.0]], [0.135, 0.15, 0.17], [0.075, 0.05, 0.032], CLOTH, 12); S.path([[0, 0.50, 0.02], [0, 0.60, -0.05]], [0.055, 0.05], C, FLESHM, 10); return S; },
  delverHead() { const S = new Shape(), C = PALEFLESH; S.loft([[-0.21, 0.03, 0.03, 0.03], [-0.17, 0.075, 0.07, 0.05], [-0.08, 0.118, 0.125, 0.09], [0.02, 0.135, 0.15, 0.12], [0.12, 0.11, 0.125, 0.13], [0.19, 0.04, 0.05, 0.13]], C, FLESHM, 20); S.both((s) => { S.loft([[-0.165, 0.012, 0.012, 0.10, s * 0.062], [-0.150, 0.040, 0.044, 0.10, s * 0.064], [-0.11, 0.050, 0.055, 0.105, s * 0.066], [-0.07, 0.03, 0.03, 0.11, s * 0.066]], [0.85, 0.95, 0.70], LAMP(1.5), 14); S.hull([[0, 0.05], [0.10, 0.045], [0.24, 0.005]].map(([k, w]) => [[s * (0.12 + k), 0.13 + k * 0.7 + w, 0.03], [s * (0.12 + k), 0.13 + k * 0.7, 0.05], [s * (0.12 + k), 0.13 + k * 0.7 - w, 0.03], [s * (0.12 + k), 0.13 + k * 0.7, 0.02]]), C.map((x) => x * 0.8), FLESHM); }); S.box(0, 0.005, -0.155, 0.055, 0.014, 0.035, [0.05, 0.012, 0.012], HIDE); for (let i = -2; i < 3; i++) S.hull([[0.02, 0.010], [-0.018, 0.001]].map(([y, w]) => [[i * 0.021 + w, y, -0.185], [i * 0.021, y, -0.185 - w], [i * 0.021 - w, y, -0.185], [i * 0.021, y, -0.185 + w]]), [0.6, 0.55, 0.42], HIDE); return S; },
  delverArm: () => new Shape().path([[0, -0.05, 0], [0, 0, 0], [0, 0.12, 0], [0, 0.24, 0], [0, 0.32, 0]], [0.03, 0.058, 0.046, 0.036, 0.034], PALEFLESH, FLESHM, 12),
  delverFore() { const S = new Shape(); S.path([[0, -0.03, 0], [0, 0.04, 0], [0, 0.16, 0], [0, 0.27, 0], [0, 0.31, 0]], [0.028, 0.040, 0.034, 0.025, 0.034], PALEFLESH, FLESHM, 12); for (let i = -1; i < 2; i++) S.path([[i * 0.022, 0.30, 0], [i * 0.036, 0.38, -0.012], [i * 0.034, 0.47, -0.05]], [0.013, 0.012, 0.002], [0.20, 0.17, 0.15], HIDE, 6); return S; },
  delverThigh: () => new Shape().path([[0, -0.06, 0], [0, 0, 0], [0, 0.14, 0], [0, 0.32, 0], [0, 0.45, 0]], [0.04, 0.082, 0.072, 0.050, 0.044], PALEFLESH, FLESHM, 12),
  delverShin() { const S = new Shape(); S.path([[0, -0.04, 0], [0, 0.02, 0], [0, 0.14, 0.014], [0, 0.32, 0.004], [0, 0.42, 0]], [0.03, 0.048, 0.050, 0.030, 0.032], PALEFLESH, FLESHM, 12); S.path([[0, 0.41, 0.05], [0, 0.44, -0.04], [0, 0.45, -0.19]], [0.03, 0.045, 0.02], PALEFLESH, FLESHM, 10); return S; },
});

const Cave = {
  __proto__: Depot, ready: false, items: [], lamps: [], dirty: false, segs: [], X: [], Y: [], Z: [], H: [], holes: [], blocks: [], end: 0, carts: [],
  // ---- 道 ----
  build(seed, wave) {
    const R = makeRng(seed * 131 + 7), w = Math.min(wave, 10), ride = [300 + w * 12, 420 + w * 16], L = [['walk', 62], ['ride', ride[0]], ['walk', 64], ['ride', ride[1]], ['out', 26]]; let a = 0; this.seed = seed; this.segs = L.map(([kind, l], i) => { const o = { kind, a, b: a + l, i }; a += l; return o; }); this.end = a - 26; const N = this.N = a + 30;
    const A = [0, 1, 2, 3].map(() => [R() * 6.28, 0.011 + R() * 0.010]), B = [0, 1].map(() => [R() * 6.28, 0.030 + R() * 0.015]); this.halls = [];
    for (const g of this.segs) if (g.kind === 'ride') for (const f of g.i === 1 ? [0.52] : [0.26, 0.68]) this.halls.push({ a: Math.round(g.a + (g.b - g.a) * f), b: Math.round(g.a + (g.b - g.a) * f) + 78, d: 13 + R() * 6 });
    const X = this.X = [0], Y = this.Y = [0], Z = this.Z = [0], H = this.H = []; this.S = [];
    for (let i = 0; i <= N; i++) { const g = this.seg(i), rides = g.kind === 'ride' ? smooth(0, 26, i - g.a) * smooth(0, 30, g.b - i) : 0, y = (Math.sin(i * A[0][1] + A[0][0]) * 0.55 + Math.sin(i * A[1][1] * 2.1 + A[1][0]) * 0.42) * smooth(0, 30, i), sl = -0.035 - rides * (0.12 + 0.20 * Math.sin(i * B[0][1] + B[0][0]) * Math.sin(i * B[1][1] * 0.4 + 1)); H.push(i > this.end - 48 ? H[Math.floor(this.end - 48)] : y); this.S.push(sl); X.push(X[i] - Math.sin(H[i])); Y.push(Y[i] + sl); Z.push(Z[i] - Math.cos(H[i])); }
    this.lamps = []; this.glows = []; for (const g of this.segs) for (let s = g.a + 9; s < g.b - 5; s += g.kind === 'walk' ? 21 + R() * 8 : 44 + R() * 22) if (!this.hall(s) && g.kind !== 'out') { const u = (R() < 0.5 ? -1 : 1) * (this.half(s) - 0.42); this.lamps.push({ s, u, p: this.W(s, u, 1.75), r: 9, c: [3.4, 1.55, 0.42], f: R() * 9, dead: g.kind === 'walk' && R() < 0.35 }); }
    for (let i = 0; i < N * 0.5; i++) { const s = R() * N, sd = R() < 0.5 ? -1 : 1; if (R() < 0.35 && !this.hall(s)) for (let q = 0; q < 5; q++) this.glows.push({ s: s + R() * 1.2, p: this.W(s + R() * 1.2, sd * (this.half(s) - 0.1), 0.1 + R() * 0.7), r: 0.02 + R() * 0.03 }); } this.glows.sort((x, y) => x.s - y.s);
    this.dirty = true; return this;
  },
  seg(s) { return this.segs.find((g) => s < g.b) || this.segs[this.segs.length - 1]; },
  hall(s) { return this.halls.find((h) => s > h.a && s < h.b); },
  deep(s) { let k = 0; for (const h of this.halls) k = Math.max(k, smooth(h.a, h.a + 9, s) * smooth(h.b, h.b - 9, s)); return k; },
  half(s) { const g = this.seg(s), e = Math.min(s - g.a, g.b - s), w = g.kind === 'walk' ? lerp(2.7, 3.7 + Math.sin(s * 0.21) * 0.7, smooth(0, 9, e)) : 2.7; return lerp(w, 15, this.deep(s)); },
  roof(s) { const g = this.seg(s), e = Math.min(s - g.a, g.b - s), h = g.kind === 'walk' ? 3.3 + smooth(0, 9, e) * (0.5 + 0.4 * Math.sin(s * 0.17)) : 3.3; return lerp(h, 11, this.deep(s)); },
  at(A, s) { s = clamp(s, 0, this.N); const i = Math.min(this.N - 1, Math.floor(s)); return lerp(A[i], A[i + 1], s - i); },
  yaw(s) { return this.at(this.H, s); }, slope(s) { return this.at(this.S, s); },
  C(s) { return [this.at(this.X, s), this.at(this.Y, s), this.at(this.Z, s)]; },
  W(s, u, h = 0) { const c = this.C(s), y = this.yaw(s); return [c[0] + Math.cos(y) * u, c[1] + h, c[2] - Math.sin(y) * u]; },
  // 世界の点から、道のりと左右を求める。near は、だいたいの道のり
  find(p, near) { let s = clamp(near, 0, this.N); for (let i = 0; i < 4; i++) { const c = this.C(s), y = this.yaw(s), dx = p[0] - c[0], dz = p[2] - c[2]; s = clamp(s + clamp(-dx * Math.sin(y) - dz * Math.cos(y), -8, 8), 0, this.N); } const c = this.C(s), y = this.yaw(s); return [s, (p[0] - c[0]) * Math.cos(y) - (p[2] - c[2]) * Math.sin(y)]; },
  slide(p, near, r = 0.42) { const [s, u] = this.find(p, near), w = this.half(s) - r - 0.15, v = clamp(u, -w, w), q = this.W(s, v); p[0] = q[0]; p[2] = q[2]; p[1] = q[1]; return [s, v]; },

  // ---- 形 ----
  shape() {
    const S = new Shape(), R = makeRng(this.seed + 5), n = CAVE.seg, rows = [], nor = [], wob = (p, a) => (N3(p[0] * 0.55, p[1] * 0.55, p[2] * 0.55) - 0.42) * a + (N3(p[0] * 1.7, p[1] * 1.7, p[2] * 1.7) - 0.5) * a * 0.45;
    for (let s = 0; s <= this.end + 26; s++) { const w = this.half(s), t = this.roof(s), k = this.deep(s), dp = k * (this.hall(s)?.d || 0), row = []; for (let j = 0; j < n; j++) { let u, h; if (j < 8) { u = lerp(-1, 1, j / 7) * w; h = -dp; } else { const a = (j - 7) / (n - 7) * Math.PI, c = Math.cos(a), q = Math.sin(a); u = Math.sign(c) * Math.pow(Math.abs(c), 0.62) * w * (1 + 0.12 * q); h = Math.pow(q, 0.72) * (t + dp) - dp; } const p = this.W(s, u, h), a = 0.55 + k * 2.6; if (j > 7) { const d = wob(p, a), l = Math.hypot(u, h - t * 0.4) || 1; const v = this.W(s, u + u / l * d, h + (h - t * 0.4) / l * d); row.push(v); } else row.push([p[0], p[1] + (N3(p[0] * 1.2, 3, p[2] * 1.2) - 0.75) * (0.12 + k * 1.6), p[2]]); } rows.push(row); }
    const M = rows.length; for (let i = 0; i < M; i++) nor.push(rows[i].map((p, j) => { const a = rows[Math.min(M - 1, i + 1)][j], b = rows[Math.max(0, i - 1)][j], c = rows[i][(j + 1) % n], d = rows[i][(j + n - 1) % n]; return V.norm(V.cross(minus(c, d), minus(a, b))); }));
    const obox = (s, u, h, a, b, c, col, mat, lean = 0, len = 0) => { const y = this.yaw(s), sl = len ? this.slope(s) : 0, q = Space.turnTo(y, Math.atan(sl), lean), o = this.W(s, u, h); for (let k = 0; k < 3; k++) for (const g of [-1, 1]) { const m = [0, 0, 0]; m[k] = g; const nn = Q.rot(q, m), H = [a, b, c], x = (k + 1) % 3, w = (k + 2) % 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[k] = g * H[k]; p[x] = i * H[x]; p[w] = j * H[w]; const v = Q.rot(q, p); S.d.push(o[0] + v[0], o[1] + v[1], o[2] + v[2], ...nn, ...col, ...mat); } } };
    this.from = []; const last = this.end + 26;
    for (let i = 0; i < M; i++) {
      this.from.push(S.d.length / 12); if (i + 1 < M) for (let j = 0; j < n; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const J = (j + b) % n, p = rows[i + a][J], m = nor[i + a][J], low = J < 8, edge = low && (J === 0 || J === 7) || !low && (J === 8 || J === n - 1) ? 0.55 : 1, c = (low ? [0.115, 0.090, 0.070] : [0.150, 0.122, 0.100]).map((x) => x * edge * (0.7 + N3(p[0] * 0.3, p[1] * 0.3, p[2] * 0.3) * 0.7)); S.d.push(...p, ...m, ...c, 0.95, 0, 0); }
      const s = i, k = this.deep(s), cut = this.gapAt(s); if (s >= last - 4) continue;
      // まくら木と線路。広い空洞では、木で組んだ橋の上を通る
      const rail = this.seg(s).kind !== 'walk' || s > this.seg(s).b - 9 || s < this.seg(s).a + 12 && s > 20;
      if (!cut) { for (const q of [0.2, 0.75]) if (rail || R() < 0.5) obox(s + q, rail ? 0 : (R() - 0.5) * 0.7, 0.03, k > 0.3 ? 2.2 : 2.0, 0.045, 0.10, R() < 0.5 ? PITWOOD : PITWOOD2, WOODM, 0, 1); for (const L of [-1, 1]) for (const g of [-0.42, 0.42]) if (rail || L > 0 && R() < 0.75) obox(s + 0.5, L * CAVE.lane + g, 0.12, 0.032, 0.05, 0.52, RAILC, RAILM, 0, 1); if (k > 0.25) { for (const u of [-1.9, 0, 1.9]) obox(s + 0.5, u, -0.12, 0.10, 0.11, 0.52, PITWOOD2, WOODM, 0, 1); if (s % 5 === 0) { const D = k * (this.hall(s)?.d || 0); for (const u of [-1, 1]) obox(s, u * 2.1, -D / 2, 0.14, D / 2, 0.14, PITWOOD, WOODM, u * 0.05); for (let y = 2.5; y < D; y += 3.4) { obox(s, 0, -y, 2.3, 0.10, 0.08, PITWOOD2, WOODM); obox(s, 0, -y - 1.6, 2.7, 0.07, 0.06, PITWOOD2, WOODM, (y | 0) % 2 ? 0.6 : -0.6); } } } }
      // 坑道を支える木
      if (k < 0.02 && i % 6 === 3 && s < this.end - 1) { const w = Math.min(this.half(s) - 0.40, 3.0), t = this.roof(s) - 0.42, bad = R() < 0.18; for (const u of [-1, 1]) obox(s, u * w, t / 2 - 0.05, 0.13, t / 2 + 0.05, 0.13, PITWOOD.map((x) => x * (0.7 + R() * 0.6)), WOODM, u * 0.04); obox(s, 0, t + 0.05, w + 0.25, 0.14, 0.15, PITWOOD.map((x) => x * (0.7 + R() * 0.6)), WOODM, bad ? 0.07 : (R() - 0.5) * 0.03); if (R() < 0.4) obox(s, (R() < 0.5 ? -1 : 1) * (w - 0.4), t - 0.35, 0.55, 0.07, 0.07, PITWOOD2, WOODM, 0.75); }
      if (k < 0.02 && R() < 0.35) { const u = (R() < 0.5 ? -1 : 1) * (this.half(s) - 0.35); for (let q = 0; q < 3; q++) obox(s + R(), u + (R() - 0.5) * 0.4, 0.10 + R() * 0.08, 0.10 + R() * 0.16, 0.08 + R() * 0.12, 0.10 + R() * 0.16, [0.05, 0.047, 0.045].map((x) => x * (0.6 + (i * 7 + q * 3) % 5 * 0.3)), [0.95, 0, 0], R() * 3); }
      if (this.seg(s).kind === 'walk' && R() < 0.12) { const u = (R() < 0.5 ? -1 : 1) * (this.half(s) - 0.7); obox(s, u, 0.34, 0.30, 0.34, 0.42, PITWOOD, WOODM, 0); obox(s, u, 0.69, 0.33, 0.03, 0.45, PITWOOD2, WOODM, 0.06); }
    }
    this.from.push(S.d.length / 12); return S;
  },
  gapAt(s) { return this.blocks.find((b) => b.kind === 'gap' && s >= b.s - 0.5 && s < b.s + b.l - 0.5); },
  init() {
    const gl = Render.gl, X = Cosmos; X.base(); this.ready = true; for (const [K, L] of [[SHAPES, ['minecart', 'cartLamp', 'headLamp', 'lantern', 'rubble', 'lowbeam', 'gapsign', 'stone', 'medkit']], [BEASTS, ['gunArm']], [CLIMBERS, Object.keys(CLIMBERS).filter((k) => /^(hero|delver)/.test(k))]]) for (const k of L) if (!X.mesh[k]) X.add(k, K[k]());
    this.prog = Render.program(MODEL_VS, CAVE_FS); this.vao = gl.createVertexArray(); this.buf = gl.createBuffer(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12); } gl.bindVertexArray(null);
    this.grid = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.grid); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); X.wrap(gl.TEXTURE_2D, gl.NEAREST);
  },
  frame(cam, time, o) {
    const gl = Render.gl, X = Cosmos, W = Render.canvas, bind = (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); }; Render.resize(); X.size(W.width, W.height, Touch.on ? 0.8e6 : 1.45e6); const w = X.w, h = X.h;
    if (this.dirty) { this.dirty = false; const d = new Float32Array(this.shape().d); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); }
    gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clearColor(0, 0, 0, 1); const vp = M4.mul(M4.perspective(cam.fov, w / h, 0.07, 200), M4.view(cam.right, cam.up, cam.fwd, cam.p)), u = this.prog.u, L = o.lights;
    gl.bindFramebuffer(gl.FRAMEBUFFER, X.ms); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(this.prog.p); bind(2, this.grid); bind(3, this.grid); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.p); gl.uniform1f(u.uMirror, 0); gl.uniform1i(u.uGrid, 2); gl.uniform1i(u.uRef, 3); Downtown.use(u, false); gl.uniform2f(u.uRes, w, h); gl.uniform4f(u.uG, 0, 0, 1, 1); gl.uniform3f(u.uFog, 0.004, 0.0035, 0.003); gl.uniform1f(u.uAlarm, 0); gl.uniform3f(u.uFlashC, 1.6, 1.3, 1.0);
    const P = new Float32Array(44), K = new Float32Array(33), D = new Float32Array(44); L.forEach((l, i) => { P.set([...l.p, l.r], i * 4); K.set(l.c, i * 3); if (l.dir) D.set([...l.dir, l.cut], i * 4); }); gl.uniform4fv(u.uL, P); gl.uniform3fv(u.uLC, K); gl.uniform4fv(u.uLD, D); gl.uniform1i(u.uN, L.length); const B = new Float32Array(30); o.blobs.slice(0, 10).forEach((b, i) => B.set(b, i * 3)); gl.uniform3fv(u.uB, B); gl.uniform1i(u.uBN, Math.min(10, o.blobs.length));
    gl.uniform3f(u.uP, 0, 0, 0); gl.uniform4f(u.uQ, 0, 0, 0, 1); gl.uniform3f(u.uS, 1, 1, 1); gl.uniform1f(u.uLevel, 1); gl.uniform1f(u.uFlash, 0); gl.uniform1f(u.uGlow, 1); gl.bindVertexArray(this.vao); { const n = this.from.length - 1, a = clamp(Math.floor(o.s) - 24, 0, n), b = clamp(Math.floor(o.s) + 95, 0, n); gl.drawArrays(gl.TRIANGLES, this.from[a], this.from[b] - this.from[a]); } gl.uniform1f(u.uLevel, 0);
    for (const it of this.items) { const m = X.mesh[it.mesh]; gl.uniform3fv(u.uP, it.p); gl.uniform4fv(u.uQ, it.q); gl.uniform3fv(u.uS, it.s); gl.uniform1f(u.uFlash, it.flash || 0); gl.uniform1f(u.uGlow, it.glow ?? 1); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); }
    gl.depthMask(false); X.sparks(vp, cam); bind(3, null); bind(2, null); const Lv = X.levels; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, X.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, Lv[0].f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); X.finish(Lv[0], W.width, W.height, time);
  },
};
