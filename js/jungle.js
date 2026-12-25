'use strict';
// 密林の景色。森（js/grove.js）の描き方を土台に、地形、水面、葉、色を置きかえる。
//   曲がりくねった川の両岸に巨木が立ち、太い枝が川の上へ張り出す。その枝から、つるが下がっている
//   d は進んだ距離（-Z の向き）、u は川の中心からの横のずれ
const RIVER = { row: 21, lane: 8.2, top: 27 };
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const JUNGLE_LAND = `
float mid(float z){ return 16.0*sin(z*0.009)+7.0*sin(z*0.021+1.0)-5.89; }
float land(vec2 p){ float a = abs(p.x-mid(p.y)+1.4*sin(p.y*0.13)+0.9*sin(p.y*0.31+sign(p.x-mid(p.y))*1.7)); return -1.7+3.0*smoothstep(8.5,14.5,a)+3.4*smoothstep(17.0,60.0,a)+smoothstep(10.0,17.0,a)*(0.7*sin(p.x*0.09+p.y*0.05)+0.35*sin(p.x*0.23-p.y*0.19)); }`;
const JUNGLE_WATER = `
  float dp = -land(p); if(dp>0.0){      // 川。にごった水に、空と葉が映る
    float t = uTime; vec2 e = vec2(0.22,0.0);
    #define WV(q) (texture(uTex,(q)*0.045+vec2(0.0,-t*0.020)).r+0.42*texture(uTex,(q)*0.16+vec2(t*0.012,-t*0.045)).r+0.12*texture(uTex,(q)*0.55+vec2(-t*0.03,-t*0.09)).b)
    float w0 = WV(p), calm = 1.0/(1.0+dist*0.025); vec3 wn = normalize(vec3((w0-WV(p+e.xy))*calm,0.36,(w0-WV(p+e.yx))*calm)), rf = reflect(-v,wn); rf.y = abs(rf.y)+0.02;
    vec2 q = (p+rf.xz*(24.0/max(rf.y,0.10)))*0.021; float leaf = smoothstep(0.15,0.80,textureLod(uTop,q,2.5).a*0.9+textureLod(uTop,q.yx*2.3,2.5).a*0.35); vec3 rc = mix(vec3(0.62,0.70,0.52)*(0.6+0.7*pow(max(dot(rf,uSun),0.0),6.0)),vec3(0.028,0.046,0.014),leaf*0.92); rc = mix(mist(rf)*0.55,rc,smoothstep(0.02,0.45,rf.y));
    float fr = 0.05+0.95*pow(1.0-max(dot(wn,v),0.0),4.0), ws = sunAt(vec3(p.x,0.0,p.y)); vec3 mud = mix(vec3(0.105,0.085,0.040),vec3(0.026,0.040,0.020),smoothstep(0.0,1.1,dp))*(sky(wn)*1.6+SUNC*ws*0.28);
    vec3 wc = mix(mud,rc,fr)+min(SUNC*ws*(pow(max(dot(wn,normalize(v+uSun)),0.0),520.0)*1.5+0.03*pow(max(dot(rf,uSun),0.0),12.0)),vec3(2.2,1.8,1.3)); float foam = smoothstep(0.62,0.80,texture(uTex,p*0.33+vec2(0.0,-t*0.06)).b*0.6+texture(uTex,p*0.09+vec2(0.0,-t*0.03)).r*0.5)*smoothstep(0.55,0.0,dp); wc += vec3(0.30,0.32,0.26)*foam*(0.35+ws); c = mix(c*0.55,wc,smoothstep(0.0,0.10,dp)); }
  o = veil(c,vW,1.0); }`;
const swap = (s, list) => list.reduce((t, [a, b]) => t.split(a).join(b), s);

const Jungle = {
  __proto__: Grove, ready: false, items: [], kinds: {}, trees: new Map(), last: null, was: null, watch: null, way: [], hung: new Map(), seed: 3,
  mod: (s) => swap(s, [
    ['float land(vec2 p){ return 1.7*sin(p.x*0.021+1.3*sin(p.y*0.013))+1.3*sin(p.y*0.027+0.7)+0.35*sin(p.x*0.085+p.y*0.06); }', JUNGLE_LAND],
    ['return smoothstep(0.510,0.68,a*0.62+b*0.45);', 'return smoothstep(0.510,0.68,a*0.62+b*0.45+0.11*(1.0-smoothstep(5.0,20.0,abs(q.x-mid(q.y)))));'],      // 川の上は葉が少なく、光が多く入る
    ['vec3(0.050,0.072,0.064),vec3(0.105,0.140,0.115)', 'vec3(0.046,0.092,0.050),vec3(0.150,0.205,0.125)'], ['*0.0098*', '*0.0088*'],
    ['mix(vec3(0.46,0.58,0.50),vec3(0.66,0.70,0.42),vR)', 'mix(vec3(0.46,0.80,0.34),vec3(0.92,1.18,0.34),vR)'], ['alb = mix(vec3(l),alb,0.80);', 'alb = mix(vec3(l),alb,1.12);'], ['mix(vec3(1.05,1.08,0.72),vec3(1.30,1.18,0.55),vR*vR*0.8)', 'mix(vec3(0.80,1.10,0.60),vec3(1.10,1.25,0.48),vR*vR*0.8)'],
    ['float h = land(p), e = 0.5;', 'float h = max(land(p),0.0), e = 0.5;'], ['vW = vec3(p.x,h,p.y);', 'vW = vec3(p.x,h,p.y);'],
    ['*pow(1.0-max(dot(n,v),0.0),4.0)*ao; o = veil(c,vW,1.0); }', '*pow(1.0-max(dot(n,v),0.0),4.0)*ao;' + JUNGLE_WATER],
  ]),
  cx: (z) => 16 * Math.sin(z * 0.009) + 7 * Math.sin(z * 0.021 + 1) - 5.89,
  floor(x, z) { const a = Math.abs(x - this.cx(z) + 1.4 * Math.sin(z * 0.13) + 0.9 * Math.sin(z * 0.31 + Math.sign(x - this.cx(z)) * 1.7)); return -1.7 + 3 * smooth(8.5, 14.5, a) + 3.4 * smooth(17, 60, a) + smooth(10, 17, a) * (0.7 * Math.sin(x * 0.09 + z * 0.05) + 0.35 * Math.sin(x * 0.23 - z * 0.19)); },
  yaw(d) { const z = -d; return Math.atan(16 * 0.009 * Math.cos(z * 0.009) + 7 * 0.021 * Math.cos(z * 0.021 + 1)); },
  groves: new Map(),
  clear(seed) { this.seed = seed; this.way = []; this.hung.clear(); this.trees.clear(); this.groves.clear(); this.last = this.was = null; },

  // ---- 川に沿った並び。k 番目の列に、枝を張り出す巨木と、つるがある ----
  row(k) {
    const r = (n) => this.rnd(k, 5, n + 300), s = (k & 1 ? 1 : -1) * (r(1) < 0.2 ? -1 : 1), z = -k * RIVER.row, c = this.cx(z);
    return { k, s, z, c, x: c + s * (20 + r(2) * 2.5), r: 2.5 + r(3) * 1.0, h: 50 + r(4) * 12, X: c - s * (21 + r(5) * 4), R: 1.5 + r(6) * 1.1, top: RIVER.top + (r(7) - 0.5) * 2.4, a: r(8) * 6.28, w: r(9) };
  },
  bough(o, u) { const t = clamp((o.s * u + 14) / 33, 0, 1); return o.top + 1.3 * Math.sin(t * Math.PI) - 1.6 * t; },      // 枝の高さ
  // 必ず通れる道。となりの列へは、1つ横までしか動かない
  main(k) { const W = this.way; if (k < 0) return 0; while (W.length <= k) { const n = W.length, a = n ? W[n - 1] : 0, g = this.run(n), t = n > g.s && n <= g.e ? 0.5 : this.rnd(n, 9, 400); W.push(n < 4 ? 0 : clamp(a + (t < 0.36 ? -1 : t > 0.64 ? 1 : 0), -1, 1)); } return W[k]; },
  vines(k) {
    let v = this.hung.get(k); if (v) return v; v = []; const o = this.row(k), m = this.main(k);
    const g = this.run(k); for (const i of [-1, 0, 1]) { if (i === m && k > g.s && k < g.e) continue; if (i !== m && this.rnd(k, i + 20, 401) > 0.46) continue; const u = i * RIVER.lane + (this.rnd(k, i + 20, 402) - 0.5) * 2, q = o.z + (this.rnd(k, i + 20, 403) - 0.5) * 2; v.push({ k, i, u, main: i === m, p: [o.c + u, this.bough(o, u) - 0.35, q], L: 17.5 + this.rnd(k, i + 20, 404) * 3, s: this.rnd(k, i + 20, 405), sway: 0 }); }
    if (this.hung.size > 80) for (const n of this.hung.keys()) if (n < k - 12) this.hung.delete(n); this.hung.set(k, v); return v;
  },
  // ---- 川の中に立つ、上に乗れる木 ----
  // 9列ごとに、つるの代わりに木が並ぶ区間がある。s 列のつるから枝へ降り、枝を渡って、e 列のつるへ移る
  run(k) { const b = Math.floor(k / 9), s = b * 9 + (b ? 2 : 1) + (this.rnd(b, 3, 410) * 2 | 0); return { b, s, e: s + (this.rnd(b, 3, 411) < 0.5 ? 3 : 4) }; },
  limbs(b) {
    let v = this.groves.get(b); if (v) return v; v = []; if (b < 0) return v; const S = RIVER.row, r = (n, m) => this.rnd(b * 31 + n, 7, 412 + m);
    const add = (d0, d1, u, y, w, run) => { const at = (d, y) => [this.cx(-d) + u, y, -d], a = at(d0, y), e = at(d1, y + (r(w * 99 | 0, 5) - 0.5) * 0.5), t = minus(e, a), L = Math.hypot(t[0], t[2]); v.push({ a, b: e, L, dir: [t[0] / L, 0, t[2] / L], w, run, side: w < 0.5 ? -1 : 1, r: 0.76 + w * 0.12 }); };
    const g = this.run(b * 9), n = g.e - g.s, D = n * S, W = n === 3 ? [1.35, 1, 0.8] : [1.25, 0.95, 1, 0.8], sum = W.reduce((x, y) => x + y), all = D - 8.5 - 5 - 7.6 * (n - 1); let d = g.s * S + 8.5;
    W.forEach((q, i) => { const l = all * q / sum, u = this.main(g.s) * RIVER.lane + (r(i, 0) - 0.5) * (i && i < n - 1 ? 4.4 : 1.6); add(d, d + l, u, 9.7 + (r(i, 1) - 0.5) * 1.1, r(i, 2), true); d += l + 7.6; });
    for (let k = b * 9; k < b * 9 + 8; k++) { if (k < 2 || k >= g.s - 1 && k <= g.e || r(k % 9 + 10, 0) > 0.42) continue; const c = [-1, 0, 1].filter((i) => i !== this.main(k) && i !== this.main(k + 1)), i = c[c.length * r(k % 9 + 10, 1) | 0]; if (i === undefined) continue; add(k * S + 5, k * S + 17.5, i * RIVER.lane, 9.6 + r(k % 9 + 10, 2) * 0.8, r(k % 9 + 10, 3), false); }      // 道からそれた所にも、1本ずつ立つ
    this.groves.set(b, v); return v;
  },
  near(d, R = 60) { const o = []; for (let b = Math.floor((d - R) / (9 * RIVER.row)); b <= Math.floor((d + R) / (9 * RIVER.row)); b++) for (const l of this.limbs(b)) if (-l.b[2] > d - R && -l.a[2] < d + R) o.push(l); return o; },
  // 枝の上の面。s は根もと側の端からの長さ
  deck(o, s) { const t = clamp(s / o.L, 0, 1); return [lerp(o.a[0], o.b[0], t), lerp(o.a[1], o.b[1], t), lerp(o.a[2], o.b[2], t)]; },
  tree(i, k) {      // 奥の木
    const key = i * 100003 + k; let t = this.trees.get(key); if (t !== undefined) return t; const C = 17, r = (n) => this.rnd(i, k, n), x = (i + 0.1 + r(1) * 0.8) * C, z = (k + 0.1 + r(2) * 0.8) * C; t = null;
    if (Math.abs(x - this.cx(z)) > 28 && r(3) < 0.62) { const b = r(4); t = { x, z, r: 0.7 + b * b * 2.0, h: 36 + r(5) * 22, a: r(6) * 6.28, s: r(7), y: this.floor(x, z) }; } if (this.trees.size > 9000) this.trees.clear(); this.trees.set(key, t); return t;
  },
  around(x, z, R, fn) { const C = 17; for (let i = Math.floor((x - R) / C); i <= Math.floor((x + R) / C); i++) for (let k = Math.floor((z - R) / C); k <= Math.floor((z + R) / C); k++) { const t = this.tree(i, k); if (t) fn(t); } },

  init() { Grove.init.call(this); const X = Cosmos; for (const k in CLIMBERS) if (!X.mesh[k]) X.add(k, CLIMBERS[k]()); for (const k of ['gunArm']) if (!X.mesh[k]) X.add(k, BEASTS[k]()); },
  // 幅の広い葉の枝。ほかの葉は森と同じ物を使う
  leaf(kind) {
    if (kind !== 1) return Grove.leaf.call(this, kind);
    const W = 512, H = 1024, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), R = makeRng(14); c.width = W; c.height = H; x.lineCap = 'round';
    const stem = (a, b, d, e, w) => { x.lineWidth = w; x.strokeStyle = 'rgb(86,88,44)'; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); };
    const blade = (px, py, g, l, w) => { const L = 82 + R() * 74, col = (k) => `rgb(${L * 0.60 * k | 0},${(L + 36) * k | 0},${L * 0.34 * k | 0})`; x.save(); x.translate(px, py); x.rotate(g); for (const s of [-1, 1]) { x.fillStyle = col(s > 0 ? 1.08 : 0.86); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * 0.20, s * w, l * 0.65, s * w * 0.95, l, 0); x.closePath(); x.fill(); } x.strokeStyle = `rgba(${L + 60 | 0},${L + 85 | 0},${L * 0.7 | 0},.75)`; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(l * 0.95, 0); x.stroke(); x.lineWidth = 0.9; x.strokeStyle = `rgba(${L + 30 | 0},${L + 58 | 0},50,.5)`; for (let i = 1; i < 7; i++) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(l * i / 8, 0); x.lineTo(l * (i / 8 + 0.12), s * w * 0.6); x.stroke(); } x.restore(); };
    stem(W / 2, 0, W / 2, H * 0.9, 8);
    for (let i = 0; i < 13; i++) for (const s of [-1, 1]) { const t = 0.03 + (i + R() * 0.5) / 13 * 0.85, y = t * H, l = W * 0.40 * (1.05 - t * 0.55) * (0.7 + R() * 0.35), a = 0.45 + R() * 0.45, ex = W / 2 + s * Math.cos(a) * l, ey = y + Math.sin(a) * l; stem(W / 2, y, ex, ey, 3.5); for (let j = 1; j < 5; j++) { const u = j / 4.4, bx = lerp(W / 2, ex, u), by = lerp(y, ey, u); for (const q of [-1, 1]) blade(bx, by, (s > 0 ? a : Math.PI - a) + q * (0.7 + R() * 0.4), 62 + R() * 40, 17 + R() * 9); } blade(ex, ey, s > 0 ? a : Math.PI - a, 80, 24); }
    blade(W / 2, H * 0.88, Math.PI / 2, 112, 30);
    const d = x.getImageData(0, 0, W, H), p = d.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 200) { const k = p[i + 3] / 200; [66, 122, 38].forEach((m, j) => { p[i + j] = p[i + j] * k + m * (1 - k); }); } x.putImageData(d, 0, 0); return c;
  },

  gather(eye, yaw) {
    const Lw = this.last; if (Lw && Math.hypot(eye[0] - Lw.x, eye[2] - Lw.z) < 7 && Math.abs(yaw - Lw.yaw) < 0.12) return; this.last = { x: eye[0], z: eye[2], yaw };
    const K = this.kinds, F = [-Math.sin(yaw), -Math.cos(yaw)], X = eye[0], Z = eye[2], low = Touch.on, far = low ? 150 : 200, see = (x, z, r, m = 14) => { const a = x - X, b = z - Z, l = Math.hypot(a, b); return l < m + 8 || (l < r && (a * F[0] + b * F[1]) > l * 0.30 - m); }, turn = (a, b, c) => Q.mul(Q.yaw(a), Q.mul([0, 0, Math.sin(b / 2), Math.cos(b / 2)], [Math.sin(c / 2), 0, 0, Math.cos(c / 2)])), put = (k, x, y, z, sx, sy, sz, q, r) => K[k].d.push(x, y, z, sx, sy, sz, q[0], q[1], q[2], q[3], r), frac = (x) => x - Math.floor(x);
    for (const k in K) K[k].d.length = 0;
    const span = (kind, a, b, r, seed) => { const d = b.map((x, i) => x - a[i]), l = V.len(d), q = Q.up(d); if (kind === 'log') put('log', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, l, r, q, seed); else put(kind, ...a, r, l, r, q, seed); };
    const crown = (x, y, z, r, h, s, a0, n, l0, from) => { for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, w = frac(i * 0.618 + s), a = i * 2.4 + a0, l = l0 * (0.7 + 0.6 * w), R = r * 0.8; put('bough', x + Math.cos(a) * R, y + h * (from + (0.94 - from) * u), z - Math.sin(a) * R, l, l, l, turn(a, 0.10 - w * 0.5, (w - 0.5) * 0.8), frac(i * 0.37 + s)); } };
    const k0 = Math.floor(-Z / RIVER.row), n = Math.ceil(far / RIVER.row);
    for (let k = k0 - 2; k <= k0 + n; k++) {
      const o = this.row(k); if (!see(o.c, o.z, far, 30)) continue; const y = this.floor(o.x, o.z), Y = this.floor(o.X, o.z), near = Math.abs(o.z - Z), D = [o.s, 0, 0];
      put('trunk', o.x, y - 0.4, o.z, o.r, o.h * 1.5, o.r, turn(o.a, 0, 0), o.w); put('trunk', o.X, Y - 0.4, o.z, o.R, o.h * 1.3, o.R, turn(o.a + 2, 0, 0), frac(o.w * 7));
      const at = (u) => [o.c + o.s * u, this.bough(o, o.s * u), o.z], P = [at(20), at(9), at(-3), at(-14)]; [[0, 1, 0.80], [1, 2, 0.60], [2, 3, 0.42]].forEach(([a, b, r]) => { const e = V.norm(P[b].map((x, i) => x - P[a][i])); span('log', P[b].map((x, i) => x + e[i] * 0.4), P[a], r, o.w); });
      crown(o.x, y, o.z, o.r, o.h, o.w, o.a, low ? 9 : 16, 7.5, 0.62); crown(o.X, Y, o.z, o.R, o.h * 0.9, o.w * 3, o.a + 1, low ? 8 : 14, 7, 0.40);
      if (near < (low ? 90 : 150)) for (let i = 0; i < (low ? 9 : 17); i++) { const w = frac(i * 0.618 + o.w), u = lerp(-14, 17, (i + w * 0.6) / 17), q = at(u), l = 2.6 + w * 2.6, a = i * 2.4; put('bough', q[0], q[1] + 0.2, q[2], l, l, l, turn(a, 0.35 - w * 0.5, 0), frac(i * 0.37 + w)); if (i % 3 === 0 && near < 80) { const s = 0.9 + w * 0.8; put('fern', q[0], q[1] + 0.35, q[2], s, s, s, turn(a, 0, 0), w); } }      // 枝の上の葉と、着生したシダ
      if (near < (low ? 70 : 130)) for (let i = 0; i < (low ? 5 : 10); i++) { const w = frac(i * 0.618 + o.w * 5), u = i & 1 ? 12.5 + w * 6 : -11 - w * 3, q = at(u), l = 6 + frac(w * 7) * 13; put('stick', q[0], q[1], q[2] + (w - 0.5), 0.045 + w * 0.05, l, 0.045 + w * 0.05, Q.up([(w - 0.5) * 0.12, -1, (frac(w * 3) - 0.5) * 0.12]), w); if (i % 3 === 0) put('bough', q[0], q[1] - l * 0.6, q[2], 1.6, 2, 2, Q.up([0.2, -1, 0.1]), w); }      // 飾りの細いつる
      if (near < 80) for (const [x, z, r, a0] of [[o.x, o.z, o.r, o.a], [o.X, o.z, o.R, o.a + 1]]) for (let i = 0; i < 7; i++) { const a = a0 + i * 0.9, R = r * 1.8 + 0.4 + frac(i * 0.31 + o.w) * 0.8, px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R, h = this.floor(px, pz), s = 1.2 + frac(i * 0.43 + o.w) * 1.1; if (h > 0.1) put('fern', px, h - 0.05, pz, s, s, s, turn(a, 0, 0), frac(i * 0.29 + o.w)); const hy = 4 + i * 2.3; put('fern', x + Math.cos(a) * r * 0.9, y + hy, z - Math.sin(a) * r * 0.9, 0.8, 0.8, 0.8, turn(a, -0.9, 0), w0(i, o.w)); }      // 根もとと幹のシダ
    }
    for (const o of this.near(-Z + far * 0.4, far * 0.62)) {      // 上に乗れる木。水から立つ幹が、前と後ろへ太い枝を張る
      const at = (s, down) => { const p = this.deck(o, s); p[1] -= down; return p; }, m = at(o.L / 2, 1.2), sd = o.side, R = [-o.dir[2], 0, o.dir[0]], foot = [m[0] + R[0] * sd * 0.9, this.floor(m[0], m[2]) - 0.5, m[2]]; if (!see(m[0], m[2], far, 24)) continue; const l = Math.hypot(m[0] - X, m[2] - Z);
      span('log', foot, plus(m, [0, 0.1, 0]), 1.05, o.w); for (let i = 0; i < 5; i++) { const a = i * 1.257 + o.w * 6; span('log', [foot[0] + Math.cos(a) * 2.2, foot[1], foot[2] + Math.sin(a) * 2.2], [foot[0] + (m[0] - foot[0]) * 0.35 + Math.cos(a) * 0.6, 3.3, foot[2] + Math.sin(a) * 0.6], 0.26, frac(o.w + i * 0.3)); }
      for (const h of [-1, 1]) span('log', at(o.L / 2, o.r * 0.98), at(o.L / 2 * (1 + h) + h * 0.1, o.r * 0.83), o.r, o.w);
      if (l < (low ? 80 : 140)) for (let i = 0; i < (low ? 8 : 14); i++) { const w = frac(i * 0.618 + o.w), s = o.L * (i + 0.5) / 14 * (low ? 1.75 : 1), q = at(s, o.r * 1.3), e = i & 1 ? 1 : -1, a = Math.atan2(-R[2] * e, R[0] * e) + (w - 0.5) * 1.2, k = 1.7 + w * 1.5; put('bough', q[0] + R[0] * e * o.r * 0.7, q[1], q[2] + R[2] * e * o.r * 0.7, k, k, k, turn(a, -0.25 - w * 0.4, 0), w); if (i % 4 === 1) { const g = 0.55 + w * 0.4; put('fern', q[0] + R[0] * e * o.r * 0.85, q[1] + o.r * 0.7, q[2] + R[2] * e * o.r * 0.85, g, g, g, turn(a, -0.5, 0), w); } if (i % 3 === 0) put('stick', q[0] + R[0] * e * 0.4, q[1], q[2] + R[2] * e * 0.4, 0.05, 3 + w * 4, 0.05, Q.up([(w - 0.5) * 0.15, -1, 0.05]), w); }
      for (const [s, z] of [[0, -1], [o.L, 1]]) { const q = at(s, o.r), a = Math.atan2(-o.dir[2] * z, o.dir[0] * z); for (let i = -1; i < 2; i++) put('bough', q[0], q[1] - 0.15, q[2], 2.0, 2.0, 2.0, turn(a + i * 0.8, -0.45, 0), frac(o.w + i * 0.3)); }
    }
    this.around(X, Z, far, (t) => { if (!see(t.x, t.z, far)) return; put('trunk', t.x, t.y - 0.3, t.z, t.r, t.h * 1.4, t.r, turn(t.a, 0, 0), t.s); const d = Math.hypot(t.x - X, t.z - Z); crown(t.x, t.y, t.z, t.r, t.h, t.s, t.a, low ? 9 : d < 90 ? 18 : 12, 7.5, 0.16); });
    const J = 8.5, D = low ? 75 : 120; for (let i = Math.floor((X - D) / J); i <= (X + D) / J; i++) for (let k = Math.floor((Z - D) / J); k <= (Z + D) / J; k++) {      // 岸のヤシと木生シダ、岩
      const r = (m) => this.rnd(i, k, m + 120), x = (i + r(1)) * J, z = (k + r(2)) * J, a = Math.abs(x - this.cx(z)); if (a < 12.5 || r(3) > 0.44 || !see(x, z, D)) continue; const y = this.floor(x, z), t = r(5); if (y < 0.05) continue;
      if (t < 0.12) { const s = 0.7 + r(4) * 1.5; put('rock', x, y - s * 0.2, z, s * 1.3, s * 0.9, s, turn(r(6) * 6, 0.2, 0), t * 8); continue; }
      const h = (a < 17 ? 1.2 : 2.5) + r(4) * (a < 17 ? 2.5 : 6), s = 2.0 + r(6) * 1.7, tilt = [(r(7) - 0.5) * 0.3, 1, (r(8) - 0.5) * 0.3], l = Math.hypot(...tilt); put('stick', x, y - 0.1, z, 0.12 + h * 0.012, h * 1.12, 0.12 + h * 0.012, Q.up(tilt), r(9)); put('fern', x + tilt[0] / l * h, y + h / l - 0.15, z + tilt[2] / l * h, s, s * 0.85, s, turn(r(6) * 6.28, 0, 0), r(9)); if (t > 0.6) put('fern', x + tilt[0] / l * h, y + h / l - 0.2, z + tilt[2] / l * h, s * 0.9, s * 0.4, s * 0.9, turn(r(6) * 6.28 + 0.5, 0, 0), r(8));
    }
    for (const [kind, C, R, base, size] of [['fern', 3.0, low ? 42 : 66, 80, 1], ['weed', 1.7, low ? 24 : 40, 160, 0.6]]) for (let i = Math.floor((X - R) / C); i <= (X + R) / C; i++) for (let k = Math.floor((Z - R) / C); k <= (Z + R) / C; k++) { const r = (m) => this.rnd(i, k, m + base), x = (i + r(1)) * C, z = (k + r(2)) * C; if (r(3) > 0.80 || !see(x, z, R, 5)) continue; const y = this.floor(x, z); if (y < 0.02) continue; const s = size * (0.9 + r(4) * 1.5); put(kind, x, y - 0.06, z, s, s * (0.8 + r(6) * 0.5), s, turn(r(5) * 6.28, 0, 0), r(7)); }
    const gl = Render.gl; for (const k in K) { const o = K[k]; o.count = o.d.length / 11; { const E = o.d, ix = Array.from({ length: o.count }, (_, i) => [i * 11, (E[i * 11] - X) ** 2 + (E[i * 11 + 2] - Z) ** 2]).sort((a, b) => a[1] - b[1]), f = new Float32Array(E.length); ix.forEach(([i], n) => { for (let j = 0; j < 11; j++) f[n * 11 + j] = E[i + j]; }); gl.bindBuffer(gl.ARRAY_BUFFER, o.buf); gl.bufferData(gl.ARRAY_BUFFER, f, gl.DYNAMIC_DRAW); } }
  },
};
const w0 = (i, s) => (i * 0.37 + s) % 1;

// ---- 人と敵の形 ----
// 手足は、根もとの関節を原点にして +Y へのびる。z は体の後ろ
const DRESS = {
  hero: { J: [0.20, 0.105, 0.045], T: [0.055, 0.065, 0.075], H: [0.50, 0.035, 0.025], K: [0.022, 0.02, 0.018], V: [0.012, 0.015, 0.02], vm: LENS, B: [0.10, 0.09, 0.055] },
  raid: { J: [0.045, 0.060, 0.030], T: [0.050, 0.040, 0.028], H: [0.070, 0.075, 0.050], K: [0.020, 0.018, 0.015], V: [1.0, 0.33, 0.04], vm: LAMP(1.6), B: [0.26, 0.045, 0.030] },
};
DRESS.ward = { J: [0.060, 0.072, 0.095], T: [0.035, 0.040, 0.052], H: [0.075, 0.085, 0.105], K: [0.015, 0.016, 0.018], V: [1.0, 0.42, 0.06], vm: LAMP(1.8), B: [0.10, 0.11, 0.13] };      // 基地の警備兵（js/spy.js）
const CLIMBERS = {};
DRESS.brute = { J: [0.23, 0.045, 0.030], T: [0.050, 0.042, 0.040], H: [0.055, 0.050, 0.055], K: [0.018, 0.016, 0.016], V: [1.0, 0.10, 0.03], vm: LAMP(2.4), B: [0.16, 0.13, 0.10] };      // 列車の大男（js/wrestle.js）
for (const n of ['hero', 'raid', 'ward', 'brute']) {
  const D = DRESS[n], foe = n === 'raid';
  CLIMBERS[n + 'Torso'] = () => {
    const S = new Shape(); S.path([[0, -0.12, 0.01], [0, -0.04, 0.01], [0, 0.06, 0.005]], [0.12, 0.155, 0.15], D.T, CLOTH, 18); S.path([[0, 0.02, 0.005], [0, 0.10, 0], [0, 0.24, 0.0], [0, 0.38, 0.01], [0, 0.48, 0.015], [0, 0.545, 0.015]], [0.152, 0.148, 0.165, 0.185, 0.165, 0.08], D.J, CLOTH, 20); S.path([[0, 0.035, 0.005], [0, 0.075, 0.003]], [0.160, 0.158], D.K, HIDE, 18); S.path([[0, 0.51, 0.012], [0, 0.63, 0.0]], [0.075, 0.062], D.K, CLOTH, 12);
    S.box(0, 0.30, 0.20, 0.125, 0.155, 0.065, D.B, [0.9, 0, 0]); S.both((s) => S.path([[s * 0.09, 0.47, 0.17], [s * 0.10, 0.53, 0.02], [s * 0.11, 0.40, -0.165], [s * 0.12, 0.18, -0.13]], [0.022, 0.022, 0.022, 0.02], D.K, HIDE, 8));
    if (foe) { const R = makeRng(8); for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, c = [Math.cos(a), 0, Math.sin(a)]; S.plume([c[0] * 0.13, 0.55, c[2] * 0.13], [c[0] * 0.8, -1, c[2] * 0.8], [c[0], 0.6, c[2]], 0.30 + R() * 0.16, 0.055, i % 3 ? [0.045, 0.085, 0.022] : [0.10, 0.12, 0.03], [0.09, 0.13, 0.035], 0.1); } } if ((n === 'ward' || n === 'brute')) S.both((s) => { S.box(s * 0.215, 0.475, 0.01, 0.085, 0.055, 0.105, [0.14, 0.15, 0.18], PACK_ARMOR); S.box(s * 0.075, 0.36, -0.165, 0.07, 0.09, 0.03, [0.14, 0.15, 0.18], PACK_ARMOR); }); return S;      // 肩に葉をまとう。警備兵は、よろいを着ける
  };
  CLIMBERS[n + 'Head'] = () => { const S = new Shape(), at = (z, w, h, y = 0) => [z, w, h, y + 0.12]; S.loft([at(-0.17, 0.03, 0.05), at(-0.150, 0.085, 0.10), at(-0.08, 0.130, 0.145), at(0, 0.145, 0.160), at(0.08, 0.135, 0.148), at(0.14, 0.09, 0.105), at(0.165, 0.03, 0.04)], D.H, [0.32, 0.1, 0], 24); S.loft([at(-0.184, 0.045, 0.022, -0.005), at(-0.152, 0.098, 0.052), at(-0.08, 0.137, 0.058, 0.005), at(-0.025, 0.147, 0.046, 0.01)], D.V, D.vm, 22, 2.6); if (foe) for (let i = 0; i < 9; i++) S.plume([0, 0.24 - i * 0.012, -0.05 + i * 0.03], [(i % 3 - 1) * 0.6, 0.5, 1], [0, 1, 0], 0.26, 0.045, [0.05, 0.09, 0.025], [0.12, 0.13, 0.03]); else if ((n === 'ward' || n === 'brute')) S.box(0, 0.262, 0.02, 0.05, 0.03, 0.10, D.K, PACK_ARMOR); else S.box(0, 0.265, 0.01, 0.026, 0.02, 0.12, [0.75, 0.70, 0.6], [0.4, 0, 0]); return S; };
  CLIMBERS[n + 'Arm'] = () => new Shape().path([[0, -0.05, 0], [0, 0, 0], [0, 0.10, 0], [0, 0.22, 0], [0, 0.30, 0], [0, 0.335, 0]], [0.045, 0.076, 0.072, 0.058, 0.056, 0.03], D.J, CLOTH, 14);
  CLIMBERS[n + 'Fore'] = () => new Shape().path([[0, -0.035, 0], [0, 0, 0], [0, 0.10, 0], [0, 0.20, 0]], [0.03, 0.056, 0.054, 0.044], D.J, CLOTH, 14).path([[0, 0.17, 0], [0, 0.20, 0], [0, 0.25, 0]], [0.050, 0.050, 0.036], D.K, HIDE, 12).path([[0, 0.24, 0], [0, 0.29, 0], [0, 0.335, 0]], [0.034, 0.052, 0.026], D.K, HIDE, 12);
  CLIMBERS[n + 'Thigh'] = () => new Shape().path([[0, -0.07, 0], [0, 0, 0], [0, 0.14, 0], [0, 0.32, 0], [0, 0.43, 0], [0, 0.475, 0]], [0.05, 0.108, 0.103, 0.078, 0.070, 0.035], D.T, CLOTH, 16);
  CLIMBERS[n + 'Shin'] = () => new Shape().path([[0, -0.045, 0], [0, 0, 0], [0, 0.12, 0.012], [0, 0.26, 0.008]], [0.035, 0.070, 0.072, 0.056], D.T, CLOTH, 14).path([[0, 0.20, 0.008], [0, 0.23, 0.007], [0, 0.40, 0]], [0.074, 0.074, 0.058], D.K, HIDE, 14).path([[0, 0.38, 0.05], [0, 0.44, 0.03], [0, 0.455, -0.08], [0, 0.465, -0.19]], [0.045, 0.060, 0.050, 0.030], D.K, HIDE, 12);
}
Object.assign(CLIMBERS, {
  vine() { const S = new Shape(), n = 90; for (const [o, r, c] of [[0, 0.72, [0.135, 0.105, 0.050]], [Math.PI, 0.60, [0.085, 0.115, 0.035]]]) S.path(Array.from({ length: n + 1 }, (_, i) => { const a = o + i * 0.62, w = 0.6 + 0.15 * Math.sin(i * 0.9); return [Math.cos(a) * w, i / n, Math.sin(a) * w]; }), Array(n + 1).fill(r), c, [0.95, 0, 0], 6); return S; },
  // 枝に咲く、大きな花
  bloom() { const S = new Shape(), R = makeRng(15); for (let i = 0; i < 16; i++) { const a = i * 2.4, k = i / 16; S.plume([0, k * 0.1, 0], [Math.cos(a), 0.25 + k * 1.6, Math.sin(a)], [0, 1, 0], 0.55 - k * 0.15, 0.11, i < 7 ? [0.05, 0.14, 0.03] : [0.62, 0.03, 0.05], i < 7 ? [0.10, 0.22, 0.05] : [0.90, 0.20, 0.10], 0.25); } return S; },
  tuft() { const S = new Shape(), R = makeRng(5); for (let i = 0; i < 22; i++) { const a = i * 2.4; S.plume([0, -i * 0.045 + 0.5, 0], [Math.cos(a), -0.4 - R() * 0.8, Math.sin(a)], [0, 1, 0], 0.28 + R() * 0.22, 0.085, [0.050, 0.110, 0.022], [0.14, 0.20, 0.045], 0.3); } return S; },
  knife() { const S = new Shape(); S.box(0, 0.05, 0, 0.018, 0.06, 0.018, [0.02, 0.02, 0.02], HIDE); S.hull([[0.10, 0.030], [0.42, 0.034], [0.60, 0.004]].map(([y, w]) => [[0.006, y, 0], [0, y, -w], [-0.006, y, 0], [0, y, w * 0.5]]), STEEL, METAL); return S; },
  rifle() { const S = new Shape(); S.box(0, 0, -0.10, 0.030, 0.050, 0.26, GUNMETAL, METAL); S.box(0, -0.10, 0.0, 0.020, 0.075, 0.03, [0.05, 0.03, 0.02], HIDE); S.loft([[0.14, 0.022, 0.035, -0.01], [0.40, 0.026, 0.065, -0.045]], [0.05, 0.03, 0.02], HIDE, 10); S.path([[0, 0.02, -0.34], [0, 0.02, -0.80]], [0.020, 0.018], STEEL, METAL, 10); S.path([[0, 0.02, -0.80], [0, 0.02, -0.86]], [0.030, 0.030], [1.0, 0.33, 0.05], LAMP(1), 10); return S; },
  // 幹に組んだ見張り台。原点は床の中央、+Z が幹の側
  perch() { const S = new Shape(), R = makeRng(6), W = [0.15, 0.095, 0.050]; for (let i = 0; i < 9; i++) S.box(-1.6 + i * 0.4, -0.05 + R() * 0.02, 0.3 + R() * 0.1, 0.185, 0.045, 1.55 + R() * 0.12, W.map((x) => x * (0.75 + R() * 0.5)), [0.95, 0, 0]); for (const x of [-1.35, 1.35]) { S.path([[x, -0.16, -1.2], [x, -0.16, 2.6]], [0.10, 0.11], W, [0.95, 0, 0], 8); S.path([[x, -0.2, -0.9], [x * 0.7, -2.0, 2.2]], [0.075, 0.09], W, [0.95, 0, 0], 8); S.path([[x * 1.18, -0.1, -1.15], [x * 1.18, 0.95, -1.18]], [0.05, 0.045], W, [0.95, 0, 0], 8); } S.path([[-1.6, 0.85, -1.18], [0, 0.72, -1.2], [1.6, 0.85, -1.18]], [0.025, 0.025, 0.025], [0.20, 0.15, 0.07], [0.95, 0, 0], 6); return S; },
  drone() { const S = new Shape(), G = [0.10, 0.12, 0.085]; S.loft([[-0.62, 0.10, 0.09], [-0.45, 0.25, 0.19], [0, 0.34, 0.25], [0.4, 0.25, 0.18], [0.7, 0.07, 0.06]], G, PACK_ARMOR, 20, 2.6); S.loft([[-0.70, 0.07, 0.07], [-0.58, 0.115, 0.115]], [1.0, 0.33, 0.05], LAMP(1), 16); S.both((s) => { S.tube([s * 0.25, 0.05, 0], [s * 0.62, 0.10, 0], 0.06, 0.05, STEEL, METAL, 10); for (const y of [0.02, 0.18]) S.path(Array.from({ length: 27 }, (_, i) => { const a = i / 26 * 6.283; return [s * 1.02 + Math.cos(a) * 0.43, y, Math.sin(a) * 0.43]; }), Array(27).fill(0.045), G, PACK_ARMOR, 8); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78, c = Math.cos(a), n = Math.sin(a); S.tube([s * 1.02, 0.02, 0], [s * 1.02 + c * 0.43, 0.02, n * 0.43], 0.018, 0.018, STEEL, METAL, 6); S.tube([s * 1.02 + c * 0.43, 0.02, n * 0.43], [s * 1.02 + c * 0.43, 0.18, n * 0.43], 0.03, 0.03, G, PACK_ARMOR, 6); } S.tube([s * 0.16, -0.22, -0.2], [s * 0.16, -0.22, -0.75], 0.04, 0.032, GUNMETAL, METAL, 10); }); return S; },
  rotor() { const S = new Shape(); for (const a of [0, 2.09, 4.19]) { const c = Math.cos(a), s = Math.sin(a); S.hull([[0.02, 0.03], [0.38, 0.05]].map(([r, w]) => [[-w, 0.01], [w, -0.01], [w, -0.02], [-w, 0]].map(([k, y]) => [c * r - s * k, y, s * r + c * k])), [0.05, 0.05, 0.05], METAL); } return S; },
  // 大蛇。頭は -Z を向く
  snakeHead() {
    const S = new Shape(), A = [0.045, 0.105, 0.030], B = [0.30, 0.24, 0.06]; S.loft([[-1.55, 0.16, 0.08, 0.06], [-1.35, 0.36, 0.17, 0.09], [-0.8, 0.52, 0.25, 0.14], [-0.2, 0.78, 0.36, 0.17], [0.35, 0.80, 0.42, 0.13], [0.9, 0.62, 0.50, 0.02], [1.3, 0.56, 0.52, 0]], A, [0.42, 0, 0], 26); S.loft([[-1.2, 0.05, 0.03, 0.30], [-0.6, 0.12, 0.05, 0.40], [0.2, 0.18, 0.06, 0.53], [0.8, 0.10, 0.04, 0.51]], B, [0.5, 0, 0], 12);
    S.both((s) => { S.loft([[-0.62, 0.05, 0.05, 0.34, s * 0.47], [-0.48, 0.12, 0.12, 0.36, s * 0.52], [-0.30, 0.13, 0.13, 0.37, s * 0.56], [-0.16, 0.05, 0.05, 0.37, s * 0.58]], [1.0, 0.62, 0.04], LAMP(1), 14); S.hull([[-0.75, 0.05, 0.42], [-0.40, 0.14, 0.52], [0.0, 0.05, 0.50]].map(([z, w, y]) => [[s * 0.50 + w, y - 0.03, z], [s * 0.50, y + 0.07, z], [s * 0.50 - w, y - 0.02, z]]), A, [0.5, 0, 0]); S.path([[s * 0.24, 0.02, -1.22], [s * 0.25, -0.24, -1.18], [s * 0.24, -0.46, -1.02]], [0.055, 0.040, 0.006], [0.80, 0.76, 0.62], [0.3, 0, 0], 10); for (let i = 0; i < 4; i++) S.hull([[0, 0.10], [0.5, 0.05], [0.9, 0.006]].map(([t, w]) => [[-w, 0], [0, w], [w, 0], [0, -w]].map(([a, b]) => [s * (0.70 + t * 0.35) + a, 0.30 - i * 0.14 + b + t * 0.1, 0.35 + i * 0.05 + t * 0.65])), i & 1 ? A : B, [0.6, 0, 0]); }); return S;
  },
  snakeJaw() { const S = new Shape(); S.loft([[-1.42, 0.14, 0.05, -0.02], [-1.1, 0.32, 0.08, -0.03], [-0.4, 0.55, 0.11, -0.04], [0.2, 0.68, 0.15, -0.03]], [0.34, 0.30, 0.13], [0.55, 0, 0], 20); S.loft([[-1.25, 0.10, 0.03, 0.05], [-0.8, 0.34, 0.05, 0.05], [0.1, 0.52, 0.08, 0.08]], [0.42, 0.05, 0.05], [0.4, 0, 0], 16); S.both((s) => S.path([[s * 0.20, 0.03, -1.22], [s * 0.20, 0.24, -1.16]], [0.035, 0.005], [0.80, 0.76, 0.62], [0.3, 0, 0], 8)); return S; },
  // 胴の1節。長さ1、太さ1。鱗の並びと、背の模様
  snakeBody() { const S = new Shape(), n = 22, rows = 6; const ring = (y, k) => Array.from({ length: n }, (_, j) => { const a = j / n * 6.283, b = 1 + 0.035 * (((j + k) & 1) ? 1 : -1); return [Math.cos(a) * b, y, Math.sin(a) * b]; }), d = S.d; for (let k = 0; k < rows; k++) { const A = ring(-0.04 + k / rows * 1.08, k), B = ring(-0.04 + (k + 1) / rows * 1.08, k + 1); for (let j = 0; j < n; j++) { const q = (j + 1) % n, m = (j + 0.5) / n * 6.283, back = Math.sin(m), z = Math.abs((k + 0.5) / rows - 0.5) * 2, col = back < -0.55 ? [0.36, 0.32, 0.15] : back > 0.15 && back < 0.94 - z * 0.7 ? [0.32, 0.25, 0.05] : (j + k) & 1 ? [0.040, 0.105, 0.030] : [0.028, 0.072, 0.022]; for (const p of [A[j], B[j], B[q], A[j], B[q], A[q]]) d.push(...p, ...V.norm([p[0], 0.18 * ((j + k) & 1 ? 1 : -1), p[2]]), ...col, 0.40, 0, 0); } } return S; },
});
