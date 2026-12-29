'use strict';
// 森に突然あらわれる断崖絶壁（js/grove.js の地面、js/speeder.js、js/fallen.js への追加）
//   pits は、道へ片側から食いこむ深い谷。反対側へよける。落ちると、けがをして谷の先から走り直す。追っ手も落ちる
//   drop は、道をまるごと断ち切る大きながけ。そのまま飛び出し、下の森へ降りる。先の地面は、ずっと低いまま
//   がけの形は landCut（JS）と cutAt（GLSL）で同じ。d は進んだ道のり（-z）、u は道のまん中からのずれ
const CLIFF = { H: 46, deep: 52, half: 62, lip: 11, rise: 46, wide: 74, call: 118, g: 17, hurt: 22 };
const Cliff = {
  pits: [], drop: null, fall: null, dive: 0, say: null,
  on() { return Game.scene === Speeder && !!this.drop; },
  plot() {
    const S = Speeder, R = makeRng(503 + Game.stage * 23 + (Game.short ? 7 : 0)), L = S.goalD, slope = (d) => (S.trail(d + 4) - S.trail(d - 4)) / 8; this.pits = []; this.fall = this.say = null; this.dive = 0;
    const pit = (c, side) => this.pits.push({ c, x0: S.trail(c), m: slope(c), side, told: false, near: 99, done: false });
    const s = R() < 0.5 ? -1 : 1; pit(L * 0.27 + R() * 60, s); if (!Game.short) pit(L * 0.80 + R() * 40, -s); this.drop = { d: L * 0.54 + R() * 80, told: false, off: false, y: 0 };
  },
  // 谷のふちから、どれだけ中へ入っているか（プラスが中）
  into(p, x, z) { const d = -z, q = (d - p.c) / CLIFF.half, u = p.side * (x - p.x0 - p.m * (d - p.c)); return Math.min(u - (-CLIFF.lip + CLIFF.rise * q * q + 1.6 * Math.sin(d * 0.15) + 0.9 * Math.sin(d * 0.37 + 1)), CLIFF.wide - u); },
  edge(x, z) { return -z - this.drop.d + 5 * Math.sin(x * 0.06) + 2.2 * Math.sin(x * 0.19 + 1); },
  cut(x, z) { let y = 0; const e = this.edge(x, z); if (e > 0) y += CLIFF.H * (0.45 * soft(0, 2.4, e) + 0.55 * soft(4.5, 8, e)); for (const p of this.pits) if (Math.abs(-z - p.c) < 90) { const i = this.into(p, x, z); if (i > 0) y += CLIFF.deep * (0.45 * soft(0, 2.4, i) + 0.55 * soft(4.5, 8, i)); } return y; },
  pitAt(x, z) { return this.pits.find((p) => Math.abs(-z - p.c) < 90 && this.into(p, x, z) > 1.2); },
  // 谷のふちと、よける所、飛び降りる先には、太い木を立てない
  bare(x, z, r) {
    const d = -z; for (const p of this.pits) if (Math.abs(d - p.c) < 135) { const u = p.side * (x - p.x0 - p.m * (d - p.c)), i = this.into(p, x, z); if (i > -4 - r) return true; if (Math.abs(d - p.c) < CLIFF.half + 6 && u > -27 && u < 0) return true; if (d < p.c && d > p.c - 125 && u > -13 - r && u < 11 + r) return true; }
    const e = this.edge(x, z), o = Math.abs(x - Speeder.trail(d)); return Math.abs(e) < 5 + r || e > -45 && e < 0 && o < 12 + r || e > 0 && e < 165 && o < 44 - Math.max(0, e - 110) * 0.6;
  },
  // 前方 a〜b に、がけがあるか
  near(d, a, b) { return this.on() && (this.pits.some((p) => p.c + CLIFF.half > d + a && p.c - CLIFF.half < d + b) || this.drop.d + 170 > d + a && this.drop.d - 20 < d + b); },
  alarm(f) { for (const w of [0, 130, 260]) setTimeout(() => Sound.tone(0.16, f, f * 0.8, 0.11, 'square'), w); },
  step(dt, y0) {
    const S = Speeder, P = Player, G = Game, D = this.drop, x = P.p[0], z = P.p[2], d = -z, base = landAt(x, z); if (!D || G.dead || S.clear) { this.fall = null; this.dive = damp(this.dive, 0, 4, dt); return; }
    for (const p of this.pits) {
      const left = p.c - d; if (!p.told && left < CLIFF.call && left > 0) { p.told = true; this.say = { t: 3.2, side: -p.side }; G.sfx('断崖絶壁だ!!', 1.5); this.alarm(740); if (Rear.on) Rear.on = false; }
      if (left < 150 && left > -45) S.steerT = 0.3;      // 自動で道へもどる動きを休ませる
      if (Math.abs(left) < CLIFF.half) p.near = Math.min(p.near, -this.into(p, x, z)); if (!p.done && left < -CLIFF.half) { p.done = true; if (!p.fell) { G.score += p.near < 4 ? 400 : 200; G.sfx(p.near < 0 ? '谷を跳び越えた!!' : p.near < 4 ? '崖っぷち!!' : 'よけ切った!', 1.3); Sound.tone(0.13, 880, 1320, 0.16, 'triangle'); } }
    }
    const e = this.edge(x, z); if (!D.told && e > -85 && e < 0) { D.told = true; this.say = { t: 2.2, side: 0 }; G.sfx('道がない!!', 1.5); this.alarm(620); if (Rear.on) Rear.on = false; }
    // 足もとの地面が消えたら、宙へ飛び出す
    const p = this.pitAt(x, z); if (!this.fall && (p || e > 0 && e < 40) && y0 - (base + S.lift) > 2.2) { this.fall = { v: Math.min(2.5, Math.max(0, S.nose * 20) + 1.2), y: y0, pit: null, t: 0 }; if (!p) { D.off = true; G.sfx('飛んだ!!', 1.5); } Sound.whoosh(1); }
    const F = this.fall; if (F) {
      F.t += dt; F.v -= CLIFF.g * dt; F.y += F.v * dt; const now = this.pitAt(x, z); if (now) F.pit = now; if ((this.gust = (this.gust || 0) - dt) < 0) { this.gust = 0.2; Sound.burst(0.10 + Math.min(0.14, -F.v * 0.004), 1100, 450, 0.36); }
      const deep = base + S.lift - F.y;
      if (F.pit && (F.y < landAt(F.pit.x0 - F.pit.side * 30, -F.pit.c) - 17 || !now && deep > 5)) return this.lost(F.pit);
      if (deep >= 0) { this.fall = null; if (!F.pit && F.t > 0.6) { G.score += 500; G.sfx('着地!!', 1.4); G.addShake(0.7); Sound.thud(1); Sound.burst(0.4, 700, 180, 0.4, 'lowpass'); S.chips(plus(P.p, [0, -1, 0]), 26); } }
      else { P.p[1] = F.y; P.v[1] = F.v; S.nose = damp(S.nose, clamp(F.v * 0.022, -0.55, 0.3), 5, dt); }
    }
    this.dive = damp(this.dive, F && this.fall ? clamp(-F.v * 0.02, 0, 0.42) : 0, 3.5, dt); if (this.say && (this.say.t -= dt) < 0) this.say = null;
    // 追っ手は、谷に気づかず落ちる
    for (const o of S.foes) if (o.hp > 0) {
      if (!o.sink) { if (this.pitAt(o.p[0], o.p[2])) o.sink = { v: 1, y: o.p[1] + 0, t: 0 }; else if (o.role !== 'head') { const c = this.edge(o.p[0], o.p[2]); if (c > 0 && c < 60 && !o.leap) o.leap = { v: 1, y: o.high ?? o.p[1] }; } }
      const k = o.sink || o.leap; if (k) { k.v -= CLIFF.g * dt; k.y += k.v * dt; const g = landAt(o.p[0], o.p[2]) + 1.7; if (o.leap && !o.sink && k.y <= g) o.leap = this.edge(o.p[0], o.p[2]) > 60 ? null : { v: 0, y: g }; else o.p[1] = k.y; if (o.sink && (k.t += dt) > 0.9) { G.sfx('崖から落ちた!!', 1.2); o.hp = 0; S.down(o, 200); } } o.high = o.p[1];
    }
    S.foes = S.foes.filter((o) => o.hp > 0);
  },
  // 谷へ落ちた。谷の先から走り直す
  lost(p) {
    const S = Speeder, P = Player, G = Game; p.fell = true; this.fall = null; this.say = null; const d = p.c + CLIFF.half + 8; let x = S.trail(d); for (let k = 0; k < 16; k++) { const o = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 2.2; if (Wild.free(x + o, -d - 14, 2.4) && Wild.free(x + o, -d, 2.4)) { x += o; break; } }
    P.p = [x, landAt(x, -d) + 1.8, -d]; S.yaw = P.yaw = Math.atan2(-(S.trail(d + 40) - x), 40); S.speed = 24; S.slide = S.roll = S.nose = S.spin = 0; S.lift = 1.7; S.fade = 1; S.cam = null; S.near.clear(); Grove.was = null; Grove.last = null; G.inv = 0; S.hurt(CLIFF.hurt, P.p); G.inv = 2; if (!G.dead) G.sfx('谷底からはい上がった!', 1); for (const o of S.foes) if (o.role !== 'head') { const b = S.dir(); o.p = [x - b[0] * 50, 0, -d - b[2] * 50]; if (this.pitAt(o.p[0], o.p[2])) o.hp = -99; else o.p[1] = landAt(o.p[0], o.p[2]) + 1.7; } S.foes = S.foes.filter((o) => o.hp > 0);
  },
  uniforms(u, gl) { if (!u.uPit) return; const on = this.on(), a = new Float32Array(8); if (on) this.pits.forEach((p, i) => a.set([p.c, p.x0, p.m, p.side], i * 4)); gl.uniform4fv(u.uPit, a); gl.uniform2f(u.uDrop, on ? this.drop.d : 0, on ? CLIFF.H : 0); },
  // ふちに立つ、赤い灯りの杭
  drawMarks(t) {
    if (!this.on()) return; const d = -Player.p[2], S = Speeder, lamp = (x, z, i) => { const k = 0.35 + Math.max(0, Math.sin(t * 9 - i * 0.8)), p = [x, landAt(x, z), z]; Grove.put('cliffPost', p, [0, 0, 0, 1], 1, { glow: 0.4 + k * 2 }); Cosmos.light(plus(p, [0, 1.42, 0]), 0.9, [2.6 * k, 0.35 * k, 0.08 * k]); };
    for (const p of this.pits) if (p.c - d < 210 && p.c - d > -70) for (let i = -3; i <= 3; i++) { const q = p.c + i * 9, z = -q; let u = -CLIFF.lip + CLIFF.rise * (i * 9 / CLIFF.half) ** 2 + 1.6 * Math.sin(q * 0.15) + 0.9 * Math.sin(q * 0.37 + 1) - 1.3; lamp(p.x0 + p.m * (q - p.c) + p.side * u, z, i); }
    const D = this.drop.d; if (D - d < 210 && D - d > -20) for (let i = -3; i <= 3; i++) { if (!i) continue; const x = S.trail(D) + i * 7, z = -(D - 5 * Math.sin(x * 0.06) - 2.2 * Math.sin(x * 0.19 + 1)) + 1.6; lamp(x, z, i); }
  },
};
BIKES.cliffPost = () => { const S = new Shape(); S.tube([0, -0.3, 0], [0, 1.3, 0], 0.06, 0.05, GUNMETAL, METAL, 8); S.tube([0, 1.3, 0], [0, 1.52, 0], 0.09, 0.09, [1, 0.16, 0.05], LAMP(1.6), 10); S.box(0, 0.95, 0, 0.075, 0.12, 0.075, [0.75, 0.42, 0.05], PAINTED); return S; };
landCut.f = (x, z) => Cliff.on() ? Cliff.cut(x, z) : 0;
{
  // 地面の形と、がけの岩肌。まわりは日がよくさす
  const CUT = `uniform vec4 uPit[2]; uniform vec2 uDrop;
float cutIn(vec2 p){ float d = -p.y, m = uDrop.y>0.0 ? d-uDrop.x+5.0*sin(p.x*0.06)+2.2*sin(p.x*0.19+1.0) : -99.0; return m; }
float pitIn(vec4 k, vec2 p){ float d = -p.y, q = (d-k.x)/${CLIFF.half}.0, u = k.w*(p.x-k.y-k.z*(d-k.x)); return k.w==0.0||abs(d-k.x)>=90.0 ? -99.0 : min(u-(-${CLIFF.lip}.0+${CLIFF.rise}.0*q*q+1.6*sin(d*0.15)+0.9*sin(d*0.37+1.0)),${CLIFF.wide}.0-u); }
float wallIn(float i){ return i<=0.0 ? 0.0 : 0.45*smoothstep(0.0,2.4,i)+0.55*smoothstep(4.5,8.0,i); }
float cutAt(vec2 p){ return uDrop.y>0.0 ? uDrop.y*wallIn(cutIn(p))+${CLIFF.deep}.0*(wallIn(pitIn(uPit[0],p))+wallIn(pitIn(uPit[1],p))) : 0.0; }
float cutSky(vec2 p){ if(uDrop.y<=0.0) return 0.0; float e = cutIn(p); return max(smoothstep(-14.0,6.0,e)*(1.0-smoothstep(95.0,150.0,e)),smoothstep(-16.0,2.0,max(pitIn(uPit[0],p),pitIn(uPit[1],p)))); }
float land(vec2 p){ return -cutAt(p)+`;
  const swap = [['float land(vec2 p){ return ', CUT], ['float leafGap(vec3 p){ float g = leafGap0(p);', 'float leafGap(vec3 p){ float g = mix(leafGap0(p),1.0,0.75*cutSky(p.xz));'],
    ['vec3 n = bend(N,normalize(vec3(1.0,0.0,0.0)-N*N.x)', `float crag = uDrop.y>0.0 ? 1.0-smoothstep(0.50,0.80,N.y+(f-0.5)*0.25) : 0.0; if(crag>0.0){ vec2 q = vec2(p.x+p.y*0.6,vW.y); float b1 = texture(uTex,vec2(vW.y*0.055+a*0.2,q.x*0.004)).r, b2 = texture(uTex,vec2(q.x*0.075,vW.y*0.058)).g, b3 = texture(uTex,q*0.31).b, b4 = texture(uTex,q*vec2(0.045,0.11)).r; vec3 rk = mix(vec3(0.060,0.055,0.048),vec3(0.235,0.205,0.165),smoothstep(0.30,0.70,b1*0.6+b4*0.4))*(0.62+0.48*smoothstep(0.05,0.40,b2))*(0.65+0.7*b3); vec3 mq = texture(uMossC,q*0.42).rgb; rk = mix(rk,mq*mq*0.8,smoothstep(0.58,0.72,b4*0.6+b3*0.4)*0.35); alb = mix(alb,rk,crag); nn = mix(nn,normalize(vec3(b3-0.5,b2-0.35,0.8))*0.5+0.5,crag); N = normalize(N+crag*0.5*vec3(b4-0.5,b1-0.5,b2-0.4)); }
  vec3 n = bend(N,normalize(vec3(1.0,0.0,0.0)-N*N.x)`]], mod = Grove.mod; Grove.mod = (s) => { s = mod(s); for (const [a, b] of swap) s = s.split(a).join(b); return s; };
  const old = { reset: Speeder.reset, step: Speeder.step, tips: Speeder.tips, blasts: Speeder.blasts, route: Speeder.route }, F = { plot: Fallen.plot }, W = { send: Wild.send }, O = { send: Onrush.send }, G0 = { tree: Grove.tree, log: Grove.log }, mine = (S) => S === Speeder;
  Fallen.plot = function () { Cliff.plot(); F.plot.call(this); this.list = this.list.filter((t) => !Cliff.pits.some((p) => t.d > p.c - 150 && t.d < p.c + 130) && !(t.d > Cliff.drop.d - 130 && t.d < Cliff.drop.d + 215)); };
  Speeder.reset = function (keep) { Cliff.drop = null; Cliff.pits = []; old.reset.call(this, keep); };
  Speeder.step = function (dt, c) { const y = Player.p[1]; old.step.call(this, dt, c); if (mine(this) && Cliff.drop) Cliff.step(dt, Cliff.fall ? Cliff.fall.y : y); };
  Speeder.tips = function () { const s = mine(this) && !Game.dead && Cliff.say; if (!s) return old.tips.call(this); return !s.side ? '<b>断崖絶壁！</b>そのまま飛び出して、下の森へ降りろ' : s.side < 0 ? '<b>断崖絶壁！</b>左へよけろ。落ちるな' : '<b>断崖絶壁！</b>右へよけろ。落ちるな'; };
  Speeder.blasts = function () { if (mine(this)) Cliff.drawMarks(Game.time); old.blasts.call(this); };
  Speeder.route = function () { const r = old.route.call(this); if (!mine(this) || !Cliff.drop) return r; const d = -Player.p[2]; r.marks = [...(r.marks || []), ...Cliff.pits.map((p) => p.c), Cliff.drop.d].filter((x) => typeof x !== 'number' || x > d).map((x) => typeof x === 'number' ? { d: x, c: 'gap', r: 4 } : x); return r; };
  Wild.send = function () { if (Cliff.near(-Player.p[2], -20, WILD.ahead + 90)) { this.wait = 1; return; } W.send.call(this); };
  Onrush.send = function () { if (Cliff.near(-Player.p[2], -20, FALLEN.head.far + 40)) { this.wait = 1.5; return; } O.send.call(this); };
  Grove.tree = function (i, k) { const key = i * 100003 + k, had = this.trees.has(key); let t = G0.tree.call(this, i, k); if (!had && t && this === Grove && Cliff.on() && Cliff.bare(t.x, t.z, t.r)) { t = null; this.trees.set(key, t); } return t; };
  Grove.log = function (i, k) { const g = G0.log.call(this, i, k); return g && this === Grove && Cliff.near(-g.z, -40, 40) ? null : g; };
}
