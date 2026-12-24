'use strict';
// がけ崩れ。ふちに乗った大岩か、同じ所のがけを撃ち続けると、がけがえぐれて岩がなだれ落ちる。
// 下にいる敵も、上にいる砂漠の民も巻きこむ。谷のまん中までは、ほとんど届かない。
const CRAG = { hp: 3, wall: 6, wide: 9, deep: 5 };
PACK.crag = { mid: 0, tip: '<b>大岩だ！</b>撃つと、がけが崩れ落ちる。下の敵も上の敵も巻きこめ' };

Object.assign(Strider, {
  // がけの上の、谷に近い棚のふち。なければ null
  ledge(d, s) { const W = Gorge.wide(d, s), y = (a) => Gorge.wall(d, s * (W + a)); let a = 1.5; while (a < 9 && !(y(a) > 4 && y(a + 0.9) - y(a) < 0.35)) a += 0.3; return a >= 9 || y(a) > 24 || Gorge.over(d, 0) ? null : a; },

  crumble(dt) {
    const P = Player, G = Game; this.fallT -= dt;
    for (; this.nextCrag < this.d + 210; this.nextCrag += 55 + Math.random() * 45) {
      const d = this.nextCrag, s = Math.random() < 0.5 ? -1 : 1, a = d > 60 ? this.ledge(d, s) : null; if (a === null) continue;
      const u = s * (Gorge.wide(d, s) + a - 0.2), p = [Gorge.cx(d) + u, 0, -d]; p[1] = Gorge.land(p[0], p[2]) + 2.0; this.crags.push({ kind: 'crag', d, u, s, p, v: [0, 0, 0], r: 2.4, size: 1.5, hp: CRAG.hp, shake: 0, seed: Math.random() });
    }
    for (const c of this.crags) { c.shake = Math.max(0, c.shake - dt * 3); if (c.hp < CRAG.hp && Math.random() < dt * 12) this.puff([c.p[0] - c.s * 1.5, c.p[1] - 2, c.p[2] + (Math.random() - 0.5) * 3], 0.9); if (!this.met.crag && c.d - this.d < 75 && c.d > this.d + 30 && !this.note && this.tip > 9 && this.foes.length) { this.met.crag = true; this.note = { tip: PACK.crag.tip, t: 4.5 }; } }
    this.crags = this.crags.filter((c) => c.hp > 0 && c.d > this.d - 12); for (const c of this.cracks) c.t -= dt; this.cracks = this.cracks.filter((c) => c.t > 0);
    for (const f of Gorge.falls) { const was = f.t; f.t += dt; f.z = CRAG.deep * soft(0, 0.8, f.t); if (was < 0.8 && f.t >= 0.8) Dune.last = null; if (f.t < 1.1 && Math.random() < dt * 34) { const q = f.d + (Math.random() - 0.5) * CRAG.wide * 1.6, u = f.s * (Gorge.wide(q, f.s) + Math.random() * 3 - 1.5); this.puff([Gorge.cx(q) + u, Gorge.floor(q, u) + Math.random() * f.y, -q], 3.2); } }
    Gorge.falls = Gorge.falls.filter((f) => f.d > this.d - 45);

    for (const o of this.rocks) {
      o.t += dt; const d = -o.p[2], u = o.p[0] - Gorge.cx(d), speed = V.len(o.v), low = Math.abs(d - this.d) < o.r + 1.6 && Math.hypot(o.p[0] - P.p[0], o.p[2] - P.p[2]) < o.r + 0.8 && this.h < o.p[1] + o.r - 0.2 && o.p[1] - o.r < this.h + 3.5;
      if (low && !G.dead && !this.drop) { const s = Math.sign(this.u - u) || 1; if (speed > 8) { if (!o.struck) { o.struck = true; this.hurt(6, P.p); this.slide = s * 8; Sound.thud(0.8); } } else this.slide = clamp(this.slide + s * 40 * dt, -7, 7); }
      if (o.rest) continue; o.v[1] -= 24 * dt; for (let i = 0; i < 3; i++) o.p[i] += o.v[i] * dt; const w = Math.min(9, speed / o.r) * dt; o.q = V4norm(Q.mul([Math.sin(w / 2) * o.ax, 0, Math.sin(w / 2) * o.az, Math.cos(w / 2)], o.q));
      if (speed > 4) for (const e of this.foes) if (e.hp > 0 && e.kind !== 'scout' && !o.hits.has(e) && V.len(this.mid(e).map((x, i) => x - o.p[i])) < o.r + 1.4 * e.size) { o.hits.add(e); this.spark(this.mid(e), 8, 10); Sound.thud(0.7); this.harm(e, 9, [-o.s * 5, 3, 0]); if (e.hp <= 0) G.sfx('岩の下敷き!!', 1.2); }
      if (Gorge.over(-o.p[2], o.p[0] - Gorge.cx(-o.p[2]))) { if (o.p[1] < -26) o.gone = true; continue; }
      const y = Gorge.land(o.p[0], o.p[2]) + o.r * 0.55; if (o.p[1] > y) continue;
      const k = 0.4, gx = (Gorge.land(o.p[0] + k, o.p[2]) - Gorge.land(o.p[0] - k, o.p[2])) / (2 * k), gz = (Gorge.land(o.p[0], o.p[2] + k) - Gorge.land(o.p[0], o.p[2] - k)) / (2 * k), n = V.norm([-gx, 1, -gz]), vn = V.dot(o.v, n); o.p[1] = Math.min(y, o.p[1] + 14 * dt + Math.max(0, y - o.p[1]) * 0.5);
      if (vn < 0) { o.v = o.v.map((x, i) => x - 1.32 * vn * n[i]); if (vn < -6) { this.puff([o.p[0], y, o.p[2]], 1.2 + o.r); if (Math.random() < 0.5) Sound.thud(clamp(o.r * 0.35, 0.2, 0.7)); G.addShake(0.08); } }
      const f = Math.exp(-(n[1] < 0.8 ? 1.5 : Math.abs(u) < Gorge.wide(d, o.s) - 8 ? 9 : 3.2) * dt);      // 谷のまん中へ来るほど、砂に止められる
      o.v[0] *= f; o.v[2] *= f; if (n[1] > 0.8 && V.len(o.v) < 1.6 && o.t > 0.8) { o.rest = true; o.p[1] = y; }
    }
    this.rocks = this.rocks.filter((o) => !o.gone && -o.p[2] > this.d - 25);
  },

  // 弾ががけに当たった。同じ所に続けて当たると、ひびが広がって崩れる
  strike(p, d, u) {
    if (Gorge.wall(d, u) < 1.5) return; const s = u < 0 ? -1 : 1; this.chips(p, 3); let c = this.cracks.find((c) => c.s === s && Math.abs(c.d - d) < 7); if (!c) this.cracks.push(c = { d, s, n: 0, t: 0 }); c.n++; c.t = 3;
    if (c.n >= CRAG.wall && this.fallT <= 0 && this.landslide(c.d, s)) c.t = 0;
  },
  chipCrag(c, p) { c.hp--; c.shake = 1; this.chips(p, 6); this.spark(p, 4, 7); Sound.thud(0.35); if (c.hp <= 0 && !this.landslide(c.d, c.s, c)) c.hp = 1; },

  landslide(d, s, crag) {
    const G = Game; if (Gorge.falls.length >= 4 || Gorge.falls.some((f) => f.s === s && Math.abs(f.d - d) < 11)) return false;
    const y = Math.min(24, Math.max(8, Gorge.wall(d, s * (Gorge.wide(d, s) + 3)))), n = Touch.on ? 11 : 17; this.fallT = 2.5;
    const add = (p, v, r) => this.rocks.push({ p, v, r, s, q: Q.yaw(Math.random() * 6), ax: Math.random() - 0.5, az: s * 0.8, t: 0, rest: false, hits: new Set(), kind: Math.random() });
    if (crag) { crag.hp = 0; add(crag.p.slice(), [-s * 3, 1, 0], crag.r * 0.85); }
    for (let i = 0; i < n; i++) { const q = d + (Math.random() - 0.5) * CRAG.wide * 1.5, a = Math.random() * 1.6, u = s * (Gorge.wide(q, s) + a); add([Gorge.cx(q) + u, Gorge.floor(q, u) + y * (0.45 + 0.6 * Math.random()), -q], [-s * (2 + Math.random() * 4.5), Math.random() * 3, (Math.random() - 0.5) * 5], 0.45 + Math.pow(Math.random(), 2) * 1.5); }
    Gorge.falls.push({ d, s, y, t: 0, z: 0 }); let hit = 0; for (const e of this.foes) if (e.kind === 'scout' && e.hp > 0 && Math.sign(e.u) === s && Math.abs(e.d - d) < CRAG.wide + 2) { hit++; this.harm(e, 99, [-s * 7, 0, 0]); }
    const near = clamp(1.3 - Math.abs(d - this.d) / 90, 0.3, 1); Sound.landslide(near); G.addShake(0.55 * near); G.score += 50; G.sfx(hit ? 'がけごと崩した!!' : 'がけ崩れ!!', 1.35); return true;
  },

  // ふちの大岩、落ちる岩、転がった岩を、描く一覧に並べる
  loose() {
    const L = Dune.loose; L.length = 0; const put = (p, s, q, r) => L.push(p[0], p[1], p[2], s[0], s[1], s[2], q[0], q[1], q[2], q[3], r);
    for (const c of this.crags) { const j = c.shake * Math.sin(Game.time * 60) * 0.12, a = c.seed * 6, at = (x, y, z) => [c.p[0] + x + j, c.p[1] + y, c.p[2] + z]; put(at(0, 0.3, 0), [3.3, 3.0, 3.5], Q.yaw(a), c.seed); put(at(-c.s * 0.3, 2.9, 0.5), [1.7, 1.3, 1.6], Q.yaw(a + 2), 0.7); for (const [z, m] of [[-3.0, 1.5], [2.9, 1.2]]) put(at(c.s * 0.6, m * 0.4 - 1.9, z), [m, m * 0.8, m], Q.yaw(a + z), 0.4); }
    for (const o of this.rocks) put(o.p, [o.r * 1.3, o.r * 1.1, o.r * 1.35], o.q, o.kind);
  },
});
const V4norm = (q) => { const l = Math.hypot(...q) || 1; return q.map((x) => x / l); };
