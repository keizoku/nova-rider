'use strict';
// 森の質感。樹皮、落ち葉の積もった地面、苔を、始まる時に1度だけ細かく描いて、絵として取っておく。
//   C は色（a は高さ）、N は表面の向き（xy）と、くぼみの暗さ（z）。どちらもくり返して並べられる
const WOODS_GLSL = COSMOS_HEAD + `in vec2 v; out vec4 o; uniform int uKind;
vec2 h22(vec2 p){ vec3 a = fract(vec3(p.xyx)*vec3(0.1031,0.1030,0.0973)); a += dot(a,a.yzx+33.33); return fract((a.xx+a.yz)*a.zy); }
float pn(vec2 p, vec2 w){ vec2 i = floor(p), f = p-i; f = f*f*(3.0-2.0*f); return mix(mix(h22(mod(i,w)).x,h22(mod(i+vec2(1,0),w)).x,f.x),mix(h22(mod(i+vec2(0,1),w)).x,h22(mod(i+vec2(1,1),w)).x,f.x),f.y); }
float pf(vec2 u, vec2 w){ float s = 0.0, a = 0.5; for(int i=0;i<5;i++){ s += a*pn(u*w+float(i)*0.37,w); w *= 2.0; a *= 0.5; } return s/0.97; }
// 散らばった細長い物（針葉、小枝、葉）。いちばん上の1つを残す
void strew(vec2 u, float n, float len, float wid, float leaf, float seed, vec3 ca, vec3 cb, float lift, float some, inout float h, inout vec3 c){
  vec2 g = u*n, id = floor(g); for(int x=-1;x<2;x++) for(int y=-1;y<2;y++){ vec2 q = id+vec2(x,y), k = mod(q,vec2(n))+seed*17.0, r = h22(k), e = h22(k+91.7); if(e.y>some) continue; vec2 d = g-q-0.15-r*0.7; float a = e.x*6.2832, cs = cos(a), sn = sin(a); d = vec2(cs*d.x+sn*d.y,cs*d.y-sn*d.x); float l = len*(0.6+0.4*r.y); d.y += d.x*d.x*(r.x-0.5)*0.7; float t = d.x/l; if(abs(t)>1.0) continue;
    float w = wid*(leaf>0.5?pow(max(1.0-t*t,0.0),0.75)*(1.0-0.25*t):1.0-0.45*max(t,0.0)), s = d.y/w; if(abs(s)>1.0) continue; float z = lift*(leaf>0.5?0.75+0.25*abs(s)-0.35*smoothstep(0.10,0.0,abs(s)):sqrt(1.0-s*s))+0.55+0.30*h22(k+7.0).x; if(z>h){ h = z; c = mix(ca,cb,h22(k+31.0).y)*(leaf>0.5?0.75+0.35*abs(s)+0.25*pn(d*14.0,vec2(256.0)):0.7+0.4*sqrt(1.0-s*s)); } } }
void main(){ vec2 u = v*0.5+0.5; float h; vec3 c;
  if(uKind==0){      // 樹皮。縦に長く裂けて、編んだように重なる
    float w = pf(u,vec2(3,2))-0.5, w2 = pf(u+0.31,vec2(7,5))-0.5; vec2 q = u+vec2(w*0.10+w2*0.035,0.0);
    float a = abs(pn(q*vec2(9,3),vec2(9,3))-0.5)*2.0, b = abs(pn(q*vec2(15,5)+0.4,vec2(15,5))-0.5)*2.0, d = abs(pn(q*vec2(34,11)+0.7,vec2(34,11))-0.5)*2.0;
    float plate = smoothstep(0.02,0.42,a)*0.55+smoothstep(0.0,0.40,b)*0.30+smoothstep(0.0,0.5,d)*0.15, fib = pf(q+w2*0.02,vec2(70,5)), gr = pf(u,vec2(48,64)); float cr = smoothstep(0.0,0.10,abs(pn(u*vec2(12,36)+w*3.0,vec2(12,36))-0.5));
    h = plate*0.78+fib*0.20*plate+gr*0.06-0.07*(1.0-cr)*plate; c = mix(vec3(0.026,0.016,0.011),vec3(0.150,0.082,0.050),smoothstep(0.10,0.52,h)); c = mix(c,vec3(0.245,0.185,0.140),smoothstep(0.50,0.86,h)*(0.45+0.55*pf(u+0.7,vec2(5,4)))); c *= 0.62+0.72*fib;
    float li = smoothstep(0.60,0.70,pf(u+0.13,vec2(9,18)))*smoothstep(0.4,0.65,h); c = mix(c,vec3(0.235,0.255,0.205)*(0.7+0.6*gr),li*0.55);
  } else if(uKind==1){      // 土の上に、針葉、枯れ葉、小枝
    float f = pf(u,vec2(6)), g = pf(u+0.4,vec2(40)); h = f*0.30+g*0.22; c = mix(vec3(0.022,0.014,0.009),vec3(0.078,0.048,0.029),g*0.7+f*0.3);
    for(int i=0;i<7;i++){ float s = float(i); strew(u+s*0.137,46.0+s*7.0,0.92,0.050,0.0,s+1.0,vec3(0.085,0.047,0.024),vec3(0.255,0.150,0.070),0.10,0.95,h,c); }
    for(int i=0;i<3;i++){ float s = float(i); strew(u+s*0.21,13.0+s*4.0,0.60,0.21,1.0,s+11.0,vec3(0.095,0.050,0.024),vec3(0.285,0.165,0.070),0.16,0.42,h,c); }
    strew(u+0.77,17.0,0.42,0.17,1.0,19.0,vec3(0.095,0.120,0.030),vec3(0.21,0.18,0.05),0.15,0.13,h,c);
    for(int i=0;i<2;i++){ float s = float(i); strew(u+s*0.33,5.0+s*4.0,0.98,0.022+s*0.008,0.0,s+21.0,vec3(0.075,0.055,0.040),vec3(0.20,0.165,0.13),0.34,0.55,h,c); }
    for(int i=0;i<2;i++){ float s = float(i); strew(u+0.5+s*0.137,60.0+s*7.0,0.92,0.055,0.0,s+31.0,vec3(0.12,0.068,0.034),vec3(0.30,0.18,0.085),0.32,0.35,h,c); }
    c *= 0.72+0.55*f; h = clamp(h*0.80,0.0,1.0);
  } else {      // 苔。細かな房が、ふくらんで重なる
    float f = pf(u,vec2(5)), best = 0.0, id = 0.0; for(int l=0;l<3;l++){ float n = 38.0+float(l)*21.0; vec2 g = u*n+float(l)*0.33, i = floor(g); for(int x=-1;x<2;x++) for(int y=-1;y<2;y++){ vec2 q = i+vec2(x,y), k = mod(q,vec2(n))+float(l)*51.0, r = h22(k), d = g-q-r; float a = atan(d.y,d.x), e = length(d)*(1.25+0.38*cos(a*6.0+r.x*20.0)), z = (1.0-e)*(0.75+0.25*r.y)-float(l)*0.06; if(z>best){ best = z; id = r.x; } } }
    h = clamp(f*0.55+best*0.48,0.0,1.0); c = mix(vec3(0.012,0.022,0.006),mix(vec3(0.070,0.115,0.020),vec3(0.150,0.180,0.036),id*0.6+f*0.4),smoothstep(0.15,0.95,best+f*0.25)); c = mix(c,vec3(0.13,0.085,0.035),smoothstep(0.62,0.76,pf(u+0.6,vec2(11)))*0.6);
  }
  o = vec4(sqrt(max(c,0.0)),h); }`;
const WOODS_N = COSMOS_HEAD + `in vec2 v; out vec4 o; uniform sampler2D uT; uniform vec2 uK; void main(){ vec2 u = v*0.5+0.5, e = 1.0/vec2(textureSize(uT,0)); float c = texture(uT,u).a, x = texture(uT,u+vec2(e.x,0)).a-texture(uT,u-vec2(e.x,0)).a, y = texture(uT,u+vec2(0,e.y)).a-texture(uT,u-vec2(0,e.y)).a; float ao = 1.0+(c-textureLod(uT,u,3.0).a)*1.5+(c-textureLod(uT,u,5.0).a)*1.6; o = vec4(clamp(-vec2(x,y)*uK*0.5+0.5,0.0,1.0),clamp(ao*0.72,0.08,1.0),1.0); }`;
const Woods = {
  // それぞれ [色の絵, 向きの絵] を返す
  bake() {
    const gl = Render.gl, A = Render.program(FULL_VS, WOODS_GLSL), B = Render.program(FULL_VS, WOODS_N), fb = gl.createFramebuffer(), N = 1024, ani = gl.getExtension('EXT_texture_filter_anisotropic'), out = [];
    const make = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA8, N, N); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (ani) gl.texParameterf(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, Touch.on ? 4 : 8); return t; };
    const paint = (t) => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(Render.empty); gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, N, N);
    for (const [kind, x, y] of [[0, 9, 6], [1, 6, 6], [2, 7, 7]]) {
      const c = make(), n = make(); gl.bindTexture(gl.TEXTURE_2D, null); gl.useProgram(A.p); gl.uniform1i(A.u.uKind, kind); paint(c); gl.bindTexture(gl.TEXTURE_2D, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.useProgram(B.p); gl.uniform1i(B.u.uT, 0); gl.uniform2f(B.u.uK, x, y); paint(n); gl.bindTexture(gl.TEXTURE_2D, n); gl.generateMipmap(gl.TEXTURE_2D); out.push(c, n);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.enable(gl.DEPTH_TEST); return out;
  },
  // 見上げた時の、重なった枝葉。空を隠し、木漏れ日の形も決める
  canopy(twig) {
    const N = 1024, c = document.createElement('canvas'), x = c.getContext('2d'), R = makeRng(12); c.width = c.height = N;
    const wrap = (px, py, r, fn) => { for (const a of [-N, 0, N]) for (const b of [-N, 0, N]) if (px + a > -r && px + a < N + r && py + b > -r && py + b < N + r) { x.save(); x.translate(px + a, py + b); fn(); x.restore(); } };
    for (let k = 0; k < 15; k++) { const px = R() * N, py = R() * N, n = 9 + R() * 5 | 0, s = 150 + R() * 130; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + R() * 0.5, l = s * (0.8 + R() * 0.5); wrap(px, py, l * 1.3, () => { x.rotate(a); x.drawImage(twig, -l * 0.27, 0, l * 0.54, l); }); } }
    for (let k = 0; k < 120; k++) { const l = 60 + R() * 110, a = R() * 6.28; wrap(R() * N, R() * N, l * 1.2, () => { x.rotate(a); x.drawImage(twig, -l * 0.27, 0, l * 0.54, l); }); }
    return c;
  },
};
