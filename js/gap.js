'use strict';
// 列車の車両のすき間を、見えやすく、跳び越えやすくする（js/train.js への追加）
//   屋根の両端に、黄色と黒のしまと小さな灯を付ける
//   ふつうの幅のすき間へ落ちそうなジャンプは、次の車両まで届かせるか、手前に降ろす
//   切り離しや脱線で広がったすき間は、助けない。自分で端から跳ぶ
const GAP = { wide: 4.2, top: 8.6, over: 0.6, short: 0.5 };
Object.assign(BEASTS, {
  roofEdge() { const S = new Shape(); S.box(0, 0, 0, 1.40, 0.012, 0.30, [0.03, 0.03, 0.03], [0.8, 0, 0], 1); for (let i = 0; i < 6; i++) S.box(-1.15 + i * 0.46, 0.012, 0, 0.115, 0.006, 0.30, [0.85, 0.55, 0.03], [0.6, 0, 0], 1); for (const s of [-1, 1]) S.box(s * 1.32, 0.05, 0, 0.06, 0.05, 0.12, [1, 0.6, 0.12], LAMP(3)); return S; },
});
Object.assign(Rail, {
  // 空中にいる間の、前後の速さ。このままだと落ちる時だけ直す
  carry(ws) {
    const L = RAIL.len, list = this.aside ? this.T.cars : this.cars, g = this.weight(); let i = 0; while (i + 1 < list.length && list[i + 1].s <= this.s) i++; const c = list[i], n = list[i + 1]; if (!n || this.leap) return this.vs;
    const end = c.s + L; if (n.s - end > GAP.wide) return this.vs;
    const time = (y) => { const d = this.vh * this.vh + 2 * g * (this.h - y); return d < 0 ? 0 : (this.vh + Math.sqrt(d)) / g; }, land = (t) => this.s + ws * t + (this.vs - ws) * (1 - Math.exp(-4 * t)) / 4, tn = time(n.top), tc = time(c.top), p = land(tn || tc);
    if (this.s < end && land(tc) < end - 0.1 || tn > 0.02 && p > n.s + 0.3) return this.vs;
    const v = tn > 0.02 ? (n.s + GAP.over - this.s) / tn : 1e9; if (v <= GAP.top) return Math.max(0, v);
    return this.s < end - GAP.short && tc > 0.02 ? (end - GAP.short - this.s) / tc : this.vs;
  },
  edges(list, near) { for (const c of list) { if (!near(c.p, 70)) continue; for (const s of [-1, 1]) if (c.kind !== 'loco' || s > 0) Dune.put('roofEdge', plus(c.p, Q.rot(c.q, [0, c.top + 0.012, s * (RAIL.len / 2 - 0.31)])), c.q, 1, { lit: c.lit ?? 1 }); } },
});
