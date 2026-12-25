'use strict';
// 最後の大作戦。8つの戦場を、1つの物語として続けて戦う。場面はどれも、これまでのミッションのものを短くして使う（Game.short）
//   最後の「黒い太陽」だけは、ここにしか出ない要塞。炉心を撃ったあと、爆風に追われながら穴の中を逃げる（Fortress.flee）
//   宇宙では、仲間の戦闘機が左右につく（Wing）
const OP = [
  { scene: () => Space, wave: 3, say: '敵の封鎖線を破れ！ 仲間の編隊が左右につく' },
  { scene: () => Sled, wave: 2, say: '氷の星に不時着した。雪崩をふりきって、海へ向かえ' },
  { scene: () => Diver, wave: 2, say: '沈んだ味方を助け出し、海の底を抜けろ' },
  { scene: () => Speeder, wave: 2, say: '森の追っ手をふりきり、仲間と合流しろ' },
  { scene: () => Strider, wave: 2, say: '鳥を駆って、荒野の敵陣を突破しろ' },
  { scene: () => Turret, wave: 3, say: '打ち上げ場を守れ！ 戦闘機の用意ができるまで持ちこたえろ' },
  { scene: () => Giant, wave: 2, say: '巨大兵器が道をふさいでいる。倒さなければ飛べない' },
  { scene: () => Fortress, wave: 3, say: '敵の本拠地「黒い太陽」。炉心を撃て。これが最後だ' },
];

const SOL = {
  ...FORTS[0], id: 'sol', name: '黒い太陽', brief: '敵の本拠地。炉心を撃ち、爆発する前に脱出しろ', tip: '<b>黒い太陽</b>炎をまとった要塞だ。赤い目から中心へ突き進め', deep: '<b>太陽の内部</b>回る羽根のすき間を抜けろ', lamp: [4.2, 0.62, 0.26], flee: true,
  draw(F, t, X, put, segs, z, L) {
    if (F.phase === 'flee') {
      for (const [d, i, c] of segs) if (c < z + 200 && c > -L - 60 && d < 2200) put('tube' + i % 3, 0, c, { r: 90 });
      const p = [0, -20, -L - 40], k = clamp(1.2 - (z + L) / 2600, 0.2, 1); X.light(p, 60 + 120 * k, [1.6, 2.2, 3.0]); X.light(p, 26, [7, 8, 9]); X.blast = { p: [0, -20, z + 26], c: [22, 7, 1.6].map((x) => x * clamp(1.5 - F.gap / 260, 0.25, 1.3)) }; X.lamp = [4.6 + Math.sin(t * 23), 1.0, 0.3, -L - 90]; return;
    }
    FORTS[0].draw(F, t, X, put, segs, z, L); if (F.gone || z < 60 && !F.cut) return;
    const c = [0, -20, -L]; X.light(c, L * 2.6, [0.75, 0.15, 0.035]); X.light(c, L * 1.5, [1.3, 0.34, 0.08]);
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + Math.sin(t * 0.05 + i) * 0.2, r = L * (1.02 + 0.05 * Math.sin(t * 0.4 + i * 2.1)), u = [Math.cos(a), Math.sin(a), 0]; X.light([u[0] * r, -20 + u[1] * r, -L], L * 0.035, [2.2, 0.62, 0.14], 0, [-u[1] * L * 0.16, u[0] * L * 0.16, 0]); X.light([u[0] * r * 1.03, -20 + u[1] * r * 1.03, -L], L * (0.20 + 0.05 * Math.sin(t * 0.7 + i)), [0.55, 0.13, 0.03]); }      // 炎の輪
  },
};

// 炉心をこわした後の脱出。爆風が後ろから追ってくる。追いつかれると大きく傷つき、少し前へ飛ばされる
Object.assign(Fortress, {
  flee() {
    const P = Player, g = this.goal(); this.full = this.len; this.len = 2500; this.phase = 'flee'; this.gap = 230; this.fade = 1; this.bolts = []; this.shots = []; this.foes = []; this.boxes = []; this.tail = this.target = null; this.pull = false; this.cam = null; this.booms = []; this.bits = [];
    P.p = [0, -20, -40]; P.yaw = P.pitch = this.yaw = this.pitch = this.spin = this.roll = 0; this.speed = 110; const R = Math.random; let was = '';
    for (let d = 420; d < this.len - 260; d += 185 + R() * 60) was = this.K.place(3, d, (kind, x, y, h, o = {}) => this.boxes.push({ kind, p: [x, y, -d + (o.dz || 0)], h, x0: x, y0: y, move: 0, seed: R() * 6, a: (o.turn || 0) + (o.w ? d * 0.013 : 0), ...o }), R, was);
    Game.score += 5000; Game.heal(35); Sound.collapse(); Game.addShake(1); Game.sfx('命中!!', 1.9); Game.banner('脱出しろ!!', '爆発する。穴を抜けて、外の光へ飛べ'); Sound.siren();
  },
  escape(dt, left) {
    const P = Player, G = Game, R = Math.random; this.fade = Math.max(0, this.fade - dt * 1.8); this.gap = Math.min(250, this.gap + (Math.cos(this.yaw) * this.speed - 125) * dt); const near = clamp(1 - this.gap / 260, 0, 1); G.shake = Math.max(G.shake, 0.12 + near * 0.3);
    if (R() < dt * (6 + near * 16)) { const a = R() * 6.28, b = [Math.cos(a) * 19, -20 + Math.sin(a) * 19, P.p[2] - 20 - R() * 170]; this.boom(b, 3 + R() * 4); if (R() < 0.3) Sound.explode(0.3); }
    if (R() < dt * 60) { const a = R() * 6.28, r = 6 + R() * 13; this.bits.push({ p: [Math.cos(a) * r, -20 + Math.sin(a) * r, P.p[2] + 20], v: [0, 0, -this.speed - 60 - R() * 90], t: 0, life: 0.8, s: 0.4 + R() * 0.5, q: [0, 0, 0, 1], c: C.yellow }); }
    this.tail = this.gap < 80 ? { p: [0, -20, P.p[2] + this.gap] } : null; if ((this.alarm -= dt) <= 0) { this.alarm = 0.3 + this.gap / 260; Sound.tone(0.14, 1250, 820, 0.12, 'square'); if (near > 0.4) Sound.burst(0.7 * near, 260, 70, 0.9, 'lowpass'); }
    if (this.gap <= 4) { G.inv = 0; this.hurt(26, P.p, true); this.gap = 170; this.speed = 190; G.addShake(1); Sound.explode(1); if (!G.dead) G.sfx('爆風にのまれた!!', 1.3); }
    if (left < 30 && !G.dead) { this.len = this.full; this.phase = 'blow'; this.t = 1.86; this.pull = true; this.cut = false; this.fade = 1; this.boxes = []; this.tail = null; G.score += 3000; G.kills++; G.sfx('脱出!!', 1.8); Sound.arrive(); }
  },
});

// 仲間の戦闘機。まわりを飛び、敵を撃つ。弾は味方の弾なので、当たれば敵は減る
const Wing = {
  L: [], last: null,
  get on() { return Game.mode === 'op' && (Game.scene === Space || Game.scene === Warp || Game.scene === Fortress && Game.scene.phase === 'approach'); },
  step(dt) {
    const P = Player, S = Game.scene, G = Game; if (!this.on) { this.last = null; return; }
    if (this.last !== S && !(this.last && S === Fortress)) this.L = [[-24, -3, -26], [25, 4, -34], [-46, 9, -62]].map((o, i) => ({ o, p: plus(P.p, Q.rot(Q.yaw(S.yaw), o)), t: i * 2.1, cool: 1.5 + i * 0.7, roll: 0, up: 0 })); this.last = S;
    for (const a of this.L) {
      a.t += dt; const out = S === Fortress && P.p[2] < 1500; if (out) a.up += dt * 70; const side = Math.sin(a.t * 0.7) * 7, q = Q.mul(Q.yaw(S.yaw), [Math.sin(S.pitch / 2), 0, 0, Math.cos(S.pitch / 2)]), to = plus(P.p, Q.rot(q, [a.o[0] + side + Math.sign(a.o[0]) * a.up, a.o[1] + Math.sin(a.t * 0.9) * 4 + a.up * 0.8, a.o[2] + Math.sin(a.t * 0.43) * 10])); a.p = plus(a.p, P.v, dt); a.p = a.p.map((x, i) => damp(x, to[i], 2.4, dt)); a.roll = damp(a.roll, S.roll * 0.8 - Math.cos(a.t * 0.7) * 0.22, 4, dt);
      if (S !== Space || G.dead || (a.cool -= dt) > 0) continue; const e = S.foes.filter((e) => e.hp > 0 && e.state !== 'form' && V.len(minus(e.p, a.p)) < 330).sort((x, y) => V.len(minus(x.p, a.p)) - V.len(minus(y.p, a.p)))[0]; a.n = ((a.n || 0) + 1) % 5; a.cool = a.n ? 0.13 : 4 + Math.random() * 3; if (!e) continue;
      const w = minus(e.p, a.p), l = V.len(w), d = V.norm(w.map((x, i) => x + e.f[i] * (e.sp || 0) * l / 420 + (Math.random() - 0.5) * 34)); S.bolts.push({ p: plus(a.p, d, 5), v: d.map((x) => x * 420), t: 0, life: 0.9, mine: true }); }
  },
  draw(t) {
    if (!this.on || this.last !== Game.scene) return; const S = Game.scene, X = Cosmos;
    for (const a of this.L) { const q = Space.turnTo(S.yaw, S.pitch, a.roll), g = 0.9 + Math.sin(t * 41 + a.t) * 0.08 + (S.fast ? 1.2 : 0); fighter(a.p, q, S.open, g, 4 + a.o[0]); }
  },
};
// 戦闘機を1機描く
function fighter(p, q, open, glow, seed = 1, size = 1) {
  const X = Cosmos, at = (v) => plus(p, Q.rot(q, v.map((x) => x * size))), back = Q.rot(q, [0, 0, 1]); X.put('body', p, q, size, { seed, glow: 5 + glow * 5 });
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const a = s * (i - 1) * 0.42 * open, w = Q.mul([0, 0, Math.sin(a / 2), Math.cos(a / 2)], Q.yaw(-s * (0.28 + (1 - open) * 0.5))); X.put('wing' + i, at([0, (1 - i) * 0.03, 0.4]), Q.mul(q, w), [s * size, size, size], { seed: seed + i * 3.1 }); } if (glow <= 0) continue; const e = at([s * 0.92, -0.05, 3.0]), L = (0.4 + glow * 0.9) * size; X.light(e, (0.6 + glow * 0.25) * size, [0.25, 0.7, 1.5].map((x) => x * glow)); X.light(plus(e, back, L * 0.85), 0.24 * size, [0.35, 1.1, 2.6].map((x) => x * (0.4 + glow * 0.5)), 0, back.map((x) => x * L)); }
}
