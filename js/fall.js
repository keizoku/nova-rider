'use strict';
// 宇宙から惑星へ。敵機を一掃すると、前に見えていた惑星へ機首を向け、火に包まれて大気へ飛びこみ、雲の上（js/skim.js）へ出る
//   宇宙（js/space.js）と惑星は、同じ1つの面。大作戦だけは、章の話に合わせて宇宙で終わる
const FALL = { time: 5.6, turn: 1.1, heat: 2.5, white: 4.7, way: V.norm([0.42, -0.10, -1]), seen: 0.21, end: 1.12, air: { forest: [0.20, 0.42, 0.90], ice: [0.34, 0.58, 0.92], sand: [0.80, 0.46, 0.24] } };
// 重いので、日の当たった表面の絵（ORB_BAKE）を面の初めに1回だけ描き、あとは ORB_FS で玉にはって、ふちの大気だけをつける
// 行く手の惑星。海、大陸、雲、昼と夜、ふちの大気。uO は向きと sin(見かけの半径)、uK は種類（0 森、1 氷、2 砂漠）
const ORB_BAKE = COSMOS_HEAD + `in vec2 v; out vec4 o; uniform vec3 uX, uY, uZ, uSun; uniform float uK; const float uTime = 0.0;` + COSMOS_GLSL + `
float fb(vec3 p, int m){ float a = 0.5, s = 0.0; for(int i=0;i<m;i++){ s += a*n3(p); p = p*2.03+vec3(17.1,9.2,5.7); a *= 0.52; } return s; }
float hgt(vec3 q){ return fb(q*2.1+vec3(uK*7.0)+0.35*vec3(n3(q*3.0),n3(q*3.0+9.0),n3(q*3.0+21.0)),8); }
void main(){
  float rr = dot(v,v); vec2 w2 = rr>0.998 ? v*sqrt(0.998/rr) : v; vec3 n = normalize(uX*w2.x+uY*w2.y+uZ*sqrt(1.0-dot(w2,w2))), d = -uZ; float a = 0.6, ca = cos(a), sa = sin(a); vec3 q = vec3(ca*n.x+sa*n.z,n.y,ca*n.z-sa*n.x);
  float e = 0.006, H = hgt(q), nl0 = dot(n,uSun); vec3 tx = normalize(cross(vec3(0,1,0.01),n)), ty = cross(n,tx), qx = vec3(ca*tx.x+sa*tx.z,tx.y,ca*tx.z-sa*tx.x), qy = vec3(ca*ty.x+sa*ty.z,ty.y,ca*ty.z-sa*ty.x);
  float Hx = hgt(normalize(q+qx*e)), Hy = hgt(normalize(q+qy*e)), sea = uK<0.5 ? 0.50 : uK<1.5 ? 0.40 : 0.0, la = abs(q.y), wet = 1.0-smoothstep(sea-0.004,sea+0.004,H); float up = (H-sea)*5.0, m1 = n3(q*9.0), m2 = fb(q*26.0,4); vec3 c;
  if(uK<0.5){ c = mix(vec3(0.030,0.075,0.022),vec3(0.115,0.120,0.050),smoothstep(0.35,0.75,m1*0.6+up*0.5)); c = mix(c,vec3(0.17,0.145,0.11),smoothstep(0.7,1.2,up+m2*0.4)); c = mix(c,vec3(0.72),smoothstep(0.80,0.92,la+(H-0.5)*0.5)); c *= 0.75+m2*0.5; vec3 w = mix(vec3(0.006,0.028,0.075),vec3(0.018,0.10,0.13),smoothstep(sea-0.055,sea,H)); c = mix(c,mix(w,vec3(0.65),smoothstep(0.86,0.93,la+(m1-0.5)*0.12)),wet); }
  else if(uK<1.5){ float cr = 1.0-smoothstep(0.0,0.035,abs(fb(q*4.6+3.0,5)-0.49)); c = mix(vec3(0.42,0.52,0.62),vec3(0.74,0.79,0.84),smoothstep(0.30,0.65,m2*0.6+up*0.3)); c = mix(c,vec3(0.10,0.24,0.36),cr*0.65); c = mix(c,vec3(0.030,0.10,0.17),wet*0.9); }
  else { float du = 0.5+0.5*sin(q.y*70.0+fb(q*5.0,4)*26.0); c = mix(vec3(0.42,0.21,0.095),vec3(0.62,0.38,0.19),smoothstep(0.32,0.66,H+m2*0.12)); c = mix(c,vec3(0.21,0.090,0.050),smoothstep(0.50,0.62,fb(q*vec3(2.0,5.0,2.0)+11.0,6))*0.8); c *= 0.86+0.18*du*smoothstep(0.35,0.55,H); float cy = 1.0-smoothstep(0.0,0.012,abs(fb(q*3.1+30.0,5)-0.50)); c = mix(c,vec3(0.12,0.055,0.035),cy*0.6); wet = 0.0; }
  vec3 nn = normalize(n-(tx*(Hx-H)+ty*(Hy-H))/e*0.055*(1.0-wet));
  vec3 qc = q+0.10*vec3(n3(q*2.5+uTime*0.01),n3(q*2.5+5.0),n3(q*2.5+13.0)); float cl = fb(qc*vec3(2.4,4.2,2.4)+vec3(uTime*0.006,3.0,uK*5.0),8), C = smoothstep(uK<0.5?0.50:uK<1.5?0.54:0.60,uK<1.5?0.72:0.86,cl), sh = smoothstep(0.50,0.72,fb(normalize(qc+0.012*vec3(ca*uSun.x+sa*uSun.z,uSun.y,ca*uSun.z-sa*uSun.x))*vec3(2.4,4.2,2.4)+vec3(uTime*0.006,3.0,uK*5.0),6));
  float day = smoothstep(-0.10,0.22,nl0), nl = max(dot(nn,uSun),0.0)*day; vec3 sunc = mix(vec3(2.6,1.15,0.55),vec3(2.9,2.75,2.5),smoothstep(0.0,0.35,nl0)), L = c*nl*sunc*(1.0-sh*0.45*(uK<1.5?1.0:0.3));
  vec3 hv = normalize(uSun-d); L += wet*pow(max(dot(n,hv),0.0),180.0)*vec3(1.6,1.35,1.0)*(1.0-C)*day; L = mix(L,(uK<1.5?vec3(0.78):vec3(0.62,0.44,0.28))*max(nl0*0.85+0.08,0.0)*day*sunc,C*(uK<1.5?0.92:0.6));
  o = vec4(sqrt(clamp((L+c*0.006)/3.2,0.0,1.0)),1.0); }`;
const ORB_FS = COSMOS_HEAD + `in vec2 v; out vec4 o; uniform vec3 uR, uU, uF, uSun, uAir, uX, uY; uniform vec4 uO; uniform vec2 uTan; uniform float uPx; uniform sampler2D uT;
void main(){
  vec3 d = normalize(uF+uR*v.x*uTan.x+uU*v.y*uTan.y), z = uO.xyz; float R = uO.w, b = dot(d,z), h = b>0.0 ? sqrt(max(1.0-b*b,0.0)) : 2.0, t = b-sqrt(max(R*R-h*h,0.0)); vec3 n = normalize(d*t-z);
  vec3 L = textureGrad(uT,vec2(dot(n,uX),dot(n,uY))*0.5+0.5,vec2(uPx/R*0.5,0.0),vec2(0.0,uPx/R*0.5)).rgb; if(h>=1.5){ o = vec4(0.0); return; }
  float edge = 1.0-smoothstep(R-uPx,R+uPx,h), dayR = smoothstep(-0.35,0.65,dot(normalize(d-z*b+1e-5),uSun)*0.75+dot(-z,uSun)*0.6), out1 = exp(-max(h-R,0.0)/(R*0.028)), out2 = exp(-max(h-R,0.0)/(R*0.11)); vec3 halo = uAir*(out1*0.55+out2*0.12)*dayR;
  float nl = dot(n,uSun), rim = pow(1.0-max(dot(n,-d),0.0),3.0); L = L*L*3.2; L = mix(L,uAir*(0.10+0.95*max(nl+0.12,0.0)),clamp(0.10+rim*0.85,0.0,0.95)*smoothstep(-0.25,0.2,nl))+uAir*0.004;
  o = vec4(mix(halo,L,edge),max(edge,out1*0.35*dayR)); }`;
const Fall = {
  __proto__: Space,
  words: { jump: '先へ', eye: '操縦席', arrive: '' }, foes: [], fade: 0,
  get cockpit() { return Space.cockpit; }, set cockpit(v) { Space.cockpit = v; },
  looping: () => false,
  get on() { return Game.mode !== 'op' && Game.mode !== 'sol'; },
  // 惑星。戦っている間も、行く手に見えている。size は、見かけの半径（ラジアン）
  globe(size) { Cosmos.orb = { dir: FALL.way, r: Math.sin(size), k: this.bake(Skim.world()) }; },
  axes() { const z = FALL.way.map((x) => -x), x = V.norm(V.cross([0, 1, 0], z)); return [x, V.cross(z, x), z]; },
  bake(k) {
    const gl = Render.gl; if (this.made === k || !gl) return k; const p = this.maker || (this.maker = Render.program(FULL_VS, ORB_BAKE)), u = p.u, N = Touch.on ? 1024 : 2048, [x, y, z] = this.axes(), T = this.tex || (this.tex = gl.createTexture()), F = this.fbo || (this.fbo = gl.createFramebuffer());
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, T); if (this.made === undefined) { gl.texStorage2D(gl.TEXTURE_2D, Math.log2(N) + 1, gl.RGBA8, N, N); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); this.size = N; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, F); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T, 0); gl.viewport(0, 0, this.size, this.size); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(p.p); gl.bindVertexArray(Render.empty); gl.uniform3fv(u.uX, x); gl.uniform3fv(u.uY, y); gl.uniform3fv(u.uZ, z); gl.uniform3fv(u.uSun, SUN); gl.uniform1f(u.uK, LANDS[k].mode); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0); return this.made = k;
  },
  paint(b, cam, asp, tan, h) {
    const gl = Render.gl, p = this.prog || (this.prog = Render.program(FULL_VS, ORB_FS)), u = p.u, [x, y] = this.axes(); gl.useProgram(p.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(u.uT, 3); gl.activeTexture(gl.TEXTURE0);
    gl.uniform3fv(u.uR, cam.right); gl.uniform3fv(u.uU, cam.up); gl.uniform3fv(u.uF, cam.fwd); gl.uniform3fv(u.uX, x); gl.uniform3fv(u.uY, y); gl.uniform3fv(u.uSun, SUN); gl.uniform3fv(u.uAir, FALL.air[b.k]); gl.uniform4f(u.uO, ...b.dir, b.r); gl.uniform2f(u.uTan, tan * asp, tan); gl.uniform1f(u.uPx, 2 * tan / h); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
  },
  begin() {
    const S = Space, P = Player, keep = {}; for (const k of ['yaw', 'pitch', 'roll', 'speed', 'energy', 'cam', 'dust']) keep[k] = S[k];
    Object.assign(this, keep, { rocks: S.rocks.filter((r) => !r.gone), foes: [], bolts: [], bits: [], booms: [], queue: [], left: 0, total: 0, target: null, tail: null, six: null, clear: 0, spin: 0, loopT: -9, burst: 0, cool: 9, t: 0, fade: 0, tip: 0, lit: false }); P.v = this.dir().map((x) => x * this.speed);
    Game.locked = null; Game._guide = ''; Game.scene = this; labels(); Sound.charge();
  },
  update(dt) {
    const G = Game, P = Player, F = FALL; dt = Math.min(dt, 0.1); G.time += dt; this.t += dt; G.stop = 0; const t = this.t;
    if (input.jumpPressed && t > 0.4) this.t = Math.max(t, F.white); input.jumpPressed = input.dashPressed = false;      // 先へ
    const yaw = Math.atan2(-F.way[0], -F.way[2]), pitch = Math.asin(F.way[1]), e = wrap(yaw - this.yaw), was = this.yaw; this.yaw += e * (1 - Math.exp(-3.2 * dt)); this.pitch = damp(this.pitch, pitch, 3.2, dt); P.yaw = this.yaw; P.pitch = this.pitch; this.roll = damp(this.roll, clamp((this.yaw - was) / dt * 0.7, -0.9, 0.9), 4, dt);
    const h = clamp((t - F.heat) / (F.white - F.heat), 0, 1); this.fast = t > F.turn; this.speed = damp(this.speed, t > F.turn ? 260 : 80, 2, dt); const f = this.dir(); P.v = f.map((x) => x * this.speed); for (let i = 0; i < 3; i++) P.p[i] += P.v[i] * dt;
    this.rocks = this.rocks.filter((r) => { const w = minus(r.p, P.p), a = V.dot(w, f); return a < 0 || a > 900 || V.len(plus(w, f, -a)) > r.r * 1.5 + 14; });      // 行く手の小惑星はどける
    if (t > F.heat && !this.lit) { this.lit = true; G.sfx('大気に突入!!', 1.5); Sound.burst(0.9, 160, 2400, 2.8, 'lowpass'); Sound.tone(0.3, 60, 34, 2.8, 'sawtooth'); }
    G.shake = Math.max(0, G.shake - dt * 1.2); if (h > 0) G.shake = Math.max(G.shake, 0.18 + h * 0.4); Sound.update(this.speed * 0.3, 0); this.fade = Land.soft(F.white - 0.5, F.time - 0.1, this.t);
    if (this.t >= F.time) { G.landed = G.stage; Warp.white = 1; this.fade = 0; G.enter(true); G.banner(LANDS[Skim.planet].name, '谷を抜け、敵の基地をたたけ'); }
  },
  around(t, eye) {
    const F = FALL, k = this.t / F.time, P = Player, h = clamp((this.t - F.heat) / (F.white - F.heat), 0, 1); this.globe(lerp(F.seen, F.end, Math.pow(clamp(k, 0, 1), 2.4))); Space.around.call(this, t, eye); if (!h) return;
    // 機首から後ろへ流れる火
    const f = this.dir(), r = [Math.cos(this.yaw), 0, -Math.sin(this.yaw)], u = V.cross(r, f), n = Touch.on ? 34 : 54;
    Cosmos.light(plus(P.p, f, 5), 5 + h * 5, [2.6, 0.9, 0.25].map((x) => x * h));
    for (let i = 0; i < n; i++) { const q = (x) => ((Math.sin(i * 12.99 + x * 78.2) * 43758.5) % 1 + 1) % 1, a = (t * (2.2 + q(1)) + q(2)) % 1, b = q(3) * 6.283, w = (0.6 + a * 5.5) * (0.7 + q(4) * 0.6), p = plus(plus(plus(P.p, f, 8 - a * 26), r, Math.cos(b) * w), u, Math.sin(b) * w), c = h * (1 - a) * (1 - a); Cosmos.light(p, 0.10 + a * 0.25, [7 * c, 2.4 * c * (1 - a * 0.5), 0.6 * c], 0, f.map((x) => x * (2 + a * 4))); }
  },
  count: () => '',
  gauge() { return clamp(this.t / FALL.time, 0, 1); },
  tips() { return Touch.on ? '<b>惑星へ降下</b>「先へ」ですぐに降りる' : '<b>惑星へ降下</b>スペースですぐに降りる'; },
  hud(fov) { Space.hud.call(this, fov); $('reticle').style.opacity = 0; },
};
{ const S0 = { around: Space.around }; Object.assign(Space, {
  around(t, eye) { if (this === Space && Game.scene === Space && Fall.on) Fall.globe(FALL.seen); S0.around.call(this, t, eye); },
}); }
