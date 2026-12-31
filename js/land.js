'use strict';
// 惑星の地表。森と川、氷の谷、砂漠の谷を、空から見た広さで描く（js/skim.js の戦闘機のステージで使う）
//   川は -Z の方へ、うねりながら続く。d は進んだ距離（-z）、u は川の中心からの横のずれ
//   地形の高さは、画面を描く側（GLSL）と当たりを調べる側（JS）で同じ式を使う。乱数を使うと両方でずれるので、波の足し算だけで作る
//   数 m より細かい凹凸は、見た目だけ
const LANDS = {
  // wall がけの高さ、s がけの厚み、step 段の強さ、hill 台地の起伏、peak 遠くの山
  forest: { name: '森の惑星', wall: 88, s: 74, step: 0.25, hill: 1, peak: 420, mode: 0, air: [0.50, 0.62, 0.70], dens: 0.00042, sun: [2.5, 2.2, 1.75], amb: [0.30, 0.38, 0.46], zen: [0.10, 0.24, 0.50] },
  ice: { name: '氷の惑星', wall: 104, s: 40, step: 0.45, hill: 0.8, peak: 430, mode: 1, air: [0.55, 0.66, 0.78], dens: 0.00050, sun: [2.1, 1.85, 1.6], amb: [0.34, 0.43, 0.56], zen: [0.09, 0.20, 0.42] },
  sand: { name: '砂漠の惑星', wall: 112, s: 34, step: 0.85, hill: 0.7, peak: 300, mode: 2, air: [0.72, 0.56, 0.40], dens: 0.00046, sun: [2.6, 2.1, 1.5], amb: [0.36, 0.34, 0.36], zen: [0.16, 0.28, 0.46] },
};
const Land = {
  k: LANDS.forest, L: 4200, get cell() { return this.k.mode === 0 ? (Touch.on ? 18 : 15) : 21; },
  soft: (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); },
  cx(d) { return this.soft(0, 600, d) * (90 * Math.sin(d * 0.0031 + 0.4) + 46 * Math.sin(d * 0.0083 + 1.7) + 9 * Math.sin(d * 0.019)); },
  yaw(d) { return Math.atan2(-(this.cx(d + 4) - this.cx(d - 4)) / 8, 1); },
  open(d) { return this.soft(this.L, this.L + 700, d); },
  wide(d) { return 48 + 12 * Math.sin(d * 0.0061 + 2) + 7 * Math.sin(d * 0.017) + this.open(d) * 430 + this.soft(100, -900, d) * 260; },
  river(d) { return 31 + 6 * Math.sin(d * 0.01) + this.open(d) * 16; },
  rim(d, s) { return this.k.wall * (1 + 0.22 * Math.sin(d * 0.0047 + s * 2.1) + 0.10 * Math.sin(d * 0.013 + s)); },
  at(x, z) {
    const S = Math.sin, K = this.k, d = -z, u = x - this.cx(d), s = u < 0 ? -1 : 1, a = Math.abs(u), W = this.wide(d), r = this.river(d), o = this.open(d), b = a + (6 * S(d * 0.045 + s) + 3.5 * S(d * 0.11 + s * 2)) * this.soft(r, r + 30, a);
    let y = lerp(-5, 3, this.soft(r - 8, r + 8, a)) + 0.06 * clamp(a - r, 0, 120) + o * this.soft(r + 30, r + 170, a) * (10 + 11 * S(0.012 * x + S(0.010 * z)) + 8 * S(0.015 * z + 0.004 * x));
    let t = this.soft(W, W + K.s, b); const T = 18.85; t = t - K.step * S(t * T) / T; y += this.rim(d, s) * t; const far = this.soft(0, 260, a - W - K.s);
    if (far > 0) { const p = 1 - Math.abs(S(0.0017 * x + 0.8 * S(0.0011 * z) + 1)), q = 1 - Math.abs(S(0.0026 * z + 0.9 * S(0.0019 * x))); y += far * K.hill * (22 * S(0.0061 * x + 1.3 * S(0.0042 * z)) + 16 * S(0.0083 * z + 0.0031 * x + 2)) + K.peak * this.soft(350, 2000, a - o * 380) * (p * p * 0.65 + q * q * 0.5 + 0.10 * S(0.011 * x + 2 * S(0.004 * z)) * S(0.009 * z + 1)); }
    return y;
  },
  top(x, z) { return Math.max(0, this.at(x, z)); },
  normal(x, z, e = 2) { return V.norm([this.at(x - e, z) - this.at(x + e, z), 2 * e, this.at(x, z - e) - this.at(x, z + e)]); },
};
const PLANET_GLSL = `
uniform vec4 uK; uniform vec4 uK2; uniform float uLen; uniform vec3 uSun, uSunC, uAmb, uAir, uZen, uGiant; uniform float uDens, uTime; uniform vec3 uEye; uniform sampler2D uTex;
float ss(float a, float b, float x){ float t = clamp((x-a)/(b-a),0.0,1.0); return t*t*(3.0-2.0*t); }
float cxAt(float d){ return ss(0.0,600.0,d)*(90.0*sin(d*0.0031+0.4)+46.0*sin(d*0.0083+1.7)+9.0*sin(d*0.019)); }
float openAt(float d){ return ss(uLen,uLen+700.0,d); }
float landAt(vec2 p){ float x = p.x, z = p.y, d = -z, u = x-cxAt(d), s = u<0.0?-1.0:1.0, a = abs(u), o = openAt(d), W = 48.0+12.0*sin(d*0.0061+2.0)+7.0*sin(d*0.017)+o*430.0+ss(100.0,-900.0,d)*260.0, r = 31.0+6.0*sin(d*0.01)+o*16.0, b = a+(6.0*sin(d*0.045+s)+3.5*sin(d*0.11+s*2.0))*ss(r,r+30.0,a);
  float y = mix(-5.0,3.0,ss(r-8.0,r+8.0,a))+0.06*clamp(a-r,0.0,120.0)+o*ss(r+30.0,r+170.0,a)*(10.0+11.0*sin(0.012*x+sin(0.010*z))+8.0*sin(0.015*z+0.004*x));
  float t = ss(W,W+uK.y,b); t = t-uK.z*sin(t*18.85)/18.85; y += uK.x*(1.0+0.22*sin(d*0.0047+s*2.1)+0.10*sin(d*0.013+s))*t; float far = ss(0.0,260.0,a-W-uK.y);
  if(far>0.0){ float q1 = 1.0-abs(sin(0.0017*x+0.8*sin(0.0011*z)+1.0)), q2 = 1.0-abs(sin(0.0026*z+0.9*sin(0.0019*x))); y += far*uK.w*(22.0*sin(0.0061*x+1.3*sin(0.0042*z))+16.0*sin(0.0083*z+0.0031*x+2.0))+uK2.x*ss(350.0,2000.0,a-o*380.0)*(q1*q1*0.65+q2*q2*0.5+0.10*sin(0.011*x+2.0*sin(0.004*z))*sin(0.009*z+1.0)); }
  return y; }
vec3 airAt(vec3 d){ float h = max(d.y,0.0), s = max(dot(d,uSun),0.0); vec3 c = mix(uAir,uZen,1.0-exp(-h*3.2)); return c+uSunC*(0.05*pow(s,5.0)+0.10*pow(s,28.0))*(1.0-0.6*h); }
vec3 veil(vec3 c, vec3 w){ vec3 v = w-uEye; float l = length(v); vec3 d = v/max(l,0.001); float y = max(uEye.y,0.0), q = d.y*0.0045, thick = exp(-y*0.0045)*(abs(q*l)<1e-3?l:(1.0-exp(-q*l))/q); float f = 1.0-exp(-uDens*(thick*1.25+l*0.35)); return mix(c,airAt(vec3(d.x,max(d.y,0.02),d.z)),clamp(f,0.0,1.0)); }
`;
const PLANET_VS = COSMOS_HEAD + `uniform mat4 uVP; uniform float uYaw; uniform vec2 uGrid, uSpan; out vec3 vW, vN; out vec2 vK;` + PLANET_GLSL + `
void main(){ float i = float(gl_VertexID%int(uGrid.x+1.0)), j = float(gl_VertexID/int(uGrid.x+1.0)); float r = uSpan.x*exp(log(uSpan.y/uSpan.x)*j/uGrid.y), half1 = mix(3.1416,0.98,ss(30.0,170.0,r)), a = uYaw+(i/uGrid.x*2.0-1.0)*half1; vec2 p = uEye.xz+vec2(-sin(a),-cos(a))*r; float h = landAt(p), e = max(1.2,r*0.006);
  vN = normalize(vec3(landAt(p-vec2(e,0.0))-landAt(p+vec2(e,0.0)),2.0*e,landAt(p-vec2(0.0,e))-landAt(p+vec2(0.0,e))));
  float sh = 1.0, y0 = max(h,0.0)+1.0; vec3 l = uSun; for(int k=1;k<9;k++){ float t = float(k*k)*4.5; sh = min(sh,0.5+(y0+l.y*t-landAt(p+l.xz*t))/(2.0+t*0.10)); }
  vK = vec2(h,clamp(sh,0.0,1.0)); vW = vec3(p.x,max(h,0.0),p.y); gl_Position = uVP*vec4(vW,1.0); }`;
const PLANET_FS = COSMOS_HEAD + `in vec3 vW, vN; in vec2 vK; out vec4 o; uniform vec4 uShip;` + PLANET_GLSL + `
vec3 bump(vec3 n, float h, float k){ vec3 dx = dFdx(vW), dy = dFdy(vW), r1 = cross(dy,n), r2 = cross(n,dx); float det = dot(dx,r1); vec3 g = sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*n-g*k); }
void main(){
  vec3 n0 = normalize(vN), v = normalize(uEye-vW); float dist = length(uEye-vW), y = vK.x; vec2 p = vW.xz; float big = texture(uTex,p*0.0031).r, mid = texture(uTex,p*0.021+0.3).r, fine = texture(uTex,p*0.17).g, near = 1.0-ss(60.0,420.0,dist), bk = 1.0-0.92*ss(350.0,1700.0,dist); vec3 alb, n = n0; float ao = 1.0, sh = vK.y;
  float steep = 1.0-n0.y; vec2 q = abs(n0.x)>abs(n0.z) ? vec2(p.y,vW.y) : vec2(p.x,vW.y);
  float r1 = texture(uTex,q*vec2(0.012,0.020)).r, r2 = texture(uTex,q*vec2(0.055,0.075)+0.4).r, r3 = texture(uTex,q*0.31).g, crag = texture(uTex,q*vec2(0.030,0.0045)+0.7).r, rock = r1*0.50+r2*0.32+crag*0.35+r3*0.10*near;
  if(uK2.y<0.5){                                             // 森：苔むした灰色の岩と、木々におおわれた地面
    vec3 rk = mix(vec3(0.085,0.082,0.075),vec3(0.27,0.25,0.22),ss(0.38,0.80,rock)); rk = mix(rk,vec3(0.050,0.085,0.022),ss(0.46,0.66,mid*0.6+r1*0.45)*0.75);
    float crown = texture(uTex,p*0.045).b, c2 = texture(uTex,p*0.105+0.6).b; vec3 gr = mix(vec3(0.024,0.050,0.012),vec3(0.085,0.125,0.028),ss(0.3,0.75,crown*0.6+big*0.5)); gr = mix(gr,vec3(0.13,0.12,0.035),ss(0.62,0.80,big)*0.5); float cano = ss(5.0,9.0,y); gr = mix(vec3(0.075,0.095,0.032)*(0.7+0.6*fine),gr,cano*ss(120.0,420.0,dist));
    float w = ss(0.34,0.56,steep+(r2-0.5)*0.30); alb = mix(gr,rk,w); float hh = mix((crown*0.7+c2*0.4)*7.0*cano*ss(140.0,480.0,dist)+fine*0.12*near,rock*7.0,w); n = bump(n0,hh,bk); ao = mix(mix(1.0,0.42+0.85*crown,cano*ss(120.0,420.0,dist)),0.45+0.8*rock,w); alb = mix(vec3(0.16,0.135,0.10)*(0.7+0.5*fine),alb,ss(1.6,4.2,y+(mid-0.5)*2.5));
    alb = mix(alb,vec3(0.62,0.66,0.72),ss(250.0,330.0,vW.y+(mid-0.5)*90.0)*ss(0.75,0.45,steep));
  } else if(uK2.y<1.5){                                      // 氷：青い氷の壁と、雪原
    vec3 ic = mix(vec3(0.055,0.17,0.27),vec3(0.36,0.55,0.66),ss(0.35,0.80,rock)); ic = mix(ic,vec3(0.105,0.115,0.135),ss(0.55,0.70,r1)*0.8); float rip = texture(uTex,p*vec2(0.05,0.016)).r; vec3 sn = mix(vec3(0.56,0.63,0.72),vec3(0.74,0.78,0.83),rip*0.7+big*0.4)*(0.92+0.14*fine); float w = ss(0.22,0.46,steep+(r2-0.5)*0.42); alb = mix(sn,ic,w); n = bump(n0,mix(rip*1.6+fine*0.10*near,rock*8.0,w),bk); ao = mix(1.0,0.50+0.75*rock,w);
  } else {                                                   // 砂漠：赤い地層の岩と、風紋の砂
    float lay = vW.y*0.115+r1*0.7+big*1.6, st = texture(uTex,vec2(lay*0.13,0.37)).r, st2 = texture(uTex,vec2(lay*0.6,0.77)).r; vec3 rk = mix(vec3(0.20,0.070,0.032),vec3(0.47,0.235,0.115),ss(0.32,0.68,st)); rk = mix(rk,vec3(0.50,0.31,0.18),ss(0.52,0.80,st2)*0.45); rk *= 0.55+0.75*rock; float w0 = p.x*0.55+p.y*0.22+mid*13.0+big*30.0, rip = sin(w0)*0.5+0.5; vec3 sd = mix(vec3(0.42,0.25,0.125),vec3(0.56,0.36,0.19),big*0.7+mid*0.4)*(0.92+0.14*fine); float w = ss(0.20,0.40,steep+(r2-0.5)*0.30); alb = mix(sd,rk,w); n = bump(n0,mix(rip*0.22*near+mid*2.0,rock*7.0+st2*1.6,w),bk); ao = mix(1.0,0.45+0.8*rock,w); }
  float nl = max(dot(n,uSun),0.0); vec2 to = p-uShip.xz-uSun.xz*((vW.y-uShip.y)/uSun.y); float blob = uShip.w*exp(-dot(to,to)/(9.0+max(uShip.y-vW.y,0.0)*0.9))/(1.0+max(uShip.y-vW.y,0.0)*0.018); sh *= 1.0-0.85*blob;
  vec3 amb = uAmb*(0.60+0.40*n.y)+uAir*0.10*max(-n.y+0.4,0.0); vec3 c;
  if(y<0.25){                                                // 水面。空と、両岸の影が映る
    float wx = 1.0-ss(-1.6,0.25,y); vec2 a1 = p*0.045+vec2(0.01,0.055)*uTime, a2 = p*0.13+vec2(-0.03,0.10)*uTime; float k = near*0.8+0.2; vec3 wn = normalize(vec3((texture(uTex,a1).r-0.5)*0.20+(texture(uTex,a2).g-0.5)*0.16*k,1.0,(texture(uTex,a1+0.37).r-0.5)*0.20+(texture(uTex,a2+0.51).g-0.5)*0.16*k)); vec3 rf = reflect(-v,wn); rf.y = abs(rf.y)+0.01;
    vec3 sk = airAt(rf); float hit = 0.0, hy = 0.0; for(int i=1;i<8;i++){ float t = float(i*i)*5.0; vec3 s = vW+rf*t; float g = landAt(s.xz); if(g>s.y){ hit = 1.0; hy = s.y; break; } } vec3 bank = (uK2.y<0.5?vec3(0.055,0.075,0.030):uK2.y<1.5?vec3(0.34,0.44,0.54):vec3(0.30,0.145,0.075))*(uAmb+uSunC*0.22); sk = mix(sk,bank*(0.7+0.006*hy),hit*0.92);
    float fr = 0.03+0.97*pow(1.0-max(dot(v,wn),0.0),5.0); vec3 deep = uK2.y<0.5?vec3(0.018,0.050,0.042):uK2.y<1.5?vec3(0.020,0.085,0.120):vec3(0.050,0.085,0.070); c = mix(mix(alb*0.35,deep,ss(0.0,3.5,-y))*(uAmb+uSunC*sh*0.5),sk,fr); vec3 hv = normalize(v+uSun); c += uSunC*sh*pow(max(dot(wn,hv),0.0),220.0)*3.0; float f1 = texture(uTex,p*vec2(0.060,0.021)+vec2(0.0,0.05)*uTime).r, f2 = texture(uTex,p*vec2(0.31,0.12)+vec2(0.02,0.16)*uTime).g, foam = ss(0.50,0.95,f1*0.55+f2*0.35+0.45*ss(-2.6,-0.1,y)+0.25*(big-0.5)); c = mix(c,vec3(0.62,0.68,0.70)*(uAmb+uSunC*sh*0.45),foam*0.6*(0.4+0.6*k));
    if(uK2.y>0.5&&uK2.y<1.5){ vec2 g = floor(p*0.11), f = fract(p*0.11)-0.5; float j = texture(uTex,g*0.137).r, ff = length(f+(vec2(texture(uTex,g*0.071).g,j)-0.5)*0.5); float fl = step(0.52,j)*(1.0-ss(0.26,0.29,ff+(mid-0.5)*0.3)); c = mix(c,vec3(0.62,0.70,0.77)*(uAmb*1.1+uSunC*sh*0.6),fl); }
    c = mix(alb*(amb+uSunC*sh*nl),c,wx);
  } else c = alb*(amb*ao+uSunC*sh*nl)*mix(1.0,0.72,ss(1.2,0.2,y));
  o = vec4(veil(c,vW),1.0); }`;
// 木、岩、柱、岩の橋。同じ形を、場所と大きさを変えて、いちどに描く
const PLANETPROP_VS = COSMOS_HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in vec3 aM; layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; uniform mat4 uVP; uniform float uBig; out vec3 vW, vN, vC, vM, vO; out float vS, vL;` + PLANET_GLSL + `
void main(){ float c = cos(iB.x), s = sin(iB.x); vec3 k = vec3(uBig>0.5?iB.z:1.0,iB.w,1.0)*iA.w, q = aP*k, m = aN/k; vW = iA.xyz+vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c); vN = normalize(vec3(m.x*c+m.z*s,m.y,-m.x*s+m.z*c)); vO = aP; vC = aC; vM = aM; vS = iB.y; float sh = 1.0; if(uBig>0.5){ vec3 b = vec3(iA.x,vW.y,iA.z); for(int i=1;i<7;i++){ float t = float(i*i)*8.0; sh = min(sh,0.5+(b.y+uSun.y*t-landAt(b.xz+uSun.xz*t))/(4.0+t*0.1)); } } else sh = iB.z; vL = clamp(sh,0.0,1.0); gl_Position = uVP*vec4(vW,1.0); }`;
const PLANETPROP_FS = COSMOS_HEAD + `in vec3 vW, vN, vC, vM, vO; in float vS, vL; out vec4 o;` + PLANET_GLSL + `
void main(){ vec3 n = normalize(vN), v = normalize(uEye-vW); float dist = length(uEye-vW); vec3 alb = vC, c; vec2 q = abs(n.x)>abs(n.z)?vW.zy:vW.xy; if(abs(n.y)>0.75) q = vW.xz;
  if(vM.x<0.5){                                              // 葉のしげみ。ふちは、すき間だらけ
    float t = texture(uTex,q*0.21+vS).b, t2 = texture(uTex,q*0.62+vS*3.0).g, e = abs(dot(n,v)); if(vM.x<0.1 && dist<260.0 && t*0.6+t2*0.5<0.50-e*0.75) discard; alb *= mix(vec3(0.75,0.85,0.8),vec3(1.45,1.20,0.75),fract(vS*7.31))*(0.40+1.15*(t*0.55+t2*0.45)); if(uK2.y>0.5) alb = mix(alb,vec3(0.62,0.68,0.75),ss(0.15,0.60,n.y+(t2-0.5)*0.8)*0.85); n = normalize(n+(vec3(t,t2,texture(uTex,q*0.35).r)-0.5)*1.3); float nl = max(dot(n,uSun),0.0)*0.8+0.10; c = alb*(uAmb*(0.45+0.55*n.y+0.15)*vM.y+uSunC*vL*nl*vM.y+uSunC*vL*vec3(0.5,0.7,0.15)*pow(max(dot(-v,uSun),0.0),3.0)*0.5);
  } else { float a = texture(uTex,q*0.013+vS).r, b = texture(uTex,q*0.050).r, g = texture(uTex,q*0.31).g, crag = texture(uTex,q*vec2(0.030,0.006)).r, h = a*0.5+b*0.35+crag*0.3; vec3 dx = dFdx(vW), dy = dFdy(vW), r1 = cross(dy,n), r2 = cross(n,dx); float det = dot(dx,r1), hh = h*6.5; n = normalize(abs(det)*n-sign(det)*(dFdx(hh)*r1+dFdy(hh)*r2)); alb *= (0.45+0.95*h)*(0.85+0.3*g)*(uK2.y>1.5?vec3(1.35,0.72,0.42):uK2.y>0.5?vec3(0.75,1.05,1.30):vec3(1.0));
    if(uK2.y<0.5&&vM.x<1.5) alb = mix(alb,vec3(0.050,0.085,0.022)*(0.6+0.8*b),ss(0.30,0.70,n.y*0.8+a*0.55)); else if(uK2.y>0.5&&uK2.y<1.5) alb = mix(alb,vec3(0.68,0.73,0.79),ss(0.40,0.62,n.y+(b-0.5)*0.5)); else if(uK2.y>1.5){ float st = texture(uTex,vec2((vW.y*0.115+a*1.6)*0.13,0.37)).r; alb *= mix(0.62,1.3,ss(0.32,0.68,st)); }
    c = alb*(uAmb*(0.62+0.38*n.y)*(0.45+0.75*h)+uSunC*vL*max(dot(n,uSun),0.0)); }
  o = vec4(veil(c,vW),1.0); }`;
// 空。雲と、うすく見える大きな惑星と環
const PLANETSKY_FS = COSMOS_HEAD + `in vec2 v; out vec4 o; uniform vec3 uR, uU, uF, uRing; uniform vec2 uTan; uniform float uWhite;` + PLANET_GLSL + `
void main(){ vec3 d = normalize(uF+uR*v.x*uTan.x+uU*v.y*uTan.y), c = airAt(vec3(d.x,max(d.y,0.0),d.z)); float s = max(dot(d,uSun),0.0), up = ss(-0.02,0.10,d.y);
  float R = 0.20, b = dot(d,uGiant), h = sqrt(max(1.0-b*b,0.0)); if(b>0.0){ float disk = 1.0-ss(R-0.004,R,h); vec3 n = normalize(d-uGiant*b); float lit = ss(-0.35,0.9,dot(n,uSun)*(h/R)+0.35), band = texture(uTex,vec2(dot(n*h/R,uRing)*0.35,0.2)).r; c = mix(c,c*0.55+vec3(0.55,0.50,0.46)*(0.35+0.7*band)*lit,disk*0.55*up); }
  float dn = dot(d,uRing), tr = dot(uGiant,uRing)/(abs(dn)<1e-4?1e-4:dn), rr = length(d*tr-uGiant)/R; if(tr>0.0&&rr>1.3&&rr<2.2&&(tr<b||h>R)) c += vec3(0.42,0.40,0.38)*texture(uTex,vec2(rr*0.7,0.6)).r*0.42*up*ss(1.3,1.4,rr)*ss(2.2,2.1,rr);
  if(d.y>0.012){ vec2 p = d.xz/(d.y+0.05); float t = uTime*0.004, a = texture(uTex,p*0.055+t).r*0.55+texture(uTex,p*0.16+t*1.7+0.3).r*0.30+texture(uTex,p*0.45+t*2.0).r*0.17, a2 = texture(uTex,(p+uSun.xz*0.35)*0.055+t).r*0.55+texture(uTex,(p+uSun.xz*0.35)*0.16+t*1.7+0.3).r*0.30+0.08, k = ss(0.50,0.72,a+(uK2.y<0.5?0.03:uK2.y<1.5?0.05:-0.04))*ss(0.012,0.16,d.y); vec3 cl = mix(uAmb*1.5+uAir*0.25,uSunC*0.52+uAir*0.35,clamp(0.55+(a-a2)*3.5,0.0,1.0)); c = mix(c,cl+uSunC*pow(s,9.0)*0.25*(1.0-k),k*0.88); }
  c += uSunC*(ss(0.99955,0.9998,s)*22.0+0.35*pow(s,420.0)); o = vec4(mix(c,vec3(1.25),uWhite),1.0); }`;
const LAND_LEAF = [0.0, 1.0, 0], LAND_ROCK = [1.0, 1.0, 0];
const landLump = (S, c, r, col, mat, seed, seg = 10, rows = 7, rough = 0.22, flat = 1) => { const G = Array.from({ length: rows + 1 }, (_, i) => { const t = (0.03 + 0.94 * i / rows) * Math.PI; return Array.from({ length: seg }, (_, j) => { const a = (j + (i % 2) * 0.5) / seg * Math.PI * 2, d = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)], k = 1 + (N3(d[0] * 1.9 + seed + 9, d[1] * 1.9 + 9, d[2] * 1.9 + 9) - 0.5) * rough * 2.4; return [c[0] + d[0] * r * k, c[1] + d[1] * r * k * flat, c[2] + d[2] * r * k]; }); }); return S.hull(G, col, mat, false); };
const LAND_PROPS = {
  // 広葉樹。葉のかたまりをいくつも重ねる。高さは1
  oak: () => { const S = new Shape(), R = makeRng(5); S.path([[0, -0.1, 0], [0.01, 0.2, 0], [0, 0.45, 0.01]], [0.035, 0.026, 0.018], [0.10, 0.075, 0.05], [2, 1, 0], 6); for (let i = 0; i < 12; i++) { const a = i * 2.4, y = 0.34 + i * 0.044 + R() * 0.05, k = (i ? 0.19 : 0) * (1.15 - y * 0.75) + R() * 0.05; const c = [Math.cos(a) * k, i ? y : 0.86, Math.sin(a) * k], r = 0.115 + R() * 0.055, col = [0.040, 0.070, 0.020].map((x) => x * (0.70 + y * 0.50)); landLump(S, c, r * 0.86, col.map((x) => x * 0.45), [0, 0.30 + y * 0.5, 0], i * 3.1, 8, 5, 0.40, 0.85); for (let j = 0; j < (Touch.on ? 26 : 40); j++) { const z = R() * 1.7 - 0.7, q = R() * 6.283, w = Math.sqrt(Math.max(0, 1 - z * z)), n = V.norm([Math.cos(q) * w, z, Math.sin(q) * w]), p = plus(c, [n[0], n[1] * 0.85, n[2]], r * (0.80 + R() * 0.42)), t = V.norm([R() - 0.5, R() - 0.7, R() - 0.5]), b = V.norm(V.cross(n, t)), l = 0.028 + R() * 0.036, m = V.norm(plus(n, [R() - 0.5, R() * 0.6, R() - 0.5], 0.9)), v = col.map((x) => x * (0.75 + R() * 0.7)), P = [plus(p, t, -l), plus(plus(p, b, l * 0.55), n, 0.008), plus(p, t, l), plus(plus(p, b, -l * 0.55), n, 0.008)]; for (const k of [0, 1, 2, 0, 2, 3]) S.d.push(...P[k], ...m, ...v, 0.2, 0.42 + y * 0.70, 0); } } return S; },
  // 中くらいの距離。かたまりを7つと、輪郭をくずす葉を少し
  oakMid: () => { const S = new Shape(), R = makeRng(9); S.path([[0, -0.1, 0], [0, 0.4, 0]], [0.032, 0.020], [0.10, 0.075, 0.05], [2, 1, 0], 4); for (let i = 0; i < 7; i++) { const a = i * 2.4, y = 0.40 + i * 0.068, k = i === 6 ? 0 : 0.17 * (1.15 - y * 0.7), c = [Math.cos(a) * k, y, Math.sin(a) * k], r = 0.15 + R() * 0.045, col = [0.040, 0.070, 0.020].map((x) => x * (0.66 + y * 0.5)); landLump(S, c, r, col.map((x) => x * 0.8), [0, 0.34 + y * 0.66, 0], i * 2.7, 6, 4, 0.62, 0.9); for (let j = 0; j < 9; j++) { const q = R() * 6.283, z = R() * 1.4 - 0.4, w = Math.sqrt(Math.max(0, 1 - z * z)), n = [Math.cos(q) * w, z, Math.sin(q) * w], p = plus(c, n, r * (0.95 + R() * 0.25)), t = V.norm([R() - 0.5, R() - 0.5, R() - 0.5]), b = V.norm(V.cross(n, t)), l = 0.05 + R() * 0.035; for (const k of [plus(p, t, -l), plus(p, b, l * 0.8), plus(p, t, l)]) S.d.push(...k, ...n, ...col.map((x) => x * 1.15), 0.2, 0.42 + y * 0.70, 0); } } return S; },
  oakFar: () => { const S = new Shape(); for (const [x, y, z, r, k] of [[-0.09, 0.46, 0.05, 0.20, 0.8], [0.10, 0.55, -0.04, 0.19, 0.95], [0, 0.75, 0.02, 0.17, 1.15]]) landLump(S, [x, y, z], r, [0.041 * k, 0.072 * k, 0.020 * k], [0, 0.45 + y * 0.6, 0], x * 40 + 5, 6, 4, 0.55, 1.05); return S; },
  fir: () => { const S = new Shape(); S.path([[0, -0.1, 0], [0, 0.5, 0]], [0.026, 0.014], [0.085, 0.06, 0.045], [2, 1, 0], 6); for (let i = 0; i < 7; i++) { const y = 0.14 + i * 0.118, r = 0.185 * (1 - i / 7.6); S.hull([[y + 0.20, 0.015], [y + 0.07, r * 0.62], [y, r], [y - 0.015, r * 0.3]].map(([h, w]) => Array.from({ length: 11 }, (_, j) => { const a = j / 11 * 6.283 + i, k = w * (j % 2 ? 1.12 : 0.80); return [Math.cos(a) * k, h - (j % 2 ? 0.02 : 0), Math.sin(a) * k]; })), [0.030, 0.058, 0.030].map((x) => x * (0.75 + i * 0.07)), [0, 0.6 + i * 0.07, 0], false); } return S; },
  firFar: () => { const S = new Shape(); S.hull([[1, 0.01], [0.55, 0.10], [0.08, 0.17], [0.05, 0.02]].map(([h, w]) => Array.from({ length: 6 }, (_, j) => [Math.cos(j * 1.047) * w, h, Math.sin(j * 1.047) * w])), [0.032, 0.062, 0.032], LAND_LEAF, false); return S; },
  boulder: () => landLump(new Shape(), [0, 0.25, 0], 0.55, [0.30, 0.28, 0.25], LAND_ROCK, 4, 12, 9, 0.38, 0.75),
  // 川の中に立つ柱。半径1、高さ1
  spire: () => { const S = new Shape(), n = 22; return S.hull(Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return Array.from({ length: 22 }, (_, j) => { const a = j / 22 * 6.283, x = Math.cos(a), z = Math.sin(a), k = (1.25 - 0.55 * t + 0.22 * Math.max(0, 1 - t * 7) + 0.12 * Math.sin(t * 17)) * (1 + (N3(x * 1.7 + 5, t * 7 + 3, z * 1.7 + 5) - 0.5) * 0.75) * (t > 0.95 ? 0.55 : 1); return [x * k + 0.25 * Math.sin(t * 2.6), t * 1.04 - 0.04, z * k]; }); }), [0.33, 0.31, 0.28], LAND_ROCK, false); },
  // 川をまたぐ岩の橋。内がわは、横1、高さ1の楕円
  arch: () => { const S = new Shape(), n = 40; return S.hull(Array.from({ length: n }, (_, i) => { const a = (i / (n - 1) * 1.24 - 0.12) * Math.PI, c = [Math.cos(a), Math.sin(a)], th = 0.20 + 0.10 * Math.abs(c[0]) + (N3(i * 0.35, 3, 7) - 0.5) * 0.10; return Array.from({ length: 16 }, (_, j) => { const b = j / 16 * 6.283, o = th * (1 + Math.cos(b)) * (1 + (N3(i * 0.45 + 9, Math.cos(b) * 2 + 5, Math.sin(b) * 2 + 5) - 0.5) * 0.7), w = (0.95 + (N3(i * 0.3, 8, 2) - 0.5) * 0.5) * Math.sin(b) * 0.30; return [c[0] * (1 + o), c[1] * (1 + o * 1.35), w]; }); }), [0.33, 0.31, 0.28], LAND_ROCK, false); },
};
Object.assign(Land, {
  ready: false, cloud: 0, mem: new Map(),
  init() {
    if (this.ready) return; this.ready = true; const gl = Render.gl, P = (a, b) => Render.program(a, b); this.pGround = P(PLANET_VS, PLANET_FS); this.pProp = P(PLANETPROP_VS, PLANETPROP_FS); this.pSky = P(FULL_VS, PLANETSKY_FS);
    // つなぎ目のない、もやもやの模様。r 大小の重なり、g こまかい、b 丸いかたまり
    const N = 512, D = new Uint8Array(N * N * 4), oct = (n, seed) => { const R = makeRng(seed), A = Float32Array.from({ length: n * n }, () => R()), F = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * n, v = y / N * n, i = u | 0, j = v | 0, f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), q = (p, r) => A[(r % n) * n + p % n]; F[y * N + x] = lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); } return F; };
    const O = [4, 8, 16, 32, 64, 128].map((n, i) => oct(n, 7 + i)), M = 18, R = makeRng(31), C = Array.from({ length: M * M }, () => [R(), R()]);
    for (let i = 0; i < N * N; i++) { const x = i % N / N * M, y = (i / N | 0) / N * M, a = x | 0, b = y | 0; let m = 9; for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const c = C[((b + r + M) % M) * M + (a + q + M) % M]; m = Math.min(m, Math.hypot(a + q + c[0] - x, b + r + c[1] - y)); } const f = O.reduce((s, o, k) => s + o[i] * 0.5 ** (k + 1), 0) / 0.984; D.set([clamp((f - 0.5) * 1.75 + 0.5, 0, 1) * 255, (O[4][i] * 0.5 + O[5][i] * 0.5) * 255, clamp(1.05 - m * 1.05, 0, 1) * 255, 255], i * 4); }
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, D); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    // 網の目。手前ほど細かい
    const [a, b] = this.grid = Touch.on ? [150, 300] : [210, 420], I = new Uint32Array(a * b * 6); let k = 0; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const q = j * (a + 1) + i; I.set([q, q + 1, q + a + 1, q + 1, q + a + 2, q + a + 1], k); k += 6; } this.count = k; this.gvao = gl.createVertexArray(); gl.bindVertexArray(this.gvao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindVertexArray(null);
    this.prop = {}; for (const n in LAND_PROPS) { const S = LAND_PROPS[n](), vao = gl.createVertexArray(), v = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(S.d), gl.STATIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12); } gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(4 + i, 1); } gl.bindVertexArray(null); this.prop[n] = { vao, ib, n: S.d.length / 12, L: [] }; }
  },
  go(kind, L) { this.k = LANDS[kind]; this.kind = kind; this.L = L; this.mem.clear(); this.last = null; this.big = []; },
  // 升目ごとの木や岩。[x, 地面, z, 大きさ, 向き, 種, 形]
  tuft(i, j) {
    const key = i * 100003 + j, M = this.mem; let t = M.get(key); if (t !== undefined) return t; const r = (n) => { const x = Math.sin(i * 127.1 + j * 311.7 + n * 74.7) * 43758.5453; return x - Math.floor(x); }, x = (i + 0.12 + r(1) * 0.76) * this.cell, z = (j + 0.12 + r(2) * 0.76) * this.cell, y = this.at(x, z), m = this.k.mode; t = null;
    if (y > 2.6 && y < 330) { const n = this.normal(x, z, 5)[1]; if (m === 0 ? n > 0.60 && r(3) < 0.93 : n > (m === 1 ? 0.72 : 0.80) && r(3) < (m === 1 ? 0.34 : 0.16)) { const tree = m === 0 || m === 1 && r(4) < 0.75; t = { x, y: y - 0.6, z, a: r(5) * 6.28, s: r(6), tree, fir: m === 1 || y > 70 + r(7) * 90 || r(8) < 0.30, l: this.lit(x, y + 6, z), m: tree ? (m === 0 ? 15 + r(9) * 12 : 11 + r(9) * 9) : 3 + r(9) * r(9) * 13 }; } }
    M.set(key, t); return t;
  },
  // 日なたか、がけの影の中か
  lit(x, y, z) { let s = 1; for (let i = 1; i < 7; i++) { const t = i * i * 8; s = Math.min(s, 0.5 + (y + SUN[1] * t - this.at(x + SUN[0] * t, z + SUN[2] * t)) / (4 + t * 0.1)); } return clamp(s, 0, 1); },
  // 近くの木や岩を集める。40m 動くごとに
  gather(p) {
    if (this.last && Math.hypot(this.last[0] - p[0], this.last[1] - p[2]) < 30) return; this.last = [p[0], p[2]]; const c = this.cell, far = Touch.on ? 560 : 800, n = Math.ceil(far / c), a = Math.floor(p[0] / c), b = Math.floor(p[2] / c), P = this.prop; for (const k in P) P[k].L.length = 0; if (this.mem.size > 40000) this.mem.clear();
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const l = Math.hypot(i, j) * c; if (l > far) continue; const t = this.tuft(a + i, b + j); if (!t) continue; const q = Touch.on ? 0.65 : 1, k = t.tree ? (t.fir ? l < 280 * q ? 'fir' : 'firFar' : l < 130 * q ? 'oak' : l < 400 * q ? 'oakMid' : 'oakFar') : 'boulder'; P[k].L.push(t.x, t.y, t.z, t.m, t.a, t.s, t.l, 1); }
    for (const b of this.big) if (Math.abs(b.z - p[2]) < 2600) P[b.kind].L.push(b.x, b.y, b.z, b.m, b.a, b.s, b.sx, b.sy); const gl = Render.gl; for (const k in P) { gl.bindBuffer(gl.ARRAY_BUFFER, P[k].ib); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P[k].L), gl.DYNAMIC_DRAW); }
  },
  paint(cam, vp, asp, tan, time) {
    this.init(); this.gather(cam.p); const gl = Render.gl, K = this.k, use = (p) => { const u = p.u; gl.useProgram(p.p); gl.uniform4f(u.uK, K.wall, K.s, K.step, K.hill); gl.uniform4f(u.uK2, K.peak, K.mode, 0, 0); gl.uniform1f(u.uLen, this.L); gl.uniform3fv(u.uSun, SUN); gl.uniform3fv(u.uSunC, K.sun); gl.uniform3fv(u.uAmb, K.amb); gl.uniform3fv(u.uAir, K.air); gl.uniform3fv(u.uZen, K.zen); gl.uniform3fv(u.uGiant, GIANT); gl.uniform1f(u.uDens, K.dens + this.cloud * this.cloud * 0.03); gl.uniform1f(u.uTime, time % 2000); gl.uniform3fv(u.uEye, cam.p); gl.uniform1i(u.uTex, 2); if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, vp); return u; };
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    let u = use(this.pProp); for (const k in this.prop) { const P = this.prop[k]; if (P.L.length) { gl.bindVertexArray(P.vao); gl.uniform1f(u.uBig, k === 'arch' || k === 'spire' ? 1 : 0); gl.drawArraysInstanced(gl.TRIANGLES, 0, P.n, P.L.length / 8); } }
    u = use(this.pGround); gl.uniform1f(u.uYaw, Math.atan2(-cam.fwd[0], -cam.fwd[2])); gl.uniform2f(u.uGrid, ...this.grid); gl.uniform2f(u.uSpan, 1.5, 6000); gl.uniform4f(u.uShip, ...cam.focus, 1); gl.bindVertexArray(this.gvao); gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0);
    u = use(this.pSky); gl.bindVertexArray(Render.empty); gl.depthMask(false); gl.uniform3fv(u.uR, cam.right); gl.uniform3fv(u.uU, cam.up); gl.uniform3fv(u.uF, cam.fwd); gl.uniform3fv(u.uRing, RINGS); gl.uniform2f(u.uTan, tan * asp, tan); gl.uniform1f(u.uWhite, this.cloud * 0.85); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
  },
});
