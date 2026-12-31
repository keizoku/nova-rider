'use strict';
// 森の嵐（js/speeder.js と js/grove.js への追加）。明るい森が急にかげり、雨が落ちてきて、雷が巨木を打つ
//   kind は、beast（嵐と巨獣。js/tyrant.js）、thunder（嵐と落雷）、rain（雨だけ）、clear（晴れ）。初めて走る時は必ず beast
//   dark 暗さ、wet 雨の強さ、flash 稲光。どれも 0〜1 で、森の描き方（GLSL の uStorm）へ渡す
//   稲光は、まぶしさに弱い人のために、1回だけふわっと明るくなって消える。2.6秒より短い間では光らせない
const STORM = { from: 100, over: 250, tree: 46, thick: 1.5, side: 12.5, call: 112, fall: 1.35, least: 2.6 };
const Storm = {
  kind: 'clear', dark: 0, wet: 0, flash: 0, quake: 0, tree: null, bolts: [], drops: null, boltD: [0, 0.3, -1],
  on() { return Game.scene === Speeder && this.kind !== 'clear'; },
  choose() {
    if (Trips.want.storm) return Trips.want.storm; const S = Deck.seen('storm'), last = S[S.length - 1]; if (!S.includes('beast')) return 'beast';
    const L = [['beast', 0.38], ['thunder', 0.22], ['rain', 0.15], ['clear', 0.25]].filter(([k]) => k !== last); let r = Math.random() * L.reduce((s, x) => s + x[1], 0); for (const [k, w] of L) if ((r -= w) <= 0) return k; return 'beast';
  },
  // 谷、がけ、倒木から離れた所か
  clearAt(d, a, b) { return !Cliff.pits.some((p) => p.c + CLIFF.wide + 12 > d - a && p.c - CLIFF.wide - 12 < d + b) && !(Cliff.drop && Cliff.drop.d + 20 > d - a && Cliff.drop.d - 20 < d + b) && !Fallen.list.some((t) => t.d > d - a && t.d < d + b); },
  reset() {
    this.kind = this.choose(); Object.assign(this, { dark: 0, wet: 0, flash: 0, flashT: 9, power: 0, quake: 0, tree: null, bolts: [], next: 3, since: 9, marked: false, ease: 0, said: 0, fires: 0 }); if (this.kind === 'clear') return;
    this.drops = this.drops || Array.from({ length: 330 }, () => [Math.random() * 34, Math.random() * 26, Math.random() * 34, 0.8 + Math.random() * 0.5]);
    if (this.kind !== 'rain') this.plant();
  },
  // 雷が落ちる巨木を、道のわきに立てる
  plant() { const R = makeRng(977 + Grove.seed * 13); for (let q = 430 + R() * 40; q < Speeder.goalD - 700; q += 6) if (this.clearAt(q, 135, 70)) { this.tree = this.tower(q, R); return; } },
  tower(d, R, o = {}) {
    const at = o.at || Wild.spot(d), side = R() < 0.5 ? -1 : 1, high = o.high ?? R() < 0.5, tilt = (R() - 0.5) * 0.3, u = at.r.map((x) => -x * side), c = Math.cos(tilt), s = Math.sin(tilt), w = [u[0] * c - u[1] * s, u[0] * s + u[1] * c], root = [at.p[0] - w[0] * STORM.side, at.p[1] - w[1] * STORM.side], g = landAt(...root), r = STORM.thick, g1 = landAt(at.p[0], at.p[1]);
    const mid = high ? Math.max(g1, g) + FALLEN.clear + r + 0.5 : g1 + r * 0.8, tip = [root[0] + w[0] * 40, root[1] + w[1] * 40], sl = clamp((landAt(...tip) + 1 - mid) / (40 - STORM.side), -0.22, 0.12), hinge = Math.max(g + 0.5, mid - sl * STORM.side);
    return { d, high, x: at.p[0], z: at.p[1], root, y: hinge, g, a: Math.atan2(-w[1], w[0]), lie: Math.atan(sl), sl, mid, state: 'stand', t: 0, s: R(), ...o };
  },
  bare(x, z, r) { const T = this.tree; if (!T || Math.abs(z - T.z) > 75) return false; const c = Math.cos(T.a), s = -Math.sin(T.a), dx = x - T.root[0], dz = z - T.root[1], a = dx * c + dz * s, o = Math.abs(dx * s - dz * c); return a > -4 - r && a < STORM.tree + 3 && o < 3 + r || Math.abs(x - Speeder.trail(-z)) < 9 + r && -z > T.d - 125 && -z < T.d + 26; },

  // 稲妻。空から p まで、折れ曲がって落ちる
  strike(p, power) {
    const L = [], R = Math.random, run = (a, b, n, wob, w) => { let q = a; for (let i = 1; i <= n; i++) { const t = i / n, e = a.map((x, k) => lerp(x, b[k], t) + (i < n ? (R() - 0.5) * wob * (k === 1 ? 0.4 : 1) : 0)); L.push([q, e, w * (1 - 0.3 * t)]); if (w > 0.6 && R() < 0.22 && i > 2 && i < n - 1) run(e, plus(e, [(R() - 0.5) * 34, -10 - R() * 16, (R() - 0.5) * 34]), 5, 4, w * 0.4); q = e; } };
    run([p[0] + (R() - 0.5) * 30, p[1] + 105, p[2] + (R() - 0.5) * 30], p, 20, 7, 1); this.bolts.push({ L, t: 0, power }); this.light(p, power);
  },
  light(p, power) { if (this.since < STORM.least && power < 1) return; const P = Player.p, w = minus(p, P); this.since = 0; this.flashT = 0; this.power = power * (Game.calm ? 0.45 : 1); this.boltD = V.norm([w[0], Math.max(18, V.len(w) * 0.28), w[2]]); },
  thunder(far, power) {
    const go = () => { if (!Game.running || Game.scene !== Speeder) return; const k = power * (far < 0.3 ? 1 : 0.55); if (far < 0.3) { Sound.burst(1.1, 6200, 700, 0.30); Sound.burst(0.9, 2600, 300, 0.5, 'bandpass'); } Sound.burst(1.2 * k, 420, 60, 2.4, 'lowpass'); Sound.tone(0.6 * k, 64, 26, 1.6); setTimeout(() => Sound.burst(0.7 * k, 260, 50, 2.6, 'lowpass'), 420); };
    far < 0.05 ? go() : setTimeout(go, far * 1000);
  },
  step(dt) {
    const S = Speeder, G = Game, P = Player, d = -P.p[2]; this.since += dt; this.flashT += dt; const f = this.flashT; this.flash = this.power * (f < 0.09 ? f / 0.09 : Math.exp(-(f - 0.09) * 3.4)); if (this.flash < 0.004) this.flash = 0; this.quake = damp(this.quake, 0, 5, dt);
    for (const b of this.bolts) b.t += dt; this.bolts = this.bolts.filter((b) => b.t < 0.42); if (this.kind === 'clear') return;
    const left = S.goalD - d, soft0 = this.kind === 'rain' ? 0.62 : 1, k = soft(STORM.from, STORM.from + STORM.over, d) * (1 - 0.80 * soft(0, 1, this.ease)); if (this.ease) this.ease = Math.min(1, this.ease + dt * 0.12); else if (left < 420 && !Tyrant.busy()) this.ease = 0.01;
    this.dark = damp(this.dark, k * soft0, 1.6, dt); this.wet = damp(this.wet, soft(STORM.from + 90, STORM.from + STORM.over + 60, d) * (this.ease ? 1 - this.ease : 1), 1.4, dt);
    if (d > STORM.from + 30 && !this.marked) { this.marked = true; Deck.mark('storm', this.kind); this.say = 4.5; G.sfx('空が、急に暗くなった…', 1.1); if (this.kind !== 'rain') this.thunder(0.4, 0.5); } this.say -= dt;
    if (G.dead || S.clear) return;
    // 遠くの稲妻
    if (this.kind !== 'rain' && this.dark > 0.55 && !this.ease && (this.next -= dt) <= 0 && this.since > STORM.least) { this.next = 4.5 + Math.random() * 4; this.far(); }
    const T = this.tree; if (T && T.state !== 'done') this.topple(T, d, dt);
  },
  far(at = 100 + Math.random() * 60, lat = (Math.random() < 0.5 ? -1 : 1) * (16 + Math.random() * 34), power = 0.62) { const s = Wild.spot(-Player.p[2] + at), x = s.p[0] + s.r[0] * lat, z = s.p[1] + s.r[1] * lat; this.strike([x, landAt(x, z) + 26, z], power); this.thunder(0.5 + at / 200, 0.8); },
  // 雷が巨木を打ち、燃えながら道へ倒れる
  topple(T, d, dt) {
    const S = Speeder, G = Game, left = T.d - d; if (T.state === 'stand') { if (left < (T.call || STORM.call) && left > 12) { T.state = 'fall'; T.t = 0; const top = [T.root[0], T.y + 17, T.root[1]]; this.strike(top, 1); this.thunder(0, 1); G.addShake(0.9); G.sfx(T.say || '落雷だ!!', 1.6); for (let i = 0; i < 40; i++) S.spark(plus(top, [0, -i * 0.3, 0]), 1, 22); S.boom(top, 3); this.say = 0; } return; }
    T.t += dt; if (T.state === 'fall' && T.t > 0.30 + STORM.fall) {
      T.state = 'lie'; T.t = 0; const base = Math.cos(T.a), s = -Math.sin(T.a), x = T.x, z = T.z; Fallen.list.push({ d: T.d, x, z, a: T.a, sl: T.sl, y: T.mid, high: T.high, r: STORM.thick, s: T.s, done: false, told: false, storm: true }); Fallen.list.sort((a, b) => a.d - b.d);
      G.addShake(0.8); Sound.thud(1); Sound.snap(1); Sound.burst(0.7, 500, 60, 0.9, 'lowpass'); for (let i = 0; i < 26; i++) { const u = (i / 26 - 0.3) * 40, p = [x + base * u, landAt(x + base * u, z + s * u) + 0.4, z + s * u]; S.spark(p, 2, 10); S.chips(p, 1); }
    }
    if (left < -170) T.state = 'done';
  },
  // 倒れている角度。はじめはゆっくり、だんだん速く
  lean(T) { if (T.state === 'stand') return Math.PI / 2; if (T.state !== 'fall') return T.lie + (T.t < 0.5 ? Math.abs(Math.sin(T.t * 9)) * 0.02 * (1 - T.t * 2) : 0); const k = clamp((T.t - 0.30) / STORM.fall, 0, 1); return lerp(Math.PI / 2, T.lie, Math.pow(k, 2.4)); },
  uniforms(u, gl) {
    if (!u.uStorm) return; const on = this.on(), S = Speeder, P = Player.p, T = this.tree, burn = on && T && (T.state === 'fall' && T.t > 0.05 || T.state === 'lie'); gl.uniform4f(u.uStorm, on ? this.dark : 0, on ? this.flash : 0, on ? this.wet : 0, on ? this.quake : 0); if (u.uBoltD) gl.uniform3fv(u.uBoltD, this.boltD);
    if (u.uHeadP) { const f = S.dir(S.yaw, -0.035 + S.nose * 0.5); gl.uniform3f(u.uHeadP, P[0] + f[0] * 1.6, P[1] + 0.25, P[2] + f[2] * 1.6); gl.uniform4f(u.uHeadD, f[0], f[1], f[2], on && !Game.dead ? this.dark : 0); }
    if (u.uFire) { if (!burn) gl.uniform4f(u.uFire, 0, 0, 0, 0); else { const l = this.lean(T), k = 12, y = T.y + Math.sin(l) * k + 1.5; gl.uniform4f(u.uFire, T.root[0] + Math.cos(T.a) * Math.cos(l) * k, y, T.root[1] - Math.sin(T.a) * Math.cos(l) * k, 1 + 0.18 * Math.sin(Game.time * 13) + 0.12 * Math.sin(Game.time * 23)); } }
  },
  draw() {
    if (!this.on() || !Game.cam) return; const X = Cosmos, t = Game.time, c = Game.cam, P = Player, T = this.tree;
    // 前照灯の光
    if (this.dark > 0.05 && !Game.dead && !Rear.back(Speeder)) { const f = Speeder.dir(), p = plus(P.p, f, 2.1); X.light(plus(p, [0, 0.05, 0]), 0.34, [3.2, 3.0, 2.4].map((x) => x * this.dark * 0.35)); }
    // 雨つぶ。目のまわりだけに降らせる
    if (this.wet > 0.03) {
      const n = Math.floor((Touch.on ? 190 : 330) * this.wet), v = P.v, w = [2.5 - v[0] * 0.0, -27, 1.0], s = V.norm([w[0] - v[0] * 0.42, w[1], w[2] - v[2] * 0.42]), a = s.map((x) => x * 0.42), k = 0.34 + this.flash * 1.1, col = [0.50 * k, 0.60 * k, 0.72 * k], m = (x, n) => ((x % n) + n) % n;
      for (let i = 0; i < n; i++) { const o = this.drops[i], x = c.eye[0] - 17 + m(o[0] + w[0] * t - c.eye[0], 34), y = c.eye[1] - 7 + m(o[1] + w[1] * o[3] * t - c.eye[1], 20), z = c.eye[2] - 17 + m(o[2] + w[2] * t - c.eye[2], 34); X.light([x, y, z], 0.014, col, 0, a); }
    }
    // 稲妻
    for (const b of this.bolts) { const k = (b.t < 0.04 ? b.t / 0.04 : Math.exp(-(b.t - 0.04) * 7)) * b.power * (Game.calm ? 0.5 : 1); for (const [p, q, w] of b.L) { const m = plus(p, q).map((x) => x / 2), a = minus(q, p).map((x) => x * 0.53); X.light(m, 0.42 * w, [5.5, 6.2, 8.5].map((x) => x * k * w), 0, a); if (w > 0.6) X.light(m, 2.6 * w, [0.10, 0.12, 0.19].map((x) => x * k), 0, a); } }
    if (!T || T.state === 'done') return;
    // 巨木と、その火
    if (Math.hypot(T.x - P.p[0], T.z - P.p[2]) > 260) return; const l = this.lean(T), q = Q.mul(Q.yaw(T.a), [0, 0, Math.sin(l / 2), Math.cos(l / 2)]), o = [T.root[0], T.y, T.root[1]], hot = T.state === 'stand' ? 0 : 1; Grove.put('boltTrunk', o, q, 1, { glow: hot * (1 + 0.3 * Math.sin(t * 9)), seed: 3 }); Grove.put('boltStump', [o[0], T.g - 0.4, o[2]], Q.yaw(T.a), [1, T.y - T.g + 0.7, 1], { glow: hot, seed: 4 });
    if (hot) { const age = T.state === 'fall' ? T.t : 9; for (let i = 0; i < 30; i++) { const u = 1 + (i * 0.618 % 1) * Math.min(27, 4 + age * 22), life = 0.75 + (i % 5) * 0.09, k = (t / life + i * 0.37) % 1, a = Q.rot(q, [u, 0, 0]), th = i * 2.4, p = plus(plus(o, a), [Math.cos(th) * 0.8, 0.8 + k * 2.6, Math.sin(th) * 0.8]); X.light(p, (0.75 + (i % 4) * 0.24) * (0.55 + 0.75 * k), [1, 1, 1], 2, null, clamp(0.10 + k * 0.85, 0, 1), i * 0.313 % 1); if (i % 3 === 0) X.light(plus(p, [Math.sin(t * 3 + i), 1.5 + k * 4, 0]), 0.05, [5, 1.8, 0.4], 0); } const m = plus(o, Q.rot(q, [12, 0, 0])); X.light(m, 9, [0.24, 0.085, 0.022]); }
  },
};
// 雷に打たれる巨木。根もとの折れ口が原点で、先は +X。木の皮は、森の幹と同じ絵を使う（材質の z が -2）
{
  const tau = Math.PI * 2, barkTube = (S, rows, seg, cu, cv) => { const G = rows.map(([x, r, y = 0, z = 0]) => Array.from({ length: seg + 1 }, (_, j) => { const a = j / seg * tau, k = r * (1 + 0.05 * Math.sin(a * 5 + x * 0.3) + 0.03 * Math.sin(a * 9 - x)); return [x, y + Math.cos(a) * k, z + Math.sin(a) * k]; })); for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < seg; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const p = G[i + a][j + b], an = (j + b) / seg * tau, burnt = 0.55 + 0.45 * soft(2, 16, rows[i + a][0]); S.d.push(...p, 0, Math.cos(an), Math.sin(an), burnt, burnt * 0.95, burnt * 0.9, (j + b) / seg * cu, rows[i + a][0] * cv, -2); } };
  const spikes = (S, R, x0, r, n, dir) => { for (let i = 0; i < n; i++) { const a = R() * tau, q = Math.sqrt(R()) * r * 0.92, l = 0.5 + R() * 2.0, y = Math.cos(a) * q, z = Math.sin(a) * q, w = 0.10 + R() * 0.16; S.tube([x0, y, z], [x0 + dir * l, y * 0.9 + (R() - 0.5) * 0.3, z * 0.9 + (R() - 0.5) * 0.3], w, 0.012, R() < 0.35 ? [0.05, 0.03, 0.02] : [0.34, 0.20, 0.10], [0.85, 0, 0], 5); } };
  const ember = (S, R, n, x0, x1, r) => { for (let i = 0; i < n; i++) { const a = R() * tau, x = lerp(x0, x1, R() * R()), k = r(x) * 1.045, l = 0.4 + R() * 1.8, da = (R() - 0.5) * 0.3, P = [0, 1, 2, 3].map((j) => [x + l * j / 3, Math.cos(a + da * j / 3 + 0.05 * Math.sin(j * 4 + i)) * k, Math.sin(a + da * j / 3 + 0.05 * Math.sin(j * 4 + i)) * k]); S.path(P, [0.004, 0.030, 0.022, 0.003], [1.0, 0.22, 0.03], [0.8, 0, 2.6], 4); } };
  const rad = (x) => STORM.thick * (1 - 0.42 * clamp(x / STORM.tree, 0, 1));
  Object.assign(BIKES, {
    boltTrunk() { const S = new Shape(), R = makeRng(61); barkTube(S, Array.from({ length: 24 }, (_, i) => { const x = i / 23 * STORM.tree; return [x, rad(x) * (i === 23 ? 0.05 : 1)]; }), 26, 4, 0.24); spikes(S, R, 0.2, STORM.thick, 46, -1); ember(S, R, 90, 0, 30, rad); for (let i = 0; i < 24; i++) { const x = 13 + i * 1.35, a = i * 2.4, l = 1.4 + R() * 4.2, r = rad(x), p = [x, Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9], e = [x + l * 0.35, p[1] + Math.cos(a) * l, p[2] + Math.sin(a) * l]; S.path([p, plus(p, minus(e, p), 0.5).map((v, k) => v + (k ? 0 : 0.15)), e], [0.15 + R() * 0.10, 0.09, 0.015], [0.07, 0.05, 0.038], [0.9, 0, 0], 6); } return S; },
    boltStump() { const S = new Shape(), R = makeRng(62), T = new Shape(); barkTube(T, [[0, 2.3], [0.06, 2.0], [0.16, 1.75], [0.35, 1.6], [1, 1.5]], 26, 4, 1.4); for (let i = 0; i < T.d.length; i += 12) { const [x, y, z, a, b, c] = T.d.slice(i, i + 6); S.d.push(y, x, -z, b, a, -c, ...T.d.slice(i + 6, i + 12)); } for (let i = 0; i < 34; i++) { const a = R() * tau, q = Math.sqrt(R()) * 1.4; S.tube([Math.cos(a) * q, 0.94, Math.sin(a) * q], [Math.cos(a) * q * 0.95, 1.04 + R() * 0.16, Math.sin(a) * q * 0.95], 0.16, 0.012, R() < 0.4 ? [0.05, 0.03, 0.02] : [0.34, 0.20, 0.10], [0.85, 0, 0], 5); } return S; },
  });
}
{
  // ---- 森の描き方に、嵐を足す ----
  const HEAD = `uniform vec4 uStorm, uFire, uHeadD; uniform vec3 uBoltD, uHeadP;
vec3 stormLit(vec3 p, vec3 n){ if(uStorm.x+uStorm.y<=0.0) return vec3(0.0); vec3 v = p-uHeadP; float l = length(v)+0.01; v /= l; float c = dot(v,uHeadD.xyz), s = 0.75*smoothstep(0.80,0.985,c)+0.55*smoothstep(0.965,0.998,c); vec3 r = vec3(4.7,4.3,3.4)*uHeadD.w*s*(0.25+0.75*abs(dot(n,v)))/(1.0+l*0.045+l*l*0.0011);
  r += vec3(0.62,0.80,0.95)*uHeadD.w*(0.30+0.70*max(dot(n,-v),0.0))*1.5/(1.0+l*l*0.022); r += vec3(1.05,1.25,1.65)*uStorm.y*(0.25+max(dot(n,uBoltD),0.0)*1.35); if(uFire.w>0.0){ vec3 f = uFire.xyz-p; float d = length(f)+0.01; r += vec3(5.2,1.9,0.50)*uFire.w*(0.35+0.65*max(dot(n,f/d),0.0))/(1.0+d*d*0.012); } return r; }
vec3 stormMist(vec3 d){ return vec3(0.0075,0.0125,0.0175)+vec3(0.022,0.032,0.042)*smoothstep(-0.05,0.55,d.y)+uStorm.y*vec3(0.24,0.30,0.42)*(0.35+1.3*pow(max(dot(d,uBoltD),0.0),4.0)); }
float sunAt(vec3 p){ `;
  // けものの皮。うろこの粒と、しわ。材質の z が -1 の面で、xy は皮にそった場所（m）
  const HIDE = `vec2 cell(vec2 q){ vec2 i = floor(q), f = fract(q); float a = 9.0, b = 9.0; for(int x=-1;x<2;x++) for(int y=-1;y<2;y++){ vec2 g = vec2(x,y), o = fract(sin(vec2(dot(i+g,vec2(127.1,311.7)),dot(i+g,vec2(269.5,183.3))))*43758.5453); float d = length(g+o*0.86-f); if(d<a){ b = a; a = d; } else if(d<b) b = d; } return vec2(a,b-a); }
void hide(inout vec3 n, inout vec3 alb, inout float ro){ vec2 q = vM.xy; float px = length(fwidth(q)), skin = 1.0-smoothstep(2.1,2.5,alb.r/(alb.g+alb.b+1e-4)), k1 = skin*(1.0-smoothstep(0.25,0.8,px*17.0)), k2 = skin*(1.0-smoothstep(0.25,0.8,px*46.0)), lo = texture(uTex,q*0.23).r, mi = texture(uTex,q*0.9+0.3).r; vec2 a = cell(q*vec2(15.0,17.5)+lo*3.0), b = cell(q*46.0); float w = smoothstep(0.02,0.30,a.y), z = smoothstep(0.03,0.34,b.y), fold = texture(uTex,q*vec2(1.3,0.22)).g;
  float H = (w*0.005+(0.5-a.x)*0.007)*k1+(z*0.002+(0.5-b.x)*0.0022)*k2+smoothstep(0.02,0.30,fold)*0.022*skin+mi*0.035; alb *= (0.70+0.75*lo)*(0.72+0.5*mi)*mix(1.0,0.68+0.36*w,k1)*mix(1.0,0.74+0.30*z,k2)*(0.60+0.40*smoothstep(0.0,0.22,fold));
  vec3 sx = dFdx(vW), sy = dFdy(vW), r1 = cross(sy,n), r2 = cross(n,sx); float dt = dot(sx,r1); vec3 g = sign(dt)*(dFdx(H)*r1+dFdy(H)*r2); n = normalize(abs(dt)*n-g*0.95); ro = mix(0.72,0.36,uStorm.z)+0.14*(1.0-w); }
`;
  const WATER = `if(uStorm.z>0.01){ float pd = uStorm.z*smoothstep(0.545,0.585,texture(uTex,p*0.019+0.15).r*0.75+m*0.25)*smoothstep(0.955,0.992,normalize(vN).y); c *= 1.0-0.38*uStorm.z; if(pd>0.0){ vec2 q = p*1.6; float e = 0.02, h0 = texture(uTex,q*0.35+uTime*vec2(0.21,0.17)).b+texture(uTex,q*0.61-uTime*vec2(0.19,0.27)).b; vec2 rp = vec2(texture(uTex,(q+vec2(e*9.0,0.0))*0.35+uTime*vec2(0.21,0.17)).b+texture(uTex,(q+vec2(e*9.0,0.0))*0.61-uTime*vec2(0.19,0.27)).b-h0,texture(uTex,(q+vec2(0.0,e*9.0))*0.35+uTime*vec2(0.21,0.17)).b+texture(uTex,(q+vec2(0.0,e*9.0))*0.61-uTime*vec2(0.19,0.27)).b-h0)*0.35/(1.0+dist*0.05);
    vec2 w2 = p-uEye.xz; float rr = length(w2); rp += w2/max(rr,0.1)*sin(rr*7.0-uTime*30.0)*0.16*uStorm.w; vec3 wn = normalize(vec3(rp.x,1.0,rp.y)), re = reflect(-v,wn); float fr = 0.05+0.75*pow(1.0-max(dot(v,wn),0.0),3.0); vec3 wc = alb*0.10*stormLit(vW,wn)+mist(re)*fr*2.2; vec3 fv = uFire.xyz-vW; wc += uFire.w*vec3(3.0,1.0,0.22)*pow(max(dot(re,normalize(fv)),0.0),60.0); wc += vec3(1.6,1.5,1.2)*uHeadD.w*pow(max(dot(normalize(re.xz+1e-4),-normalize(uHeadD.xz+1e-4)),0.0),8.0)*0.02; c = mix(c,wc,pd*0.92); } } `;
  const swap = [['float sunAt(vec3 p){ ', HEAD], ['return smoothstep(0.0,0.40,(g*1.20', 'return (1.0-uStorm.x)*smoothstep(0.0,0.40,(g*1.20'], ['vec3 mist(vec3 d){ ', 'vec3 mist(vec3 d){ if(uStorm.x>0.995) return stormMist(d); '], ['0.26*pow(s,26.0)); }', '0.26*pow(s,26.0))*(1.0-uStorm.x)+stormMist(d)*uStorm.x; }'], ['vec3 mist(vec3 d){ if(uStorm.x>0.995) return stormMist(d); float s = max(dot(d,uSun),0.0), u = clamp(d.y,-0.2,1.0); return mix(', 'vec3 mist(vec3 d){ if(uStorm.x>0.995) return stormMist(d); float s = max(dot(d,uSun),0.0), u = clamp(d.y,-0.2,1.0); return (1.0-uStorm.x)*mix('],
    ['vec3 sky(vec3 n){ return ', 'vec3 sky(vec3 n){ return uStorm.x*(vec3(0.010,0.015,0.020)+vec3(0.014,0.020,0.026)*n.y)+uStorm.y*vec3(0.26,0.32,0.43)*(0.6+0.4*n.y)+(1.0-0.94*uStorm.x)*'],
    ['o = veil(c,vW,1.0)', 'c += alb*stormLit(vW,n)*ao; o = veil(c,vW,1.0)'], ['o = veil(mix(c,', 'c += alb*stormLit(vW,n); o = veil(mix(c,'], ['max(sunAt(vW),0.10)', 'max(sunAt(vW),0.10*(1.0-uStorm.x))'], ['c += vec3(1.0,0.86,0.62)*', 'c += (1.0-uStorm.x)*vec3(1.0,0.86,0.62)*'], ['c += vec3(0.16,0.18,0.12)*', 'c += (1.0-0.88*uStorm.x)*vec3(0.16,0.18,0.12)*'],
    ['smoothstep(0.02,0.30,d.y));', 'smoothstep(0.02,0.30,d.y)); c = mix(c,m*2.1+vec3(0.006,0.009,0.012),uStorm.x);'], ['vec3 leaf = mix(', 'vec3 leaf = (1.0-0.93*uStorm.x)*mix('], ['s *= D/14.0;', 's *= D/14.0*(1.0-uStorm.x);'],
    ['uniform float uFlash, uSeed, uGlow;', 'uniform float uFlash, uSeed, uGlow; uniform sampler2D uBarkC;'], ['void main(){ vec3 n = normalize(vN), v = normalize(uEye-vW), alb = vC;', HIDE + 'void main(){ vec3 n = normalize(vN), v = normalize(uEye-vW), alb = vC;'], ['  if(vM.z<0.01){ float d = fbm', '  if(vM.z<-0.5&&vM.z>-1.5){ metal = 0.0; hide(n,alb,ro); } else if(vM.z<0.01){ float d = fbm'], ['  vec3 f0 = mix(vec3(0.045),alb,metal), h = normalize(v+uSun)', '  if(vM.z<-1.5){ vec4 bk = texture(uBarkC,vM.xy); alb = bk.rgb*bk.rgb*1.9*vC*vC; ro = 0.85; metal = 0.0; n = normalize(n+(vec3(dFdx(bk.a),dFdy(bk.a),0.0)*vec3(1.0,1.0,0.0))*1.6); }\n  vec3 f0 = mix(vec3(0.045),alb,metal), h = normalize(v+uSun)'], ['c += vC*vM.z*uGlow;', 'c += vC*max(vM.z,0.0)*uGlow;']];
  const mod = Grove.mod; Grove.mod = (s) => { const land = s.includes('uSoilC;'); s = mod(s); for (const [a, b] of swap) s = s.split(a).join(b); if (land) s = s.replace('c += alb*stormLit(vW,n)*ao; o = veil', (x) => 'c += alb*stormLit(vW,n)*ao; ' + WATER + 'o = veil'); return s; };
  const uni = Cliff.uniforms; Cliff.uniforms = function (u, gl) { uni.call(this, u, gl); Storm.uniforms(u, gl); };
  const old = { reset: Speeder.reset, step: Speeder.step, blasts: Speeder.blasts, tips: Speeder.tips }, mine = (S) => S === Speeder, G0 = { tree: Grove.tree, log: Grove.log }, F0 = { draw: Fallen.draw, at: Fallen.at }, B0 = Speeder.bird, M0 = { update: Sound.update };
  Speeder.reset = function (keep) { if (mine(this)) { Storm.kind = 'clear'; Storm.tree = null; } old.reset.call(this, keep); if (mine(this)) { Storm.reset(); Grove.trees.clear(); Grove.last = null; } };
  Speeder.step = function (dt, c) { old.step.call(this, dt, c); if (mine(this)) Storm.step(dt); };
  Speeder.blasts = function () { if (mine(this)) Storm.draw(); old.blasts.call(this); };
  Speeder.bird = function (dt) { if (mine(this) && Storm.dark > 0.4) return; B0.call(this, dt); };      // 嵐の間、鳥は鳴かない
  Speeder.tips = function () { if (mine(this) && Storm.say > 0 && Storm.on() && !Game.dead) return Storm.kind === 'rain' ? '<b>雨だ</b>地面がぬれてきた' : '<b>嵐が来る</b>前照灯と稲光で、道を見きわめろ'; return old.tips.call(this); };
  Grove.tree = function (i, k) { const key = i * 100003 + k, had = this.trees.has(key); let t = G0.tree.call(this, i, k); if (!had && t && this === Grove && Storm.on() && Storm.bare(t.x, t.z, t.r)) { t = null; this.trees.set(key, t); } return t; };
  Grove.log = function (i, k) { const g = G0.log.call(this, i, k), T = Storm.tree; return g && this === Grove && Storm.on() && T && Math.abs(g.z - T.z) < 60 && Math.abs(g.x - T.x) < 60 ? null : g; };
  Fallen.draw = function (put, see) { const L = this.list; this.list = L.filter((t) => !t.storm); try { F0.draw.call(this, put, see); } finally { this.list = L; } };
  Fallen.at = function (t, x, z) { const q = F0.at.call(this, t, x, z); if (t.storm && (q.along < -STORM.side - 1 || q.along > STORM.tree - STORM.side)) q.along = 1e4; return q; };
  // 雨の音。森を出ると消える
  Sound.update = function (...a) { M0.update.apply(this, a); if (!this.ctx) return; const k = Storm.on() ? Storm.wet : 0; if (!this.rainG) { if (!k) return; const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createBiquadFilter(); s.buffer = this.noise; s.loop = true; f.type = 'highpass'; f.frequency.value = 700; g.type = 'lowpass'; g.frequency.value = 5200; this.rainG = c.createGain(); this.rainG.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.rainG); this.rainG.connect(this.out); s.start(0, 0.7); } this.rainG.gain.setTargetAtTime(k * 0.15, this.ctx.currentTime, 0.3); };
}
