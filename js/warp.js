'use strict';
// ハイパー空間への跳躍。宇宙か要塞へ向かう時に、面と面のあいだへ入る。
//   charge（星がのび始める）→ 跳ぶ → tunnel（光のトンネル）→ 抜けると、次の場所の目の前
// 映像は Cosmos.warp = { k: 星ののび, tunnel: トンネルの濃さ, a: 進む向き } を置くと、空の上に重なる
const WARP = { charge: 1.7, tunnel: 3.1, out: 0.9 };

const WARP_FS = COSMOS_HEAD + `in vec2 v; out vec4 o; uniform vec3 uR, uU, uF, uA, uX, uY; uniform vec2 uTan; uniform float uTime, uK, uT;` + COSMOS_GLSL + `
void main(){
  vec3 d = normalize(uF+uR*v.x*uTan.x+uU*v.y*uTan.y); float c = dot(d,uA), x = dot(d,uX), y = dot(d,uY), r = max(length(vec2(x,y)),1e-4), an = atan(y,x)/6.28318+0.5, th = atan(r,c), z = c/r; vec2 e = vec2(x,y)/r;
  vec3 s = vec3(0.0);
  for(int i=0;i<4;i++){                                      // のびる星
    float N = i==0?70.0:i==1?150.0:i==2?270.0:430.0, id = floor(an*N), h = h1(vec2(id,float(i)*7.3+1.0)), m = h1(vec2(id,float(i)*3.1+9.0)), at = 0.03+h*h*1.5, end = at+uK*uK*(0.12+at*1.7), w = abs(fract(an*N)-0.5)*6.28318/N*sin(th);
    float line = exp(-w*w/(0.0000022*(1.0+m*2.0)))*smoothstep(at,at+0.01+0.3*(end-at),th)*smoothstep(end+0.004,end-0.02*uK,th);
    s += line*(0.3+2.6*m*m)*mix(vec3(1.0,0.86,0.70),vec3(0.55,0.78,1.0),fract(h*37.0)); }
  s *= smoothstep(0.0,0.35,uK)*0.75;
  vec3 t = vec3(0.0);
  if(uT>0.0){                                                // 光のトンネル。壁の模様が、奥から手前へ流れる
    float q = z*1.5+uTime*7.0, tw = z*0.16+uTime*0.35; vec2 g = mat2(cos(tw),-sin(tw),sin(tw),cos(tw))*e;
    float a = n3(vec3(g*2.4,q*0.55)), b = n3(vec3(g*6.5+a*1.6,q*0.9+3.0)), f = n3(vec3(g*26.0,q*0.22+9.0)), l = n3(vec3(g*70.0,q*0.10+20.0)), deep = clamp(z*0.16,0.0,1.0);
    float cloud = smoothstep(0.30,0.85,a*0.6+b*0.5); t = mix(vec3(0.002,0.006,0.026),vec3(0.012,0.075,0.21),cloud*cloud)+vec3(0.16,0.38,0.75)*pow(f,7.0)*1.1*(0.3+cloud)+vec3(0.8,0.92,1.0)*pow(l,14.0)*3.0;
    t += vec3(0.50,0.16,0.50)*smoothstep(0.55,0.9,n3(vec3(g*1.7,q*0.35+40.0)))*0.16+vec3(1.0,0.55,0.22)*pow(n3(vec3(g*15.0,q*0.16+60.0)),12.0)*1.6;
    t = mix(t,vec3(0.10,0.24,0.46),deep*deep*0.75)+vec3(1.0,1.25,1.5)*exp(-th*th*420.0)+vec3(0.10,0.22,0.42)*exp(-th*th*28.0); }
  float cover = clamp(uT+uK*0.75,0.0,1.0); o = vec4(mix(s,t+s*0.03,uT),cover); }`;

const Warp = {
  __proto__: Space,
  words: { jump: '先へ', eye: '操縦席', arrive: '' }, foes: [], tense: true, fade: 0, out: 0, white: 0,
  get cockpit() { return Space.cockpit; }, set cockpit(v) { Space.cockpit = v; },
  looping: () => false,

  // from は、それまでいた場面。宇宙からなら、機体の位置と向きをそのまま受けつぐ
  reset(from) {
    const P = Player, near = from === Space || from === Belt, was = near ? { p: P.p.slice(), yaw: from.yaw, pitch: from.pitch, cam: from.cam, speed: from.speed, roll: from.roll, rocks: from.rocks.filter((r) => !r.planet && !r.gone) } : { p: [0, 0, 0], yaw: 0, pitch: 0, cam: null, speed: 90, roll: 0, rocks: [] };
    Space.reset.call(this); Object.assign(this, { queue: [], foes: [], left: 0, total: 0, target: null, tail: null, clear: 0, bolts: [], bits: [], booms: [], t: 0, leapt: false, lag: 0, fade: 0, out: 0, white: 0, sway: [0, 0], loopT: -9, burst: 0 });
    P.p = was.p; P.yaw = this.yaw = was.yaw; P.pitch = this.pitch = was.pitch; this.roll = was.roll; this.speed = was.speed; const d = this.dir(); P.v = d.map((x) => x * this.speed);
    this.cam = was.cam ? { ...was.cam, p: P.p.slice() } : null;
    this.rocks = was.rocks.filter((r) => { const w = r.p.map((x, i) => x - P.p[i]), a = V.dot(w, d); return a < 0 || V.len(w.map((x, i) => x - d[i] * a)) > r.r * 1.5 + 14; });      // 行く手の小惑星はどける
    const to = MODES[Game.mode].scene(Game.stage) === Fortress ? `巨大要塞「${FortTurn.next().name}」へ向かう` : '次の戦場へ向かう'; Game.banner('ハイパー空間へ', to); Sound.charge();
  },
  update(dt) {
    const G = Game, k = (...c) => c.some((x) => keys.has(x)) ? 1 : 0, P = Player; dt = Math.min(dt, 0.1);
    const x = clamp(k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + Touch.r, -1, 1), y = clamp(k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') + Touch.f, -1, 1);
    if (MODES[G.mode].scene(G.stage) === Belt) Belt.make(true);
    G.time += dt; this.t += dt; this.tip += dt; G.inv = Math.max(G.inv, 0); G.stop = 0;
    if (input.jumpPressed) this.t = Math.max(this.t, this.leapt ? WARP.charge + WARP.tunnel : WARP.charge); input.jumpPressed = input.dashPressed = false;      // 先へ
    P.yaw = this.yaw; P.pitch = this.pitch; this.pitch = damp(this.pitch, 0, 1.2, dt); this.open = damp(this.open, 0, 4, dt); this.fast = true; this.spin = 0;
    this.roll = damp(this.roll, this.leapt ? -x * -0.7 : 0, 4, dt); this.sway = [damp(this.sway[0], this.leapt ? x * 3.4 : 0, 3, dt), damp(this.sway[1], this.leapt ? y * 2 : 0, 3, dt)];
    const c = clamp(this.t / WARP.charge, 0, 1); this.speed = this.leapt ? 400 : lerp(this.speed, 90 + c * c * 240, 1 - Math.exp(-4 * dt)); const f = this.dir(); P.v = f.map((v) => v * this.speed); for (let i = 0; i < 3; i++) P.p[i] += P.v[i] * dt;
    if (!this.leapt && this.t >= WARP.charge) { this.leapt = true; this.rocks = []; this.dust = []; this.white = 0.8; this.lag = 55; Sound.leap(); G.addShake(0.8); }
    this.lag = damp(this.lag, 0, 2.6, dt); if (this.leapt) G.shake = Math.max(G.shake, 0.22); G.shake = Math.max(0, G.shake - dt * 1.2);
    Sound.update(this.speed * 0.3, 0);
    if (this.t >= WARP.charge + WARP.tunnel) this.exit();
  },
  exit() {      // 通常空間へ。のびた星がちぢんで止まる
    this.out = 1; this.white = 0.8; Sound.arrive(); Game.addShake(0.7); Game.enter(true); Game.banner(Game.label(), Game.news());
  },
  // 抜けた後の余韻。どの場面でも Game.update から呼ばれる
  after(dt) { this.out = Math.max(0, this.out - dt / WARP.out); this.white = Math.max(0, this.white - dt * 2.6); },
  trail(axis) { if (this.out > 0) Cosmos.warp = { k: this.out * this.out, tunnel: 0, a: axis }; },

  draw() {
    const P = Player, G = Game, t = G.time, dt = clamp(t - (this.drawn ?? t), 0, 0.1); this.drawn = t;
    const inside = this.cockpit, c = this.cam || (this.cam = { yaw: this.yaw, pitch: this.pitch, back: inside ? 0 : 1, p: P.p.slice() }); c.yaw = damp(c.yaw, this.yaw, 5, dt); c.pitch = damp(c.pitch, this.pitch, 5, dt); c.back = damp(c.back, inside ? 0 : 1, 5, dt); c.p = P.p.slice();
    const wide = innerWidth / innerHeight, j = G.effects && !G.calm ? G.shake * G.shake : 0, tun = this.leapt ? clamp((this.t - WARP.charge) / 0.25, 0, 1) : 0, k = this.leapt ? 1 : clamp((this.t - 0.35) / (WARP.charge - 0.35), 0, 1);
    const fwd = this.dir(c.yaw + Math.sin(t * 61) * j * 0.04, c.pitch + Math.cos(t * 53) * j * 0.04), right = [Math.cos(c.yaw), 0, -Math.sin(c.yaw)], up = V.cross(right, fwd), fov = ((wide < 0.8 ? 78 : 64) + (G.calm ? 5 : 16) * k * k) * Math.PI / 180, far = (wide < 0.8 ? 19 : 15) + this.lag;
    const eye = P.p.map((x, i) => x - fwd[i] * far * c.back - (right[i] * this.sway[0] + up[i] * this.sway[1]) * c.back + up[i] * lerp(1.2, 4.4, c.back)); G.cam = { eye, right, up, fwd, ty: Math.tan(fov / 2), tx: Math.tan(fov / 2) * wide };
    Cosmos.begin(); this.around(t, eye); this.lights(t, eye, c); Cosmos.warp = { k: k * k, tunnel: tun, a: this.dir() };
    if (tun) Cosmos.blast = { p: P.p.map((x, i) => x + fwd[i] * 26 + up[i] * 10), c: [3, 6, 11].map((x) => x * (0.8 + 0.2 * Math.sin(t * 31))) };
    Cosmos.frame({ p: eye, right, up, fwd, fov, focus: P.p, near: inside ? 0.2 : this.near }, t); this.hud(fov);
  },
  count: () => '',
  gauge() { return clamp(this.t / (WARP.charge + WARP.tunnel), 0, 1); },
  tips() { return this.leapt ? (Touch.on ? '<b>ハイパー空間</b>「先へ」ですぐに抜ける' : '<b>ハイパー空間</b>スペースですぐに抜ける') : ''; },
  hud(fov) { Space.hud.call(this, fov); $('reticle').style.opacity = 0; },
};
