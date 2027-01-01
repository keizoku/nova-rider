'use strict';
// すり鉢の食虫植物の、トゲのはえた長い舌（js/pit.js への追加）
//   s.tongue = { st, t, a 打つ向き, len 届く長さ }。tell 持ち上げてねらう → shoot 打ち出す → stay 砂の上にのびる → back 引っこむ
//   回っている時は、行く先をねらう。砂の赤い輪が、打たれる所。ジャンプで跳び越えるか、速さを変えてかわす
//   足がはまっている時は、late 秒より長くもたつくとねらわれる。ビームで植物がひるむと、舌も引っこむ
const TONGUE = { tell: 1.0, shoot: 0.17, stay: 0.34, back: 0.5, rest: 1.5, lock: 0.24, late: 2.3, hurt: 11, half: 2.2, hop: 0.5, rings: 60, sides: 16, thorns: 30 };
Object.assign(Pit, {
  lash(S, s, o, dt) {
    const G = Game, T = TONGUE, P = Player; let L = s.tongue; s.rest = (s.rest ?? 0.5) - dt;
    if (!L) {
      if (o.fall) { s.rest = 0.5; return; } if (o.mire ? o.mire.t < T.late : o.free > 0.9) return; if (s.rest > 0 || s.up < 1 || s.daze > 0 || s.chew > 0 || o.near || o.R > PIT.rim + 4) return;
      L = s.tongue = { st: 'tell', t: 0, a: o.a, len: o.R, hit: false, seed: Math.random() * 6 }; S.squawk([0.08, 0.16], 1.25, 0.8, true); Sound.tone(0.16, 190, 620, T.tell, 'sawtooth'); Sound.burst(0.5, 500, 1500, 0.5, 'bandpass'); if (!s.licked) { s.licked = 1; G.sfx('舌がのびてくる!!', 1.5); }
    }
    L.t += dt; const go = (st) => { L.st = st; L.t = 0; }; s.snap = Math.max(-0.5, Math.min(s.snap, 0)); s.open = damp(s.open, s.daze > 0 ? 0.2 : 1.06, 9, dt);
    if (s.daze > 0 && L.st !== 'back') { L.from = this.reach(L); go('back'); }
    if (L.st === 'tell') {
      // 打つ少し前まで、行く先を追う
      if (L.t < T.tell - T.lock) { const left = T.tell - L.t + T.shoot * 0.8; L.a = o.a + (o.mire ? 0 : o.w * o.v * Math.cos(o.b) / Math.max(8, o.R) * left); L.len = clamp(o.R + (o.mire ? 0 : (o.dr || 0) * left * 0.6), 14, PIT.rim + 8) + 2.5; }
      if (L.t >= T.tell) { go('shoot'); Sound.whoosh(1); Sound.burst(0.9, 2600, 300, 0.18, 'bandpass'); Sound.tone(0.4, 320, 70, 0.22, 'square'); }
    } else if (L.st === 'shoot') { if (L.t >= T.shoot) { go('stay'); const m = this.root(Gorge.ant), x = m[0] + Math.cos(L.a) * L.len, z = m[2] + Math.sin(L.a) * L.len, y = Gorge.floor(-z, x - Gorge.cx(-z)); Sound.thud(1); Sound.burst(0.7, 520, 90, 0.4, 'lowpass'); G.addShake(0.35); for (let i = 0; i < 16; i++) { const r = L.len * (0.45 + Math.random() * 0.55); S.puff([m[0] + Math.cos(L.a) * r + (Math.random() - 0.5) * 3, y + 0.4, m[2] + Math.sin(L.a) * r + (Math.random() - 0.5) * 3], 1.9); } } }
    else if (L.st === 'stay') { if (L.t >= T.stay) { L.from = 1; go('back'); if (!L.hit && L.over) { G.score += 80; G.sfx('舌をかわした!', 1.1); } Sound.burst(0.35, 900, 300, 0.4, 'bandpass'); } }
    else if (L.t >= T.back) { s.tongue = null; s.rest = Math.max(0.85, T.rest - G.wave * 0.1) + Math.random() * 0.5 + (L.ease || 0); if (G.wave > 2 && !L.ease && !L.twin && Math.random() < 0.4) s.rest = 0.15; return; }
    // 当たり。舌のある向きを、足が地面についたまま横切った時
    const off = Math.abs(wrap(o.a - L.a)) * o.R, tip = L.len * this.reach(L); if (L.hit || !['shoot', 'stay'].includes(L.st) || off > T.half || o.R > tip + 1.5) return; L.over = true; if (o.z > T.hop || G.inv > 0 || G.dead) return;
    L.hit = true; S.hurt(T.hurt + Math.min(6, G.wave), plus(P.p, [0, 1, 0])); Sound.thud(0.9); Sound.burst(0.7, 1800, 200, 0.16, 'bandpass'); G.addShake(0.7); G.sfx('舌に打たれた!!', 1.5); S.chips(plus(P.p, [0, 1, 0]), 9); S.squawk([0.09, 0.35], 1.25, 1, true); if (G.dead) return;
    if (o.mire) { o.mire.k = Math.max(0, o.mire.k - 0.18); o.mire.t = 0; o.R -= 1.5; } else { o.v *= 0.84; o.slip += 6; L.ease = 1.3; }
  },
  // 舌がどこまでのびているか。1 で、ねらった所
  reach(L) { const T = TONGUE, e = (x) => 1 - (1 - clamp(x, 0, 1)) ** 2; return L.st === 'tell' ? 0.20 * e(L.t / 0.45) - 0.06 * soft(T.tell - 0.22, T.tell, L.t) : L.st === 'shoot' ? lerp(0.14, 1, e(L.t / T.shoot)) : L.st === 'stay' ? 1 : (L.from ?? 1) * (1 - soft(0, 1, L.t / T.back)); },
  // 舌のまん中の線。口の奥から先まで
  spine(L, s, A) {
    const t = Game.time, D = this.data, m = this.root(A), e = this.reach(L), N = TONGUE.rings; if (this.maw === undefined) { let b = 1e9; this.pts.forEach((p, i) => { const q = Math.hypot(p.X, p.V - 118); if (q < b) { b = q; this.maw = i; } }); } const k = this.maw * 5, o = [D[k], D[k + 1], D[k + 2]];
    const to = [m[0] + Math.cos(L.a) * L.len, 0, m[2] + Math.sin(L.a) * L.len], w = [to[0] - o[0], 0, to[2] - o[2]], far = Math.hypot(w[0], w[2]) || 1, f = [w[0] / far, 0, w[2] / far], r = [-f[2], 0, f[0]], land = (x, z) => Gorge.floor(-z, x - Gorge.cx(-z)), out = soft(0.25, 0.9, e);
    const go = far * e, tx = o[0] + f[0] * go, tz = o[2] + f[2] * go, rise = L.st === 'tell' ? soft(0, 0.5, L.t) * 6.5 + Math.sin(t * 5 + L.seed) * 0.8 : 0, end = [tx, lerp(o[1] + 1.2 + rise + 5 * (1 - e) * (L.st === 'back' ? 0.15 : 0), land(tx, tz) + 0.5, out), tz], mid = (q, up) => [o[0] + f[0] * go * q, lerp(o[1], end[1], q) + up, o[2] + f[2] * go * q];
    const p1 = mid(0.30, L.st === 'tell' ? 2.2 : 3.2 * (1 - 0.6 * (L.st === 'stay' ? 1 : 0))), p2 = mid(0.72, L.st === 'tell' ? 2.6 : 1.6 * (1 - out)), sway = L.st === 'tell' ? 0.9 : L.st === 'stay' ? 0.25 : 0.9, L2 = [];
    for (let i = 0; i <= N; i++) { const u = i / N, v = 1 - u, q = (c) => v * v * v * o[c] + 3 * v * v * u * p1[c] + 3 * v * u * u * p2[c] + u * u * u * end[c], h = Math.sin(u * 9 - t * 13 + L.seed) * sway * u * (L.st === 'tell' ? 1 : 1.3 * v + 0.15), R = this.girth(u) * Math.min(1, 0.55 + e); const x = q(0) + r[0] * h, z = q(2) + r[2] * h, y = q(1) + (L.st === 'tell' ? Math.sin(u * 6 - t * 8) * 0.4 * u : 0); L2.push([x, u > 0.12 ? Math.max(y, land(x, z) + R * 0.62) : y, z, R]); }
    return L2;
  },
  // 太さ。根もとは太く、先はふくらんで丸い
  girth: (u) => (lerp(1.30, 0.62, soft(0, 0.8, u)) + 0.20 * Math.exp(-(((u - 0.86) / 0.07) ** 2))) * Math.sqrt(Math.max(0.0004, 1 - clamp((u - 0.84) / 0.16, 0, 1) ** 2.2)),
  lick(vp, cam) {
    const s = this.s, L = s && s.tongue, A = Gorge.ant; if (!L || !this.pic || !A || s.up < 1) return; const gl = Render.gl, { rings: N, sides: M, thorns: K } = TONGUE;
    if (!this.tprog) {
      this.tprog = Render.program(COSMOS_HEAD + 'layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aU; uniform mat4 uVP; out vec3 vW, vN, vU; void main(){ vW = aP; vN = aN; vU = aU; gl_Position = uVP*vec4(aP,1.0); }',
        COSMOS_HEAD + 'in vec3 vW, vN, vU; out vec4 o;' + COSMOS_GLSL + SAND_GLSL + `
float cell(vec2 p){ vec2 i = floor(p), f = fract(p)-0.5; float h = fract(sin(dot(i,vec2(12.9,78.2)))*43758.5); return smoothstep(0.42,0.08,length(f+0.22*vec2(h-0.5,fract(h*7.0)-0.5))); }
void main(){ if(vU.z>1.5){ float a = 0.50*smoothstep(1.0,0.45,abs(vU.y)); o = vec4(vec3(0.060,0.032,0.014)*a,a); return; }
  vec3 n = normalize(vN), v = normalize(uEye-vW), h = normalize(uSun+v); float top = cos(vU.y), th = step(0.5,vU.z), bump = cell(vec2(vU.x*95.0,vU.y*4.0));
  vec3 flesh = mix(vec3(0.150,0.018,0.036),vec3(0.36,0.055,0.066),smoothstep(-0.5,0.9,top)); flesh = mix(flesh,vec3(0.50,0.15,0.13),bump*0.6*smoothstep(0.0,0.7,top)); flesh *= 1.0-0.55*smoothstep(0.985,1.0,top)*(1.0-th); flesh = mix(flesh,vec3(0.22,0.015,0.045),smoothstep(0.70,0.93,vU.x)*0.9); flesh *= 0.45+0.55*smoothstep(0.0,0.13,vU.x);
  vec3 bone = mix(vec3(0.20,0.035,0.04),vec3(0.60,0.47,0.28),smoothstep(0.10,0.85,vU.y)), alb = mix(flesh,bone,th); n = normalize(n+(1.0-th)*0.28*(bump-0.3)*vec3(0.0,1.0,0.0));
  float nl = dot(n,uSun), d = max(nl*0.75+0.25,0.0), sp = pow(max(dot(n,h),0.0),mix(70.0,40.0,th)), fr = pow(1.0-max(dot(n,v),0.0),4.0);
  vec3 c = alb*(sky(n)*0.95+SUNC*d*0.62+vec3(0.26,0.12,0.052)*(0.5-0.5*n.y))+SUNC*sp*mix(0.38,0.25,th)*step(0.0,nl)+sky(vec3(0.0,1.0,0.0))*fr*0.25+(1.0-th)*vec3(0.12,0.008,0.008)*pow(max(dot(-v,uSun),0.0),2.0)*0.6; o = veil(c,vW,-1.0); }`);
      const idx = []; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } this.tn = idx.length; const t0 = (N + 1) * (M + 1); for (let i = 0; i < K * 3 * 15; i++) idx.push(t0 + i); this.ts = idx.length; const s0 = t0 + K * 3 * 15; for (let i = 0; i < N; i++) { const a = s0 + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } this.te = idx.length;
      this.tdata = new Float32Array((s0 + (N + 1) * 2) * 9); this.tvao = gl.createVertexArray(); this.tbuf = gl.createBuffer(); gl.bindVertexArray(this.tvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.tbuf); gl.bufferData(gl.ARRAY_BUFFER, this.tdata, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); gl.bindVertexArray(null);
    }
    // 形を作る。横が少し広い、つぶれた丸
    const D = this.tdata, C = this.spine(L, s, A), sun = Bend.sun(), F = []; let n = 0; const put = (p, q, a, b, c) => { D[n++] = p[0]; D[n++] = p[1]; D[n++] = p[2]; D[n++] = q[0]; D[n++] = q[1]; D[n++] = q[2]; D[n++] = a; D[n++] = b; D[n++] = c; };
    for (let i = 0; i <= N; i++) { const a = C[Math.max(0, i - 1)], b = C[Math.min(N, i + 1)], T = V.norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), X = V.norm(V.cross(T, [0, 1, 0])), Y = V.cross(X, T); F.push([T, X, Y]); }
    const on = (i, g, k = 1) => { const [, X, Y] = F[i], R = C[i][3], x = Math.sin(g) * R * 1.28 * k, y = Math.cos(g) * R * 0.78 * k * (Math.cos(g) > 0 ? 1 - 0.20 * Math.exp(-g * g * 14) : 1); return [0, 1, 2].map((c) => C[i][c] + X[c] * x + Y[c] * y); };
    for (let i = 0; i <= N; i++) { const [T, X, Y] = F[i], dr = (C[Math.min(N, i + 1)][3] - C[Math.max(0, i - 1)][3]) / Math.max(0.05, V.len(minus(C[Math.min(N, i + 1)].slice(0, 3), C[Math.max(0, i - 1)].slice(0, 3)))); for (let j = 0; j <= M; j++) { const g = j / M * 6.28318 - Math.PI, x = Math.sin(g) / 1.28, y = Math.cos(g) / 0.78; put(on(i, g), V.norm([0, 1, 2].map((c) => X[c] * x + Y[c] * y - T[c] * clamp(dr, -1.2, 1.2))), i / N, g, 0); } }
    // トゲ。左右と上に、根もとの方へ曲がってはえる
    for (let i = 0; i < K; i++) for (const e of [-1, 0, 1]) {
      const at = Math.min(N - 2, Math.round((0.16 + 0.80 * (i + (e ? 0 : 0.5)) / K) * N)), g = e * 1.25 + 0.26 * Math.sin(i * 5.3 + e * 2), [T, X, Y] = F[at], R = C[at][3], b = on(at, g, 0.86), U = V.norm([0, 1, 2].map((c) => X[c] * Math.sin(g) + Y[c] * Math.cos(g))), W = V.norm(V.cross(U, T)), l = Math.min(R, 0.85) * (e ? 1.25 : 0.8) * (0.65 + 0.55 * ((i * 7 + e * 3 + 9) % 5) / 4) * (1 - 0.45 * soft(0.80, 1, at / N)), r = l * 0.18, tip = [0, 1, 2].map((c) => b[c] + U[c] * l - T[c] * l * 0.8);
      for (let j = 0; j < 5; j++) { const A0 = j / 5 * 6.28318, A1 = (j + 1) / 5 * 6.28318, v = (q) => [0, 1, 2].map((c) => T[c] * Math.cos(q) + W[c] * Math.sin(q)), n0 = v(A0), n1 = v(A1); put(plus(b, n0, r), n0, 0, 0, 1); put(plus(b, n1, r), n1, 0, 0, 1); put(tip, V.norm(plus(n0, n1)), 0, 1, 1); }
    }
    for (let i = 0; i <= N; i++) { const p = C[i], y0 = Gorge.floor(-p[2], p[0] - Gorge.cx(-p[2])), h = Math.max(0, p[1] - y0) / Math.max(0.45, sun[1]); for (const e of [-1, 1]) { const x = p[0] - sun[0] * h + F[i][1][0] * e * (p[3] * 1.5 + 0.25), z = p[2] - sun[2] * h + F[i][1][2] * e * (p[3] * 1.5 + 0.25); put([x, Gorge.floor(-z, x - Gorge.cx(-z)) + 0.10, z], [0, 1, 0], i / N, e, 2); } }
    const u = this.tprog.u; gl.useProgram(this.tprog.p); gl.uniformMatrix4fv(u.uVP, false, vp); if (u.uEye) gl.uniform3fv(u.uEye, cam.p); if (u.uSun) gl.uniform3fv(u.uSun, sun); gl.bindVertexArray(this.tvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.tbuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D); const cull = gl.isEnabled(gl.CULL_FACE); gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-4, -8); gl.drawElements(gl.TRIANGLES, this.te - this.ts, gl.UNSIGNED_SHORT, this.ts * 2); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.BLEND); gl.depthMask(true); gl.drawElements(gl.TRIANGLES, this.ts, gl.UNSIGNED_SHORT, 0); if (cull) gl.enable(gl.CULL_FACE); gl.bindVertexArray(null);
  },
});
{ const orbit = Pit.orbit, paint = Pit.paint, foes = Strider.drawFoes, tips = Strider.tips;
  Pit.orbit = function (S, s, A, dt, c) { orbit.call(this, S, s, A, dt, c); const o = s.orb; if (!o || Game.dead || S.clear) { s.tongue = null; return; } this.lash(S, s, o, dt); if (s.tongue && !o.mire && !o.fall) o.gaze = damp(o.gaze || 0, 0.42, 5, dt); };
  Pit.paint = function (vp, cam) { paint.call(this, vp, cam); this.lick(vp, cam); };
  Strider.drawFoes = function (t, dt, eye) {
    foes.call(this, t, dt, eye); const L = this === Strider && Pit.s && Pit.s.tongue, A = Gorge.ant; if (!L || !A || L.st !== 'tell' && L.st !== 'shoot') return;
    // 打たれる所の、赤い輪と線
    const m = Pit.root(A), k = L.st === 'tell' ? clamp(L.t / TONGUE.tell, 0, 1) : 1, at = (r, g) => { const x = m[0] + Math.cos(L.a) * r + Math.cos(g) * 2.5, z = m[2] + Math.sin(L.a) * r + Math.sin(g) * 2.5; return [x, Gorge.floor(-z, x - Gorge.cx(-z)) + 0.2, z]; }, C = [6.5, 0.45, 0.10].map((x) => x * (0.35 + 0.65 * k)); for (let i = 0; i < 22; i++) Cosmos.light(at(L.len - 2.5, i / 22 * 6.283 + t * 2.4), 0.16 + k * 0.14, C); for (let r = 13; r < L.len - 5; r += 2.2) { const p = at(r, 0); p[0] -= 2.5; Cosmos.light(p, 0.08 + k * 0.09, C); }
  };
  Strider.tips = function () { const s = Pit.s, L = this === Strider && s && s.orb && s.tongue, T = Touch.on; if (L && !Game.dead && !this.clear && (L.st === 'tell' || L.st === 'shoot')) return s.orb.mire ? `<b>舌がねらっている！</b>${T ? '「ジャンプ」' : 'スペース'}をもっと速く連打して、抜け出せ` : `<b>舌が来る！</b>赤い輪の手前で、${T ? '「ジャンプ」' : 'スペース'}で跳び越えろ`; return tips.call(this); };
}
