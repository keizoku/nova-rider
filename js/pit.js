'use strict';
// 荒野の砂漠にひそむ、巨大なすり鉢
//   砂漠の幅いっぱいに広がり、ふちはなだらかなので、ただの下り坂に見える。中ほどまで来ると足を取られ、内側の壁をぐるぐる回りだす
//   はじめは必ず、砂ごと底の近くまですべり落ちる（o.fall）。目の前に、巨大な食虫植物が飛び出して口をあける。そこから、もがいて抜け出す
//   のまれると、1度目は中ほどへ吐き出されてやり直し、2度目は谷の先へ投げ飛ばされる
//   はまると、足が砂に沈んで動けない。ジャンプの連打か左右の入力でもがくと抜けて走りだせる。1周したころに、もう一度つかまる
//   加速すると遠心力でふちへ上がり、1周より多く回って勢いがつくと、前へ飛び出せる。ジャンプは壁をけって勢いを足す
//   ビームを当て続けると植物は口を閉じてひるみ、しばらく引く力が弱まる
const PIT = { at: 235, r: 96, deep: 42, wake: 0.74, bite: 24, near: 9.5, hits: 8, daze: 3.2,
  rim: 56, slow: 15, fast: 54, rise: 0.42, drag: 0.45, pull: [31, 62], kick: [10, 4], turns: 1.6,
  mire: { push: 0.085, back: 0.16, sink: 1.15, slide: [2.3, 0.7], again: 0.8 },
  fall: { t: 2.7, r: 22, show: 0.70, stare: 1.5, spit: 34 } };      // 底へ落ちる時間、止まる半径、植物が出る時、にらみ合う時間、吐き出される半径
//      // 砂にはまる。1回もがいた時の進み、もどり、沈む深さ、底へ流される速さ、もう一度はまる周回      // 飛び出せる半径、速さ、速さのつき方と落ち方、引く力（ふち、底）、ジャンプの足し、必要な周回
{ const hew = Gorge.hew; Gorge.hew = function (short) { const end = hew.call(this, short), b = this.basin; if (b) { this.ant = { d: b.a + PIT.at, u: (this.rnd(2, 841) * 2 - 1) * 2, r: PIT.r, deep: PIT.deep }; this.cells.clear(); } return end; }; }
const Pit = {
  s: null, foe: { plant: true, kind: 'plant' },
  reset() { this.s = null; },
  // 食虫植物。飛び出す、口を開け閉めする、撃たれてひるむ
  stir(S, s, A, far, dt) {
    const G = Game; if (!s.hide) s.up = Math.min(1, s.up + dt / 0.8); s.daze -= dt; s.chew -= dt; s.flash -= dt; s.snap -= dt; const at = this.root(A), y = Gorge.floor(A.d, A.u);
    if (s.up >= 1 && s.daze <= 0 && s.chew <= 0 && s.snap < -1.6 && far < 34 && far > 11) { s.snap = 0.5; Sound.burst(0.5, 700, 120, 0.22, 'lowpass'); Sound.thud(0.5); }      // 近くを通ると、かみつくしぐさ
    const want = s.daze > 0 ? 0.12 : s.chew > 0 ? 0.10 + 0.24 * Math.max(0, Math.sin(s.chew * 13)) : s.snap > 0 ? (s.snap > 0.3 ? 0.05 : 0.8) : 0.90 + 0.10 * Math.sin(s.t * 2.1); s.open = damp(s.open, want * s.up, s.snap > 0.3 || s.chew > 0 ? 26 : 7, dt);
    for (const b of S.bolts) if (b.mine && b.t < b.life) { const m = [at[0], y + 5, at[2]], w = minus(m, b.p), l = V.len(b.v), k = clamp(V.dot(w, b.v) / l, 0, l * dt); if (V.len(w.map((x, i) => x - b.v[i] / l * k)) > 6.5) continue; b.t = 99; S.spark(b.p, 5, 8); s.flash = 0.1; if (s.daze > 0 || s.up < 1) continue; if (++s.shot >= PIT.hits) { s.shot = 0; s.daze = PIT.daze; G.score += 200; G.sfx('植物がひるんだ!!', 1.4); Wild.roar(0.7); } }
  },
  root: (A) => [Gorge.cx(A.d) + A.u, Gorge.floor(A.d, A.u), -A.d],
  // ---- 絵。1枚の写真（photo/plant.jpg。上が色、下が形）に奥行きをつけ、葉、触手、口を動かす ----
  pic: undefined, grid: [72, 56], size: 0.030, tilt: 0.60,
  init() {
    if (this.pic !== undefined) return; this.pic = null; const gl = Render.gl, [N, M] = this.grid, W = 1032, H = 788, S = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, idx = [], c = Math.cos(this.tilt), n = Math.sin(this.tilt); this.pts = [];
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
      // 口は立ち上がった器、葉は地面に広がる輪として、奥行き w を決める
      const x = 64 + i / N * W, y = 52 + j / M * H, X = x - 577, V0 = 478 - y, e = Math.hypot(X / 232, (y - 335) / (y < 335 ? 262 : 205)), mouth = 1 - S(0.98, 1.34, e), leaf = clamp((62 + 55 * Math.sin(clamp((Math.hypot(X, V0 / 0.62) - 150) / 380, 0, 1) * Math.PI) - V0 * c) / n, -330, 640), cup = lerp(225, -15, S(-40, 340, V0)) - 150 * (1 - S(0.15, 0.92, e));
      this.pts.push({ X, V: V0, w: lerp(leaf, cup, mouth), m: mouth, jaw: mouth * S(505, 440, y) || 0, up: mouth * S(-15, 90, V0), far: clamp((Math.hypot(X, V0 / 0.62) - 200) / 360, 0, 1) * (1 - mouth), ph: Math.atan2(V0, X) * 3, arm: (1 - mouth) * S(230, 270, Math.abs(X)) * (1 - S(410, 450, Math.abs(X))) * S(285, 320, y) * (1 - S(490, 530, y)) });
      if (i < N && j < M) { const k = j * (N + 1) + i; idx.push(k, k + 1, k + N + 2, k, k + N + 2, k + N + 1); }
    }
    this.data = new Float32Array(this.pts.length * 5); this.pts.forEach((p, i) => { this.data[i * 5 + 3] = (p.X + 577 - 64) / W; this.data[i * 5 + 4] = (478 - p.V - 52) / H; }); this.count = idx.length;
    this.vao = gl.createVertexArray(); this.buf = gl.createBuffer(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); gl.bindVertexArray(null);
    this.prog = Render.program(COSMOS_HEAD + 'layout(location=0) in vec3 aP; layout(location=1) in vec2 aU; uniform mat4 uVP; out vec3 vW; out vec2 vU; void main(){ vW = aP; vU = aU; gl_Position = uVP*vec4(aP,1.0); }',
      COSMOS_HEAD + 'in vec3 vW; in vec2 vU; out vec4 o; uniform sampler2D uPic; uniform vec3 uMode, uTone; uniform float uBase;' + COSMOS_GLSL + SAND_GLSL + `
void main(){ vec2 q = clamp(vU,vec2(0.002),vec2(0.998)); float a = smoothstep(0.12,0.88,texture(uPic,vec2(q.x,0.5+q.y*0.5)).r);
  if(uMode.x>1.5){ a *= uMode.y; if(a<0.01) discard; o = vec4(vec3(0.060,0.032,0.014)*a,a); return; }      // 砂に落ちる影
  if(uMode.x<0.5){ if(a<0.6) discard; } else if(a<0.02||a>=0.6) discard;
  vec3 c = pow(texture(uPic,vec2(q.x,q.y*0.5)).rgb,vec3(2.2))*uTone; float s = smoothstep(1.3,0.0,vW.y-uBase); c = mix(c,vec3(0.40,0.25,0.13)*uTone,s*0.35);
  c = mix(c,vec3(2.8,1.9,1.1),uMode.z); vec4 v = veil(c,vW,-1.0); o = uMode.x<0.5?v:vec4(v.rgb*a,a); }`);
    const im = new Image(); im.onload = () => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindTexture(gl.TEXTURE_2D, null); this.pic = t; }; im.src = window.PHOTO_DATA ? 'data:image/jpeg;base64,' + PHOTO_DATA.plant : `photo/plant.jpg?v=${PHOTO_V.plant}`;
  },
  // 写真の点を、世界の中の場所にする。体は、ゆっくり見る人の方へ向く
  pose(A, s, eye) {
    const o = this.root(A), D = this.data, t = s.t, z = this.size, c = Math.cos(this.tilt), n = Math.sin(this.tilt), g = Math.atan2(eye[0] - o[0], eye[2] - o[2]), fx = Math.sin(g), fz = Math.cos(g), k = s.up, rise = 1 - Math.pow(1 - k, 3), wide = 0.35 + 0.65 * rise, sink = (1 - rise) * 13, shut = 1 - s.open, hit = s.flash > 0 ? Math.sin(t * 90) * 5 : 0, pant = Math.sin(t * 2.1) * 5;
    this.pts.forEach((p, i) => {
      let X = p.X * (1 + p.m * 0.015 * Math.sin(t * 2.1)) + hit * p.m, v = p.V + pant * p.m * 0.6, w = p.w;
      if (p.up > 0) { const f = shut * p.up; v -= f * (p.V + 20) * 0.80; w += f * 150; }                                                                       // 上の口が、前へかぶさる
      if (p.far > 0) { const q = Math.sin(t * 1.5 + p.ph) * 15 + Math.sin(t * 0.8 + p.ph * 0.6) * 9; v += p.far * p.far * (q + (s.daze > 0 ? 45 : s.snap > 0 ? 34 : 0)); }      // 葉がうねる
      if (p.arm > 0) { v += p.arm * Math.sin(t * 3.4 + X * 0.03) * 17; X += p.arm * Math.cos(t * 2.7 + v * 0.03) * 12; }                                        // 触手がくねる
      const y = (v * c + w * n) * z, f = (-v * n + w * c) * z * wide, r = X * z * wide, x = o[0] + fz * r + fx * f, q = o[2] - fx * r + fz * f, lift = Gorge.floor(-q, x - Gorge.cx(-q)) - o[1];
      D[i * 5] = x; D[i * 5 + 1] = o[1] + y * (0.6 + 0.4 * rise) + lift * (1 - p.m * 0.55) - sink; D[i * 5 + 2] = q;
    });
    return o;
  },
  paint(vp, cam) {
    const s = this.s, A = Gorge.ant; if (!this.pic || !A || !s || s.up <= 0 || !Gorge.sandy()) return; const gl = Render.gl, u = this.prog.u, L = Bend.sun(), D = this.data, o = this.pose(A, s, cam.p); gl.useProgram(this.prog.p); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.p); gl.uniform3fv(u.uSun, L); gl.uniform1i(u.uPic, 3); gl.uniform1f(u.uBase, o[1]); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.pic); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    const send = (m, k, f) => { gl.bufferSubData(gl.ARRAY_BUFFER, 0, D); gl.uniform3f(u.uMode, m, k, f); gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0); }, f = s.flash > 0 ? 0.22 : 0, keep = D.slice();
    gl.uniform3f(u.uTone, 1.0, 0.90, 0.74);
    // 影。先に、砂の上へ落とす
    gl.enable(gl.BLEND); gl.depthMask(false); for (let i = 0; i < D.length; i += 5) { const g = Gorge.floor(-D[i + 2], D[i] - Gorge.cx(-D[i + 2])), t = Math.max(0, D[i + 1] - g) / Math.max(0.45, L[1]); D[i] -= L[0] * t; D[i + 2] -= L[2] * t; D[i + 1] = Gorge.floor(-D[i + 2], D[i] - Gorge.cx(-D[i + 2])) + 0.12; } gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-4, -8); send(2, 0.55 * s.up, 0); gl.disable(gl.POLYGON_OFFSET_FILL); D.set(keep);
    gl.disable(gl.BLEND); gl.depthMask(true); send(0, 1, f); gl.enable(gl.BLEND); gl.depthMask(false); send(1, 1, f); gl.disable(gl.BLEND); gl.bindVertexArray(null); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
  },
  // ---- すり鉢の内側を回る。o = { a 角度, R 半径, w 回る向き, v 速さ, b 進む向きのずれ, slip すべり落ちる勢い, turn 回った角度 } ----
  catch(S, s, A) {
    const c = this.root(A), P = Player.p, x = P[0] - c[0], z = P[2] - c[2], a = Math.atan2(z, x), h = [-Math.sin(S.yaw), -Math.cos(S.yaw)], t = -Math.sin(a) * h[0] + Math.cos(a) * h[1], w = Math.abs(t) > 0.12 ? Math.sign(t) : x > 0 ? -1 : 1;
    s.orb = { a, R: Math.hypot(x, z), w, v: Math.min(S.speed, 27), b: Math.atan2(-(Math.cos(a) * h[0] + Math.sin(a) * h[1]), w * t), slip: 11, turn: 0, lap: 0, hop: 0, vz: 0, z: 0, cool: 0, near: 0, fall: { t: 0, R: Math.hypot(x, z), seen: false }, gaze: 0 }; Game.sfx('砂がくずれる!!', 1.6); Sound.landslide(0.9); Game.addShake(0.6);
    S.whirl = S.skid = S.twirl = 0; S.burst = 0; for (const e of S.foes) if (e.hp > 0 && !e.gone) { if (e.kind === 'hawk' || e.kind === 'bike' || e.kind === 'scout') { e.gone = true; e.hp = 0; } else S.fell(e, [0, -4, 0]); } S.foes = S.foes.filter((e) => e.hp > 0); S.squawk([0.09, 0.09, 0.3], 1.2, 1, true);
  },
  // 砂に足を取られる。k = もがいて抜け出すまでの進み
  bog(S, o, k) { o.mire = { k, t: 0, side: 0, jolt: 0, way: 1 }; o.sank = o.sank || 0; o.b *= 0.3; S.buffer = 0; const G = Game; G.sfx(k ? 'また足を取られた!!' : '足が砂にはまった!!', 1.7); Sound.thud(1); Sound.burst(0.7, 420, 90, 0.8, 'lowpass'); G.addShake(0.5); S.squawk([0.09, 0.09, 0.3], 0.9, 1, true); for (let n = 0; n < 18; n++) S.puff(plus(Player.p, [(Math.random() - 0.5) * 4, 0.3, (Math.random() - 0.5) * 4]), 2.2); },
  struggle(S, o, dt, c, s) {
    const M = PIT.mire, m = o.mire, P = Player, side = Math.abs(c.x) > 0.5 ? Math.sign(c.x) : 0; let hit = 0; m.t += dt; m.jolt = Math.max(0, m.jolt - dt * 5); if (S.buffer > 0) { S.buffer = 0; hit = 1; } if (side && side !== m.side) { if (m.side) hit = Math.max(hit, 0.7); m.side = side; }
    m.k = clamp(m.k - M.back * dt * (s.daze > 0 ? 0.4 : 1), 0, 1); if (hit) { m.k += M.push * hit; m.jolt = 1; m.way = -m.way; Sound.thud(0.35); Sound.burst(0.3, 900, 260, 0.16, 'lowpass'); for (let n = 0; n < 7; n++) S.puff(plus(P.p, [(Math.random() - 0.5) * 2.6, 0.4, (Math.random() - 0.5) * 2.6]), 1.3); }
    o.v = damp(o.v, 2.5, 3.2, dt); o.slip = damp(o.slip, 0, 4, dt); o.sank = damp(o.sank, M.sink * (1 - m.k * 0.55), m.t < 0.8 ? 3.5 : 7, dt); o.dr = 0; o.R -= (lerp(M.slide[0], M.slide[1], m.k) * (s.daze > 0 ? 0.4 : 1) + o.slip * 0.35) * dt;
    if (m.k >= 1) { o.mire = null; o.v = 36; o.slip = 0; o.dr = 9; o.turn = Math.max(o.turn, 0); o.free = 1.6; o.vz = 7; o.z = 0.06; o.cool = 0.4; Game.sfx('抜けた、走れ!!', 1.5); Sound.whoosh(0.9); Sound.wing(); S.squawk([0.1, 0.3], 1.15, 1, true); for (let n = 0; n < 24; n++) S.puff(plus(P.p, [(Math.random() - 0.5) * 5, Math.random() * 1.5, (Math.random() - 0.5) * 5]), 2.4); }
  },
  // 砂ごと底へすべり落ち、目の前に食虫植物が飛び出す。この間は、どうにもできない
  tumble(S, o, dt, s, A) {
    const F = PIT.fall, f = o.fall, P = Player, G = Game; f.t += dt; const q = Math.min(1, f.t / F.t), e = q * q * (2.2 - 1.2 * q); o.R = lerp(f.R, F.r, e); o.v = lerp(24, 3, q * q); o.slip = 0; o.dr = 0; o.sank = damp(o.sank || 0, q < 1 ? 0.55 + 0.25 * Math.sin(f.t * 11) : PIT.mire.sink, 5, dt); S.buffer = 0; o.gaze = damp(o.gaze, q > 0.35 ? 1 : 0, 3.4, dt);
    if (q < 1) { if (!G.calm) G.shake = Math.max(G.shake, 0.3 + q * 0.25); for (let n = 0; n < 2; n++) if (Math.random() < dt * 60) { S.puff(plus(P.p, [(Math.random() - 0.5) * 7, 0.3, (Math.random() - 0.5) * 7]), 2.2); } if (Math.random() < dt * 14) S.chips(plus(P.p, [(Math.random() - 0.5) * 3, 0.4, 0]), 2); }
    if (!f.seen && q > F.show) { f.seen = true; s.hide = false; this.erupt(S, A); G.sfx('うわーっ、食虫植物だ!!', 1.9); Wild.roar(1); G.addShake(1); Sound.burst(0.9, 260, 70, 1.8, 'lowpass'); S.squawk([0.09, 0.09, 0.09, 0.5], 1.25, 1, true); s.snap = -0.4; }
    if (f.t > F.t + F.stare) { o.fall = null; o.turn = o.lap = 0; this.bog(S, o, 0); }
  },
  erupt(S, A) { for (let i = 0; i < 60; i++) { const a = i * 2.4, r = 3 + Math.random() * 11, d = A.d + Math.cos(a) * r, u = A.u + Math.sin(a) * r; S.puff([Gorge.cx(d) + u, Gorge.floor(d, u) + 1, -d], 3.4); const w = S.dust[S.dust.length - 1]; if (w) { w.v = [Math.sin(a) * 9, 9 + Math.random() * 13, -Math.cos(a) * 9]; w.life = 1.6; } } },
  leave(S, s) { s.orb = null; s.done = 1; const y = Gorge.yaw(S.d), P = Player; S.yaw = y + clamp(wrap(S.yaw - y), -0.6, 0.6); P.yaw = S.py = y; S.slide = 0; S.camUp = 0; S.steer = 0; if (S.cam) S.cam.yaw = y + wrap(S.cam.yaw - y); },
  orbit(S, s, A, dt, c) {
    const C = PIT, G = Game, P = Player, o = s.orb, m = this.root(A), up = (c.boost || S.burst > 0) && !c.slow; G.time += dt; S.tip += dt; S.hurtT -= dt; S.kickCool -= dt; S.burst -= dt; S.safe -= dt; S.buffer -= dt; S.fade = Math.max(0, S.fade - dt * 1.6); S.recoil = Math.max(0, S.recoil - dt * 7); S.callT = Math.max(0, S.callT - dt); S.wait = Math.max(S.wait, 1); S.trap = Math.max(S.trap, 4); S.fast = up; S.drop = false; S.kickT = -9;
    // 速さと、遠心力。引く力は、底に近いほど強い
    const k = clamp(1 - o.R / 62, 0, 1), pull = lerp(C.pull[0], C.pull[1], k) * (s.daze > 0 ? 0.45 : 1); const stuck = !!(o.mire || o.fall); o.cool -= dt; o.free = Math.max(0, (o.free || 0) - dt); if (!o.fall) o.gaze = damp(o.gaze || 0, o.mire && !o.twice ? 0.75 : 0, 3, dt); if (o.fall) this.tumble(S, o, dt, s, A); else if (stuck) this.struggle(S, o, dt, c, s); else { o.v = damp(o.v, up ? C.fast : C.slow, up ? C.rise : C.drag, dt); o.sank = damp(o.sank, 0, 9, dt); if (!o.twice && o.turn > C.mire.again * 6.283 && o.R > 33 && o.z <= 0) { o.twice = 1; this.bog(S, o, 0.38); } } o.slip = damp(o.slip, 0, 1.0, dt); o.b = damp(o.b, 0, 1.9, dt);
    if (!o.mire && S.buffer > 0 && o.cool <= 0 && o.z <= 0.05) { S.buffer = 0; o.cool = 0.85; o.vz = 8; o.v = Math.min(C.fast + 3, o.v + C.kick[up ? 1 : 0]); o.slip -= 5; Sound.whoosh(0.6); Sound.wing(); for (let i = 0; i < 9; i++) S.puff(plus(P.p, [(Math.random() - 0.5) * 3, 0.3, (Math.random() - 0.5) * 3]), 1.8); }
    o.vz -= 22 * dt; o.z += o.vz * dt; if (o.z <= 0) { if (o.vz < -5) { Sound.thud(0.4); S.crouch = 0.4; } o.z = 0; o.vz = 0; }
    const out = clamp((o.v * o.v * Math.cos(o.b) / o.R - pull * (1 - 0.55 * Math.min(1, o.free))) * 0.42, -8.5, 10); if (!stuck) { o.dr = damp(o.dr || 0, out, 3, dt); o.R += (o.dr - o.slip - Math.max(0, Math.sin(o.b)) * o.v * 0.5) * dt; } const ready = o.turn > C.turns * 6.283 && o.v > 40; o.R = Math.min(o.R, C.rim + 5 + Math.max(0, o.R - C.rim - 5) * 0.97); const da = o.w * o.v * Math.cos(o.b) / Math.max(6, o.R) * dt; o.a += da; o.turn += Math.abs(da);
    if (Math.floor(o.turn / 6.283) > o.lap && o.lap < 9) { o.lap++; G.sfx(o.lap + '周!!', 1.1); Sound.tone(0.14, 520 + o.lap * 130, 700 + o.lap * 160, 0.16, 'square'); }
    // 体を置く
    const T = [-Math.sin(o.a) * o.w, Math.cos(o.a) * o.w], I = [-Math.cos(o.a), -Math.sin(o.a)], y0 = Math.atan2(-T[0], -T[1]), i = Math.sign(-Math.cos(y0) * I[0] + Math.sin(y0) * I[1]) || 1, old = P.p, x = m[0] + Math.cos(o.a) * o.R, z = m[2] + Math.sin(o.a) * o.R; S.d = -z; S.u = x - Gorge.cx(S.d); const g = Gorge.floor(S.d, S.u); S.h = g + o.z - o.sank; P.p = [x, S.h, z]; P.v = P.p.map((q, n) => (q - old[n]) / dt); P.pitch = 0;
    const was = S.yaw; S.yaw += wrap(y0 + i * o.b - S.yaw) * (1 - Math.exp(-10 * dt)); const look = S.yaw + wrap(Math.atan2(-I[0], -I[1]) - S.yaw) * lerp(0.27, 0.94, o.gaze || 0); S.py += wrap(look - S.py) * (1 - Math.exp(-5 * dt)); P.yaw = S.py; S.spin = (S.yaw - was) / dt; S.speed = o.v; S.air = o.z > 0.15; S.vh = o.vz; S.gliding = false; if (S.cam) { S.cam.u = S.u; S.cam.yaw = S.py + wrap(S.cam.yaw - S.py); }
    S.roll = damp(S.roll, i * clamp(0.16 + o.v * 0.007, 0, 0.5), 5, dt); if (o.fall && o.fall.t < C.fall.t) S.roll += Math.sin(o.fall.t * 9) * 2.4 * dt; S.lift = damp(S.lift || 0, 0, 5, dt); S.camUp = damp(S.camUp || 0, lerp(-0.13, -0.10, o.gaze || 0), 3, dt); S.camFar = damp(S.camFar || 0, lerp(2.4, 5.5, o.gaze || 0), 3, dt); S.camRise = damp(S.camRise || 0, lerp(1.6, 3.4, o.gaze || 0), 3, dt); if (o.mire) { S.roll += o.mire.jolt * o.mire.way * 6 * dt; S.wingK = damp(S.wingK, 0.35 + o.mire.jolt * 0.65, 16, dt); } S.crouch = damp(S.crouch, o.mire ? 0.35 : 0, 6, dt); if (!o.mire) S.wingK = damp(S.wingK, S.air ? 0.9 : clamp((o.v - 12) / 60, 0, 0.6), 9, dt);
    if (!S.air) { S.phase += dt * (o.fall ? 2.6 : o.mire ? 1.1 + o.mire.jolt * 2.4 : GAIT.of(o.v, BIRD.size).cad); const n = Math.floor(S.phase * 2); if (n !== S.step0) { S.step0 = n; Sound.step(clamp(o.v / 30, 0.4, 1.2)); S.puff(plus(P.p, [-T[0] * 0.8, 0.2, -T[1] * 0.8]), 1.3); } if (Math.random() < dt * o.v) { S.puff(plus(P.p, [-I[0] * 1.2, 0.3, -I[1] * 1.2]), 1.1); const w = S.dust[S.dust.length - 1]; if (w) w.v = [-I[0] * o.v * 0.3 - T[0] * 4, 3.5, -I[1] * o.v * 0.3 - T[1] * 4]; } }
    if ((s.sand -= dt) < 0) { s.sand = 0.22; Sound.burst(0.22 + k * 0.32, 700 + o.v * 14, 300, 0.3, 'lowpass'); } if (!G.calm) G.shake = Math.max(G.shake, 0.06 + k * 0.30);
    // のまれる
    if (o.R < C.near && !s.spat) { s.spat = 1; s.chew = 1.2; s.hit = 1; G.inv = 0; G.sfx('ガブッ!!', 1.8); S.hurt(C.bite, P.p); Sound.thud(1); Wild.roar(0.8); G.addShake(1); for (let n = 0; n < 26; n++) S.puff(plus(P.p, [(Math.random() - 0.5) * 8, Math.random() * 2, (Math.random() - 0.5) * 8]), 2.8); if (!G.dead) { this.bog(S, o, 0.25); o.R = C.fall.spit; o.z = 4; o.vz = 5; o.sank = 0; o.turn = o.lap = 0; o.twice = 0; S.cam = null; G.sfx('ぺっ、と吐き出された! もう一度だ!', 1.5); } }
    else if (o.R < C.near) { this.leave(S, s); s.chew = 1.5; s.hit = 1; G.inv = 0; G.sfx('ガブッ!!', 1.8); S.hurt(C.bite, P.p); Sound.thud(1); Wild.roar(0.8); G.addShake(1); for (let n = 0; n < 26; n++) S.puff(plus(P.p, [(Math.random() - 0.5) * 8, Math.random() * 2, (Math.random() - 0.5) * 8]), 2.8); if (!G.dead) { G.sfx('のみこまれて、投げ飛ばされた!', 1.5); S.air = true; S.vh = 30; S.float = BIRD.glide; S.speed = 36; } }
    // 勢いがつき、前を向いた時に、ふちから飛び出す
    else if (ready && o.R > C.rim) { if (!o.near) { o.near = 1; G.sfx('いける、飛び出すぞ!!', 1.4); S.squawk([0.1, 0.3], 1.1, 1, true); } if (Math.abs(wrap(S.yaw - Gorge.yaw(S.d))) < 0.42) { this.leave(S, s); S.speed = Math.max(46, o.v); S.burst = 1.6; S.air = true; S.vh = 17; S.float = BIRD.glide; G.sfx('遠心力で飛び出した!!', 1.7); Sound.whoosh(1); Sound.burst(0.5, 260, 1900, 0.9); Sound.wing(); G.addShake(0.4); for (let n = 0; n < 20; n++) S.puff(plus(P.p, [(Math.random() - 0.5) * 6, Math.random() * 2, (Math.random() - 0.5) * 6]), 2.4); } }
    // 撃つ、火花、破片
    S.aim(); S.cool -= dt; S.energy = Math.min(100, S.energy + (c.fire ? 9 : 34) * dt); if (c.fire && S.cool <= 0 && !G.dead) { if (S.energy > 4) S.shoot(); else { S.cool = 0.5; Sound.empty(); } } S.fly(dt); if (S.note && (S.note.t -= dt) <= 0) S.note = null; S.tail = null;
    for (const w of S.wrecks) { w.t += dt; w.v[1] -= 22 * dt; for (let n = 0; n < 3; n++) w.p[n] += w.v[n] * dt; w.a += w.w * dt; } S.wrecks = S.wrecks.filter((w) => w.t < 2.6);
    for (const b of S.bits) { b.t += dt; b.v[1] -= 14 * dt; for (let n = 0; n < 3; n++) b.p[n] += b.v[n] * dt; } S.bits = S.bits.filter((b) => b.t < b.life).slice(-300); for (const b of S.booms) b.t += dt; S.booms = S.booms.filter((b) => b.t < b.life); for (const b of S.dust) { b.t += dt; for (let n = 0; n < 3; n++) b.p[n] += b.v[n] * dt; } S.dust = S.dust.filter((b) => b.t < b.life).slice(-130);
  },
  // 今いる所。0 がふち、1 が底
  deep(S) { const A = Gorge.ant; return A ? clamp(1 - Math.hypot(A.d - S.d, A.u - S.u) / A.r, 0, 1) : 0; },
  step(S, dt) {
    const A = Gorge.ant, G = Game, C = PIT; if (!A || S.clear || G.dead) return; const x = A.d - S.d, y = A.u - S.u, far = Math.hypot(x, y) || 1, s = this.s || (this.s = { t: 0, bit: 0, sand: 0, on: 0, hide: true, up: 0, open: 0, snap: 0, daze: 0, shot: 0, flash: 0, chew: 0 }), P = Player.p; if (x > A.r && S.d > Gorge.basin.a - 40) S.wait = Math.max(S.wait, 1); if (Math.abs(x) > A.r + 40) return; s.t += dt; s.bit -= dt; S.wait = Math.max(S.wait, 1); S.trap = Math.max(S.trap, 4);
    const inn = far < A.r * C.wake; if (inn && !s.on && x > 0) { s.on = 1; G.sfx('しまった、すり鉢だ!!', 1.7); Wild.roar(0.5); G.addShake(0.5); Sound.burst(0.8, 260, 70, 1.8, 'lowpass'); } if (!s.on) return;
    const k = clamp(1 - far / (A.r * C.wake), 0, 1); this.stir(S, s, A, far, dt);
    // 植物のまわりにふき上がる砂と、流れおちる砂
    if (!s.hide && Math.random() < dt * 9) { const a = Math.random() * 6.28, r = 13 + Math.random() * 6, d = A.d + Math.cos(a) * r, u = A.u + Math.sin(a) * r; S.puff([Gorge.cx(d) + u, Gorge.floor(d, u) + 0.4, -d], 1.8); }
    if (inn && Math.random() < dt * (20 + k * 40)) { const d = S.d + 4 + Math.random() * 22, u = S.u + (Math.random() - 0.5) * 26, q = Math.hypot(A.d - d, A.u - u) || 1; S.puff([Gorge.cx(d) + u, Gorge.floor(d, u) + 0.3, -d], 1.2); const w = S.dust[S.dust.length - 1]; if (w) w.v = [(A.u - u) / q * 9, 0.6, -(A.d - d) / q * 9]; }
    if (inn && S.air && !s.orb && !s.done && !S.drop) { S.float = 0; S.vh -= 24 * dt; }      // 上を飛びこせない。流れる砂の風が、下へ引く
    if (inn && !S.air && !s.orb && !s.done && !S.drop) this.catch(S, s, A);
    if (!s.out && x < -A.r * 0.55) { s.out = 1; G.score += s.hit ? 100 : 500; G.sfx(s.hit ? 'すり鉢から抜け出した' : 'すり鉢を抜けた!!', 1.4); if (!s.hit) G.heal(20); }
    for (const e of S.foes) if (e.hp > 0 && !e.gone && e.kind !== 'hawk' && e.kind !== 'bike' && Math.hypot(e.d - A.d, e.u - A.u) < 22) { G.sfx('すり鉢に落ちた!!', 1.2); S.fell(e, [0, -4, 0]); }
  },
};
{ const f = Cosmos.sparks; Cosmos.sparks = function (vp, cam) { if (Pit.s && Game.scene === Strider) Pit.paint(vp, cam); f.call(this, vp, cam); }; }
{ const S0 = { step: Strider.step, reset: Strider.reset, tips: Strider.tips, aim: Strider.aim, mid: Strider.mid, hud: Strider.hud }; Object.assign(Strider, {
  reset(keep) { Pit.reset(); S0.reset.call(this, keep); if (this === Strider && Render.gl) Pit.init(); },
  // 敵がいなければ、食虫植物にねらいが合う
  aim() { S0.aim.call(this); const s = Pit.s, A = Gorge.ant; if (this !== Strider || this.target || !A || !s || s.up < 1 || s.daze > 0 || s.out) return; const o = Pit.root(A), d = this.dir(Player.yaw), x = o[0] - Player.p[0], z = o[2] - Player.p[2], l = Math.hypot(x, z); if (l > 6 && l < 90 && (s.orb || Math.acos(clamp((x * d[0] + z * d[2]) / l, -1, 1)) < 0.14 + 4 / l)) this.target = Object.assign(Pit.foe, { p: o, hp: 1, r: 5, size: 5, v: [0, 0, 0] }); },
  mid(e) { return e === Pit.foe ? plus(e.p, [0, 5, 0]) : S0.mid.call(this, e); },
  step(dt, c) { const s = Pit.s; if (this === Strider && s && s.orb && !Game.dead) Pit.orbit(this, s, Gorge.ant, dt, c); else S0.step.call(this, dt, c); if (this === Strider && Gorge.sandy()) Pit.step(this, dt); },
  hud() { S0.hud.call(this); if (this !== Strider) return; const m = !Game.dead && Pit.s?.orb?.mire, el = $('grip'); if (!m && !this.bogged) return; this.bogged = !!m; el.hidden = !m; document.body.classList.toggle('gripping', !!m); el.firstElementChild.textContent = m ? 'もがけ!' : '押し返せ!'; if (m) { el.lastElementChild.firstElementChild.style.transform = `scaleX(${clamp(m.k, 0, 1)})`; el.classList.toggle('bad', Pit.s.orb.R < 32); } },
  tips() { const s = Pit.s, A = Gorge.ant; if (this !== Strider || !A || !s || !s.on || s.out || this.drop || Game.dead || this.clear) return S0.tips.call(this); const T = Touch.on; if (!s.orb) return S0.tips.call(this); if (s.orb.fall) return s.orb.fall.seen ? '<b>巨大な食虫植物だ！</b>のまれる前に、逃げるぞ' : '<b>砂がくずれる！</b>底へ落ちていく'; if (s.orb.mire) return `<b>足がはまった！</b>${T ? '「ジャンプ」を連打' : 'スペースを連打'}して、もがいて抜け出せ`; if (s.orb.near) return '<b>いいぞ！</b>そのまま回って、前を向いたら飛び出せる'; return `<b>底へ引きずられる！</b>${T ? 'スティックを上へ倒しつづけて' : '↑ を押しつづけて'}加速。ぐるぐる回って、遠心力で抜け出せ`; },
}); }
