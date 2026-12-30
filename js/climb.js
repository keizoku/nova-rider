'use strict';
// 基地と町での、跳ぶ、よじ登る、はしご、空気口、壁に張りつく（js/spy.js と js/stealth.js への追加）
//   足もとの高さは Player.p[1]。体を止めるのは、足より高いマスだけ
//   ボタンは1つ。目の前の物で「隠れる」「入る」「登る」「切る」に変わり、何もなければ跳ぶ
const CLIMB = { jump: 6.0, g: 17, reach: 1.75, grab: 1.15, mant: 0.5, ladder: 2.7, crawl: 1.9, duct: 0.52, tall: 1.0, hall: 8.4, tower: 5.5 };
Object.assign(SHAPES, {
  // 空気口の格子。面は -Z
  grate() { const S = new Shape(); for (const s of [-1, 1]) { S.slab(s * 0.56, 0.53, 0, 0.05, 0.56, 0.045, STEEL, STEELM); S.slab(0, 0.53 + s * 0.53, 0, 0.60, 0.045, 0.045, STEEL, STEELM); } for (let i = 0; i < 8; i++) S.slab(0, 0.12 + i * 0.117, 0, 0.52, 0.016, 0.03, [0.13, 0.14, 0.15], STEELM); for (const s of [-1, 1]) S.slab(s * 0.56, 1.0, -0.05, 0.025, 0.025, 0.012, [0.2, 1.0, 0.55], LAMP(2.2)); return S; },
  lever() { const S = new Shape(); S.slab(0, 0.55, 0, 0.30, 0.55, 0.16, PLANK2, STEELM); S.slab(0, 0.85, -0.17, 0.22, 0.18, 0.02, HAZARD, [0.5, 0.2, 0]); S.slab(0, 1.02, -0.24, 0.03, 0.16, 0.03, [0.7, 0.06, 0.03], [0.4, 0.2, 0]); S.slab(0.2, 1.04, -0.17, 0.03, 0.03, 0.012, [1.0, 0.25, 0.08], LAMP(3)); return S; },
});
Object.assign(Depot, {
  vents: [], ladders: [], tower: null, sky: false,
  // 天井の高さ。町は空
  top(k) { if (this.sky) return 99; const o = this.rooms.find((o) => o.high && k >= o.k0 && k <= o.k1); return o ? o.high : DEPOT.top; },
  topAt(p) { return this.top(Math.floor(-p[2] / 2)); },
  // 足もとの高さが y の体を、それより高い物から押し出す
  slideAt(p, r, y) {
    const [i, k] = this.cellOf(p); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { { const q = this.h(i + a, k + b); if (q <= y + 0.32 && !(this.big && q === CITADEL.pit)) continue; } const c = this.at(i + a, k + b), x = p[0] - clamp(p[0], c[0] - 1, c[0] + 1), z = p[2] - clamp(p[2], c[2] - 1, c[2] + 1), l = Math.hypot(x, z); if (l >= r) continue; if (l > 1e-4) { p[0] += x / l * (r - l); p[2] += z / l * (r - l); } else { const X = p[0] - c[0], Z = p[2] - c[2]; if (Math.abs(X) > Math.abs(Z)) p[0] = c[0] + Math.sign(X || 1) * (1 + r); else p[2] = c[2] + Math.sign(Z || 1) * (1 + r); } }
  },
  // 足もとの面の高さ
  ground(p, y) { let m = 0; for (const [a, b] of [[0, 0], [0.24, 0], [-0.24, 0], [0, 0.24], [0, -0.24]]) { const h = this.over([p[0] + a, 0, p[2] + b]); if (h <= y + 0.33 && h > m) m = h; } return m; },
  // 部屋と部屋の間の壁に、空気口を通す
  ventilate(R) {
    this.vents = []; this.ladders = []; this.tower = null; const W = DEPOT.W; for (let r = 0; r < this.rooms.length - 1; r++) {
      const a = this.rooms[r], b = this.rooms[r + 1], C = []; for (let x = Math.max(a.i0, b.i0); x <= Math.min(a.i1, b.i1); x++) if (Math.abs(x - a.leave) > 1 && !this.h(x, a.k1) && !this.h(x, b.k0)) C.push(x); if (!C.length || r && R() < 0.15) continue;
      const i = C[Math.floor(R() * C.length)], z0 = -(a.k1 + 1) * 2, L = (b.k0 - a.k1 - 1) * 2, x = this.at(i, 0)[0], v = { i, a: a.k1 + 1, b: b.k0 - 1, x, z0, L, open: [false, false] }; v.ends = [{ p: [x, 0, z0 + 0.75], f: [0, 0, -1], s: 0.35 }, { p: [x, 0, z0 - L - 0.75], f: [0, 0, 1], s: L - 0.35 }]; this.vents.push(v);
    }
  },
  ventAt(i, k) { return this.vents.find((v) => v.i === i && k >= v.a && k <= v.b); },
  // 天井の高い倉庫の、見張り塔。上に、灯りの元の栓がある
  raise(R, tight) {
    const o = this.rooms.find((o) => o.high); if (!o) return; const C = []; for (let y = o.k0 + 1; y < o.k1; y++) for (let x = o.i0; x <= o.i1; x++) { if (this.h(x, y) || Math.abs(x - o.enter) < 2 && y < o.k0 + 3 || Math.abs(x - o.leave) < 2 && y > o.k1 - 2 || this.vents.some((v) => v.i === x)) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (x + a >= o.i0 && x + a <= o.i1 && !this.h(x + a, y + b)) C.push([x, y, a, b, R()]); } C.sort((a, b) => a[4] - b[4]);
    for (const [x, y, a, b] of C) { this.H[y * DEPOT.W + x] = CLIMB.tower; if (!tight()) { this.H[y * DEPOT.W + x] = 0; continue; } const p = this.at(x, y); this.tower = { i: x, k: y, p: [p[0], CLIMB.tower, p[2]], off: false }; this.ladder(x, y, a, b); return; }
  },
  // マス (x,y) の、(a,b) がわの面にはしごを付ける
  ladder(x, y, a, b) { const p = this.at(x, y), f = [-a, 0, b], h = this.h(x, y), g = this.h(x + a, y + b); this.ladders.push({ p: [p[0] - f[0] * 1.30, g, p[2] - f[2] * 1.30], f, h, g, yaw: Math.atan2(-f[0], -f[2]) }); },
});
const ClimbOld = { tumble: Spy.tumble, tips: Spy.tips, hurt: Spy.hurt, calm: Spy.calm, drawHush: Spy.drawHush };
Object.assign(Spy, {
  loose() { Object.assign(this, { y: 0, vy: 0, air: false, mant: null, climb: null, duct: null, lean: null, leanT: 0, gait: {}, can: null, fell: 0, crawlT: 0 }); },
  busy() { return !!(this.mant || this.climb || this.duct); },
  // 今、ボタンで何ができるか
  able() {
    const P = Player, D = Depot, H = this.dir(P.yaw), at = (q, r) => Math.hypot(q[0] - P.p[0], q[2] - P.p[2]) < r; if (this.box) return ['out', '出る']; if (this.climb) return ['drop', '離す']; if (this.duct || this.mant || this.air) return ['none', this.duct ? 'はう' : '跳ぶ']; if (this.nearBox && this.y < 0.3) return ['box', '隠れる'];
    const t = D.tower; if (t && !t.off && Math.abs(this.y - t.p[1]) < 0.4 && at(t.p, 1.5)) return ['off', '切る'];
    for (const v of D.vents) for (const e of v.ends) if (this.y < 0.3 && at(e.p, 0.95) && V.dot(H, e.f) > 0.2) return ['duct', '入る', v, e];
    for (const l of D.ladders) if (Math.abs(this.y - l.g) < 0.4 && at(l.p, 0.95) && V.dot(H, l.f) > 0.2) return ['ladder', '登る', l];
    const up = this.ledge(H, CLIMB.reach); if (up) return ['up', '登る', up]; const roll = !D.sky && (this.armed || D.beams.some((b) => b.live && Math.abs(D.at(b.i, b.k)[2] - P.p[2]) < 4.5 && Math.abs(D.at(b.i, b.k)[0] - P.p[0]) < 1.5)); return roll ? ['roll', '転がる'] : ['jump', '跳ぶ'];
  },
  // 目の前の、手の届く段
  ledge(H, reach) { const p = Player.p, D = Depot; for (const s of [0.55, 0.85]) { const q = plus(p, H, s), c = D.cellOf(q), h = D.h(...c), dy = h - this.y; if (dy < 0.4 || D.big && h === CITADEL.pit) continue; if (dy > reach || h >= 9 && !D.inSpire(...c) || D.doorAt.has(c[1] * DEPOT.W + c[0]) || h === DEPOT.locker || D.top(c[1]) - h < 1.7 || D.drums.some((o) => !o.gone && o.i === c[0] && o.k === c[1])) return null; const m = D.at(...c), t = [clamp(q[0] + H[0] * 0.25, m[0] - 0.62, m[0] + 0.62), h, clamp(q[2] + H[2] * 0.25, m[2] - 0.62, m[2] + 0.62)]; return { to: t, h }; } return null; },
  tumble(c) {
    if (Game.dead) return; const [k, , o, e] = this.able(), P = Player; if (k === 'box' || k === 'out' || k === 'roll') { ClimbOld.tumble.call(this, c); return; }
    if (k === 'drop') { this.climb = null; this.air = true; this.vy = 0; return; }
    if (k === 'up') this.hoist(o);
    if (k === 'ladder') { this.climb = o; this.y = o.g + 0.15; P.v = [0, 0, 0]; this.rung = 0; Sound.clank(); }
    if (k === 'duct') { this.duct = o; this.ds = e.s; const n = e === o.ends[0] ? 0 : 1; if (!o.open[n]) { o.open[n] = true; Sound.clank(); } P.v = [0, 0, 0]; P.yaw = Math.atan2(-e.f[0], -e.f[2]); P.pitch = 0; this.cam = null; Sound.burst(0.14, 1500, 500, 0.14, 'lowpass'); }
    if (k === 'off') this.blackout(o);
    if (k === 'jump' && !this.air) { this.air = true; this.vy = CLIMB.jump; this.fell = this.y; this.idle = 0; this.stillT = 0; Sound.burst(0.10, 700, 260, 0.09, 'lowpass'); Sound.whoosh(0.18); }
  },
  hoist(o) { this.mant = { a: [Player.p[0], this.y, Player.p[2]], b: o.to, t: 0 }; this.air = false; this.vy = 0; Player.v = [0, 0, 0]; Sound.burst(0.13, 800, 300, 0.12, 'lowpass'); },
  blackout() { const D = Depot, t = D.tower; t.off = true; Game.score += 300; Sound.clank(); Sound.tone(0.22, 180, 40, 0.9, 'sawtooth'); const last = D.rooms[D.rooms.length - 1]; for (const l of D.lamps) if (!l.small && D.roomOf(l.p) !== last) l.dead = true; Game.sfx('灯りが落ちた!!', 1.5); this.lure(t.p, 14); },
  // 足もと。Spy.step の中で、横の動きのあとに呼ばれる
  foot(dt, c) {
    const P = Player, p = P.p, D = Depot, C = CLIMB; if (this.box) { this.y = p[1] = 0; Gait.lost(this.gait); return; }
    if (this.mant) { const m = this.mant; m.t += dt / C.mant; const k = Math.min(1, m.t), u = smooth(0, 0.62, k), f = smooth(0.42, 1, k); p[0] = lerp(m.a[0], m.b[0], f); p[2] = lerp(m.a[2], m.b[2], f); this.y = p[1] = lerp(m.a[1], m.b[1], u); P.v = [0, 0, 0]; Gait.lost(this.gait); if (k >= 1) { this.mant = null; Sound.thud(0.12); } return; }
    if (this.climb) { const l = this.climb, was = this.y; this.y += clamp(c.f, -1, 1) * C.ladder * dt; p[0] = l.p[0]; p[2] = l.p[2]; P.v = [0, 0, 0]; P.yaw += Math.atan2(Math.sin(l.yaw - P.yaw), Math.cos(l.yaw - P.yaw)) * Math.min(1, dt * 5) * (c.x ? 0 : 1); if (Math.floor(was / 0.32) !== Math.floor(this.y / 0.32)) Sound.tone(0.035, 520, 420, 0.05, 'triangle'); if (this.y > l.h - 0.9) { this.climb = null; this.hoist({ to: plus([l.p[0], l.h, l.p[2]], l.f, 0.95) }); } else if (this.y < l.g + 0.02) { this.y = l.g; this.climb = null; } p[1] = this.y; Gait.lost(this.gait); return; }
    if (this.duct) {
      const v = this.duct, H = this.dir(P.yaw), z = clamp(H[2] * c.f + (-H[0]) * c.s * 0, -1, 1), sp = -z * C.crawl * (c.run ? 1.35 : 1); this.ds += sp * dt; this.crawlT += Math.abs(sp) * dt * 1.15; if (Math.floor(this.crawlT) !== Math.floor(this.crawlT - Math.abs(sp) * dt * 1.15)) { Sound.tone(0.045, 210, 150, 0.10, 'triangle'); Sound.burst(0.05, 900, 300, 0.08, 'lowpass'); }
      P.v = [0, 0, 0]; const n = this.ds < 0 ? 0 : this.ds > v.L ? 1 : -1; if (n >= 0) { const e = v.ends[n]; if (!v.open[n]) { v.open[n] = true; Sound.clank(); } this.duct = null; this.cam = null; p[0] = e.p[0]; p[2] = e.p[2]; this.y = p[1] = 0; P.yaw = Math.atan2(e.f[0], e.f[2]); this.crouch = 1; return; }
      p[0] = v.x; p[2] = v.z0 - this.ds; this.y = p[1] = 0; Gait.lost(this.gait); return;
    }
    D.slideAt(p, 0.42, this.y); const g = D.ground(p, this.y);
    if (this.air) {
      this.vy -= C.g * dt; this.y += this.vy * dt; const l = Math.hypot(P.v[0], P.v[2]); if (l > 0.6 && this.vy < 3.5) { const o = this.ledge([P.v[0] / l, 0, P.v[2] / l], C.grab); if (o) { this.hoist(o); return; } }
      const foe = this.vy < -3 && this.foes.find((e) => e.hp > 0 && !(e.hold > 0) && Math.hypot(e.p[0] - p[0], e.p[2] - p[2]) < 0.95 && this.y > 0.5 && this.y < 1.9); if (foe && foe.kind !== 'heavy') { this.vy = 4; Game.score += 200; Game.sfx('飛びおりて気絶させた!!', 1.3); Sound.thud(0.9); this.down(foe, V.norm([P.v[0] + 0.01, 0, P.v[2]])); }
      const top = D.topAt(p); if (this.y + 1.8 > top) { this.y = top - 1.8; this.vy = Math.min(0, this.vy); }
      if (this.y <= g && this.vy <= 0) { const drop = this.fell - g; this.y = g; this.air = false; this.vy = 0; Sound.thud(clamp(0.14 + drop * 0.08, 0.14, 0.7)); this.squat = clamp(0.3 + drop * 0.12, 0.3, 0.9); if (drop > 2.6) { this.lure(p, D.sky ? 6 : 8, true); Game.addShake(0.2); } }
    } else if (g < this.y - 0.1) { this.air = true; this.vy = 0; this.fell = this.y; } else this.y = g;
    p[1] = this.y; this.squat = Math.max(0, (this.squat || 0) - dt * 3);
    if (this.air || this.rollT >= 0) Gait.lost(this.gait); else Gait.step(this.gait, p[0], -p[2], P.v[0], -P.v[2], this.lean ? Math.atan2(-this.lean[0], -this.lean[2]) : this.yaw, dt, { wide: 0.12 });
    // 高い物のそばで止まると、背中をつけて張りつく
    let n = null; if (!this.air && !this.hide && !this.armed && this.rollT < 0 && this.speed < 0.4 && !c.f && !c.s && !Game.dead) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (D.over([p[0] + a * 0.85, 0, p[2] + b * 0.85]) > this.y + 2) { n = [-a, 0, -b]; break; } this.leanT = n ? this.leanT + dt : 0; this.lean = this.leanT > 0.3 ? n : null;
  },
  hurt(d, at) { ClimbOld.hurt.call(this, d, at); if (this.climb) { this.climb = null; this.air = true; this.vy = 0; this.fell = this.y; } },
  // 見つかりやすさ。高い所と、壁に張りついた時は気づかれにくい
  shy(l) { const h = this.y; if (this.duct || h > CLIMB.tall && Math.atan2(h - 0.4, l) > 0.72) return 0; return (h > CLIMB.tall ? 0.38 : 1) * (this.lean ? 0.55 : 1) * (this.climb ? 0.8 : 1); },
  // 特別な姿勢。無ければ null
  pose(t) {
    const P = Player, y0 = this.y; if (this.climb) { const l = this.climb, q = Q.yaw(l.yaw), pel = plus(plus([l.p[0], y0 + 0.95, l.p[2]], l.f, -0.08), [0, 0, 0]), at = (x, y) => plus(plus(plus([l.p[0], 0, l.p[2]], l.f, 0.27), Q.rot(q, [1, 0, 0]), x), [0, y, 0]), r = 0.32, a = Math.floor(y0 / r), odd = a % 2, k = y0 / r - a, hand = (o) => (a + (o ? 1 : 0) + 5 + (o ? 0 : smooth(0, 1, k) * 0)) * r + (o ? 0 : 0), h1 = (Math.floor((y0 / r + 1) / 2) * 2 + 5) * r, h2 = (Math.floor(y0 / r / 2) * 2 + 6) * r, f1 = (Math.floor(y0 / r / 2) * 2 + 1) * r - 0.05, f2 = (Math.floor((y0 / r + 1) / 2) * 2) * r - 0.02, leg = (x, y) => Q.rot(Q.inv(q), minus(at(x, y), pel)).map((v, i) => i === 2 ? v + 0.16 : v); return { pel, q, L: at(-0.2, Math.min(h1, l.h + 0.1)), R: at(0.2, Math.min(h2, l.h + 0.1)), legL: leg(-0.13, f1), legR: leg(0.13, f2), hintL: [-0.6, -0.6, 0.6], hintR: [0.6, -0.6, 0.6] }; }
    if (this.mant) { const m = this.mant, k = clamp(m.t, 0, 1), w = V.norm([m.b[0] - m.a[0], 0, m.b[2] - m.a[2]]), yaw = Math.atan2(-w[0], -w[2]), q = Q.mul(Q.yaw(yaw), Space.turnTo(0, -0.55 * Math.sin(k * 3.1), 0)), low = lerp(1.0, 0.62, Math.sin(k * 3.14)), pel = [P.p[0], y0 + low, P.p[2]], g = Q.rot(Q.yaw(yaw), [1, 0, 0]), hand = (s) => { const e = plus(plus([m.a[0], m.b[1] + 0.04, m.a[2]], w, 0.52), g, s * 0.24); return k > 0.75 ? e.map((x, i) => lerp(x, plus(plus(pel, g, s * 0.3), w, 0.2)[i], (k - 0.75) * 4)) : e; }; return { pel, q, L: hand(-1), R: hand(1), legL: [-0.12, -0.62 - k * 0.25, -0.30 * Math.sin(k * 3.1)], legR: [0.12, -0.84, 0.18 * (1 - k)], hintL: [-0.8, 0.1, 0.5], hintR: [0.8, 0.1, 0.5] }; }
    if (this.air) { const q = Q.mul(Q.yaw(this.yaw), Space.turnTo(0, -0.18, 0)), pel = [P.p[0], y0 + 0.98, P.p[2]], up = clamp(this.vy / 6, -1, 1), at = (v) => plus(pel, Q.rot(q, v)); return { pel, q, L: at([-0.52, 0.42 - up * 0.12, -0.08]), R: at([0.52, 0.42 - up * 0.12, -0.16]), legL: [-0.11, -0.66 - (up < 0 ? 0.12 : 0), -0.34], legR: [0.11, -0.74, 0.26], hintL: [-0.6, -0.6, 0.3], hintR: [0.6, -0.6, 0.3], arms: !this.armed }; }
    if (this.lean) { const n = this.lean, yaw = Math.atan2(-n[0], -n[2]), q = Q.yaw(yaw), pel = plus([P.p[0], y0 + 0.93, P.p[2]], n, -0.22), at = (v) => plus(pel, Q.rot(q, v)); return { pel, q, L: at([-0.42, 0.02, 0.16]), R: at([0.42, 0.02, 0.16]), hintL: [-0.8, -0.1, 0.1], hintR: [0.8, -0.1, 0.1], look: true }; }
    return null;
  },
  // 空気口の中の、自分の手
  crawl(eye, H, R) { const a = this.crawlT * Math.PI, at = (s) => plus(plus([eye[0], 0.07 + Math.max(0, Math.sin(a + (s > 0 ? Math.PI : 0))) * 0.09, eye[2]], H, 0.40 + Math.cos(a + (s > 0 ? Math.PI : 0)) * 0.15), R, s * 0.23), q = Q.mul(Q.yaw(Math.atan2(-H[0], -H[2])), Space.turnTo(0, -1.25, 0)); return { pel: plus([eye[0], eye[1] - 0.30, eye[2]], H, -0.62), q, L: at(-1), R: at(1), hintL: [-0.8, 0, 0.6], hintR: [0.8, 0, 0.6], legL: [-0.1, -0.8, 0], legR: [0.1, -0.8, 0], noHead: true, noLegs: true }; },
  drawClimb(t, spots) {
    const D = Depot, X = Cosmos, P = Player, near = (p, l) => Math.abs(p[2] - P.p[2]) < l, can = this.can?.[2];
    for (const v of D.vents) v.ends.forEach((e, n) => { if (!near(e.p, 34)) return; const on = can === v, p = plus(e.p, e.f, 0.73); if (v.open[n]) D.put('grate', plus(e.p, [0.75, 0.04, e.f[2] * 0.35]), Space.turnTo(0.3, Math.PI / 2, 0), 1, { glow: 0.3 }); else D.put('grate', p, Q.yaw(Math.atan2(e.f[0], e.f[2]) + Math.PI), 1, { glow: on ? 2 : 1 }); X.light(plus(p, [0, 0.6, 0]), on ? 0.7 : 0.45, on ? [0.05, 0.5, 0.25] : [0.01, 0.10, 0.05]); });
    if (this.duct) { const v = this.duct; spots.push({ p: [v.x, 0.72, P.p[2] - Math.cos(P.yaw) * 0.6], r: 4.2, c: [1.5, 1.7, 1.9] }); }
    for (const l of D.ladders) if (near(l.p, 40) && can === l) X.light(plus(l.p, [0, l.g * 0 + 1.4, 0]), 0.5, [0.05, 0.45, 0.2]);
    const w = D.tower; if (w && near(w.p, 60) && !D.sky) { D.put('lever', plus(w.p, [0, 0, -0.55]), Q.yaw(Math.PI), 1, { glow: w.off ? 0 : 1 }); if (!w.off) X.light(plus(w.p, [0, 1.2, 0]), 0.9 + Math.sin(t * 4) * 0.15, [0.5, 0.10, 0.03]); }
  },
  tips() {
    const T = Touch.on, sp = T ? '「登る」' : 'スペース', b = (w) => T ? `「${w}」` : 'スペース', fight = this.foes.some((e) => e.state === 'fight'), k = this.can?.[0]; if (this.duct) return `<b>空気口の中</b>${T ? 'スティックを上へ' : '↑ で'}はって進む。ここなら見つからない`; if (this.climb) return `<b>はしご</b>${T ? 'スティックの上下' : '↑↓'}で登り降り`; if (k === 'off') return `<b>灯りの元</b>${b('切る')}で落とすと、あたりがまっ暗になる`; if (!fight && !this.box) { if (k === 'duct') return `<b>空気口</b>${b('入る')}で中へ。となりの部屋へ抜けられる`; if (k === 'ladder') return `<b>はしご</b>${sp}で登る。高い所は見つかりにくい`; if (this.lean) return '<b>壁に張りついている</b>気づかれにくい。歩くと離れる'; if (k === 'up' && this.tip < 70) return `<b>登れる</b>${sp}で上へよじ登る`; if (this.y > CLIMB.tall && this.tip < 90) return '<b>高い所</b>下の警備兵から見えにくい。真上から飛びおりると、気絶させられる'; }
    return ClimbOld.tips.call(this);
  },
  drawHush(t, blobs) { ClimbOld.drawHush.call(this, t, blobs); },
});
