'use strict';
// 屋根の逃げ道の、曲芸（js/flee.js への追加。並べ方は js/escape.js の pave）。どれも Z.ropes の仲間で、ride の印で見分ける
//   旗ざお bar：通りに渡した旗ざおを、大車輪で次々に渡る。光った時に押すと、きれいに飛べる
//   はしご ladder：立てたはしごに登ると、向こうの屋根へ、ゆっくり倒れていく。左右でつりあいを取る
//   三角跳び kick：せまい壁の間を、左右の壁をけって、塔の上まで登る
//   大落下 drop：塔の上から、日よけを3枚突き破って落ちる。左右で、日よけの上へ寄る
const STUNT = { span: 4.4, bar: 2.0, turn: 1.45, fly: 0.56, stand: 7.9, tilt: 0.36, hop: 0.46, stick: 0.40, wall: 0.62, fall: 11, rip: 2.4, width: 1.45 };
const isStunt = (r) => !!r && (r.ride === 'bar' || r.ride === 'ladder' || r.ride === 'kick' || r.ride === 'drop');
Object.assign(SHAPES, {
  // はしご。足もとが原点で、上へのびる。長さ1mの部品
  rungs() { const S = new Shape(), M = [0.85, 0, 0.012], C = [0.30, 0.19, 0.09]; for (const s of [-1, 1]) S.tube([s * 0.27, 0, 0], [s * 0.27, 1.01, 0], 0.040, 0.037, C, M, 8); for (const y of [0.17, 0.5, 0.83]) S.tube([-0.30, y, 0], [0.30, y, 0], 0.024, 0.024, C.map((x) => x * 1.25), M, 7); return S; },
  // 旗。上のはしが原点で、下へたれる
  flagA() { const S = new Shape(), M = [0.9, 0, 0.012]; for (let i = 0; i < 7; i++) S.slab(0, -0.12 - i * 0.24, 0, 0.30 - i * 0.008, 0.122, 0.012, i === 2 || i === 3 ? [0.62, 0.52, 0.32] : [0.50, 0.055, 0.035], M); return S; },
  flagB() { const S = new Shape(), M = [0.9, 0, 0.012]; for (let i = 0; i < 7; i++) S.slab(0, -0.12 - i * 0.24, 0, 0.30 - i * 0.008, 0.122, 0.012, i === 1 || i === 5 ? [0.62, 0.52, 0.32] : [0.045, 0.16, 0.23], M); return S; },
});
Object.assign(Depot, {
  // 部品の細かい所を決める。旗ざおの場所、日よけの場所
  stuntRig(r, R) {
    const at = (s, x, y) => [r.a[0] - r.f[2] * x + 0, y, r.a[2] + r.f[2] * s];
    if (r.ride === 'bar') { const n = Math.max(2, Math.round(r.L / STUNT.span) - 1); r.poles = Array.from({ length: n }, (_, i) => at((i + 0.85) * r.L / (n + 0.7), 0, lerp(r.a[1], r.b[1], (i + 1) / (n + 1)) + STUNT.bar + 0.25)); }
    if (r.ride === 'drop') { let s = R() < 0.5 ? 1 : -1; r.cloth = [0.30, 0.55, 0.78].map((u, i) => { s = -s; return { u, y: lerp(r.a[1], r.b[1], u), x: s * (0.8 + R() * 0.7), s: 1.6 + (r.L - 3.4) * u, hit: 9, torn: false, n: i }; }); }
    if (r.ride === 'kick') r.side = R() < 0.5 ? 1 : -1;
  },
});
{ const D0 = { roofing: Depot.roofing, tileWork: Depot.tileWork };
Object.assign(Depot, {
  roofing(R, wave) { D0.roofing.call(this, R, wave); for (const r of this.roofs.ropes) if (isStunt(r)) this.stuntRig(r, R); },
  tileWork(S) {
    D0.tileWork.call(this, S); const Z = this.roofs, M = [0.9, 0, 0.012], WD = [0.17, 0.10, 0.055], IRON = [0.24, 0.22, 0.20], Y = [0.85, 0.55, 0.05];
    for (const r of Z.ropes) {
      if (r.ride === 'bar') for (const p of r.poles) { S.tube(plus(p, [-2.6, 0, 0]), plus(p, [2.6, 0, 0]), 0.045, 0.045, IRON, [0.35, 0.7, 0.012], 10); for (const s of [-1, 1]) { S.tube([p[0] + s * 2.6, 0, p[2]], [p[0] + s * 2.6, p[1] + 0.35, p[2]], 0.09, 0.07, WD, M, 9); S.slab(p[0] + s * 2.6, p[1] + 0.42, p[2], 0.12, 0.08, 0.12, Y, [0.6, 0, 0.35]); S.slab(p[0] + s * 0.95, p[1], p[2], 0.03, 0.075, 0.075, Y, [0.6, 0, 0.35]); } }
      if (r.ride === 'drop') for (const c of r.cloth) { const x = r.a[0] + c.x, z = r.a[2] - c.s; for (const s of [-1, 1]) { S.tube([x + s * 1.75, 0, z - 0.95], [x + s * 1.75, c.y + 0.1, z - 0.95], 0.06, 0.05, WD, M, 7); S.tube([x + s * 1.75, c.y + 0.06, z + 1.1], [x + s * 1.75, c.y + 0.06, z - 1.1], 0.045, 0.045, WD, M, 7); S.tube([x + s * 1.75, c.y - 0.9, z - 0.95], [x + s * 1.75, c.y + 0.02, z + 0.3], 0.035, 0.035, WD, M, 6); } }
      if (r.ride === 'drop') { const p = r.b; for (let i = 0; i < 16; i++) { const a = i * 2.4, q = 0.25 + (i % 4) * 0.42; S.tower(p[0] + Math.cos(a) * q, p[2] - 1.0 + Math.sin(a) * q * 0.8, [[p[1], 0.20], [p[1] + 0.10 + (i % 3) * 0.05, 0.36], [p[1] + 0.26 + (i % 3) * 0.08, 0.22], [p[1] + 0.33 + (i % 3) * 0.08, 0.03]], [[0.46, 0.40, 0.30], [0.40, 0.08, 0.05], [0.08, 0.17, 0.26], [0.42, 0.29, 0.09]][i % 4], M, 9); } }
      // 塔の時計。登ってくる側と、降りる側に付ける
      if (r.ride === 'kick' && r.clock) { const y = r.b[1] - 1.75, x = r.b[0], z = r.b[2] - 0.55 + 1.02 - 0, N = 32, n = [0, 0, 1], disc = (rad, dz, c, m) => { for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2; for (const [q, w] of [[0, 0], [rad, a], [rad, b]]) S.d.push(x + Math.cos(w) * q, y + Math.sin(w) * q, z + dz, ...n, ...c, ...m); } }; disc(1.42, 0.02, [0.10, 0.07, 0.04], M); disc(1.25, 0.05, [0.90, 0.72, 0.42], [0.7, 0, 0.55]); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); S.tube([x + c * 1.0, y + s * 1.0, z + 0.07], [x + c * 1.17, y + s * 1.17, z + 0.07], 0.035, 0.035, [0.05, 0.03, 0.02], M, 5); } S.tube([x, y, z + 0.09], [x + 0.36, y + 0.55, z + 0.09], 0.06, 0.03, [0.05, 0.03, 0.02], M, 6); S.tube([x, y, z + 0.11], [x - 0.42, y + 0.88, z + 0.11], 0.045, 0.02, [0.05, 0.03, 0.02], M, 6); }
    }
  },
}); }
{ const T0 = {}; for (const k of ['able', 'tumble', 'hang', 'haul', 'trail4', 'pose', 'drawTown', 'tips', 'follow', 'ninaFig', 'pick']) T0[k] = Town[k]; const far = Object.getOwnPropertyDescriptor(Town, 'far4').get;
const on = (S) => S.line && isStunt(S.line.r) ? S.line.r.ride : null, NAME = { bar: '飛びつく', ladder: '登る', kick: 'ける', drop: '飛び降りる' }, ACT = { bar: '飛ぶ', ladder: 'こらえる', kick: 'ける', drop: '落ちる' };
const ADD = {
  able() { const a = T0.able.call(this); if (on(this)) return ['none', ACT[on(this)]]; return a[0] === 'rope' && isStunt(a[2]) ? ['rope', NAME[a[2].ride], a[2]] : a; },
  tumble(c) { if (on(this)) { this.line.push = 0.22; return; } T0.tumble.call(this, c); },
  hang(r) {
    if (!isStunt(r)) return T0.hang.call(this, r); const P = Player, l = this.line = { r, s: 0, v: 0, t: 0, u: 0, x: 0, xv: 0, push: 0, n: 0, good: 0, mode: 'in', from: [P.p[0], this.y, P.p[2]], sw: null, told: false }; this.air = false; this.vy = 0; P.v = [0, 0, 0]; Sound.whoosh(0.5);
    if (r.ride === 'bar') { l.th = -1.15; l.wound = 0; l.pel = [P.p[0], this.y + 0.98, P.p[2]]; this.leap4(l, r.poles[0], 0.34); Game.sfx('旗ざおに飛びつけ!!', 1.5); }
    if (r.ride === 'ladder') { l.phi = 0.02; l.w = 0; l.b = 0.05 * (Math.random() < 0.5 ? -1 : 1); l.H = r.L + 0.9; r.phi = 0; r.gone = null; Game.sfx('はしごを登れ!!', 1.4); Sound.clank(); }
    if (r.ride === 'kick') { l.side = r.side; l.k = Math.round((r.b[1] - r.a[1]) / 0.92); l.y0 = this.y; l.y = this.y; l.x0 = 0; l.mode = 'fly'; Game.sfx('壁をけって登れ!!', 1.5); }
    if (r.ride === 'drop') { l.y = this.y; l.v = -3.4; for (const c of r.cloth) { c.torn = false; c.hit = 9; } Game.sfx('飛び降りろ!!', 1.6); }
  },
  // 手を放して、次のさお（なければ向こうの屋根）へ飛ぶ
  leap4(l, to, T) { l.mode = 'fly'; l.f0 = l.pel.slice(); l.to = to; l.ft = 0; l.T = T; l.th0 = l.th; },
  land4(l, pts, text) { const P = Player, r = l.r; if (this.freed && this.nina && this.nina.trail) { const N = this.nina, to = plus(r.b, [0.7, 0, 0.1]), d = V.len(minus(to, N.p)); N.trail = [{ p: N.p.slice(), n: 0, k: 'air' }, { p: to, n: d, k: '' }]; N.L = d; N.n = r.ride === 'bar' ? 0 : d; N.r = null; } this.line = null; this.y = P.p[1] = r.b[1]; P.p[0] = r.b[0] + clamp(l.x || 0, -1.6, 1.6); P.p[2] = r.b[2]; P.v = r.f.map((x) => x * 5.6); P.yaw = r.yaw; this.fell = this.y; this.air = false; this.vy = 0; this.squat = 0.9; Sound.thud(0.6); Game.addShake(0.25); Game.score += pts; Game.sfx(text + ' +' + pts, 1.4); },
  haul(dt, c) {
    if (!on(this)) return T0.haul.call(this, dt, c); const P = Player, l = this.line, r = l.r, G = Game; l.t += dt; l.push = Math.max(0, l.push - dt); Gait.lost(this.gait); P.v = [0, 0, 0]; if (G.dead) { this.line = null; this.air = true; this.vy = 0; this.fell = this.y; return; }
    const view = { bar: 0.62, ladder: 0.42, kick: 0, drop: 0.70 }[r.ride]; P.yaw += wrap(r.yaw + view - P.yaw) * Math.min(1, dt * 4); this[{ bar: 'spin4', ladder: 'ladder4', kick: 'kick4', drop: 'drop4s' }[r.ride]](dt, c, l, r);
  },
  root4(p, dt, k = 12) { const P = Player, q = [damp(P.p[0], p[0], k, dt), damp(this.y, p[1], k, dt), damp(P.p[2], p[2], k, dt)]; P.p[0] = q[0]; P.p[2] = q[2]; this.y = P.p[1] = q[1]; },
  // 旗ざおの大車輪
  spin4(dt, c, l, r) {
    const G = Game, S = STUNT;
    if (l.mode === 'fly') {
      l.ft += dt; const u = Math.min(1, l.ft / l.T), end = l.to === r.b, g = end ? plus(r.b, [0, 0.98, 0]) : plus(l.to, Q.rot(Space.turnTo(r.yaw, -1.0, 0), [0, -1.02, 0])), p = l.f0.map((x, i) => lerp(x, g[i], u)); p[1] += (end ? 0.9 : 0.55) * 4 * u * (1 - u); l.pel = p; l.th = l.n && !end || end ? lerp(l.th0, (end ? 0 : -1.0) + Math.PI * 2, u) : lerp(l.th0, -1.0, u); l.tuck = Math.sin(u * Math.PI); this.root4(minus(p, [0, 0.98, 0]), dt, 16);
      if (u >= 1) { if (end) { this.y = r.b[1]; const all = l.good >= r.poles.length; return this.land4(l, all ? 800 : 300, all ? '大車輪、大成功!!' : '着地!!'); } l.mode = 'spin'; l.th = -1.0; l.wound = 0; l.pole = l.to; l.n++; Sound.clank(); Sound.tone(0.12, 330, 200, 0.2, 'triangle'); G.addShake(0.18); if (l.n === 1) G.sfx('回れ!!', 1.2); }
      return;
    }
    const w = 3.7 + 1.9 * Math.cos(l.th), was = l.th; l.th += w * dt; l.wound += w * dt; if (Math.floor((was + 0.2) / (Math.PI * 2)) !== Math.floor((l.th + 0.2) / (Math.PI * 2))) Sound.whoosh(0.35); const a = wrap(l.th); l.hot = a > -0.55 && a < 1.45; l.tuck = 0; l.pel = plus(l.pole, Q.rot(Space.turnTo(r.yaw, l.th, 0), [0, -1.02, 0])); this.root4(plus(l.pole, [0, -S.bar + 0.1, 0]), dt, 9);
    const tired = l.wound > S.turn * Math.PI * 2 && a > 0.3 && a < 1.3; if (l.push > 0 && !l.hot && !l.miss) { l.miss = true; G.sfx('まだだ!', 1); } if (l.push > 0 && l.hot) l.go = true; if (a > 1.6) l.miss = false;
    if (l.go && a > 0.35 && a < 1.6 || tired) { if (l.go) { l.good++; G.score += 200; G.sfx(l.good > 1 ? l.good + '連続!! +200' : 'きまった!! +200', 1.4); } l.go = false; l.push = 0; l.miss = false; Sound.whoosh(0.8); l.th = a; const next = r.poles[l.n]; this.leap4(l, next || r.b, next ? S.fly : 0.62); }
  },
  rung4(l, r, u, n = 0.30) { const b = plus(r.a, r.f, 0.35), C = Math.cos(l.phi), S = Math.sin(l.phi); return [b[0] + Math.sin(l.b) * u * C, b[1] + C * u * Math.cos(l.b) + S * n, b[2] + r.f[2] * (S * u - C * n)]; },
  // 倒れるはしご
  ladder4(dt, c, l, r) {
    const G = Game, H = l.H, at = (u, n) => this.rung4(l, r, u, n);
    if (l.mode === 'in') { l.u = Math.min(H * 0.70, l.u + 5.2 * dt); if (Math.floor(l.u / 0.66) !== l.rung) { l.rung = Math.floor(l.u / 0.66); Sound.tone(0.06, 300, 210, 0.07, 'triangle'); } if (l.u >= H * 0.70) { l.mode = 'teeter'; l.mt = 0; G.sfx('た、倒れる…!!', 1.5); Sound.tone(0.2, 170, 120, 0.6, 'sawtooth'); } }
    else if (l.mode === 'teeter') { l.mt += dt; l.phi = 0.05 + 0.055 * Math.sin(l.mt * 5.2) * (1 - l.mt / 1.9); if (l.mt > 1.25) { l.mode = 'fall'; l.w = 0.25; l.phi = Math.max(l.phi, 0.06); G.sfx('倒れるぞー!!', 1.7); Sound.shout(0.8, 0, false); } }
    else if (l.mode === 'fall') { l.w += (3.1 * Math.sin(l.phi) + 0.15) * dt; l.phi += l.w * dt; if (l.phi >= Math.PI / 2) { l.phi = Math.PI / 2; l.mode = 'run'; l.b = 0; G.addShake(0.9); Sound.thud(1); Sound.clank(); Sound.snap(1); G.sfx('かかった! 渡れ!!', 1.5); this.spark(plus(r.b, [0, 0.1, 0]), 14, 5); } }
    else { l.u += 5.4 * dt; l.b = 0; if (!l.told && l.u > H * 0.80) { l.told = true; Sound.snap(1); G.sfx('折れる!!', 1.4); } if (l.u >= H - 0.35) { r.phi = l.phi; r.gone = 0; r.cut = true; let gag = 0; for (const e of this.foes) if (e.roof && !e.zip) { if (!gag && !(e.hold > 0)) { gag = 1; e.p = at(H * 0.35); e.fall = 1; e.fallV = -1; e.windup = 0; Sound.shout(0.8, 0, true); } else e.hp = -999; } return this.land4(l, gag ? 600 : 400, gag ? '追っ手は、はしごごと落ちた!!' : '渡りきった!!'); } }
    // つりあい。かたむいた方と反対へ入れる
    if (l.mode === 'teeter' || l.mode === 'fall' || l.mode === 'in' && l.u > 2) { l.xv += (l.b * 7.5 + Math.sin(l.t * 2.3 + r.n) * 0.35 + c.x * 5.2) * dt; l.xv *= Math.exp(-2.2 * dt); l.b += l.xv * dt; if (Math.abs(l.b) > STUNT.tilt) { G.inv = 0; this.hurt(6, this.chest()); G.sfx('あぶない!!', 1.4); G.addShake(0.4); Sound.thud(0.5); l.b *= 0.45; l.xv = -Math.sign(l.b) * 0.5; } }
    r.phi = l.phi; r.b0 = l.b; const p = at(l.u); l.pel = at(l.u + 0.62, l.mode === 'run' ? 0.52 : 0.40); const k = Math.min(1, l.t / 0.2); this.root4(p.map((x, i) => lerp(l.from[i], x, k)), dt, 14);
  },
  // 三角跳び。壁に着いたら、すぐける
  kick4(dt, c, l, r) {
    const G = Game, rise = (r.b[1] + 0.25 - l.y0) / l.k, z = (y) => r.a[2] + r.f[2] * (0.9 + (r.L - 1.9) * clamp((y - l.y0) / (r.b[1] - l.y0), 0, 1) * 0.9);
    if (l.mode === 'fly') { l.ft = (l.ft || 0) + dt; const last = l.n >= l.k, u = Math.min(1, l.ft / (last ? 0.5 : STUNT.hop)), y1 = last ? r.b[1] : l.y1 || (l.y1 = l.y + (l.n ? rise : 0.55)); l.x = lerp(l.x0, last ? 0 : l.side * STUNT.wall, u); const y = lerp(l.y, y1, u) + (last ? 0.8 : 0.42) * 4 * u * (1 - u) * 0.5, q = z(y); this.root4([r.a[0] + l.x, y, last ? lerp(q, r.b[2], u) : q], dt, 30); l.spin = last ? u : 0;
      if (u >= 1) { if (last) { l.x = 0; return this.land4(l, l.good >= l.k - 1 ? 700 : 400, l.good >= l.k - 1 ? '三角跳び、大成功!!' : '登りきった!!'); } l.mode = 'wall'; l.ft = 0; l.y = y1; l.y1 = 0; l.stuck = 0; Sound.thud(0.4); G.addShake(0.10); this.spark([r.a[0] + l.side * 0.95, this.y + 0.4, Player.p[2]], 5, 2.5); } return; }
    l.stuck += dt; l.y -= 0.55 * dt; this.root4([r.a[0] + l.side * STUNT.wall, l.y, z(l.y)], dt, 30); const hit = l.push > 0; if (hit || l.stuck > STUNT.stick) { if (hit) { l.good++; G.score += 50; if (l.good % 2 === 0) G.sfx(l.good + '連続!', 1.1); } l.push = 0; l.n++; l.mode = 'fly'; l.ft = 0; l.x0 = l.side * STUNT.wall; l.side = -l.side; l.y1 = 0; Sound.whoosh(0.35); Sound.burst(0.15, 700, 200, 0.09, 'lowpass'); }
  },
  // 塔の上から、日よけを突き破って落ちる
  drop4s(dt, c, l, r) {
    const G = Game, a = r.a[1], b = r.b[1]; l.v = Math.min(9.5, l.v + STUNT.fall * dt); const was = l.y; l.y -= l.v * dt; l.xv = damp(l.xv, c.x * 4.6, 7, dt); l.x = clamp(l.x + l.xv * dt, -2.4, 2.4); const u = clamp((a - l.y) / (a - b), 0, 1), s = l.v < 0 || u === 0 ? Math.min(1.6, l.t * 2.6) : Math.max(l.s, 1.6 + (r.L - 3.4) * u); l.s = damp(l.s, s, 10, dt);
    for (const k of r.cloth) if (!k.torn && was >= k.y && l.y < k.y) { k.torn = true; if (Math.abs(l.x - k.x) < STUNT.width + 0.3) { k.hit = 0; l.v = STUNT.rip; l.good++; G.score += 150; Sound.burst(0.6, 2400, 500, 0.35); Sound.thud(0.5); G.addShake(0.45); G.sfx(['ビリッ!!', 'ビリビリッ!!', 'ビリビリビリッ!!'][k.n], 1.4 + k.n * 0.15); } else { l.bad = (l.bad || 0) + 1; Sound.whoosh(0.9); G.sfx('日よけを外した!!', 1.3); } }
    this.root4([r.a[0] + l.x, l.y, r.a[2] + r.f[2] * l.s], dt, 40);
    if (l.y <= b) { const bad = l.bad || 0; if (bad) { G.inv = 0; this.hurt(7 * bad, this.chest()); if (G.dead) { this.line = null; return; } G.inv = 0.8; } G.addShake(0.8); Sound.thud(1); this.spark(plus(r.b, [0, 0.4, 0]), 10, 4); this.land4(l, bad ? 300 : 900, bad ? 'いたた…!!' : '大落下、大成功!!'); for (const e of this.foes) if (e.roof && !e.zip) e.hp = -999; }
  },
  // 曲芸の間は、よけられないので、撃ってくる間をあける
  pick(e, dt, l) { if (!on(this)) return T0.pick.call(this, e, dt, l); const was = e.windup > 0; if (!was && Game.time - (this.shot4 || -9) < 3.4 && Game.time >= (this.shot4 || 0)) return; T0.pick.call(this, e, dt, l); if (!was && e.windup > 0) this.shot4 = Game.time; },
  trail4() { T0.trail4.call(this); if (on(this)) { const q = this.crumb[this.crumb.length - 1]; if (q) { q.r = null; q.air = true; } } },
  // ニナ。さおは1本あとから、はしごはすぐ下から、落ちる時はすぐ上から、ついてくる
  follow(dt) {
    const k = on(this), N = this.nina; if (!k) return T0.follow.call(this, dt); const l = this.line, r = l.r, was = N.p.slice(), P = Player; let q; N.r = r; N.k = 'air';
    if (k === 'bar') { const i = l.n - (l.mode === 'fly' && l.ft > 0.3 ? 1 : 2); if (i < 0) { q = plus(r.a, [0.5, 0, 0.5]); N.k = ''; } else { q = plus(r.poles[Math.min(i, r.poles.length - 1)], [-0.75, -SPIRE.hang, 0]); N.k = 'rope'; } }
    if (k === 'ladder') q = this.rung4(l, r, Math.max(0.15, l.u - 1.75)); if (k === 'kick') { const y = Math.max(l.y0, this.y - 1.5); q = [r.a[0] - (l.side || 1) * 0.5 * (l.mode === 'wall' ? 1 : 0.4), y, P.p[2] + 0.5]; } if (k === 'drop') q = [P.p[0] + 0.75, Math.min(r.a[1], this.y + 1.7), P.p[2] + 0.7];
    N.p = N.p.map((x, i) => damp(x, q[i], k === 'bar' ? 7 : 16, dt)); N.v = N.p.map((x, i) => (x - was[i]) / dt); N.yaw += clamp(wrap(r.yaw - N.yaw), -9 * dt, 9 * dt); N.sp = 0; N.gait = {}; N.step += 2 * dt;
  },
  ninaFig(N, t, o) {
    const k = on(this); if (k && !o && Game.cam && V.len(minus(plus(N.p, [0, 1, 0]), Game.cam.eye)) < 1.3) return;      // カメラの前をふさがない
    if (o || !k || k === 'bar' || k === 'kick' || N !== this.nina) return T0.ninaFig.call(this, N, t, o); const l = this.line; if (k === 'ladder') { const u = Math.max(0.15, l.u - 1.75); return T0.ninaFig.call(this, N, t, this.stunt4(k, { ...l, u, pel: this.rung4(l, l.r, u + 0.62, l.mode === 'run' ? 0.52 : 0.40) }, N.p, t + 0.4)); } T0.ninaFig.call(this, N, t, this.stunt4(k, { ...l, xv: -l.xv }, N.p, t + 0.7));
  },
  pose(t) { const k = on(this); return k ? this.stunt4(k, this.line, [Player.p[0], this.y, Player.p[2]], t) : T0.pose.call(this, t); },
  stunt4(k, l, p, t) {
    const r = l.r;
    if (k === 'bar') { const q = Space.turnTo(r.yaw, l.th, 0), U = l.tuck || 0, at = (v) => plus(l.pel, Q.rot(q, v)), hold = l.mode === 'spin', sn = Math.sin(l.th); return { pel: l.pel, q, L: hold ? plus(l.pole, [-0.22, 0, 0]) : at([-0.30, 0.85 - U * 0.7, -0.15 - U * 0.3]), R: hold ? plus(l.pole, [0.22, 0, 0]) : at([0.30, 0.85 - U * 0.7, -0.15 - U * 0.3]), legL: [-0.10, lerp(-0.86, -0.30, U), lerp(0.10 - 0.16 * sn, -0.42, U)], legR: [0.10, lerp(-0.88, -0.26, U), lerp(0.04 - 0.16 * sn, -0.40, U)], hintL: [-0.8, 0.1, 0.4], hintR: [0.8, 0.1, 0.4] }; }
    if (k === 'ladder') { const run = l.mode === 'run', w = l.u * (run ? 5 : 4.7), a = Math.sin(w), q = Q.mul(Space.turnTo(r.yaw, -l.phi * (run ? 0.92 : 1), 0), [0, 0, Math.sin(-l.b / 2), Math.cos(l.b / 2)]), pel = l.pel || plus(p, [0, 0.9, 0]), at = (v) => plus(pel, Q.rot(q, v)), scared = l.mode === 'teeter' || l.mode === 'fall'; return { pel, q, L: at([-0.24, 0.80 + a * 0.16, -0.42]), R: at([0.24, 0.80 - a * 0.16, -0.42]), legL: scared ? [-0.20, -0.62, 0.12 + 0.25 * Math.sin(t * 17)] : [-0.15, -0.62 - a * 0.16, -0.30], legR: scared ? [0.20, -0.66, 0.12 - 0.25 * Math.sin(t * 17)] : [0.15, -0.62 + a * 0.16, -0.30], hintL: [-0.8, -0.3, 0.3], hintR: [0.8, -0.3, 0.3] }; }
    if (k === 'kick') { const wall = l.mode === 'wall', s = l.side, u = wall ? 1 : Math.min(1, (l.ft || 0) / STUNT.hop), flip = l.spin ? l.spin * Math.PI * 2 : 0, lean = wall ? -s * 0.42 : lerp(s * 0.42, -s * 0.42, u) * (l.n >= l.k ? 0 : 1), q = Q.mul(Q.yaw(r.yaw), Q.mul(Space.turnTo(0, 0.10 - flip, 0), [0, 0, Math.sin(-lean * -0.5), Math.cos(lean / 2)])), pel = plus(p, [0, 0.92, 0]), at = (v) => plus(pel, Q.rot(q, v)), near = wall ? 1 : u * u, L = (e) => { const go = e === s ? near : 1 - near; return [e * lerp(0.14, 0.62, go), lerp(-0.66, -0.42, go), lerp(0.10, -0.06, go)]; }; return { pel, q, L: at([-0.52, 0.62, -0.25]), R: at([0.52, 0.62, -0.25]), legL: L(-1), legR: L(1), hintL: [-0.8, -0.2, 0.3], hintR: [0.8, -0.2, 0.3] }; }
    { const w = t * 15, f = clamp((l.v + 3.4) / 6, 0, 1), q = Space.turnTo(r.yaw, lerp(0, -1.05, f) + Math.sin(t * 5) * 0.10, l.xv * -0.06 + Math.sin(t * 7) * 0.12), pel = plus(p, [0, 0.75, 0]), at = (v) => plus(pel, Q.rot(q, v)); return { pel, q, L: at([-0.62, 0.62 + 0.20 * Math.sin(w), -0.25 + 0.24 * Math.cos(w)]), R: at([0.62, 0.62 - 0.20 * Math.sin(w), -0.25 - 0.24 * Math.cos(w)]), legL: [-0.24, -0.66, 0.30 * Math.sin(w * 0.8)], legR: [0.24, -0.66, -0.30 * Math.sin(w * 0.8)], hintL: [-0.8, 0.2, 0.4], hintR: [0.8, 0.2, 0.4] }; }
  },
  drawTown(t, spots, eye) {
    const D = Depot, Z = D.roofs, X = Cosmos; if (!Z || !Z.ropes.some(isStunt)) return T0.drawTown.call(this, t, spots, eye); const all = Z.ropes; Z.ropes = all.filter((r) => !isStunt(r)); T0.drawTown.call(this, t, spots, eye); Z.ropes = all; if (this.run !== null || -eye[2] / 2 < Z.k0 - 28) return; for (const k of ['rungs', 'flagA', 'flagB', 'awnA', 'awnB']) if (!X.mesh[k]) X.add(k, SHAPES[k]()); const dt = clamp(t - (this.st0 ?? t), 0, 0.1); this.st0 = t;
    for (const r of all) {
      if (!isStunt(r)) continue; const L = this.line && this.line.r === r ? this.line : null, k = 0.6 + 0.4 * Math.sin(t * 5); if (!r.cut && !L && !(Player.p[2] < r.b[2])) X.light(plus(r.a, [0, 1.2, 0]), 0.24, [0.10, 1.5 * k, 0.6 * k]);
      if (r.ride === 'bar') r.poles.forEach((p, i) => { for (const s of [-1, 1]) D.put(i % 2 ? 'flagB' : 'flagA', plus(p, [s * 1.75, -0.03, 0]), Q.mul(Q.yaw(0), Space.turnTo(0, 0.12 * Math.sin(t * 2.1 + i + s), 0)), 1); if (L && L.pole === p && L.mode === 'spin') for (const s of [-1, 1]) X.light(plus(p, [s * 0.95, 0, 0]), L.hot ? 0.34 : 0.10, L.hot ? [0.2, 3.4, 1.3] : [1.6, 0.4, 0.1]); });
      if (r.ride === 'ladder') { if (r.gone != null) r.gone += dt; const H = r.L + 0.9, g = r.gone || 0; if (g < 3) { const phi = r.gone != null || L ? r.phi : 0, b = L ? L.b : 0, q = Q.mul(Space.turnTo(r.yaw, -phi - g * 0.5, 0), [0, 0, Math.sin(-b / 2), Math.cos(b / 2)]), o = plus(plus(r.a, r.f, 0.35), [0, 0.02 - 6 * g * g, 0]), n = Math.ceil(H); for (let i = 0; i < n; i++) D.put('rungs', plus(o, Q.rot(q, [0, i * H / n, 0])), q, [1, H / n, 1]); } }
      if (r.ride === 'drop') for (const c of r.cloth) { c.hit += dt; const p = [r.a[0] + c.x, c.y, r.a[2] - c.s], m = c.n % 2 ? 'awnB' : 'awnA'; if (!c.torn || c.hit > 8) { D.put(m, plus(p, [0, Math.sin(t * 1.7 + c.n) * 0.02, 0]), [0, 0, 0, 1], [0.58, 1, 0.52]); continue; } const f = Math.min(1.35, c.hit * 6) + Math.sin(c.hit * 9) * 0.12 * Math.exp(-c.hit); for (const s of [-1, 1]) D.put(m, plus(p, [s * (1.75 - Math.cos(f) * 0.87), -Math.sin(f) * 0.87, 0]), [0, 0, Math.sin(s * f / 2), Math.cos(f / 2)], [0.29, 1, 0.52]); }
    }
  },
  tips() {
    const T = Touch.on, k = on(this); if (k === 'bar') return `<b>大車輪！</b>さおが緑に光ったら、${T ? '「飛ぶ」' : 'スペース'}で次へ`; if (k === 'ladder') return `<b>はしごが倒れる！</b>かたむいた方と反対へ、${T ? 'スティックを入れろ' : '← → を入れろ'}`; if (k === 'kick') return `<b>三角跳び！</b>壁に着いたら、すぐ${T ? '「ける」' : 'スペース'}`; if (k === 'drop') return `<b>大落下！</b>${T ? 'スティックの左右' : '← →'}で、日よけの上へ寄れ`;
    const r = this.run == null && !this.box && this.can?.[0] === 'rope' && isStunt(this.can[2]) && this.can[2].ride; if (r) return { bar: '<b>旗ざおだ！</b>そのまま走って、飛びつけ', ladder: '<b>はしごだ！</b>そのまま走って、登れ', kick: '<b>せまい壁の間だ！</b>そのまま走って、飛びこめ', drop: '<b>塔の上だ！</b>そのまま走って、飛び降りろ' }[r]; return T0.tips.call(this);
  },
};
Object.defineProperties(Town, Object.getOwnPropertyDescriptors(ADD));
// カメラを引く。曲芸でない時は、もとの引き方のまま
Object.defineProperty(Town, 'far4', { configurable: true, get() { return { bar: 4.6, ladder: 5.4, kick: 2.2, drop: 5.6 }[on(this)] || far.call(this); } }); }
