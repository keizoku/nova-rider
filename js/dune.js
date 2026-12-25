'use strict';
// 荒野の騎鳥の、実写に近い描き方。明るさの扱い、にじみ、光の粒は宇宙（js/cosmos.js）と、影の絵とまだら模様は森（js/grove.js）と同じ物を使う。
//   曲がりくねった谷を、進む向き d と、谷のまん中からのずれ u で表す。谷は、いつも同じ式から作る（JS と GLSL で同じ形にする）
//   ところどころに、谷を横切る裂け目がある。岩、岩の柱、枯れ草、骨は、場所ごとに決まった物が並ぶ
const DUNE_SUN = V.norm([-0.40, 0.72, -0.56]);
const soft = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const Gorge = {
  seed: 5, gaps: [], cells: new Map(), falls: [],
  // がけ崩れで、えぐれた深さ
  notch(d, s) { let n = 0; for (const f of this.falls) if (f.s === s) n = Math.max(n, f.z * (1 - soft(0.45, 1, Math.abs(d - f.d) / 9 + 0.08 * Math.sin(d * 1.7)))); return n; },
  rnd(k, n) { let h = Math.imul(k + 7919, 374761393) ^ Math.imul(n + this.seed * 131, 668265263); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; },
  cx: (d) => 34 * Math.sin(d * 0.0068) + 15 * Math.sin(d * 0.0151 + 1),
  slope: (d) => 0.2312 * Math.cos(d * 0.0068) + 0.2265 * Math.cos(d * 0.0151 + 1),
  yaw(d) { return -Math.atan(this.slope(d)); },
  wide: (d, s) => 17 + 4 * Math.sin(d * 0.012 + s * 2) + 2.2 * Math.sin(d * 0.041 + s * 5),
  jag: (u) => 0.7 * Math.sin(u * 0.45) + 0.35 * Math.sin(u * 1.3 + 2),
  // 裂け目を除いた地面の高さ
  floor(d, u) { const W = this.wide(d, u < 0 ? -1 : 1); return Math.sin(d * 0.035) + 0.55 * Math.sin(d * 0.083 + u * 0.12) + 0.2 * Math.sin(u * 0.5 + d * 0.15) + 1.6 * soft(W - 7, W + 1, Math.abs(u)); },
  wall(d, u) { const s = u < 0 ? -1 : 1, a = Math.abs(u) - this.wide(d, s) - (this.falls.length ? this.notch(d, s) : 0), k = 1 + 0.30 * Math.sin(d * 0.021 + s * 3) + 0.18 * Math.sin(d * 0.053 + s); return a <= 0 ? 0 : k * (17 * soft(0, 3.2, a) + 3 * soft(3.2, 10, a) + 12 * soft(10, 13, a) + 2 * soft(13, 21, a) + 16 * soft(21, 25, a) + 9 * soft(25, 60, a)); },
  at(d, u) { return [this.cx(d) + u, this.floor(d, u), -d]; },
  land(x, z) { const d = -z, u = x - this.cx(d); return this.floor(d, u) + this.wall(d, u); },
  // k 番目の裂け目。なければ null
  gap(k) { if (this.rails || k < 1 || this.rnd(k, 1) > 0.80) return null; return { c: k * 135 + this.rnd(k, 2) * 55, h: 3.4 + this.rnd(k, 3) * 2.4 }; },
  near(d, R, fn) { for (let k = Math.floor((d - R) / 135) - 1; k <= Math.floor((d + R) / 135); k++) { const g = this.gap(k); if (g && Math.abs(g.c - d) < R + g.h) fn(g); } },
  over(d, u) { let r = null; this.near(d, 8, (g) => { if (Math.abs(d - this.jag(u) - g.c) < g.h - 0.4) r = g; }); return r; },
  // 16m ごとの障害物。low は跳び越えられる岩、tall は岩の柱
  things(k) {
    let L = this.cells.get(k); if (L) return L; L = []; const r = (n) => this.rnd(k, n + 20), d0 = k * 16; let clear = d0 > 90; this.near(d0 + 8, 24, () => { clear = false; });
    if (clear) for (let i = 0; i < 2; i++) { const t = r(i * 9), d = d0 + r(i * 9 + 1) * 16, W = Math.min(this.wide(d, 1), this.wide(d, -1)) - 3.5, u = (r(i * 9 + 2) * 2 - 1) * W; if (t > (i ? 0.30 : 0.62)) continue; const tall = t < (i ? 0.10 : 0.22), R = tall ? 1.2 + r(i * 9 + 3) * 1.1 : 0.9 + r(i * 9 + 3) * 0.8; if (L.some((o) => Math.hypot(o.d - d, o.u - u) < 6)) continue; L.push({ d, u, r: R, h: tall ? 7 + r(i * 9 + 4) * 7 : R * 0.95, tall, a: r(i * 9 + 5) * 6.28, s: r(i * 9 + 6), id: k * 2 + i }); }
    if (this.rails) L = L.filter((o) => Math.abs(o.u) > 10.5); if (this.cells.size > 600) this.cells.clear(); this.cells.set(k, L); return L;
  },
  around(d, R, fn) { for (let k = Math.floor((d - R) / 16); k <= Math.floor((d + R) / 16); k++) for (const o of this.things(k)) fn(o); },
  // 日なたか日かげか。がけの影を調べる
  lit(p) { let c = 1; for (let i = 1; i < 11; i++) { const t = i * i * 0.62, q = p.map((x, k) => x + DUNE_SUN[k] * t); c = Math.min(c, (q[1] - this.land(q[0], q[2])) / t + 0.02); } return soft(-0.02, 0.09, c); },
};

const DUNE_GLSL = `
uniform vec3 uEye, uSun; uniform sampler2D uTex, uSh; uniform mat4 uLVP; uniform float uTime; uniform vec3 uGap[8]; uniform vec3 uFall[4];
float cxAt(float d){ return 34.0*sin(d*0.0068)+15.0*sin(d*0.0151+1.0); }
float wideAt(float d, float s){ return 17.0+4.0*sin(d*0.012+s*2.0)+2.2*sin(d*0.041+s*5.0); }
float jagAt(float u){ return 0.7*sin(u*0.45)+0.35*sin(u*1.3+2.0); }
float floorAt(float d, float u){ float W = wideAt(d,u<0.0?-1.0:1.0); return sin(d*0.035)+0.55*sin(d*0.083+u*0.12)+0.2*sin(u*0.5+d*0.15)+1.6*smoothstep(W-7.0,W+1.0,abs(u)); }
float wallAt(float d, float s, float a){ float k = 1.0+0.30*sin(d*0.021+s*3.0)+0.18*sin(d*0.053+s); return a<=0.0?0.0:k*(17.0*smoothstep(0.0,3.2,a)+3.0*smoothstep(3.2,10.0,a)+12.0*smoothstep(10.0,13.0,a)+2.0*smoothstep(13.0,21.0,a)+16.0*smoothstep(21.0,25.0,a)+9.0*smoothstep(25.0,60.0,a)); }
float notchAt(float d, float s){ float n = 0.0; for(int i=0;i<4;i++){ if(uFall[i].z==0.0) break; if(uFall[i].z*s>0.0) n = max(n,abs(uFall[i].z)*(1.0-smoothstep(0.45,1.0,abs(d-uFall[i].x)/9.0+0.08*sin(d*1.7)))); } return n; }
float landY(vec3 p){ float d = -p.z, u = p.x-cxAt(d), s = u<0.0?-1.0:1.0; return floorAt(d,u)+wallAt(d,s,abs(u)-wideAt(d,s)-notchAt(d,s)); }
float litAt(vec3 p){ float c = 1.0; for(int i=1;i<11;i++){ float t = float(i*i)*0.62; vec3 q = p+uSun*t; c = min(c,(q.y-landY(q))/t+0.02); } return smoothstep(-0.02,0.09,c); }
vec3 haze(vec3 d){ float s = max(dot(d,uSun),0.0), y = clamp(d.y,0.0,1.0); return mix(vec3(0.46,0.30,0.19),vec3(0.075,0.155,0.25),smoothstep(0.0,0.55,y))+vec3(1.0,0.62,0.30)*(0.11*pow(s,4.0)+0.3*pow(s,30.0)); }
float shadowAt(vec3 p){ vec3 s = (uLVP*vec4(p,1.0)).xyz*0.5+0.5; if(any(lessThan(s,vec3(0.005)))||any(greaterThan(s,vec3(0.995)))) return 1.0; float k = 0.0; for(int x=-1;x<2;x++) for(int y=-1;y<2;y++) k += step(s.z-0.0011,texture(uSh,s.xy+vec2(x,y)/2048.0).r); return k/9.0; }
const vec3 SUNC = vec3(2.15,1.60,1.03);
vec3 sky(vec3 n){ return mix(vec3(0.19,0.105,0.06),vec3(0.145,0.19,0.26),n.y*0.5+0.5); }
vec4 veil(vec3 c, vec3 w, float mark){ vec3 v = w-uEye; float d = length(v); vec3 r = v/d; float f = 1.0-exp(-max(d-20.0,0.0)*0.0040*mix(1.15,0.7,smoothstep(0.0,45.0,w.y))); c = mix(c,haze(vec3(r.x,max(r.y,0.0)*0.6,r.z)),f); if(!(c.r+c.g+c.b<400.0)) c = haze(r); return vec4(max(c,0.0),d*mark); }
// 岩の表面。横にしま模様が走り、縦に割れる
vec2 plane(vec3 p, vec3 n){ return n.y>0.72 ? p.xz : abs(n.x)>abs(n.z) ? vec2(p.z+p.x*0.3,p.y) : vec2(p.x+p.z*0.3,p.y); }
float bed(vec3 p){ return p.y+(texture(uTex,p.xz*0.011).r-0.5)*5.0; }
float rockH(vec3 p, vec3 n){ vec2 u = plane(p,n); float y = bed(p); return texture(uTex,vec2(y*0.10,0.31+u.x*0.0016)).r*0.75+texture(uTex,vec2(y*0.41,u.x*0.006)).b*0.28+texture(uTex,u*vec2(0.070,0.016)).g*0.36+texture(uTex,u*0.13+0.2).r*0.42+texture(uTex,u*0.47).b*0.24+texture(uTex,u*1.3).b*0.07+0.17; }
vec3 rockC(vec3 p, vec3 n, float h){ vec2 u = plane(p,n); float y = bed(p), a = texture(uTex,vec2(y*0.034,0.7)).r, b = texture(uTex,vec2(y*0.13,0.2+u.x*0.002)).r; vec3 c = mix(vec3(0.27,0.095,0.045),vec3(0.50,0.215,0.095),smoothstep(0.30,0.62,a)); c = mix(c,vec3(0.63,0.41,0.245),smoothstep(0.56,0.74,b)*0.75); c = mix(c,vec3(0.19,0.075,0.045),smoothstep(0.42,0.26,b)*0.6);
  c *= 0.55+0.45*smoothstep(0.55,1.35,h); float st = texture(uTex,u*vec2(0.09,0.008)+0.4).r; c *= mix(1.0,0.55,smoothstep(0.56,0.72,st)*step(n.y,0.72)); return c*(0.82+0.36*texture(uTex,u*0.31).b); }      // 縦に流れた黒いしみ
vec3 rockN(vec3 p, vec3 n, float h, float k){ vec3 t = normalize(cross(n,abs(n.y)>0.9?vec3(1.0,0.0,0.0):vec3(0.0,1.0,0.0))), b = cross(t,n); float e = 0.09; return normalize(n-(t*(rockH(p+t*e,n)-h)+b*(rockH(p+b*e,n)-h))/e*k); }
`;
// 谷。横の並び（c）は、±1 の内が床、外ががけ。縦の並び（d）は、裂け目のふちに合わせて毎回並べる
const GORGE_VS = COSMOS_HEAD + `layout(location=0) in vec2 aC; layout(location=1) in float iA; layout(location=2) in float iB; uniform mat4 uVP; out vec3 vW, vN; out vec3 vK;` + COSMOS_GLSL + DUNE_GLSL + `
float cut(float d, float u){ float q = d-jagAt(u), m = 0.0; for(int i=0;i<8;i++) m = max(m,smoothstep(0.0,0.9,uGap[i].y-abs(q-uGap[i].x))); return m; }
vec3 pos(float r, float c, out float m){ float s = c<0.0?-1.0:1.0, W = wideAt(r,s), a = abs(c)-1.0, u = a<0.0?c*W:s*(W+a), d = r+jagAt(u); W = wideAt(d,s); u = a<0.0?c*W:s*(W+a+notchAt(d,s)); float h = wallAt(d,s,a), f = floorAt(d,u); m = cut(d,u);
  float bulge = a>0.0 ? smoothstep(0.0,1.2,a)*(textureLod(uTex,vec2(d*0.016+s*0.3,h*0.004),1.0).r*7.0+textureLod(uTex,vec2(d*0.052,h*0.022+s),1.0).g*2.6+textureLod(uTex,vec2(h*0.055+0.3,d*0.002),1.0).r*2.4-3.4) : 0.0; u += s*max(bulge,0.0);
  return vec3(cxAt(d)+u,f+h-m*(44.0+h*0.8),-d); }
void main(){ float r = aC.y<0.5?iA:iB, m, x; vec3 p = pos(r,aC.x,m); vec3 a = pos(r+0.35,aC.x,x)-p, b = pos(r,aC.x+(abs(aC.x)<1.0?0.02:0.16),x)-p; vN = normalize(cross(a,b)); if(vN.y<0.0) vN = -vN; vW = p; float cd = -p.z, cu = p.x-cxAt(cd); vK = vec3(litAt(p+vN*0.3),m,floorAt(cd,cu)); gl_Position = uVP*vec4(p,1.0); }`;
const GORGE_FS = COSMOS_HEAD + `in vec3 vW, vN, vK; out vec4 o;` + COSMOS_GLSL + DUNE_GLSL + `
void main(){ vec3 n0 = normalize(vN), v = normalize(uEye-vW), gx = cross(dFdx(vW),dFdy(vW)); float pit = max(smoothstep(0.10,0.6,vK.z-vW.y),smoothstep(0.02,0.10,vK.y)); gx /= max(length(gx),1e-9); if(dot(gx,v)<0.0) gx = -gx; if(pit>0.0) n0 = normalize(mix(n0,gx,pit)+vec3(0.0,1e-4,0.0)); vec3 n = n0;      // 裂け目の中では、面の本当の向きを使う
   vec2 p = vW.xz; float dist = length(vW-uEye), a = texture(uTex,p*0.013).r, f = texture(uTex,p*0.09).r, g = texture(uTex,p*0.9).b, deep = clamp((vK.z-vW.y)/13.0,0.0,1.0);
  float sand = smoothstep(0.80,0.90,n0.y+(f-0.5)*0.22)*(1.0-pit); vec3 alb; float ao = 1.0;
  float h = 1.0; vec3 rc = vec3(0.40,0.20,0.11), rn = n0; if(sand<0.995){ h = rockH(vW,n0); rc = rockC(vW,n0,h); if(dist<200.0) rn = rockN(vW,n0,h,0.34*(1.0-smoothstep(60.0,200.0,dist))); }
  // 砂。風の跡、小石、ひび割れた土
  float near = 1.0-smoothstep(18.0,75.0,dist), w = (p.x*0.42+p.y*0.9)*4.6+f*15.0+a*22.0, rip = sin(w)*0.5+0.5, clay = smoothstep(0.53,0.62,texture(uTex,p*0.021+0.4).r), cr = texture(uTex,p*0.155).g, pe = smoothstep(0.60,0.72,texture(uTex,p*1.35).b);
  vec3 sc = mix(vec3(0.41,0.205,0.100),vec3(0.54,0.310,0.165),a*0.6+rip*0.22*near+f*0.25); sc = mix(sc,mix(vec3(0.20,0.095,0.055),vec3(0.47,0.255,0.145),smoothstep(0.10,0.42,cr)),clay*0.85); sc = mix(sc,rc*0.9+vec3(0.05,0.03,0.02),pe*0.55*(1.0-smoothstep(10.0,40.0,dist))); sc *= 0.80+0.42*g;
  vec3 sn = normalize(n0+vec3(0.42,0.0,0.9)*cos(w)*0.17*near*(1.0-clay)+vec3(texture(uTex,p*0.37).r-0.5,0.0,texture(uTex,p*0.37+0.5).r-0.5)*0.55+vec3(g-0.5,0.0,texture(uTex,p*0.9+0.3).b-0.5)*0.55*near);
  alb = mix(rc,sc,sand); n = normalize(mix(rn,sn,sand)); ao = mix(0.35+0.65*smoothstep(0.45,1.25,h),mix(1.0,0.55+0.45*smoothstep(0.05,0.35,cr),clay),sand); ao *= 0.55+0.45*smoothstep(-0.5,5.0,vW.y-vK.z+sand*4.0); ao *= pow(1.0-deep,2.2);
  float rim = 1e6; for(int i=0;i<8;i++) rim = min(rim,abs(abs(-vW.z-jagAt(vW.x-cxAt(-vW.z))-uGap[i].x)-uGap[i].y)); alb *= mix(0.42,1.0,smoothstep(0.0,2.2,rim+(f-0.5)*2.0));      // ふちは、くずれて黒ずむ
  float sh = vK.x*(dist<120.0?shadowAt(vW+n0*0.14):1.0)*(1.0-smoothstep(0.0,0.25,deep)*0.85), nl = max(dot(n,uSun),0.0); vec3 c = alb*(sky(n)*0.62*ao+SUNC*sh*nl*mix(1.0,ao,0.5)+vec3(0.26,0.12,0.052)*(0.5-0.5*n.y)*ao*0.75);
  c += SUNC*sh*alb*pow(1.0-max(dot(n,v),0.0),3.0)*pow(max(dot(-v,uSun),0.0),2.0)*0.35; o = veil(c,vW,1.0); }`;
// 岩（0）、岩の柱（1）、とげの木（2）、骨（3）、枯れ草（4）
const DUNE_VS = COSMOS_HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU; layout(location=3) in vec3 iP; layout(location=4) in vec3 iS; layout(location=5) in vec4 iQ; layout(location=6) in float iR;
uniform mat4 uVP; uniform highp int uKind; out vec3 vW, vN; out vec2 vU; out float vL; flat out float vR;` + COSMOS_GLSL + DUNE_GLSL + `
void main(){ vU = aU; vR = iR; vN = rot(iQ,aN/iS); vW = iP+rot(iQ,aP*iS); if(uKind==4) vW.x += 0.05*sin(uTime*3.1+iP.x+iP.z)*aU.y; vL = litAt(uKind==4||uKind==0?iP+vec3(0.0,0.5,0.0):vW+normalize(vN)*0.2); gl_Position = uVP*vec4(vW,1.0); }`;
const DUNE_FS = COSMOS_HEAD + `in vec3 vW, vN; in vec2 vU; in float vL; flat in float vR; out vec4 o; uniform highp int uKind; uniform sampler2D uLeaf;` + COSMOS_GLSL + DUNE_GLSL + `
void main(){ vec3 n = normalize(vN), v = normalize(uEye-vW), alb; float dist = length(vW-uEye), ao = 1.0, back = 0.0, d = -vW.z, up = vW.y-floorAt(d,vW.x-cxAt(d));
  if(uKind<2){ vec3 p = vW+vR*31.0; float h = rockH(p,n); alb = rockC(p,n,h)*(0.85+0.3*vR); vec3 n0 = n; n = rockN(p,n,h,0.30); ao = 0.40+0.60*smoothstep(0.45,1.2,h); float dust = smoothstep(0.55,0.9,n0.y+(texture(uTex,vW.xz*0.3).r-0.5)*0.5); alb = mix(alb,vec3(0.55,0.33,0.18),dust*0.65); alb = mix(alb,vec3(0.50,0.29,0.155),smoothstep(0.55,0.0,up)*0.7); ao *= 0.45+0.55*smoothstep(-0.1,0.9,up); }
  else if(uKind==2){ float r = abs(fract(vU.x*11.0)-0.5)*2.0; alb = mix(vec3(0.10,0.13,0.055),vec3(0.27,0.30,0.13),r)*(0.8+0.4*vR); alb = mix(alb,vec3(0.62,0.52,0.34),smoothstep(0.86,1.0,r)*step(0.5,fract(vU.y*46.0))); alb = mix(alb,vec3(0.30,0.20,0.12),smoothstep(0.9,0.0,up)*0.8); ao = (0.45+0.55*r)*(0.5+0.5*smoothstep(0.0,1.0,up)); }
  else if(uKind==3){ float k = texture(uTex,vW.zy*0.35).r, c = texture(uTex,vec2(vU.x*0.5,vU.y*0.9)).g; alb = mix(vec3(0.42,0.32,0.21),vec3(0.70,0.62,0.48),k)*(0.55+0.45*smoothstep(0.05,0.3,c)); alb = mix(alb,vec3(0.50,0.30,0.16),smoothstep(1.4,0.0,up)*0.6); ao = 0.5+0.5*smoothstep(0.0,1.5,up); }
  else { vec4 t = texture(uLeaf,vU); if(t.a<0.40-smoothstep(4.0,40.0,dist)*0.10) discard; float l = t.r/max(t.a,0.3); alb = mix(vec3(0.50,0.31,0.13),vec3(0.70,0.50,0.25),vR)*(0.40+l*0.8)*(0.65+0.35*vU.y); if(dot(n,v)<0.0) n = -n; n = normalize(n+vec3(0.0,0.8,0.0)); back = 0.7; ao = 0.7+0.3*vU.y; }
  float sh = vL*shadowAt(vW+normalize(vN)*0.10), nl = max(dot(n,uSun),0.0); vec3 c = alb*(sky(n)*0.62*ao+SUNC*sh*nl+vec3(0.26,0.12,0.052)*(0.5-0.5*n.y)*ao*0.8+SUNC*sh*back*0.35*pow(max(dot(-v,uSun),0.0),2.0)); c += SUNC*sh*alb*pow(1.0-max(dot(n,v),0.0),4.0)*0.25; o = veil(c,vW,1.0); }`;
// 鳥、乗り手、敵。ざらつき（vM.x）が 1 なら羽根
const BEAST_FS = COSMOS_HEAD + `in vec3 vO, vW, vN, vL, vC, vM; out vec4 o; uniform vec3 uBlastP, uBlastC; uniform float uFlash, uSeed, uGlow, uLit;` + COSMOS_GLSL + DUNE_GLSL + `
void main(){ vec3 n = normalize(vN), v = normalize(uEye-vW), alb = vC; if(dot(n,v)<0.0) n = -n; float ro = vM.x, metal = vM.y, plume = step(0.98,ro), d = fbm(vO*4.0+uSeed);
  if(plume>0.5){ float b = n3(vO*vec3(95.0,60.0,14.0)); alb *= 0.62+0.55*b+0.25*d; ro = 0.85; } else if(vM.z<0.01){ if(ro<0.6){ vec3 a = abs(vL); vec2 u = (a.x>a.y&&a.x>a.z?vO.zy:a.y>a.z?vO.xz:vO.xy)*vec2(2.7,3.3), f = abs(fract(u)-0.5); float px = length(fwidth(vO)); alb *= 0.88+0.2*h1(floor(u)+uSeed); alb *= 1.0-0.5*(1.0-smoothstep(0.008,0.02+px*3.5,0.5-max(f.x,f.y)))*(1.0-smoothstep(0.02,0.07,px)); float c = smoothstep(0.60,0.66,n3(vO*19.0)*0.5+d*0.55); alb = mix(alb,vec3(0.30),c*0.8); metal = mix(metal,0.9,c); } else alb *= 0.75+0.5*n3(vO*42.0);
    float dust = smoothstep(0.42,0.75,d+vN.y*0.18); alb = mix(alb,vec3(0.44,0.27,0.15),dust*0.45); ro = mix(ro,0.95,dust*0.7); metal *= 1.0-dust*0.6; }
  vec3 f0 = mix(vec3(0.045),alb,metal), h = normalize(v+uSun), r = reflect(-v,n); float nl = max(dot(n,uSun),0.0), nh = max(dot(n,h),0.0), a = ro*ro, q = nh*nh*(a*a-1.0)+1.0, fr = pow(1.0-max(dot(n,v),0.0),5.0), sh = uLit*shadowAt(vW+n*0.07), wrap = mix(nl,clamp(dot(n,uSun)*0.7+0.3,0.0,1.0),plume);
  vec3 c = alb*(1.0-metal)*(sky(n)*0.70+vec3(0.26,0.12,0.052)*(0.5-0.5*n.y)*0.7+SUNC*sh*wrap)+(f0+(1.0-f0)*pow(1.0-max(dot(h,v),0.0),5.0))*min(a*a/(q*q*4.0*max(nl+0.3,0.3)),14.0)*nl*SUNC*sh*0.6; vec3 env = mix(vec3(0.18,0.10,0.055),haze(r),smoothstep(-0.2,0.2,r.y)); c += env*(f0+(max(vec3(1.0-ro),f0)-f0)*fr)*mix(1.0,0.35,plume); c += alb*SUNC*(0.10+0.5*sh)*pow(1.0-max(dot(n,v),0.0),3.0)*(0.25+1.6*pow(max(dot(-v,uSun),0.0),3.0));
  vec3 bl = uBlastP-vW; float bd = dot(bl,bl); c += alb*max(dot(n,bl/sqrt(bd+0.01)),0.0)*uBlastC/(1.0+bd*0.02); c += vC*vM.z*uGlow; o = veil(mix(c,vec3(2.8,1.9,1.1),uFlash),vW,-1.0); }`;
// 空。2つの月、うすい雲、遠くの台地
const DUNE_SKY = COSMOS_HEAD + `in vec2 v; out vec4 o; uniform vec3 uR, uU, uF; uniform vec2 uTan;` + COSMOS_GLSL + DUNE_GLSL + `
vec3 moon(vec3 d, vec3 m, float r, vec3 tint, vec3 bg, float seed){ float c = dot(d,m); if(c<0.9) return bg; vec3 x = normalize(cross(m,vec3(0.0,1.0,0.0))), y = cross(x,m); vec2 q = vec2(dot(d,x),dot(d,y))/r; float l = length(q); if(l>1.02) return bg; vec3 n = normalize(x*q.x+y*q.y-m*sqrt(max(1.0-l*l,0.0))); float t = texture(uTex,q*0.21+seed).r*0.7+texture(uTex,q*0.55+seed).g*0.4, li = smoothstep(-0.05,0.75,dot(n,normalize(uSun*vec3(1.0,0.5,1.0)+vec3(-0.5,0.2,0.9)))); return mix(bg,bg*0.80+tint*(0.26+0.42*t)*li,smoothstep(1.02,0.985,l)*0.92); }
void main(){ vec3 d = normalize(uF+uR*v.x*uTan.x+uU*v.y*uTan.y), c = haze(d); c = moon(d,normalize(vec3(0.40,0.235,-0.88)),0.150,vec3(0.62,0.50,0.40),c,0.2); c = moon(d,normalize(vec3(0.08,0.31,-0.95)),0.040,vec3(0.55,0.60,0.66),c,0.7);
  if(d.y>0.01){ vec2 q = d.xz/(d.y+0.12); float w = texture(uTex,q*vec2(0.035,0.11)+uTime*0.0007).r*0.6+texture(uTex,q*vec2(0.10,0.32)+0.3).r*0.4; c = mix(c,vec3(0.66,0.46,0.33)+vec3(0.7,0.4,0.2)*pow(max(dot(d,uSun),0.0),8.0),smoothstep(0.52,0.80,w)*0.62*smoothstep(0.01,0.25,d.y)); }
  float az = atan(d.x,-d.z), me = texture(uTex,vec2(az*0.16+0.1,0.4)).r; me = 0.018+0.055*smoothstep(0.50,0.56,me)+0.03*smoothstep(0.60,0.64,me); c = mix(c,mix(vec3(0.24,0.13,0.09),haze(vec3(d.x,0.0,d.z)),0.62),smoothstep(me+0.003,me-0.003,d.y)); o = vec4(c,900.0); }`;
// 物のすき間の暗さと、低くただよう砂ぼこり
const DUNE_AIR = COSMOS_HEAD + `in vec2 v; out vec4 o; uniform vec3 uR, uU, uF; uniform vec2 uTan; uniform sampler2D uT; uniform mat4 uVP; uniform float uAO;` + COSMOS_GLSL + DUNE_GLSL + `
void main(){ vec3 r = uF+uR*v.x*uTan.x+uU*v.y*uTan.y, d = normalize(r); float j = fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(0.06711,0.00584)))), D = min(abs(texture(uT,v*0.5+0.5).a),150.0), s = 0.0; for(int i=0;i<7;i++){ float t = (float(i)+j)/7.0*D; vec3 p = uEye+d*t; float up = p.y-floorAt(-p.z,p.x-cxAt(-p.z)); s += exp(-max(up,0.0)*0.55)*smoothstep(0.45,0.75,texture(uTex,p.xz*0.021+vec2(uTime*0.05,uTime*0.13)).r)*smoothstep(3.0,18.0,t); }
  s *= D/7.0*0.012; o = vec4(vec3(0.42,0.27,0.16)*min(s,0.35),1.0);` + AO_GLSL + `}`;

const Dune = {
  ready: false, items: [], loose: [], kinds: {}, last: null, was: null,
  init() {
    const gl = Render.gl, P = (v, f) => Render.program(v, f), none = '#version 300 es\nprecision lowp float; void main(){}'; if (!Grove.ready) Grove.init();
    this.gorge = P(GORGE_VS, GORGE_FS); this.plant = P(DUNE_VS, DUNE_FS); this.cast = P(DUNE_VS, none); this.beast = P(MODEL_VS, BEAST_FS); this.beastCast = P(MODEL_VS, none); this.sky = P(FULL_VS, DUNE_SKY); this.air = P(FULL_VS, DUNE_AIR);
    for (const k in BEASTS) if (!Cosmos.mesh[k]) Cosmos.add(k, BEASTS[k]());
    const inst = (d) => { const vao = gl.createVertexArray(), b = gl.createBuffer(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); [3, 3, 2].reduce((o, n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); return o + n * 4; }, 0); gl.bindBuffer(gl.ARRAY_BUFFER, buf); [3, 3, 4, 1].reduce((o, n, i) => { gl.enableVertexAttribArray(i + 3); gl.vertexAttribPointer(i + 3, n, gl.FLOAT, false, 44, o); gl.vertexAttribDivisor(i + 3, 1); return o + n * 4; }, 0); gl.bindVertexArray(null); return { vao, buf, n: d.length / 8, d: [], count: 0 }; };
    this.inst = inst; const strip = (rows) => { const d = [], M = rows[0].length, nor = (i, j) => { const a = rows[Math.min(rows.length - 1, i + 1)][j], b = rows[Math.max(0, i - 1)][j], c = rows[i][(j + 1) % (M - 1)], e = rows[i][(j + M - 2) % (M - 1)]; return V.norm(V.cross([0, 1, 2].map((k) => c[k] - e[k]), [0, 1, 2].map((k) => a[k] - b[k]))); }; for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < M; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const r = rows[i + a][j + b]; d.push(r[0], r[1], r[2], ...nor(i + a, j + b), r[3], r[4]); } return d; };
    const ball = (seed) => { const R = makeRng(seed), cuts = Array.from({ length: 15 }, () => [V.norm([R() - 0.5, (R() - 0.35) * 0.8, R() - 0.5]), 0.58 + R() * 0.30]); return strip(Array.from({ length: 17 }, (_, i) => Array.from({ length: 27 }, (_, j) => { const u = clamp(i / 16, 0.02, 0.98) * Math.PI, a = -(j % 26) / 26 * Math.PI * 2; let p = [Math.cos(a) * Math.sin(u), -Math.cos(u), Math.sin(a) * Math.sin(u)]; for (const [n, h] of cuts) { const q = V.dot(p, n) - h; if (q > 0) p = p.map((x, k) => x - n[k] * q); } return [...p.map((x) => x * (1.12 + 0.04 * Math.sin(p[0] * 13 + p[1] * 17 + seed))), j / 26, i / 16]; }))); };
    const post = strip(Array.from({ length: 24 }, (_, i) => { const y = i / 23, cap = y > 0.76 ? 1 + 0.42 * Math.sin((y - 0.76) / 0.24 * Math.PI * 0.86) : 1, r = (y > 0.97 ? 0.35 : 1) * cap * (1.45 - 0.75 * Math.min(1, y * 1.35) + 0.55 * Math.exp(-y * 16)) * (1 + 0.09 * Math.sin(y * 46) + 0.05 * Math.sin(y * 91)); return Array.from({ length: 25 }, (_, j) => { const a = -(j % 24) / 24 * Math.PI * 2, k = r * (1 + 0.11 * Math.sin(a * 3 + y * 5) + 0.07 * Math.sin(a * 7 - y * 9)); return [Math.cos(a) * k + 0.16 * Math.sin(y * 4), y, Math.sin(a) * k + 0.12 * Math.sin(y * 5 + 1), j / 24, y]; }); }));
    const limb = (P, R, seg, rib = 0) => strip(P.map((p, i) => { const d = V.norm([0, 1, 2].map((k) => P[Math.min(P.length - 1, i + 1)][k] - P[Math.max(0, i - 1)][k])), u = V.norm(V.cross(d, [0.02, 0.05, 1])), w = V.cross(d, u); return Array.from({ length: seg + 1 }, (_, j) => { const a = (j % seg) / seg * Math.PI * 2, r = R[i] * (1 + rib * (Math.abs(((j / seg * 11) % 1) - 0.5) * 2 - 0.5)); return [...[0, 1, 2].map((k) => p[k] + (u[k] * Math.cos(a) + w[k] * Math.sin(a)) * r), j / seg, i / (P.length - 1)]; }); }));
    const pole = (h, r, x, y) => { const n = 9; return [Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [x * Math.sin(Math.min(1, t * 2.4) * Math.PI / 2), y + (t < 0.35 ? t * 0.35 : 0.1225 + (t - 0.35) * 1.35) * h, 0]; }), Array.from({ length: n }, (_, i) => r * (i === n - 1 ? 0.12 : i === n - 2 ? 0.72 : 1))]; };
    const spine = [...limb([0, 0.15, 0.4, 0.65, 0.85, 0.96, 1].map((t) => [0, t * 4.2, 0]), [0.34, 0.33, 0.36, 0.35, 0.30, 0.18, 0.02], 44, 0.24)]; for (const a of [[1.7, 0.20, 0.95, 1.3], [1.35, 0.17, -0.85, 1.9]]) spine.push(...limb(...pole(...a), 33, 0.24));
    const ribs = []; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const k = 1 - Math.abs(i - 2.6) * 0.085, P = Array.from({ length: 12 }, (_, j) => { const a = -0.42 + j / 11 * 2.0; return [s * Math.cos(a) * k, (0.42 + Math.sin(a)) * 0.78 * k, i * 0.42 - 1.2 - j * 0.012]; }); ribs.push(...limb(P, P.map((_, j) => 0.055 - 0.028 * Math.abs(j / 11 - 0.7)), 8)); } ribs.push(...limb(Array.from({ length: 14 }, (_, i) => [0, 1.10 - Math.abs(i / 13 - 0.4) * 0.35, i * 0.27 - 1.6]), Array.from({ length: 14 }, (_, i) => i % 2 ? 0.085 : 0.05), 9));
    const tuft = []; for (let i = 0; i < 3; i++) { const a = i * 1.05, c = Math.cos(a), n = Math.sin(a), at = (s, t) => [s * 0.55 * c - t * t * 0.12 * n, t * 0.75, s * 0.55 * n + t * t * 0.12 * c, s + 0.5, t]; for (const [p, q] of [[0, 0.5], [0.5, 1]]) for (const [s, t] of [[-0.5, p], [0.5, p], [0.5, q], [-0.5, p], [0.5, q], [-0.5, q]]) { const r = at(s, t); tuft.push(r[0], r[1], r[2], -n, 0.3, c, r[3], r[4]); } }
    this.kinds = { rock0: inst(ball(3)), rock1: inst(ball(8)), rock2: inst(ball(21)), post: inst(post), thorn: inst(spine), ribs: inst(ribs), tuft: inst(tuft), fall: inst(ball(8)) };
    // 枯れ草の細い葉
    { const c = document.createElement('canvas'), x = c.getContext('2d'), R = makeRng(4), t = this.straw = gl.createTexture(); c.width = c.height = 256; for (let i = 0; i < 85; i++) { const a = 128 + (R() - 0.5) * 90, e = clamp(a + (R() - 0.5) * 190, 5, 251), h = 90 + R() * 158, L = 120 + R() * 110 | 0; x.fillStyle = `rgb(${L},${L},${L})`; x.beginPath(); x.moveTo(a - 2.6, 0); x.quadraticCurveTo(a, h * 0.6, e, h); x.quadraticCurveTo(a + 5, h * 0.5, a + 2.6, 0); x.fill(); }
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); Cosmos.wrap(gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR); }
    // 谷の面。横の刻みは、がけの立ち上がりを細かくする
    const side = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.3, 2.6, 3, 3.6, 5, 7, 9, 10, 10.4, 10.8, 11.2, 11.6, 12, 12.4, 13, 15, 18, 21, 21.6, 22.2, 22.8, 23.4, 24, 25, 29, 36, 48, 65, 110, 200], cs = [...side.slice(1).reverse().map((a) => -1 - a), ...Array.from({ length: 29 }, (_, i) => -1 + i / 14), ...side.slice(1).map((a) => 1 + a)], G = []; for (let i = 0; i + 1 < cs.length; i++) for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) G.push(cs[i + a], b);
    this.bed = { vao: gl.createVertexArray(), buf: gl.createBuffer(), n: G.length / 2, rows: 0 }; gl.bindVertexArray(this.bed.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(G), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, this.bed.buf); for (const i of [1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 1, gl.FLOAT, false, 4, (i - 1) * 4); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); this.ready = true;
  },
  put(mesh, p, q, s, o = {}) { this.items.push({ mesh, p, q, s: typeof s === 'number' ? [s, s, s] : s, ...o }); },
  // 見える範囲の物を並べ直す
  gather(d) {
    const at = Math.floor(d / 5); if (this.last === at) return; this.last = at; const K = this.kinds, low = Touch.on, gl = Render.gl; for (const k in K) K[k].d.length = 0;
    const add = (k, p, s, a, r, tilt = 0) => K[k].d.push(p[0], p[1], p[2], s[0], s[1], s[2], ...Q.mul(Q.yaw(a), [Math.sin(tilt / 2), 0, 0, Math.cos(tilt / 2)]), r), far = low ? 230 : 330, r = (k, n) => Gorge.rnd(k, n + 60);
    const g = this.gaps = []; Gorge.near(d + 190, 260, (x) => g.push(x)); const hole = (q, u, m = 0.5) => g.some((x) => Math.abs(q - Gorge.jag(u) - x.c) < x.h + m);
    for (let k = Math.floor((d - 40) / 16); k < (d + far) / 16; k++) for (const o of Gorge.things(k)) { const p = Gorge.at(o.d, o.u); if (o.tall) { add('post', [p[0], p[1] - 0.4, p[2]], [o.r * 0.95, o.h, o.r * 0.95], o.a, o.s); for (let i = 0; i < 3; i++) { const a = o.a + i * 2.2, q = Gorge.at(o.d + Math.sin(a) * o.r * 1.5, o.u + Math.cos(a) * o.r * 1.5); add('rock' + i, q, [0.4, 0.3, 0.45], a, o.s); } } else add('rock' + (o.id % 3), [p[0], p[1] + o.h * 0.18, p[2]], [o.r * 1.08, o.h * 0.82, o.r], o.a, o.s); }
    // がけの下にくずれた岩、段の上の岩、とげの木、大きな骨
    for (let k = Math.floor((d - 40) / 5); k < (d + far) / 5; k++) for (const s of [-1, 1]) { const n = s > 0 ? 0 : 20, q = (k + r(k, n)) * 5, W = Gorge.wide(q, s), t = r(k, n + 1), z = 0.4 + Math.pow(r(k, n + 2), 3) * 2.6;
      if (t < 0.62) { const u = s * (W - 0.2 - r(k, n + 3) * 1.6 + z * 0.4); if (!hole(q, u, z)) { const p = Gorge.at(q, u); add('rock' + (k % 3 + 3) % 3, [p[0], p[1] + z * 0.2, p[2]], [z * 1.2, z * 0.85, z], r(k, n + 4) * 6, r(k, n + 5)); } }
      if (r(k, n + 6) < 0.30) { const a = 5 + r(k, n + 7) * 4, u = s * (W + a + 4), p = [Gorge.cx(q) + u, 0, -q], y = Gorge.floor(q, s * (W + a)) + Gorge.wall(q, s * (W + a)), m = 0.7 + r(k, n + 8) * 1.8; if (!hole(q, u, m)) add('rock' + (k % 3 + 3) % 3, [p[0], y + m * 0.1, p[2]], [m, m * 0.9, m], r(k, n + 9) * 6, r(k, n + 10)); }
      if (r(k, n + 11) < (Gorge.ice ? 0.62 : 0.13)) { const u = s * (W - (Gorge.ice ? 0.3 + r(k, n + 12) * 0.8 : 2.2 + r(k, n + 12) * 1.5)); if (!hole(q, u, 1)) { const m = 0.65 + r(k, n + 13) * 0.55; add('thorn', Gorge.at(q, u).map((x, i) => x - (i === 1 ? 0.1 : 0)), [m, m, m], r(k, n + 14) * 6, r(k, n + 15)); } } }
    for (let k = Math.floor((d - 40) / 210); k < (d + far) / 210; k++) { const q = k * 210 + 120 + r(k, 40) * 40; if (!Gorge.rails && k >= 0 && !hole(q, 0, 16)) add('ribs', Gorge.at(q, 0).map((x, i) => x - (i === 1 ? 0.9 : 0)), [10.5, 9.5, 8.5], Gorge.yaw(q), r(k, 41)); }
    const C = 1.9, D = low ? 45 : 80; for (let k = Math.floor((d - 12) / C); k < (d + D) / C; k++) for (let i = 0; i < 9; i++) { const q = (k + r(k, i * 5 + 100)) * C, u = (r(k, i * 5 + 101) * 2 - 1) * 20, W = Gorge.wide(q, u < 0 ? -1 : 1) - 0.6, t = r(k, i * 5 + 102), clump = Math.sin(q * 0.11 + 2 * Math.sin(u * 0.2)) + Math.sin(u * 0.33 + q * 0.05); if (Math.abs(u) > W || Gorge.rails && Math.abs(u) < 1.9 || hole(q, u, 0.3)) continue; const p = Gorge.at(q, u); if (!Gorge.ice && t < 0.17 + clump * 0.17) { const m = 0.45 + r(k, i * 5 + 103) * 0.6; add('tuft', p, [m, m, m], t * 90, r(k, i * 5 + 104)); } else if (t > 0.80) { const m = 0.05 + Math.pow(r(k, i * 5 + 103), 3) * 0.26; add('rock' + i % 3, p, [m * 1.2, m * 0.8, m], t * 60, r(k, i * 5 + 104)); } }
    for (const k in K) { const o = K[k]; o.count = o.d.length / 11; gl.bindBuffer(gl.ARRAY_BUFFER, o.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(o.d), gl.DYNAMIC_DRAW); }
    const R = [], step = (a, b, s) => { for (let k = Math.ceil((d + a) / s); k * s < d + b; k++) R.push(k * s); }; step(-32, 100, low ? 1.8 : 1.2); step(100, 220, 3.6); step(220, 460, 10); for (const x of g) for (const e of [-1, 1]) for (const m of [0, 0.3, 0.6, 0.9]) R.push(x.c + e * (x.h - m)); R.sort((a, b) => a - b); this.bed.rows = R.length - 1; gl.bindBuffer(gl.ARRAY_BUFFER, this.bed.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(R), gl.DYNAMIC_DRAW);
  },
  frame(cam, time, blur) {
    const gl = Render.gl, X = Cosmos; Render.resize(); const W = Render.canvas.width, H = Render.canvas.height; Grove.pace(); X.size(W, H, (Touch.on ? 0.75e6 : 1.25e6) * Grove.fine); const w = X.w, h = X.h, asp = w / h, tan = Math.tan(cam.fov / 2), bind = (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); };
    this.gather(-cam.p[2]); { const o = this.kinds.fall; o.count = this.loose.length / 11; if (o.count) { gl.bindBuffer(gl.ARRAY_BUFFER, o.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.loose), gl.DYNAMIC_DRAW); } } const L0 = DUNE_SUN;
    const vp = M4.mul(M4.perspective(cam.fov, asp, 0.15, 1100), M4.view(cam.right, cam.up, cam.fwd, cam.p)), lr = V.norm(V.cross([0, 1, 0], L0)), lu = V.cross(L0, lr), ext = 46, tx = 2 * ext / 2048, at = cam.p.map((x, i) => x + (i === 1 ? 0 : cam.fwd[i] * 34)), sa = Math.round(V.dot(at, lr) / tx) * tx, sb = Math.round(V.dot(at, lu) / tx) * tx, sc = V.dot(at, L0), lvp = M4.mul(M4.ortho(ext, ext, 120), M4.view(lr, lu, L0.map((x) => -x), [0, 1, 2].map((i) => lr[i] * sa + lu[i] * sb + L0[i] * sc)));
    const K = this.kinds, KIND = { rock0: 0, rock1: 0, rock2: 0, post: 1, thorn: 2, ribs: 3, tuft: 4, fall: 0 }, batch = (u, k) => { const o = K[k]; if (!o.count) return; if (u.uKind) gl.uniform1i(u.uKind, KIND[k]); gl.bindVertexArray(o.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, o.n, o.count); }, one = (u, it) => { const m = X.mesh[it.mesh]; gl.uniform3fv(u.uP, it.p); gl.uniform4fv(u.uQ, it.q); gl.uniform3fv(u.uS, it.s); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); };
    const gaps = new Float32Array(24).fill(-1e6); this.gaps.slice(0, 8).forEach((g, i) => gaps.set([g.c, g.h, 0], i * 3)); const falls = new Float32Array(12); Gorge.falls.filter((f) => f.z > 0).forEach((f, i) => falls.set([f.d, 0, f.z * f.s], i * 3));
    gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
    bind(1, null); gl.bindFramebuffer(gl.FRAMEBUFFER, Grove.shFbo); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    gl.useProgram(this.cast.p); gl.uniformMatrix4fv(this.cast.u.uVP, false, lvp); for (const k in K) if (k !== 'tuft') batch(this.cast.u, k); gl.useProgram(this.beastCast.p); gl.uniformMatrix4fv(this.beastCast.u.uVP, false, lvp); for (const it of this.items) one(this.beastCast.u, it); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, X.ms); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); bind(1, Grove.shTex); bind(0, Grove.noise);
    const use = (p) => { const u = p.u; gl.useProgram(p.p); if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, vp); if (u.uLVP) gl.uniformMatrix4fv(u.uLVP, false, lvp); if (u.uEye) gl.uniform3fv(u.uEye, cam.p); if (u.uSun) gl.uniform3fv(u.uSun, L0); if (u.uTime) gl.uniform1f(u.uTime, time); if (u.uTex) gl.uniform1i(u.uTex, 0); if (u.uSh) gl.uniform1i(u.uSh, 1); if (u.uGap) gl.uniform3fv(u.uGap, gaps); if (u.uFall) gl.uniform3fv(u.uFall, falls); if (u.uR) { gl.uniform3fv(u.uR, cam.right); gl.uniform3fv(u.uU, cam.up); } if (u.uF) gl.uniform3fv(u.uF, cam.fwd); if (u.uTan) gl.uniform2f(u.uTan, tan * asp, tan); return u; };
    let u = use(this.beast); gl.uniform3fv(u.uBlastP, X.blast ? X.blast.p : [0, 1e5, 0]); gl.uniform3fv(u.uBlastC, X.blast ? X.blast.c : [0, 0, 0]); for (const it of this.items) { gl.uniform1f(u.uFlash, it.flash || 0); gl.uniform1f(u.uSeed, it.seed || 0); gl.uniform1f(u.uGlow, it.glow ?? 1); gl.uniform1f(u.uLit, it.lit ?? 1); one(u, it); }
    u = use(this.plant); gl.uniform1i(u.uLeaf, 2); bind(2, this.straw); for (const k in K) batch(u, k);
    use(this.gorge); gl.bindVertexArray(this.bed.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, this.bed.n, this.bed.rows);
    use(this.sky); gl.depthMask(false); gl.bindVertexArray(Render.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); X.sparks(vp, cam);
    const L = X.levels; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, X.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, L[0].f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(Render.empty); const to = (o) => { gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.viewport(0, 0, o.w, o.h); }, hdr = X.fmt[0] === gl.RGBA16F;
    to(L[1]); u = use(this.air); gl.uniform1f(u.uAO, hdr ? 1 : 0); bind(2, L[0].t); gl.uniform1i(u.uT, 2); gl.drawArrays(gl.TRIANGLES, 0, 3);
    to(X.extra); u = use(Grove.blur); bind(1, L[1].t); gl.uniform1i(u.uT, 2); gl.uniform1i(u.uS, 1); gl.uniformMatrix4fv(u.uWas, false, this.was || vp); gl.uniform1f(u.uAmt, hdr ? blur : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); this.was = vp;
    bind(1, null); bind(2, null); X.finish(X.extra, W, H, time);
  },
};
