'use strict';
// 地下へ落ちこむ長いトンネル。トンネルの中で、線路が何度も急に落ち、左右に曲がりくねる
//   Gorge.mains は、もとからある急カーブ。Gorge.dives = [[始まり, 終わり, 傾き], …] で地面ごと低くなる（正が下り）
//   地面の形は js/scarp.js の diveAt（GLSL）と同じ。曲がりは Bend（js/bend.js）の turns.plan に、中のカーブもまぜて渡す
const PLUNGE = { len: 690, extra: 500, ease: 36, R: 60, arc: 1.12, push: 2.5, bank: 0.20, float: 3.2 };      // 中の作りは js/trips.js の holes
Object.assign(Gorge, {
  mains: [], dives: [], holes: [],
  // 急カーブの並びを決める。長いトンネルの分だけ、あとのカーブを先へずらす
  wind() {
    const T = this.turns, L = T.R * Math.PI / 2, P = PLUNGE; let more = 0; this.mains = []; this.dives = []; this.holes = []; T.plan = null; const plan = [];
    for (let j = 0; j < 16; j++) { const s = T.first + j * T.every + this.rnd(j, 901) * T.every * 0.22 + more, b = { s, L, k: Bend.side(j) / T.R, a: this.cx(s + L / 2), j }; this.mains.push(b); plan.push(b);
      if (!Rail.trip.at.includes(j)) continue; const hole = TRIPS.holes[Math.floor(this.rnd(j, 933) * TRIPS.holes.length)]; this.holes.push([s + L + 45, hole]); more += P.extra; const t = s + L + 45; let side = this.rnd(j, 931) < 0.5 ? -1 : 1; for (const [x, y, k] of hole.drops) this.dives.push([t + x, t + y, k]); for (const x of hole.bends) { const l = P.R * P.arc, q = t + x; plan.push({ s: q, L: l, k: side / P.R, a: this.cx(q + l / 2), inner: true }); side = -side; } }
    plan.sort((a, b) => a.s - b.s).forEach((b, i) => { b.j = i; }); T.plan = plan;
  },
  sunk(d) { let y = 0; if (this.rails) for (const [a, b, k] of this.dives) { if (d <= a) break; y += k * (ramp(d - a, PLUNGE.ease) - ramp(d - b, PLUNGE.ease)); } return y; },
  // 下り坂の傾き
  sheerAt(d) { let y = 0; if (this.rails) for (const [a, b, k] of this.dives) y += k * (soft(0, PLUNGE.ease, d - a) - soft(0, PLUNGE.ease, d - b)); return y; },
  deepTun(d, m = 0) { const t = this.under(d, m); return t && t[1] - t[0] > 400 ? t : null; },
});
const ramp = (x, r) => { const t = x / r; return x <= 0 ? 0 : x < r ? r * (t * t * t - t * t * t * t / 2) : x - r / 2; };
{ const floor = Gorge.floor, bore = Gorge.bore; Gorge.floor = function (d, u) { return floor.call(this, d, u) - (this.rails ? this.sunk(d) : 0); }; Gorge.bore = function () { this.wind(); bore.call(this); }; }
{ const S = { flat: Rail.flat, slope: Rail.slope, pace: Rail.pace, weight: Rail.weight, lean: Rail.lean, bore: Rail.bore, tunnel: Rail.tunnel, drawTunnel: Rail.drawTunnel, coastTip: Rail.coastTip };
Object.assign(Rail, {
  flat(d) { return S.flat(d) - Gorge.sunk(d); },
  slope(d) { return S.slope.call(this, d) - Gorge.sheerAt(d); },
  // 下りでは、どんどん速くなる
  pace() { const k = Gorge.sheerAt(this.base + this.s), t = Gorge.deepTun(this.base + this.s, -30); return t ? clamp(1.28 + k * 1.05, 1.1, 1.95) : S.pace.call(this); },
  weight(d = this.base + this.s) { if (!Gorge.deepTun(d)) return S.weight.call(this, d); return clamp(RAIL.g - this.v * this.v * (Gorge.sheerAt(d + 6) - Gorge.sheerAt(d - 6)) / 12 * 0.9, PLUNGE.float, RAIL.g); },
  // カーブの内側へ、車両が傾く
  lean(d) { return S.lean.call(this, d) + (Gorge.deepTun(d) ? this.curve(d) * PLUNGE.bank : 0); },
  // 中のカーブの強さ（-1〜1、右が正）
  curve(d) { let r = 0; for (const b of Gorge.turns.plan || []) if (b.inner && d > b.s && d < b.s + b.L) r = Math.sign(b.k) * soft(b.s, b.s + 16, d) * (1 - soft(b.s + b.L - 16, b.s + b.L, d)); return r; },
  bore() { this.dive = null; S.bore.call(this); this.gates = this.gates.filter((g) => !Gorge.deepTun(g.d)); for (const [a, h] of Gorge.holes) if (Gorge.deepTun(a + 9)) for (const x of h.beams) this.gates.push({ d: a + x, low: true }); this.gates.sort((p, q) => p.d - q.d); },
  tunnel(dt) {
    S.tunnel.call(this, dt); const d = this.base + this.s, t = Gorge.deepTun(d), G = Game; if (!t) { this.dive = null; this.pushT = 0; return; }
    const D = this.dive || (this.dive = { up: null, said: null, z: 0, w: 0, turn: null }), k = Gorge.sheerAt(d), live = !this.clear && !G.dead && this.fall <= 0 && !this.haul, c = this.curve(d);
    // 落ちる
    const drop = Gorge.dives.find((v) => v[2] > 0 && d > v[0] - 34 && d < v[1]); if (drop && D.said !== drop) { D.said = drop; if (live) G.sfx(drop[0] - t[0] < 60 ? '地下へ落ちるぞ!!' : 'まだ落ちる!!', 1.6); Sound.burst(0.45, 260, 1700, 1.5); Sound.tone(0.12, 180, 60, 1.6, 'sawtooth'); }
    if (k > 0.08) { if ((D.z -= dt) < 0) { D.z = 0.2; Sound.burst(0.12 + k * 0.26, 1300 + this.v * 28, 520, 0.4); Sound.burst(0.10, 240, 70, 0.3, 'lowpass'); } G.shake = Math.max(G.shake, k * 0.62); }
    if (Math.random() < dt * (18 + 60 * Math.max(0, k) + 50 * Math.abs(c))) { const s = c ? -Math.sign(c) : Math.random() < 0.5 ? -1 : 1; this.spark(this.W(this.s + 1 + Math.random() * 14, s * 0.95, 0.3), 3, 10); }
    // 体が浮く
    const w = this.weight(d), id = Gorge.dives.findIndex((v) => d < v[0] + 45); if (live && !this.air && !this.grip && !this.low && w < 9 && D.up !== id) { D.up = id; this.vh = 3.2; this.air = true; this.coyote = 0; this.back = this.car(this.s).i; Sound.whoosh(0.5); G.sfx('体が浮く!!', 1.3); }
    // 曲がる時は、外へふられる
    if (c && D.turn !== Math.sign(c)) { D.turn = Math.sign(c); Sound.tone(0.13, 1250, 780, 0.7, 'sawtooth'); Sound.clank(); } if (!c) D.turn = null;
    if (live && c && !this.air && !this.grip) { const g = this.roof(this.s, this.u), u = clamp(this.u - c * PLUNGE.push * (this.low ? 0.35 : 1) * dt, -RAIL.half + 0.2, RAIL.half - 0.2), y = this.roof(this.s, u); if (y !== null && y <= g + 0.3) this.u = u; }
    const out = live && !this.air && !this.low && Math.abs(c) > 0.4 && this.u * -Math.sign(c) > RAIL.half - 0.26; this.pushT = out ? (this.pushT || 0) + dt : 0; if (this.pushT > 0.6) { this.pushT = 0; this.back = this.car(this.s).i; this.vh = 1; this.air = true; this.slip(); }
    for (const e of this.foes) if (e.kind === 'ward' && !e.hide && e.hp > 0) { e.windup = 0; e.cool = Math.max(e.cool, 0.8); const q = this.curve(this.base + e.s); if (q) { e.u = clamp(e.u - q * 3 * dt, -1.25, 1.25); if (Math.abs(e.u) > 1.15 && Math.abs(e.s - this.s) < 40 && Math.random() < dt * 0.8) { Sound.tone(0.12, 520, 180, 0.6, 'sawtooth'); this.down(e, 0); } } }
  },
  drawTunnel(near) {
    S.drawTunnel.call(this, near); const t = Gorge.shown(this.base + this.s); if (!t || t[1] - t[0] < 400) return; const X = Cosmos, d0 = this.base + this.s, T = Game.time;
    for (const b of Gorge.turns.plan) if (b.inner && b.s > d0 - 120 && b.s < d0 + 200) for (let i = 0; i < 6; i++) { const s = -Math.sign(b.k), q = b.s + b.L * (0.04 + i * 0.18), p = [Gorge.cx(q), this.track(q), -q], y = Q.yaw(Gorge.yaw(q)), P = plus(p, Q.rot(y, [s * 4.1, 1.2, 0])), k = Math.max(0, Math.sin(T * 9 - i * 1.1)); if (!near(P, 170)) continue; Dune.put('turnSign', P, Q.mul(y, Q.yaw(-s * 0.55)), [-s * 1.15, 1.15, 1.15], { lit: 0, glow: 0.4 + 1.9 * k }); X.light(plus(P, [0, 3, 0]), 1.5, [0.9 * k, 0.36 * k, 0.06 * k]); }
    // 風を切る光のすじ
    const k = clamp((this.v - 34) / 22, 0, 1); if (k > 0 && !Game.dead) for (let i = 0; i < 26; i++) { const f = (T * 2.6 + i * 0.381) % 1, a = i * 2.4, r = 2.6 + (i % 5) * 0.45, p = this.W(this.s + 24 - f * 34, Math.cos(a) * r, 5.0 + Math.sin(a) * r * 0.75); if (!near(p, 3)) X.light(p, 0.017, [1.5, 0.95, 0.5].map((x) => x * k * Math.sin(f * Math.PI)), 0, this.dir(this.car(this.s).yaw).map((x) => x * 2.4)); }
  },
  coastTip() {
    const d = this.base + this.s, t = Gorge.deepTun(d, 10), M = Touch.on; if (!t || this.clear) return S.coastTip.call(this);
    const n = (Gorge.turns.plan || []).find((b) => b.inner && d > b.s - 34 && d < b.s + b.L - 8), f = Gorge.dives.find((v) => v[2] > 0 && d > v[0] - 40 && d < v[0] + 26);
    if (f) return `<b>地下へ急降下！</b>${M ? '「伏せる」を押して' : '↓ を押して'}、つかまれ`; if (n) { const r = n.k > 0; return `<b>${r ? '右' : '左'}へ急カーブ！</b>${M ? `スティックを${r ? '右' : '左'}へ倒して` : r ? '→ で' : '← で'}ふんばれ`; } return '';
  },
}); }
