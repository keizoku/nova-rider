'use strict';
// 深海の景色。荒野（js/dune.js）の谷の形を使い、色、光、霧、草木を海の底に差しかえる
//   明かりは、潜水艇の前に向けた1つだけ。Dune.lamp = { p, d, k, day } で場所、向き、強さ、海面からの明るさを渡す
const seaLine = (s, head, line) => { const i = s.indexOf(head); if (i < 0) throw new Error('深海の描き方: 置きかえる所がない ' + head); return s.slice(0, i) + line + s.slice(s.indexOf('\n', i)); };
const seaGlsl = (lit) => { let s = 'uniform vec3 uLampP, uLampD; uniform float uLampK, uDay;\n' + DUNE_GLSL;
  s = seaLine(s, 'float litAt(vec3 p){', 'float litAt(vec3 p){ return 1.0; }');
  s = seaLine(s, 'vec3 haze(vec3 d){', 'vec3 haze(vec3 d){ return mix(vec3(0.0035,0.0135,0.022),vec3(0.018,0.075,0.105),smoothstep(-0.35,1.0,d.y))*(1.0+uDay*4.0); }');
  s = seaLine(s, 'float shadowAt(vec3 p){', 'float shadowAt(vec3 p){ return 1.0; }');
  s = seaLine(s, 'const vec3 SUNC', 'const vec3 SUNC = vec3(0.035,0.115,0.145);');
  s = seaLine(s, 'vec3 sky(vec3 n){', `vec3 lampAt(vec3 p, vec3 n){ vec3 w = uLampP-p; float l = max(length(w),0.01); w /= l; float c = dot(-w,uLampD), k = (smoothstep(0.80,0.95,c)+0.10*smoothstep(0.2,0.9,c))/(1.0+l*l*0.0065); return vec3(1.0,0.93,0.76)*exp(-l*vec3(0.034,0.010,0.012))*k*uLampK*(0.22+0.78*max(dot(n,w),0.0)); }
vec3 sky(vec3 n){ return mix(vec3(0.010,0.026,0.032),vec3(0.040,0.125,0.155),n.y*0.5+0.5)*(1.0+uDay*2.0)${lit ? '+lampAt(vW,n)' : ''}; }`);
  s = seaLine(s, 'vec4 veil(vec3 c', 'vec4 veil(vec3 c, vec3 w, float mark){ vec3 v = w-uEye; float d = length(v); vec3 r = v/d; c = mix(c,haze(r),1.0-exp(-max(d-4.0,0.0)*0.021)); if(!(c.r+c.g+c.b<400.0)) c = haze(r); return vec4(max(c,0.0),d*mark); }');
  return frostSwap(s, [['return c*(0.82+0.36*texture(uTex,u*0.31).b); }', 'c = vec3(dot(c,vec3(0.3,0.5,0.2)))*vec3(0.80,0.95,0.90); float g = smoothstep(0.52,0.66,texture(uTex,u*0.045+0.6).r); c = mix(c,mix(vec3(0.36,0.10,0.09),vec3(0.42,0.26,0.10),smoothstep(0.4,0.6,texture(uTex,u*0.02).g)),g*0.7); return c*(0.82+0.36*texture(uTex,u*0.31).b); }']]);
};
const SEA_BIO = 'vec2 bc = floor(vW.xz*2.6)+floor(vW.y*2.6)*7.0; float bh = h1(bc); vec3 bio = mix(vec3(0.05,0.75,0.85),vec3(0.55,0.20,0.95),h1(bc+9.0))*step(0.972,bh)*smoothstep(0.50,0.62,texture(uTex,vW.xz*0.017+vW.y*0.02).r)*(0.5+0.5*sin(uTime*1.3+bh*400.0))*smoothstep(0.45,0.10,length(vec2(length(fract(vW.xz*2.6)-0.5),fract(vW.y*2.6)-0.5)));';
Gorge.sea = false;
{ const gap = Gorge.gap; Gorge.gap = function (k) { return this.sea ? null : gap.call(this, k); }; }

DUNE_SKINS.sea = (D) => {
  const P = (v, f) => Render.program(v, f), vs = (s) => s.split(DUNE_GLSL).join(seaGlsl(false)), fs = (s) => s.split(DUNE_GLSL).join(seaGlsl(true)), silt = 'vec3(0.235,0.250,0.215)', up = 'vec3(0.26,0.12,0.052)', dark = 'vec3(0.012,0.024,0.026)';
  const ground = frostSwap(fs(GORGE_FS), [['vec3(0.41,0.205,0.100),vec3(0.54,0.310,0.165)', 'vec3(0.200,0.215,0.190),vec3(0.36,0.365,0.305)'], ['vec3(0.20,0.095,0.055),vec3(0.47,0.255,0.145)', 'vec3(0.085,0.10,0.095),vec3(0.27,0.28,0.24)'], [up, dark], ['o = veil(c,vW,1.0); }', SEA_BIO + ' c += bio*2.2; o = veil(c,vW,1.0); }']]);
  const a = DUNE_FS.indexOf('  else if(uKind==2){'), b = DUNE_FS.indexOf('  else if(uKind==3){');
  const kelp = '  else if(uKind==2){ if(dot(n,v)<0.0) n = -n; float rib = smoothstep(0.10,0.0,abs(vU.x-0.5)); alb = mix(vec3(0.07,0.10,0.035),vec3(0.24,0.22,0.07),vU.y)*(0.7+0.6*vR); alb *= 0.75+0.5*texture(uTex,vec2(vU.x*0.4+vR,vU.y*1.7)).b+rib*0.5; ao = 0.35+0.65*vU.y; back = 0.0; }\n';
  const plant = frostSwap(fs(DUNE_FS.slice(0, a) + kelp + DUNE_FS.slice(b)), [['vec3(0.55,0.33,0.18),dust*0.65', silt + ',dust*0.6'], ['vec3(0.50,0.29,0.155),smoothstep(0.55,0.0,up)*0.7', silt + ',smoothstep(0.55,0.0,up)*0.7'], ['vec3(0.50,0.30,0.16),smoothstep(1.4,0.0,up)*0.6', silt + ',smoothstep(1.4,0.0,up)*0.6'], ['vec3(0.50,0.31,0.13),vec3(0.70,0.50,0.25)', 'vec3(0.10,0.24,0.20),vec3(0.34,0.16,0.30)'], [up, dark],
    ['o = veil(c,vW,1.0); }', 'if(uKind==1){ float cr = smoothstep(0.50,0.36,texture(uTex,vec2(vU.x*3.0,vU.y*2.2)+vR).g)*smoothstep(0.35,1.0,vU.y); c += vec3(2.6,0.55,0.07)*cr*(0.7+0.3*sin(uTime*1.7+vR*20.0+vU.y*9.0)); } if(uKind==2) c += mix(vec3(0.05,0.65,0.75),vec3(0.60,0.18,0.85),step(0.5,vR))*smoothstep(0.90,1.0,vU.y)*0.9; if(uKind==4) c += vec3(0.02,0.30,0.30)*smoothstep(0.75,1.0,vU.y)*step(0.7,vR); o = veil(c,vW,1.0); }']]);
  const sway = frostSwap(vs(DUNE_VS), [['if(uKind==4) vW.x += 0.05*sin(uTime*3.1+iP.x+iP.z)*aU.y;', 'if(uKind==4) vW.x += 0.12*sin(uTime*1.1+iP.x+iP.z)*aU.y; if(uKind==2){ float s = uTime*0.8+iP.x*0.7+iP.z*0.3-aU.y*2.6; vW.xz += vec2(sin(s),0.6*cos(s*0.8))*1.25*aU.y*aU.y; }']]);
  const beast = frostSwap(fs(BEAST_FS), [['vec3(0.44,0.27,0.15),dust*0.45', silt + ',dust*0.2'], [up, 'vec3(0.16,0.22,0.22)'], ['vec3(0.18,0.10,0.055)', 'vec3(0.02,0.05,0.06)']]);
  const sky = COSMOS_HEAD + `in vec2 v; out vec4 o; uniform vec3 uR, uU, uF; uniform vec2 uTan;` + COSMOS_GLSL + seaGlsl(false) + `
void main(){ vec3 d = normalize(uF+uR*v.x*uTan.x+uU*v.y*uTan.y), c = haze(d); if(d.y>0.05){ vec2 q = d.xz/d.y; float w = texture(uTex,q*0.10+uTime*0.006).r*texture(uTex,q*0.13-uTime*0.005).r; c += vec3(0.05,0.17,0.21)*smoothstep(0.20,0.42,w)*smoothstep(0.35,1.0,d.y)*(0.5+uDay*3.0); } o = vec4(c,900.0); }`;
  // 明かりの筋と、ただよう細かなちり
  const air = COSMOS_HEAD + `in vec2 v; out vec4 o; uniform vec3 uR, uU, uF; uniform vec2 uTan; uniform sampler2D uT; uniform mat4 uVP; uniform float uAO;` + COSMOS_GLSL + seaGlsl(false) + `
void main(){ vec3 r = uF+uR*v.x*uTan.x+uU*v.y*uTan.y, d = normalize(r); float j = fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(0.06711,0.00584)))), D = min(abs(texture(uT,v*0.5+0.5).a),48.0), s = 0.0; for(int i=0;i<10;i++){ float t = (float(i)+j)/10.0*D; vec3 p = uEye+d*t, w = p-uLampP; float l = max(length(w),0.3), c = dot(w/l,uLampD); s += smoothstep(0.87,0.985,c)/(1.0+l*l*0.012)*exp(-t*0.03)*(0.55+0.9*texture(uTex,p.xz*0.05+p.y*0.07+uTime*0.01).r)*smoothstep(0.2,1.5,l); }
  s *= D/10.0*0.0085*uLampK; o = vec4(vec3(0.62,0.92,0.88)*min(s,0.6),1.0);` + AO_GLSL + `}`;
  // 海草。長い帯が何枚も立ち上がる
  const R = makeRng(12), M = 12, d = []; for (let b = 0; b < 8; b++) { const a = b * 2.4, x0 = Math.cos(a) * 0.35 * R(), z0 = Math.sin(a) * 0.35 * R(), h = 4.2 + R() * 4.2, w = 0.13 + R() * 0.09, lean = 0.25 + R() * 0.5, at = (i, s) => { const t = i / M, tw = a + t * 1.6, k = w * Math.sin(Math.min(1, t * 5 + 0.25) * Math.PI / 2) * (1 - t * t * 0.85) * (1 + 0.25 * Math.sin(t * 34)); return [x0 + Math.cos(a) * lean * t * t * 1.5 + Math.cos(tw) * s * k, t * h, z0 + Math.sin(a) * lean * t * t * 1.5 + Math.sin(tw) * s * k, -Math.sin(tw), 0.2, Math.cos(tw), s * 0.5 + 0.5, t]; }; for (let i = 0; i < M; i++) for (const [q, s] of [[0, -1], [0, 1], [1, 1], [0, -1], [1, 1], [1, -1]]) d.push(...at(i + q, s)); }
  return { gorge: P(vs(GORGE_VS), ground), plant: P(sway, plant), beast: P(MODEL_VS, beast), sky: P(FULL_VS, sky), air: P(FULL_VS, air), thorn: D.inst(d) };
};
