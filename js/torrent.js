'use strict';
// 荒野の川。早瀬（ひざ下の浅い川）を水しぶきを上げて渡り、終わり近くでは、滝から流れこむ激流を、頭を出した岩を伝って渡る
//   Gorge.streams = [{ a, b, y, big, da, db, steps }]。a〜b の地面が水面の高さ y まで下がる。big は谷が開ける激流で、da〜db は足のつかない深い所
//   steps は、乗れる岩 { d, u, r, top } と、横へゆれて流れる丸太（log）。torK（GLSL）と Gorge.wetK は同じ形
//   激流に落ちると、流されて傷つき、次の岩へはい上がる
const TORRENT = { ford: 48, len: 178, in: 32, out: 30, gap: 19.3, r: 3.7, wide: 62, cruise: 23.5, hurt: 13, bank: 13, flow: 0.35, pull: 1.5 };
const TORRENT_GLSL = frostSwap(SAND_GLSL, [
  ['float cxAt(float d){', `uniform vec4 uTor[2], uStep[7];
float torK(vec4 r, float d, float u){ float q = d+1.4*sin(u*0.21)+0.8*sin(u*0.57); return smoothstep(r.x,r.x+${TORRENT.bank.toFixed(1)},q)*(1.0-smoothstep(r.y-${TORRENT.bank.toFixed(1)},r.y,q)); }
float torWide(float d){ vec4 r = uTor[1]; return r.y>0.0 ? smoothstep(r.x-34.0,r.x+16.0,d)*(1.0-smoothstep(r.y-16.0,r.y+34.0,d)) : 0.0; }
float cxAt(float d){`],
  ['*basinAt(d); }', `*basinAt(d)+${TORRENT.wide.toFixed(1)}*torWide(d); }`],
  ['float floorAt(float d, float u){', 'float floorDry(float d, float u){'],
  ['-scarpAt(d)-antAt(d,u); }', `-scarpAt(d)-antAt(d,u); }
float floorAt(float d, float u){ float y = floorDry(d,u); for(int i=0;i<2;i++){ vec4 r = uTor[i]; if(r.y<=0.0||d<r.x-3.0||d>r.y+3.0) continue; float t = uTime, w = (sin(u*0.42+d*0.16-t*4.6)*0.55+sin(u*0.23-d*0.51-t*3.1)*0.45)*(r.w>0.5?0.34:0.06); y = mix(y,r.z+w,torK(r,d,u)); } return y; }`],
]) + `
// 水の色。流れの筋、白い泡、岩のうしろの波、左のがけから落ちる滝
vec3 torrent(vec3 c, vec3 w, float sh){ float d = -w.z, u = w.x-cxAt(d); for(int i=0;i<2;i++){ vec4 r = uTor[i]; if(r.y<=0.0||d<r.x-30.0||d>r.y+30.0) continue; vec3 v = normalize(uEye-w); float t = uTime, big = step(0.5,r.w), a = -u-wideAt(d,-1.0), mid = (r.x+r.y)*0.5, half2 = mix(7.0,24.0,big);
  float edge = abs(d-mid)+5.0*(texture(uTex,vec2(d*0.06,w.y*0.012)).r-0.5), fm = u<0.0 ? smoothstep(half2,half2-2.5,edge)*smoothstep(-1.5,0.6,a) : 0.0;
  if(fm>0.0){ float s1 = texture(uTex,vec2(d*0.11,w.y*0.016+t*0.42)).r, s2 = texture(uTex,vec2(d*0.37+0.3,w.y*0.045+t*0.95)).g, s = smoothstep(0.30,0.85,s1*0.65+s2*0.55), low = smoothstep(9.0,0.0,w.y-r.z); vec3 fc = mix(vec3(0.075,0.125,0.125),vec3(0.74,0.72,0.66),clamp(s+low*0.45,0.0,1.0))*(0.42+0.75*sh+0.10*low); c = mix(c,fc,fm*(0.72+0.28*s)); }
  float m = smoothstep(0.86,0.97,torK(r,d,u))*smoothstep(1.4,0.2,w.y-r.z); if(m<=0.0) continue;
  vec2 q = vec2(u,d), F = normalize(vec2(1.0,${TORRENT.flow})), G = vec2(-F.y,F.x), p = vec2(dot(q,F),dot(q,G)); float sp = mix(0.55,1.0,big), dist = length(uEye-w), near = 1.0-smoothstep(25.0,130.0,dist);
  p.y += 3.0*(texture(uTex,p*0.012-vec2(t*0.05,0.0)).r-0.5); vec2 A = vec2(p.x*0.028-t*0.40*sp,p.y*0.062), B = vec2(p.x*0.085-t*1.15*sp,p.y*0.16), C = vec2(p.x*0.27-t*2.9*sp,p.y*0.40);
  float f1 = texture(uTex,A).r, f2 = texture(uTex,B).g, f3 = texture(uTex,C).b; vec2 g = vec2(texture(uTex,A+vec2(0.012,0.0)).r-f1,texture(uTex,A+vec2(0.0,0.02)).r-f1)*3.0+vec2(texture(uTex,B+vec2(0.02,0.0)).g-f2,texture(uTex,B+vec2(0.0,0.03)).g-f2)*1.6*near; vec2 h = F*g.x+G*g.y; vec3 n = normalize(vec3(-h.x,1.0,h.y));
  float wake = 0.0, ring = 0.0; if(big>0.5) for(int j=0;j<7;j++){ vec4 s = uStep[j]; if(s.z<=0.0) break; vec2 e = q-vec2(s.y,s.x); float l = length(e*vec2(1.0,s.z/s.w)), al = dot(e,F), ac = dot(e,G); ring = max(ring,1.0-smoothstep(s.z*0.9,s.z+1.5+f2,l)); wake = max(wake,smoothstep(0.0,2.0,al)*exp(-al*0.085)*exp(-ac*ac/(s.w*s.w*0.7+al*0.8))); }
  float foam = smoothstep(0.54,0.86,f1*0.50+f2*0.38+f3*0.22*near+(1.0-near)*0.10-mix(0.10,-0.02,big)+wake*0.34+ring*0.42+0.30*(1.0-smoothstep(0.90,1.0,torK(r,d,u)))+(u<0.0?0.6*smoothstep(-13.0,0.0,a)*smoothstep(half2+7.0,half2,abs(d-mid)):0.0));
  vec3 rf = reflect(-v,n); rf.y = abs(rf.y); float fr = 0.04+0.80*pow(1.0-max(dot(v,n),0.0),4.0), nl = max(dot(n,uSun),0.0); vec3 deep = mix(vec3(0.115,0.120,0.085),vec3(0.030,0.092,0.088),big)*(0.75+0.6*f1), wc = deep*(sky(n)*2.2+SUNC*sh*(0.35+0.5*nl)); wc = mix(wc,haze(rf)*0.85,fr); wc += SUNC*sh*pow(max(dot(rf,uSun),0.0),60.0)*0.8;
  wc = mix(wc,vec3(0.80,0.79,0.74)*(sky(vec3(0.0,1.0,0.0))*1.3+SUNC*(0.10+0.42*sh)),foam*(0.70+0.25*f3)); c = mix(c,wc,m); } return c; }
`;
{ const init = Dune.init, frame = Dune.frame, swap = (s) => s.split(SAND_GLSL).join(TORRENT_GLSL).replace('c *= abyss(vW.y+scarpAt(-vW.z)); if', 'c = torrent(c,vW,sh); c *= abyss(vW.y+scarpAt(-vW.z)); if');
  Dune.init = function () { const P = Render.program; Render.program = function (v, f, ...r) { return P.call(this, swap(v), swap(f), ...r); }; try { return init.call(this); } finally { Render.program = P; } };
  Dune.frame = function (cam, ...a) {
    if (this.worn === undefined || this.worn === 'sand') { const gl = Render.gl, on = Gorge.sandy(), T = new Float32Array(8), S = new Float32Array(28); if (on) for (const s of Gorge.streams) { if (-cam.p[2] > s.b + 60 || -cam.p[2] < s.a - 480) continue; T.set([s.a, s.b, s.y, s.big ? 1 : 0], s.big ? 4 : 0); if (s.big) s.steps.forEach((o, i) => S.set([o.d, o.at ?? o.u, o.log ? 1.5 : o.r, o.r], i * 4)); }
      for (const p of [this.gorge, this.plant, this.cast, this.beast, this.beastCast, this.sky, this.air]) if (p && (p.u.uTor || p.u.uStep)) { gl.useProgram(p.p); if (p.u.uTor) gl.uniform4fv(p.u.uTor, T); if (p.u.uStep) gl.uniform4fv(p.u.uStep, S); } }
    return frame.call(this, cam, ...a);
  };
}
Object.assign(BEASTS, {
  // 流木。長さ 9m、向きは Z
  driftLog() { const S = new Shape(), R = makeRng(41), C = [0.16, 0.095, 0.055], L = [0.36, 0.25, 0.15]; S.path([-4.6, -4.4, -2.2, 0, 2.2, 4.3, 4.6].map((z, i) => [0.10 * Math.sin(i * 2), 0.06 * Math.cos(i * 3), z]), [0.70, 0.98, 1.05, 1.0, 1.06, 1.12, 0.85], C, HIDE, 18); for (const z of [-4.62, 4.62]) S.loft([[z - 0.02, 0.62, 0.62, 0], [z + 0.02, 0.62, 0.62, 0]], L, HIDE, 18); for (let i = 0; i < 6; i++) { const a = 0.5 + R() * 2.2, z = -3.6 + i * 1.4, d = [Math.cos(a), Math.sin(a) * 0.4, (R() - 0.5) * 0.7]; S.path([[d[0] * 0.8, d[1] * 0.8, z], [d[0] * 1.35, d[1] * 1.5, z + d[2]], [d[0] * 1.75, d[1] * 2, z + d[2] * 2]], [0.20, 0.13, 0.05], C, HIDE, 8); } return S; },
});
{ const wide = Gorge.wide, floor = Gorge.floor, gap = Gorge.gap, over = Gorge.over, things = Gorge.things, pool = Gorge.pool, hew = Gorge.hew, get = Bend.get, B = TORRENT.bank;
  Object.assign(Gorge, {
    streams: [],
    stream(d, m = 0) { return this.streams.length && this.sandy() ? this.streams.find((s) => d > s.a - m && d < s.b + m) || null : null; },
    wetK(s, d, u) { const q = d + 1.4 * Math.sin(u * 0.21) + 0.8 * Math.sin(u * 0.57); return soft(s.a, s.a + B, q) * (1 - soft(s.b - B, s.b, q)); },
    wet(d) { return !!this.stream(d, 3); },
    // 乗れる岩。m は、ふちのゆとり
    stone(s, d, u, m = 0) { return s.steps.find((o) => o.log ? Math.abs(d - o.d) < o.r + m && Math.abs(u - o.at) < 1.7 + m : Math.hypot(d - o.d, u - o.u) < o.r + m) || null; },
    abyssal(s, d) { return s.big && d > s.da && d < s.db; },
    wide(d, s) { const w = wide.call(Gorge, d, s), r = Gorge.streams.length && Gorge.sandy() ? Gorge.streams.find((r) => r.big) : null; return r ? w + TORRENT.wide * soft(r.a - 34, r.a + 16, d) * (1 - soft(r.b - 16, r.b + 34, d)) : w; },
    floor(d, u) { const y = floor.call(this, d, u), s = this.stream(d, 3); if (!s) return y; if (this.abyssal(s, d)) { const o = this.stone(s, d, u, 0.95); return o ? s.y + o.top : s.y + 0.3; } return lerp(y, s.y - 0.28, this.wetK(s, d, u)); },
    over(d, u) { const s = this.stream(d); if (s && this.abyssal(s, d)) return this.stone(s, d, u, 0.95) ? null : (s.hole ||= { c: s.db, h: 0, river: s }); return over.call(this, d, u); },
    gap(k) { const g = gap.call(this, k); return g && this.stream(g.c, 45) ? null : g; },
    pool(d, u, m) { return this.wet(d) || (pool ? pool.call(this, d, u, m) : null); },
    things(k) { const has = this.cells.has(k), L = things.call(this, k); if (has || !this.stream(k * 16 + 8, 30)) return L; const F = L.filter((o) => !this.stream(o.d, 14)); this.cells.set(k, F); return F; },
    // 早瀬は吊り橋の前に、激流はいちばん終わりに置く
    hew(short) {
      this.streams = []; let end = hew.call(this, short); const T = TORRENT, r = (n) => this.rnd(6, 900 + n), last = this.rope ? this.rope.a - 90 : 420, spots = [];
      for (let d = 120; d + T.ford < last; d += 9) if (Bend.free(d, 8) && Bend.free(d + T.ford / 2, 8) && Bend.free(d + T.ford, 8)) spots.push(d); if (spots.length) { const a = spots[Math.floor(r(0) * spots.length)]; this.streams.push({ a, b: a + T.ford, y: -1.75, steps: [], told: 0 }); }
      const a = end - (short ? 100 : SCARP.home - 25), b = a + T.len, da = a + T.in, db = b - T.out, n = Math.round((db - da) / T.gap) - 1, L = (db - da) / (n + 1), y = -1.9 - this.sheer(b + 200), steps = []; let side = r(1) < 0.5 ? -1 : 1;
      for (let i = 0; i < n; i++, side = -side) { const log = i === n - 2; steps.push({ d: da + L * (i + 1) - (i ? 0 : 1.6), u: side * (1.2 + r(10 + i) * 4.4), r: log ? 4.6 : T.r * (0.92 + r(20 + i) * 0.16), top: log ? 0.75 : 1.5 + r(30 + i) * 0.5, a: r(40 + i) * 6, log, s: r(50 + i) }); } for (const o of steps) o.at = o.u;
      this.streams.push({ a, b, y, big: true, da, db, steps, told: 0, fell: 0, on: -1 }); this.cells.clear(); return b + 165;
    },
  });
  Bend.get = function (j) { const b = get.call(this, j); return b && Gorge.streams.length && Gorge.sandy() && Gorge.streams.some((s) => s.big && b.s + b.L > s.a - 70 && b.s < s.b + 70) ? null : b; };
  const sight = Dune.sight; Dune.sight = function (d) { return sight.call(this, d) || !!Gorge.stream(d, 40); };
}

{ const S0 = { step: Strider.step, reset: Strider.reset, route: Strider.route, refill: Strider.refill, tips: Strider.tips, loose: Strider.loose, drawFoes: Strider.drawFoes }, clamp1 = (x, m) => clamp(x, -m, m);
Object.assign(Strider, {
  reset(keep) { Gorge.streams = []; this.swim = this.hop = null; this.spray = []; S0.reset.call(this, keep); },
  route() { const r = S0.route.call(this), s = this === Strider && Gorge.streams.find((s) => s.big); if (s && this.d < s.b) (r.marks = r.marks || []).push({ d: (s.a + s.b) / 2, c: 'gap', r: 4 }); return r; },
  refill() { const s = this === Strider && Gorge.streams.find((s) => s.big); if (s && this.d > s.a - 130 && this.d < s.b + 10) return; S0.refill.call(this); },
  // 水しぶき
  spurt(p, k, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (1.2 + Math.random() * 3) * k; this.spray.push({ p: plus(p, [Math.cos(a) * k, 0.1, Math.sin(a) * k]), v: [Math.cos(a) * v + Player.v[0] * 0.35, (3 + Math.random() * 6) * Math.sqrt(k), Math.sin(a) * v + Player.v[2] * 0.35], t: 0, life: 0.5 + Math.random() * 0.5, r: 0.12 + Math.random() * 0.28 * k, s: Math.random() }); } if (this.spray.length > 220) this.spray.splice(0, this.spray.length - 220); },
  // 次に乗る岩。なければ向こう岸
  ahead(s, d) { return s.steps.find((o) => o.d > d) || { d: s.db + 3, u: clamp1(this.u, 6), at: clamp1(this.u, 6), top: -0.28, bank: true }; },
  step(dt, c) {
    const G = Game, P = Player, s = this === Strider ? Gorge.stream(this.d, 130) : null; for (const q of this.spray || []) { q.t += dt; q.v[1] -= 15 * dt; q.p = plus(q.p, q.v, dt); } if (this.spray) this.spray = this.spray.filter((q) => q.t < q.life); if (!s) return S0.step.call(this, dt, c);
    for (const o of s.steps) o.at = o.log ? o.u + 2.6 * Math.sin(G.time * 1.1 + o.s * 6) : o.u;
    if (!s.told && this.d > s.a - (s.big ? 105 : 60)) { s.told = 1; G.sfx(s.big ? '激流だ!!' : '川だ!!', 1.5); if (s.big) { for (const w of [0, 150, 300]) setTimeout(() => Sound.tone(0.14, 700, 700, 0.11, 'square'), w); this.squawk([0.09, 0.09, 0.3], 1.15, 1, true); } }
    const mid = (s.a + s.b) / 2, l = Math.max(0, Math.abs(this.d - mid) - (s.b - s.a) / 2); if ((this.roar = (this.roar || 0) - dt) < 0 && !G.dead) { this.roar = 0.17; Sound.burst((s.big ? 0.17 : 0.05) * clamp(1 - l / 110, 0, 1), 900 + Math.random() * 500, 260, 0.42, 'lowpass'); }
    if (!s.big) { S0.step.call(this, dt, c); return this.wade(s, dt); }
    // 激流の近くでは、敵の手もゆるみ、鳥は歩幅をそろえる
    this.wait = Math.max(this.wait, 1.5); this.trap = Math.max(this.trap, 4); const near = this.d > s.a - 25 && this.d < s.db, keep = [BIRD.cruise, BIRD.boost, BIRD.slow]; if (near) [BIRD.cruise, BIRD.boost, BIRD.slow] = [TORRENT.cruise - Math.min(4, G.wave * 0.5), TORRENT.cruise + 3, TORRENT.cruise - 5];
    const deep = Gorge.abyssal(s, this.d), was = this.air, W = this.swim, H = this.hop; if (deep && !W && !H && this.air && !this.drop) { const o = this.ahead(s, this.d - 2.5); const v = this.vh, h = Math.max(0, this.h - s.y - o.top), left = (v + Math.sqrt(v * v + 2 * BIRD.fall * h)) / BIRD.fall; if (o.d - this.d < 23 && left > 0.06) this.speed = damp(this.speed, clamp((o.d - this.d) / left, 15, 27), 7, dt); if (!o.bank && o.d - this.d < 13) this.u += clamp1((o.at - this.u) * TORRENT.pull, 5) * dt; }
    if (W || H) { const at = [this.d, this.u]; this.air = true; this.vh = 0; this.h = s.y + 40; this.gliding = false; this.buffer = 0; S0.step.call(this, dt, { ...c, x: 0, hold: false }); [this.d, this.u] = at; this.drop = false; if (G.dead) { this.h = s.y - 1.2; P.p = [Gorge.cx(this.d) + this.u, this.h, -this.d]; } else W ? this.sweep(s, W, dt) : this.bound(s, H, dt); }
    else S0.step.call(this, dt, c);
    [BIRD.cruise, BIRD.boost, BIRD.slow] = keep; if (G.dead || this.swim || this.hop) return;
    if (this.drop && Gorge.abyssal(s, this.d)) return this.plop(s);
    if (deep && was && !this.air) { const i = s.steps.indexOf(Gorge.stone(s, this.d, this.u, 1)); if (i >= 0 && s.on !== i) { s.on = i; G.score += 60; this.spurt([P.p[0], s.y + 0.3, P.p[2]], 1.2, 10); Sound.splash(0.25); Sound.tone(0.10, 520 + i * 90, 780 + i * 130, 0.12, 'triangle'); this.chips(plus(P.p, [0, 0.2, 0]), 5); } }
    if (!s.done && this.d > s.db + 1 && !this.air) { s.done = 1; G.score += s.fell ? 200 : 800; G.sfx(s.fell ? '向こう岸に着いた!' : '激流を渡りきった!! +800', 1.4); if (!s.fell) G.heal(8); this.squawk([0.1, 0.1, 0.3], 1.05, 1, true); }
    for (const e of this.foes) if (e.hp > 0 && !e.gone && !['hawk', 'scout'].includes(e.kind) && Gorge.abyssal(s, e.d) && !e.air) { this.spurt([e.p[0], s.y, e.p[2]], 2, 24); Sound.splash(0.7); G.sfx('流されていった!', 1.1); this.harm(e, 99, [0, 2, 0]); }
    this.wade(s, dt);
  },
  // 浅い所を走ると、水しぶきが上がる
  wade(s, dt) { if (this.air || this.drop || Game.dead || Gorge.abyssal(s, this.d) || Gorge.wetK(s, this.d, this.u) < 0.8) return; this.speed = damp(this.speed, Math.min(this.speed, 21), 1.2, dt); const f = Math.floor(this.phase * 2); if (f !== this.dab) { this.dab = f; this.spurt([Player.p[0], s.y, Player.p[2]], 1.25, 13); Sound.splash(0.22); } if (!s.splashed) { s.splashed = 1; this.spurt([Player.p[0], s.y, Player.p[2] - 1], 2.2, 30); Sound.splash(0.7); } },
  // 落ちた。流されて、次の岩の手前まで泳ぐ
  plop(s) { const G = Game, P = Player; s.fell++; this.drop = this.air = this.gliding = false; this.swim = { t: 0, o: null }; this.vh = 0; this.spurt([P.p[0], s.y, P.p[2]], 2.6, 46); Sound.splash(1); G.addShake(0.6); G.inv = 0; this.hurt(TORRENT.hurt, P.p); if (!G.dead) { G.inv = 3; G.sfx('流される!!', 1.4); this.squawk([0.08, 0.08, 0.3], 1.25, 1, true); } },
  sweep(s, w, dt) {
    const P = Player, G = Game; w.t += dt; const k = soft(0.5, 1.1, w.t); let o = w.o; if (!o && w.t > 0.6) { o = w.o = this.ahead(s, this.d + 2); } this.d += (o ? clamp1((o.d - 11 - this.d) * 2, 9) * k : 2) * dt; this.u += (7 * (1 - k) + (o ? clamp1((o.at - this.u) * 2, 9) * k : 0)) * dt; this.h = s.y - 1.35 + 0.28 * Math.sin(w.t * 9); this.speed = 8; this.wingK = 1; this.roll = 0.35 * Math.sin(w.t * 7); this.vh = 0;
    P.p = [Gorge.cx(this.d) + this.u, this.h, -this.d]; if (Math.random() < dt * 40) this.spurt([P.p[0], s.y, P.p[2]], 1.3, 3); if (o && w.t > 1.15 && Math.abs(o.at - this.u) < 4 && this.d < o.d - 3) { this.swim = null; this.hop = { t: 0, T: 0.8, d: this.d, u: this.u, o }; this.spurt([P.p[0], s.y, P.p[2]], 2.2, 30); Sound.splash(0.7); Sound.wing(); this.squawk([0.09, 0.2], 1.1, 1, true); } else if (w.t > 3) { this.swim = null; this.hop = { t: 0, T: 0.8, d: this.d, u: this.u, o: o || this.ahead(s, this.d + 2) }; }
  },
  // 水から、岩の上へ跳び上がる
  bound(s, h, dt) { const P = Player; h.t += dt; const k = clamp(h.t / h.T, 0, 1), y0 = s.y - 1.2, y1 = s.y + h.o.top; this.d = lerp(h.d, h.o.bank ? h.o.d : h.o.d - 1.6, k); this.u = lerp(h.u, h.o.at, k); this.h = lerp(y0, y1, k) + 4 * 2.6 * k * (1 - k); this.vh = 4 - 10 * k; this.speed = 15; this.wingK = 0.9; P.p = [Gorge.cx(this.d) + this.u, this.h, -this.d]; if (k >= 1) { this.hop = null; this.air = false; this.vh = 0; this.crouch = 0.4; s.on = s.steps.indexOf(h.o); Game.inv = 1.2; Sound.thud(0.4); this.chips(P.p, 8); if (!Game.dead) Game.sfx('はい上がった!', 1); } },
  loose() { S0.loose.call(this); if (this !== Strider) return; for (const s of Gorge.streams) if (s.big && this.d > s.a - 330 && this.d < s.b + 40) for (const o of s.steps) { if (o.log) continue; const x = Gorge.cx(o.d) + o.u, q = Q.yaw(o.a), y = s.y + o.top; Dune.loose.push(x, y - 2.0, -o.d, o.r * 1.02, 2.05, o.r * 1.02, q[0], q[1], q[2], q[3], o.s); for (let i = 0; i < 3; i++) { const a = o.a + i * 2.1, r = o.r * (0.95 + 0.12 * i), z = 0.7 + 0.3 * i; Dune.loose.push(x + Math.cos(a) * r, s.y - 0.1, -o.d + Math.sin(a) * r, z * 1.2, z * 0.8, z, q[0], q[1], q[2], q[3], (o.s + i * 0.3) % 1); } } },
  drawFoes(t, dt, eye) {
    S0.drawFoes.call(this, t, dt, eye); if (this !== Strider) return; const X = Cosmos; for (const q of this.spray) { const k = q.t / q.life, l = V.len(minus(q.p, eye)); if (l > 2) X.light(q.p, q.r * (0.8 + k * 1.6), [0.62, 0.60, 0.55].map((x) => x * clamp((l - 2) / 3, 0, 1)), 4, null, clamp(k, 0, 1), q.s); }
    for (const s of Gorge.streams) { if (this.d < s.a - 300 || this.d > s.b + 30) continue; const m = (s.a + s.b) / 2, R = s.big ? 22 : 6, W = Gorge.wide(m, -1); for (let i = 0; i < (s.big ? 16 : 5); i++) { const f = (t * 0.45 + i * 0.37) % 1, d = m + Math.sin(i * 7.3) * R, p = [Gorge.cx(d) - W + 1.5 + f * 5, s.y + 0.6 + f * 4, -d], l = V.len(minus(p, eye)); if (l > 6) X.light(p, (s.big ? 3.2 : 1.3) * (0.6 + f), [0.50, 0.47, 0.41].map((x) => x * 0.8), 4, null, 0.35 + 0.65 * Math.abs(f * 2 - 1), (i * 0.31) % 1); }
      if (s.big) for (const o of s.steps) if (o.log) { const g = Math.cos(t * 1.1 + o.s * 6) * 0.10; Dune.put('driftLog', [Gorge.cx(o.d) + o.at, s.y + o.top - 1.02, -o.d], Q.mul(Q.yaw(g), [0, 0, Math.sin(g * 0.6), Math.cos(g * 0.6)]), 1, { seed: 3, lit: 1 }); } }
  },
  tips() {
    const s = this === Strider && !Game.dead ? Gorge.stream(this.d, 100) : null, T = Touch.on; if (!s || this.clear) return S0.tips.call(this); if (s.big && this.d < s.db) { if (this.swim || this.hop) return '<b>流される！</b>次の岩へ、はい上がるぞ'; if (this.d > s.a - 100) return `<b>激流だ！</b>頭を出した岩から岩へ、${T ? '「ジャンプ」' : 'スペース'}で跳び移れ`; } return S0.tips.call(this);
  },
}); }
