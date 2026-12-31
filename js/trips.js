'use strict';
// 雪山、列車、森のコースの種類。遊ぶたびに、場面の順番、道の曲がり方、障害物の並びを変える（Deck は js/escape.js）
//   一度走った種類は覚えておき、全部を見るまで、同じ物を出さない。同じ種類でも、salt がちがうので並びは毎回変わる
//   want は、試す時に種類や並びを決める物
const TRIPS = {
  // 大渓谷を跳んだあとの、場面の順番。glen は、急カーブのある細い谷。ridge は、両側ががけの尾根と、その先の絶壁（js/ridge.js）。rift は、大渓谷を何番目の急カーブのあとに置くか
  snow: {
    chute: { name: '激急斜面から、雪の森へ', seq: ['steep', 'wood', 'lake', 'ridge', 'beast', 'field'], short: ['steep', 'beast', 'field'] },
    lake: { name: '凍った湖から、激急斜面へ', seq: ['lake', 'steep', 'beast', 'ridge', 'wood', 'field'], short: ['lake', 'steep', 'field'] },
    wood: { name: '雪の森から、雪男の林へ', seq: ['wood', 'beast', 'ridge', 'field', 'lake'], short: ['wood', 'steep', 'beast'], rift: 1 },
    field: { name: '大雪原から、両側ががけの尾根へ', seq: ['field', 'ridge', 'lake', 'wood', 'steep', 'beast'], short: ['field', 'steep', 'beast'] },
    yeti: { name: '雪男の林から、最後の絶壁へ', seq: ['beast', 'lake', 'field', 'wood', 'ridge'], short: ['beast', 'field', 'ridge'], rift: 1 },
  },
  // 雪の森の、段差 lips と、急な下り坂 dip の並び（入口からの m）
  woods: [
    { lips: [70, 112, 325, 367, 409], dip: [150, 235] }, { lips: [252, 294, 336, 378], dip: [78, 160] },
    { lips: [70, 112, 154, 196], dip: [248, 332] }, { lips: [72, 350, 392], dip: [118, 235] },
  ],
  // 列車の線路。first は最初の急カーブ、at は地下へ落ちる長いトンネルの番号、slot は隣に列車が来る区間、bridge は走りだしてすぐの鉄橋
  rail: {
    bridge: { name: '大鉄橋から、地下トンネルへ', first: 510, every: 460, at: [0, 4, 8], slot: [1, 3, 7, 11], bridge: true },
    under: { name: 'いきなり、地下トンネルへ', first: 215, every: 460, at: [0, 4, 8], slot: [3, 7, 11] },
    twin: { name: '並んで走る、二本の線路', first: 215, every: 450, at: [2, 6, 10], slot: [1, 5, 7, 9] },
    peak: { name: '鉄橋と高架の、上り下り', first: 510, every: 475, at: [4, 10], slot: [5, 9], bridge: true },
    gorge: { name: '谷ごえの、連続鉄橋', first: 215, every: 470, at: [2, 6], slot: [3, 9] },
  },
  // 地下トンネルの中の、落ちる所、曲がる所、低いはり
  holes: [
    { drops: [[42, 128, 0.62], [250, 325, 0.52], [398, 428, -0.34], [452, 545, 0.60]], bends: [160, 262, 340, 466, 566], beams: [146, 244, 446, 650] },
    { drops: [[42, 104, 0.58], [168, 198, -0.34], [226, 322, 0.62], [430, 520, 0.54]], bends: [112, 238, 352, 440, 560], beams: [128, 216, 392, 648] },
    { drops: [[42, 142, 0.64], [262, 292, -0.34], [322, 402, 0.56], [482, 562, 0.52]], bends: [170, 330, 418, 500, 588], beams: [168, 312, 450, 654] },
  ],
  // 森の道。pits は跳び越える谷、drop は道が断ち切れるがけ（どちらも、ゴールまでの割合）。sway は曲がりの大きさ、logs は倒木の間、thick は木の多さ、girth は木の太さ
  wood: {
    fork: { name: '谷とがけの森', pits: [0.27, 0.80], drop: 0.54, sway: 1, logs: 1, thick: 1, girth: 1 },
    dive: { name: 'いきなり断崖の森', pits: [0.56, 0.80], drop: 0.27, sway: 1.15, logs: 1, thick: 0.94, girth: 1.15 },
    ruin: { name: '倒れた巨木の森', pits: [0.36], drop: 0.72, sway: 0.75, logs: 0.62, thick: 0.86, girth: 1.3 },
    crack: { name: '地割れの森', pits: [0.24, 0.48], drop: 0.73, sway: 0.9, logs: 1.1, thick: 1, girth: 0.95 },
    snake: { name: '曲がりくねった、深い森', pits: [0.44, 0.63], drop: 0.82, sway: 1.35, logs: 1.25, thick: 1.12, girth: 0.82 },
  },
};
const Trips = {
  want: {}, key: '', id: '', due: 0,
  salt() { return this.want.salt ?? Math.floor(Math.random() * 9000); },
  // 谷の曲がり方。二つの波を、それぞれ好きな所から始める
  sway() { const r = makeRng(this.salt() * 7 + 3); return [r() * 6.283, r() * 6.283]; },
  pick(key) { const id = this.want[key] || Deck.pick('trip-' + key, Object.keys(TRIPS[key])); this.key = key; this.id = id; this.due = 2.2; return TRIPS[key][id]; },
  // 走りだして少ししたら、名前を出して、走った種類として覚える
  go(dt) { if (!(this.due > 0) || Game.dead || (this.due -= dt) > 0) return; Deck.mark('trip-' + this.key, this.id); Game.sfx(TRIPS[this.key][this.id].name, 1); },
};
