'use strict';
// 雪山の巨大な白熊（js/sled.js への追加）。谷を横切る熊と、ほえてから正面へ突進してくる熊。どちらも、よけて進む
//   ビームでは倒せないが、続けて当てるとひるみ、立ち上がって追うのをやめる。近くを通る敵のバイクは、はね飛ばす
//   姿は1枚の写真（photo/bear.jpg。上が色、下が形）。写真に奥行きをつけ、足、首、あごを動かして走らせる
//   Gorge.dens = [{ d, D, kind }]。そりが d に来た時、D に熊が現れる。熊の通り道からは、木や氷の柱をどける
const POLAR = { size: 4.7, run: 13, cross: 11, ahead: 185, stride: 2.4, hits: 6, hurt: 20 };

// ---- 熊の出る場所。急カーブ、大渓谷、激急斜面、湖、裂け目をさけて選ぶ ----
{ const things = Gorge.things, reset = Strider.reset; Object.assign(Gorge, {
  dens: [],
  // d から先が、見通しのよいまっすぐな谷か
  calm(d) {
    const A = POLAR.ahead + 20, hit = (a, b) => d < b && d + A > a, r = this.rift, s = this.steep; let ok = d + A < this.last.c - 60; Bend.near(d, 12, A + 15, () => { ok = false; }); if (r && hit(r.a - 215, r.b + 50) || s && hit(s.a - 70, s.b + 90)) return false;
    for (const p of this.plains) if (hit(p.a - 20, p.b)) return false; this.near(d + POLAR.ahead - 40, 62, (g) => { if (g.c + g.h > d + 85) ok = false; }); return ok;
  },
  settle(short) {
    const D = this.dens = [], n = Game.wave, add = (d, kind) => D.push({ d, D: d + POLAR.ahead, kind, side: this.rnd(D.length, 971) < 0.5 ? -1 : 1 }), want = short ? 2 : n > 2 ? 4 : 3; let turn = n % 2;
    for (let d = 230; d < this.last.c && D.length < want; d += 8) if (this.calm(d)) { add(d, turn++ % 2 ? 'cross' : 'charge'); d += 330; }
    const w = this.plains.find((p) => p.wood); if (w) add(w.a + 45, turn % 2 ? 'cross' : 'charge'); this.cells.clear();
  },
  things(k) {
    const has = this.cells.has(k), L = things.call(this, k); if (has || !this.ice || !this.dens.length) return L;
    const F = L.filter((o) => !o.tall || !this.dens.some((q) => o.d > q.d + 25 && o.d < q.D + 9 && Math.abs(o.u) < (o.d > q.D - 80 ? 17 : 12) || q.kind === 'cross' && Math.abs(o.d - q.D) < 8)); this.cells.set(k, F); return F;
  },
}); Strider.reset = function (keep) { Gorge.dens = []; reset.call(this, keep); }; }

const Polar = {
  list: [], told: 0,
  // 足の運び。[着く時, 離れる時, 前か, 左右]
  feet: [[0.00, 0.28, 0, -1], [0.10, 0.38, 0, 1], [0.44, 0.71, 1, 1], [0.54, 0.81, 1, -1]],
  reset() { this.init(); this.list = []; this.told = 0; },
  come(q, S) {
    if (!this.pic) return;
    const D = q.D, W = (s) => Gorge.wide(D, s) - 2.2, s = q.side, u = q.kind === 'cross' ? clamp(S.u - s * 48, -W(-1), W(1)) : clamp(S.u - s * 15, -W(-1), W(1));
    this.list.push({ kind: q.kind, d: D, u, way: s, yaw: q.kind === 'cross' ? -s * Math.PI / 2 : Math.PI, sp: 0, v: [0, 0, 0], beast: true, hp: 1, run: Math.random() * 3, rise: 0, mouth: 0, t: 0, hits: 0, size: POLAR.size * (0.95 + Gorge.rnd(q.d | 0, 973) * 0.12), seed: Math.random() * 9, swing: 0, h: Gorge.floor(D, u) }); this.told = 3.2;
  },
  roar(k) { Wild.roar(k); },
  step(S, dt) {
    const G = Game; this.told -= dt; if (S.clear) { this.list = []; return; }
    for (const q of Gorge.dens) if (!q.done && S.d > q.d) { q.done = true; if (S.d < q.d + 25 && !G.dead && !S.drop && !S.flying) this.come(q, S); }
    for (const a of this.list) this.move(a, S, dt); this.list = this.list.filter((a) => a.d - S.d > -28 && a.t < 16);
  },
  move(a, S, dt) {
    const G = Game, P = POLAR, ah = a.d - S.d, T = ah / (Math.max(18, S.pace || S.speed) + (a.kind === 'cross' ? 5 : 0)), du = S.u - a.u; a.t += dt; a.swing = Math.max(0, a.swing - dt * 1.6); a.daze = Math.max(0, (a.daze || 0) - dt); let go = 0, up = 0, vu = 0, vd = 0, face = a.yaw;
    if (ah > 0 && !G.dead) S.wait = Math.max(S.wait, 1.6);
    if (a.kind === 'charge') {
      if (!a.went && (ah < 150 || a.t > 1.5)) a.went = true; if (!a.mad && a.t > 0.25) { a.mad = true; this.roar(0.75); }
      up = a.daze > 0 || !a.went && a.t > 0.2 ? 1 : 0; go = up || !a.went ? 0 : a.shy ? 7 : P.run; const lock = 27 - Math.min(7, G.wave * 0.7); if (a.went && !up && !a.shy && ah > lock) a.vu = damp(a.vu || 0, clamp(du * 1.1, -5.5, 5.5), 4, dt); else a.vu = damp(a.vu || 0, a.shy && !up ? -a.shy * 6 : 0, 4, dt); vu = go ? a.vu : 0; vd = ah > -2 ? -go : -go * 0.4; if (ah > 0 && ah < 15 && !a.shy && !a.roar2) { a.roar2 = true; this.roar(1); a.swing = 1; }
    } else {
      // 着くころに、ちょうど前を横切る。すぐ前では、もう速さを変えない
      const lat = du * a.way; if (!a.mad && a.t > 0.3) { a.mad = true; this.roar(0.6); } if (!a.went && lat / P.cross > T - 0.15) a.went = true; if (a.went) { if (!a.v0) a.v0 = P.cross; if (T > 1.0 && lat > 0) a.v0 = damp(a.v0, clamp(lat / T, 7.5, 13.5), 3, dt); go = a.daze > 0 ? 3 : a.v0; }
      vu = go * a.way; vd = ah > -4 ? -go * 0.5 : 0; const W = Gorge.wide(a.d, a.way) - 2.5; if (a.u * a.way > W - 5) { const k = clamp((a.u * a.way - W + 5) / 5, 0, 1); vu *= 1 - k; vd = -go * 0.5 * (1 - k); }
    }
    a.sp = damp(a.sp, go, go ? 3.5 : 6, dt); const m = go ? a.sp / go : 0; vu *= m; vd *= m; a.d += vd * dt; a.u += vu * dt; a.v = [vu, 0, -vd]; { const w = Gorge.wide(a.d, a.u < 0 ? -1 : 1) - 1.8; a.u = clamp(a.u, -w, w); }
    if (Math.hypot(vu, vd) > 0.5) face = Math.atan2(-vu, vd); else if (a.kind === 'charge') face = Math.atan2(-du, -Math.max(1, ah)); a.turn = clamp(wrap(face - a.yaw) * 5, -3, 3); a.yaw += a.turn * dt; a.bank = damp(a.bank || 0, clamp(a.turn * a.sp * 0.012, -0.2, 0.2), 6, dt);
    a.rise = damp(a.rise, up, up ? 4 : 5, dt); a.mouth = damp(a.mouth, up || a.swing > 0 || a.t < 1.4 && a.mad ? 1 : 0.25, 7, dt); a.h = Gorge.floor(a.d, a.u); a.p = [Gorge.cx(a.d) + a.u, a.h, -a.d];
    // 足が着くたびに、雪けむりと地ひびき
    const q0 = a.run / (P.stride * a.size); a.run += a.sp * dt; const q1 = a.run / (P.stride * a.size), far = Math.hypot(ah, du); if (a.sp > 4) for (const at of [0.02, 0.48]) if (Math.floor(q1 - at) > Math.floor(q0 - at)) { for (let i = 0; i < 4; i++) S.puff(plus(a.p, [(Math.random() - 0.5) * 2.4, 0.3, (Math.random() - 0.5) * 2.4]), 1.3); if (far < 110) { Sound.thud(0.55 * (1 - far / 110)); if (far < 45 && !G.calm) G.shake = Math.max(G.shake, 0.28 * (1 - far / 45)); } }
    for (const e of S.foes) if (e.hp > 0 && e.kind !== 'hawk' && Math.abs(e.d - a.d) < 4.5 && Math.abs(e.u - a.u) < 3.4 && e.h - a.h < 4.5) { a.swing = 1; G.sfx('白熊にはね飛ばされた!!', 1.3); S.harm(e, 99, [Math.sign(e.u - a.u || 1) * 14, 9, 0]); }
    // ビーム。6発で、ひるむ
    for (const b of S.bolts) if (b.mine && b.t < b.life) { const w = [a.p[0] - b.p[0], a.p[1] + 0.85 * a.size - b.p[1], a.p[2] - b.p[2]], l = V.len(b.v), k = clamp(V.dot(w, b.v) / l, 0, l * dt); if (V.len(w.map((x, i) => x - b.v[i] / l * k)) > 0.85 * a.size) continue; b.t = 99; S.spark(b.p, 5, 8); S.puff(b.p, 0.7); a.flash = 0.1; if (ah < 0) continue;
      if (++a.hits === P.hits) { a.shy = Math.sign(du) || 1; a.daze = a.kind === 'charge' ? 0.7 : 1.2; G.score += 200; G.sfx('白熊がひるんだ!!', 1.3); this.roar(0.7); } }
    a.flash = Math.max(0, (a.flash || 0) - dt); if (a.done || G.dead || S.drop) return;
    // ぶつかったか、かわしたか
    const side = a.kind === 'cross', rd = 3.2, ru = side ? 4.2 : 3.2, tall = 1.2 * a.size;
    if (Math.abs(ah) < rd && Math.abs(du) < ru && S.h - a.h < tall) { a.done = true; a.swing = 1; S.hurt(P.hurt, S.p || Player.p); S.speed *= 0.5; S.slide = (Math.sign(du) || 1) * 13; Sound.thud(1); this.roar(0.8); G.addShake(0.8); G.sfx('白熊の一撃!!', 1.4); for (let i = 0; i < 10; i++) S.puff(plus(Player.p, [(Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3]), 1.6); }
    else if (ah < -rd) { a.done = true; const over = Math.abs(du) < ru; if (Math.abs(du) < 14) { G.score += over ? 300 : 150; G.sfx(over ? '白熊を跳び越えた!!' : '白熊をかわした!!', 1.2); Sound.whoosh(0.9); } }
  },
  // 写真の中の、関節の場所。[付け根, ひざ, 足先, 足のずれ, 前足か]
  bones: [[[285, 400], [262, 500], [222, 634], 0.06, 0], [[425, 440], [440, 520], [466, 632], 0.56, 0], [[575, 340], [570, 500], [610, 698], 0.50, 1], [[705, 360], [770, 500], [765, 640], 0.00, 1]],
  cam: { x: 672, y: 440, f: 1440, h: 2.0, far: 12.4, side: 2.3 }, grid: [64, 56],
  init() {
    if (this.pic !== undefined) return; this.pic = null; const gl = Render.gl, [N, M] = this.grid, W = 760, H = 672, S = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, idx = []; this.pts = [];
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
      const x = 150 + i / N * W, y = 40 + j / M * H, L = this.bones.map(([a, b, c], n) => { const ax = y < b[1] ? lerp(a[0], b[0], clamp((y - a[1]) / (b[1] - a[1]), 0, 1)) : lerp(b[0], c[0], clamp((y - b[1]) / (c[1] - b[1]), 0, 1.1)), wide = n === 2 ? 62 * S(590, 635, y) : 0, own = n === 3 ? 1 - S(650, 662, y) : n === 2 && y > 540 ? 1 - S(700, 716, x) : 1, m = (1 - S(52 + wide, 92 + wide, Math.abs(x - ax))) * own; return [m * S(a[1] - 10, a[1] + 150, y), m * S(b[1] - 40, b[1] + 60, y)]; }), sum = L.reduce((q, l) => q + l[0], 0); if (sum > 1) for (const l of L) { l[0] /= sum; l[1] /= sum; }
      this.pts.push({ x, y, L, head: S(585, 715, x) * (1 - S(365, 450, y)), jaw: S(300, 392, y) * S(728, 752, x) * (1 - S(866, 890, x)) * (1 - S(412, 440, y)), back: L[1][0] * 2.6 });
      if (i < N && j < M) { const k = j * (N + 1) + i; idx.push(k, k + 1, k + N + 2, k, k + N + 2, k + N + 1); }
    }
    this.data = new Float32Array(this.pts.length * 5); this.pts.forEach((p, i) => { this.data[i * 5 + 3] = (p.x - 150) / W; this.data[i * 5 + 4] = (p.y - 40) / H; }); this.count = idx.length;
    this.vao = gl.createVertexArray(); this.buf = gl.createBuffer(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); gl.bindVertexArray(null);
    this.prog = Render.program(COSMOS_HEAD + 'layout(location=0) in vec3 aP; layout(location=1) in vec2 aU; uniform mat4 uVP; out vec3 vW; out vec2 vU; void main(){ vW = aP; vU = aU; gl_Position = uVP*vec4(aP,1.0); }',
      COSMOS_HEAD + 'in vec3 vW; in vec2 vU; out vec4 o; uniform sampler2D uPic; uniform vec3 uMode, uTone;' + COSMOS_GLSL + FROST_GLSL + `
void main(){ vec2 q = clamp(vU,vec2(0.002),vec2(0.998)); float a = texture(uPic,vec2(q.x,0.5+q.y*0.5)).r; a = smoothstep(0.12,0.88,a);
  if(uMode.x>1.5){ a *= uMode.y; if(a<0.01) discard; o = vec4(vec3(0.030,0.045,0.080)*a,a); return; }      // 雪に落ちる影
  if(uMode.x<0.5){ if(a<0.6) discard; } else if(a<0.02||a>=0.6) discard;
  vec3 c = pow(texture(uPic,vec2(q.x,q.y*0.5)).rgb,vec3(2.2)); c = c*uTone; c = mix(c,vec3(2.8,1.9,1.1),uMode.z); vec4 v = veil(c,vW,-1.0); o = uMode.x<0.5?v:vec4(v.rgb*a,a); }`);
    const im = new Image(); im.onload = () => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindTexture(gl.TEXTURE_2D, null); this.pic = t; }; im.src = window.PHOTO_DATA ? 'data:image/jpeg;base64,' + PHOTO_DATA.bear : `photo/bear.jpg?v=${PHOTO_V.bear}`;
  },
  // 写真の点を動かし、奥行きをつけて、世界の中の場所にする
  pose(a, eye) {
    const TAU = Math.PI * 2, s = a.size / 3.5, q = a.run / (POLAR.stride * a.size) % 1, go = clamp(a.sp / 8, 0, 1), C = this.cam, wave = (at) => Math.cos((q - at) * TAU), turn = (v, o, g) => { const c = Math.cos(g), n = Math.sin(g), x = v[0] - o[0], y = v[1] - o[1]; v[0] = o[0] + x * c + y * n; v[1] = o[1] - x * n + y * c; };
    const legs = this.bones.map(([, , , ph, front]) => { const w = wave(ph), up = Math.max(0, -Math.sin((q - ph) * TAU)); return { a: w * (front ? 0.30 : 0.26) * go, b: -up * (front ? 0.62 : 0.55) * go, lift: up * 46 * go, front, down: ph === 0 ? (1 - up) * 44 * go : 0 }; }), roar = a.rise, shake = roar * Math.sin(a.t * 19) * 0.018, breath = Math.sin(a.t * 3.2) * (1 - go) * 0.010, nod = 0.050 * wave(0.30) * go - roar * 0.12 + shake * 2 - Math.sin(a.swing * Math.PI) * 0.22, tilt = 0.045 * wave(0.05) * go + roar * 0.13 + breath, bob = -12 * Math.max(0, wave(0.9)) * go, shut = (1 - a.mouth) * 46 + (a.mouth > 0.8 ? Math.sin(a.t * 23) * 3 : 0);
    // 体の向きに近づけつつ、写真に写っていない側は見せない
    const to = Math.atan2(eye[0] - a.p[0], eye[2] - a.p[2]), head = Math.atan2(a.v[0], a.v[2] || 1e-3), want = a.sp > 1 ? head - a.way * 0.86 : to, dev = clamp(wrap(want - to), -0.38, 0.38); a.dev = a.dev === undefined ? dev : lerp(a.dev, dev, 0.12); const g = to + a.dev, fz = [Math.sin(g), Math.cos(g)], rx = [Math.cos(g) * a.way, -Math.sin(g) * a.way], v = [0, 0], D = this.data;
    this.pts.forEach((p, i) => {
      v[0] = p.x; v[1] = p.y; if (p.jaw > 0) v[1] -= shut * p.jaw; if (p.head > 0) turn(v, [650, 300], nod * p.head);
      p.L.forEach(([m, k], j) => { if (m <= 0) return; const l = legs[j], B = this.bones[j]; if (k > 0) turn(v, B[1], l.b * k); turn(v, B[0], l.a * m); v[1] += (l.down - l.lift) * m; });
      turn(v, [300, 520], tilt * (1 - clamp((v[1] - 560) / 120, 0, 1) * (1 - roar))); v[1] += bob * (1 - 0.5 * clamp((v[1] - 450) / 200, 0, 1));
      const dep = Math.max(9.9, 14.7 - (p.x - 222) * 0.0090) + p.back - Math.sin(clamp((p.y - 60) / 420, 0, 1) * Math.PI) * 0.35, X = ((v[0] - C.x) / C.f * dep + C.side) * s, Y = (C.h + (C.y - v[1]) * dep / C.f - 0.12) * s, Z = (dep - C.far) * s;
      const x = a.p[0] + rx[0] * X - fz[0] * Z, z = a.p[2] + rx[1] * X - fz[1] * Z; D[i * 5] = x; D[i * 5 + 1] = Y + a.p[1] + (Gorge.floor(-z, x - Gorge.cx(-z)) - a.p[1]) * (1 - clamp(Y / 3, 0, 1)); D[i * 5 + 2] = z;
    });
  },
  paint(vp, cam) {
    if (!this.pic || !this.list.length || !Gorge.ice) return; const gl = Render.gl, u = this.prog.u, L = Bend.sun(), D = this.data; gl.useProgram(this.prog.p); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.p); gl.uniform3fv(u.uSun, L); if (u.uPic) gl.uniform1i(u.uPic, 3); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.pic); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    const send = (m, k, f) => { gl.bufferSubData(gl.ARRAY_BUFFER, 0, D); gl.uniform3f(u.uMode, m, k, f); gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0); };
    for (const a of [...this.list].sort((x, y) => y.d - x.d)) {
      if (!a.p) continue; this.pose(a, cam.p); const lit = a.lit = damp(a.lit ?? 1, Gorge.lit(plus(a.p, [0, 3, 0])), 6, 1 / 60), k = 0.52 + 0.44 * lit; gl.uniform3f(u.uTone, k * (1 + 0.10 * lit), k * (1 + 0.02 * lit), k * (1.06 - 0.10 * lit)); gl.uniform1i(u.uPic, 3);
      gl.disable(gl.BLEND); gl.depthMask(true); send(0, 1, a.flash > 0 ? 0.25 : 0); gl.enable(gl.BLEND); gl.depthMask(false); send(1, 1, a.flash > 0 ? 0.25 : 0);
      // 影。体の形を、日の向きに雪の上へたおす
      const keep = D.slice(), y0 = a.p[1]; for (let i = 0; i < D.length; i += 5) { const t = Math.max(0, D[i + 1] - y0) / Math.max(0.35, L[1]); D[i] -= L[0] * t; D[i + 2] -= L[2] * t; D[i + 1] = Gorge.floor(-D[i + 2], D[i] - Gorge.cx(-D[i + 2])) + 0.10; } gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-4, -8); send(2, 0.20 + 0.42 * lit, 0); gl.disable(gl.POLYGON_OFFSET_FILL); D.set(keep); gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
  },
};
{ const f = Cosmos.sparks; Cosmos.sparks = function (vp, cam) { if (Polar.list.length && Game.scene === Sled) Polar.paint(vp, cam); f.call(this, vp, cam); }; }
{ const S0 = { aim: Sled.aim, mid: Sled.mid, step: Sled.step, tips: Sled.tips, reset: Sled.reset }; Object.assign(Sled, {
  reset(keep) { S0.reset.call(this, keep); Gorge.settle(Game.short); Polar.reset(); },
  step(dt, c) { S0.step.call(this, dt, c); Polar.step(this, dt); },
  // 敵がいなければ、白熊にねらいが合う
  aim() { S0.aim.call(this); if (this.target) return; const a = Polar.list.find((a) => a.p && !a.shy && a.d - this.d > 8 && a.d - this.d < 150), d = this.dir(Player.yaw); if (!a) return; const x = a.p[0] - Player.p[0], z = a.p[2] - Player.p[2], l = Math.hypot(x, z); if (Math.acos(clamp((x * d[0] + z * d[2]) / l, -1, 1)) < 0.12 + 3 / l) this.target = a; },
  mid(e) { return e.beast ? plus(e.p, [0, 0.85 * e.size, 0]) : S0.mid.call(this, e); },
  tips() { const a = Polar.list.find((a) => a.d > this.d + 6); return a && !this.drop && !Game.dead && !this.clear ? (a.kind === 'cross' ? '<b>巨大な白熊だ！</b>前を横切る。うしろ側へよけろ' : '<b>白熊が突進してくる！</b>ぎりぎりまで引きつけて、横へよけろ') : S0.tips.call(this); },
}); }
