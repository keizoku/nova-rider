'use strict';
// 列車の車両のすき間を、見えやすく、跳び越えやすくする（js/train.js への追加）
//   屋根の両端に、黄色と黒のしまと小さな灯を付ける
//   ふつうの幅のすき間へ落ちそうなジャンプは、次の車両まで届かせるか、手前に降ろす
//   切り離しや脱線で広がったすき間は、助けない。自分で端から跳ぶ
const GAP = { wide: 4.2, top: 8.6, over: 0.6, short: 0.5, reach: 0.95 };
Object.assign(BEASTS, {
  roofEdge() { const S = new Shape(); S.box(0, 0, 0, 1.40, 0.012, 0.30, [0.03, 0.03, 0.03], [0.8, 0, 0], 1); for (let i = 0; i < 6; i++) S.box(-1.15 + i * 0.46, 0.012, 0, 0.115, 0.006, 0.30, [0.85, 0.55, 0.03], [0.6, 0, 0], 1); for (const s of [-1, 1]) S.box(s * 1.32, 0.05, 0, 0.06, 0.05, 0.12, [1, 0.6, 0.12], LAMP(3)); return S; },
});
Object.assign(Rail, {
  // 空中にいる間の、前後の速さ。このままだと落ちる時だけ直す
  carry(ws) {
    const L = RAIL.len, list = this.aside ? this.T.cars : this.cars, g = this.weight(); let i = 0; while (i + 1 < list.length && list[i + 1].s <= this.s) i++; const c = list[i], n = list[i + 1]; if (!n || this.leap) return this.vs;
    const back = c.off && !this.across ? (this.rate || 0) * Math.max(0, (this.vh + Math.sqrt(Math.max(0, this.vh * this.vh + 2 * g * (this.h - c.top)))) / g) : 0, end = c.s + L - back;      // 遅れていく車両は、降りるまでに下がる分も数える
    if (n.s - end - back > GAP.wide) return this.vs;
    const time = (y) => { const d = this.vh * this.vh + 2 * g * (this.h - y); return d < 0 ? 0 : (this.vh + Math.sqrt(d)) / g; }, land = (t) => this.s + ws * t + (this.vs - ws) * (1 - Math.exp(-4 * t)) / 4, tn = time(n.top), tc = time(c.top), p = land(tn || tc);
    if (this.s < end && land(tc) < end - 0.1 || tn > 0.02 && p > n.s + 0.3) return this.vs;
    const v = tn > 0.02 ? (n.s + GAP.over - this.s) / tn : 1e9; if (v <= GAP.top) return Math.max(0, v);
    return this.s < end - GAP.short && tc > 0.02 ? (end - GAP.short - this.s) / tc : this.vs;
  },
  // 端のすぐそばで落ちかけたら、ふちをつかんで上がる
  cling() {
    if (this.vh > 0 || Game.dead || this.leap) return; const c = this.seat(this.s), x = this.s - c.s, e = x < 0 ? -x : x - RAIL.len; if (e <= 0 || e > GAP.reach || this.h > c.top - 0.12 || this.h < c.top - 1.6) return;
    this.s = x < 0 ? c.s + 0.3 : c.s + RAIL.len - 0.3; this.h = this.roof(this.s, this.u) ?? c.top; this.vh = this.vs = 0; this.air = false; this.crouchT = 0.25; Sound.thud(0.4); Sound.clank(); Game.addShake(0.15); Game.sfx('ふちをつかんだ!', 1.1);
  },
  edges(list, near) { for (const c of list) { if (!near(c.p, 70)) continue; for (const s of [-1, 1]) if (c.kind !== 'loco' || s > 0) Dune.put('roofEdge', plus(c.p, Q.rot(c.q, [0, c.top + 0.012, s * (RAIL.len / 2 - 0.31)])), c.q, 1, { lit: c.lit ?? 1 }); } },
});
