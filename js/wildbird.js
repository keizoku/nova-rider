'use strict';
// 荒野にすむ、野生の大きな鳥。乗っている鳥と同じ仲間で、赤茶の羽。後ろから追ってきて、2つのやり方で襲ってくる
//   つつく … 横に並び、首を振り上げて鳴いてから、くちばしを打ちつける（js/bird.js の体当たりと同じ間合い）
//   とびかかる … 後ろで身をかがめて鳴き、宙へ跳んで、かぎづめで踏みつけに来る。地面の輪が、着地する所
//   こわれて爆発はしない。やられると、鳴いて逃げていく
PACK.rival = { hp: 7, mid: 2.4, tip: '<b>野生の鳥だ！</b>鳴いたら襲ってくる。横へよけるか、先に蹴れ' };
const RIVAL = { size: 1.2, crouch: 0.75, leap: 1.05, rise: 11, bite: 10, claw: 14 };
{ // 同じ体を、青い羽だけ赤茶にして使う
  // 鞍、袋、手綱は外す
  const tack = [LEATHER, [0.30, 0.24, 0.14], [0.22, 0.10, 0.04], BRASS], paint = (S) => { const K = S.d, D = []; for (let i = 0; i < K.length; i += 36) if (!tack.some((c) => c.every((x, j) => Math.abs(K[i + 6 + j] - x) < 1e-6))) for (let j = 0; j < 36; j++) D.push(K[i + j]); S.d = D; const d = D; for (let i = 0; i < d.length; i += 12) { const [r, g, b] = [d[i + 6], d[i + 7], d[i + 8]]; if (b > r * 1.05) { d[i + 6] = b * 0.95 + 0.03; d[i + 7] = g * 0.30; d[i + 8] = r * 0.35; } else { d[i + 6] = r * 0.72; d[i + 7] = g * 0.58; d[i + 8] = b * 0.52; } } return S; };
  for (const k of ['Body', 'Neck', 'Wing', 'Thigh', 'Shin', 'Foot']) BEASTS['rival' + k] = () => paint(BEASTS['bird' + k]());
}
// 足もとに地面がない所か。裂け目、吊り橋の谷、激流の深い所
Gorge.hollow = function (d, u) { const s = this.stream ? this.stream(d) : null; return !!this.over(d, u) || this.dip(d, u) > 0.12 || !!(s && this.abyssal(s, d) && !this.stone(s, d, u, 0.95)); };
// a から b までの間に、地面のない所があるか
Gorge.broken = function (a, b, u) { for (let d = a; d < b + 1.5; d += 1.5) if (this.hollow(d, u)) return true; return false; };
{ const S0 = { reset: Strider.reset, plan: Strider.plan, send: Strider.send, think: Strider.think, harm: Strider.harm, fell: Strider.fell, drawPack: Strider.drawPack, drawFoes: Strider.drawFoes, step: Strider.step };
const wild = (S) => S === Strider;
Object.assign(Strider, {
  reset(keep) { this.runaway = []; S0.reset.call(this, keep); },
  // 敵の順番に、野生の鳥をまぜる。大型の順番はそのまま
  plan(n, count) { const L = S0.plan.call(this, n, count); if (!wild(this)) return L; const spots = L.map((k, i) => i).filter((i) => ['bike', 'mech', 'roller'].includes(L[i]) && !(n % 3 === 0 && i === L.length - 1)); for (const want of [0.2, 0.7].slice(0, count > 4 ? 2 : 1)) { const i = spots[Math.floor(want * spots.length)]; if (i !== undefined) L[i] = 'rival'; } return L; },
  send() {
    if (wild(this) && Gorge.broken(this.d - 46, this.d - 24, 0)) { this.wait = 0.3; return; }      // 谷の上には出さない
    const n0 = this.foes.length; S0.send.call(this); const e = this.foes[n0]; if (!e || e.kind !== 'rival' || e.size > 1.3) return;
    const pair = Game.wave > 1 && !this.foes.some((o) => o !== e && o.kind === 'rival') ? 1 : 0; Object.assign(e, { size: RIVAL.size, role: 'side', d: this.d - 34, speed: this.speed + 12, cool: 1.2, leap: 0, squat: 0, nextLeap: 3 + Math.random() * 2, hunt: true, callT: 0.7, airK: 0 }); e.h = Gorge.floor(e.d, e.u); e.p = Gorge.at(e.d, e.u);
    // 2つ目の波からは、つがいで来る。2羽目は、残りの数に入らない
    if (pair) this.foes.push({ ...e, extra: true, u: -e.u, d: e.d - 7, p: Gorge.at(e.d - 7, -e.u), v: [0, 0, 0], seed: Math.random() * 9, nextLeap: 5.5, cool: 2.2, phase: Math.random(), hp: 5, max: 5, callT: 0 });
    Sound.cry([0.12, 0.12, 0.4], 0.72, 0.9); Game.sfx('野生の鳥だ!!', 1.3);
  },
  think(e, dt) {
    if (e.kind !== 'rival') return S0.think.call(this, e, dt); const G = Game, P = Player, ah = e.d - this.d, sd = e.u - this.u; e.callT = Math.max(0, e.callT - dt); e.peck = Math.max(0, (e.peck || 0) - dt * 2.6);
    const wind = e.windup, calm = G.dead || this.drop || this.clear;
    // とびかかり。身をかがめる squat → 宙の leap
    if (e.squat > 0 || e.leap > 0) {
      e.t += dt; e.flash -= dt; const g = Gorge.floor(e.d, e.u);
      if (e.squat > 0) { e.squat -= dt; e.speed = damp(e.speed, clamp(this.speed + (-9 - ah) * 1.6, 8, 52), 5, dt); e.u += clamp((this.u - e.u) * 2, -7, 7) * dt; e.phase += dt * GAIT.of(e.speed, e.size).cad; e.h = damp(e.h, g, 24, dt); if (Gorge.broken(e.d, e.d + 2.5, e.u)) e.squat = 0; if (e.squat <= 0) { if (calm || Math.abs(ah) > 24) { e.squat = 0; e.role = 'side'; e.nextLeap = 2.5; } else { e.leap = RIVAL.leap; e.air = true; e.from = { ah, u: e.u }; e.mark = clamp(this.u - Math.sin(this.yaw - this.py) * this.speed * 0.35, -20, 20); const W = Gorge.wide(this.d + 30, e.mark < 0 ? -1 : 1) - 2; e.mark = clamp(e.mark, -W, W); e.struck = false; Sound.whoosh(0.9); Sound.wing(); Sound.cry([0.3], 0.8, 0.9); } } }
      else {
        e.leap -= dt; const q = clamp(1 - e.leap / RIVAL.leap, 0, 1); e.d = this.d + lerp(e.from.ah, 1.2, q); e.u = lerp(e.from.u, e.mark, q * q * (3 - 2 * q)); const y = Gorge.floor(e.d, e.u); e.h = y + 4 * 4.6 * q * (1 - q); e.speed = this.speed; e.spot = Gorge.at(this.d + this.speed * e.leap * 0.96 + 1.2, e.mark);
        if (q >= 1 && Gorge.hollow(e.d, e.u)) { e.leap = 0; e.air = true; e.h = y; e.vh = 9; const o = Gorge.over(e.d, e.u); e.hop = o && o.h > 0 && !o.big ? (o.c + o.h + Gorge.jag(e.u) - e.d + 2) / 0.82 : 0; e.spot = null; e.role = 'side'; e.t = 0; e.cool = 1.6; e.nextLeap = 4; }
        else if (q >= 1) { e.air = false; e.h = y; e.spot = null; Sound.thud(0.9); G.addShake(0.3); for (let i = 0; i < 9; i++) this.puff([e.p[0] + (Math.random() - 0.5) * 4, y + 0.3, e.p[2] + (Math.random() - 0.5) * 4], 1.8); if (!calm && !this.wall && Math.abs(this.u - e.u) < 2.1 && this.h - y < 2.4) { this.hurt(RIVAL.claw + Math.min(5, G.wave * 0.4), this.mid(e)); this.slide = (Math.sign(this.u - e.u) || 1) * 10; this.speed *= 0.8; } else if (!calm) { G.score += 60; G.sfx('よけた!', 1.05); } e.role = 'side'; e.t = 0; e.cool = 1.6; e.nextLeap = 4 + Math.random() * 2.5; }
      }
      const old = e.p; e.p = [Gorge.cx(e.d) + e.u, e.h, -e.d]; e.v = e.p.map((x, i) => clamp((x - old[i]) / dt, -70, 70)); e.yaw = damp(e.yaw, Gorge.yaw(e.d) - clamp((this.u - e.u) * 0.03, -0.3, 0.3), 8, dt); e.roll = damp(e.roll, 0, 6, dt); return;
    }
    // 撃ってはこない。横に並び、ときどき下がって、とびかかる
    e.role = e.nextLeap < 0.9 ? 'tail' : 'side'; if (e.t > 5) e.t = 1.3; if (e.role === 'tail') e.cool = Math.max(e.cool, 0.5); if (!calm) e.nextLeap -= dt; S0.think.call(this, e, dt); if (e.hp <= 0) return;
    if (!wind && e.windup > 0) { e.callT = 0.65; Sound.cry([0.1, 0.32], 0.75, 0.8); } if (wind > 0 && !e.windup) e.peck = 1;
    if (e.nextLeap <= 0 && !calm && !e.windup && !e.air && ah < -5 && ah > -20 && !this.air && !this.wall && !Gorge.rope?.on && Math.abs(Bend.now(this.d, 30)) < 0.4 && !Gorge.broken(e.d, e.d + this.speed * 0.95 + 4, e.u) && !Gorge.broken(this.d + this.speed * 1.55 - 5, this.d + this.speed * 2.05 + 6, this.u) && !this.foes.some((o) => o !== e && (o.squat > 0 || o.leap > 0))) { e.squat = RIVAL.crouch; e.callT = 0.7; Sound.cry([0.09, 0.09, 0.4], 0.68, 1); G.sfx('とびかかってくる!!', 1.2); } else if (e.nextLeap < -4) e.nextLeap = 2;
  },
  harm(e, n, push) { if (e.kind === 'rival' && n > 0 && Math.random() < 0.5) Sound.cry([0.08], 0.9, 0.5); if (e.leap > 0 && e.hp - n <= 0) e.air = true; S0.harm.call(this, e, n, push); },
  fell(e, push) {
    if (e.kind !== 'rival') return S0.fell.call(this, e, push); if (e.gone) return; S0.fell.call(this, e, push); this.wrecks.pop(); Sound.cry([0.09, 0.09, 0.09, 0.3], 0.85, 0.9); if (this.combo < 2) Game.sfx('逃げていった!', 1.1);
    this.runaway.push({ kind: 'rival', d: e.d, u: e.u, h: e.h, vh: 4, s: Math.sign(push && push[0] || e.u - this.u) || 1, speed: e.speed, yaw: e.yaw, roll: 0, size: e.size, seed: e.seed, phase: e.phase, t: 0, p: e.p.slice(), airK: 1, callT: 0.6 });
  },
  step(dt, c) {
    S0.step.call(this, dt, c); if (!wild(this)) return;
    for (const r of this.runaway) {
      r.t += dt; r.callT -= dt; if (r.air && r.hop) r.speed = Math.max(r.speed, r.hop); else if (!r.sink) r.speed = damp(r.speed, 9, 1.1, dt);
      // 裂け目は跳び越える。広い谷や激流では、羽ばたきながら落ちていく
      if (!r.air && !r.sink) Gorge.near(r.d, 6, (g) => { const q = g.c - g.h + Gorge.jag(r.u) - r.d; if (q > 0 && q < 2.5) { r.vh = 10.5; r.hop = (q + g.h * 2 + 2) / 0.95; r.h += 0.25; } });
      if (!r.sink && !r.hop && Gorge.hollow(r.d, r.u)) r.sink = true; r.d += r.speed * dt; const W = Gorge.wide(r.d, r.s) - 1.8; r.u = clamp(r.u + r.s * 7 * dt, -W, W); const g = Gorge.floor(r.d, r.u); r.vh -= 21 * dt; r.h += r.vh * dt; if (r.h < g && !r.sink) { if (Gorge.hollow(r.d, r.u)) r.sink = true; else { r.h = Math.max(g, r.h); r.vh = 0; r.hop = 0; } } r.air = r.sink || r.h > g + 0.2; r.phase += dt * GAIT.of(r.speed, r.size).cad; r.yaw = damp(r.yaw, Gorge.yaw(r.d) - r.s * 0.45, 5, dt); r.p = [Gorge.cx(r.d) + r.u, r.h, -r.d]; } this.runaway = this.runaway.filter((r) => r.t < 6 && r.d > this.d - 45 && !(r.sink && r.h < Math.max(Gorge.floor(r.d, r.u) - 46, Gorge.land(Gorge.cx(r.d) + r.u, -r.d) - 1)));
  },
  drawPack(e, dt, dead) {
    if (e.kind !== 'rival') return S0.drawPack.call(this, e, dt, dead); const X = Cosmos, t = Game.time, z = e.size, look = { flash: e.flash > 0 ? 0.6 : 0, seed: e.seed }, squat = e.squat > 0 ? Math.sin(clamp(1 - e.squat / RIVAL.crouch, 0, 1) * Math.PI * 0.5) : 0, leap = e.leap > 0; e.airK = damp(e.airK || 0, e.air ? 1 : 0, 12, dt); e.wing = damp(e.wing || 0, leap ? 1 : squat ? 0.7 : e.windup > 0 ? 0.8 : e.air ? 0.8 : 0.15, 9, dt);
    const q = Space.turnTo(e.yaw, leap ? 0.32 : 0, e.roll || 0), b = this.runner('rival', e.p, q, z, e.phase, { speed: e.speed, air: e.airK, crouch: squat * 1.1, look }), call = e.callT > 0 ? Math.sin(clamp(e.callT / 0.7, 0, 1) * Math.PI) : 0, peck = Math.sin((e.peck || 0) * Math.PI), side = e.windup > 0 || e.peck > 0 ? clamp((this.u - e.u) * -0.25, -0.8, 0.8) : 0;
    e.nod = damp(e.nod || 0, call * 0.55 - peck * 1.25 - squat * 0.5 - (leap ? 0.5 : 0.1) - Math.sin((e.phase - 0.16) * Math.PI * 4) * 0.1 * (1 - e.airK), 16, dt); Dune.put('rivalNeck', b.at([0, 2.18, -0.80]), Q.mul(b.body, Space.turnTo(side, e.nod, 0)), z, { lit: b.lit, ...look });
    const w = e.wing, beat = leap ? Math.sin(t * 19 + e.seed) * 0.6 + 0.35 : 0.5 + Math.sin(t * 12 + e.seed) * 0.18; for (const s of [-1, 1]) { const f = (1 - w) * 1.38, r = s * lerp(-0.16, beat, w) / 2, turn = Q.mul(Q.mul([0, 0, Math.sin(r), Math.cos(r)], Q.yaw(-s * f)), [Math.sin((1 - w) * 0.35), 0, 0, Math.cos((1 - w) * 0.35)]); Dune.put('rivalWing', b.at([s * lerp(0.36, 0.33, w), lerp(2.27, 2.32, w), -0.42]), Q.mul(b.body, turn), [s * z * lerp(0.82, 1.35, w), z, z * lerp(0.86, 1.15, w)], { lit: b.lit, ...look }); }
    // 着地する所の輪
    if (leap && e.spot) { const k = clamp(1 - e.leap / RIVAL.leap, 0, 1), N = 20; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2 + t * 2, r = 2.1; const x = e.spot[0] + Math.cos(a) * r, y = e.spot[2] + Math.sin(a) * r; X.light([x, Gorge.land(x, y) + 0.15, y], 0.2 + k * 0.12, [5.5, 0.5, 0.12]); } }
    if (!e.air && Math.random() < dt * 9) this.puff([e.p[0], e.p[1] + 0.2, e.p[2]], 0.9);
  },
  drawFoes(t, dt, eye) { if (wild(this)) for (const r of this.runaway) this.drawPack(r, dt); S0.drawFoes.call(this, t, dt, eye); },
}); }
