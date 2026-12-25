'use strict';
// 夜の町の出口。緑の扉は異空間への入り口で、着くと吸いこまれ、ゆがんだトンネルを飛ばされて、次の場所へ抜ける（js/town.js への追加）
//   suck（扉に吸いこまれる）→ fly（異空間を転がりながら飛ぶ）→ 光の扉から抜ける。飛んでいる間は「先へ」で抜けられる
const RIFT = { suck: 1.25, fly: 4.4 };
const RIFT_FS = COSMOS_HEAD + `in vec2 v; out vec4 o; uniform vec3 uR, uU, uF, uA, uX, uY; uniform vec2 uTan; uniform float uTime, uK, uT;` + COSMOS_GLSL + `
void main(){
  vec3 d = normalize(uF+uR*v.x*uTan.x+uU*v.y*uTan.y); float c = dot(d,uA), x = dot(d,uX), y = dot(d,uY), r = max(length(vec2(x,y)),1e-4), th = atan(r,c), z = min(c/r,14.0);
  float q = z*1.25+uTime*8.5, tw = z*0.42+uTime*0.5+sin(uTime*0.9+z*0.5)*0.5, an = atan(y,x)+tw; vec2 g = vec2(cos(an),sin(an));
  float bulge = n3(vec3(g*1.6,q*0.28)), a = n3(vec3(g*2.6+bulge*1.4,q*0.55)), b = n3(vec3(g*6.0+a*2.2,q*0.85+7.0)), f = n3(vec3(g*22.0+b,q*0.20+9.0));
  float vein = pow(1.0-abs(a*0.62+b*0.38-0.5)*2.0,16.0), fine = pow(1.0-abs(n3(vec3(g*9.0-a*3.0,q*0.6+31.0))-0.5)*2.0,22.0), hue = smoothstep(0.35,0.70,n3(vec3(g*1.3,q*0.16+50.0)));
  vec3 lo = mix(vec3(0.001,0.016,0.012),vec3(0.014,0.003,0.030),hue), hi = mix(vec3(0.02,0.62,0.30),vec3(0.42,0.10,0.78),hue);
  vec3 s = lo+hi*(0.10+0.55*pow(b,2.2))*bulge+hi*vein*1.7+mix(vec3(0.5,1.5,0.9),vec3(1.2,0.7,1.6),hue)*fine*0.8+vec3(0.55,1.0,0.80)*pow(f,13.0)*2.2;
  float hole = smoothstep(0.66,0.80,n3(vec3(g*2.1,q*0.24+80.0))); vec3 star = vec3(1.0)*pow(h1(floor(vec2(an*60.0,q*7.0))),90.0)*2.5; s = mix(s,vec3(0.002,0.003,0.010)+star,hole*0.85);      // 壁の破れ目から、向こうの闇と星が見える
  float deep = smoothstep(2.0,11.0,z); s = mix(s,mix(vec3(0.01,0.13,0.08),vec3(0.07,0.03,0.15),hue),deep*0.8);
  s += vec3(0.55,1.35,0.95)*(exp(-th*th*300.0)*(0.7+uK*6.0)+exp(-th*th*(26.0-uK*22.0))*(0.22+uK*1.6)); o = vec4(s*uT+vec3(0.8,1.3,1.0)*uK*uK*0.6,1.0); }`;

Sound.rift = function (sec) {
  if (!this.ctx) return; this.leap(); const c = this.ctx, t = c.currentTime, end = t + sec, out = c.createGain(), cut = c.createBiquadFilter(); cut.type = 'lowpass'; cut.Q.value = 5; cut.frequency.setValueAtTime(160, t); cut.frequency.linearRampToValueAtTime(900, t + sec * 0.6); cut.frequency.linearRampToValueAtTime(2200, end);
  out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(0.34, t + 0.5); out.gain.setValueAtTime(0.34, end - 0.25); out.gain.exponentialRampToValueAtTime(0.001, end + 0.1); cut.connect(out); out.connect(this.out);
  const sway = c.createOscillator(), deep = c.createGain(); sway.frequency.setValueAtTime(0.7, t); sway.frequency.linearRampToValueAtTime(5.5, end); deep.gain.value = 5; sway.connect(deep); sway.start(t); sway.stop(end + 0.2);      // ゆがむように、うねりが速くなる
  for (const [f, v] of [[55, 0.5], [55.7, 0.5], [82.4, 0.32], [110.6, 0.22], [130.8, 0.16]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; g.gain.value = v; deep.connect(o.frequency); o.frequency.setValueAtTime(f, t); o.frequency.setValueAtTime(f, t + sec * 0.55); o.frequency.exponentialRampToValueAtTime(f * 1.5, end); o.connect(g); g.connect(cut); o.start(t); o.stop(end + 0.2); }
};

const RiftOld = { begin: Town.begin, goal: Town.goal, drawTown: Town.drawTown, tips: Town.tips };
Object.assign(Town, {
  rift: null,
  begin() { this.rift = null; this.fade = 0; $('reticle').style.opacity = ''; RiftOld.begin.call(this); },
  goal(dt) {
    if (this.clear) return; RiftOld.goal.call(this, dt); if (!this.clear) return;
    Object.assign(this, { rift: 0, flown: false, through: false, from: Player.p.slice(), clear: 99, blower: null, bolts: [], debris: [], turnA: Math.random() * 6 }); for (const e of this.eyes) e.mode = 'home'; this.hot = 0;
    Sound.burst(0.9, 180, 2600, RIFT.suck, 'bandpass'); Sound.tone(0.5, 40, 150, RIFT.suck, 'sawtooth'); Sound.tone(0.3, 62, 240, RIFT.suck, 'triangle');
  },
  update(dt) { if (this.rift === null) Spy.update.call(this, dt); else this.fall(Math.min(dt, 0.1)); },
  fall(dt) {
    const G = Game, P = Player, was = this.rift, S = RIFT.suck, g = Depot.gate; G.time += dt; this.tip += dt; this.rift += dt; G.stop = 0; G.shake = Math.max(0, G.shake - dt * 1.4); G.inv = Math.max(G.inv, 0); this.seen = 0; this.alarmK = damp(this.alarmK || 0, 0, 3, dt); Sound.update(this.flown ? 60 : 0, 0); Music.step();
    if (input.jumpPressed && this.rift > S + 0.5) this.rift = Math.max(this.rift, S + RIFT.fly - 0.45); input.jumpPressed = input.dashPressed = false;
    if (this.rift < S) {      // 足が浮いて、宙返りしながら扉へ
      const k = this.rift / S, e = k * k * k, to = [g[0], 0, g[2] + 1.25], a = Math.atan2(-(g[0] - P.p[0]), -(g[2] - P.p[2])); P.p = P.p.map((_, i) => lerp(this.from[i], to[i], e)); P.p[1] = this.y = 0.75 * soft(0.1, 0.8, k); P.v = [0, 0, 0]; if (k < 0.8) P.yaw += Math.atan2(Math.sin(a - P.yaw), Math.cos(a - P.yaw)) * (1 - Math.exp(-7 * dt)); this.yaw = P.yaw; P.pitch = damp(P.pitch, 0, 5, dt); this.air = false; this.speed = 0; this.crouch = 0;
      this.rollD = this.dir(P.yaw); this.rollT = k > 0.45 ? ((k - 0.45) * 1.7) % 1 * SPY.roll : -1; G.shake = Math.max(G.shake, 0.25 + k * 0.45); this.fade = soft(0.86, 1, k);
    } else {
      if (was < S) { this.flown = true; this.fade = 0; this.rollT = -1; Warp.white = 1; this.cam = null; Sound.rift(RIFT.fly); G.addShake(0.8); }
      const k = this.rift - S; G.shake = Math.max(G.shake, 0.2); if (!this.through && k >= RIFT.fly) this.land();
    }
  },
  // 抜けた。次の面、または次の場面へ
  land() {
    const G = Game; this.through = true; Warp.white = 1; Sound.arrive(); G.heal(35); if (G.next()) return;
    const s = [G.score, G.kills]; this.reset(true); [G.score, G.kills] = s; G.addShake(0.6); G.banner(G.label(), G.news());
  },
  draw() { if (this.rift === null || !this.flown) Spy.draw.call(this); else this.drawRift(); },

  // 扉。ふだんはゆっくり渦を巻き、着くと大きく開いて、まわりの光を吸いこむ
  drawTown(t, spots, eye) {
    RiftOld.drawTown.call(this, t, spots, eye); const X = Cosmos, g = Depot.gate; if (Math.abs(g[2] - Player.p[2]) > 60) return; const k = this.rift === null ? 0 : clamp(this.rift / RIFT.suck, 0, 1), m = [g[0], 1.4, g[2] + 1.12], near = clamp(1 - Math.hypot(g[0] - Player.p[0], g[2] - Player.p[2]) / 30, 0, 1), W = 0.86 + k * k * 1.6, H = 1.28 + k * k * 1.3, sp = 0.9 + k * 5;
    for (let arm = 0; arm < 4; arm++) for (let i = 0; i < 15; i++) { const q = i / 15, r = 0.06 + q * 0.94, a = arm * 1.571 + q * 3.6 + t * sp, c = arm % 2 ? [0.55, 0.16, 1.1] : [0.12, 1.5, 0.75], w = (0.45 + 0.55 * near + k * 0.9) * (1.15 - q * 0.8); X.light([m[0] + Math.cos(a) * r * W, m[1] + Math.sin(a) * r * H, m[2] + q * 0.02], 0.05 + 0.03 * (1 - q), c.map((x) => x * w), 0, [-Math.sin(a) * 0.17 * W * (0.4 + r), Math.cos(a) * 0.17 * H * (0.4 + r), 0]); }
    X.light(m, 0.5 + k * 1.4, [0.35, 1.5, 0.9].map((x) => x * (0.35 + k * 0.7))); spots.push({ p: plus(m, [0, 0, 0.9]), r: 9 + k * 4, c: [1.2, 6.5, 3.2].map((x) => x * (0.7 + k * 0.7)) });
    if (k > 0) for (let i = 0; i < 70; i++) { const r = (n) => ((Math.sin(i * 91.7 + n * 37.3) * 43758.5) % 1 + 1) % 1, z = 1 - (r(1) + this.rift * (0.5 + r(2) * 0.6)) % 1, a = r(3) * 6.283 + z * 2 + t, R = 0.3 + z * (1.6 + r(4) * 3), p = [m[0] + Math.cos(a) * R, Math.max(0.1, m[1] + Math.sin(a) * R * 0.8), m[2] + z * z * 11], v = V.norm(minus(m, p)); X.light(p, 0.022, [0.5, 1.9, 1.2].map((x) => x * k), 0, v.map((x) => x * (0.2 + k * 0.7))); }
  },
  drawRift() {
    const G = Game, X = Cosmos, t = G.time, T = this.rift - RIFT.suck, calm = G.calm ? 0.35 : 1, wide = innerWidth / innerHeight, tall = wide < 0.8, out = clamp((T - RIFT.fly + 0.9) / 0.9, 0, 1), j = G.effects && !G.calm ? G.shake * G.shake : 0; if (!X.ready) X.init(); X.begin();
    // 進む先は、ゆっくりうねる
    const bx = Math.sin(t * 1.1 + this.turnA) * 0.20 * (1 - out), by = Math.sin(t * 0.83 + 2) * 0.13 * (1 - out), A = V.norm([bx, by, -1]), lean = Math.sin(t * 0.6) * 0.5 * calm, fwd = V.norm([bx * 0.35 + Math.sin(t * 61) * j * 0.05, by * 0.35 + Math.cos(t * 53) * j * 0.05, -1]), r0 = V.norm(V.cross(fwd, [Math.sin(lean), Math.cos(lean), 0])), right = r0, up = V.cross(right, fwd), fov = ((tall ? 88 : 72) + (G.calm ? 4 : 14) * soft(0, 0.6, T)) * Math.PI / 180, eye = [0, 0, 0]; G.cam = { eye, right, up, fwd, ty: Math.tan(fov / 2), tx: Math.tan(fov / 2) * wide }; const at = (x, y, z) => [x + bx * z * 0.9, y + by * z * 0.9, -z];
    // 主人公。手足を広げて、転がりながら飛ぶ。終わりは光の扉へ、小さく吸いこまれる
    { const z = lerp(tall ? 5.2 : 4.0, 26, out * out) - 2.4 * (1 - soft(0, 0.7, T)), p = at(Math.sin(t * 1.7) * 0.5 * (1 - out), Math.sin(t * 1.3 + 1) * 0.35 * (1 - out) - 0.35, z), q = Q.mul(Q.yaw(Math.sin(t * 0.9) * 0.7), Space.turnTo(Math.sin(t * 1.4) * 0.5, -1.05 - (T * 1.9) * (T < 1.6 ? 1 : 0) - (T >= 1.6 ? 3.04 : 0) - Math.sin(t * 2.1) * 0.3, Math.sin(t * 1.15) * 0.8)), w = (s, k) => Math.sin(t * 5.2 + s * 1.9 + k) * 0.10, hand = (s) => plus(p, Q.rot(q, [s * 0.62, 0.62 + w(s, 0), 0.12 + w(s, 2)]));
      Swinger.figure('hero', p, q, { to: X, size: 1 / VINE.size, gun: null, L: hand(-1), R: hand(1), hintL: [-0.5, -0.6, 0.4], hintR: [0.5, -0.6, 0.4], legL: [-0.24 + w(1, 1), -0.80, 0.16 + w(1, 3)], legR: [0.26 + w(2, 1), -0.74, -0.10 + w(2, 3)], headYaw: 0, headPitch: 0.2 }, { glow: 1, self: true }); this.focus = p; X.blast = { p: at(0, 0.4, z + 2.5), c: [3, 11, 7].map((x) => x * (0.9 + 0.25 * Math.sin(t * 23) + out)) }; }
    // すれちがう光の扉と、いっしょに吸いこまれた町の物
    for (let i = 0; i < 7; i++) { const z = 46 - ((i * 6.6 + T * 21) % 46), a = i * 0.9 + t * 0.35 + z * 0.05, k = clamp((46 - z) / 16, 0, 1) * clamp((z - 0.6) / 2, 0, 1), c = (i % 2 ? [1.5, 0.45, 2.6] : [0.35, 2.7, 1.3]).map((x) => x * k * 0.8), W = 2.9, H = 4.4, P2 = (x, y) => at(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z); for (const [u, v] of [[[-W, -H], [W, -H]], [[W, -H], [W, H]], [[W, H], [-W, H]], [[-W, H], [-W, -H]]]) { const p = P2(...u), q = P2(...v); X.light(p.map((x, j) => (x + q[j]) / 2), 0.06, c, 0, p.map((x, j) => (q[j] - x) / 2)); } }
    ['dome', 'bannerT', 'eyeBot', 'dome', 'bannerT'].forEach((n, i) => { const z = 34 - ((i * 7.3 + T * (9 + i * 1.3)) % 32), a = i * 2.3 + t * 0.5; X.put(n, at(Math.cos(a) * (2.2 + i % 3 * 0.7), Math.sin(a) * (1.7 + i % 2 * 0.8), z), Space.turnTo(t * (1 + i * 0.3), t * 1.7 + i, t * 0.9), n === 'eyeBot' ? 1 : 0.8, { glow: 1, r: 2 }); });
    for (let i = 0; i < 90; i++) { const r = (n) => ((Math.sin(i * 71.3 + n * 29.7) * 43758.5) % 1 + 1) % 1, z = 40 - ((r(1) * 40 + T * (34 + r(2) * 22)) % 40), a = r(3) * 6.283 + z * 0.05, R = 1.6 + r(4) * 5, k = clamp((40 - z) / 14, 0, 1); X.light(at(Math.cos(a) * R, Math.sin(a) * R, z), 0.014, (r(5) < 0.6 ? [0.5, 2.6, 1.5] : [1.7, 0.7, 2.6]).map((x) => x * k), 0, [0, 0, 0.5 + r(2) * 0.8]); }
    X.warp = { k: out * out, tunnel: 1, a: A, rift: true }; X.frame({ p: eye, right, up, fwd, fov, focus: this.focus, near: 0.1 }, t); this.hud(); $('reticle').style.opacity = 0; $('veil').hidden = true;
  },
  tips() { if (this.rift !== null) return this.flown && this.rift < RIFT.suck + RIFT.fly - 0.5 ? (Touch.on ? '<b>異空間</b>「跳ぶ」ですぐに抜ける' : '<b>異空間</b>スペースですぐに抜ける') : ''; return RiftOld.tips.call(this); },
});
