'use strict';
// 雪山の、谷が開ける所。木の生えたなだらかな「雪の森」と、右から雪崩が襲いかかる「大雪原」
//   Gorge.plains = [{ a, b, wood }]。a〜b で谷の幅が広がり、がけは低くなる。openAt（GLSL、js/frost.js）と Gorge.open は同じ形
//   大雪原の左には、緑に光る旗の列がある（line）。雪崩はその手前で止まるので、旗の左へ入れば、かならず助かる
//   場所は、激急斜面のあとの急カーブの先。足りない分だけ、コースを長くする。大作戦では、大雪原だけ
const STEPPE = { wide: 75, flat: 0.7, in: 60, out: 110, wood: 500, dip: 0.52, glen: 430, field: 440, rest: 70, sweep: 16, line: -20, from: 92, call: 45, safe: 85, hurt: 18 };
{ const fall = Gorge.fall, wide = Gorge.wide, floor = Gorge.floor, wall = Gorge.wall, gap = Gorge.gap, things = Gorge.things, get = Bend.get, reset = Strider.reset;
  Object.assign(Gorge, {
    plains: [],
    // 雪の森の途中の、急な下り坂（downAt（GLSL、js/frost.js）と同じ形）
    dipped(d) { const p = this.plains.find((p) => p.dip), q = p && p.dip, part = (x, r) => { const t = x / r; return x <= 0 ? 0 : x < r ? r * (t * t * t - t * t * t * t / 2) : x - r / 2; }; return q ? q.k * (part(d - q.a, 34) - part(d - q.b, 60)) : 0; },
    fall(d) { const p = this.ice && this.plains.find((p) => p.dip), q = p && p.dip; return fall.call(this, d) + (q ? q.k * (soft(0, 34, d - q.a) - soft(0, 60, d - q.b)) : 0); },
    open(d) { if (!this.ice) return 0; for (const p of this.plains) if (d > p.a && d < p.b) return soft(p.a, p.a + STEPPE.in, d) * (1 - soft(p.b - STEPPE.out, p.b, d)); return 0; },
    wide(d, s) { return wide.call(Gorge, d, s) + (Gorge.plains.length ? STEPPE.wide * Gorge.open(d) : 0); },
    floor(d, u) { const y = floor.call(this, d, u) - (this.ice && this.plains.length ? this.dipped(d) : 0), k = this.plains.length ? this.open(d) : 0; return k ? y - 0.2 * k * Math.sin(u * 0.5 + d * 0.15) : y; },
    wall(d, u) { const y = wall.call(this, d, u); return y && this.plains.length ? y * (1 - STEPPE.flat * this.open(d)) : y; },
    gap(k) { const g = gap.call(this, k); return g && this.ice && this.plains.some((p) => g.c > p.a - 40 && g.c < p.b + 45) ? null : g; },
    things(k) {
      const has = this.cells.has(k); let L = things.call(this, k); if (has || !this.ice || !this.plains.length) return L; const d0 = k * 16, p = this.plains.find((p) => d0 > p.a - 16 && d0 < p.b); if (!p) return L;
      if (p.lake) return L; if (p.beast && d0 > p.a + 230) L = L.filter((o) => Math.abs(o.u) > 34); else if (!p.wood && !p.beast) L = L.filter((o) => !o.tall || o.u > 30);
      // 雪の森の木。となりと 6.5m はあける。まん中ほど、よけがいがあるように少し多め
      else { L = []; for (let i = 0; i < 26; i++) { if (p.beast && (i < 4 || i % 3 === 2)) continue; const r = (n) => this.rnd(k, 700 + i * 6 + n), d = d0 + r(0) * 16, v = r(1) * 2 - 1, u = v * (i < 4 ? 22 : 84), W = this.wide(d, u < 0 ? -1 : 1) - 4; if (p.dip && i % 2 && d > p.dip.a - 10 && d < p.dip.b + 60) continue; if (d < p.a + 40 || d > p.b - 45 || p.beast && d > p.a + 225 || Math.abs(u) > W || i >= 4 && Math.abs(u) < 18) continue; const m = 1.0 + r(2) * r(2) * 1.35; if ([L, this.cells.get(k - 1) || []].some((A) => A.some((o) => Math.hypot(o.d - d, o.u - u) < 6.5))) continue; L.push({ d, u, r: 0.28 + m * 0.16, h: 7.3 * m, tall: true, tree: m, a: r(3) * 6, s: r(4), id: 4e6 + k * 32 + i }); } }
      this.cells.set(k, L); return L;
    },
    // 場所を決める
    spread(short) {
      this.plains = []; this.steep = null; this.steeps = []; this.ridge = null; const S = STEPPE, L = this.last, rnd = (n) => this.rnd(n, 640), seq = short ? Sled.trip.short : Sled.trip.seq; let from = this.rift ? this.rift.b + 60 : 700, a = from + S.rest, n = 0;
      // 激急斜面から始まる時は、すべり下りたあとの急カーブを1つ曲がってから。ほかは、大渓谷の先の急カーブを曲がってから
      const after = (from) => { for (let j = 0; j < 12; j++) { const b = get.call(Bend, j); if (b && b.s > from && !(this.rift && this.rift.skip === j)) return b.s + b.L + S.rest; } return from + S.rest; };
      if (seq[0] === 'steep' && this.rift) a = this.rift.b + CHUTE.after; else a = after(from);
      for (const k of seq) {
        const plain = (len, o) => { this.plains.push({ a, b: a + len, wood: false, told: false, ...o }); a += len + S.rest; };
        if (k === 'steep') { if (n) a += CHUTE.after - S.rest; this.plummet(a); a += CHUTE.len + CHUTE.r2; a = n ? a + S.rest : after(a); }
        if (k === 'ridge') { this.ridge = this.crest(a); a = this.ridge.b; this.plummet(a, RIDGE.cliff); a += RIDGE.cliff.len + CHUTE.r2 + S.rest; }
        if (k === 'wood') { const w = TRIPS.woods[Math.floor(rnd(1) * TRIPS.woods.length)]; plain(S.wood, { wood: true, lips: w.lips, dip: { a: a + w.dip[0], b: a + w.dip[1], k: S.dip, top: 0 } }); }
        if (k === 'lake') { this.plains.push(this.freeze(a)); a += LAKE.len + S.rest; }
        if (k === 'beast') plain(YETI.len, { beast: true, at: YETI.at + (rnd(2) - 0.4) * 45 });
        if (k === 'field') plain(S.field, {});
        if (k === 'glen') a += S.glen;
        n++;
      }
      const end = a - S.rest + (['steep', 'ridge'].includes(seq[seq.length - 1]) ? 260 : 175); if (L.c < end) { L.c = end; this.end = L.c + L.h + 22; } this.cells.clear();
    },
  });
  // 開けた所には、急カーブを作らない
  Bend.get = function (j) { const b = get.call(this, j), P = Gorge.ice ? Gorge.plains : []; return b && P.some((p) => b.s + b.L > p.a - 20 && b.s < p.b + 40) ? null : b; };
  Strider.reset = function (keep) { Gorge.plains = []; reset.call(this, keep); };
}

{ const S0 = { rate: Sled.rate, step: Sled.step, tips: Sled.tips, reset: Sled.reset, route: Sled.route, loose: Sled.loose, blasts: Sled.blasts }, goal0 = Sled.drawGoal;
Object.assign(Sled, {
  slip: null,      // 右からの雪崩。x は先頭の横の場所、t は始まってからの秒
  reset(keep) { S0.reset.call(this, keep); this.slip = null; Gorge.spread(Game.short); this.last = null; Dune.last = null; },
  route() { const r = S0.route.call(this), f = Gorge.plains.find((p) => !p.wood && !p.lake && !p.beast); if (f && this.d < f.b) r.marks.push({ d: (f.a + f.b) / 2, c: 'gap', r: 4 }); return r; },
  // 雪崩の先頭。前の方ほど遅れて来る
  front(d) { const s = this.slip; return s ? Math.max(s.x + (d - this.d) * 0.10 + 3 * Math.sin(d * 0.06 + s.t * 1.3) + 1.6 * Math.sin(d * 0.17 - s.t * 2), STEPPE.line + 4 + Math.sin(d * 0.11 + s.t * 2)) : 1e9; },
  rate(c, fast) { const q = this.steepWood(); return q && this.d > q.a + 12 && this.d < q.b + 25 ? c.slow ? 34 : fast ? 68 : 58 : S0.rate.call(this, c, fast); },
  steepWood() { const p = Gorge.plains.find((p) => p.dip); return p && p.dip; },
  // 雪の森の下り坂。落ちこむ所で浮き、ふもとまで一気にすべる
  sink(was, q, dt) {
    const G = Game, edge = q.a + 26, foot = q.b + 45; for (const e of this.foes) if (e.hp > 0 && !e.air && e.kind !== 'hawk' && e.d > q.a && e.d < q.b + 60) { e.h = Gorge.floor(e.d, e.u); e.p[1] = e.h; } if (this.d < q.a - 60 || this.d > q.b + 80 || this.drop) return;
    if (!q.told && this.d > q.a - 45) { q.told = 1; G.sfx('急な下り坂だ!!', 1.4); for (const w of [0, 150, 300]) setTimeout(() => Sound.tone(0.15, 784, 784, 0.11, 'square'), w); }
    if (was <= edge && this.d > edge && !this.air) { this.air = true; this.vh = -Gorge.fall(this.d) * this.pace + 5; Sound.whoosh(1); G.addShake(0.3); }
    if (this.d > edge && this.d < foot) { q.top = Math.max(q.top, this.speed); if (!G.calm) G.shake = Math.max(G.shake, clamp((this.speed - 45) / 30, 0, 1) * 0.18); if ((this.gust = (this.gust || 0) - dt) < 0) { this.gust = 0.18; Sound.burst(0.10 + this.speed * 0.0016, 700 + this.speed * 22, 420, 0.36); } if (!this.air && Math.random() < dt * 60) this.puff(plus(Player.p, [(Math.random() - 0.5) * 2.2, 0.2, 1.2]), 1.7); }
    if (was <= foot && this.d > foot) { this.crouch = 0.7; G.addShake(0.5); Sound.thud(0.9); for (let i = 0; i < 18; i++) this.puff(plus(Player.p, [(Math.random() - 0.5) * 6, Math.random() * 1.5, (Math.random() - 0.3) * 5]), 2.1); G.score += 400; G.sfx(`木の間をすべり下りた!! ${Math.round(q.top * 3.6)}km/h`, 1.3); }
  },
  step(dt, c) {
    const P = Gorge.plains, G = Game, was = this.d, p = P.find((p) => this.d > p.a - 30 && this.d < p.b); S0.step.call(this, dt, c); { const q = this.steepWood(); if (q && !this.clear && !G.dead) this.sink(was, q, dt); if (q && !this.drop && this.d > q.a - 5 && this.d < q.b + 110) this.hug(dt); } if (this.clear || !P.length) { this.slip = null; return; }
    if (p && !G.dead) {
      if (!p.told) { p.told = true; if (p === P[0]) { G.heal(45); Sound.heal(); } if (p.wood) G.sfx('雪の森だ!', 1.3); }
      if (p.wood || p.beast) { this.wait += dt * 0.5; Gorge.around(this.d + 14, 14, (o) => { const x = o.d - this.d, z = this.u - o.u; if (o.tree && x > 0 && x < 22 && Math.abs(z) < o.r + 1.1) this.slide += Math.sign(z || 1) * 20 * dt * (1 - x / 22); }); }      // 幹のすれすれは、少しだけ自動でよける
      if (!this.drop) this.snow = Math.min(this.snow, this.d - 70);      // うしろの雪崩は、広い所では勢いが落ちる
      if (!p.wood && !p.lake && !p.beast && !p.run && this.d > p.a + STEPPE.call) { p.run = true; this.slip = { x: STEPPE.from, t: 0, p, hit: 0 }; G.sfx('左へ逃げろ!!', 1.9); G.addShake(0.6); Sound.explode(0.7); for (const w of [0, 150, 300, 450]) setTimeout(() => Sound.tone(0.16, 880, 700, 0.12, 'square'), w); }
    }
    const s = this.slip; if (!s) return; s.t += dt; s.hit -= dt; if (this.d < s.p.b - STEPPE.safe) { this.wait = Math.max(this.wait, 2); s.x -= (STEPPE.sweep + Math.min(2, (G.wave - 1) * 0.25)) * Math.min(1, s.t / 0.8) * dt; s.x = Math.max(s.x, STEPPE.line - 6, s.hurt ? this.u + 12 : -99); if (!s.home && this.u < STEPPE.line - 1 && !G.dead) { s.home = true; G.sfx('ここなら安全だ!!', 1.4); Sound.heal(); } } else { if (!s.out) { s.out = true; if (!G.dead) { G.score += s.hurt ? 300 : 900; G.sfx(s.hurt ? '逃げきった!' : '雪崩から逃げきった!!', 1.4); G.heal(20); Sound.heal(); } } s.x += 9 * dt; if (this.d > s.p.b + 60) { this.slip = null; return; } }
    const near = this.front(this.d) - this.u, k = clamp(1.2 - near / 90, 0.15, 1); if ((s.roar = (s.roar || 0) - dt) < 0) { s.roar = 0.4; Sound.burst(0.9 * k, 210, 70, 0.9, 'lowpass'); Sound.tone(0.32 * k, 46, 33, 0.8); } if (near < 45 && !G.calm) G.shake = Math.max(G.shake, (1 - near / 45) * 0.4);
    for (const e of this.foes) if (e.hp > 0 && e.kind !== 'hawk' && e.d < s.p.b - 40 && e.u > this.front(e.d)) { G.sfx('雪崩にのまれた!!', 1.2); this.harm(e, 99, [-6, 3, 0]); }
    if (near < 1 && s.hit <= 0 && !G.dead && !s.out && !this.drop) { s.hit = 99; s.hurt = true; G.inv = 0; this.hurt(STEPPE.hurt, Player.p); s.x += 20; this.slide = -24; this.air = true; this.vh = 6; if (!G.dead) G.sfx('雪崩に押し流された!', 1.2); G.addShake(1); this.fade = 0.55; }
  },
  tips() { const s = this.slip, T = Touch.on; if (s && !s.out && !this.drop && !Game.dead) return s.home && this.u < STEPPE.line + 1 ? '<b>ここなら安全だ！</b>旗の左側を、そのまま進め' : `<b>右から雪崩だ！</b>${T ? 'スティックを左へ' : '← で左へ'}。緑の旗を越えれば助かる`; const q = this.steepWood(); if (q && this.d > q.a - 45 && this.d < q.b + 20 && !this.drop && !Game.dead && !this.clear) return '<b>急な下り坂だ！</b>木にぶつからないよう、早めに曲がれ'; const p = Gorge.plains.find((p) => p.wood && this.d > p.a && this.d < p.a + 170); return p && !this.drop && !Game.dead && !this.clear ? '<b>雪の森だ！</b>木をよけて、すべり抜けろ' : S0.tips.call(this); },
  // 安全な場所のしるし。緑に光る旗の列と、そこへ流れる光の矢印
  drawGoal(t) {
    goal0.call(this, t); const p = Gorge.plains.find((p) => !p.wood && !p.lake && !p.beast && this.d > p.a - 120 && this.d < p.b); if (!p || this.clear) return; const line = STEPPE.line, s = this.slip;
    for (let d = Math.max(p.a + 40, Math.ceil((this.d - 12) / 18) * 18); d < Math.min(p.b - 50, this.d + 230); d += 18) { const q = Gorge.at(d, line), k = 0.55 + 0.45 * Math.sin(t * 6 - d * 0.1); Dune.put('safepole', q, Q.yaw(Gorge.yaw(d)), [-1.3, 1.25, 1.25], { lit: 1, glow: 0.3 }); Cosmos.light(plus(q, [0, 4.3, 0]), 2.1, [0.10 * k, 1.9 * k, 0.75 * k]); Cosmos.light(plus(q, [0, 0.4, 0]), 1.5, [0.05, 0.75, 0.30]); }
    if (!s || s.out || s.hurt || this.u < line || Game.dead) return;
    for (let n = 0; n < 4; n++) { const a = ((t * 1.1 + n / 4) % 1), u = this.u + 3 - a * 17, k = Math.sin(a * Math.PI); for (let i = -4; i <= 4; i++) { const d = this.d + 17 + i * 1.7, q = Gorge.at(d, u + Math.abs(i) * 0.9); Cosmos.light([q[0], Gorge.floor(d, u) + 0.35, q[2]], 1.0, [0.04 * k, 2.6 * k, 0.9 * k]); } }
  },
  // 転がり落ちる雪のかたまり
  loose() {
    S0.loose.call(this); const s = this.slip; if (!s) return; const L = Dune.loose, t = Game.time; for (let i = 0; i < 70; i++) { const r = (n) => ((Math.sin(i * 47.3 + n * 71.1) * 43758.5) % 1 + 1) % 1, a = (t * (0.6 + r(1) * 0.7) + r(2)) % 1, d = this.d - 25 + r(3) * 130, u = this.front(d) + 6 - a * 8, m = 0.4 + r(4) * r(4) * 2.4; if (d > s.p.b - 45 || d < s.p.a + 20) continue; L.push(Gorge.cx(d) + u, Gorge.floor(d, u) - 0.3 + Math.sin(a * Math.PI) * (0.6 + r(5) * 2.4), -d, m, m * 0.85, m * 1.1, ...V4norm([Math.sin(t * 3 + i), 0.3, Math.cos(i), Math.cos(t * 4 + i)]), r(6)); }
  },
  // 右からせまる、雪けむりの壁
  blasts() {
    const s = this.slip, C = Game.cam; if (s && C) { const N = Touch.on ? 130 : 230, t = Game.time, E = C.eye, list = []; for (let i = 0; i < N; i++) { const r = (n) => ((Math.sin(i * 17.9 + n * 63.2) * 43758.5) % 1 + 1) % 1, a = (t * (0.20 + r(1) * 0.16) + r(2)) % 1, b = Math.pow(r(3), 1.3) * 46, d = this.d - 26 + ((i * 0.618) % 1) * 175, u = this.front(d) + 3 + b - a * 8; if (d > s.p.b - 35 || d < s.p.a + 10) continue; const top = 4 + b * 0.8, R = 3.8 + b * 0.24 + r(5) * 3.6 + a * 1.6 + Math.max(0, d - this.d) * 0.018, y = Gorge.floor(d, u) + r(6) * r(6) * top * 1.3 + Math.sin(a * Math.PI) * 2.2, p = [Gorge.cx(d) + u, y, -d], w = minus(p, E), l = V.len(w); if (V.dot(w, C.fwd) < R * 0.5) continue; list.push([l, p, R, (0.70 + 0.16 * r(7)) * (0.60 + 0.40 * Math.min(1, r(6) * r(6) * top / 5)), a, r(8)]); } list.sort((a, b) => b[0] - a[0]); for (const [, p, R, k, a, q] of list) Cosmos.light(p, R, [k * 0.96, k * 0.98, k], 5, null, 0.06 + a * 0.9, q); }
    S0.blasts.call(this);
  },
}); }
