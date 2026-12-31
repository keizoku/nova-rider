'use strict';
// 雪山の激急斜面。大渓谷の先で、道が崖のように落ちこむ。そりは一気に速くなり、氷の柱の間をすべり落ちる
//   Gorge.steeps = [{ a, b, k, … }]。steep は、いま近い1つ。a から r1 かけて傾きが増し、b から r2 かけて、もとの坂にもどる。k は、ふつうの坂に足す傾き
//   downAt（GLSL、js/frost.js）と Gorge.deeper は、同じ形
const CHUTE = { k: 1.1, r1: 34, r2: 60, len: 525, after: 115, rest: 105, cruise: 74, boost: 88, slow: 48, high: 6, more: 13 };
{ const part = (x, r) => { const t = x / r; return x <= 0 ? 0 : x < r ? r * (t * t * t - t * t * t * t / 2) : x - r / 2; };
  const reset = Strider.reset, floor = Gorge.floor, things = Gorge.things, gap = Gorge.gap;
  Object.assign(Gorge, {
    steep: null, steeps: [],
    // ふつうの坂より、どれだけ低いか
    deeper(d) { let y = 0; for (const s of this.steeps) y += s.k * (part(d - s.a, CHUTE.r1) - part(d - s.b, CHUTE.r2)); return y; },
    // その場所の下り坂の傾き。1 なら45度
    fall(d) { let y = FROST_SLOPE; if (this.ice) for (const s of this.steeps) y += s.k * (soft(0, CHUTE.r1, d - s.a) - soft(0, CHUTE.r2, d - s.b)); return y; },
    floor(d, u) { const y = floor.call(this, d, u); return this.ice && this.steeps.length ? y - this.deeper(d) : y; },
    gap(k) { const g = gap.call(this, k); return g && this.ice && this.steeps.some((s) => g.c > s.a - 110 && g.c < s.b + 130) ? null : g; },
    things(k) {
      const has = this.cells.has(k), L = things.call(this, k), S = this.ice ? this.steeps : []; if (has || !S.length) return L; const F = L.filter((o) => S.every((s) => o.d < s.a - 70 || o.d > s.b + 130));
      for (const s of S) for (const o of s.posts) if (Math.floor(o.d / 16) === k) F.push(o); this.cells.set(k, F); return F;
    },
    // a から始まる斜面を置く（js/steppe.js の spread から呼ぶ）。この間の急カーブは休ませる
    // 柱は3つの区間で並びが変わる。区間の順番は、面ごとにちがう。左右に1本ずつ → 2本の門をくぐる → つまった左右。区間の境に、大ジャンプできる雪のこぶ
    // cliff は、尾根の先の絶壁（js/ridge.js）。もっと急で、こぶは置かない
    plummet(a, cliff) {
      const len = cliff ? cliff.len : CHUTE.len, b = a + len, id0 = cliff ? 91e4 : 9e5, posts = [], turn = [[0, 1, 2], [1, 0, 2], [2, 1, 0], [0, 2, 1]][Math.floor(this.rnd(cliff ? 2 : 1, 810) * 4)], R = (n, k) => this.rnd(n, (cliff ? 851 : 811) + k), hit = cliff ? [] : [a + CHUTE.len * 0.36, a + CHUTE.len * 0.70]; let side = R(3, 0) < 0.5 ? -1 : 1, i = 0;
      const post = (d, u) => posts.push({ d, u, r: 1.5, h: 8 + R(i, 2) * 4, tall: true, a: R(i, 3) * 6, s: R(i, 4), id: id0 + i++ });
      for (let d = a + 62; d < b + 4; side = -side) {
        const z = cliff ? i % 5 > 2 ? 1 : 0 : turn[d < hit[0] ? 0 : d < hit[1] ? 1 : 2], near = hit.some((h) => d > h - 20 && d < h + 44); if (near) { d += 8; side = -side; continue; }
        if (z === 1) { const c = side * (1.2 + R(i, 1) * 2.4); post(d, c - 5.4); post(d + 1, c + 5.4); d += 48; } else { post(d, side * (2.6 + R(i, 1) * 4)); d += z ? 31 : 37; }
      }
      hit.forEach((d, k) => { for (const u of [-5.2, 0, 5.2]) posts.push({ d: d + Math.abs(u) * 0.3, u, r: 2.3, h: 0.95, tall: false, a: 0, s: R(k * 7 + u, 5), id: 9e5 + 500 + i++ }); });
      this.steep = { a, b, posts, told: 0, top: 0, k: cliff ? cliff.k : CHUTE.k, cliff: !!cliff }; this.steeps.push(this.steep); this.steeps.sort((p, q) => p.a - q.a); this.cells.clear();
    },
  });
  const get = Bend.get; Bend.get = function (j) { const b = get.call(this, j); return b && Gorge.ice && Gorge.steeps.some((s) => b.s + b.L > s.a - CHUTE.after && b.s < s.b + CHUTE.r2 + CHUTE.rest) ? null : b; };
  Strider.reset = function (keep) { Gorge.steep = null; Gorge.steeps = []; reset.call(this, keep); };
}

{ const S0 = { step: Sled.step, tips: Sled.tips, reset: Sled.reset, route: Sled.route, goal: Sled.drawGoal };
Object.assign(Sled, {
  chute: 0,
  reset(keep) { S0.reset.call(this, keep); this.chute = 0; this.plungeK = 0; },
  route() { const r = S0.route.call(this), s = Gorge.steep; if (s && this.d < s.b) r.marks.push({ d: (s.a + s.b) / 2, c: 'gap', r: 3 }); return r; },
  // 斜面での速さの目安。下るほど速くなる。斜面でなければ null
  rate(c, fast) { return this.chute ? c.slow ? CHUTE.slow : (fast ? CHUTE.boost : CHUTE.cruise) + CHUTE.more * soft(0, Gorge.steep.b - Gorge.steep.a, this.d - Gorge.steep.a) : null; },
  step(dt, c) {
    const L = Gorge.steeps; if (L.length) Gorge.steep = L.find((s) => this.d < s.b + 180) || L[L.length - 1]; const s = Gorge.steep, G = Game; if (!s || this.clear || G.dead) { this.chute = 0; return S0.step.call(this, dt, c); }
    const was = this.d; if (was > s.a - 150 && was < s.b + 60) this.wait = Math.max(this.wait, 1.5);
    if (!s.told && was > s.a - 95) { s.told = 1; G.sfx(s.cliff ? '絶壁だ!!' : '激急斜面だ!!', 1.5); for (const w of [0, 150, 300]) setTimeout(() => Sound.tone(0.15, 784, 784, 0.11, 'square'), w); }
    this.chute = was > s.a + 8 && was < s.b + CHUTE.r2 * 0.4 ? 1 : 0; S0.step.call(this, dt, c); if (this.drop) return; if (this.d > s.a - 5 && this.d < s.b + CHUTE.r2 + 90) this.hug(dt);
    // 追っ手も、斜面にそって下る
    for (const e of this.foes) if (e.hp > 0 && !e.air && e.kind !== 'hawk' && e.d > s.a && e.d < s.b + CHUTE.r2) { e.h = Gorge.floor(e.d, e.u); e.p[1] = e.h; }
    if (this.chute) {
      s.top = Math.max(s.top, this.speed); if (!G.calm) G.shake = Math.max(G.shake, clamp((this.speed - 50) / 38, 0, 1) * 0.22);
      if ((this.gust = (this.gust || 0) - dt) < 0) { this.gust = 0.18; Sound.burst(0.10 + this.speed * 0.0016, 700 + this.speed * 22, 420, 0.36); }
      if (!this.air && Math.random() < dt * 60) this.puff(plus(Player.p, [(Math.random() - 0.5) * 2.2, 0.2, 1.2]), 1.7);
    }
    if (this.d > s.b + CHUTE.r2 * 0.6 && this.d < s.b + 175 && this.speed > 43) this.speed = damp(this.speed, 42, 1.3, dt);      // 次の急カーブまでに、ふつうの速さへもどる
    const edge = s.a + CHUTE.r1 - 6, foot = s.b + CHUTE.r2 * 0.75;
    if (was <= edge && this.d > edge && !this.air) { this.air = true; this.vh = -Gorge.fall(this.d) * this.pace + 6; Sound.whoosh(1); G.addShake(0.3); }      // 落ちこむ所で、ふわりと浮く
    if (was <= foot && this.d > foot) { this.crouch = 0.8; G.addShake(0.7); Sound.thud(1); for (let i = 0; i < 24; i++) this.puff(plus(Player.p, [(Math.random() - 0.5) * 6, Math.random() * 1.5, (Math.random() - 0.3) * 5]), 2.3); G.score += 1500; G.sfx(`${s.cliff ? '絶壁を駆け下りた!!' : 'すべり切った!!'} 最高 ${Math.round(s.top * 3.6)}km/h`, 1.4); G.heal(8); }
  },
  // 急な下りで跳んだ時は、空へ放り出されず、斜面にそって飛ぶ
  hug(dt) { if (!this.air || this.flying) return; const over = this.h - Gorge.floor(this.d, this.u) - CHUTE.high; if (over <= 0) return; const v = -Gorge.fall(this.d) * this.pace - Math.min(over * 2.5, 14); if (this.vh > v) this.vh = damp(this.vh, v, 7, dt); },
  tips() {
    const s = Gorge.steep, T = Touch.on; if (s && !this.drop && !(this.whirl > 0) && !Game.dead) { if (this.d > s.a - 95 && this.d < s.a + 10) return s.cliff ? '<b>この先は絶壁だ！</b>まっすぐ飛びこめ。駆け下りるぞ' : '<b>激急斜面だ！</b>まっさかさまに、すべり落ちるぞ'; if (this.chute) return `<b>氷の柱をよけろ！</b>${T ? 'スティックの左右' : '← →'}で曲がり、${T ? '下' : '↓'}でブレーキ`; } return S0.tips.call(this);
  },
  // 落ちこむふちに立つ、赤い灯りの旗
  drawGoal(t) {
    S0.goal.call(this, t); const s = Gorge.steep; if (!s || this.d < s.a - 330 || this.d > s.a + 40) return;
    for (let i = 0; i < 4; i++) { const d = s.a + 4 - i * 20; for (const e of [-1, 1]) { const p = Gorge.at(d, e * (s.cliff ? 4.4 : 11)), k = 0.4 + 0.9 * Math.max(0, Math.sin(t * 9 + i * 0.9)); Dune.put('flagpole', p, Q.yaw(Gorge.yaw(d)), [e, 1, 1], { lit: 1, glow: 0.7 }); Cosmos.light(plus(p, [0, 3.45, 0]), 1.3, [1.7 * k, 0.28 * k, 0.06 * k]); } }
  },
}); }
