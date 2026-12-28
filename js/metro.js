'use strict';
// 大都市（夜の町の終わり）の描き方。本物の新宿の建物（js/shinto.js）を、敵軍に支配された未来の街に作りかえて描く
//   建物の形と場所と高さは本物のまま。窓の明かり、看板、塔の先、垂れ幕、光の柵は、ゲームのために足した物
//   道は s（道のり）と u（中心から右へ何m）で表す。frame(s) が、その所の場所と向きを返す
const METRO = { step: 5, cell: 130, far: 1500 };
const METRO_GLSL = `
vec3 skyc(vec3 d){ float h = max(d.y,0.0), w = 0.5-0.5*d.x/max(length(d.xz),0.001); vec3 low = mix(vec3(0.020,0.075,0.110),vec3(0.42,0.125,0.085),w*w), mid = mix(vec3(0.012,0.030,0.070),vec3(0.090,0.030,0.095),w);
  return mix(mix(low,mid,smoothstep(0.0,0.20,h)),vec3(0.006,0.010,0.030),smoothstep(0.12,0.70,h)); }
vec3 neon(vec2 p){ float a = n3(vec3(p*0.021,1.0)), b = n3(vec3(p*0.034,9.0)); return mix(mix(vec3(1.0,0.18,0.42),vec3(0.12,0.62,1.0),smoothstep(0.35,0.62,a)),vec3(1.0,0.55,0.18),smoothstep(0.52,0.78,b)); }`;
const METRO_FS = COSMOS_HEAD + `in vec3 vO, vW, vN, vL, vC, vM; out vec4 o;
uniform vec3 uEye, uHeadP, uHeadD, uBlastP, uBlastC; uniform float uObj, uGlow, uFlash, uMirror, uTime, uAlarm; uniform sampler2D uSign; uniform vec4 uTone, uCross; uniform vec2 uWide; uniform float uStar;` + COSMOS_GLSL + METRO_GLSL + `
float glyph(vec2 p, float s){ vec2 c = floor(p), f = fract(p); if(f.x<0.12||f.x>0.88||f.y<0.10||f.y>0.90) return 0.0; vec2 g = floor((f-vec2(0.12,0.10))/vec2(0.76,0.80)*5.0); float r = h1(vec2(g.x+c.x*7.0+s*13.0,floor(g.y*0.5)*2.0+c.y*11.0)), q = h1(vec2(floor(g.x*0.5)*2.0+c.x*5.0+s,g.y+c.y*17.0)); return max(step(0.62,r)*step(0.5,mod(g.y,2.0)+0.01),step(0.58,q)*step(0.5,1.0-mod(g.x,2.0))); }
// 窓の奥の部屋。p 窓の面での位置、S 部屋の大きさ、d 見る向き（右、上、奥）
vec3 room(vec2 p, vec3 S, vec3 d, float r){ vec3 t = (step(vec3(0.0),d)*S-vec3(p,0.0))/(d+vec3(1e-4)); float m = min(t.x,min(t.y,t.z)); vec3 h = vec3(p,0.0)+d*m; float dim = 0.55+0.45*(1.0-h.z/S.z);
  if(m==t.y) return d.y>0.0 ? vec3(0.45)+2.6*step(0.62,fract(h.z*0.55+0.3))*step(abs(fract(h.x/1.6)-0.5),0.34) : vec3(0.16,0.13,0.11)*dim; float q = m==t.z ? h.x : h.z+3.0; vec2 c = floor(vec2(q*1.3,h.y*2.2)); float k = h1(c+r*57.0), low = step(h.y,S.y*(0.32+0.36*h1(vec2(floor(q*0.8),r*31.0)))); return mix(vec3(0.62,0.58,0.52),vec3(0.10+0.5*k,0.12+0.3*fract(k*7.0),0.10+0.3*fract(k*13.0)),low*0.85)*dim*(m==t.z?1.0:0.72); }
float zebra(float S, float u, float px){ float k = 0.0; for(int i=0;i<4;i++){ float d = abs(S-uCross[i]); k += step(d,2.2)*smoothstep(0.23-px,0.23+px,abs(fract(u/0.92)-0.5))+step(abs(d-4.2),0.22); } vec2 q = vec2(S-uStar,u); for(int i=-1;i<2;i+=2){ float a = dot(q,vec2(0.7071,0.7071*float(i))), b = dot(q,vec2(0.7071,-0.7071*float(i))); k += step(abs(b),2.4)*step(abs(a),17.0)*smoothstep(0.23-px,0.23+px,abs(fract(a/0.92)-0.5)); } return min(k,1.0); }
void main(){
  if(uMirror>0.5 && vW.y<0.04) discard;
  vec3 n = normalize(vN), v = normalize(uEye-vW), alb = vC, e = vec3(0.0); float dist = length(uEye-vW), ro = 0.8, metal = 0.0; if(dot(n,v)<0.0) n = -n; vec3 glow = mix(neon(vW.xz),uTone.rgb,uTone.a); float low = exp(-max(vW.y,0.0)/13.0);
  if(uObj>0.5){ ro = vM.x; metal = vM.y; e = vC*vM.z*uGlow; }
  else { float k = floor(vM.y+0.5), s = vC.x;
    if(k<0.5){ alb = vC*(0.75+0.5*n3(vW*0.7)); }
    else if(k<1.5){                                         // 建物の壁と窓
      float tall = step(60.0,vM.z), hot = vC.z; vec2 cs = vec2(mix(1.5,3.3,h1(vec2(s,3.0))),mix(3.3,4.0,tall)), q = vec2(vM.x,vW.y)/cs, w = fwidth(q), id = floor(q), f = fract(q); float near = 1.0-smoothstep(0.30,0.95,max(w.x,w.y));
      float fl = h1(vec2(id.y,s*91.0)), p = mix(mix(0.10,0.62,step(0.70,fl))*mix(1.0,0.55,step(0.6,h1(vec2(s,8.0)))),mix(0.38,0.85,step(0.55,fl)),hot), band = step(0.55,h1(vec2(s,5.0))), win = smoothstep(0.0,0.05+w.x,min(f.x,1.0-f.x)-mix(0.12,0.02,band))*smoothstep(0.0,0.04+w.y,min(f.y-0.24,0.86-f.y)), r = h1(id+s*37.0), on = step(1.0-p,r);
      float ty = h1(vec2(s,12.0)), bk = h1(vec2(s,2.0)); vec3 base = mix(mix(vec3(0.15,0.16,0.18),vec3(0.30,0.25,0.20),h1(vec2(s,1.0))),vec3(0.24,0.11,0.075),step(0.82,ty))*(0.45+0.8*bk), warm = mix(vec3(1.0,0.66,0.34),vec3(0.55,0.80,1.0),step(0.62,h1(vec2(id.y,s*7.0)))); warm = mix(warm,vec3(1.0,0.22,0.45),step(0.965,h1(id+s*11.0)));
      vec2 tl = fract(vec2(vM.x*4.0+0.5*floor(vW.y*8.0),vW.y*8.0)), tw = fwidth(vec2(vM.x*4.0,vW.y*8.0)); float seam = (1.0-smoothstep(0.03,0.08+max(tw.x,tw.y),min(tl.x,tl.y)))*step(0.45,ty)*(1.0-smoothstep(0.2,0.6,max(tw.x,tw.y))); base *= (1.0-0.35*seam)*(0.72+0.5*n3(vec3(vM.x*1.3,vW.y*0.16,s*9.0)))*(0.80+0.20*step(0.05,f.y));
      vec3 T = vec3(-n.z,0.0,n.x); if(tall<0.5||dist<200.0){ vec3 dr = normalize(vec3(dot(-v,T),-v.y,max(dot(v,n),0.05))); vec3 rm = room(f*cs,vec3(cs,3.6),dr,r); float bl = step(0.55,h1(id+s*71.0))*step(1.0-f.y,0.15+0.6*h1(id+s*29.0)); rm = mix(rm,vec3(0.75,0.70,0.60)*(0.75+0.25*step(0.3,fract(vW.y*9.0))),bl*0.8); warm *= mix(vec3(1.0),rm*2.3,near*(1.0-smoothstep(70.0,190.0,dist))); }
      float mul = smoothstep(0.03,0.05+w.x,abs(fract(f.x*2.0)-0.5)*0.5+0.02); win *= mix(1.0,mul,0.8*step(0.3,ty)); float W = mix(0.45,win,near); alb = mix(base*(0.75+0.5*n3(vec3(vM.x*0.5,vW.y*0.12,s*9.0))),vec3(0.012,0.016,0.024),W); ro = mix(0.75,0.12,W); e = warm*mix(p*0.36,win*on*(0.35+0.9*h1(id+s*53.0)),near)*0.80;
      float rib = smoothstep(0.48,0.5,abs(fract(vM.x/11.0)-0.5))*tall; alb = mix(alb,base*1.6,rib); e *= 1.0-rib;
      if(vW.y>vM.z-1.1 && vM.z>34.0) e += vec3(1.0,0.10,0.05)*0.9;
      if(hot>0.5 && vW.y<4.4){ float j = floor(vM.x/5.2), g = fract(vM.x/5.2), c = h1(vec2(j,s*17.0)); vec3 C = c<0.33?vec3(1.0,0.60,0.28):c<0.6?vec3(0.35,0.80,1.0):c<0.8?vec3(1.0,0.25,0.50):vec3(0.35,1.0,0.60); float open = step(0.28,h1(vec2(j,s*5.0))), pane = smoothstep(0.03,0.05,g)*smoothstep(0.97,0.95,g); vec3 dr = normalize(vec3(dot(-v,T),-v.y,max(dot(v,n),0.05))), rm = room(vec2(g*5.2,vW.y),vec3(5.2,3.3,5.0),dr,c); if(vW.y>3.2){ e = vec3(0.0); alb = base*0.5; ro = 0.8; } else { float fr = step(0.045,abs(fract(vM.x/1.3)-0.5)*-1.0+0.5)*step(0.32,vW.y); e = mix(C,vec3(1.0,0.86,0.66),0.62)*open*pane*rm*0.95*fr; alb = mix(vec3(0.05),vec3(0.015),fr); ro = 0.15; if(open<0.5) alb = vec3(0.10,0.10,0.11)*(0.6+0.4*step(0.5,fract(vW.y*5.0))); } } }
    else if(k<2.5){                                         // 光る看板。文字は、どこの言葉でもない形
      vec2 q = vM.xz; float g = glyph(q,floor(vC.r*40.0+vC.g*9.0)), t = h1(floor(q.yy)+vC.xy), flick = 0.82+0.18*step(0.1,fract(sin(floor(uTime*9.0)+t*40.0)*43.7)); vec2 b = abs(fract(q)-0.5); float dim = 1.0-smoothstep(0.25,0.8,max(fwidth(q.x),fwidth(q.y))); alb = vec3(0.02); e = vC*mix(0.55,0.16+1.9*g,dim)*flick; }
    else if(k<3.5){                                         // 敵軍の垂れ幕
      vec2 q = vM.xz; float r = length((q-vec2(0.5,0.62))*vec2(1.0,2.6)), m = step(abs(r-0.30),0.045)+step(r,0.13)+step(abs(q.x-0.5),0.03)*step(q.y,0.40); alb = mix(vec3(0.20,0.012,0.014),vec3(0.60,0.52,0.40),clamp(m,0.0,1.0))*(0.7+0.3*sin(q.x*14.0+q.y*5.0+uTime*1.6)); e = alb*0.55; }
    else if(k<4.5){ e = vC*vM.x; alb = vec3(0.05); }          // 灯り
    else if(k<5.5){                                         // 道をふさぐ光の柵
      float y = fract(vW.y/1.5), w = fwidth(vW.y/1.5), l = 1.0-smoothstep(0.03,0.05+w,abs(y-0.5)), run = 0.45+0.8*pow(0.5+0.5*sin(vM.x*0.55-uTime*5.0),6.0); if(l<0.35) discard; e = vec3(2.6,0.22,0.12)*run; alb = vec3(0.0); }
    else if(k<7.5){                                         // 道。vC は、まわりの看板や街灯の明かり
      float u = vM.x, S = vM.z, ed = (vM.y-5.6)/0.07, px = fwidth(u)+fwidth(S), g = n3(vec3(vW.xz*0.8,1.0))*0.6+n3(vec3(vW.xz*3.7,4.0))*0.4, big = step(uWide.x,S)*step(S,uWide.y), wk = mix(2.3,4.0,big), fine = 1.0-smoothstep(0.10,0.45,px);
      alb = vec3(0.052,0.053,0.056)*mix(0.62,1.0,big)*(0.80+0.40*g)*(0.70+0.60*n3(vec3(vW.xz*34.0,2.0))*fine+0.30*(1.0-fine)); ro = 1.0;
      float ln = big*(1.0-smoothstep(0.08,0.10+px,abs(u)-0.0)), dash = big*step(0.5,fract(S/10.0))*(1.0-smoothstep(0.07,0.09+px,abs(abs(u)-3.4)))+big*step(0.5,fract(S/10.0))*(1.0-smoothstep(0.07,0.09+px,abs(abs(u)-6.8))), z = zebra(S,u,px*0.5)*step(wk,ed); alb = mix(alb,vec3(0.50,0.33,0.05)*(0.6+0.4*g),ln*(1.0-z)); alb = mix(alb,vec3(0.46)*(0.5+0.5*g),max(dash*(1.0-z),z)*0.85);
      float hole = length(vec2(fract(S/31.0)-0.5,0.0)*31.0+vec2(0.0,abs(u)-2.0)); alb = mix(alb,vec3(0.07)*(0.6+0.6*step(0.5,fract(u*9.0))*step(0.5,fract(S*9.0))),step(hole,0.34)*big);
      if(ed<wk){ vec2 t = vec2(S,u)*mix(2.5,1.7,big), q = fract(t); float j = (1.0-smoothstep(0.03,0.07,min(q.x,q.y)))*fine; vec3 sl = mix(vec3(0.060,0.059,0.058),vec3(0.078,0.068,0.060),h1(floor(t)))*(0.7+0.5*g)*(1.0-0.5*j); float y = 1.0-smoothstep(0.15,0.16+px,abs(ed-wk*0.62)); vec2 k = fract(vec2(S,u)*8.0)-0.5; sl = mix(sl,vec3(0.20,0.13,0.012)*(0.75+0.45*(1.0-smoothstep(0.02,0.10,dot(k,k)))*fine),y); alb = mix(sl,vec3(0.12,0.12,0.115)*(0.7+0.3*step(0.03,fract(S/0.9))),smoothstep(wk-0.22-px,wk-0.18,ed)); }
      alb *= 1.0-0.75*(1.0-smoothstep(0.0,0.5,ed)); e = alb*vC*4.4; }
    else if(k>11.5){                                        // 地下街と店の中の、タイル。天井の灯りが 5m おきに照らす
      vec2 g = vec2(vM.x,vM.z)/0.62, w = fwidth(g), f = abs(fract(g)-0.5); float gr = max(smoothstep(0.5-0.035-w.x,0.5-0.01,f.x),smoothstep(0.5-0.035-w.y,0.5-0.01,f.y))*(1.0-smoothstep(0.3,0.8,max(w.x,w.y))), pool = 0.80+0.20*cos((vM.z-2.5)*1.2566); alb = vC*0.4; e = vC*0.62*pool*(1.0-0.35*gr)*(0.94+0.12*h1(floor(g))); ro = 0.5; }
    else if(k>10.5){ alb = vC; e = vC*vM.x*(0.42+0.58*max(dot(n,normalize(vec3(uEye.x-vW.x,18.0,uEye.z-vW.z))),0.0)); ro = 0.55; }      // 名所の建物や像。光に照らされた色
    else if(k>9.5){                                         // 名所の壁。s の値で模様が変わる
      float u = vM.x, y = vW.y, H = vM.z, up = smoothstep(0.35,1.0,y/H); vec2 g; if(s<1.5){ g = vec2(u/3.2,y/4.0); } else if(s<2.5){ g = vec2(u/3.0,y/3.9); } else if(s<3.5){ g = vec2(u/3.6,y/4.4); } else if(s<4.5){ g = vec2(u/2.4,y/3.4); } else { g = vec2(u/1.7,y/1.7); }
      vec2 w = fwidth(g), f = fract(g), id = floor(g); float nr = 1.0-smoothstep(0.35,0.9,max(w.x,w.y)), r = h1(id+s*17.0), on = step(0.45,r); vec3 lit = mix(vec3(1.0,0.74,0.42),vec3(0.70,0.86,1.0),step(0.7,h1(id+3.0)))*on*(0.35+0.6*r);
      if(s<1.5){ float W = step(0.34,f.x)*step(0.30,f.y), band = step(0.90,fract(y/33.0)); vec3 st = mix(vec3(0.46,0.47,0.55),vec3(0.62,0.50,0.86),up)*(0.30+0.75*up); alb = vec3(0.35); e = mix(mix(st,st*0.55+vec3(0.10,0.09,0.08),0.5),mix(st,lit*0.55+vec3(0.012,0.014,0.022),W*(1.0-band)),nr); }
      else if(s<2.5){ float a = u/9.0+y/26.0, b = u/9.0-y/26.0, c = y/52.0, L = 0.0; for(int i=0;i<3;i++){ float q = i==0?a:i==1?b:(u/4.5+0.35*sin(y*0.07)); float z = fwidth(q); L = max(L,1.0-smoothstep(0.075,0.095+z,abs(fract(q)-0.5))); } vec3 gl = mix(vec3(0.03,0.07,0.14),lit*0.8+vec3(0.02,0.04,0.08),step(0.12,f.x)*step(0.25,f.y)*nr+0.4*(1.0-nr)); alb = mix(vec3(0.02,0.03,0.05),vec3(0.6),L); e = mix(gl,vec3(0.72,0.84,1.0)*(0.55+0.35*up),L*0.9); ro = 0.2; }
      else if(s<3.5){ float ar = length(vec2((f.x-0.5)*1.7,max(f.y-0.52,0.0)*2.2)), W = step(0.24,f.x)*step(f.x,0.76)*step(0.14,f.y)*step(ar,0.46), led = step(0.93,f.y); vec3 st = vec3(0.80,0.58,0.35)*(0.15+0.12*f.y+0.17*up)*(1.0+0.35*led)*(0.9+0.2*n3(vec3(u*2.0,y*2.0,3.0))); alb = vec3(0.45,0.38,0.28); e = mix(st*0.85+0.05,mix(st,vec3(1.0,0.72,0.36)*(0.25+0.8*r),W),nr); }
      else if(s<4.5){ float m = step(0.06,f.x)*step(0.05,f.y), fl = step(0.74,f.y); vec3 gl = mix(vec3(0.05,0.09,0.14),vec3(0.75,0.92,1.0)*(0.25+0.35*h1(vec2(id.y,s))),0.45+0.55*fl); alb = vec3(0.05); e = mix(vec3(0.22,0.30,0.38),gl*mix(0.45,1.0,m)*(0.75+0.5*n3(vec3(u*0.7,y*0.9,2.0))),nr); if(vC.y>0.5){ alb = vec3(0.5); e = vec3(0.62,0.70,0.85)*(0.34+0.16*step(0.5,fract(y/2.6))+0.22*up)*(0.7+0.3*step(0.03,f.x)); } ro = 0.2; }
      else { vec2 q = abs(f-0.5); float L = max(smoothstep(0.34,0.38+w.x,q.x),max(smoothstep(0.36,0.40+w.y,q.y),1.0-smoothstep(0.05,0.09+w.x,abs(q.x-q.y*0.8)))); alb = vec3(0.6,0.58,0.54); e = mix(vec3(0.24,0.22,0.185),mix(vec3(0.05,0.035,0.02)+vec3(1.0,0.7,0.35)*0.34*step(0.5,h1(floor(id/vec2(3.0,2.0)))),vec3(0.80,0.76,0.68)*0.40,L),nr); }
      ro = 0.6; }
    else if(k>8.5){ vec3 q = texture(uSign,vec2(vM.x,vM.z)).rgb; float fl = 0.93+0.07*sin(uTime*31.0+vM.x*40.0)*step(0.97,h1(vec2(floor(uTime*7.0),floor(vM.x*16.0)))); alb = q*0.25; e = q*vC*0.68*fl; ro = 0.35; }
    else { alb = vec3(0.022,0.024,0.030)*(0.7+0.6*n3(vec3(vW.xz*0.3,1.0))); ro = 0.6; }
  }
  vec3 f0 = mix(vec3(0.045),alb,metal), rf = reflect(-v,n); float fr = pow(1.0-max(dot(n,v),0.0),5.0);
  vec3 c = alb*(1.0-metal*0.6)*(vec3(0.16,0.19,0.30)*(0.55+0.45*n.y)+vec3(0.50,0.20,0.14)*max(-n.x,0.0)*0.7+glow*low*(uObj>0.5?1.35:0.85));
  vec3 env = skyc(rf)*(1.0-0.6*ro)+glow*low*0.35*(1.0-ro)*smoothstep(0.35,0.0,abs(rf.y)); c += env*(f0+(max(vec3(1.0-ro),f0)-f0)*fr)*1.5; if(uObj>0.5) c += (skyc(-v)+glow*low*0.25)*pow(1.0-max(dot(n,v),0.0),3.0)*0.8;
  vec3 l = uHeadP-vW; float d2 = dot(l,l), d = sqrt(d2), sp = smoothstep(0.80,0.985,dot(-l/d,uHeadD)); c += (alb*max(dot(n,l/d),0.0)*3.2)*vec3(1.0,0.95,0.86)*sp*22.0/(12.0+d2*0.35);
  l = uBlastP-vW; d2 = dot(l,l); c += alb*max(dot(n,l/sqrt(d2+0.01))*0.8+0.2,0.0)*uBlastC/(1.0+d2*0.012);
  c += e; c += vec3(0.5,0.03,0.02)*uAlarm*alb; float fog = 1.0-exp(-dist*(0.0011+0.0012*exp(-max(vW.y,0.0)/45.0))); vec3 fd = normalize(vec3(-v.x,abs(v.y)*0.35+0.03,-v.z)); c = mix(c,skyc(fd)*0.80+glow*low*0.020,fog); o = vec4(mix(c,vec3(2.2,1.7,1.2),uFlash),1.0);
}`;
const METRO_SKY = COSMOS_HEAD + `in vec2 v; out vec4 o; uniform vec3 uR, uU, uF; uniform vec2 uTan; uniform float uTime;` + COSMOS_GLSL + METRO_GLSL + `
void main(){ vec3 d = normalize(uF+uR*v.x*uTan.x+uU*v.y*uTan.y); d.y = abs(d.y); vec3 c = skyc(d); float h = d.y;
  vec2 g = d.xz/(h+0.6)*70.0; vec2 id = floor(g); float r = h1(id); c += vec3(0.7,0.8,1.0)*step(0.985,r)*exp(-dot(fract(g)-0.5,fract(g)-0.5)*70.0)*smoothstep(0.25,0.6,h)*0.7;
  vec3 m = normalize(vec3(-0.80,0.36,-0.34)); float b = dot(d,m), q = sqrt(max(1.0-b*b,0.0)), R = 0.125; if(b>0.0&&q<R+0.002){ vec3 N = normalize(d*(b-sqrt(max(R*R-q*q,0.0)))-m); float li = max(dot(N,normalize(vec3(0.55,0.15,0.75))),0.0), t = fbm(N*3.0+5.0); c = mix(c,mix(c,vec3(0.62,0.40,0.36)*(0.5+t),0.75)*(0.12+li),smoothstep(R+0.002,R-0.002,q)); } c += vec3(0.30,0.12,0.10)*exp(-max(q-R,0.0)*14.0)*step(0.0,b)*0.22;
  if(h>0.015){ vec2 p = d.xz/(h+0.10); float k = fbm(vec3(p*0.9+uTime*0.006,2.0)), k2 = fbm(vec3(p*0.9+vec2(0.12,0.0)+uTime*0.006,2.0)); float a = smoothstep(0.46,0.74,k)*smoothstep(0.015,0.16,h); float w = 0.5-0.5*d.x/max(length(d.xz),0.001); c = mix(c,mix(vec3(0.020,0.026,0.050),vec3(0.17,0.055,0.065),w)*(0.7+max(k-k2,0.0)*7.0),a*0.85); }
  o = vec4(c,1.0); }`;

const Metro = {
  ready: false, items: [],
  // ---- 道 ----
  pl: null, D: null, P: null,
  // 街を選ぶ。前の街の形は捨てる
  use(pl) { if (this.pl === pl) return; this.pl = pl; this.P = null; this.guard = pl.rail || -9999; this.tips = null; this.twins = null; this.D = placeData(pl); this.free(); this.path(); },
  free() { const gl = Render.gl; for (const p of this.parts || []) { gl.deleteVertexArray(p.vao); gl.deleteBuffer(p.b); } this.parts = null; },
  path() {
    if (!this.pl) return this.use(PLACES[0]); if (this.P) return; const D = this.D, n = D.path.length / 2, P = this.P = Array.from({ length: n }, (_, i) => [D.path[i * 2], -D.path[i * 2 + 1]]); this.len = (n - 1) * METRO.step; const H = this.Y = []; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], y = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); H.push(i ? H[i - 1] + wrap(y - H[i - 1]) : y); } this.K = H.map((_, i) => (H[Math.min(n - 1, i + 1)] - H[Math.max(0, i - 1)]) / (METRO.step * (i && i < n - 1 ? 2 : 1)));
  },
  mix(A, s) { const k = clamp(s / METRO.step, 0, A.length - 1.001), i = Math.floor(k); return lerp(A[i], A[i + 1], k - i); },
  // 道のり s の所。p 場所、yaw 向き、k 曲がり（左が正）、L と R 左右の道幅
  frame(s) { const e = Math.max(0, s - this.len), k = clamp(s / METRO.step, 0, this.P.length - 1.001), i = Math.floor(k), t = k - i, a = this.P[i], b = this.P[i + 1], yaw = this.mix(this.Y, s), f = [-Math.sin(yaw), 0, -Math.cos(yaw)]; return { p: [lerp(a[0], b[0], t) + f[0] * e, 0, lerp(a[1], b[1], t) + f[2] * e], yaw, k: e ? 0 : this.mix(this.K, s), f, r: [Math.cos(yaw), 0, -Math.sin(yaw)], L: this.mix(this.D.L, s), R: this.mix(this.D.R, s) }; },
  at(s, u = 0, y = 0) { const g = this.frame(s); return [g.p[0] + g.r[0] * u, y, g.p[2] + g.r[2] * u]; },
  // 場所 p の道のりと横のずれ。hint は、だいたいの道のり
  locate(p, hint) { let b = 0, m = 1e9; const h = Math.round(hint / METRO.step); for (let i = Math.max(0, h - 26); i <= Math.min(this.P.length - 1, h + 26); i++) { const q = this.P[i], l = (p[0] - q[0]) ** 2 + (p[2] - q[1]) ** 2; if (l < m) { m = l; b = i; } } const y = this.Y[b], x = p[0] - this.P[b][0], z = p[2] - this.P[b][1]; return { s: b * METRO.step - x * Math.sin(y) - z * Math.cos(y), u: x * Math.cos(y) - z * Math.sin(y) }; },

  // ---- 街を組み立てる。一度だけ ----
  build() {
    this.path(); const R = makeRng(1603), T = new Map(), box = (e, n) => { const k = Math.floor(e / METRO.cell) + ',' + Math.floor(n / METRO.cell); let b = T.get(k); if (!b) T.set(k, b = []); return b; }, lights = [], C = [[1, 0.16, 0.42], [0.14, 0.62, 1], [1, 0.52, 0.14], [0.25, 1, 0.55], [0.70, 0.30, 1], [1, 0.86, 0.55]], pick = () => C[Math.floor(R() * C.length)];
    const v = (O, p, n, c, m) => O.push(...p, ...n, ...c, ...m), quad = (O, a, b, y0, y1, nr, c, M) => { const p = [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y0, a[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], q = [0, 1, 1, 0, 1, 0], h = [0, 0, 1, 0, 1, 1]; p.forEach((x, i) => v(O, x, nr, c, M(q[i], h[i]))); };
    const area = (f) => f.reduce((s, a, i) => { const b = f[(i + 1) % f.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
    const roof = (O, f, y, c, m) => { const L = f.map((_, i) => i), cr = (a, b, d) => (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); let n = 0; while (L.length > 2 && n++ < 400) { let cut = false; for (let i = 0; i < L.length; i++) { const a = f[L[(i + L.length - 1) % L.length]], b = f[L[i]], d = f[L[(i + 1) % L.length]]; if (cr(a, b, d) <= 0 || L.some((j) => { const p = f[j]; return p !== a && p !== b && p !== d && cr(a, b, p) >= 0 && cr(b, d, p) >= 0 && cr(d, a, p) >= 0; })) continue; for (const p of [a, b, d]) v(O, [p[0], y, p[1]], [0, 1, 0], c, m); L.splice(i, 1); cut = true; break; } if (!cut) break; } };
    const slab = (O, p, r, a, h, b, c, m) => { const f = [-r[1], r[0]], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, k]) => [p[0] + r[0] * a * i + f[0] * b * k, p[2] + r[1] * a * i + f[1] * b * k]); if (area(q) < 0) q.reverse(); q.forEach((x, i) => { const y = q[(i + 1) % 4], l = Math.hypot(y[0] - x[0], y[1] - x[1]) || 1; quad(O, x, y, p[1] - h, p[1] + h, [(y[1] - x[1]) / l, 0, -(y[0] - x[0]) / l], c, () => m); }); for (const [y, n] of [[p[1] + h, 1], [p[1] - h, -1]]) for (const i of [0, 1, 2, 0, 2, 3]) v(O, [q[i][0], y, q[i][1]], [0, n, 0], c, m); };
    const DARK = [0.055, 0.060, 0.072], PLAIN = [0, 0, 0], lamp = (k) => [k, 4, 0];
    // 壁を立てる。y0 から y1 まで
    const walls = (f, y0, y1, seed, hot, H = y1) => { const O = box(f[0][0], f[0][1]); let u = seed * 50; f.forEach((a, i) => { const b = f[(i + 1) % f.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) return; quad(O, a, b, y0, y1, [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l], [seed, 0, hot], (q) => [u + q * l, 1, H]); u += l; }); roof(O, f, y1, DARK, PLAIN); };
    const small = (f, k) => { const c = [0, 1].map((j) => f.reduce((s, p) => s + p[j], 0) / f.length); return f.map((p) => p.map((x, j) => c[j] + (x - c[j]) * k)); };
    const E = this.edges = [];
    const pl = this.pl; for (const [h, f] of this.D.list()) {
      if (area(f) < 0) f.reverse(); const c = [0, 1].map((j) => f.reduce((s, p) => s + p[j], 0) / f.length), seed = R(), O = box(...f[0]), g = this.locate([c[0], 0, c[1]], 0), A = area(f);
      let d = 1e9, bs = 0; for (let i = 0; i < this.P.length; i += 2) { const l = Math.min(...f.map((p) => Math.hypot(p[0] - this.P[i][0], p[1] - this.P[i][1]))); if (l < d) { d = l; bs = i; } } const hot = d < 40 ? 1 : 0;
      walls(f, 0, h, seed, hot);
      // 作りかえ：上へ建て増し、先の塔、屋上の機械
      let top = h, F = f; if (h > 14 && h < 75 && A > 130 && R() < 0.34) { F = small(f, 0.66); top = h + 9 + R() * (14 + h * 0.5); walls(F, h, top, R(), 0); } if (h > 95) { F = small(f, 0.62); top = h + 8 + R() * 16; walls(F, h, top, seed, 0); const w = [1, 0]; slab(O, [c[0], top + 14, c[1]], w, 0.6, 14, 0.6, DARK, PLAIN); (this.tips = this.tips || []).push([c[0], top + 28.5, c[1]]); }
      if (d < 130 && A > 60) for (let i = 0; i < 2; i++) { const p = F[Math.floor(R() * F.length)], z = [lerp(p[0], c[0], 0.45), top + 0.8, lerp(p[1], c[1], 0.45)]; slab(O, z, [1, 0], 0.8 + R() * 1.4, 0.8 + R() * 0.8, 0.8 + R() * 1.4, [0.09, 0.09, 0.10], PLAIN); }
      if (d < 45) f.forEach((a, i) => E.push([a, f[(i + 1) % f.length], bs, h, O, seed]));
    }
    // 看板、店先、信号、街路樹（js/street.js）
    Street.dress(this, { box, v, quad, slab, roof, area, R, lights, E }, pl);
    // 街灯。道の両わきに、25m おき
    for (let s = 20; s < this.len; s += 25) for (const e of [-1, 1]) { const g = this.frame(s + (e > 0 ? 12 : 0)), u = e * ((e > 0 ? g.R : g.L) - 0.7), q = [g.p[0] + g.r[0] * u, g.p[2] + g.r[2] * u], O = box(...q), r = [g.r[0], g.r[2]], c = pl.lampc || (s < 430 ? [1, 0.55, 0.30] : [0.60, 0.82, 1]); if (pl.empty && Math.abs(s - 418) < 14 && pl.id === 'asakusa') continue; slab(O, [q[0], 4.4, q[1]], r, 0.09, 4.4, 0.09, DARK, PLAIN); const z = [q[0] - r[0] * e * 1.1, q[1] - r[1] * e * 1.1]; slab(O, [z[0], 8.75, z[1]], r, 1.1, 0.07, 0.12, DARK, PLAIN); slab(O, [z[0] - r[0] * e * 0.5, 8.64, z[1] - r[1] * e * 0.5], r, 0.5, 0.05, 0.16, c, lamp(5)); lights.push([z[0], z[1], c, s < 430 ? 0.8 : 1.35]); }
    // 歌舞伎の通り：道の上に渡した電線と、ちょうちんのような灯り
    if (pl.strings) for (let s = pl.strings[0]; s < pl.strings[1]; s += 21) { const g = this.frame(s), a = this.at(s, -g.L, 10.5), b = this.at(s + 6, g.R, 10.5), O = box(a[0], a[2]), c = pick(); let q = a; for (let i = 1; i <= 8; i++) { const k = i / 8, z = a.map((x, j) => lerp(x, b[j], k) - (j === 1 ? Math.sin(k * Math.PI) * 1.4 : 0)), l = Math.hypot(z[0] - q[0], z[2] - q[2]) || 1; slab(O, [(q[0] + z[0]) / 2, (q[1] + z[1]) / 2, (q[2] + z[2]) / 2], [(z[0] - q[0]) / l, (z[2] - q[2]) / l], l / 2, 0.03 + Math.abs(z[1] - q[1]) / 2, 0.03, [0.02, 0.02, 0.02], PLAIN); if (i < 8) { slab(O, [z[0], z[1] - 0.35, z[2]], [1, 0], 0.17, 0.24, 0.17, c, lamp(3.2)); lights.push([z[0], z[2], c, 0.5]); } q = z; } }
    // 線路の下をくぐる所。鉄橋
    const G = this.guard; if (pl.rail) { const r0 = (s) => { const g = this.frame(s); return [g.r[0], g.r[2]]; }; for (let s = G - 22; s <= G + 22; s += 11) { const p = this.at(s, 0, 10.6), O = box(p[0], p[2]); slab(O, p, r0(s), 34, 1.7, 0.45, [0.10, 0.14, 0.13], PLAIN); for (const e of [-1, 0, 1]) { const g = this.frame(s), u = e < 0 ? -g.L + 1.2 : e > 0 ? g.R - 1.2 : 99; if (e) slab(O, this.at(s, u, 4.5), r0(s), 0.55, 4.5, 0.55, [0.13, 0.12, 0.11], PLAIN); } slab(O, this.at(s, 0, 8.86), r0(s), 9, 0.05, 0.14, [1, 0.78, 0.42], lamp(3)); lights.push([p[0], p[2], [1, 0.70, 0.35], 2.4]); } const p = this.at(G, 0, 12.4); slab(box(p[0], p[2]), p, r0(G), 60, 0.25, 24, [0.08, 0.08, 0.085], PLAIN); }
    // 高層ビルの間に渡した空中通路
    if (pl.id === 'shinjuku') for (const s of [1395, 1610, 1745]) { const g = this.frame(s), p = this.at(s, (g.R - g.L) / 2, 34 + (s % 3) * 5), O = box(p[0], p[2]), r = [g.r[0], g.r[2]]; slab(O, p, r, 42, 2.1, 2.4, DARK, PLAIN); for (const e of [-1, 1]) slab(O, [p[0] + g.f[0] * 2.45 * e, p[1], p[2] + g.f[2] * 2.45 * e], r, 42, 0.8, 0.05, [0.55, 0.80, 1], lamp(1.1)); }
    // 道の面。まわりの明かりを、点ごとに集めておく
    const N = 11, grid = []; for (let i = 0; i < this.P.length; i++) { const s = i * METRO.step, g = this.frame(s), row = []; for (let j = 0; j < N; j++) { const u = !Ways.hole(s) ? lerp(-g.L - 1.5, g.R + 1.5, j / (N - 1)) : j < 5 ? lerp(-g.L - 1.5, -4.45, j / 4) : lerp(4.45, g.R + 1.5, (j - 5) / 5), p = [g.p[0] + g.r[0] * u, g.p[2] + g.r[2] * u]; row.push({ u, s, p, e: 5.6 + Math.max(0, Math.min(u + g.L, g.R - u)) * 0.07, c: [0.03, 0.03, 0.04] }); } grid.push(row); }
    const near = new Map(); for (const L of lights) { const k = Math.floor(L[0] / 24) + ',' + Math.floor(L[1] / 24); near.has(k) ? near.get(k).push(L) : near.set(k, [L]); }
    for (const row of grid) for (const q of row) { const a = Math.floor(q.p[0] / 24), b = Math.floor(q.p[1] / 24); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [x, z, c, w] of near.get((a + i) + ',' + (b + j)) || []) { const d = (x - q.p[0]) ** 2 + (z - q.p[1]) ** 2, k = w / (1 + d * 0.045) * Math.max(0, 1 - d / 576); for (let m = 0; m < 3; m++) q.c[m] += c[m] * k; } const top = Math.max(...q.c); q.c = q.c.map((x) => x / (1 + top * 0.95)); }
    for (let i = 0; i + 1 < grid.length; i++) for (let j = 0; j + 1 < N; j++) { if (j === 4 && Ways.hole((i + 0.5) * METRO.step)) continue; const Z = [grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]], O = box(...Z[0].p); for (const k of [0, 1, 2, 0, 2, 3]) { const q = Z[k]; v(O, [q.p[0], 0.02, q.p[1]], [0, 1, 0], q.c, [q.u, q.e, q.s]); } }
    // 建物のない所は、光の柵でふさぐ
    for (const e of [-1, 1]) { let from = null; for (let i = 0; i + 1 < this.P.length; i++) { const pt = (j) => { const g = this.frame(j * METRO.step); return [g.p[0] + g.r[0] * (e > 0 ? g.R : -g.L), g.p[2] + g.r[2] * (e > 0 ? g.R : -g.L)]; }, a = pt(i), b = pt(i + 1), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], shut = E.some(([p, q, bs]) => { if (Math.abs(bs - i) > 14) return false; const dx = q[0] - p[0], dz = q[1] - p[1], k = clamp(((m[0] - p[0]) * dx + (m[1] - p[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(p[0] + dx * k - m[0], p[1] + dz * k - m[1]) < 2.6; }); if (shut || Math.abs(i * METRO.step - G) < 26) continue; const O = box(...a), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; quad(O, a, b, 0.2, 1.7, [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l], [1, 0, 0], (q) => [i * 5 + q * 5, 5, 0]); if (i % 2 === 0) slab(O, [a[0], 0.9, a[1]], [1, 0], 0.10, 0.9, 0.10, [0.16, 0.05, 0.045], PLAIN); } }
    const O = []; Ways.ground((x, z, w) => { for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) v(O, [x + a * w, -0.05, z + b * w], [0, 1, 0], DARK, [0, 8, 0]); }); T.set('ground', O); return T;
  },
  init() {
    this.path(); if (this.parts) return; const gl = Render.gl, X = Cosmos; X.base(); Street.paint(this.pl); if (!this.ready) { this.prog = Render.program(MODEL_VS, METRO_FS); this.sky = Render.program(FULL_VS, METRO_SKY); this.ready = true; } this.parts = [];
    for (const [k, d] of this.build()) { const vao = gl.createVertexArray(), b = gl.createBuffer(), F = new Float32Array(d); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, F, gl.STATIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12); } gl.bindVertexArray(null); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < F.length; i += 12) for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], F[i + j]); hi[j] = Math.max(hi[j], F[i + j]); } const c = lo.map((x, j) => (x + hi[j]) / 2); this.parts.push({ vao, b, n: F.length / 12, c, r: V.len(minus(hi, c)), all: k === 'ground' }); } this.edges = null;
  },
  put(mesh, p, q, s, o = {}) { this.items.push({ mesh, p, q, s: typeof s === 'number' ? [s, s, s] : s, ...o }); },
  // 描く。o は { head, dir 前照灯, alarm }
  frame3(cam, time, o) {
    const gl = Render.gl, X = Cosmos; this.init(); Render.resize(); const W = Render.canvas.width, H = Render.canvas.height; X.size(W, H, Touch.on ? 0.8e6 : 1.6e6); const w = X.w, h = X.h, asp = w / h, tan = Math.tan(cam.fov / 2), bind = (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); };
    gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clearColor(0, 0, 0, 1);
    const u = this.prog.u, B = X.blast, pass = (vp, eye, c, mirror) => {
      const wide = Math.hypot(tan * asp, 1), high = Math.hypot(tan, 1), seen = (p, r) => { const d = minus(p, eye), z = V.dot(d, c.fwd); return z > -r && Math.abs(V.dot(d, c.right)) < z * tan * asp + r * wide && Math.abs(V.dot(d, c.up)) < z * tan + r * high; };
      const s = this.sky.u; gl.useProgram(this.sky.p); gl.bindVertexArray(Render.empty); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.uniform3fv(s.uR, c.right); gl.uniform3fv(s.uU, c.up); gl.uniform3fv(s.uF, c.fwd); gl.uniform2f(s.uTan, tan * asp, tan); gl.uniform1f(s.uTime, time % 900); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
      gl.useProgram(this.prog.p); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, eye); gl.uniform1f(u.uMirror, mirror); gl.uniform1i(u.uSign, 6); gl.uniform4fv(u.uTone, this.pl.tone); gl.uniform4fv(u.uCross, this.pl.cross); gl.uniform2fv(u.uWide, this.pl.wide); gl.uniform1f(u.uStar, this.pl.star || -9999); bind(6, Street.tex); gl.uniform1f(u.uTime, time % 900); gl.uniform1f(u.uAlarm, o.alarm || 0); gl.uniform3fv(u.uHeadP, o.head); gl.uniform3fv(u.uHeadD, o.dir); gl.uniform3fv(u.uBlastP, B ? B.p : [0, 1e5, 0]); gl.uniform3fv(u.uBlastC, B ? B.c : [0, 0, 0]);
      gl.uniform3f(u.uP, 0, 0, 0); gl.uniform4f(u.uQ, 0, 0, 0, 1); gl.uniform3f(u.uS, 1, 1, 1); gl.uniform1f(u.uObj, 0); gl.uniform1f(u.uFlash, 0); gl.uniform1f(u.uGlow, 1); for (const m of this.parts) { if (mirror && (m.all || V.len(minus(m.c, eye)) > 420 + m.r) || !m.all && !seen(m.c, m.r)) continue; gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); } gl.uniform1f(u.uObj, 1);
      for (const it of this.items) { const r = it.r || Math.max(...it.s) * 4, d = V.len(minus(it.p, eye)); if (d - r > (mirror ? 90 : 700) || !seen(it.p, r)) continue; const m = X.mesh[it.mesh]; gl.uniform3fv(u.uP, it.p); gl.uniform4fv(u.uQ, it.q); gl.uniform3fv(u.uS, it.s); gl.uniform1f(u.uFlash, it.flash || 0); gl.uniform1f(u.uGlow, it.glow ?? 1); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); }
    };
    const proj = M4.perspective(cam.fov, asp, 0.25, METRO.far), vp = M4.mul(proj, M4.view(cam.right, cam.up, cam.fwd, cam.p));
        gl.bindFramebuffer(gl.FRAMEBUFFER, X.ms); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); pass(vp, cam.p, cam, 0); gl.depthMask(false); X.sparks(vp, cam); bind(3, null);
    const L = X.levels; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, X.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, L[0].f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); X.finish(L[0], W, H, time); this.items.length = 0;
  },
};
