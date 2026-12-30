'use strict';
// 敵の基地の中。部屋と通路を毎回組み立て、天井灯の光と影、床の映り込みで描く。
//   1マスは 2m。i は左右、k は奥（-Z）へ。H は、そのマスをふさぐ物の高さ（0 床、低い箱、棚、9 は壁）
const DEPOT = { cell: 2, W: 13, top: 3.4, wall: 9, low: 1.375, rack: 2.75, locker: 2.5, lamps: 11 };
const DEPOT_FS = COSMOS_HEAD + `in vec3 vO, vW, vN, vL, vC, vM; out vec4 o;
uniform vec3 uEye, uFog, uFlashC; uniform vec4 uG; uniform vec4 uL[11]; uniform vec3 uLC[11]; uniform vec4 uLD[11]; uniform vec3 uB[10]; uniform int uN, uBN; uniform float uLevel, uFlash, uGlow, uMirror, uAlarm, uTown, uOut, uHaze; uniform vec3 uMoon, uMoonC; uniform vec2 uRes; uniform sampler2D uGrid, uRef;` + COSMOS_GLSL + `
float cell(vec2 c){ return uOut>0.5 ? -999.0 : texelFetch(uGrid,ivec2(c),0).r*9.0; }
// 光まで、間にじゃまな物があるか。マスの境目を1つずつたどる
float vis(vec3 p, vec3 l){ vec2 a = vec2(p.x-uG.x,-p.z)*0.5, b = vec2(l.x-uG.x,-l.z)*0.5, d = b-a, s = sign(d), iv = 1.0/max(abs(d),vec2(1e-5)), c = floor(a), tm = (s*(c-a)+s*0.5+0.5)*iv;
  for(int i=0;i<9;i++){ float t = min(tm.x,tm.y); if(t>=1.0) return 1.0; if(tm.x<tm.y){ c.x += s.x; tm.x += iv.x; } else { c.y += s.y; tm.y += iv.y; } if(mix(p.y,l.y,t)<cell(c)) return 0.0; } return 1.0; }
vec3 lit(vec3 n, vec3 v, vec3 l, vec3 alb, float ro, vec3 f0, float metal){
  float nl = max(dot(n,l),0.0); if(nl<=0.0) return vec3(0.0); vec3 h = normalize(v+l); float nh = max(dot(n,h),0.0), nv = max(dot(n,v),0.05), a = ro*ro, a2 = a*a, q = nh*nh*(a2-1.0)+1.0, k = (ro+1.0)*(ro+1.0)/8.0;
  vec3 F = f0+(1.0-f0)*pow(clamp(1.0-dot(h,v),0.0,1.0),5.0); return (alb*(1.0-metal)*(1.0-F)+F*min(a2/(3.1416*q*q),12.0)/((nl*(1.0-k)+k)*(nv*(1.0-k)+k))*0.785*(uLevel>0.5?1.0:smoothstep(0.02,0.25,dot(n,v))))*nl; }      // 丸い体のふちに出る、光の粒をおさえる
void main(){
  if(uMirror>0.5 && vW.y<0.03) discard;
  vec3 n = normalize(vN), v = normalize(uEye-vW), alb = vC; if(dot(n,v)<0.0) n = -n; float ro = vM.x, metal = vM.y, em = vM.z, ao = 1.0; bool floorQ = uLevel>0.5 && n.y>0.9 && abs(vW.y)<0.05;
  if(uLevel>0.5 && em<0.01 && uMirror<0.5){                                  // 床と壁：板の継ぎ目、よごれ、すり傷
    vec3 a = abs(n); vec2 u = a.x>a.y&&a.x>a.z ? vW.zy : a.y>a.z ? vW.xz : vW.xy; float px = max(length(fwidth(u)),1e-4), g1 = n3(vec3(u*1.7,3.0))*0.55+n3(vec3(u*4.1,8.0))*0.27+n3(vec3(u*11.0,2.0))*0.16, g2 = n3(vec3(u*vec2(9.0,38.0),7.0));
    vec2 f = abs(fract(u*(floorQ?0.5:1.0))-0.5)/(floorQ?0.5:1.0); float seam = (floorQ?1.0:0.5)-max(f.x,f.y), line = (1.0-smoothstep(0.008,0.02+px*1.3,seam))*(1.0-smoothstep(0.04,0.2,px));
    float r = h1(floor(u*(floorQ?0.5:1.0))+floor(vW.y)*7.0); alb *= (0.80+0.32*r)*(1.0-0.65*line)*mix(1.08,0.55,smoothstep(0.42,0.72,g1)); ro = clamp(ro+(g1-0.45)*0.7+(g2-0.5)*0.10,0.08,1.0);
    n = normalize(n+(vec3(n3(vW*5.0),n3(vW*5.0+9.0),n3(vW*5.0+17.0))-0.5)*0.035);
  }
  if(uTown>0.5 && uLevel>0.5 && em<0.01 && uMirror<0.5){                      // 町：石だたみと、しっくいのはがれたれんが壁
    vec3 a = abs(vN); vec2 u = a.y>0.7 ? vW.xz*vec2(3.3,4.3) : vec2(a.x>a.z?vW.z:vW.x,vW.y)*vec2(2.6,6.2); float row = floor(u.y); u.x += 0.5*mod(row,2.0)+h1(vec3(row,3.0,1.0).xy)*0.2; vec2 id = floor(u), q = abs(fract(u)-0.5), px = fwidth(u); float e = max(q.x+0.03,q.y-0.02), gap = smoothstep(0.42-px.x,0.48+px.x,e)*(1.0-smoothstep(0.2,0.6,max(px.x,px.y))), r = h1(id), wear = n3(vec3(u*0.21,5.0)), show = a.y>0.7 ? 1.0 : smoothstep(0.52,0.60,wear)*step(0.82,vM.x);
    alb = vC*mix(0.75+0.45*n3(vec3(u*0.9,1.0)),(0.62+0.6*r)*(1.0-0.62*gap),show)*mix(1.0,0.62,smoothstep(0.55,0.0,vW.y)*step(a.y,0.7)); ro = clamp(vM.x+(r-0.5)*0.3*show+(wear-0.5)*0.8*step(0.7,a.y),0.10,1.0); n = normalize(vN+vec3(r-0.5,0.0,h1(id+7.0)-0.5)*0.13*show); if(dot(n,v)<0.0) n = -n;
  }
  if(uOut<0.5){ vec2 c = vec2(vW.x-uG.x,-vW.z)*0.5, id = floor(c), q = fract(c)*2.0; if(a_(n)>0.7){ if(cell(id+vec2(-1,0))>vW.y+0.3) ao *= mix(0.45,1.0,smoothstep(0.0,0.9,q.x)); if(cell(id+vec2(1,0))>vW.y+0.3) ao *= mix(0.45,1.0,smoothstep(0.0,0.9,2.0-q.x)); if(cell(id+vec2(0,-1))>vW.y+0.3) ao *= mix(0.45,1.0,smoothstep(0.0,0.9,q.y)); if(cell(id+vec2(0,1))>vW.y+0.3) ao *= mix(0.45,1.0,smoothstep(0.0,0.9,2.0-q.y)); } else ao *= mix(0.5,1.0,smoothstep(0.0,0.7,vW.y))*mix(0.65,1.0,vW.y>3.41?1.0:smoothstep(0.0,0.5,3.4-vW.y)); }
  if(vW.y<0.6*n.y+0.3) for(int i=0;i<uBN;i++) ao *= 1.0-0.72*exp(-dot(vW.xz-uB[i].xy,vW.xz-uB[i].xy)*uB[i].z)*step(0.5,n.y);
  vec3 f0 = mix(vec3(0.045),alb,metal), c = vec3(0.0), p = vW+n*0.09; float j = fract(52.98*fract(dot(gl_FragCoord.xy,vec2(0.0671,0.00584))));
  for(int i=0;i<uN;i++){ vec3 l = uL[i].xyz-vW; float d2 = dot(l,l), R = uL[i].w; if(d2>R*R) continue; float d = sqrt(d2), w = 1.0-d2*d2/(R*R*R*R); w *= w/(1.0+d2*0.30); vec3 L = l/d; c += alb*uLC[i]*w*(uLD[i].w>0.0?0.0:0.10)*(0.6+0.4*L.y)*ao;
    if(uLD[i].w>0.0){ float s = dot(-L,uLD[i].xyz); w *= smoothstep(uLD[i].w,mix(uLD[i].w,1.0,0.45),s)*3.2; } if(w<0.004||dot(n,L)<=0.0) continue; vec3 at = uL[i].xyz+vec3((j-0.5)*0.5,0.0,(fract(j*7.3)-0.5)*0.5)*(uLD[i].w>0.0?0.1:0.5); c += lit(n,v,L,alb,max(ro,0.16),f0,metal)*uLC[i]*w*(uMirror>0.5?1.0:vis(p,at))*mix(ao,1.0,0.5); }
  if(uMoonC.z>0.0){ float w = uMirror>0.5 ? 0.6 : vis(p,p+uMoon*15.0); if(w>0.0) c += lit(n,v,uMoon,alb,max(ro,0.2),f0,metal)*uMoonC*w; c += alb*uMoonC*0.055*(0.5+0.5*n.y)*ao; }
  c += alb*vec3(0.030,0.036,0.046)*ao; c += alb*vec3(0.10,0.006,0.003)*uAlarm*ao; c += (f0*0.05+0.02*pow(clamp(1.0-dot(n,v),0.0,1.0),4.0))*vec3(0.6,0.75,0.9)*(1.0-ro)*ao;
  if(floorQ && uMirror<0.5){ vec2 uv = gl_FragCoord.xy/uRes+n.xz*0.10; float fr = 0.05+0.75*pow(clamp(1.0-dot(normalize(vN),v),0.0,1.0),4.0); vec3 rf = textureLod(uRef,uv,1.0+ro*5.5).rgb; c += rf*fr*(1.0-ro*0.55)*1.25*mix(ao,1.0,0.5); }
  c += vC*em*uGlow; float d = length(uEye-vW); c = mix(uFog,c,exp(-d*uHaze)); o = vec4(mix(c,uFlashC,uFlash),1.0);
}`.replace('a_(n)', 'abs(n.y)');

const PLANK = [0.17, 0.18, 0.195], PLANK2 = [0.085, 0.092, 0.105], HAZARD = [0.62, 0.36, 0.03], WALLM = [0.62, 0.25, 0], STEELM = [0.52, 0.45, 0];
Object.assign(SHAPES, {
  // 自動ドアの片方。x=0 が合わせ目で、+X へ 1m
  leaf2() { const S = new Shape(); S.slab(0.5, 1.45, 0, 0.5, 1.45, 0.07, [0.20, 0.21, 0.23], STEELM); for (const y of [0.35, 1.0, 1.65, 2.3]) S.slab(0.5, y, 0, 0.42, 0.24, 0.085, PLANK2, WALLM); S.slab(0.05, 1.45, 0, 0.03, 1.42, 0.09, HAZARD, [0.5, 0.2, 0]); S.slab(0.5, 1.34, 0, 0.40, 0.018, 0.092, [0.3, 0.8, 1.0], LAMP(1.8)); return S; },
  drum() { const S = new Shape(), R = [0.42, 0.045, 0.02]; S.tower(0, 0, [[0, 0.36], [0.03, 0.40], [0.32, 0.40], [0.34, 0.43], [0.38, 0.43], [0.40, 0.40], [0.72, 0.40], [0.74, 0.43], [0.78, 0.43], [0.80, 0.40], [1.10, 0.40], [1.13, 0.36]], R, [0.42, 0.35, 0], 20); S.tower(0, 0, [[0.48, 0.408], [0.64, 0.408]], HAZARD, [0.5, 0.1, 0.25], 20); S.tower(0.16, 0.1, [[1.12, 0.06], [1.17, 0.06]], STEEL, METAL, 8); return S; },
  medkit() { const S = new Shape(); S.box(0, 0, 0, 0.26, 0.17, 0.10, [0.60, 0.62, 0.60], [0.4, 0, 0]); for (const z of [-0.105, 0.105]) { S.slab(0, 0, z, 0.10, 0.032, 0.006, [0.1, 1.0, 0.35], LAMP(2.5)); S.slab(0, 0, z, 0.032, 0.10, 0.006, [0.1, 1.0, 0.35], LAMP(2.5)); } S.slab(0, 0.19, 0, 0.09, 0.02, 0.02, GUNMETAL, METAL); return S; },
  // データを抜く端末。手前（+Z）に画面
  desk() { const S = new Shape(), R = makeRng(4); S.slab(0, 0.45, 0, 1.4, 0.45, 0.42, PLANK2, WALLM); S.slab(0, 0.93, 0.05, 1.5, 0.035, 0.5, PLANK, STEELM); S.slab(0, 1.75, -0.35, 1.45, 0.62, 0.06, [0.02, 0.022, 0.026], [0.3, 0.3, 0]); for (const [x, w, c] of [[-0.95, 0.42, [0.1, 0.55, 0.9]], [0, 0.44, [0.1, 0.9, 0.55]], [0.95, 0.42, [0.1, 0.55, 0.9]]]) { S.slab(x, 1.75, -0.283, w, 0.52, 0.006, c.map((q) => q * 0.10), LAMP(1.2)); for (let i = 0; i < 11; i++) { const l = w * (0.2 + R() * 0.7); S.slab(x - w * 0.9 + l, 2.16 - i * 0.078, -0.274, l, 0.012, 0.003, c, LAMP(1.6)); } } for (let i = 0; i < 24; i++) S.slab(-0.55 + (i % 12) * 0.1, 0.972, 0.16 + (i / 12 | 0) * 0.12, 0.038, 0.01, 0.042, [0.5, 0.75, 0.9], LAMP(0.35)); return S; },
});

const Depot = {
  ready: false, out: false, items: [], L: 0, H: new Float32Array(1), rooms: [], doors: [], drums: [], lamps: [], beams: [], kits: [], dirty: false, gridDirty: false,
  x0: -DEPOT.W * DEPOT.cell / 2,
  at: (i, k) => [Depot.x0 + (i + 0.5) * 2, 0, -(k + 0.5) * 2],
  cellOf: (p) => [Math.floor((p[0] - Depot.x0) / 2), Math.floor(-p[2] / 2)],
  h(i, k) { return i < 0 || k < 0 || i >= DEPOT.W || k >= this.L ? DEPOT.wall : this.H[k * DEPOT.W + i]; },
  over(p) { const c = this.cellOf(p); return this.h(c[0], c[1]); },
  // a から b まで、高さ y より高い物がなければ見える
  sees(a, b, y0 = 1.6, y1 = y0) { const dx = b[0] - a[0], dz = b[2] - a[2], n = Math.ceil(Math.hypot(dx, dz) / 0.3); for (let i = 1; i < n; i++) { const t = i / n; if (this.over([a[0] + dx * t, 0, a[2] + dz * t]) > lerp(y0, y1, t)) return false; } return true; },
  // 体が物にめりこまないように押し出す
  slide(p, r = 0.42) {
    const [i, k] = this.cellOf(p); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!this.h(i + a, k + b)) continue; const c = this.at(i + a, k + b), x = p[0] - clamp(p[0], c[0] - 1, c[0] + 1), z = p[2] - clamp(p[2], c[2] - 1, c[2] + 1), l = Math.hypot(x, z); if (l >= r) continue; if (l > 1e-4) { p[0] += x / l * (r - l); p[2] += z / l * (r - l); } else { const X = p[0] - c[0], Z = p[2] - c[2]; if (Math.abs(X) > Math.abs(Z)) p[0] = c[0] + Math.sign(X || 1) * (1 + r); else p[2] = c[2] + Math.sign(Z || 1) * (1 + r); } } return p;
  },
  // to のマスまでの歩数。doors が true なら、閉じたドアも通れると考える
  field(to, doors = true) {
    const W = DEPOT.W, D = new Int16Array(W * this.L).fill(-1), q = [to[1] * W + to[0]]; if (to[0] < 0 || to[1] < 0 || to[0] >= W || to[1] >= this.L) return D; D[q[0]] = 0;
    for (let n = 0; n < q.length; n++) { const c = q[n], i = c % W, k = (c - i) / W; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = k + b; if (x < 0 || y < 0 || x >= W || y >= this.L) continue; const m = y * W + x; if (D[m] < 0 && (!this.H[m] || doors && this.doorAt.has(m))) { D[m] = D[c] + 1; q.push(m); } } } return D;
  },
  // 歩数の少ない方へ進む向き
  downhill(D, p) { const [i, k] = this.cellOf(p), W = DEPOT.W, v = D[k * W + i]; let b = null, m = v < 0 ? 1e4 : v; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = i + x, Y = k + y; if (X < 0 || Y < 0 || X >= W || Y >= this.L) continue; const q = D[Y * W + X]; if (q < 0 || x && y && (D[k * W + X] < 0 || D[Y * W + i] < 0)) continue; if (q < m) { m = q; b = [X, Y]; } } if (!b) return null; const c = this.at(...b), w = [c[0] - p[0], 0, c[2] - p[2]], l = Math.hypot(w[0], w[2]) || 1; return [w[0] / l, 0, w[2] / l]; },

  // ---- 組み立てる ----
  build(seed, wave) {
    const R = makeRng(seed * 7919 + 13), W = 13, n = 5 + Math.min(2, Math.floor(wave / 3)), ri = (a, b) => a + Math.floor(R() * (b - a + 1)), rows = [], set = (i, k, v) => { while (rows.length <= k + 1) rows.push(new Float32Array(W).fill(DEPOT.wall)); rows[k][i] = v; };
    Object.assign(this, { rooms: [], doors: [], drums: [], lamps: [], beams: [], kits: [], doorAt: new Map(), seed, sky: false, vents: [], ladders: [], tower: null }); DEPOT.W = 13; this.x0 = -13; let k = 1, door = ri(4, 8), kinds = ['store', 'lab', 'server', 'store', 'lab', 'server'];
    for (let r = 0; r < n; r++) {
      const high = r === Math.min(2, n - 2), w = high ? 9 : r ? ri(6, 9) : 5, l = high ? 9 : r ? ri(6, 9) : 4, a = clamp(door - ri(1, w - 2), 1, W - 1 - w), room = { r, i0: a, i1: a + w - 1, k0: k, k1: k + l - 1, high: high ? CLIMB.hall : 0, kind: r === 0 ? 'dock' : high ? 'store' : r === n - 1 ? 'core' : kinds[ri(0, 5)], enter: door }; this.rooms.push(room);
      for (let y = k; y < k + l; y++) for (let x = a; x < a + w; x++) set(x, y, 0); k += l; if (r === n - 1) break;
      room.leave = door = ri(a + 1, a + w - 2); const len = r && R() < 0.55 ? 4 : 2; for (let y = k; y < k + len; y++) set(door, y, 0); this.doors.push({ i: door, k, open: 0, room: r }); if (len > 2) this.beams.push({ i: door, k: k + 2, t: R() * 3, live: wave > 1 || r > 1 }); k += len;
    }
    this.L = rows.length; this.H = new Float32Array(W * this.L); rows.forEach((o, y) => this.H.set(o, y * W)); const at = (i, y) => y * W + i, H = this.H, last = this.rooms[n - 1], end = this.goal = [Math.round((last.i0 + last.i1) / 2), last.k1]; H[at(...end)] = 1.2; for (const x of [-1, 1]) if (!H[at(end[0] + x, end[1])]) H[at(end[0] + x, end[1])] = 1.2;
    const tight = () => { const D = this.field([this.rooms[0].enter, 2]); for (let y = 0; y < this.L; y++) for (let x = 0; x < W; x++) if (!H[at(x, y)] && D[at(x, y)] < 0) return false; return true; };
    for (const o of this.rooms) {      // 箱と棚。通り道をふさがないかを、1つずつ確かめながら置く
      if (!o.r) continue; const area = (o.i1 - o.i0 + 1) * (o.k1 - o.k0 + 1), near = (x, y) => (Math.abs(x - o.enter) < 2 && y < o.k0 + 2) || (o.leave !== undefined && Math.abs(x - o.leave) < 1 && y > o.k1 - 2) || Math.hypot(x - end[0], y - end[1]) < 2;
      let want = Math.round(area * (o.kind === 'server' ? 0.24 : 0.19)), t = 0; while (want > 0 && t++ < 160) { const x = ri(o.i0, o.i1), y = ri(o.k0 + 1, o.k1), long = o.kind === 'server' || R() < 0.4, tall = o.kind === 'server' ? R() < 0.8 : R() < 0.3, m = long ? 2 : 1, put = []; for (let q = 0; q < m; q++) { const Y = y + q; if (Y > o.k1 || H[at(x, Y)] || near(x, Y)) { put.length = 0; break; } put.push(at(x, Y)); } if (!put.length) continue; for (const c of put) H[c] = tall ? DEPOT.rack : DEPOT.low; if (!tight()) for (const c of put) H[c] = 0; else want -= m; }
      if (R() < 0.75) for (let q = 0, c = 0; q < 40 && c < 2; q++) { const x = ri(o.i0, o.i1), y = ri(o.k0 + 1, o.k1), m = at(x, y); if (H[m] || near(x, y)) continue; H[m] = 1.13; if (!tight()) { H[m] = 0; continue; } this.drums.push({ i: x, k: y, p: this.at(x, y), hp: 2, turn: R() * 6 }); c++; }
      const hue = { store: [1.0, 0.86, 0.66], lab: [0.80, 0.94, 1.0], server: [0.45, 0.78, 1.0], core: [0.62, 1.0, 0.86] }[o.kind], step = 3; for (let y = o.k0 + 1; y <= o.k1; y += step) for (let x = o.i0 + 1; x <= o.i1; x += 3) { const p = this.at(x, y); this.lamps.push({ p: [p[0], o.high ? o.high - 0.18 : 3.22, p[2]], c: hue.map((q) => q * ({ server: 3.6, store: 2.9, lab: 3.4, core: 3.0 }[o.kind]) * (o.high ? 3.4 : 1)), r: o.high ? 15 : 10.5, dead: R() < (o.high ? 0.6 : 0.42), flick: R() < 0.12, s: R() * 9 }); }
      if (o.r % 2 === 0 || o.kind === 'core') for (let q = 0; q < 40; q++) { const x = ri(o.i0, o.i1), y = ri(o.k0 + 1, o.k1); if (H[at(x, y)]) continue; this.kits.push({ p: this.at(x, y) }); break; }
    }
    this.ventilate(R); this.raise(R, tight); this.stow(R, tight);
    { const o = this.rooms[0], p = this.at(o.i0 + 2, o.k0 + 1); this.lamps.push({ p: [p[0], 3.22, p[2]], c: [3.6, 2.5, 1.4], r: 10.5, s: 1 }); }
    for (const d of this.doors) { const len = this.beams.some((b) => b.i === d.i && b.k === d.k + 2) ? 4 : 2, p = this.at(d.i, d.k + len - 1); this.lamps.push({ p: [p[0], 3.22, p[2]], c: [4.0, 2.2, 0.9], r: 8, s: d.k, small: true }); d.p = this.at(d.i, d.k); H[at(d.i, d.k)] = DEPOT.wall; this.doorAt.set(at(d.i, d.k), d); }
    this.spots = []; for (let y = 0; y < this.L; y++) for (let x = 0; x < W; x++) if (!H[at(x, y)]) this.spots.push([x, y]); this.dirty = this.gridDirty = true;
  },
  roomOf(p) { const k = -p[2] / 2; return this.rooms.find((o) => k < o.k1 + 1.5) || this.rooms[this.rooms.length - 1]; },
  setDoor(d, open) { const c = d.k * DEPOT.W + d.i, v = open ? 0 : DEPOT.wall; if (this.H[c] !== v) { this.H[c] = v; this.gridDirty = true; } },
  clearCell(i, k) { this.H[k * DEPOT.W + i] = 0; this.gridDirty = true; },

  // 動かない物を、1つの形にまとめる
  shape() {
    if (this.sky) return this.shapeTown(); const S = new Shape(), W = DEPOT.W, R = makeRng(this.seed + 5), one = (p, u, w, n, col, mat) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) S.d.push(...p.map((x, i) => x + u[i] * a + w[i] * b), ...n, ...col, ...mat); };
    const kindAt = (k) => (this.rooms.find((o) => k >= o.k0 && k <= o.k1) || { kind: 'hall' }).kind;
    for (let k = 0; k < this.L; k++) for (let i = 0; i < W; i++) {
      const h = this.H[k * W + i], door = this.doorAt.has(k * W + i); if (h >= 9 && !door) continue; const T = this.top(k), c = this.at(i, k), kind = kindAt(k), pale = kind === 'lab' ? [0.30, 0.32, 0.33] : kind === 'store' ? [0.20, 0.19, 0.175] : PLANK;
      if (h !== CITADEL.pit || !this.big) one([c[0], 0, c[2]], [1, 0, 0], [0, 0, 1], [0, 1, 0], kind === 'lab' ? [0.17, 0.18, 0.19] : [0.085, 0.09, 0.10], [kind === 'store' ? 0.52 : 0.30, 0.1, 0]); one([c[0], T, c[2]], [1, 0, 0], [0, 0, 1], [0, -1, 0], PLANK2, WALLM);
      if (R() < 0.45) S.slab(c[0] + (R() - 0.5), T - 0.12, c[2], 0.07 + R() * 0.06, 0.07, 1, R() < 0.3 ? RUST : STEEL, STEELM); if (k % 3 === 0) S.slab(c[0], T - 0.10, c[2] - 0.9, 1, 0.10, 0.09, PLANK2, STEELM);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (this.h(i + a, k + b) < 9 || this.doorAt.has((k + b) * W + i + a)) { const T2 = this.top(k + b); if (T2 < T) one([c[0] + a, (T + T2) / 2, c[2] - b], a ? [0, 0, 1] : [1, 0, 0], [0, (T - T2) / 2, 0], [-a, 0, b], pale, WALLM); continue; } const nx = -a, nz = b, x = c[0] + a, z = c[2] - b, U = a ? [0, 0, 1] : [1, 0, 0], put = (u, y, d, w, hh, t, col, mat) => S.slab(x + nx * d + U[0] * u, y, z + nz * d + U[2] * u, a ? t : w, hh, a ? w : t, col, mat);
        if (this.ventAt(i + a, k + b)) { const g = CLIMB.duct, y = 1.02; one([x, (T + y) / 2, z], U, [0, (T - y) / 2, 0], [nx, 0, nz], pale, WALLM); for (const s of [-1, 1]) one([x + U[0] * s * (1 + g) / 2, y / 2, z], [U[0] * (1 - g) / 2, 0, 0], [0, y / 2, 0], [nx, 0, nz], pale, WALLM); continue; }
        one([x, T / 2, z], U, [0, T / 2, 0], [nx, 0, nz], pale, WALLM); put(0, 0.16, 0.03, 1, 0.16, 0.035, PLANK2, STEELM); put(0, 1.18, 0.02, 1, 0.035, 0.03, kind === 'store' ? HAZARD : kind === 'hall' ? RUST : [0.10, 0.28, 0.38], [0.5, 0.2, 0]); put(0, 2.75, 0.05, 1, 0.05, 0.06, STEEL, STEELM); put(-0.96, T / 2, 0.05, 0.06, T / 2, 0.07, PLANK2, STEELM);
        const q = R(); if (q < 0.18) { put(0, 2.05, 0.03, 0.62, 0.34, 0.03, PLANK2, WALLM); for (let j = 0; j < 5; j++) put(0, 1.83 + j * 0.11, 0.065, 0.55, 0.018, 0.02, STEEL, STEELM); } else if (q < 0.30) { put(0.1, 1.85, 0.05, 0.42, 0.28, 0.04, [0.02, 0.022, 0.025], [0.35, 0.2, 0]); const col = R() < 0.5 ? [0.15, 0.7, 1.0] : [1.0, 0.55, 0.12]; for (let j = 0; j < 5; j++) { const l = 0.08 + R() * 0.26; put(-0.24 + l, 2.03 - j * 0.09, 0.094, l, 0.014, 0.004, col, LAMP(1.4)); } } else if (q < 0.42) { put(0.2, 1.6, 0.09, 0.05, 1.6, 0.05, RUST, STEELM); put(0.4, 1.6, 0.09, 0.035, 1.6, 0.035, STEEL, STEELM); } else if (q < 0.5) { put(0, 0.75, 0.10, 0.34, 0.45, 0.10, PLANK, STEELM); put(0.2, 1.05, 0.205, 0.03, 0.03, 0.006, [0.2, 1.0, 0.4], LAMP(2)); }
      }
      if (!h || door || h === DEPOT.locker || h < 1.3 && h !== DEPOT.low || h === CLIMB.tower || this.big && h !== DEPOT.low && h !== DEPOT.rack) continue;
      if (h === DEPOT.low) { const col = kind === 'store' ? [[0.24, 0.19, 0.10], [0.10, 0.17, 0.13], [0.20, 0.21, 0.22]][R() * 3 | 0] : [0.24, 0.26, 0.28]; S.slab(c[0], 0.67, c[2], 0.93, 0.60, 0.93, col, WALLM); S.slab(c[0], 0.06, c[2], 0.85, 0.06, 0.85, PLANK2, DULL); S.slab(c[0], 1.30, c[2], 0.97, 0.05, 0.97, PLANK2, STEELM); for (const x of [-1, 1]) for (const z of [-1, 1]) S.slab(c[0] + x * 0.91, 0.67, c[2] + z * 0.91, 0.055, 0.62, 0.055, STEEL, STEELM); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { S.slab(c[0] + x * 0.945, 0.67, c[2] + z * 0.945, x ? 0.015 : 0.6, 0.36, z ? 0.015 : 0.6, col.map((q) => q * 0.6), WALLM); S.slab(c[0] + x * 0.965 + z * 0.4, 0.92, c[2] + z * 0.965 + x * 0.4, x ? 0.006 : 0.12, 0.05, z ? 0.006 : 0.12, HAZARD, [0.5, 0, 0.12]); } if (R() < 0.35) S.slab(c[0] + (R() - 0.5) * 0.8, 1.42, c[2] + (R() - 0.5) * 0.8, 0.28, 0.09, 0.2, GUNMETAL, STEELM); }
      else if (kind === 'server' || kind === 'core' || kind === 'lab') { S.slab(c[0], 1.37, c[2], 0.88, 1.37, 0.96, [0.035, 0.038, 0.044], [0.45, 0.5, 0]); for (const s of [-1, 1]) for (let j = 0; j < 9; j++) { S.slab(c[0] + s * 0.885, 0.28 + j * 0.28, c[2], 0.012, 0.11, 0.86, [0.075, 0.08, 0.09], STEELM); for (let q = 0; q < 6; q++) if (R() < 0.6) S.slab(c[0] + s * 0.902, 0.28 + j * 0.28 + (R() - 0.5) * 0.12, c[2] - 0.75 + R() * 1.5, 0.004, 0.014, 0.022 + R() * 0.05, R() < 0.15 ? [1, 0.4, 0.1] : R() < 0.5 ? [0.1, 0.9, 0.5] : [0.15, 0.6, 1.0], LAMP(2.4)); } }
      else { for (const x of [-1, 1]) for (const z of [-1, 1]) S.slab(c[0] + x * 0.88, 1.37, c[2] + z * 0.94, 0.045, 1.37, 0.045, [0.35, 0.12, 0.03], [0.5, 0.4, 0]); for (const y of [0.12, 0.98, 1.84, 2.68]) { S.slab(c[0], y, c[2], 0.9, 0.035, 0.96, STEEL, STEELM); if (y < 2.6) for (let j = 0; j < 4; j++) { const hh = 0.16 + R() * 0.22; if (R() < 0.85) S.slab(c[0] + (j & 1 ? 0.42 : -0.42), y + 0.04 + hh, c[2] + (j & 2 ? 0.45 : -0.45), 0.24 + R() * 0.14, hh, 0.26 + R() * 0.14, [[0.25, 0.18, 0.10], [0.11, 0.14, 0.12], [0.20, 0.21, 0.23], [0.30, 0.09, 0.05]][R() * 4 | 0], WALLM); } } }
    }
    for (const l of this.lamps) { const w = l.small ? 0.3 : 0.72; S.slab(l.p[0], l.p[1] + 0.11, l.p[2], w + 0.06, 0.07, 0.20, PLANK2, STEELM); if (l.dead) S.slab(l.p[0], l.p[1] + 0.035, l.p[2], w, 0.012, 0.14, [0.12, 0.12, 0.12], DULL); }
    for (const d of this.doors) { for (const s of [-1, 1]) S.slab(d.p[0] + s * 0.97, 1.7, d.p[2], 0.05, 1.7, 0.30, STEEL, STEELM); S.slab(d.p[0], 3.15, d.p[2], 1, 0.26, 0.30, PLANK2, STEELM); for (const s of [-1, 1]) S.slab(d.p[0], 3.10, d.p[2] + s * 0.31, 0.30, 0.03, 0.012, [0.3, 0.9, 1.0], LAMP(2)); }
    for (const v of this.vents) { const g = CLIMB.duct, z = v.z0 - v.L / 2, l = v.L / 2, C = [0.20, 0.21, 0.22]; S.slab(v.x, 0.015, z, g, 0.015, l, C, STEELM); S.slab(v.x, 1.035, z, g + 0.03, 0.015, l, C, STEELM); for (const s of [-1, 1]) S.slab(v.x + s * (g + 0.012), 0.52, z, 0.012, 0.52, l, C, STEELM); for (let q = 0; q <= v.L / 1.0; q++) for (const s of [-1, 1]) { const Z = v.z0 - q; S.slab(v.x + s * (g - 0.012), 0.52, Z, 0.014, 0.52, 0.03, PLANK2, STEELM); if (s > 0) { S.slab(v.x, 1.01, Z, g, 0.014, 0.03, PLANK2, STEELM); S.slab(v.x, 0.03, Z, g, 0.008, 0.03, PLANK2, STEELM); } } }
    const w = this.tower; if (w) { const [x, h, z] = w.p; for (const a of [-1, 1]) for (const b of [-1, 1]) { S.slab(x + a * 0.88, h / 2, z + b * 0.88, 0.07, h / 2, 0.07, HAZARD, [0.5, 0.3, 0]); } for (let q = 0; q < 4; q++) { const y = 0.3 + q * 1.3; for (const s of [-1, 1]) { S.slab(x + s * 0.88, y, z, 0.05, 0.05, 0.88, STEEL, STEELM); S.slab(x, y, z + s * 0.88, 0.88, 0.05, 0.05, STEEL, STEELM); S.tube([x - 0.88, y, z + s * 0.88], [x + 0.88, y + 1.3, z + s * 0.88], 0.03, 0.03, STEEL, METAL, 6); S.tube([x + s * 0.88, y, z - 0.88], [x + s * 0.88, y + 1.3, z + 0.88], 0.03, 0.03, STEEL, METAL, 6); } } S.slab(x, h - 0.05, z, 0.99, 0.05, 0.99, PLANK2, STEELM); S.slab(x, 0.7, z, 0.7, 0.7, 0.7, PLANK2, WALLM); }
    for (const l of this.ladders) this.rungs(S, l);
    return S;
  },
  rungs(S, l) { const s = [-l.f[2], 0, l.f[0]], b = plus(l.p, l.f, 0.24); for (const e of [-1, 1]) { const q = plus(b, s, e * 0.27); S.tube([q[0], l.g, q[2]], [q[0], l.h + 0.02, q[2]], 0.03, 0.03, HAZARD, [0.5, 0.3, 0], 8); } for (let y = l.g + 0.3; y < l.h; y += 0.32) { const m = plus(b, s, -0.27), n = plus(b, s, 0.27); S.tube([m[0], y, m[2]], [n[0], y, n[2]], 0.02, 0.02, STEEL, METAL, 6); } },

  init() {
    const gl = Render.gl, X = Cosmos; X.base(); this.ready = true; for (const [K, list] of [[SHAPES, ['leaf2', 'drum', 'medkit', 'desk', 'locker', 'pebble', 'grate', 'lever', 'bannerT', 'dome']], [BEASTS, ['gunArm']], [CLIMBERS, Object.keys(CLIMBERS).filter((k) => /^(hero|ward|rifle)/.test(k))]]) for (const k of list) if (!X.mesh[k]) X.add(k, K[k]());
    this.prog = Render.program(MODEL_VS, DEPOT_FS); this.vao = gl.createVertexArray(); this.buf = gl.createBuffer(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12); } gl.bindVertexArray(null);
    this.grid = gl.createTexture(); this.ref = gl.createTexture(); this.refF = gl.createFramebuffer(); this.refD = gl.createRenderbuffer();
  },
  // 三角形を、奥行き16mごとにまとめる。見えない所を描かないため
  chunk(d) { const B = new Map(); for (let i = 0; i < d.length; i += 36) { const z = Math.floor(-(d[i + 2] + d[i + 14] + d[i + 26]) / 48); (B.get(z) || B.set(z, []).get(z)).push(i); } const out = new Float32Array(d.length); let n = 0; this.parts = []; for (const [z, L] of B) { this.parts.push([z, n / 12, L.length * 3]); for (const i of L) for (let j = 0; j < 36; j++) out[n++] = d[i + j]; } return out; },
  put(mesh, p, q, s, o = {}) { this.items.push({ mesh, p, q, s: typeof s === 'number' ? [s, s, s] : s, ...o }); },
  // 近い光を選ぶ。spots は見張りの懐中電灯や、撃った時の光
  choose(eye, t, spots, alarm) {
    const out = [...spots]; for (const l of this.lamps) { if (l.dead) continue; const d = Math.hypot(l.p[0] - eye[0], l.p[2] - eye[2]), k = clamp((30 - d) / 8, 0, 1); if (k <= 0) continue; let w = k * (l.flick ? (Math.sin(t * 23 + l.s) + Math.sin(t * 7.1 + l.s * 3) > -0.6 ? 1 : 0.12) : 1); const c = alarm > 0 ? l.c.map((x, i) => lerp(x, [7, 0.7, 0.35][i] * (0.55 + 0.45 * Math.sin(t * 6)), alarm * (l.neon ? 0 : 0.72))) : l.c; out.push({ p: l.p, r: l.r, c: c.map((x) => x * w), d, lamp: l }); }
    const most = Touch.on ? 7 : DEPOT.lamps, keep = out.sort((a, b) => (a.d || 0) - (b.d || 0)).slice(0, most); if (out.length > most) { const e = out[most].d; for (const l of keep) if (l.lamp) l.c = l.c.map((x) => x * clamp((e - l.d) / 2, 0, 1)); } return { keep, all: out };
  },
  frame(cam, time, o) {
    const gl = Render.gl, X = Cosmos; if (!this.ready) this.init(); Render.resize(); const W = Render.canvas.width, Hh = Render.canvas.height; X.size(W, Hh, Touch.on ? 0.8e6 : 1.45e6); const w = X.w, h = X.h, asp = w / h, tan = Math.tan(cam.fov / 2), bind = (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); };
    if (this.dirty) { this.dirty = false; const d = this.chunk(this.shape().d); this.count = d.length / 12; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); }
    if (this.gridDirty) { this.gridDirty = false; bind(2, this.grid); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, DEPOT.W, this.L, 0, gl.RED, gl.UNSIGNED_BYTE, Uint8Array.from(this.H, (x) => Math.min(x, 9) / 9 * 255)); X.wrap(gl.TEXTURE_2D, gl.NEAREST); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); }
    const rw = w >> 1, rh = h >> 1; if (this.rw !== rw || this.rh !== rh) { this.rw = rw; this.rh = rh; gl.deleteTexture(this.ref); this.ref = gl.createTexture(); bind(3, this.ref); gl.texStorage2D(gl.TEXTURE_2D, 7, X.fmt[0], rw, rh); X.wrap(gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR); gl.bindRenderbuffer(gl.RENDERBUFFER, this.refD); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, rw, rh); gl.bindFramebuffer(gl.FRAMEBUFFER, this.refF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.ref, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.refD); }
    gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); if (this.sky) gl.clearColor(0.010, 0.015, 0.032, 1); else gl.clearColor(0, 0, 0, 1);
    const u = this.prog.u, pass = (vp, eye, mirror, L) => {
      gl.useProgram(this.prog.p); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, eye); gl.uniform1f(u.uMirror, mirror); gl.uniform1i(u.uGrid, 2); gl.uniform1i(u.uRef, 3); gl.uniform2f(u.uRes, w, h); gl.uniform4f(u.uG, this.x0, 0, DEPOT.W, this.L); gl.uniform1f(u.uTown, this.sky ? 1 : 0); gl.uniform1f(u.uOut, this.out ? 1 : 0); gl.uniform3fv(u.uMoon, MOON); gl.uniform3fv(u.uMoonC, this.sky ? [0.34, 0.47, 0.72] : this.big ? [0.13, 0.17, 0.23] : [0, 0, 0]); gl.uniform1f(u.uHaze, this.out ? 0.0032 : this.big ? 0.0095 : 0.016); if (this.big) gl.uniform3f(u.uFog, 0.022 + o.alarm * 0.02, 0.034, 0.050); else gl.uniform3f(u.uFog, 0.012 + o.alarm * 0.02, 0.016, this.sky ? 0.030 : 0.022); gl.uniform1f(u.uAlarm, o.alarm * (0.6 + 0.4 * Math.sin(time * 6))); gl.uniform3f(u.uFlashC, 1.6, 1.3, 1.0);
      const P = new Float32Array(44), K = new Float32Array(33), D = new Float32Array(44); L.forEach((l, i) => { P.set([...l.p, l.r], i * 4); K.set(l.c, i * 3); if (l.dir) D.set([...l.dir, l.cut], i * 4); }); gl.uniform4fv(u.uL, P); gl.uniform3fv(u.uLC, K); gl.uniform4fv(u.uLD, D); gl.uniform1i(u.uN, L.length);
      const B = new Float32Array(30); o.blobs.slice(0, 10).forEach((b, i) => B.set(b, i * 3)); gl.uniform3fv(u.uB, B); gl.uniform1i(u.uBN, Math.min(10, o.blobs.length));
      gl.uniform3f(u.uP, 0, 0, 0); gl.uniform4f(u.uQ, 0, 0, 0, 1); gl.uniform3f(u.uS, 1, 1, 1); gl.uniform1f(u.uLevel, 1); gl.uniform1f(u.uFlash, 0); gl.uniform1f(u.uGlow, 1); gl.bindVertexArray(this.vao); if (!this.out) for (const [z, a, n] of this.parts) { const f = cam.fwd; let on = false; const far = this.sky ? 45 : 4; for (const x of [this.x0 - far, this.x0 + DEPOT.W * 2 + far]) for (const h of [this.big ? -40 : 0, this.sky ? SPIRE.sky : this.big ? this.big.high : 9]) for (const q of [-z * 16 + 3, -z * 16 - 19]) if ((x - eye[0]) * f[0] + (h - cam.p[1]) * f[1] + (q - eye[2]) * f[2] > 0) on = true; if (on && Math.abs(-z * 16 - 8 - eye[2]) < (mirror ? 60 : 130)) gl.drawArrays(gl.TRIANGLES, a, n); } gl.uniform1f(u.uLevel, 0);
      for (const it of this.items) { const d = it.p.map((x, i) => x - eye[i]); if (this.out ? mirror : V.len(d) > 60 || mirror && V.len(d) > 26) continue; const m = X.mesh[it.mesh]; gl.uniform3fv(u.uP, it.p); gl.uniform4fv(u.uQ, it.q); gl.uniform3fv(u.uS, it.s); gl.uniform1f(u.uFlash, it.flash || 0); gl.uniform1f(u.uGlow, it.glow ?? 1); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); }
    };
    const flip = (a) => [a[0], -a[1], a[2]], proj = M4.perspective(cam.fov, asp, this.out ? 0.25 : 0.07, this.out ? 700 : 160), vp = M4.mul(proj, M4.view(cam.right, cam.up, cam.fwd, cam.p)), e2 = flip(cam.p), vp2 = M4.mul(proj, M4.view(flip(cam.right), flip(cam.up), flip(cam.fwd), e2));
    bind(3, null); bind(2, this.grid); gl.bindFramebuffer(gl.FRAMEBUFFER, this.refF); gl.viewport(0, 0, rw, rh); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); pass(vp2, e2, 1, o.lights.slice(0, 5)); { const c2 = { p: e2, right: flip(cam.right), up: flip(cam.up), fwd: flip(cam.fwd) }; gl.depthMask(false); X.sparks(vp2, c2); gl.depthMask(true); } bind(3, this.ref); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, X.ms); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); pass(vp, cam.p, 0, o.lights); gl.depthMask(false); X.sparks(vp, cam);
    bind(3, null); bind(2, null); const Lv = X.levels; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, X.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, Lv[0].f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); X.finish(Lv[0], W, Hh, time);
  },
};
