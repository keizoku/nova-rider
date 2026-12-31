'use strict';
// 氷の惑星の景色。荒野（js/dune.js）の谷の形と描き方を使い、色と質感を雪山に差しかえる。谷は前へ下る坂になる
//   Dune.skin(true) で雪山、Dune.skin(false) で荒野にする。Gorge.ice が true の間だけ、地面が下り坂になる
const FROST_SLOPE = 0.2;
{ const floor = Gorge.floor, gap = Gorge.gap, near = Gorge.near; Object.assign(Gorge, {
  ice: false, last: null,
  floor(d, u) { return floor.call(this, d, u) - (this.ice ? FROST_SLOPE * d : 0); },
  gap(k) { const g = gap.call(this, k); return g && this.ice && (g.c < 170 || this.last && g.c > this.last.c - 110) ? null : g; },
  near(d, R, fn) { near.call(this, d, R, fn); const g = this.ice && this.last; if (g && Math.abs(g.c - d) < R + g.h) fn(g); },      // 最後の、大きな裂け目
}); }
const frostSwap = (s, list) => { for (const [a, b] of list) { if (!s.includes(a)) throw new Error('雪山の描き方: 置きかえる所がない ' + a.slice(0, 50)); s = s.replace(a, b); } return s; };
const FROST_GLSL = frostSwap(DUNE_GLSL, [
  // 坂の深さ。uSteep は激急斜面の始まり、終わり、足す傾き（js/chute.js の deeper と同じ形）
  ['float cxAt(float d){', '// 凍った湖（js/lake.js の flat と同じ形）\nuniform vec4 uLake; float flatAt(float d){ return uLake.y>0.0?smoothstep(uLake.z,uLake.z+40.0,d)*(1.0-smoothstep(uLake.w,uLake.w+40.0,d)):0.0; } uniform vec3 uSteep, uDip, uCliff; uniform vec2 uRidge; float browAt(float d){ return uRidge.y>0.0?smoothstep(uRidge.x,uRidge.x+90.0,d)*(1.0-smoothstep(uRidge.y+10.0,uRidge.y+110.0,d)):0.0; } float slide(float x, float r){ float t = x/r; return x<=0.0?0.0:x<r?r*(t*t*t-t*t*t*t*0.5):x-r*0.5; } float downAt(float d){ return 0.2*d+(uCliff.z>0.0?uCliff.z*(slide(d-uCliff.x,34.0)-slide(d-uCliff.y,60.0)):0.0)+(uSteep.z>0.0?uSteep.z*(slide(d-uSteep.x,34.0)-slide(d-uSteep.y,60.0)):0.0)+(uDip.z>0.0?uDip.z*(slide(d-uDip.x,34.0)-slide(d-uDip.y,60.0)):0.0)-(uLake.y>0.0?0.2*(slide(d-uLake.z,40.0)-slide(d-uLake.w,40.0)):0.0); }\n// 谷が開ける所（js/steppe.js の open と同じ形）\nuniform vec4 uOpen; float openAt(float d){ if(uOpen.y<=0.0) return 0.0; vec2 q = d>uOpen.z&&uOpen.w>0.0 ? uOpen.zw : uOpen.xy; if(uLake.y>0.0&&d>uLake.x&&d<uLake.y) q = uLake.xy; return smoothstep(q.x,q.x+60.0,d)*(1.0-smoothstep(q.y-110.0,q.y,d)); }\n// 雪の森の段差（js/mogul.js の lip と同じ形）。uLip は森の入口\nuniform float uLip; uniform float uLips[5]; float lipTo(float x, float u){ float m = 99.0; for(int i=0;i<5;i++){ float e = x-uLips[i]; if(abs(e+5.0)<=14.0) m = e+2.0*sin(u*0.10+float(i)*2.1); } return m; } float lipAt(float d, float u){ float x = d-uLip; if(uLip<=0.0||x<50.0||x>450.0) return 0.0; float e = lipTo(x,u); return e>2.6||e<-13.0?0.0:2.4*smoothstep(-13.0,0.0,e)*(1.0-smoothstep(0.0,2.6,e)); }\nfloat cxAt(float d){'],
  ['return sin(d*0.035)+0.55*sin(d*0.083+u*0.12)+', 'return (1.0-flatAt(d))*(sin(d*0.035)+0.55*sin(d*0.083+u*0.12))+'],
  ['return 17.0+4.0*sin(d*0.012+s*2.0)+2.2*sin(d*0.041+s*5.0); }', 'return mix(17.0+4.0*sin(d*0.012+s*2.0)+2.2*sin(d*0.041+s*5.0)+75.0*openAt(d),5.6+0.8*sin(d*0.037+s*2.0)+0.5*sin(d*0.13+s*5.0),browAt(d)); }'],
  // 尾根の両わきの、切り立ったがけ（js/ridge.js の crag と同じ形）
  ['float wallAt(float d, float s, float a){', 'float wall0(float d, float s, float a);\nfloat cragAt(float d, float s, float a){ return (1.0+0.22*sin(d*0.045+s*2.0)+0.12*sin(d*0.13+s))*(22.0*smoothstep(0.0,3.6,a)+30.0*smoothstep(3.0,20.0,a)+60.0*smoothstep(14.0,58.0,a)+40.0*smoothstep(45.0,90.0,a)); }\nfloat wallAt(float d, float s, float a){ float w = wall0(d,s,a), r = browAt(d); return r<=0.0||a<=0.0?w:mix(w,-cragAt(d,s,a),r); }\nfloat wall0(float d, float s, float a){'],
  ['4.0*sin(u*0.11+1.0)) : 0.0; }', '4.0*sin(u*0.11+1.0)) : -999.0; }'], ['+0.2*sin(u*0.5+d*0.15)', '+0.2*(1.0-openAt(d))*sin(u*0.5+d*0.15)'], ['+0.18*sin(d*0.053+s);', '+0.18*sin(d*0.053+s); k *= 1.0-0.7*openAt(d);'],
  ['+1.6*smoothstep(W-7.0,W+1.0,abs(u)); }', '+1.6*(1.0-browAt(d))*smoothstep(W-7.0,W+1.0,abs(u))-downAt(d)+lipAt(d,u); }'],
  ['vec3(0.46,0.30,0.19),vec3(0.075,0.155,0.25)', 'vec3(0.44,0.53,0.64),vec3(0.045,0.13,0.31)'],
  ['vec3 SUNC = vec3(2.15,1.60,1.03)', 'vec3 SUNC = vec3(1.62,1.34,1.04)'],
  ['*abyss(w.y)', '*abyss(w.y+downAt(-w.z))'], ['smoothstep(-40.0,-2.0,w.y)', 'smoothstep(-40.0,-2.0,w.y+downAt(-w.z))'],
  ['vec3(0.19,0.105,0.06),vec3(0.145,0.19,0.26)', 'vec3(0.17,0.21,0.28),vec3(0.17,0.27,0.44)'],
  ['smoothstep(0.0,45.0,w.y)', 'smoothstep(0.0,45.0,w.y+downAt(-w.z))'],
  ['return c*(0.82+0.36*texture(uTex,u*0.31).b); }', 'c = vec3(dot(c,vec3(0.3,0.5,0.2)))*vec3(0.62,0.72,0.86); return c*(0.82+0.36*texture(uTex,u*0.31).b); }'],
]);
const FROST_GROUND = COSMOS_HEAD + `in vec3 vW, vN, vK; out vec4 o;` + COSMOS_GLSL + FROST_GLSL + `
uniform vec3 uPool[16];
float iceAt(float d, float u){ if(uLake.y<=0.0||d<uLake.z||d>uLake.w+20.0) return 0.0; float W = wideAt(d,u<0.0?-1.0:1.0); return smoothstep(uLake.z+30.0,uLake.z+55.0,d)*(1.0-smoothstep(uLake.w-10.0,uLake.w+20.0,d))*(1.0-smoothstep(W-12.0,W-8.0,abs(u)+2.0*sin(d*0.11)+1.3*sin(d*0.27))); }
// 穴のふちまでの距離。中はマイナス
float poolAt(vec2 q){ float m = 99.0; for(int i=0;i<16;i++){ vec3 h = uPool[i]; if(h.z<=0.0) break; vec2 e = q-h.xy; if(abs(e.x)>14.0||abs(e.y)>14.0) continue; float a = atan(e.x,e.y); m = min(m,length(e)-h.z*(1.0+0.10*sin(a*3.0+h.x)+0.06*sin(a*7.0+h.y))); } return m; }
// 走る割れ目のふちまでの距離（js/lake.js の Rift と同じ形）
uniform vec4 uRift[16]; float tri1(float x){ return abs(fract(x)-0.5)*4.0-1.0; }
float riftAt(vec2 q){ float m = 99.0; for(int i=0;i<8;i++){ vec4 A = uRift[i*2], B = uRift[i*2+1]; if(B.w<0.5) break; vec2 e = B.w>1.5 ? q.yx : q; float t = (e.x-A.x)*B.x; if(t<-3.0||t>B.y) continue; float c = A.y+A.z*t+1.7*tri1(t*0.067+A.w)+0.75*tri1(t*0.21+A.w*3.1), h = B.z*0.5*min(1.0,(B.y-t)/16.0)*min(1.0,max((t+3.0)/5.0,0.0)); m = min(m,(abs(e.y-c)-h)*0.8); } return m; }
float holeAt(vec2 q){ return min(poolAt(q),riftAt(q)); }
// 氷の亀裂（js/lake.js）。割れた板と板の境目までの距離
// 段差のふちにのぞく、青い氷。1 がふち
float lipIce(vec2 q){ float x = q.x-uLip; if(uLip<=0.0||x<50.0||x>450.0) return 0.0; float e = lipTo(x,q.y); return smoothstep(-8.0,-2.0,e)*(1.0-smoothstep(1.8,3.4,e)); }
uniform vec2 uCrack; uniform vec4 uBlow[8];      // uBlow は爆弾の落ちた所。まわりの氷が、板に割れる
float blowAt(vec2 q){ float m = -99.0; for(int i=0;i<8;i++){ vec4 b = uBlow[i]; if(b.z<=0.0) break; float l = length(q-b.xy); if(l<b.z) m = max(m,mix(9.0,-75.0,l/b.z)); } return m; }
vec2 h2(vec2 c){ return vec2(h1(c),h1(c+57.3)); }
float plateAt(vec2 p){ vec2 c = floor(p), f = p-c, m = vec2(0.0), mr = vec2(0.0); float b = 9.0; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g = vec2(x,y), r = g+h2(c+g)-f; float l = dot(r,r); if(l<b){ b = l; m = g; mr = r; } } b = 9.0; for(int y=-2;y<3;y++) for(int x=-2;x<3;x++){ vec2 g = m+vec2(x,y), r = g+h2(c+g)-f, e = r-mr; if(dot(e,e)>1e-4) b = min(b,dot(0.5*(mr+r),normalize(e))); } return b; }
void main(){ vec3 n0 = normalize(vN), v = normalize(uEye-vW), gx = cross(dFdx(vW),dFdy(vW)); float pit = max(smoothstep(0.10,0.6,vK.z-vW.y),smoothstep(0.02,0.10,vK.y)); gx /= max(length(gx),1e-9); if(dot(gx,v)<0.0) gx = -gx; if(pit>0.0) n0 = normalize(mix(n0,gx,pit)+vec3(0.0,1e-4,0.0));
  vec2 p = vW.xz; float dist = length(vW-uEye), a = texture(uTex,p*0.013).r, f = texture(uTex,p*0.09).r, g = texture(uTex,p*0.9).b, deep = clamp((vK.z-vW.y)/13.0,0.0,1.0), near = 1.0-smoothstep(14.0,70.0,dist);
  float up = vW.y-vK.z, snow = smoothstep(0.50,0.68,n0.y+(f-0.5)*0.45+(a-0.5)*0.25)*(1.0-pit); vec3 rn = n0, rc = vec3(0.2); float h = 1.0; if(snow<0.995){ h = rockH(vW,n0); rc = rockC(vW,n0,h); if(dist<200.0) rn = rockN(vW,n0,h,0.32*(1.0-smoothstep(60.0,200.0,dist))); vec2 q = plane(vW,n0); float ice = smoothstep(0.50,0.66,texture(uTex,q*vec2(0.05,0.008)+0.7).r); rc = mix(rc,vec3(0.24,0.40,0.52)*(0.6+0.6*h),ice*0.75); rc = mix(rc,vec3(0.62,0.68,0.76),smoothstep(0.95,1.35,h)*0.55*step(0.05,n0.y)); }
  // 雪。風の跡と、しまった氷の面
  float w = p.x*2.1+p.y*0.7+f*17.0+a*26.0, ripple = sin(w), glaze = smoothstep(0.54,0.64,texture(uTex,p*vec2(0.030,0.012)+0.3).r)*(1.0-smoothstep(2.0,6.0,up)); vec3 sc = mix(vec3(0.60,0.665,0.74),vec3(0.71,0.745,0.79),a*0.7+f*0.5); sc = mix(sc,vec3(0.30,0.46,0.58),glaze*0.65); sc *= 0.90+0.16*g;
  float le = lipIce(vec2(-p.y,p.x-cxAt(-p.y)+(f-0.5)*9.0)+vec2((f-0.5)*2.2,0.0)); if(le>0.0){ le = smoothstep(0.25,0.75,le+(texture(uTex,p*vec2(0.05,0.03)+0.4).r-0.5)*0.9); sc = mix(sc,mix(vec3(0.07,0.24,0.38),vec3(0.24,0.46,0.60),g)*(0.75+0.5*f),le*0.92); }
  vec3 sn = normalize(n0+vec3(0.9,0.0,0.3)*ripple*0.09*near*(1.0-glaze)+vec3(texture(uTex,p*0.21).r-0.5,0.0,texture(uTex,p*0.21+0.5).r-0.5)*0.65*(1.0-glaze*0.8)+vec3(g-0.5,0.0,texture(uTex,p*0.9+0.3).b-0.5)*0.30*near);
  // 裂け目の中は、奥ほど青い氷
  vec3 ic = mix(vec3(0.42,0.66,0.78),vec3(0.03,0.16,0.30),smoothstep(0.0,0.9,deep))*(0.75+0.5*texture(uTex,vec2(vW.y*0.16,(p.x+p.y)*0.012)).r); vec3 alb = mix(mix(rc,ic,pit),sc,snow), n = normalize(mix(rn,sn,snow)); float ao = mix(0.35+0.65*smoothstep(0.45,1.25,h),1.0,max(snow,pit*0.6)); ao *= 0.60+0.40*smoothstep(-0.5,5.0,up+snow*5.0); ao *= pow(1.0-deep,1.3);
  // 凍った湖。くもった青い氷に、白いひびと、風で寄った雪。てかりは弱くする
  float li = iceAt(-p.y,p.x-cxAt(-p.y))*(1.0-pit); if(li>0.0){ vec2 lq = vec2(-p.y,p.x-cxAt(-p.y)); float px = dist*0.0016, c1 = abs(texture(uTex,p*0.0065+0.2).r-0.5), c2 = abs(texture(uTex,p*0.019+0.6).r-0.48), cl = texture(uTex,p*0.021+0.4).r;
    vec3 ice = mix(vec3(0.075,0.20,0.27),vec3(0.24,0.42,0.49),smoothstep(0.30,0.70,cl)); ice = mix(ice,vec3(0.58,0.70,0.76),0.75*(1.0-smoothstep(0.0,0.006+px*0.03,c1))+0.45*(1.0-smoothstep(0.0,0.007+px*0.04,c2))); ice *= 0.90+0.20*g; float drift = smoothstep(0.52,0.66,texture(uTex,p*vec2(0.017,0.0075)+0.15).r+(f-0.5)*0.22); ice = mix(ice,sc*0.96,drift*0.85);
    float po = holeAt(lq+(vec2(f,g)-0.5)*0.35), wet = 1.0-smoothstep(-0.05,0.05,po); if(po<1.6){ ice = mix(ice,vec3(0.70,0.77,0.82),(1.0-smoothstep(0.25,1.5,po))*0.9); vec2 dn = -v.xz/max(v.y,0.12)*0.32; float in2 = 1.0-smoothstep(-0.05,0.05,holeAt(lq+vec2(-dn.y,dn.x))); vec3 water = mix(vec3(0.006,0.022,0.034),vec3(0.03,0.07,0.09),texture(uTex,p*0.12+uTime*0.02).r); ice = mix(ice,mix(vec3(0.30,0.55,0.63),water,in2),wet); }
    if(uCrack.y>0.0||uBlow[0].z>0.0){ float cr = max(uCrack.y>0.0?uCrack.x-lq.x+(f-0.5)*16.0:-99.0,blowAt(lq)); if(cr>-75.0){ vec2 jp = lq+vec2(f-0.5,g-0.5)*vec2(1.6,0.5); float ed = min(plateAt(jp/9.0)*9.0,cr>-38.0?plateAt(jp/3.6+7.0)*3.6+0.05:9.0), cw = cr<0.0?0.03+0.24*pow(1.0+cr/75.0,3.0):0.27+min(cr*0.06,1.3); float gap = 1.0-smoothstep(cw,cw+0.05+px*0.8,ed), rim = 1.0-smoothstep(cw+0.06,cw+0.34+px,ed); float dry = 1.0-wet; ice = mix(ice,vec3(0.74,0.81,0.85),dry*rim*0.75*smoothstep(-75.0,-55.0,cr)); ice = mix(ice,vec3(0.006,0.025,0.040),dry*gap*smoothstep(-75.0,-50.0,cr)); wet = max(wet,gap); drift *= 1.0-rim; } }
    alb = mix(alb,ice,li); n = normalize(mix(n,normalize(vec3((f-0.5)*0.05,1.0,(a-0.5)*0.05)),li*(1.0-drift*0.6))); snow = mix(snow,drift*0.8*(1.0-wet),li); glaze = mix(glaze,0.0,li); ao = mix(ao,1.0,li); }
  float sh = vK.x*(dist<120.0?shadowAt(vW+n0*0.14):1.0)*(1.0-smoothstep(0.0,0.25,deep)*0.8), nl = max(dot(n,uSun),0.0); vec3 c = alb*(sky(n)*0.95*ao+SUNC*sh*mix(nl,nl*0.75+0.14,snow)+vec3(0.12,0.17,0.24)*(0.5-0.5*n.y)*ao); c += ic*pit*vec3(0.03,0.10,0.15)*(1.0-deep);
  vec3 hv = normalize(v+uSun); float spec = pow(max(dot(n,hv),0.0),glaze>0.3?160.0:24.0); c += SUNC*sh*spec*(glaze*2.2+snow*0.10); vec3 rr = reflect(-v,n); c = mix(c,haze(vec3(rr.x,abs(rr.y),rr.z))*0.9,glaze*snow*(0.10+0.5*pow(1.0-max(dot(n,v),0.0),4.0)));
  if(li>0.0){ float fr = pow(1.0-max(dot(n,v),0.0),4.0); c = mix(c,haze(vec3(rr.x,abs(rr.y),rr.z)),li*(1.0-snow)*0.42*fr); }
  vec2 cell = floor(p*26.0); float tw = h1(cell+37.0); vec3 rn2 = normalize(vec3(h1(cell)-0.5,0.55,h1(cell+91.0)-0.5)); c += SUNC*sh*snow*step(0.93,tw)*pow(max(dot(rn2,hv),0.0),90.0)*7.0*(1.0-smoothstep(8.0,26.0,dist));      // 雪の結晶のきらめき
  c += SUNC*sh*alb*pow(1.0-max(dot(n,v),0.0),3.0)*pow(max(dot(-v,uSun),0.0),2.0)*0.4; { float br = browAt(-vW.z); if(br>0.0){ vec3 r = normalize(vW-uEye); c = mix(c,haze(vec3(r.x,0.02,r.z))*1.06,br*smoothstep(26.0,92.0,floorAt(-vW.z,0.0)-vW.y)); } } o = veil(c,vW,1.0); }`;      // 尾根の下は、雲の海にとけこむ
const DUNE_SKINS = { ice: (D) => D.freeze() };
Object.assign(Dune, {
  // 場所ごとに、プログラムと木の形を入れかえる。false は荒野、true は雪山、'sea' は深海（js/deep.js）
  skin(k) {
    k = k === true ? 'ice' : k || 'sand'; const now = this.worn || 'sand'; if (!this.ready || now === k) return; const L = this.looks || (this.looks = {}), all = ['gorge', 'plant', 'beast', 'sky', 'air']; if (!L.sand) { L.sand = { thorn: this.kinds.thorn }; for (const x of all) L.sand[x] = this[x]; }
    const S = L[k] || (L[k] = DUNE_SKINS[k](this)); for (const x of all) this[x] = S[x]; this.kinds.thorn = S.thorn; this.worn = k; this.last = this.was = null;
  },
  freeze() {
    const P = (v, f) => Render.program(v, f), ice = (s) => s.split(DUNE_GLSL).join(FROST_GLSL), snow = 'vec3(0.62,0.69,0.77)'; const a = DUNE_FS.indexOf('  else if(uKind==2){'), b = DUNE_FS.indexOf('  else if(uKind==3){');
    const tree = `  else if(uKind==2){ float k = texture(uTex,vec2(vU.x*5.0,vU.y*3.0)+vR).b, s = smoothstep(0.30,0.62,n.y+(texture(uTex,vW.xz*0.9).r-0.5)*0.9); alb = mix(vec3(0.018,0.045,0.036),vec3(0.05,0.10,0.07),k); if(vU.y<0.02) alb = vec3(0.09,0.055,0.035); alb = mix(alb,vec3(0.62,0.69,0.77),s*step(0.02,vU.y)); ao = 0.45+0.55*fract(vU.y*5.0); }\n`;
    const plant = frostSwap(ice(DUNE_FS.slice(0, a) + tree + DUNE_FS.slice(b)), [['float dust = smoothstep(0.55,0.9,', 'if(uKind==1){ alb = mix(vec3(0.10,0.27,0.40),vec3(0.50,0.68,0.78),clamp(h*0.75-0.1,0.0,1.0)); ao = 0.6+0.4*ao; } float dust = smoothstep(0.30,0.62,'], ['alb = mix(alb,vec3(0.55,0.33,0.18),dust*0.65);', `alb = mix(alb,${snow},dust*0.95);`], ['vec3(0.50,0.29,0.155),smoothstep(0.55,0.0,up)*0.7', `${snow},smoothstep(0.65,0.0,up)*0.85`], ['vec3(0.50,0.30,0.16),smoothstep(1.4,0.0,up)*0.6', `${snow},max(smoothstep(1.6,0.0,up),smoothstep(0.35,0.7,n.y))*0.85`], ['vec3(0.26,0.12,0.052)', 'vec3(0.12,0.17,0.24)']]);
    const beast = frostSwap(ice(BEAST_FS), [['vec3(0.44,0.27,0.15),dust*0.45', `${snow},dust*0.30*smoothstep(0.0,0.6,vN.y)`], ['vec3(0.26,0.12,0.052)', 'vec3(0.16,0.21,0.28)'], ['vec3(0.18,0.10,0.055)', 'vec3(0.26,0.31,0.38)']]);
    const sky = frostSwap(ice(DUNE_SKY), [['vec3(0.66,0.46,0.33)+vec3(0.7,0.4,0.2)', 'vec3(0.58,0.62,0.68)+vec3(0.5,0.36,0.22)'], ['me = 0.018+0.055*smoothstep(0.50,0.56,me)+0.03*smoothstep(0.60,0.64,me);', 'float m2 = texture(uTex,vec2(az*0.9+0.4,0.2)).r; me = -0.02+0.42*max(me-0.34,0.0)+0.10*abs(m2-0.5);'], ['mix(vec3(0.24,0.13,0.09),haze(vec3(d.x,0.0,d.z)),0.62)', 'mix(mix(vec3(0.16,0.22,0.32),vec3(0.80,0.74,0.70),smoothstep(0.44,0.58,texture(uTex,vec2(az*1.7,d.y*3.0+az)).r)),haze(vec3(d.x,0.0,d.z)),1.0-0.45*smoothstep(-0.38,-0.05,d.y))']]);
    const air = frostSwap(ice(DUNE_AIR), [['vec3(0.42,0.27,0.16)', 'vec3(0.60,0.68,0.78)']]);
    // もみの木。すそが重なった、とがった形
    const rows = [[0, 0.16, 0.0], [1.1, 0.15, 0.01]]; for (let i = 0; i < 6; i++) { const y = 0.9 + i * 0.95, r = 1.75 - i * 0.27; rows.push([y, r, 0.03 + i * 0.16], [y + 0.16, r * 0.93, 0.06 + i * 0.16], [y + 1.15, r * 0.34, 0.18 + i * 0.16]); } rows.push([7.3, 0.01, 1]);
    const M = 29, ring = rows.map(([y, r, t], i) => Array.from({ length: M }, (_, j) => { const q = (j % (M - 1)) / (M - 1), an = -q * Math.PI * 2, k = r > 0.2 && i > 1 ? 1 + 0.17 * Math.sin(an * 7 + i) + 0.08 * Math.sin(an * 11 - i * 2) : 1; return [Math.cos(an) * r * k, y - (k - 1) * r * 0.8, Math.sin(an) * r * k, q, t]; })), d = [];
    const nor = (i, j) => { const a = ring[Math.min(ring.length - 1, i + 1)][j], b = ring[Math.max(0, i - 1)][j], c = ring[i][(j + 1) % (M - 1)], e = ring[i][(j + M - 2) % (M - 1)], n = V.cross([0, 1, 2].map((k) => c[k] - e[k]), [0, 1, 2].map((k) => a[k] - b[k])), o = [ring[i][j][0], 0.5, ring[i][j][2]]; return V.norm(V.dot(n, o) < 0 ? n.map((x) => -x) : n); };
    for (let i = 0; i + 1 < ring.length; i++) for (let j = 0; j + 1 < M; j++) for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const r = ring[i + x][j + y]; d.push(r[0], r[1], r[2], ...nor(i + x, j + y), r[3], r[4]); }
    return { gorge: P(ice(GORGE_VS), FROST_GROUND), plant: P(ice(DUNE_VS), plant), beast: P(MODEL_VS, beast), sky: P(FULL_VS, sky), air: P(FULL_VS, air), thorn: this.inst(d) };
  },
});
