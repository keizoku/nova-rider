'use strict';
// 列車の脱線。走っている足もとの車両が、突然線路から外れる
//   ゆれと火花が始まってから、外れ、傾き、横倒しになるまでに、前の車両へ跳び移る。後ろの車両も次々に巻きこまれる
//   遅れていく動きと、間に合わない時のワイヤーは js/uncouple.js と同じ。車両の傾きは c.p と c.q に足すので、人も荷物もいっしょに傾く
const WRECK = { chance: 0.5, from: 1.2, to: 9, rate: 0.35, slow: 0.6, look: 2 };
Object.assign(Rail, {
  omen() { const n = Game.wave; this.wreck = null; this.look = 0; this.wrecks = n > 1 && Math.random() < 0.2 ? 0 : n > 5 ? 2 : 1; },
  // 足もとの車両を脱線させてよいか。トンネル、谷、門、大男、切り離しとは重ねない
  loose(c) { const d = this.base + this.s, x = this.s - c.s; return c.i > 0 && c.i < this.cars.length - 2 && !c.off && !c.cutter && !c.calm && x > WRECK.from && x < WRECK.to && this.across && !this.cut && !this.grip && !this.haul && !this.clear && !Game.dead && this.fall <= 0 && !this.soon(15, 175) && !Gorge.val(d + 80, 95) && !this.gates.some((g) => g.a > -5 && g.a < 75) && !this.foes.some((e) => e.kind === 'brute' && e.car === c); },
  derail(dt) {
    const n = Game.wave, here = this.on(this.s); this.look = Math.max(0, this.look - dt);
    if (!this.wreck && this.wrecks > 0 && !this.air && here && this.loose(here)) {
      if (Math.random() < WRECK.chance) { this.wrecks--; this.gates = this.gates.filter((g) => g.a <= 0); const omen = Math.max(0.95, 1.5 - n * 0.06); this.wreck = here; here.wr = { t: -omen, omen, hold: Math.max(1.8, 2.7 - n * 0.1), side: Math.random() < 0.5 ? -1 : 1 }; Game.sfx('車輪が外れる!!', 1.3); Sound.clank(); Sound.siren(); Game.addShake(0.5); } else here.calm = true;
    }
    const w = this.wreck; if (w) this.nextGate = Math.max(this.nextGate, 4.5);
    for (const c of this.cars) { const r = c.wr; if (!r || r.t > 9) continue; const was = r.t, far = this.s - c.mid > 60; r.t += dt;
      if (r.t < 0 || r.t < r.hold + 1.6) { if (!far && Math.random() < dt * (r.t < 0 ? 22 : 45)) for (const s of [-1, 1]) this.spark(this.W(c.s + (Math.random() < 0.5 ? 2.3 : 12.7), s * 0.95, 0.3), 3, r.t < 0 ? 6 : 10); if (!far && (r.z = (r.z || 0) - dt) <= 0) { r.z = r.t < 0 ? 0.19 : 0.12; Sound.burst(0.16, 1900, 300, 0.16, 'lowpass'); Sound.tone(0.12, 95 + Math.random() * 60, 48, 0.14, 'sawtooth'); if (c === w) Game.shake = Math.max(Game.shake, r.t < 0 ? 0.32 : 0.45); } }
      if (was < 0 && r.t >= 0) {      // 外れた
        if (!far) { Sound.explode(0.7); Sound.thud(1); Sound.clank(); Game.addShake(0.8); }
        if (c === w) { this.lost = c.i + 1; this.across = !here || here.i >= this.lost; this.rate = WRECK.rate; Game.sfx('脱線した!!', 1.5); for (const q of this.cars) if (q.i < this.lost) q.off = true; for (const q of this.cars) if (q.i < c.i && !q.wr && this.s - q.mid < 90) { const k = c.i - q.i; q.wr = { t: -0.55 * k, omen: 0.55 * k, hold: 1.2, side: k % 2 ? -r.side : r.side }; } }
      }
      if (was < r.hold + 0.45 && r.t >= r.hold + 0.45) { if (!far) { Sound.explode(0.9); Game.addShake(0.5); } for (const e of this.foes) if (e.car === c && e.hp > 0) { e.gone = true; this.bodies.push({ ...e, t: 0, vs: -3, vu: r.side * 5, vh: 5 }); } }
      if (was < r.hold + 1.2 && r.t >= r.hold + 1.2 && !far) { this.boom(this.W(c.mid, 0, 2), 3.4); Sound.explode(1); Sound.thud(1); Game.addShake(0.6); this.spark(this.W(c.mid, 0, 3), 40, 15); }
    }
    if (!w || w.wr.t < 0) return; const r = w.wr;
    if (this.across && !this.air) { this.wreck = null; this.look = WRECK.look; this.fell = w; r.t = Math.max(r.t, r.hold + 0.2); this.rate = Math.min(this.rate, 0.4); return; }      // 乗り移れた。カメラを引いて、すぐ後ろで倒れる車両を見せる
    if (here?.wr && !this.air && !this.haul && this.fall <= 0) this.u = clamp(this.u + r.side * this.sway(here).roll * r.side * 4.5 * dt, -RAIL.half + 0.2, RAIL.half - 0.2);
    if (r.t > r.hold && !this.across && !this.air && !this.haul && this.fall <= 0 && !Game.dead) this.wire();
  },
  // 車両のゆれ。x 右へのずれ、y 高さ、roll 右への傾き、yaw 向き
  sway(c) {
    const { t, omen, hold, side } = c.wr, T = Game.time, k = t < 0 ? clamp(1 + t / omen, 0, 1) : 1, end = soft(hold + 0.35, hold + 1.35, t), shake = (0.35 + 0.65 * k) * (1 - end); let roll = (Math.sin(T * 23) * 0.012 + Math.sin(T * 9.3) * 0.022) * shake, x = Math.sin(T * 11) * 0.05 * shake, y = Math.abs(Math.sin(T * 17)) * 0.07 * shake, yaw = 0;
    if (t > 0) { const a = soft(0, hold, t); roll += side * (0.07 * soft(0, 0.2, t) + 0.22 * a * a + 1.24 * end * end); x += side * (0.5 * soft(0, 0.3, t) + 1.3 * a + 2.2 * end); y -= 0.22 * soft(0, 0.15, t); yaw = -side * (0.05 * a + 0.16 * end); }
    y += Math.abs(Math.sin(roll)) * 1.3; const up = this.hill(this.base + c.mid); if (end > 0 && up > 0.5) { y -= up * end * end; x += side * 4 * end * Math.min(1, up / 6); } return { x, y, roll, yaw };
  },
  rollAt(s) { const c = this.car(s); return this.lean(this.base + s) + (c.wr && c.wr.t < c.wr.hold + 0.3 ? this.sway(c).roll : 0); },
  jolt(c) { const w = this.sway(c); c.p = plus(c.p, Q.rot(Q.yaw(c.yaw), [w.x, w.y, 0])); c.q = Q.mul(Q.mul(c.q, Q.yaw(w.yaw)), Space.turnTo(0, 0, -w.roll)); },
  trail() { const c = this.fell; return c ? clamp(this.s - c.s - RAIL.len + 15 - 5, 6, 24) : 6; },      // 倒れる車両が画面の手前に入る所まで、カメラを引く
  drawWreck(near) {
    const t = Game.time; for (const c of this.cars) { const r = c.wr; if (!r || r.t < 0 || !near(c.p, 120)) continue; const k = Math.min(1, r.t * 1.5), big = soft(r.hold, r.hold + 1.2, r.t);
      for (let i = 0; i < 9; i++) { const f = (t * 1.1 + i * 0.37) % 1, z = (i * 2.9) % 15 - 7.5, p = plus(c.p, Q.rot(Q.yaw(c.yaw), [(i % 2 ? 1 : -1) * (1.7 + f * 1.6) + r.side * big * 1.5, 0.5 + f * (0.9 + big * 1.6), z + 2 + f * 4])); if (!near(p, 5)) Cosmos.light(p, (1.0 + f * 1.8) * (0.7 + big * 0.7), [0.36, 0.24, 0.15], 4, null, k * 0.75 * (1 - f) * Math.min(1, f * 5), i * 0.21); } }
  },
  wreckTip() { const w = this.wreck, T = Touch.on; if (!w || this.haul) return ''; return w.wr.t < 0 ? `<b>この車両が脱線する！</b>${T ? 'スティックを上へ倒して' : '↑ で'}前の車両へ走れ` : this.across ? '' : `<b>脱線した！</b>${T ? '前へ走って「ジャンプ」' : '↑ で走ってスペース'}。横倒しになる前に跳べ`; },
});
