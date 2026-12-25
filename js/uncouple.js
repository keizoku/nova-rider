'use strict';
// 列車の切り離し。敵が、前の車両とのつなぎ目に下りて連結を切る
//   切られた後ろの車両は、だんだん遅れていく。すき間が広がりきる前に、動いている前の車両へ跳び移る
//   間に合わなければ、ワイヤーを撃って飛びつく。体力を大きく減らす
//   切られた車両は、s と荷物と敵をまとめて後ろへずらす。だから当たりも姿も、いつもの計算のまま
const CUT = { time: 5, near: 4.5, jolt: 0.9, wide: 8.6, wire: 0.95, hurt: 20 };
Object.assign(Rail, {
  // どの車両で切るかを決める。大男のいる車両は避ける
  plan() {
    this.lost = 0; this.across = true; this.cut = null; this.haul = null; const n = Game.wave, N = this.cars.length - 1, ok = this.cars.slice(1, N - 1).filter((c) => !this.foes.some((e) => e.kind === 'brute' && e.car === c)); ok.sort((a, b) => (this.cars[a.i + 1].top > a.top) - (this.cars[b.i + 1].top > b.top) || (a.i < 3) - (b.i < 3) || Math.random() - 0.5);
    const pick = []; for (const c of ok) if (pick.length < (n > 6 ? 3 : n > 2 ? 2 : 1) && pick.every((q) => Math.abs(q.i - c.i) > 1)) pick.push(c);
    for (const c of pick) { const d = this.cars[c.i + 1]; c.cutter = this.add('ward', { car: d, s: d.s - 0.45, u: 0.45, h: d.top - 1.25, hp: 3 + Math.floor(n / 4), hide: true, job: c }); }
  },
  // つなぎ目の、後ろの車両の前の端から、前の車両の後ろの端まで
  gapOf(c) { return this.cars[c.i + 1].s - c.s - RAIL.len; },
  uncouple(dt) {
    const here = this.on(this.s), n = Game.wave; if (!this.air && here && here.i >= this.lost && !this.across) { this.across = true; if (this.fall <= 0 && Game.inv <= 0) { Game.score += 300; Game.heal(8); Game.sfx('跳び移った!!', 1.3); } }
    // 切り始める
    if (!this.cut && !this.wreck && !(this.look > 0) && !this.bridge && !this.air && here?.cutter?.hide && !this.yard(this.base + this.s, 40) && !this.grip && !this.clear && !Game.dead) { this.cut = { c: here, t: CUT.time, e: here.cutter }; here.cutter = null; Sound.siren(); Game.sfx('連結を切る気だ!', 1.2); }
    const k = this.cut; if (k) {
      const e = k.e; if (!this.gateNear && !this.grip && !this.bridge && this.fall <= 0) k.t -= dt; if (here === k.c && here.s + RAIL.len - this.s < CUT.near && k.t < CUT.time - 0.7) k.t = 0;      // 端に近づいたところで切る
      if (here && here.i > k.c.i) k.t = Math.min(k.t, 0.25); this.nextGate = Math.max(this.nextGate, 4);
      if (Math.random() < dt * 26) this.spark(this.W(e.s - 0.4, (Math.random() - 0.5) * 0.5, e.car.top - 0.5), 3, 7); if ((k.z = (k.z || 0) - dt) <= 0) { k.z = 0.16; Sound.burst(0.09, 3600, 2200, 0.12); }
      if (k.t <= 0) { this.lost = k.c.i + 1; this.across = !here || here.i >= this.lost; this.rate = CUT.jolt; this.cut = null; e.climb = 0.7; Sound.clank(); Sound.explode(0.5); Game.addShake(0.6); this.spark(this.W(e.s - 0.6, 0, e.car.top - 0.6), 26, 11); Game.sfx('切り離された!!', 1.4); for (const c of this.cars) if (c.i < this.lost) c.off = true; }
    }
    if (!this.lost) return;
    // 遅れていく。いちばん新しく切られた車両より後ろは、みな同じだけ遅れる
    this.rate = Math.min(this.v, this.rate + (0.55 + Math.min(8, n) * 0.04) * (this.look > 0.6 ? 0.2 : this.across ? 5 : this.wreck ? WRECK.slow : 1) * dt); const d = -this.rate * dt, last = this.cars[this.lost - 1]; if (this.gapOf(last) < 400) {
      const ride = !this.across && !this.air && !this.haul && this.fall <= 0; for (const c of this.cars) if (c.off) { c.s += d; c.mid += d; for (const b of c.box) b.s += d; } for (const e of this.foes) if (e.car?.off) { e.s += d; if (this.gapOf(last) > 45) e.gone = true; } if (ride) this.s += d;
      if (!this.across && this.gapOf(last) < 30) for (const s of [-1, 1]) if (Math.random() < dt * 14) this.spark(this.W(last.s + RAIL.len - 2, s, 0.3), 2, 5);
    }
    if (!this.across && !this.air && !this.haul && this.fall <= 0 && this.gapOf(last) > CUT.wide && !Game.dead) this.wire();
  },
  // ワイヤーで飛びつく
  wire() { this.grip = null; Game.inv = 0; this.hurt(CUT.hurt, Player.p); if (Game.dead) return; Game.inv = 2; const c = this.cars[this.lost]; this.haul = { t: 0, s: this.s, u: this.u, h: this.h, c }; this.air = true; Game.sfx('ワイヤーで飛びつけ!', 1.1); Sound.whoosh(0.8); Sound.tone(0.2, 500, 1600, 0.5, 'sawtooth'); },
  reel(dt) { const w = this.haul, k = Math.min(1, (w.t += dt) / CUT.wire), e = k * k * (3 - 2 * k); this.s = lerp(w.s, w.c.s + 1.6, e); this.u = lerp(w.u, 0, e); this.h = lerp(w.h, w.c.top, e) + Math.sin(k * Math.PI) * 1.5; this.vs = this.vu = this.vh = 0; if (k >= 1) { this.haul = null; this.h = w.c.top; this.air = false; this.across = true; this.vs = 2; Sound.thud(0.5); } },
  // 連結を切る兵。切り終えると、前の車両の屋根へ上がってくる
  cutter(e, dt) {
    if (e.climb > 0) { e.climb = Math.max(0, e.climb - dt); const k = 1 - e.climb / 0.7; e.h = e.car.top - 1.25 * (1 - k); e.s = e.car.s + lerp(-0.45, 1.0, k * k); if (!e.climb) { e.hide = false; e.job = null; e.h = e.car.top; e.cool = 1.6; } }
    else if (this.cut?.e !== e && this.car(this.s).i > e.job.i && !this.air) { e.climb = 0.7; e.job.cutter = null; }
  },
  drawWire() { const w = this.haul; if (!w) return; const a = this.W(this.s, this.u - 0.55, this.h + 1.62), b = this.W(w.c.s + 0.3, -1.1, w.c.top + 0.1), d = minus(b, a), l = V.len(d), v = V.norm(d); for (let x = 0; x < l; x += 0.5) Cosmos.light(plus(a, v, x), 0.055, [7, 2.6, 0.5], 0, v.map((q) => q * 0.4)); },
  cutTip() { const T = Touch.on; if (this.cut) return '<b>敵が連結を切っている！</b>前の車両へ急げ'; if (this.haul) return ''; if (this.lost && !this.across) return `<b>切り離された！</b>${T ? '前へ走って「ジャンプ」' : '↑ で走ってスペース'}。すき間が広がる前に跳べ`; return ''; },
});
