'use strict';
// 市場のあとの逃げ道の種類（js/roofs.js と js/city.js から使う）
//   屋根の道は9種類。どれも、部品（屋根、棟、大屋根、屋根裏、もろい瓦、日よけ、板の橋、すべり台、気球、ロープ）の並べ方がちがう。中の並びも、少しずつ変わる
//   棟 ridge：高い家の瓦屋根。てっぺんの線を走る。両がわは坂で、少しずつ下へすべる
//   大屋根 gable：瓦の坂を駆け上がり、てっぺんを越えて駆け下りる
//   屋根裏 attic：壁の破れから飛びこみ、床の抜けた所を跳んで、反対がわから飛び出す
//   一度走った道と街は覚えておき、全部を見るまで、同じ物を出さない
const EAVE = { slope: 0.5, slip: 1.5, wall: 2.0, side: 2.65, top: 4.4 };
const Deck = {
  seen(key) { return store.get('seen-' + key, '').split(',').filter(Boolean); },
  pick(key, ids) { const S = this.seen(key), last = S[S.length - 1]; let L = ids.filter((x) => !S.includes(x)); if (!L.length) { store.set('seen-' + key, last || ''); L = ids.filter((x) => x !== last); } return L[Math.floor(Math.random() * L.length)]; },
  mark(key, id) { const S = this.seen(key).filter((x) => x !== id); S.push(id); store.set('seen-' + key, S.join()); },
};
const ALLEYS = {
  tile: '下町の屋根づたい', attic: '屋根裏ぬけ', ridge: '大瓦の棟づたい', rope: '洗濯物の綱わたり', tin: '崩れ長屋', mix: '寄せ集めの町',
  awn: '日よけ跳ね', chute: '大屋根すべり', balloon: '気球の空中逃走',
  bar: '旗ざおの大車輪', tower: '時計塔の大落下', stunt: '曲芸の大逃走',
};
Object.assign(Depot, {
  way: null,      // 試す時に、道を決める
  // 道の部品を並べる。o は js/roofs.js の道具
  pave(Z, R, o, wave) {
    const { roof, gap, turn, rope, set, row, st } = o, H = this.H, W = DEPOT.W, at = (i, k) => k * W + i, wide = wave > 6 ? 1 : 2, S = 1.375, say = (t, k = st.k) => Z.calls.push({ k, t, done: false });
    const half = () => R() < 0.5, h = () => st.prev.h, lim = (x) => clamp(x, 5.5, 8.25);
    const hop = (d = 4) => { gap(1); turn(1); roof(lim(h() + [-S, 0, S][Math.floor(R() * 3)]), d); }, up = (d = 3) => { if (h() < 8.2) roof(h() + S, d); };
    const tins = (a, b, i0, i1, y) => { for (let k = a; k <= b; k++) for (let i = i0; i <= i1; i++) Z.tins.push({ i, k, h: y, t: -1, gone: false, v: 0, y: 0, s: R() * 6 }); };
    const tin = (d) => { gap(1); turn(1); const b = roof(h(), d, 1, { tin: true }); tins(b.k0, b.k1, b.m - 1, b.m + 1, b.h); };
    // 棟の上。道の向きに走る線が、いちばん高い
    const ridge = (d) => { gap(1); const y = h(), low = y - 3 * EAVE.slope; say('瓦の棟を走れ!!', st.k - 2); set(st.k - 1, st.k + d, st.m - 3, st.m + 3, 0); const b = roof(low, d, 1, { slope: 'x', top: y }); b.h = y; for (let k = b.k0; k <= b.k1; k++) for (let i = b.m - 1; i <= b.m + 1; i++) Z.pitch.set(at(i, k), b); };
    // 道を横切る大屋根
    const gable = (d) => { gap(1); const y = Math.min(h(), 6.875); say('大屋根を越えろ!!', st.k - 2); const b = roof(y, d, wide, { slope: 'z', top: y + d * EAVE.slope }); for (let k = b.k0; k <= b.k1; k++) for (let i = b.m - b.w; i <= b.m + b.w; i++) Z.pitch.set(at(i, k), b); };
    // 屋根裏。L は床の長さの並び。間の1ますは、床が抜けている。bad は、もろい床の番号
    const attic = (L, bad = -1) => {
      gap(1); const y = Math.min(h(), 6.875), a = st.k, m = st.m, w = wide; say('屋根裏へ飛びこめ!!', a - 3);
      L.forEach((d, n) => { if (n) { set(st.k, st.k, m - w, m + w, 0); row(st.k, st.k, y); st.k++; } const b = roof(y, d, w, { attic: true }); if (n === bad) tins(b.k0, b.k1, m - w, m + w, y); });
      for (const s of [-1, 1]) set(a, st.k - 1, m + s * (w + 1), m + s * (w + 1), y + EAVE.wall); Z.attics.push({ k0: a, k1: st.k - 1, m, w, h: y });
    };
    const slide = (n) => { if (h() < 6.8) up(); if (h() < 6.8) up(); const to = lim(h() - S * (n > 5 ? 2 : 1)); rope('slide', n, to); roof(to, 3); }, hand = () => { rope('hand', 5, h()); roof(h(), 4); };
    // 日よけ。n 枚の天幕で跳ねて、向こうの屋根へ
    const bounce = (n, d = 4) => { const y = h(), t = clamp(y - S, 4.125, 6.875); say('日よけで跳ねろ!!', st.k - 2); turn(1); for (let i = 0; i < n; i++) { const e = i ? 2 : 1; set(st.k, st.k + e - 1, st.m - 4, st.m + 4, 0); row(st.k, st.k + e + 1, t); st.k += e; set(st.k, st.k + 1, st.m - 4, st.m + 4, 0); set(st.k, st.k + 1, st.m - 1, st.m + 1, t); Z.awn.push({ k: st.k, m: st.m, h: t, hit: 9 }); st.k += 2; } set(st.k, st.k, st.m - 4, st.m + 4, 0); row(st.k, st.k, t); st.k++; if (d) roof(lim(t + (half() ? S : 0)), d); };
    // 崩れる板の橋
    const plank = (n) => { say('板の橋だ! 止まるな!!', st.k - 2); const y = h(); set(st.k, st.k + n - 1, st.m - 3, st.m + 3, 0); const b = roof(y, n, 0, { tin: true, wood: true }); tins(b.k0, b.k1, b.m, b.m, y); for (const c of Z.tins) if (c.k >= b.k0 && c.k <= b.k1) c.wood = true; roof(y, 3); };
    // 高い家へ登って、長い屋根をすべり降りる
    const chute = (n) => { while (h() < 8.2) roof(h() + S, 3); say('大屋根をすべり降りろ!!', st.k - 2); rope('chute', n, 4.125); const r = Z.ropes[Z.ropes.length - 1]; r.ride = 'chute'; r.ob = []; let s = half() ? 1 : -1; for (let q = 6.5; q < n * 2 - 1.5; q += 3.6) { r.ob.push({ s: q, x: s * R() * 1.5, hit: false }); s = -s; } roof(4.125, 4); };
    // 広告の気球で、大通りを飛び越える
    const balloon = (n) => { if (h() < 6.8) up(); say('気球につかまれ!!', st.k - 2); const to = lim(h()); rope('balloon', n, to); Z.ropes[Z.ropes.length - 1].ride = 'balloon'; roof(to, 4); };
    // 曲芸（js/stunt.js）。旗ざおの大車輪、倒れるはしご、三角跳びと大落下
    const ride = (kind, n, to) => { rope(kind, n, to); const r = Z.ropes[Z.ropes.length - 1]; r.ride = kind; return r; };
    const bars = (n = 8) => { if (h() < 6.8) up(); say('旗ざおに飛びつけ!!', st.k - 2); const to = lim(h()); ride('bar', n, to); roof(to, 3); };
    const ladder = (n = 4) => { say('はしごを使え!!', st.k - 2); const to = h(); ride('ladder', n, to); roof(to, 3); };
    const tower = () => { while (h() < 6.8) roof(h() + S, 3); const y = h(), t = 13.75, k = st.k; say('時計塔だ! 壁をけって登れ!!', k - 2); ride('kick', 3, t).clock = true; for (const s of [-1, 1]) set(k, k + 2, st.m + (s < 0 ? -2 : 1), st.m + (s < 0 ? -1 : 2), t); roof(t, 3, 1, { high: true }); say('飛び降りろ!!', st.k - 2); ride('drop', 5, 4.125); roof(4.125, 4); };
    const mixed = (L) => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } for (const f of L) f(); };
    const id = this.alley = this.way || Deck.pick('alley', Object.keys(ALLEYS));
    if (id === 'tile') { gap(1); turn(1); roof(5.5, 4); gap(1); turn(1); roof(6.875, 4); roof(8.25, 4); if (half()) { gable(6); gap(1); roof(6.875, 3); } else bounce(2); tin(6); gap(1); turn(1); roof(6.875, 4); plank(5); }
    if (id === 'attic') { hop(); attic(half() ? [4, 3] : [3, 4]); if (half()) { ridge(5); attic([2, 3, 3], 1); } else { attic([3, 2, 2], 2); ridge(5); } gap(1); roof(lim(h()), 3); plank(4); }
    if (id === 'ridge') { up(); up(); ridge(7); gap(1); turn(1); roof(h(), 3); mixed([() => { gable(6); gap(1); roof(lim(h() + S), 3); }, () => { ridge(5); gap(1); roof(h(), 3); }]); chute(7); }
    if (id === 'rope') { up(); up(); slide(6); hand(); up(); slide(half() ? 5 : 4); half() ? hop(3) : ladder(); hand(); }
    if (id === 'tin') { tin(6); hop(3); tin(5); attic([3, 3], 1); gap(1); roof(lim(h()), 3); tin(5); hop(3); plank(5); }
    if (id === 'awn') { hop(3); bounce(3); half() ? tin(4) : gable(4); gap(1); roof(lim(h()), 3); bounce(2); }
    if (id === 'chute') { chute(9); half() ? tin(5) : bounce(1); gap(1); roof(6.875, 3); chute(8); }
    if (id === 'balloon') { up(2); balloon(12); half() ? ridge(5) : gable(5); gap(1); roof(lim(h()), 3); half() ? plank(4) : ladder(); half() ? bounce(2) : balloon(10); }
    if (id === 'mix') { hop(3); const L = [() => ridge(6), () => attic([3, 3]), () => { gap(1); roof(lim(h()), 3); half() ? bounce(1) : plank(4); }, () => { gap(1); roof(lim(h()), 3); tin(5); }], q = [() => { gap(1); roof(lim(h()), 3); ladder(); }, () => { gap(1); roof(lim(h()), 3); bars(6); }]; L.splice(Math.floor(R() * 4), 1, q[Math.floor(R() * 2)]); mixed(L); if (st.k < o.k0 + 48) gable(5); gap(1); roof(lim(h()), 3); }
    if (id === 'bar') { hop(3); bars(9); half() ? plank(4) : gable(4); gap(1); roof(lim(h()), 3); bars(7); }
    if (id === 'tower') { hop(3); half() ? ladder() : plank(4); up(); tower(); half() ? tin(4) : bounce(1); gap(1); roof(lim(h()), 3); }
    if (id === 'stunt') { ladder(); half() ? bars(7) : ladder(5); tower(); half() ? bars(6) : bounce(1); }
    if (h() < 6.8 || st.prev.tin || st.prev.slope || st.prev.attic) { if (st.prev.tin || st.prev.slope || st.prev.attic) gap(1); roof(lim(h() + (h() < 6.8 ? S : 0)), 3); }
  },
  // 坂の屋根の、その点での高さ
  pitchAt(p) { const Z = this.roofs; if (!Z || !Z.pitch.size) return null; const [i, k] = this.cellOf(p), b = Z.pitch.get(k * DEPOT.W + i); if (!b) return null; const c = this.at(b.m, b.k0), z0 = c[2] + 1, z1 = this.at(b.m, b.k1)[2] - 1; return b.slope === 'x' ? b.top - Math.abs(p[0] - c[0]) * EAVE.slope : b.top - Math.abs(p[2] - (z0 + z1) / 2) * EAVE.slope; },
  atticAt(p) { const Z = this.roofs; if (!Z) return null; const k = -p[2] / 2; for (const a of Z.attics) if (k >= a.k0 && k <= a.k1 + 1 && Math.abs(p[0] - this.at(a.m, 0)[0]) < a.w * 2 + 3) return a; return null; },
  // 瓦の坂と、屋根裏の家
  tileSlopes(S, R) {
    const Z = this.roofs, M = [0.9, 0, 0], T = [0.34, 0.12, 0.06], WD = [0.15, 0.09, 0.05], quad = (a, b, c, d, n, col, mat = M) => { for (const p of [a, b, c, a, c, d]) S.d.push(...p, ...n, ...col, ...mat); };
    // 坂1枚。t0→t1 は上のふち、b0→b1 は下のふち。丸瓦を並べる
    const plane = (t0, t1, b0, b1, n, o = {}) => {
      const L = V.len(minus(t1, t0)), N = Math.max(1, Math.round(L / 0.42)), mixp = (a, b, u) => a.map((x, i) => lerp(x, b[i], u)); for (let i = 0; i < N; i++) { const u0 = i / N, u1 = (i + 1) / N, um = (i + 0.5) / N; if (o.hole && o.hole(um)) continue; const g = 0.6 + R() * 0.4, c = T.map((x) => x * g), a = mixp(t0, t1, u0), b = mixp(t0, t1, u1), e = mixp(b0, b1, u1), f = mixp(b0, b1, u0); quad(a, b, e, f, n, c); if (o.under) { const q = n.map((x) => -x); quad(...[a, b, e, f].map((p) => plus(p, q, 0.09)), q, WD.map((x) => x * (0.7 + (i % 3) * 0.2))); } const r = 0.055; S.tube(plus(mixp(t0, t1, um), n, -0.02), plus(mixp(b0, b1, um), n, -0.02), r, r, c.map((x) => x * 1.25), M, 6); }
      // 瓦の段
      for (let j = 1; j < 7; j++) S.tube(mixp(t0, b0, j / 7), mixp(t1, b1, j / 7), 0.022, 0.022, T.map((x) => x * 0.5), M, 4);
    };
    for (const b of Z.bits) {
      if (!b.slope) continue; const c = this.at(b.m, b.k0), e = this.at(b.m, b.k1), z0 = c[2] + 1, z1 = e[2] - 1, w = b.w * 2 + 1, s = EAVE.slope, l = Math.hypot(1, s), x = c[0], base = b.slope === 'x' ? b.top - w * s : b.h, col = [0.24, 0.19, 0.13];
      if (b.slope === 'x') { for (const q of [-1, 1]) plane([x, b.top, z0], [x, b.top, z1], [x + q * w, base, z0], [x + q * w, base, z1], [q * s / l, 1 / l, 0]); for (const [z, n] of [[z0, 1], [z1, -1]]) quad([x - w, base, z], [x + w, base, z], [x, b.top, z], [x, b.top, z], [0, 0, n], col); }
      else { const zm = (z0 + z1) / 2; for (const [z, n] of [[z0, 1], [z1, -1]]) plane([x - w, b.top, zm], [x + w, b.top, zm], [x - w, base, z], [x + w, base, z], [0, 1 / l, n * s / l]); for (const q of [-1, 1]) quad([x + q * w, base, z0], [x + q * w, base, z1], [x + q * w, b.top, zm], [x + q * w, b.top, zm], [q, 0, 0], col); }
      // 棟の瓦と、両はしの鬼瓦。足をじゃましない高さ
      const a = b.slope === 'x' ? [x, b.top - 0.05, z0] : [x - w, b.top - 0.05, (z0 + z1) / 2], d = b.slope === 'x' ? [x, b.top - 0.05, z1] : [x + w, b.top - 0.05, (z0 + z1) / 2]; S.tube(a, d, 0.10, 0.10, [0.40, 0.16, 0.08], M, 8); if (b.slope === 'z') for (const p of [a, d]) { S.slab(p[0], p[1] + 0.24, p[2], 0.10, 0.30, 0.26, [0.20, 0.09, 0.06], M); S.slab(p[0], p[1] + 0.6, p[2], 0.07, 0.12, 0.12, [0.26, 0.11, 0.07], M); }
      if (b.slope === 'x') for (const z of [z0 - 0.08, z1 + 0.08]) for (const q of [-1, 1]) S.tube([x, b.top + 0.05, z], [x + q * w * 0.8, b.top - w * 0.8 * s + 0.05, z], 0.035, 0.035, [0.85, 0.55, 0.05], [0.6, 0, 0.35], 6);
    }
    for (const a of Z.attics) {
      const c = this.at(a.m, a.k0), e = this.at(a.m, a.k1), x = c[0], z0 = c[2] + 1, z1 = e[2] - 1, w = a.w * 2 + 1, y = a.h, g = (EAVE.top - EAVE.side) / w, out = w + 2.35, l = Math.hypot(1, g), yo = y + EAVE.top - out * g, H1 = R() * 0.6 + 0.15; let n = 0;
      for (const q of [-1, 1]) { const hs = q < 0 ? H1 : 1 - H1; plane([x, y + EAVE.top + 0.12, z0 + 0.4], [x, y + EAVE.top + 0.12, z1 - 0.4], [x + q * out, yo + 0.12, z0 + 0.4], [x + q * out, yo + 0.12, z1 - 0.4], [q * g / l, 1 / l, 0], { under: true, hole: (u) => Math.abs(u - hs) < 0.05 }); }
      S.tube([x, y + EAVE.top - 0.12, z0], [x, y + EAVE.top - 0.12, z1], 0.13, 0.13, WD, M, 6);
      for (let z = z0 - 0.15; z > z1; z -= 2) { for (const q of [-1, 1]) { S.tube([x, y + EAVE.top - 0.05, z], [x + q * (w + 0.1), y + EAVE.side - 0.05, z], 0.07, 0.07, WD, M, 4); S.slab(x + q * (w - 0.06), y + 1.32, z, 0.08, 1.32, 0.08, WD, M); } if (n++ % 2 === 0) { S.slab(x, y + 3.28, z, w * 0.66, 0.08, 0.09, WD, M); S.slab(x, y + 3.75, z, 0.07, 0.5, 0.07, WD, M); } }
      // 腰の壁の板と、しまわれたままの古い物
      for (const q of [-1, 1]) { for (let z = z0 - 0.25; z > z1; z -= 0.5) S.slab(x + q * (w - 0.015), y + 1, z, 0.02, 1, 0.235, [0.19, 0.12, 0.07].map((v, i, A) => v * (A.g = A.g || 0.7 + R() * 0.5)), M); for (let z = z0 - 2.6; z > z1 + 1; z -= 2 + R() * 2) { const t = R(), X = x + q * (w - 0.30); if (Math.abs(this.over([X, 0, z]) - y) > 0.2) continue; if (t < 0.4) { S.slab(X, y + 0.32, z, 0.26, 0.32, 0.45, [0.22, 0.12, 0.05], M); S.slab(X, y + 0.5, z, 0.27, 0.03, 0.46, [0.08, 0.07, 0.06], M); S.slab(X, y + 0.8, z + 0.1, 0.18, 0.14, 0.24, [0.30, 0.25, 0.16], M); } else if (t < 0.7) S.tower(X, z, [[y, 0.14], [y + 0.25, 0.24], [y + 0.5, 0.20], [y + 0.62, 0.10], [y + 0.68, 0.13]], [0.10, 0.13, 0.17], [0.4, 0, 0], 10); else { S.slab(X, y + 0.55, z, 0.03, 0.55, 0.38, [0.30, 0.22, 0.10], M); S.slab(X - q * 0.03, y + 0.6, z, 0.01, 0.42, 0.30, [0.10, 0.16, 0.18], [0.3, 0, 0]); } } }
      // 入口の破れた壁
      for (const [z, n0] of [[z0 + 0.3, 1], [z1 - 0.3, -1]]) for (let j = 0; j < 14; j++) { const u = -out + 0.4 + j * (out * 2 - 0.8) / 13, d = Math.abs(u), yt = y + EAVE.top - d * g; if (d > w - 0.4) S.slab(x + u, (yt + y) / 2, z, 0.30, (yt - y) / 2, 0.04, [0.20, 0.13, 0.08], M); else S.slab(x + u, yt - 0.28 - R() * 0.25, z, 0.30, 0.30 + R() * 0.2, 0.04, [0.20, 0.13, 0.08], M); }
    }
  },
});
{ const over = Depot.over, ground = Depot.ground, top = Depot.top, topAt = Depot.topAt;
  Depot.over = function (p) { const h = over.call(this, p); if (!this.roofs || h < 2) return h; const s = this.pitchAt(p); return s === null ? h : Math.max(h, s); };
  // 坂の上へ、よじ登ったり降り立ったりした時は、瓦の面まで足を上げる
  Depot.ground = function (p, y) { const m = ground.call(this, p, y), s = this.roofs && this.pitchAt(p); return s !== null && s !== undefined && s !== false && s > m && y > this.h(...this.cellOf(p)) - 0.4 ? s : m; };
  Depot.top = function (k) { const Z = this.roofs, a = Z && Z.attics.find((a) => k >= a.k0 && k <= a.k1); return a ? a.h + 3.4 : top.call(this, k); };
  Depot.topAt = function (p) { if (!this.roofs) return topAt.call(this, p); const a = this.atticAt(p); return a ? a.h + EAVE.top - Math.abs(p[0] - this.at(a.m, 0)[0]) * (EAVE.top - EAVE.side) / (a.w * 2 + 1) : 99; };
}
