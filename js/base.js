'use strict';
// 星図の基地。旗艦の艦橋に浮かぶ立体の星図から、行き先を選んで出撃する。戻ると、評価と階級がつく
//   場面の1つとして動く（Game.scene === Base）。選ぶのは画面の札（#base）、矢印キー、横になぞる操作
//   出撃中は Game.sortie に行き先が入り、クリアすると Game.home() がここへ戻す
const LEVELS = [{ name: '初級', wave: 1 }, { name: '中級', wave: 4 }, { name: '上級', wave: 8 }];
const MISSIONS = [
  { id: 'space', place: '封鎖された航路', say: '敵の編隊が航路をふさいでいる。戦闘機で撃ち落とし、味方の船を通せ。' },
  { id: 'belt', place: '岩の海', say: '味方の艦隊へ、最短の航路で合流する。岩と小さな惑星が散らばる小惑星帯を、戦闘機で通り抜けろ。' },
  { id: 'forest', place: '巨木の星', say: '森の奥に敵のスピーダー部隊がいる。木の間を駆け抜け、追っ手を倒せ。' },
  { id: 'bird', place: '赤い荒野の星', say: '谷の民から、大きな鳥を借りた。敵の機械を撃ち、蹴り、踏みつけろ。' },
  { id: 'spy', place: '敵の月面基地', say: '敵の計画が、奥の端末に眠っている。気配を消して忍びこみ、だれにも気づかれずに持ち帰れ。' },
  { id: 'rail', place: '鉄道の星', say: '兵器を積んだ列車が、町へ向かっている。屋根を走り、機関車を止めろ。' },
  { id: 'sled', place: '氷の惑星', say: '雪山の見張り台から脱出する。そりに乗り、雪崩より速く滑れ。' },
  { id: 'mine', place: '黒い山の星', say: '昔の炭鉱で、調査隊の通信が消えた。闇にひそむ者に気をつけ、トロッコで山の向こうへ抜けろ。' },
  { id: 'town', place: '占領された星', say: '敵軍に支配された町に、通信士のニナが捕まっている。市場の牢から助け出して、町はずれの門へ。そこでカイが、バイクで待っている。' },
  { id: 'city', place: '占領された大都市', say: '敵の双子の塔がそびえる、新都から脱出する。奪ったバイクで大通りを走りぬけ、塔の前に降りる味方の船へ飛び乗れ。' },
  { id: 'fort', place: '敵の要塞', say: '巨大要塞が姿を現した。奥へ飛び込み、炉心にミサイルを撃ち込め。' },
  { id: 'sol', place: '敵の本拠地', say: '記録の中の「黒い太陽」にもう一度挑む。炉心を撃ち、爆発する前に脱出しろ。' },
];
const GRADES = ['', 'C', 'B', 'A', 'S'], RANKS = [[0, '訓練生'], [3, '隊員'], [10, '分隊長'], [22, '小隊長'], [42, '中隊長'], [75, '大隊長'], [120, '司令官'], [180, '伝説のライダー']];

// 記録。{ 'space': [評価, 評価, 評価], … } 評価は 1=C から 4=S
const Log = {
  d: null,
  all() { if (!this.d) { try { this.d = JSON.parse(store.get('log', '{}')) || {}; } catch { this.d = {}; } } return this.d; },
  of(id) { const r = this.all()[id]; return Array.isArray(r) ? [0, 1, 2].map((i) => clamp(r[i] | 0, 0, 4)) : [0, 0, 0]; },
  put(id, lv, g) { const r = this.of(id); r[lv] = Math.max(r[lv], g); this.all()[id] = r; store.set('log', JSON.stringify(this.d)); },
  // 外したステージで取った勲章も、そのまま数える
  points() { return this.of('op')[0] * 6 + [...MISSIONS.map((m) => m.id), 'vine', 'diver', 'turret', 'giant'].reduce((s, id) => s + this.of(id).reduce((q, g, i) => q + g * (i + 1), 0), 0); },
  rank(p = this.points()) { let r = RANKS[0]; for (const x of RANKS) if (p >= x[0]) r = x; return r[1]; },
  next(p = this.points()) { return RANKS.find((x) => x[0] > p) || null; },
};
// 評価。受けた傷の合計で決まる。一度やられていたら B まで
const grade = (hurt, tries, op) => { const k = op ? 4 : 1, g = hurt <= 20 * k ? 4 : hurt <= 55 * k ? 3 : hurt <= 110 * k ? 2 : 1; return tries ? Math.min(2, g) : g; };

const N3 = (x, y, z) => { const h = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); }, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k); let r = 0; for (let n = 0; n < 8; n++) { const a = n & 1, b = n >> 1 & 1, c = n >> 2; r += h(i + a, j + b, k + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); } return r; };
const FBM = (p, s) => { let r = 0, a = 0.5; for (let i = 0; i < 4; i++) { r += a * N3(p[0] * s + 7.3 * i, p[1] * s + 3.1 * i, p[2] * s + 11.7 * i); s *= 2.1; a *= 0.5; } return r / 0.94; };
const mixc = (a, b, k) => a.map((x, i) => lerp(x, b[i], clamp(k, 0, 1)));
// 星図の玉。色は、球の上の場所から決める
const globe = (paint) => () => {
  const S = new Shape(), U = 72, W = 40, at = (i, j) => { const a = i / W * Math.PI, b = j / U * Math.PI * 2; return [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; };
  for (let i = 0; i < W; i++) for (let j = 0; j < U; j++) for (const T of [[[i, j], [i + 1, j], [i + 1, j + 1]], [[i, j], [i + 1, j + 1], [i, j + 1]]]) for (const [a, b] of T) { const p = at(a, b % U), [c, m = [0.85, 0, 0]] = paint(p); S.d.push(...p, ...p, ...c, ...m); } return S;
};
const land = (sea, low, high, cut, cloud = 0.62) => globe((p) => { const h = FBM(p, 2.3), c = FBM([p[0] + 5, p[1] * 1.8, p[2]], 3.1), ice = Math.abs(p[1]) + h * 0.12; let q = h < cut ? mixc(sea, sea.map((x) => x * 1.9), (h - cut + 0.14) * 7) : mixc(low, high, (h - cut) * 5); if (ice > 0.96) q = [0.48, 0.52, 0.56]; return [mixc(q, [0.5, 0.52, 0.55], (c - cloud) * 7), [h < cut ? 0.35 : 0.9, 0, 0]]; });
const BASE_SHAPES = {
  g_forest: land([0.02, 0.07, 0.12], [0.035, 0.12, 0.03], [0.09, 0.17, 0.05], 0.40),
  g_bird: globe((p) => { const h = FBM(p, 2.6), s = FBM([p[0], p[1] * 6, p[2]], 1.7); return [mixc(mixc([0.42, 0.15, 0.06], [0.68, 0.36, 0.15], h * 2 - 0.5), [0.20, 0.07, 0.04], (s - 0.55) * 6)]; }),
  g_spy: globe((p) => { const h = FBM(p, 3.4), k = N3(p[0] * 7, p[1] * 7, p[2] * 7), lamp = N3(p[0] * 24, p[1] * 24, p[2] * 24) > 0.83 && FBM(p, 1.4) > 0.5; return [lamp ? [1, 0.55, 0.9] : mixc([0.16, 0.15, 0.20], [0.42, 0.40, 0.46], h * 1.6 - 0.4).map((x) => x * (0.7 + k * 0.5)), lamp ? [0.6, 0, 1.6] : [0.9, 0, 0]]; }),
  g_rail: globe((p) => { const h = FBM(p, 2.2), a = Math.abs(p[1] * 0.8 + p[0] * 0.5 + (h - 0.5) * 0.25), b = Math.abs(p[2] * 0.9 - p[1] * 0.35 + (h - 0.5) * 0.3), r = Math.min(a, b) < 0.022; return [r ? [1, 0.45, 0.18] : mixc([0.17, 0.07, 0.05], [0.48, 0.24, 0.16], h * 1.8 - 0.5), r ? [0.6, 0, 1.5] : [0.9, 0, 0]]; }),
  g_sled: globe((p) => { const h = FBM(p, 2.5), c = Math.abs(FBM(p, 3.6) - 0.5); return [mixc(mixc([0.17, 0.27, 0.37], [0.42, 0.48, 0.54], h * 2 - 0.4), [0.03, 0.13, 0.24], (0.035 - c) * 40), [0.35, 0, 0]]; }),
  g_town: globe((p) => { const h = FBM(p, 2.6), c = N3(p[0] * 8, p[1] * 8, p[2] * 8), e = N3(p[0] * 26, p[1] * 26, p[2] * 26) > 0.80 && h > 0.45; return [e ? [1.0, 0.62, 0.22] : mixc([0.03, 0.045, 0.085], [0.17, 0.13, 0.10], h * 2.0 - 0.5).map((x) => x * (0.65 + c * 0.6)), e ? [0.6, 0, 1.3] : [0.85, 0, 0]]; }),
  g_city: globe((p) => { const h = FBM(p, 2.4), g = Math.max(N3(p[0] * 30, p[1] * 4, p[2] * 30), N3(p[0] * 4, p[1] * 30, p[2] * 30)) > 0.74 && h > 0.4, c = N3(p[0] * 9, p[1] * 9, p[2] * 9); return [g ? (c > 0.5 ? [1.0, 0.30, 0.55] : [0.4, 0.75, 1.0]) : mixc([0.05, 0.035, 0.09], [0.15, 0.10, 0.17], h * 2 - 0.5).map((x) => x * (0.65 + c * 0.6)), g ? [0.6, 0, 1.4] : [0.8, 0, 0]]; }),
  g_mine: globe((p) => { const h = FBM(p, 3.0), c = N3(p[0] * 9, p[1] * 9, p[2] * 9), e = N3(p[0] * 22, p[1] * 22, p[2] * 22) > 0.86; return [e ? [0.6, 0.9, 0.35] : mixc([0.035, 0.034, 0.038], [0.20, 0.17, 0.14], h * 1.9 - 0.5).map((x) => x * (0.6 + c * 0.7)), e ? [0.6, 0, 1.2] : [0.9, 0, 0]]; }),
  // 艦橋。まん中に星図の台、前は大きな窓
  bridge() {
    const S = new Shape(), ring = (y0, y1, r0, r1, c, m, n = 56) => S.path([[0, y0, 0], [0, y1, 0]], [r0, r1], c, m, n), DARK = [0.03, 0.034, 0.042], PALE = [0.10, 0.105, 0.12]; ring(-0.6, -0.02, 9.6, 9.6, DARK, DULL); ring(-0.02, 0, 9.3, 9.3, [0.030, 0.034, 0.042], [0.36, 0.5, 0]); ring(0, 0.05, 3.5, 3.4, DARK, DULL); ring(0.05, 0.065, 3.3, 3.3, [0.045, 0.05, 0.062], [0.4, 0.4, 0]); ring(0.045, 0.058, 3.42, 3.42, [0.2, 0.7, 1], LAMP(0.55));
    S.path([[0, 0, 0], [0, 0.18, 0], [0, 0.55, 0], [0, 0.78, 0], [0, 0.88, 0]], [1.35, 1.2, 0.95, 1.55, 1.62], PALE, [0.4, 0.5, 0], 40); S.path([[0, 0.88, 0], [0, 0.885, 0]], [1.5, 1.45], [0.03, 0.14, 0.22], LAMP(0.5), 40); S.path([[0, 0.80, 0], [0, 0.83, 0]], [1.64, 1.64], [0.25, 0.8, 1], LAMP(0.8), 40);
    for (let i = 0; i < 11; i++) { const a = Math.PI * (0.5 + (i - 5) / 10 * 1.24), c = Math.cos(a), n = -Math.sin(a), P = [[9.2, 0], [9.5, 1.6], [8.9, 3.8], [7.2, 5.6], [4.6, 6.7]].map(([r, y]) => [c * r, y, n * r]); S.path(P, [0.24, 0.17, 0.14, 0.14, 0.16], PALE, [0.45, 0.4, 0], 8); S.path([[c * 9.1, 0.9, n * 9.1], [c * 9.15, 1.5, n * 9.15]], [0.06, 0.06], [0.3, 0.8, 1], LAMP(0.8), 6); }
    const arc = (r, y, w, c, m, a0 = -0.12, a1 = 1.12) => S.path(Array.from({ length: 49 }, (_, i) => { const a = Math.PI * lerp(a0, a1, i / 48); return [Math.cos(a) * r, y, -Math.sin(a) * r]; }), Array(49).fill(w), c, m, 8); arc(9.2, 0.55, 0.16, PALE, [0.45, 0.4, 0]); arc(9.0, 1.05, 0.06, STEEL, METAL); arc(8.6, 4.4, 0.09, PALE, DULL); arc(4.6, 6.7, 0.28, DARK, DULL); arc(4.55, 6.42, 0.05, [1, 0.8, 0.55], LAMP(0.7));
    for (const s of [-1, 1]) for (const [a, r] of [[0.16, 6.4], [0.36, 7.0]]) { const T = Q.yaw(s * (Math.PI / 2 - a * Math.PI) * -1), from = S.d.length, x = s * Math.cos(a * Math.PI) * r, z = -Math.sin(a * Math.PI) * r; S.box(0, 0.45, 0, 1.0, 0.45, 0.32, DARK, DULL); S.box(0, 0.98, -0.02, 1.02, 0.06, 0.42, PALE, [0.4, 0.4, 0]); S.box(0, 1.28, -0.30, 0.9, 0.26, 0.04, [0.05, 0.06, 0.07], DULL); for (let i = 0; i < 3; i++) S.box(-0.58 + i * 0.58, 1.29, -0.25, 0.25, 0.18, 0.015, i === 1 ? [0.62, 0.34, 0.12] : [0.10, 0.36, 0.52], LAMP(0.75)); for (let i = 0; i < 12; i++) S.box(-0.8 + i * 0.145, 1.05, 0.12 + (i % 3) * 0.09, 0.035, 0.012, 0.025, i % 4 ? [0.3, 0.8, 1] : [1, 0.4, 0.2], LAMP(0.9)); for (let i = from; i < S.d.length; i += 12) { const p = Q.rot(T, S.d.slice(i, i + 3)), n = Q.rot(T, S.d.slice(i + 3, i + 6)); S.d[i] = p[0] + x; S.d[i + 1] = p[1]; S.d[i + 2] = p[2] + z; S.d[i + 3] = n[0]; S.d[i + 4] = n[1]; S.d[i + 5] = n[2]; } }
    return S;
  },
  // 味方の大型艦
  carrier() {
    const S = new Shape(), R = makeRng(12); S.hull([[-34, 0.8, 0.5], [-26, 3.4, 1.6], [-6, 5.2, 2.6], [16, 5.6, 3.0], [27, 4.2, 2.4], [30, 3.4, 1.8]].map(([z, w, h]) => [[w, h * 0.35], [w * 0.62, h], [-w * 0.62, h], [-w, h * 0.35], [-w * 0.8, -h * 0.7], [w * 0.8, -h * 0.7]].map(([x, y]) => [x, y, z])), [0.40, 0.41, 0.42], PAINTED); S.box(0, 4.2, 14, 1.6, 1.7, 3.4, [0.34, 0.35, 0.37], PAINTED); S.box(0, 5.2, 11.2, 1.3, 0.22, 0.8, [1, 0.8, 0.5], LAMP(2)); S.box(0, 2.0, -14, 1.7, 0.4, 7, RED, PAINTED);
    S.both((s) => { S.box(s * 6.8, 0.2, 12, 1.3, 1.1, 10, [0.32, 0.33, 0.35], PAINTED); for (let i = 0; i < 16; i++) S.box(s * (5.3 - (i < 5 ? (5 - i) * 0.35 : 0)), 0.55, -14 + i * 1.8, 0.12, 0.10, 0.3, [1, 0.8, 0.5], LAMP(1.6)); S.loft([[29.4, 0.9, 0.9, 0, s * 2.1], [31, 1.15, 1.15, 0, s * 2.1]], GUNMETAL, METAL, 18); S.loft([[30.9, 0.95, 0.95, 0, s * 2.1], [31.05, 0.95, 0.95, 0, s * 2.1]], [0.3, 0.75, 1], LAMP(1.6), 18); });
    for (let i = 0; i < 40; i++) S.box((R() - 0.5) * 6, 2.5, -4 + R() * 26, 0.15 + R() * 0.5, 0.2 + R() * 0.3, 0.2 + R() * 0.9, [0.28, 0.29, 0.31], PAINTED); return S;
  },
};

const Base = {
  words: { jump: '出撃', eye: '', arrive: '' }, foes: [], quiet: true, ground: true, tense: false, fade: 0, speed: 0, cockpit: false, at: 0, pos: 0, lv: 0, last: null, cheer: 0, go: -1, drawn: null, zoom: 0,
  flip() {},
  get M() { return MISSIONS[this.at]; },
  open(m) { return m.id !== 'sol' || Log.of('op')[0] > 0; },
  reset() { Object.assign(this, { go: -1, zoom: 0, fade: 1, t: 0, near: null }); Object.assign(Player, { p: [0, 0, 0], v: [0, 0, 0], yaw: 0, pitch: 0 }); this.lv = Math.min(this.lv, this.top()); },
  // 選べるいちばん上の難しさ。前の難しさをクリアすると開く
  top(m = this.M) { const r = Log.of(m.id); return r[1] ? 2 : r[0] ? 1 : 0; },
  pick(i, jump) { const n = MISSIONS.length, was = this.at; if (this.go >= 0) return; this.at = (i + n) % n; if (this.at === was && !jump) return; let d = this.at - (this.pos % n + n) % n; if (d > n / 2) d -= n; if (d < -n / 2) d += n; this.pos0 = this.pos + d; this.lv = this.top(); this.last = null; Sound.tone(0.10, 700, 980, 0.07, 'sine'); this.card(); },
  level(i) { if (i < 0 || i > this.top() || this.go >= 0) return; this.lv = i; Sound.tone(0.09, 900, 900, 0.05, 'square'); this.card(); },
  launch() { if (this.go >= 0) return; if (!this.open(this.M)) { Sound.empty(); return; } this.go = 0; this.last = null; this.cheer = 0; Sound.horn(); Sound.whoosh(1); $('base').classList.add('go'); lockPointer(); },
  key(c) {
    if (c === 'KeyM') Sound.toggle(); if (['Enter', 'Space', 'KeyE'].includes(c)) { if (document.activeElement?.closest?.('#base')) return; this.launch(); }
    if (c === 'ArrowLeft' || c === 'KeyA') this.pick(this.at - 1); if (c === 'ArrowRight' || c === 'KeyD') this.pick(this.at + 1); if (c === 'ArrowUp' || c === 'KeyW') this.level(this.lv + 1); if (c === 'ArrowDown' || c === 'KeyS') this.level(this.lv - 1);
  },
  // 任務から戻った。r は { id, lv, g, hurt, time, kills, up（昇進した階級）, opened }
  debrief(r) {
    this.at = MISSIONS.findIndex((m) => m.id === (r.id === 'op' ? 'sol' : r.id)); this.pos = this.pos0 = this.at; this.lv = r.lv; this.last = r; this.cheer = r.id === 'op' ? 16 : r.up ? 5 : 0; this.boomT = 0; Sound.heal(); if (this.cheer) Sound.notes([[523, 0], [659, 0.16], [784, 0.32], [1047, 0.5], [784, 0.74], [1047, 0.9]], 0.13, 0.4, 'triangle');
    if (r.id === 'op') Game.banner('作戦成功!!', '黒い太陽は消え、銀河に朝が来た'); else if (r.up) Game.banner('昇進！', `きょうから「${r.up}」だ`); else Game.banner('任務完了', `${MODES[r.id].name} ・ 評価 ${GRADES[r.g]}`);
  },

  // ---- 画面の札 ----
  card() {
    const m = this.M, r = Log.of(m.id), p = Log.points(), nx = Log.next(p), op = m.id === 'sol', open = this.open(m), L = this.last, set = (id, v) => { $(id).innerHTML = v; }; 
    set('bk', `${Log.rank(p)}<small>勲章 ${p}${nx ? ` ・ あと ${nx[0] - p} で「${nx[1]}」` : ''}</small>`); set('bn', L?.id === 'op' ? '大作戦' : MODES[m.id].name); set('bp', m.place);
    set('bt', !open ? '大作戦を最後までクリアすると、ここに挑めるようになる。大作戦は、メニューから始められる。' : m.say);
    $('br').hidden = !L; $('base').classList.toggle('res', !!L); if (L) set('br', `<b class="g${L.g}">${GRADES[L.g]}</b><span>${L.id === 'op' ? '作戦成功' : '任務完了'}<br>${Math.floor(L.time / 60)}分${String(Math.floor(L.time % 60)).padStart(2, '0')}秒 ・ 撃破 ${L.kills}<br>受けた傷 ${Math.round(L.hurt)}${L.tries ? ` ・ やりなおし ${L.tries}回` : ''}</span>`);
    $('bl').hidden = !open; LEVELS.forEach((x, i) => { const b = $('bl').children[i], shut = i > this.top(); b.innerHTML = `${x.name}<small>${shut ? '🔒' : r[i] ? '評価 ' + GRADES[r[i]] : '未クリア'}</small>`; b.disabled = shut; b.setAttribute('aria-pressed', i === this.lv); });
    $('bo').disabled = !open; $('bo').textContent = !open ? 'まだ出撃できない' : L && L.id !== 'op' ? 'もう一度出撃' : '出撃する'; $('base').style.setProperty('--c', op ? 'var(--alert)' : `var(--${{ space: 'sky', forest: 'moss', bird: 'dune', fort: 'alert' }[m.id] || m.id})`);
  },
  show() { if (!Game.running) return; const on = Game.running && Game.scene === this && Game.trip <= 0.5; if ($('base').hidden === on) { $('base').hidden = !on; document.body.classList.toggle('atbase', on); if (on) { $('base').classList.remove('go'); this.card(); if (document.pointerLockElement) document.exitPointerLock(); } } },
  init() {
    for (const [id, f] of [['bv', () => this.pick(this.at - 1)], ['bx', () => this.pick(this.at + 1)], ['bo', () => this.launch()], ['bm', () => pause()]]) Touch.tap(id, () => { document.activeElement?.blur?.(); f(); });
    $('bl').replaceChildren(...LEVELS.map((_, i) => { const b = document.createElement('button'); b.id = 'bl' + i; return b; })); LEVELS.forEach((_, i) => Touch.tap('bl' + i, () => { document.activeElement?.blur?.(); this.level(i); }));
    let d = null; const el = $('base'); el.addEventListener('pointerdown', (e) => { if (!e.target.closest('button, #brief')) d = { x: e.clientX, x0: e.clientX }; }); el.addEventListener('pointermove', (e) => { if (d && Math.abs(e.clientX - d.x) > 62) { this.pick(this.at - Math.sign(e.clientX - d.x)); d.x = e.clientX; d.moved = true; } });
    el.addEventListener('pointerup', (e) => { if (d && !d.moved && Math.abs(e.clientX - d.x0) < 12) { let best = -1, m = 0.16; const x = e.clientX / innerWidth * 2 - 1, y = 1 - e.clientY / innerHeight * 2; MISSIONS.forEach((_, i) => { const s = Game.toScreen(this.spot(i).p), a = innerWidth / innerHeight; if (s && Math.hypot((s.x - x) * a, s.y - y) < m * (i === this.at ? 1.8 : 1)) { m = Math.hypot((s.x - x) * a, s.y - y); best = i; } }); if (best >= 0) this.pick(best); } d = null; }); el.addEventListener('pointercancel', () => { d = null; });
  },

  // ---- 進める ----
  update(dt) {
    const G = Game; dt = Math.min(dt, 0.1); G.time += dt; this.t += dt; this.fade = Math.max(0, this.fade - dt * 1.6); G.shake = Math.max(0, G.shake - dt); input.jumpPressed = input.dashPressed = false; this.pos = damp(this.pos, this.pos0 ?? this.at, 7, dt); this.show(); Sound.update(0, 0); Music.step();
    if (this.cheer > 0) { this.cheer -= dt; if (this.last?.id === 'op' && (this.boomT -= dt) <= 0) { this.boomT = 0.35 + Math.random() * 0.5; Sound.explode(0.12); } }
    if (this.go >= 0 && G.trip <= 0) { this.go += dt; this.zoom = soft(0, 0.9, this.go); if (this.go > 0.95) { this.go = 9; G.launch(this.M.id, this.lv); } }
  },

  // ---- 描く ----
  spot(i) { const n = MISSIONS.length, a = (i - this.pos) / n * Math.PI * 2, c = Math.cos(a), k = Math.pow(clamp((c - 0.86) / 0.14, 0, 1), 1.2), R = 2.25; return { p: [Math.sin(a) * R * 1.2, 1.82 + 0.18 * k + 0.05 * Math.sin(Game.time * 0.9 + i * 2), c * R - 0.2 + k * 0.35], s: lerp(0.20, 0.50, k), k }; },
  draw() {
    const X = Cosmos, G = Game, t = G.time, dt = clamp(t - (this.drawn ?? t), 0, 0.1); this.drawn = t; if (!Render.gl) return; if (!Base.made) { Base.made = true; for (const k in BASE_SHAPES) X.add(k, BASE_SHAPES[k]()); for (const k of Object.keys(CLIMBERS)) if (!X.mesh[k]) X.add(k, CLIMBERS[k]()); }
    X.begin(); const I = [0, 0, 0, 1], wide = innerWidth / innerHeight, tall = wide < 0.85, low = innerHeight < 520, z = this.zoom, sel = this.spot(this.at), sway = Math.sin(t * 0.23) * 0.12;
    let eye = tall ? [0.1 + sway, 2.75, 8.6] : [0.9 + sway, 2.5, 6.9], to = tall ? [0, this.story ? 0.95 : 0.62, 0] : this.story ? [0.15, 1.28, 0] : [low ? 1.3 : 1.15, 1.72, 0]; eye = eye.map((x, i) => lerp(x, sel.p[i] + [0, 0.05, 0.75][i], z * 0.92)); to = to.map((x, i) => lerp(x, sel.p[i], z));
    const fwd = V.norm(minus(to, eye)), right = V.norm(V.cross(fwd, [0, 1, 0])), up = V.cross(right, fwd), fov = (tall ? 62 : 54) * Math.PI / 180; G.cam = { eye, right, up, fwd, ty: Math.tan(fov / 2), tx: Math.tan(fov / 2) * wide };
    X.put('bridge', [0, 0, 0], I, 1, { r: 20, seed: 101 }); X.blast = { p: [0, 1.9, 0.4], c: [0.35, 0.9, 1.4] };
    // 星図
    for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2; X.light([Math.sin(a) * 2.7, 1.80, Math.cos(a) * 2.25 - 0.2], 0.012, [0.3, 1.1, 1.6], 0, [Math.cos(a) * 0.055, 0, -Math.sin(a) * 0.045]); }
    for (let i = 0; i < 90; i++) { const r = (n) => ((Math.sin(i * 12.9 + n * 78.2) * 43758.5) % 1 + 1) % 1, a = r(1) * 6.28 + t * 0.04 * (1.4 - r(2)), q = 0.25 + r(2) * 1.9; X.light([Math.sin(a) * q * 1.15, 1.75 + (r(3) - 0.5) * 0.5, Math.cos(a) * q - 0.2], 0.012 + r(4) * 0.018, [0.5, 1.2, 1.8].map((x) => x * (0.4 + r(5)))); }
    X.light([0, 1.78, -0.2], 0.9, [0.05, 0.15, 0.24]); X.light([0, 1.35, -0.1], 0.35, [0.05, 0.16, 0.26], 0, [0, 0.5, 0]);
    MISSIONS.forEach((m, i) => this.star(m, i, t));
    { const p = sel.p, r = sel.s * 1.5; if (sel.k > 0.5) { for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283 + t * 0.5; if (i % 10 > 6) continue; X.light([p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2]], 0.014, [3.2, 2.0, 0.7], 0, [-Math.sin(a) * 0.05, Math.cos(a) * 0.05, 0]); } X.light([p[0], (p[1] - sel.s + 0.9) / 2, p[2] * 0.7], 0.05, [0.16, 0.5, 0.75], 0, [0, (p[1] - sel.s - 0.9) / 2, p[2] * 0.3]); } }
    // 人。艦橋の仲間と、主人公
    const party = this.cheer > 0, look = { seed: -1 }, man = (p, yaw, o = {}) => { const q = Q.yaw(yaw), up1 = party && !o.me ? 1 : 0, at = (v) => plus(plus(p, [0, 0.98, 0]), Q.rot(q, v)), w = Math.sin(t * 7 + p[0] * 3), h = up1 ? Math.abs(Math.sin(t * 6 + p[2])) * 0.12 : 0; Swinger.figure(o.kind || 'hero', plus(p, [0, 0.96 + h, 0]), q, { to: X, size: 1 / VINE.size, L: up1 ? at([-0.30, 1.02 + w * 0.05 + h, -0.12]) : at(o.L || [-0.26, 0.02, -0.12]), R: up1 ? at([0.30, 1.04 - w * 0.05 + h, -0.12]) : at(o.R || [0.26, 0.02, -0.12]), legL: [-0.12, -0.88, 0.04], legR: [0.13, -0.88, -0.06], headYaw: o.head || 0, headPitch: up1 ? 0.25 : o.nod || 0 }, look); };
    if (z < 0.6) { const me = tall ? [-1.75, 0.065, 2.9] : [eye[0] - Math.tan(fov / 2) * wide * 0.74 * 4.4, 0.065, 2.5], tap = Math.sin(t * 0.8) * 0.02; man(me, -0.62, { me: true, L: [-0.30, 0.02, -0.10], R: party ? [0.30, 1.0 + Math.sin(t * 7) * 0.04, -0.1] : [0.16, 0.42 + tap, -0.40], nod: 0.06, head: -0.15 }); }
    for (const s of [-1, 1]) for (const [a, r] of [[0.16, 5.6], [0.36, 6.2]]) { const p = [s * Math.cos(a * Math.PI) * r, 0, -Math.sin(a * Math.PI) * r], y = -s * (Math.PI / 2 - a * Math.PI), k = Math.sin(t * 3 + r + s) * 0.03; man(p, party ? y + Math.PI : y, { L: [-0.20, 0.10 + k, -0.42], R: [0.20, 0.10 - k, -0.42], nod: -0.15 }); }
    if (party) for (const [x, zz, y] of [[-1.5, 4.0, -0.2], [2.9, 1.5, 1.0], [-3.3, 0.6, -1.2]]) man([x * (tall ? 0.75 : 1), 0, zz], y);
    // 窓の外。味方の艦隊と、行き交う戦闘機
    for (const [x, y, zz, s, w] of [[-46, 7, -120, 1.1, 0.5], [30, -9, -150, 1.2, 0.42], [92, 22, -240, 1.4, 0.55], [-120, -20, -300, 1.5, 0.45]]) { const p = [x, y + Math.sin(t * 0.2 + x) * 0.8, zz]; X.put('carrier', p, Q.yaw(w), s, { seed: 5 + s, r: 60 }); }
    for (let i = 0; i < 3; i++) { const k = ((t * 0.055 + 0.1) % 1), p = [lerp(-90, 110, k) - i * 5, 4 + i * 3 + k * 9, -62 - i * 9 - k * 40], q = Space.turnTo(-Math.PI / 2 - 0.2, 0.05, 0.25); fighter(p, q, 0.3, 1.2, 2 + i, 0.8); }
    if (this.last?.id === 'op' && this.cheer > 0) for (let i = 0; i < 7; i++) { const k = (t * 0.42 + i * 0.29) % 1, n = Math.floor(t * 0.42 + i * 0.29) + i * 13, r = (m) => ((Math.sin(n * 91.7 + m * 37.3) * 43758.5) % 1 + 1) % 1, c = [(r(1) - 0.5) * 150, 6 + r(2) * 42, -95 - r(3) * 60], col = [[7, 3, 1], [1.2, 4, 7], [6, 1.4, 3], [2, 6, 2.4]][Math.floor(r(4) * 4)], g = 1 - Math.pow(1 - k, 3); if (k < 0.08) X.light(c, 12, col); for (let j = 0; j < 40; j++) { const y = 1 - 2 * (j + 0.5) / 40, u = Math.sqrt(1 - y * y), a = j * 2.4, d = [Math.cos(a) * u, y, Math.sin(a) * u]; X.light([c[0] + d[0] * g * 17, c[1] + d[1] * g * 17 - k * k * 6, c[2] + d[2] * g * 17], 0.25, col.map((x) => x * (1 - k) * (1 - k)), 0, d.map((x) => x * 1.1 * (1 - k))); } }
    X.frame({ p: eye, right, up, fwd, fov, focus: [0, 1, 0], near: 0.08, far: 6500 }, t); this.show(); for (const id of ['danger', 'lock', 'guide']) $(id).hidden = true; for (const el of $('behind').children) el.tagName === 'B' ? el.hidden = true : el.style.display = 'none';
  },
  // 星を1つ描く。暗いのは、まだ開いていない所。上の点は、クリアした難しさ
  star(m, i, t) {
    const X = Cosmos, { p, s, k } = this.spot(i), q = Q.mul([Math.sin(0.18), 0, 0, Math.cos(0.18)], Q.yaw(t * 0.25 + i)), r = Log.of(m.id);
    if (m.id === 'space') { for (let j = 0; j < 3; j++) { const a = t * 0.5 + j * 2.094; fighter(plus(p, [Math.cos(a) * s * 0.62, Math.sin(a * 2 + j) * s * 0.14, Math.sin(a) * s * 0.62]), Space.turnTo(-a - Math.PI, 0.05, -0.5), 1, 0.5, 2 + j, s * 0.085); } }
    else if (m.id === 'belt') { for (let j = 0; j < 9; j++) { const a = j / 9 * 6.283 + t * 0.16, d = 0.72 + (j * 5 % 3) * 0.16; X.put('rock' + j % 4, plus(p, [Math.cos(a) * d * s, Math.sin(a) * 0.28 * s + Math.sin(j * 3) * 0.10 * s, Math.sin(a) * d * s]), Q.yaw(t * 0.4 + j), s * (0.13 + (j * 7 % 5) * 0.03), { rock: true, seed: j, tint: [1.5, 1.4, 1.35], r: s }); } X.put('p_moss', p, q, s * 0.42, { r: s, seed: -1 }); X.put('p_ring', p, Q.mul(Q.yaw(0.5), [Math.sin(0.2), 0, 0, Math.cos(0.2)]), s * 0.42, { r: s, seed: -1 }); }
    else if (m.id === 'fort') { X.put('moon', p, q, s * 0.0092, { r: s, seed: 200, glow: 1.4 }); X.put('orbit', p, Q.mul(Q.yaw(0.5), [Math.sin(0.62), 0, 0, Math.cos(0.62)]), s * 0.0125, { r: s, seed: 101, glow: 0.9 }); }
    else if (m.id === 'sol') { const on = this.open(m) || this.story ? 1 : 0.25; X.put('moon', p, q, s * 0.0092, { r: s, seed: 200, glow: 3 * on }); X.light(p, s * 2.3, [1.0, 0.20, 0.04].map((x) => x * on)); X.light(p, s * 1.35, [1.9, 0.5, 0.1].map((x) => x * on)); }
    else { X.put('g_' + m.id, p, q, s, { r: s * 1.2, seed: -1 }); X.light(plus(p, V.norm(minus(p, G_EYE())), s * 1.1), s * 1.7, [0.05, 0.13, 0.19]); }
    if (!this.story) for (let j = 0; j < 3; j++) X.light([p[0] + (j - 1) * s * 0.34, p[1] + s * 1.28 + 0.03, p[2]], 0.016 + k * 0.014, r[j] ? [5, 3.2, 0.8] : [0.12, 0.2, 0.26]);
  },
};
const G_EYE = () => Game.cam ? Game.cam.eye : [0, 2, 7];
