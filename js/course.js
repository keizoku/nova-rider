'use strict';
// ゴールとコース図。各コースに、たどり着く場所（建物や、谷や森の出口）を作り、画面のすみに道のりと現在地を出す
//   場面は route() で { id, end 道のり, d 今の道のり, at(d) 地図の上の点（上が前）, spot ゴールの場所, marks ほかの印 } を返す
const GOALS = {
  forest: { name: '森の出口', see: '光が見える！ 森の出口だ', win: '森を抜けた!!', text: '墜落した味方機を見つけた', op: ['カイを見つけた!!', '壊れた戦闘機のそばで、手をふっている'] },
  bird: { name: '通信塔', see: '谷の出口だ！ 通信塔が見える', win: '通信塔に着いた!!', text: '深い谷を走りぬけた', op: ['通信塔に着いた!!', 'これで司令と話ができる'] },
  vine: { name: '木の上の隠れ家', see: '明かりだ！ 隠れ家が見える', win: '隠れ家に着いた!!', text: '大河の密林を渡りきった', op: ['博士の隠れ家だ!!', '戸のすきまから、誰かが見ている'] },
  sled: { name: 'ふもとの格納庫', see: '最後の裂け目だ！ 向こうが格納庫', win: 'ふもとに着いた!!', text: '雪崩から逃げきった', op: ['ふもとに着いた!!', 'ミサイルはぶじ。迎えの船が待っている'] },
  diver: { name: '母艦', see: '母艦の明かりだ！', win: '母艦に着いた!!', text: '仲間を連れて、海面へ', op: ['母艦に着いた!!', '3人とも、ぶじに乗せた'] },
  rail: { name: '機関車' }, spy: { name: '奥の端末' }, fort: { name: '炉心' }, out: { name: '出口' },
};
// ゴールの手前には、大きな骨を置かない
Dune.sight = (d) => { const S = Game.scene, g = Gorge.end || Gorge.sea && S.goalD; return !!g && Math.abs(d - g) < 70; };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const Route = {
  key: '', P: [], k: 0, called: '',
  // 谷の道のりを、急カーブも入れて地図の線にする
  gorge(end) { return () => { let x = 0, y = 0; const L = [[0, 0]], n = 90, s = end / n; for (let i = 0; i < n; i++) { const d = (i + 0.5) * s, h = Bend.between(0, d) - Gorge.yaw(d); x += Math.sin(h) * s; y += Math.cos(h) * s; L.push([x, y]); } return L; }; },
  point(f) { const L = this.P, n = L.length - 1, q = clamp(f, 0, 1) * n, i = Math.min(n - 1, Math.floor(q)), t = q - i, a = L[i], b = L[i + 1]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), Math.atan2(b[0] - a[0], a[1] - b[1])]; },
  build(r) {
    const L = r.line(), xs = L.map((p) => p[0]), ys = L.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = 80 / Math.max(x1 - x0, y1 - y0, 1), f = ([x, y]) => [50 + (x - (x0 + x1) / 2) * k, 50 - (y - (y0 + y1) / 2) * k];
    this.P = L.map(f); const s = this.P.map((p) => p.map((x) => x.toFixed(1)).join()).join(' '), g = this.P[this.P.length - 1]; for (const id of ['rAll', 'rBack']) $(id).setAttribute('points', s); $('rEnd').setAttribute('transform', `translate(${g[0].toFixed(1)} ${g[1].toFixed(1)})`); $('rName').textContent = GOALS[r.id].name;
  },
  // 毎回、描いたあとに呼ぶ
  show() {
    const S = Game.scene, r = Game.running && !Game.dead && S.route ? S.route() : null, on = !!r; if ($('route').hidden === on) $('route').hidden = !on; if (!r) { $('goal').hidden = true; return; }
    const key = [r.id, Math.round(r.end), Game.stage, Game.mode, r.seed || 0].join(); if (key !== this.key) { this.key = key; this.build(r); this.called = ''; this.half = r.d / r.end > 0.4; }
    const f = clamp(r.d / r.end, 0, 1), p = this.point(f); $('rDone').setAttribute('points', [...this.P.slice(0, Math.floor(f * (this.P.length - 1)) + 1), p].map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')); $('rMe').setAttribute('transform', `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${(p[2] * 180 / Math.PI).toFixed(0)})`);
    const M = r.marks || [], G = $('rMarks'); while (G.children.length < M.length) G.append(document.createElementNS('http://www.w3.org/2000/svg', 'circle')); [...G.children].forEach((c, i) => { const m = M[i]; c.style.display = m ? '' : 'none'; if (!m) return; const q = this.point(m.d / r.end); c.setAttribute('cx', q[0].toFixed(1)); c.setAttribute('cy', q[1].toFixed(1)); c.setAttribute('r', m.r || 4); c.setAttribute('class', m.c); });
    const left = Math.max(0, r.end - r.d), X = GOALS[r.id]; $('route').classList.toggle('close', left < r.end * 0.2);
    // 半分まで来たら、体力が少し戻る
    if (!this.half && f > 0.5) { this.half = true; if (['forest', 'bird', 'vine', 'belt'].includes(r.id)) { Game.heal(35); Sound.heal(); Game.sfx('中間地点！ 体力が回復', 1); } }
    // もうすぐゴール。声と音で知らせ、場所に印を出す
    if (X.see && left < 270 && this.called !== key && !S.clear && r.open !== false) { this.called = key; Game.sfx(X.see, 1); Sound.tone(0.12, 660, 660, 0.12, 'sine'); setTimeout(() => Sound.tone(0.12, 990, 990, 0.25, 'sine'), 130); }
    const q = r.spot && !S.clear && r.open !== false && (left < 330 || r.far) ? Game.toScreen(r.spot) : null, e = $('goal'), see = r.spot && !S.clear && r.far && !q; if (e.hidden === !!(q || see)) e.hidden = !(q || see); if (q || see) { const x = see ? (r.side || 1) * 0.86 : clamp(q.x, -0.86, 0.86), y = see ? 0.1 : clamp(q.y, -0.2, 0.55); e.style.transform = `translate(${clamp((x + 1) / 2 * innerWidth, 84, innerWidth - 84)}px, ${(1 - y) / 2 * innerHeight}px)`; const t = `${X.name} ${Math.round(left)}m`; if (e._t !== t) { e._t = t; e.lastElementChild.textContent = t; } }
  },
  // たどり着いた。大作戦では、物語の言葉になる
  arrive(id, extra = '') { const X = GOALS[id], G = Game, [a, b] = G.mode === 'op' ? X.op : [X.win, `${X.text} ・ 得点 ${G.score}`]; Sound.heal(); if (!Music.cue('win')) Sound.notes([[523, 0.14], [659, 0.14], [784, 0.14], [1047, 0.5]], 0.14, 0.4, 'triangle'); G.banner(a, extra || b); },
  // 次のコースへ。得点はそのままで、新しい道を最初から
  again(S) { const G = Game, s = [G.score, G.kills]; S.reset(true); S.fade = 1; [G.score, G.kills] = s; G.banner(G.label(), G.news()); },
  mesh(...L) { for (const k of L) if (!Cosmos.mesh[k]) Cosmos.add(k, (BEASTS[k] || CLIMBERS[k])()); },
};

// ---- 谷の出口。Gorge.end から先は、がけが低くなって平らな土地に出る ----
{ const wall = Gorge.wall, gap = Gorge.gap, things = Gorge.things, get = Bend.get; Object.assign(Gorge, {
  end: 0,
  wall(d, u) { const h = wall.call(this, d, u); return this.end && h ? h * (1 - 0.95 * soft(this.end - 15, this.end + 50, d)) : h; },
  gap(k) { const g = gap.call(this, k); return g && this.end && g.c > this.end - 45 ? null : g; },
  things(k) { const L = things.call(this, k); return this.end && k * 16 + 16 > this.end ? L.filter((o) => o.d < this.end) : L; },
}); Bend.get = function (j) { const b = get.call(this, j); return b && Gorge.end && b.s + b.L > Gorge.end - 130 ? null : b; }; }

// ---- ゴールの建物。どれも、こちらから来る人の方（+Z）を向く ----
const HOMELY = [1.0, 0.62, 0.22], SHINE = (k) => LAMP(k);
const pillar = (S, x, z, y0, y1, r0, r1, col, mat, seg = 10) => S.tube([x, y0, z], [x, y1, z], r0, r1, col, mat, seg);
Object.assign(BEASTS, {
  // 荒野の通信塔。鉄骨の塔、大きな皿、ふもとの小屋
  relay() {
    const S = new Shape(), P = [0.42, 0.13, 0.05], W = [0.62, 0.58, 0.50], H = 44, w = (y) => 4.6 * (1 - y / H) + 0.9 * y / H, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [a, b] of C) { S.box(a * 4.6, 0.3, b * 4.6, 0.9, 0.8, 0.9, [0.40, 0.36, 0.31], [0.9, 0, 0]); for (let i = 0; i < 6; i++) { const y0 = i * H / 6, y1 = (i + 1) * H / 6; S.tube([a * w(y0), y0, b * w(y0)], [a * w(y1), y1, b * w(y1)], 0.24, 0.22, i % 2 ? W : P, PAINTED, 8); } }
    for (let i = 0; i < 12; i++) { const y0 = i * H / 12, y1 = (i + 1) * H / 12; for (let j = 0; j < 4; j++) { const p = C[j], q = C[(j + 1) % 4], f = i % 2 ? [p, q] : [q, p]; S.tube([f[0][0] * w(y0), y0, f[0][1] * w(y0)], [f[1][0] * w(y1), y1, f[1][1] * w(y1)], 0.09, 0.09, STEEL, METAL, 6); S.tube([p[0] * w(y1), y1, p[1] * w(y1)], [q[0] * w(y1), y1, q[1] * w(y1)], 0.10, 0.10, i % 2 ? W : P, PAINTED, 6); } }
    S.box(0, H, 0, 2.2, 0.16, 2.2, W, PAINTED); pillar(S, 0, 0, H, H + 11, 0.22, 0.05, STEEL, METAL); for (const y of [H * 0.5, H + 11]) S.box(0, y, y > H ? 0 : w(y), 0.32, 0.32, 0.32, [1, 0.10, 0.04], SHINE(5));
    const dish = (x, y, z, r) => { const D = new Shape(); D.loft([[0, 0.12, 0.12], [0.10, r * 0.45, r * 0.45], [0.42, r * 0.80, r * 0.80], [0.85, r, r], [0.92, r * 1.02, r * 1.02], [0.74, r * 0.80, r * 0.80], [0.30, r * 0.40, r * 0.40], [0.24, 0.1, 0.1]].map(([q, a, b]) => [q * r * 0.42, a, b, y, x]), W, [0.5, 0.15, 0], 30); for (let i = 0; i < D.d.length; i += 12) D.d[i + 2] += z; S.d.push(...D.d); S.tube([x, y, z], [x, y, z + r * 0.9], 0.06, 0.05, STEEL, METAL, 6); S.box(x, y, z + r * 0.9, 0.18, 0.18, 0.25, P, PAINTED); };
    dish(0, 31, 2.0, 4.6); dish(2.4, 19, 3.0, 2.3);
    S.box(-9.5, 2.1, 1.0, 4.2, 2.1, 3.4, [0.46, 0.34, 0.23], [0.9, 0, 0]); S.box(-9.5, 4.4, 1.0, 4.6, 0.22, 3.8, P, PAINTED); for (const x of [-12, -7.2]) S.box(x, 2.5, 4.42, 0.8, 0.6, 0.06, HOMELY, SHINE(2.2)); S.box(-9.6, 1.5, 4.42, 0.75, 1.4, 0.07, [0.10, 0.10, 0.11], DULL); S.box(-9.6, 3.3, 4.6, 0.22, 0.14, 0.2, HOMELY, SHINE(4)); S.box(-6.6, 5.3, -0.4, 0.7, 0.7, 0.7, GUNMETAL, DULL);
    for (let i = 0; i < 4; i++) { S.box(8.5 + i * 1.1, 0.8, 3.2 - (i % 2) * 0.8, 0.5, 0.75, 0.5, i % 2 ? P : [0.18, 0.22, 0.16], PAINTED); } S.tube([-5.2, 3.9, 1.0], [-3.9, 6, 3.0], 0.06, 0.06, GUNMETAL, DULL, 6); return S;
  },
  // ふもとの格納庫。かまぼこ形の屋根に雪が積もり、中は明るい
  hangar() {
    const S = new Shape(), I = [0.30, 0.32, 0.34], N = 15, at = (i, r) => { const a = i / N * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r * 0.86]; }; for (let i = 0; i < N; i++) { const [x0, y0] = at(i, 11), [x1, y1] = at(i + 1, 11), [X0, Y0] = at(i, 11.5), [X1, Y1] = at(i + 1, 11.5); S.hull([[-16], [2]].map(([z]) => [[x0, y0, z], [X0, Y0, z], [X1, Y1, z], [x1, y1, z]]), i % 5 ? I : [0.42, 0.16, 0.06], [0.6, 0.35, 0]); if (i > 2 && i < 12) { const q = 0.35 + 0.5 * Math.sin((i + 0.5) / N * Math.PI) ** 3, [a, b] = at(i, 11.5), [c, d] = at(i + 1, 11.5), [A, B] = at(i, 11.5 + q), [E, F] = at(i + 1, 11.5 + q); S.hull([[-16.3], [2.3]].map(([z]) => [[a, b, z], [A, B, z], [E, F, z], [c, d, z]]), [0.78, 0.83, 0.90], [0.9, 0, 0]); } }
    const back = []; for (let i = 0; i <= N; i++) back.push(at(i, 11)); S.hull([[-16], [-15.6]].map(([z]) => back.map(([x, y]) => [x, y, z])), [0.23, 0.24, 0.26], DULL); S.box(0, 0.06, -7, 10.6, 0.12, 9, [0.26, 0.27, 0.28], DULL, 1); for (const x of [-5, 0, 5]) S.box(x, 8.0 - Math.abs(x) * 0.28, -7, 0.35, 0.10, 6.5, [1, 0.86, 0.62], SHINE(3.2)); S.box(0, 4.6, -15.4, 3.2, 1.3, 0.1, [0.25, 0.9, 1.0], SHINE(1.2));
    S.both((s) => { S.box(s * 10.9, 2.2, 2.4, 0.5, 2.2, 0.5, [0.75, 0.42, 0.05], PAINTED); S.box(s * 10.9, 4.7, 2.4, 0.42, 0.36, 0.42, HOMELY, SHINE(5)); for (let i = 0; i < 4; i++) { S.box(s * (8.5 - (i % 2) * 0.4), 0.8 + (i > 1 ? 1.5 : 0), -5 - (i % 2) * 1.9, 0.85, 0.75, 0.85, i % 2 ? [0.42, 0.16, 0.06] : [0.16, 0.22, 0.25], PAINTED); } });
    S.box(15.5, 2.4, -6, 3.6, 2.4, 5, [0.27, 0.13, 0.07], [0.85, 0, 0]); S.box(15.5, 5.1, -6, 4.0, 0.42, 5.4, [0.78, 0.83, 0.90], [0.9, 0, 0]); for (const z of [-8.5, -4.5]) S.box(11.95, 2.7, z, 0.05, 0.6, 0.8, HOMELY, SHINE(2)); for (const x of [14, 17]) S.box(x, 2.8, -0.95, 0.7, 0.65, 0.06, HOMELY, SHINE(2.4)); pillar(S, 17.6, -8, 5, 8, 0.5, 0.45, [0.22, 0.15, 0.12], [0.9, 0, 0]);
    pillar(S, -14.5, -4, 0, 19, 0.22, 0.10, STEEL, METAL); S.box(-14.5, 19, -4, 0.35, 0.35, 0.35, [1, 0.12, 0.05], SHINE(5)); return S;
  },
  flagpole() { const S = new Shape(); pillar(S, 0, 0, -0.4, 3.4, 0.07, 0.05, [0.7, 0.38, 0.05], PAINTED); S.box(0, 3.45, 0, 0.14, 0.16, 0.14, HOMELY, SHINE(5)); S.hull([[0.06, 0.45], [1.3, 0.16]].map(([x, h]) => [[x, 2.75 + h, 0.02], [x, 2.75 + h, -0.02], [x, 2.75 - h, -0.02], [x, 2.75 - h, 0.02]]), [0.75, 0.12, 0.04], [0.8, 0, 0]); return S; },
  // 巨木に抱かれた、木の上の隠れ家。デッキの上の面が y=0
  hideout() {
    const S = new Shape(), R = makeRng(21), W = [0.21, 0.125, 0.065], D = [0.13, 0.075, 0.04], T = [0.10, 0.075, 0.05], M = [0.9, 0, 0], r = 5.4;
    S.tube([-2.6, -14, -7], [-2.4, 4, -7.2], 2.5, 2.0, T, M, 22); S.tube([-2.4, 4, -7.2], [-1.6, 26, -8], 2.0, 1.5, T, M, 22); S.tube([-2.4, -4.5, -7], [0.5, -0.5, 0], 0.55, 0.35, T, M, 10); S.tube([-2.4, -5, -6.5], [-4.2, -0.5, 0], 0.5, 0.3, T, M, 10); S.tube([-2.2, -5, -6.5], [3.6, -0.5, -3], 0.5, 0.3, T, M, 10);
    for (let i = 0; i < 17; i++) { const x = -r + (i + 0.5) * 2 * r / 17, l = Math.sqrt(Math.max(0.2, r * r - x * x)), k = 0.8 + R() * 0.45; S.box(x, -0.10, -1 + (R() - 0.5) * 0.25, 0.29, 0.09, l + 0.1, W.map((c) => c * k), M, 0.95); } for (const z of [-4, 0, 2.6]) S.box(0, -0.32, z - 0.6, Math.sqrt(r * r - (z + 0.4) ** 2) * 0.96, 0.14, 0.14, D, M);
    for (let i = 0; i < 15; i++) { const a = -0.62 + i / 14 * 4.38, p = [Math.cos(a) * r, 0, -1 - Math.sin(a) * r * 1.0]; if (Math.sin(a) < -0.35) continue; pillar(S, p[0], p[2], -0.4, 1.05, 0.07, 0.06, D, M, 7); if (i < 14) { const b = a + 4.38 / 14, q = [Math.cos(b) * r, 0, -1 - Math.sin(b) * r]; if (Math.sin(b) >= -0.35) for (const y of [0.55, 1.02]) S.tube([p[0], y, p[2]], [q[0], y, q[2]], 0.035, 0.035, [0.30, 0.22, 0.12], M, 6); } }
    const cx = 1.0, cz = -3.6; S.tube([cx, 0, cz], [cx, 2.5, cz], 2.25, 2.1, [0.28, 0.17, 0.085], M, 14); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; pillar(S, cx + Math.cos(a) * 2.24, cz + Math.sin(a) * 2.24, 0, 2.5, 0.09, 0.08, D, M, 6); } S.tube([cx, 2.3, cz], [cx, 3.3, cz], 3.1, 1.9, [0.17, 0.19, 0.07], M, 18); S.tube([cx, 3.3, cz], [cx, 4.7, cz], 1.9, 0.10, [0.20, 0.21, 0.08], M, 18);
    S.box(cx - 0.3, 1.0, cz + 2.18, 0.48, 1.0, 0.12, [0.95, 0.52, 0.17], SHINE(1.3)); S.box(cx + 1.35, 1.45, cz + 1.72, 0.34, 0.32, 0.12, HOMELY, SHINE(2.6)); for (const [x, z] of [[-4.4, 1.4], [4.2, 1.6], [-0.9, -1.0]]) { pillar(S, x, z, 0, 2.2, 0.05, 0.04, D, M, 6); S.box(x, 2.15, z, 0.15, 0.20, 0.15, HOMELY, SHINE(5)); } S.box(-3.3, 0.45, -2.8, 0.55, 0.45, 0.45, [0.16, 0.22, 0.24], PAINTED); S.box(-3.4, 1.15, -2.9, 0.32, 0.24, 0.28, [0.3, 0.9, 0.8], SHINE(1.0)); return S;
  },
  // 海の底で待つ母艦。腹の下の輪から入る。まん中が原点
  subhome() {
    const S = new Shape(), H = [0.075, 0.095, 0.115], O = [0.60, 0.20, 0.03]; S.loft([[-34, 0.6, 0.6], [-31, 3.4, 2.4], [-24, 6.6, 4.2], [-8, 8.2, 5.2], [12, 8.2, 5.2], [24, 6.2, 4.4, 0.4], [32, 2.6, 2.4, 1.0], [35, 0.5, 0.6, 1.2]], H, PAINTED, 34, 2.5); for (const z of [-20, 16]) S.loft([[z - 0.7, 7.45, 4.85], [z - 0.6, 7.6, 5.0], [z + 0.6, 7.6, 5.0], [z + 0.7, 7.45, 4.85]].map(([q, a, b]) => [q, a + (z > 0 ? 0.55 : -0.15), b + (z > 0 ? 0.25 : -0.12)]), O, PAINTED, 34, 2.5);
    S.loft([[-6, 0.8, 1.2, 6.5], [-3, 2.0, 2.4, 6.3], [6, 2.2, 2.4, 6.3], [11, 0.9, 1.0, 5.9]], H, PAINTED, 20, 2.6); for (const z of [-2, 1, 4]) S.both((s) => S.box(s * 2.12, 7.0, z, 0.10, 0.4, 0.55, [0.6, 0.95, 1.0], SHINE(2.4))); S.both((s) => { for (let i = 0; i < 9; i++) S.box(s * 8.15, 0.7, -9 + i * 2.6, 0.14, 0.34, 0.34, HOMELY, SHINE(3)); S.wing(s * 6, s * 14, 7, 4, 0.5, 0.2, 18, 21, H, PAINTED); S.box(s * 13.9, 0, 21, 0.3, 0.3, 0.5, s > 0 ? [0.1, 1, 0.3] : [1, 0.1, 0.05], SHINE(4)); });
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, b = (i + 1) / 24 * 6.283, q = (g, r) => [Math.cos(g) * r, -5.5, Math.sin(g) * r]; S.tube(q(a, 4.6), q(b, 4.6), 0.55, 0.55, O, PAINTED, 8); S.tube(q(a, 3.95).map((x, k) => x - (k === 1 ? 0.35 : 0)), q(b, 3.95).map((x, k) => x - (k === 1 ? 0.35 : 0)), 0.16, 0.16, [0.55, 0.95, 1.0], SHINE(4), 6); } return S;
  },
  // 森の出口に張った、小さなテントと信号灯
  camp() { const S = new Shape(), K = [0.36, 0.15, 0.04]; S.hull([[-1.6], [1.6]].map(([z]) => [[-1.5, 0, z], [0, 1.75, z], [1.5, 0, z]]), K, [0.9, 0, 0]); S.box(0, 0.62, 1.63, 0.35, 0.5, 0.03, HOMELY, SHINE(1.6)); pillar(S, 2.6, 0.6, 0, 3.2, 0.06, 0.05, STEEL, METAL, 8); S.box(2.6, 3.3, 0.6, 0.2, 0.24, 0.2, [0.3, 1.0, 0.5], SHINE(6)); S.box(-2.4, 0.3, 0.9, 0.5, 0.3, 0.35, [0.2, 0.24, 0.17], PAINTED); return S; },
});

// ---- 森。まっすぐ飛べば、ゆるく曲がりながら出口へ向かう ----
Object.assign(Speeder, {
  goalD: 0,
  plot() { this.goalD = Game.short ? 1900 : 2200 + Math.min(8, Game.wave) * 170; const r = makeRng(31 + Game.stage * 7); this.bendA = r() * 6.28; this.bendB = r() * 6.28; const p = this.trail(this.goalD); this.glade = p; Grove.glade = [p, -this.goalD]; },
  trail(d) { d = Math.max(0, d); const f = (q) => 75 * Math.sin(q * 0.0043 + this.bendA) + 18 * Math.sin(q * 0.0108 + this.bendB); return (f(d) - f(0)) * soft(60, 460, d); },
  route() { const z = -Player.p[2]; return { id: 'forest', end: this.goalD, d: z, seed: Game.stage, line: () => Array.from({ length: 81 }, (_, i) => { const d = i / 80 * this.goalD; return [this.trail(d), d]; }), spot: [this.glade, landAt(this.glade, -this.goalD) + 5, -this.goalD], far: true, side: Math.sign(wrap(this.yaw - this.heading(0))) || 1 }; },
  // 行き先の向き。lead m 先の道をめざす
  heading(lead) { const P = Player.p, d = Math.min(Math.max(-P[2] + lead, 40), this.goalD); const near = lead ? 1 : 0, t = near ? [this.trail(d), -d] : [this.glade, -this.goalD]; return Math.atan2(-(t[0] - P[0]), -(t[1] - P[2])); },
  // 押していない時は、道の方へ少しずつ向く
  homing(c, dt) { const P = Player, l = Math.hypot(P.p[0] - this.glade, P.p[2] + this.goalD), k = this.clear || l < 170 ? 2.2 : c.x || this.steerT > 0 ? 0 : 0.8; this.steerT = c.x ? 0.7 : (this.steerT || 0) - dt; if (k && !Game.dead) P.yaw += clamp(wrap((l < 170 ? this.heading(0) : this.heading(95)) - P.yaw), -0.6, 0.6) * (1 - Math.exp(-k * dt)); return l; },
  // 出口の広場。墜落した戦闘機と、手をふる仲間
  drawGoal(t) {
    const x = this.glade, z = -this.goalD, P = Player.p; if (Math.hypot(P[0] - x, P[2] - z) > 260) return; Route.mesh('camp', 'heroTorso', 'heroHead', 'heroArm', 'heroFore', 'heroThigh', 'heroShin'); const X = Cosmos, at = (a, b, h = 0) => [x + a, landAt(x + a, z + b) + h, z + b], K = 2.3, c = at(-6, -13, 1.25), q = Space.turnTo(1.05, -0.17, 0.30), o = { glow: 0, seed: 1.7 }, w = (v) => plus(c, Q.rot(q, v.map((k) => k * K)));
    Grove.put('body', c, q, K, o); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) if (s > 0 || i !== 1) { const a = s * (i - 1) * 0.42, g = Q.mul([0, 0, Math.sin(a / 2), Math.cos(a / 2)], Q.yaw(-s * 0.28)); Grove.put('wing' + i, w([0, (1 - i) * 0.03, 0.4]), Q.mul(q, g), [s * K, K, K], { ...o, seed: i * 3 + s }); } Grove.put('wing1', at(-17, -5, 0.5), Space.turnTo(2.1, 0.1, 0.25), K, o);
    Grove.put('camp', at(8, -13), Q.yaw(-0.35), 1.15, { glow: 1, seed: 3 }); X.light(at(10.6, -13.4, 3.9), 1.3 + Math.sin(t * 6) * 0.3, [0.12, 0.7, 0.28]);
    for (let i = 0; i < 9; i++) { const k = (t * 0.16 + i / 9) % 1; X.light(plus(w([0.4, 0.4, 2.4]), [Math.sin(k * 5 + i) * k * 1.4 + k * 2.5, k * 10, k * 1.5]), 0.5 + k * 2.4, [0.10, 0.10, 0.10].map((v) => v * (1 - k)), 4, null, k, i / 9); } for (let i = 0; i < 3; i++) X.light(w([0.3 - i * 0.2, 0.35, 2.2 + i * 0.25]), 0.35 + 0.15 * Math.sin(t * 13 + i * 2), [2.4, 0.8, 0.15]);
    const p = at(2.6, -5, 0.98), y = Math.atan2(-(P[0] - p[0]), -(P[2] - p[2])), g = Q.yaw(y), v = (a) => plus(p, Q.rot(g, a)), hop = Math.max(0, Math.sin(t * 6)) * 0.12; p[1] += hop; Swinger.figure('hero', p, g, { to: Grove, L: v([-0.42 + Math.sin(t * 9) * 0.22, 1.18, -0.1]), hintL: [-1, 0, 0], R: v([0.45 - Math.sin(t * 9) * 0.22, 1.15, -0.1]), hintR: [1, 0, 0], legL: [-0.13, -0.87 - hop * 0.5, 0], legR: [0.13, -0.87 - hop * 0.5, 0], headPitch: 0.1 }, { seed: 9 });
  },
  land(dt) { if ((this.clear -= dt) > 0) return; this.clear = 0; if (!Game.next()) Route.again(this); },
});
// 広場には木も倒木もなく、日がいっぱいにさす
{ const tree = Grove.tree, log = Grove.log, mod = Grove.mod; Object.assign(Grove, {
  glade: null, bare(x, z) { const g = this.glade; return g ? Math.hypot(x - g[0], (z - g[1]) * 0.8) < 17 : false; },
  tree(i, k) { const t = tree.call(this, i, k), g = this.glade; if (!t || !g || this !== Grove) return t; return Math.hypot(t.x - g[0], t.z - g[1]) < 58 || t.z < g[1] + 175 && t.z > g[1] && Math.abs(t.x - Speeder.trail(-t.z)) < 8 ? null : t; },
  log(i, k) { const t = log.call(this, i, k), g = this.glade; return t && g && this === Grove && Math.hypot(t.x - g[0], t.z - g[1]) < 130 ? null : t; },
}); }

// ---- 密林。川の上の、木の上の隠れ家へ降りる ----
Object.assign(Swinger, {
  goalD: 0, deck: null,
  plot() { const k = Game.short ? 26 : Game.wave < 3 ? 35 : Game.wave < 6 ? 44 : 53, d = k * RIVER.row + 9.5, u = Jungle.main(k) * RIVER.lane, y = 9.6, a = [Jungle.cx(-d) + u, y, -d], L = 7.4; this.goalD = d + 3; const f = Jungle.yaw(d), dir = [-Math.sin(f), 0, -Math.cos(f)]; this.deck = { a, b: plus(a, dir, L), L, dir, w: 0.5, run: false, side: 1, r: 0.3, wide: 5.2, goal: true, yaw: f }; },
  route() { const D = this.deck; return { id: 'vine', end: this.goalD, d: this.d, seed: Game.stage, line: () => Array.from({ length: 81 }, (_, i) => { const d = i / 80 * this.goalD; return [Jungle.cx(-d), d]; }), spot: plus(D.a, [0, 5, 0]) }; },
  limbsAt(d, R) { const L = Jungle.near(d, R); return this.deck && Math.abs(this.goalD - d) < R + 10 ? [this.deck, ...L] : L; },
  drawGoal(t) { const D = this.deck; if (this.goalD - this.d > 210) return; Route.mesh('hideout'); const c = plus(D.a, D.dir, 4.4), q = Q.yaw(D.yaw); Jungle.put('hideout', c, q, 1, { glow: 1, seed: 4 }); for (const v of [[-4.4, 2.15, 1.4], [4.2, 2.15, 1.6], [-0.9, 2.15, -1.0], [2.3, 1.5, -1.6]]) Cosmos.light(plus(c, Q.rot(q, v)), 1.5 + Math.sin(t * 7 + v[0]) * 0.1, [0.75, 0.36, 0.09]); },
  arrive() { this.clear = 4.4; this.foes = []; this.bolts = []; this.buffer = 0; Game.heal(30); Game.score += 500; Route.arrive('vine'); },
});

// ---- 荒野、雪山、深海 ----
Object.assign(Strider, {
  goalD: 0, plot() { this.goalD = Game.short ? 960 : 1080 + Math.min(8, Game.wave) * 150; Gorge.end = this.goalD; this.boss = false; },
  route() { const d = this.goalD + 62; return { id: 'bird', end: this.goalD + 24, d: this.d, seed: Gorge.seed, line: Route.gorge(this.goalD), spot: plus(Gorge.at(d, 13), [0, 34, 0]) }; },
  drawGoal(t) { const d = this.goalD + 62; if (d - this.d > 380) return; const p = Gorge.at(d, 14); Dune.put('relay', plus(p, [0, -0.5, 0]), Q.yaw(Gorge.yaw(d) + 0.25), 1, { lit: 1, seed: 2, glow: 1 }); const k = Math.max(0, Math.sin(t * 4)); for (const y of [54.5, 21.5]) Cosmos.light(plus(p, [0, y, y < 30 ? 2.8 : 0]), 2.4 * k + 0.2, [1.6 * k, 0.16 * k, 0.05 * k]); },
  // 敵の順番を足し続ける。3回に1回は、道のりの半ばで大きな敵が来る
  refill() { const n = Game.wave; if (n % 3 === 0 && !this.boss && this.d > this.goalD * 0.5) { this.boss = true; this.line = [n % 6 ? 'truck' : 'mech']; this.queue = 1; return; } if (this.queue < 2) { const more = this.plan(n % 3 ? n : n + 1, 6); this.line.push(...more); this.queue = this.line.length; } },
  land(dt) { if ((this.clear -= dt) > 0) return; this.clear = 0; if (!Game.next()) Route.again(this); },
});
Object.defineProperty(Sled, 'home', { get() { const L = Gorge.last; return L.c + L.h + 78; } });
Object.assign(Sled, {
  goalD: 0,
  route() { return { id: 'sled', end: this.home - 24, d: this.d, seed: Gorge.seed, line: Route.gorge(this.home - 24), spot: plus(Gorge.at(this.home, 0), [0, 11, 0]), marks: [{ d: Math.max(0, this.snow), c: 'bad', r: 5 }, { d: Gorge.last.c, c: 'gap', r: 3 }] }; },
  drawGoal(t) { const d = this.home, X = Cosmos; if (d - this.d > 360) return; const q = Q.yaw(Gorge.yaw(d)), p = Gorge.at(d + 4, 0), w = (v) => plus(p, Q.rot(q, v)); p[1] = Gorge.floor(d - 2, 0) - 0.5; Dune.put('hangar', p, q, 1, { lit: 1, seed: 3, glow: 1 }); for (const s of [-1, 1]) { X.light(w([s * 10.9, 4.7, 2.4]), 1.6, [1.3, 0.6, 0.14]); for (let i = 0; i < 4; i++) { const e = d - 14 - i * 11, a = Gorge.at(e, s * (6.2 + i * 0.5)); Dune.put('flagpole', a, Q.yaw(Gorge.yaw(e)), [s, 1, 1], { lit: 1, glow: 1 }); X.light(plus(a, [0, 3.45, 0]), 0.8, [1.2, 0.5, 0.10]); } } X.light(w([0, 4.5, -4]), 9, [0.30, 0.21, 0.11]); X.light(w([-14.5, 19, -4]), 1.8, [1.4 * Math.max(0, Math.sin(t * 4)), 0.1, 0.03]); },
});
Object.assign(Diver, {
  goalD: 0, plot() { this.goalD = SUB.first + (this.need - 1) * (SUB.apart + 14) + 165; this.clearOf(); },
  // 急カーブの途中には、とまらない
  clearOf() { for (let i = 0; i < 40; i++) { const d = this.goalD; let bad = false; for (let q = -70; q <= 60; q += 10) if (Math.abs(Bend.between(d + q, d + q + 10)) > 0.02) bad = true; if (!bad) return; this.goalD += 15; } },
  route() { const all = this.saved >= this.need; return { id: 'diver', end: this.goalD, d: this.d, seed: Gorge.seed, line: Route.gorge(this.goalD), spot: plus(Gorge.at(this.goalD, 0), [0, 18, 0]), open: all, marks: this.pods.filter((p) => !p.got && !p.gone && p.d < this.goalD).map((p) => ({ d: p.d, c: 'pod', r: 4.5 })) }; },
  // カプセルを取りのがしたら、母艦は少し先で待つ
  wait4() { const n = this.need - this.saved; if (n > 0 && !this.clear) { const last = this.pods.filter((p) => !p.got).reduce((m, p) => Math.max(m, p.d), 0) || this.nextPod, k = n - this.pods.filter((p) => !p.got).length; this.goalD = Math.max(this.goalD, last + Math.max(0, k) * (SUB.apart + 25) + 90); if (this.goalD !== this.set) { this.clearOf(); this.set = this.goalD; } } },
  drawGoal(t) { const d = this.goalD; if (d - this.d > 170 || this.saved < this.need) return; const X = Cosmos, y = Gorge.yaw(d), q = Q.yaw(y + Math.PI / 2 * 0.35), p = plus(Gorge.at(d + 5, 0), [0, 24, 0]); Dune.put('subhome', p, q, 1, { lit: 1, seed: 5, glow: 1 }); X.light(plus(p, [0, -6.2, 0]), 7, [0.12, 0.34, 0.40]); for (let i = 0; i < 6; i++) X.light(plus(p, [0, -7 - i * 3, 0]), 3.6 + i * 0.35, [0.035, 0.10, 0.12]); for (const s of [-1, 1]) for (let i = 0; i < 9; i += 2) X.light(plus(p, Q.rot(q, [s * 8.3, 0.7, -9 + i * 2.6])), 0.9, [0.8, 0.42, 0.10]); },
});
// 列車、基地、要塞は、もとからある行き先を図にする
Rail.goalD = Spy.goalD = 0; Rail.plot = Spy.plot = null; Turret.route = Giant.route = null;
Rail.route = function () { return this.cars.length ? { id: 'rail', end: this.end, d: this.s, line: () => [[0, 0], [0, 1]], marks: this.cars.map((c) => ({ d: c.s, c: 'car', r: 2 })) } : null; };
Spy.route = function () {
  const W = DEPOT.W, g = Depot.goal; if (!g) return null; if (this.pathOf !== Depot.goal) { this.pathOf = g; const D = Depot.field(g), r = Depot.rooms[0], L = [[r.enter, r.k0]]; let c = L[0]; for (let n = D[c[1] * W + c[0]]; n > 0; n--) { c = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([a, b]) => [c[0] + a, c[1] + b]).find(([x, y]) => x >= 0 && y >= 0 && x < W && D[y * W + x] === n - 1); if (!c) break; L.push(c); } this.path = L; this.steps = D; }
  const [i, k] = Depot.cellOf(Player.p), n = this.path.length - 1, v = this.steps[k * W + i]; if (v >= 0) this.at = n - v; return { id: 'spy', end: n, d: clamp(this.at || 0, 0, n), seed: g.join(), line: () => this.path.map(([x, y]) => [x, y]) };
};
Fortress.route = function () { const flee = this.phase === 'flee', L = this.len, z = clamp(-Player.p[2], 0, L); return this.phase === 'blow' ? null : { id: flee ? 'out' : 'fort', end: L, d: flee ? L - clamp(Player.p[2] + L, 0, L) : z, line: () => [[0, 0], [0, 1]] }; };
Jungle.glade = null;
