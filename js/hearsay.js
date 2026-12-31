'use strict';
// 昼に着いて、町の人から話を聞き、ニナのいる牢をさがす場面（町の形と空は js/quarter.js）
//   町の人の姿でいるので、兵は見ただけでは撃たない。走る、屋根に登る、牢の戸のそばをうろつくと怪しまれ、呼び止められて質問される
//   空の見回りロボットと、ロボット兵は顔を覚えている。見られたら、すぐに追われる
//   話は、東か西か、北か南か、酒場の合言葉、町のこと（兵の質問に答えられる）。牢の戸は、日が暮れて見張りが減ってから開けられる
//   助け出して北の門まで行くと、夜の市場からの逃走（Town）へ続く
const ASK = { reach: 2.4, limit: 13, ease: 26, dusk: 19, pace: 1 / 78, clue: 0.36, wait: 1.1, pick: 6.5, key: 1.6, folk: 46, out: 16 };
// 兵の質問に答えるための、今日の町のこと。遊ぶたびに変わる
const FACTS = {
  fes: ['提灯市', '船まつり', '灯ろう流し'], bell: ['10時', '11時', '12時'], pass: ['月は欠けても', '潮は引いても', '火は消えても'],
  fesSay: ['今夜は提灯市だよ。夕方になると、通りの提灯にぜんぶ灯が入るんだ。', '今夜は船まつりさ。港の堀に、かざった船がならぶんだよ。', '今夜は灯ろう流しだよ。堀に、小さな灯りを流すのさ。'],
  bellSay: ['北の門は、夜10時に閉まるよ。それをすぎて歩くと、兵隊がうるさいんだ。', '北の門は、夜11時に閉まるよ。それをすぎて歩くと、兵隊がうるさいんだ。', '北の門は、夜12時に閉まるよ。それをすぎて歩くと、兵隊がうるさいんだ。'],
  passSay: ['酒場〈三日月〉の合言葉かい？ 「月は欠けても」。だれにも言うんじゃないよ。', '酒場〈三日月〉の合言葉かい？ 「潮は引いても」。だれにも言うんじゃないよ。', '酒場〈三日月〉の合言葉かい？ 「火は消えても」。だれにも言うんじゃないよ。'],
};
const HINTS = {
  // 牢ではない建物の話。1つずつ、候補が消えていく
  not: {
    bath: ['あの銭湯の跡かい？ 夜は、子どもたちの隠れ家さ。兵隊なんて来ないよ。', '銭湯の煙突、このごろ煙が出ないだろう。中は、ごみの山だったよ。'], mill: ['古い工場なら、きのう入ったよ。さびた機械があるだけだった。', 'のこぎり屋根の工場は、今にもくずれそうでね。兵隊も近よらないよ。'],
    kura: ['寺の蔵は、古い道具ばかりだ。寺の人が、毎朝あけているよ。', '蔵の鍵は、寺の人が持っている。兵隊は使っていないはずだ。'], dock: ['港の倉庫は、祭りの飾りでいっぱいだ。人を入れる所はないね。', '倉庫の荷物を、けさ運んだばかりさ。中に、だれもいなかったよ。'],
  },
  tavern: ['そういう話なら、酒場〈三日月〉のおやじさんだ。でも合言葉がいる。工場街の、帽子の人が知っているよ。', '看板に三日月のある酒場へ行ってごらん。合言葉は、工場街の帽子の人に聞くといい。', '酒場〈三日月〉のおやじは、鍵を持ってるらしいぜ。合言葉なら、工場街の帽子のやつだ。'],
  dusk: ['牢の見張りは、日が暮れると祭りの見回りに出ていく。戸に近づくなら、夜になってからだ。'], robot: ['空のロボットは、おたずね者の顔を覚えている。来たら、人ごみか、暗がりへ入りな。'],
};
// 町の人。timid の人は、先に世間話をしないと、こわがって話してくれない
const TALKERS = [
  { name: '駅の売り子', skin: 3, zone: 'station', open: 'いらっしゃい。旅の人？ お弁当、まだあるよ。', chat: 'fes', ask: 'tavern' },
  { name: '洗濯をする人', skin: 5, zone: 'down', timid: 1, open: '……なにか、ご用ですか。', chat: 'bell', ask: 'not' },
  { name: '荷かつぎ', skin: 2, zone: 'down', open: 'おっと、ごめんよ。急ぎの荷物なんだ。', chat: 'fes', ask: 'not' },
  { name: '工場の人', skin: 0, zone: 'works', open: '今日はもう、機械が止まっちまってね。', chat: 'dusk', ask: 'not' },
  { name: '帽子の人', skin: 4, zone: 'works', timid: 1, open: 'し、静かに。兵隊に聞かれたらどうするんだ。', chat: 'bell', ask: 'pass' },
  { name: '寺の庭番', skin: 1, zone: 'temple', open: 'お参りかね。ゆっくりしていきなさい。', chat: 'fes', ask: 'not' },
  { name: '祈る人', skin: 5, zone: 'temple', timid: 1, open: '……あの子が、ぶじでありますように。', chat: 'dusk', ask: 'tavern' },
  { name: '船乗り', skin: 4, zone: 'dock', open: 'よう。この堀は、海までつながってるんだぜ。', chat: 'bell', ask: 'tavern' },
  { name: '魚を運ぶ人', skin: 1, zone: 'dock', timid: 1, open: '……見ない顔だね。', chat: 'robot', ask: 'not' },
  { name: '屋台の人', skin: 0, zone: 'main', open: 'さあさあ、焼きたてだよ。ひとつどうだい。', chat: 'robot', ask: 'not' },
  { name: '酔った客', skin: 2, zone: 'tavern', at: [16, 20], open: 'うい……ここの酒はうまいぞ。', chat: 'fes', ask: 'not' },
  { name: '酒場のおやじ', skin: 4, zone: 'tavern', at: [13, 19], keeper: 1, open: 'いらっしゃい。ご注文は？' },
];
const CHATS = { fes: 'fesSay', bell: 'bellSay' };
DRESS.guise = { ...DRESS.hero, J: [0.155, 0.115, 0.075], T: [0.060, 0.062, 0.070], K: [0.045, 0.028, 0.018], B: [0.09, 0.05, 0.025], C: [0.36, 0.29, 0.19], H: [0.030, 0.022, 0.018], seed: 2 };
Body.make(CLIMBERS, 'guise', DRESS.guise, { q: 0.9, top: 'jacket', hair: 'short', shoe: true, glove: false, hat(S) { const C = [0.115, 0.085, 0.055]; S.tower(0, 0.012, [[0.165, 0.113], [0.195, 0.121], [0.225, 0.138], [0.250, 0.132], [0.268, 0.100], [0.274, 0.01]], C, CLOTH, 28); S.tower(0, 0.008, [[0.166, 0.116], [0.186, 0.119]], C.map((x) => x * 0.6), CLOTH, 28); S.loft([[-0.185, 0.030, 0.005, 0.168], [-0.160, 0.068, 0.007, 0.173], [-0.090, 0.092, 0.008, 0.190]], C.map((x) => x * 0.8), CLOTH, 16); } });
{ const torso = CLIMBERS.guiseTorso; CLIMBERS.guiseTorso = () => { const S = torso(), C = [0.17, 0.11, 0.055]; S.path([[-0.17, 0.52, -0.02], [-0.06, 0.40, 0.145], [0.10, 0.18, 0.155], [0.185, 0.05, 0.09]], [0.013, 0.014, 0.014, 0.013], C.map((x) => x * 0.6), HIDE, 8); S.path([[-0.17, 0.52, -0.02], [-0.06, 0.40, -0.135], [0.10, 0.18, -0.140], [0.185, 0.05, -0.05]], [0.013, 0.014, 0.014, 0.013], C.map((x) => x * 0.6), HIDE, 8); S.loft([[-0.09, 0.035, 0.10, -0.04, 0.215], [-0.07, 0.045, 0.115, -0.04, 0.215], [0.11, 0.045, 0.115, -0.04, 0.215], [0.13, 0.035, 0.10, -0.04, 0.215]], C, HIDE, 20, 4); return S; }; }      // ななめがけのかばん
DRESS.guard = { J: [0.085, 0.105, 0.075], T: [0.060, 0.072, 0.055], K: [0.022, 0.018, 0.015], B: [0.10, 0.055, 0.025], S: [0.46, 0.29, 0.205], H: [0.025, 0.02, 0.018], C: [0.13, 0.15, 0.11], seed: 5 };
Body.make(CLIMBERS, 'guard', DRESS.guard, { q: 0.75, top: 'jacket', hair: 'short', pouch: 1, hat(S) { const C = [0.075, 0.092, 0.066]; S.tower(0, 0.004, [[0.168, 0.112], [0.205, 0.116], [0.235, 0.150], [0.262, 0.150], [0.275, 0.120], [0.280, 0.01]], C, CLOTH, 28); S.tower(0, 0.004, [[0.170, 0.115], [0.200, 0.118]], [0.10, 0.02, 0.015], CLOTH, 28); S.loft([[-0.190, 0.030, 0.004, 0.166], [-0.165, 0.070, 0.006, 0.170], [-0.090, 0.095, 0.006, 0.182]], [0.02, 0.02, 0.022], HIDE, 16); S.box(0, 0.226, -0.140, 0.014, 0.016, 0.006, [0.6, 0.42, 0.12], METAL); } });

const TownNow = {}; for (const k of ['begin', 'step', 'update', 'able', 'tumble', 'calm', 'drawTown', 'draw', 'tips', 'ready', 'hud', 'free', 'beat4', 'rouse', 'layout', 'think', 'lurk', 'robots']) TownNow[k] = Town[k];
const Quarter = {
  __proto__: Town, words: { ...Town.words, arrive: '昼の町へまぎれこむ。', unit: 'か所' }, show: false, last: '', hour: 15.5, box2: null, case: null,
  get left() { return this.maybe().length; }, set left(v) {},
  route() { return null; }, get fair() { return 0.5; },

  // ---- 今日の町の決まりごと。倒れてやり直しても、聞いた話は残る ----
  open() {
    const R = Math.random, i = (n) => R() * n | 0, key = Game.mode + Game.stage; let j = i(4); if (j === this.lastJail) j = (j + 1) % 4; this.lastJail = j;
    this.case = { key, seed: R() * 1e6 | 0, jail: j, fes: i(3), bell: i(3), pass: i(3), know: {}, hour: QTR.from, goal: QTR.from, met: {}, opened: [], asked: 0, clues: 0 };
  },
  layout(n) { Depot.buildQuarter(this.case.seed, n); const D = Depot, J = D.quarter.jails[this.case.jail], i = J.i0 + 2, k = J.k0 + 3, p = D.at(i, k); this.time = 0; this.pathOf = null; D.H[k * DEPOT.W + i] = RESCUE.fence; D.cage = { i, k, p, f: [0, 0, 1], yaw: Math.PI, door: plus(p, [0, 0, 1.75]), open: 0 }; for (const id of this.case.opened) this.unlock(D.quarter.jails.find((q) => q.id === id), true); },
  reset(keep) { if (!keep || !this.case) this.open(); const c = this.case; c.goal = c.hour = Math.min(c.hour, 20.4); this.hour = c.hour; Depot.airAt(this.hour); TownNowReset.call(this, keep); this.map = null; $('town').hidden = false; this.board(true); },
  begin() {
    TownNow.begin.call(this); const D = Depot, R = Math.random, n = Game.wave, P = Player; Object.assign(this, { chatT: 0, talk: null, prying: null, pry: 0, found: false, foundT: 0, loiter: 0, dry: P.p.slice(), told2: {}, foes: [], wet: 0, checkT: Game.time + 24, handing: false, waiting: false, rung: false }); P.yaw = 0;
    const far = () => { for (let q = 0; q < 80; q++) { const c = D.spots[R() * D.spots.length | 0], p = D.at(...c); if (Math.hypot(p[0] - P.p[0], p[2] - P.p[2]) > 17) return p; } return D.at(QTR.mid, 30); }, men = 5 + Math.min(3, n >> 1), bots = 2 + (n > 3 ? 1 : 0);
    for (let i = 0; i < men + bots; i++) { const e = this.send(D.rooms[1], 'ward'); e.p = far(); if (i < men) { e.skin = 'guard'; e.plain = true; e.ease = 0; } else e.robo = true; this.stroll(e); } for (const e of this.eyes) { e.p = plus(far(), [0, 6, 0]); e.post = -999; e.goal = null; }
    this.crowd(Touch.on ? 32 : ASK.folk);
  },
  // 町の人を置く。半分は大通りと広場、残りは路地
  crowd(n) {
    const D = Depot, R = Math.random, S = D.spots.filter(([i, k]) => i > 1 && i < DEPOT.W - 2), Z = (z) => S.filter(([i, k]) => D.zoneOf(i, k) === z), main = Z('main'), by = (c) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => D.h(c[0] + a, c[1] + b) > 2); this.folk = [];
    const add = (c, o = {}) => { const p = D.at(...c), e = { p: o.stay ? [p[0], 0, p[2]] : [p[0] + (R() - 0.5) * 1.2, 0, p[2] + (R() - 0.5) * 1.2], c, to: null, from: null, k: R() * FOLK | 0, yaw: R() * 6.28, size: 0.92 + R() * 0.16, sp: 0, want: 0.8 + R() * 0.6, wait: R() < 0.35 ? 4 + R() * 14 : 0, step: R() * 6, off: [(R() - 0.5) * 1.1, (R() - 0.5) * 1.1], s: R() * 9, scare: 0, ...o }; this.folk.push(e); return e; };
    let near = null; for (let i = 0; i < n; i++) { const c = i % 3 === 1 && near ? near : (i % 2 ? main : S)[R() * (i % 2 ? main : S).length | 0]; near = c; add(c, i % 3 === 1 ? { wait: 12 + R() * 30 } : {}); }
    // 呼び止められて、質問されている町の人
    { const L = main.filter((c) => c[1] > 10 && c[1] < 30 && !D.h(c[0], c[1] + 1) && by(c)), c = L[R() * L.length | 0], g = this.foes.find((e) => e.plain); if (c && g) { const p = D.at(...c); add(c, { stay: 1, wait: 1e9, home: p, yaw: 0, k: 2, size: 1, held: g }); g.p = [p[0], 0, p[2] - 1.5]; g.yaw = Math.PI; g.wait = 1e9; } }
    const G = makeRng(this.case.seed + 5), used = []; TALKERS.forEach((T, id) => { let c = T.at; if (!c) { const L = Z(T.zone).filter((c) => (T.zone === 'station' || T.zone === 'main' || by(c)) && c[1] > 3 && c[1] < Depot.L - 3 && !D.quarter.jails.some((j) => Math.abs(j.i0 + 2 - c[0]) < 3 && Math.abs(j.k0 - c[1]) < 4) && used.every((u) => Math.hypot(u[0] - c[0], u[1] - c[1]) > 7)); c = L[G() * L.length | 0] || S[0]; } used.push(c); add(c, { k: T.skin, T, id, stay: 1, wait: 1e9, home: D.at(...c), size: 1, yaw: T.at ? (T.keeper ? -Math.PI / 2 : Math.PI / 2) : Math.PI }); });
  },

  // ---- 分かったことと、まだ残っている建物 ----
  get facts() { const c = this.case; return { fes: FACTS.fes[c.fes], bell: FACTS.bell[c.bell], pass: FACTS.pass[c.pass] }; },
  maybe() { const c = this.case; if (!c) return []; const K = c.know; return JAILS.filter((j, i) => !K['no-' + j.id] && !(K.exact && i !== c.jail) && !(c.opened.includes(j.id) && i !== c.jail)); },
  notes() { const K = this.case.know, F = this.facts, L = []; if (K.exact || this.maybe().length === 1) L.push(`牢は${this.maybe()[0].name}`); else for (const j of JAILS) if (K['no-' + j.id]) L.push(`${j.name}ではない`); if (K.tavern && !K.exact) L.push('酒場〈三日月〉'); if (K.pass && !K.exact) L.push(`合言葉「${F.pass}」`); if (K.fes) L.push(`今夜は${F.fes}`); if (K.bell) L.push(`門は${F.bell}に閉まる`); if (K.key) L.push('牢の鍵'); return L; },
  learn(id) { const c = this.case; if (c.know[id]) return false; c.know[id] = 1; c.clues++; c.goal = Math.max(c.goal, c.hour) + ASK.clue; Game.score += 200; Sound.tone(0.10, 660, 660, 0.12, 'sine'); setTimeout(() => Sound.tone(0.10, 990, 990, 0.22, 'sine'), 120); this.board(true); return true; },

  // ---- 話す ----
  say(name, text, picks, o = {}) {      // picks は [言葉, 選んだ時にすること, 印]
    const T = this.talk = { name, text, picks, t: 0, i: 0, n: 0, ...o }; input.jumpPressed = input.dashPressed = false; keys.clear(); Player.v = [0, 0, 0]; this.speed = 0; const B = $('ask'); B.hidden = false; B.classList.toggle('foe', !!o.foe); $('an').textContent = name; $('at').textContent = text; const L = $('ap'); L.replaceChildren(...picks.map(([w, , mark], i) => { const b = document.createElement('button'), s = document.createElement('small'); s.textContent = i + 1; b.append(s, document.createTextNode(LANG.say(w))); if (mark) b.classList.add('know'); b.addEventListener('click', (e) => { e.stopPropagation(); this.pick(i); }); return b; })); this.light2(); document.body.classList.add('asking'); T.held = performance.now();
  },
  light2() { const T = this.talk; [...$('ap').children].forEach((b, i) => b.classList.toggle('on', !Touch.on && i === T.i)); $('ab').style.transform = T.limit ? '' : 'scaleX(0)'; },
  pick(i) { const T = this.talk; if (!T || performance.now() - T.held < 250 || !T.picks[i]) return; Sound.tone(0.06, 520, 780, 0.07, 'triangle'); this.hush(); T.picks[i][1](); },
  hush() { this.talk = null; $('ask').hidden = true; document.body.classList.remove('asking'); keys.clear(); this.chatT = 0.5; input.jumpPressed = false; },
  key(c) { const T = this.talk; if (!T) return; const n = T.picks.length; if (/^(Digit|Numpad)[1-9]$/.test(c)) this.pick(+c.slice(-1) - 1); else if (['ArrowUp', 'KeyW'].includes(c)) { T.i = (T.i + n - 1) % n; this.light2(); } else if (['ArrowDown', 'KeyS', 'Tab'].includes(c)) { T.i = (T.i + 1) % n; this.light2(); } else if (['Space', 'Enter', 'NumpadEnter', 'KeyE', 'Mouse'].includes(c)) this.pick(T.i); },
  meet(e) {
    const T = e.T, c = this.case, m = c.met[e.id] || (c.met[e.id] = { chat: 0, ask: 0 }); e.yaw = Math.atan2(-(Player.p[0] - e.p[0]), -(Player.p[2] - e.p[2])); if (T.keeper) { this.bar(e); return; }
    if (m.fear > Game.time) { Game.sfx('こわがって、話してくれない', 1.0); this.chatT = 1.5; return; }
    this.ask3(e, T.open);
  },
  ask3(e, text) {
    const T = e.T, c = this.case, m = c.met[e.id], P = []; if (!m.chat) P.push(['世間話をする', () => { m.chat = 1; if (T.chat in CHATS || T.tells) this.learn(T.chat); this.ask3(e, T.chat in CHATS ? FACTS[CHATS[T.chat]][c[T.chat]] : HINTS[T.chat][0]); }]); if (!m.ask) P.push(['連れていかれた娘さんのことを聞く', () => this.probe(e)]); P.push(...this.extra(e)); P.push([m.chat || m.ask ? '礼を言って、立ち去る' : '何でもない、と立ち去る', () => {}]); this.say(T.name, text, P);
  },
  probe(e) {
    const T = e.T, c = this.case, m = c.met[e.id], J = JAILS[c.jail], P = Player.p; if (T.timid && !m.chat) { m.fear = Game.time + 22; Sound.shout(0.5, 0, true); for (const f of this.foes) if (Math.hypot(f.p[0] - P[0], f.p[2] - P[2]) < 15 && f.plain) { f.note = Math.max(f.note, 0.55); this.seek(f, P); } this.say(T.name, 'し、知らないよ！ そんなことを聞かないでくれ！', [['そっと離れる', () => {}]]); this.told2.timid = 1; return; }
    m.ask = 1; const v = T.ask, n = TALKERS.filter((o, i) => o.ask === v && i < e.id).length, no = JAILS.filter((j) => j !== J)[(n + c.seed) % 3], text = v === 'not' ? HINTS.not[no.id][n < 3 ? 0 : 1] : v === 'pass' ? FACTS.passSay[c.pass] : HINTS[v][n % HINTS[v].length]; this.learn(v === 'not' ? 'no-' + no.id : v); if (v === 'pass') this.learn('tavern'); this.ask3(e, text);
  },
  // 酒場のおやじ。合言葉で、牢の場所と鍵を教えてくれる
  bar(e) {
    const c = this.case, K = c.know, J = JAILS[c.jail], N = '酒場のおやじ', bye = ['何でもない、と立ち去る', () => {}]; if (K.exact) { this.say(N, c.hour < ASK.dusk ? '日が暮れるまで待ちな。見張りが祭りに出てから、鍵で開けるんだ。' : '見張りは減ったはずだ。気をつけてな。', [['礼を言って、立ち去る', () => {}]]); return; }
    const tell = () => { this.learn('exact'); this.learn('key'); this.say(N, `……その合言葉を待っていた。娘さんは「${J.name}」だ。${J.look}。日が暮れたら、この鍵で開けな。`, [['鍵を受け取る', () => { Game.sfx('牢の鍵を手に入れた!!', 1.4); Sound.heal(); }]]); };
    if (K.pass) { const all = FACTS.pass.map((w, i) => [w, i === c.pass ? tell : () => this.say(N, '……さあ、知らないね。飲まないなら、帰ってくれ。', [['出直す', () => {}]]), i === c.pass]); this.say(N, FACTS.pass.length ? 'ご注文は？ ……ほう、何か言いたそうだな。' : '', all); return; }
    this.say(N, 'いらっしゃい。ご注文は？', [['連れていかれた娘さんのことを聞く', () => { this.learn('tavern'); this.say(N, 'さあてね。合言葉を知らない客には、水しか出せないよ。', [['出直す', () => {}]]); }], bye]);
  },

  // ---- 兵に呼び止められる ----
  question(e) {
    const c = this.case, F = this.facts, R = Math.random, K = c.know, mix = (L) => L.map((x) => [R(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), ok = () => { for (const o of this.foes) if (Math.hypot(o.p[0] - e.p[0], o.p[2] - e.p[2]) < 12) { o.note = 0; o.ease = ASK.ease; o.hunt = null; } e.wait = 0.8; Game.score += 150; Game.sfx('うまくごまかした', 1.1); Sound.tone(0.08, 620, 930, 0.16, 'sine'); }, bad = () => { e.note = 1; this.seen2 = true; this.rouse(e); }, two = (q, good, B) => ({ q, L: mix([[good, ok, 0], ...B.map((b) => [b, bad, 0])]) });
    const Q = [{ q: '止まれ。今夜は何の日か、言ってみろ。', L: FACTS.fes.map((w, i) => [`${w}の日です`, i === c.fes ? ok : bad, K.fes && i === c.fes]) }, { q: '見ない顔だな。北の門は、夜の何時に閉まる？', L: FACTS.bell.map((w, i) => [`${w}です`, i === c.bell ? ok : bad, K.bell && i === c.bell]) }, two('おい、そこの。どうして、きょろきょろしている？', 'はぐれた連れをさがしていまして', ['牢はどこかと思いまして', '別に。急いでいるので']), two('止まれ。その荷物は何だ？', '市場で買った、夕飯のおかずです', ['人に見せる物ではありません', '……（だまって走りだす）'])];
    this.checkT = Game.time + 55; let i = c.asked++ % 4; if (i === 0 && !K.fes) i = 2; if (i === 1 && !K.bell) i = 3; const q = Q[i]; if (e.wait > 99) e.wait = 0; e.yaw = Math.atan2(-(Player.p[0] - e.p[0]), -(Player.p[2] - e.p[2])); Player.yaw = Math.atan2(-(e.p[0] - Player.p[0]), -(e.p[2] - Player.p[2])); Sound.tone(0.14, 240, 190, 0.22, 'square'); this.say('見回りの兵', q.q, q.L, { foe: true, limit: ASK.limit, late: bad });
  },
  get loud() { return this.hot > 0 || this.raid || this.foes.some((e) => e.state === 'fight'); },
  // 人の兵は、怪しいことをしている時だけ気にする。ロボット兵は、顔を見ればすぐに分かる
  calm(e, dt, l, to, clearV, a, face) {
    if (!e.plain || this.found || this.loud) return TownNow.calm.call(this, e, dt, l, to, clearV, a, face);
    const n0 = e.note, sees = clearV && !this.clear && a < SPY.cone * 1.25 && l < 12, r = TownNow.calm.call(this, e, dt, 9, to, false, a, face); e.ease = Math.max(0, (e.ease || 0) - dt); let k = 0;
    if (sees && !e.ease) { if (this.speed > 5 && l < 9) k += 0.55; if (this.y > 0.9) k += 0.7; if (this.prying) k += 0.9; else if (this.loiter > 3) k += 0.35; if (this.hide) k += 0.22; if (this.stoneUp > 0) k += 0.8; if (k && this.mix) k *= 0.4; if (!k && l < 5.5 && !this.mix && Game.time > this.checkT) k = 0.42; }      // 通達が出ているので、時々、そばの人を呼び止める
    e.note = k ? Math.min(1, n0 + dt * k * lerp(1.3, 0.55, l / 12)) : Math.max(0, n0 - dt * 0.16); if (k) e.alertY = to;
    if (e.note >= 1 && l < 5 && !this.talk) { this.question(e); return [null, 0]; } if (e.note >= 1) { const w = minus(Player.p, e.p), m = Math.hypot(w[0], w[2]) || 1; face(to, 5); if (clearV) return [[w[0] / m, 0, w[2] / m], 2.9]; this.seek(e, Player.p, undefined, 2.5); e.note = 0.6; return [null, 0]; }
    if (e.note > 0.3 && sees) { face(e.alertY ?? to, 3); if (!e.huh2) { e.huh2 = true; Sound.tone(0.10, 480, 720, 0.16, 'triangle'); } return [null, 0]; } if (e.note < 0.1) e.huh2 = false; return r;
  },
  // 変装していると、顔を見分けるのに少し時間がかかる
  robots(dt) { const n0 = this.eyes.map((e) => e.note), k = this.found ? 1 : 0.5 + Math.min(0.4, Game.wave * 0.05), L = this.eyes; TownNow.robots.call(this, dt); L.forEach((e, i) => { if (e.mode === 'patrol' && e.note > n0[i]) e.note = n0[i] + (e.note - n0[i]) * k; }); },
  // 空の見回り。町じゅうを回り、ときどき近くへ来る
  beat4(e) { const P = Player.p, R = Math.random, D = Depot; e.post = -999; let c = null; for (let q = 0; q < 20; q++) { c = D.spots[R() * D.spots.length | 0]; const p = D.at(...c), l = Math.hypot(p[0] - P[0], p[2] - P[2]), far = Math.hypot(p[0] - e.p[0], p[2] - e.p[2]); if (far > 10 && (R() < 0.4 ? l < 24 : l > 14)) break; } e.goal = D.at(...c); e.turnT = 14; },
  many() { return Game.wave > 3 ? 3 : 2; },

  doors(k) { if (!k) { Town.doors.call(this, 0); return; } for (const d of Depot.doors) { d.open = clamp(d.open + (d.lock ? -2.6 : 2.2) * k, 0, 1); Depot.setDoor(d, d.open > 0.45); } },      // 0 は、門の扉を描く時（js/getaway.js）
  // 変装している間は、銃を出さない
  lurk(dt, c) { TownNow.lurk.call(this, dt, c); this.armed = this.loud; },

  // ---- 進む ----
  update(dt) {
    const T = this.talk; if (T) { dt = Math.min(dt, 0.1); T.t += dt; Game.time += dt * 0.25; input.jumpPressed = input.dashPressed = false; Music.step(); this.chatty(dt); if (keys.has('Mouse')) { keys.delete('Mouse'); if (T.t > 0.35 && !Touch.on && document.pointerLockElement) this.pick(T.i); } if (this.talk === T && T.limit) { $('ab').style.transform = `scaleX(${clamp(1 - T.t / T.limit, 0, 1)})`; if (T.t > T.limit) { this.hush(); T.late(); } } return; } $('ap').childElementCount && $('ask').hidden === false && this.hush(); TownNow.update.call(this, dt); if (this.handing) { this.handing = false; this.pass(); }
  },
  chatty(dt) { const T = this.talk; if (T && T.t < Math.min(2.6, T.text.length * 0.05) && (this.blip = (this.blip || 0) - dt) < 0) { this.blip = 0.085; const f = T.foe ? 130 : 210 + (T.name.length * 37 % 90); Sound.tone(0.035, f * (0.9 + Math.random() * 0.3), f * 0.9, 0.06, 'triangle'); } },
  step(dt, c) {
    const P = Player, D = Depot, G = Game, K = this.case; this.stoneUp = Math.max(0, (this.stoneUp || 0) - dt); if (this.tossT > 0) this.stoneUp = 0.8; this.chatT -= dt; TownNow.step.call(this, dt, c); if (!this.loud && !this.found) SPY.see *= 0.78; if (this.talk) return; this.stir(dt);
    for (const e of this.folk) if (e.stay) { if (!e.scare) { const w = minus(e.home, e.p), l = Math.hypot(w[0], w[2]); if (l > 0.12) { e.p[0] += w[0] / l * dt * 1.3; e.p[2] += w[2] / l * dt * 1.3; } } if (!e.held && Math.hypot(P.p[0] - e.p[0], P.p[2] - e.p[2]) < 4.5) e.yaw += clamp(wrap(Math.atan2(-(P.p[0] - e.p[0]), -(P.p[2] - e.p[2])) - e.yaw), -4 * dt, 4 * dt); }
    // 時刻。話を聞くほど、日が傾く
    if (!G.dead) { K.goal += dt * ASK.pace; K.hour = Math.min(22, K.hour + Math.min(Math.max(0, K.goal - K.hour), dt * (this.waiting ? ASK.wait : 0.22))); if (this.waiting && K.hour >= ASK.dusk + 0.03) { this.waiting = false; G.sfx('日が暮れた', 1.3); } } if (this.hour < 18 && K.hour >= 18) G.sfx('日が傾いてきた', 1.1); if (this.hour < ASK.dusk && K.hour >= ASK.dusk && !this.waiting) G.sfx('夜になった。牢の見張りが減った', 1.2); this.hour = K.hour; D.airAt(this.hour);
    // 堀に落ちた
    if (D.over(P.p) === QTR.water && this.y < 0.6) { if (!this.wet) { this.wet = 0.7; Sound.burst(0.5, 1400, 200, 0.6, 'lowpass'); Sound.thud(0.4); this.spark([P.p[0], 0.1, P.p[2]], 14, 4); } } else if (!this.air && D.over(P.p) === 0 && !this.wet) this.dry = P.p.slice(); if (this.wet > 0 && (this.wet -= dt) <= 0) { this.wet = 0; P.p = this.dry.slice(); this.y = 0; P.v = [0, 0, 0]; G.inv = 0; this.hurt(6, this.chest()); this.fade = 1; this.cam = null; G.sfx('ずぶぬれだ', 1); }
    // 牢の戸
    const j = this.doorNear = !this.found && this.y < 0.5 && !this.busy() && D.quarter.jails.find((q) => q.door.lock && Math.hypot(q.out[0] - P.p[0], q.out[2] + 0 - P.p[2]) < 1.7); this.loiter = j ? this.loiter + dt : Math.max(0, this.loiter - dt * 2); const can = j && this.hour >= ASK.dusk && !G.dead && !this.loud; if (this.prying !== (can ? j.id : null)) { this.prying = can ? j.id : null; this.pry = 0; if (can) G.sfx(K.know.key ? '鍵を回す' : '鍵をこじ開ける', 1.1); }
    if (can) { const was = this.pry; this.pry += dt; if (Math.floor(was * 4) !== Math.floor(this.pry * 4)) { Sound.tone(0.06, 1400 + Math.random() * 700, 900, 0.04, 'square'); if (!K.know.key && Math.random() < 0.10) this.lure(P.p, 9); } if (this.pry >= this.pryN()) { this.prying = null; this.pry = 0; this.unlock(j); } }
    if (this.found) { this.foundT += dt; if (!this.rung && this.foundT > ASK.out) { this.rung = true; Sound.siren(); G.sfx('牢がからだと気づかれた!!', 1.5); for (const e of this.foes.filter((e) => e.state !== 'fight').sort((x, y) => V.len(minus(x.p, P.p)) - V.len(minus(y.p, P.p))).slice(0, 3)) this.seek(e, P.p, undefined, 4); if (this.eyes.length < 4) this.due.push(3); } }
    if ((this.boardT = (this.boardT || 0) - dt) < 0) { this.boardT = 0.12; this.board(); }
  },
  pryN() { return this.case.know.key ? ASK.key : ASK.pick; },
  unlock(j, quiet) { const D = Depot, K = this.case; j.door.lock = false; const right = JAILS[K.jail].id === j.id; if (!K.opened.includes(j.id)) K.opened.push(j.id); if (!right && !j.kit) { j.kit = true; D.kits.push({ p: j.mid.slice() }); } if (quiet) return; Sound.clank(); Sound.burst(0.3, 900, 2600, 0.4); if (right) Game.sfx('いた!! ニナだ!!', 1.6); else { Game.sfx('からっぽだ……', 1.2); this.board(true); } },
  free() { TownNow.free.call(this); this.found = true; this.foundT = 0; this.rung = false; this.case.goal = Math.max(this.case.goal, 20.2); this.tip = 0; this.board(true); },
  able() {
    const A = TownNow.able.call(this), P = Player; if (['drop', 'none', 'out'].includes(A[0]) || Game.dead) return A; if (this.waiting) return ['stop', 'やめる'];
    if (!this.loud && this.chatT <= 0 && this.y < 0.5) { let b = null, m = 9; const H = this.dir(P.yaw); for (const e of this.folk) { if (!e.T || e.scare) continue; const w = minus(e.p, P.p), l = Math.hypot(w[0], w[2]), r = e.T.keeper ? 5.2 : ASK.reach; if (l > r || l > m || V.dot(H, [w[0] / l, 0, w[2] / l]) < 0.2) continue; m = l; b = e; } if (b) return ['talk', '話す', b]; }
    if (this.doorNear && this.hour < ASK.dusk && !this.loud) return ['wait', '待つ']; return A;
  },
  tumble(c) { if (Game.dead) return; const [k, , o] = this.able(); if (k === 'talk') { this.meet(o); return; } if (k === 'stop') { this.waiting = false; return; } if (k === 'wait') { this.waiting = true; Game.sfx('物かげで、日暮れを待つ……', 1.1); this.case.goal = Math.max(this.case.goal, ASK.dusk + 0.05); this.loiter = 0; return; } TownNow.tumble.call(this, c); },
  // 北の門。ニナがいっしょなら、夜の市場へ
  goal() {
    if (this.clear || Game.trip > 0 || Game.dead) return; const g = Depot.at(...Depot.goal), P = Player; this.hacking = false; if (Math.hypot(g[0] - P.p[0], g[2] - P.p[2]) > 2.4 || this.y > 0.5) { this.atGate = false; return; } if (!this.freed) { if (!this.atGate) Game.sfx('ニナを置いては行けない', 1.1); this.atGate = true; return; } this.handing = true;
  },
  pass() {
    const G = Game, keep = {}, ghost = !this.spotted, q = Math.max(0, Math.round((420 - this.time) * 5)); for (const k of ['spotted', 'dodged', 'shots', 'silent']) keep[k] = this[k]; G.score += 800 + (ghost ? 1500 : 0) + q; const s = [G.score, G.kills]; this.hush(); this.leaveTown(); Town.led = true; Town.cockpit = this.cockpit; G.scene = Town; G.locked = null; G._guide = ''; Town.reset(true); Object.assign(Town, keep); [G.score, G.kills] = s; G.heal(30); G.inv = 1.5; Town.fade = 1; labels(); G.banner('夜の市場', ghost ? 'だれにも気づかれずに助け出した！ +1500' : '人ごみをぬけて、屋根づたいに町の外へ'); Sound.siren();
  },
  leaveTown() { this.case = null; $('town').hidden = true; if (Sound.ctx) Sound.crowd(0); },

  // ---- 見せる ----
  drawTown(t, spots, eye) {
    const D = Depot, X = Cosmos, P = Player, C = D.cage, N = this.nina, G = this.case; HostOld.drawTown.call(this, t, spots, eye); for (let i = 0; i < FOLK; i++) if (!X.mesh['folk' + i]) X.add('folk' + i, SHAPES['folk' + i]()); if (!X.mesh.folkLeg) X.add('folkLeg', SHAPES.folkLeg()); const F = Game.cam.fwd;
    for (const e of this.folk) {
      const w = minus(e.p, eye), l = Math.hypot(w[0], w[2]); if (l > 44 || w[0] * F[0] + w[2] * F[2] < -2) continue; const z = e.size, go = clamp((e.v || 0) / 1.2, 0, 1), run = e.scare > 0 ? 1 : 0, a = e.step, g = Q.yaw(e.yaw), bob = Math.abs(Math.sin(a)) * 0.035 * go; D.put('folk' + e.k, plus(e.p, [0, bob, 0]), Q.mul(g, Space.turnTo(0, -0.07 * run * go, Math.sin(t * 0.7 + e.s) * 0.01)), z);
      for (const s of [-1, 1]) { const ph = a + (s > 0 ? Math.PI : 0), f = Math.sin(ph), up = Math.max(0, Math.cos(ph)), tilt = f * (0.42 + run * 0.35) * go; D.put('folkLeg', plus(e.p, Q.rot(g, [s * 0.085 * z, up * (0.07 + run * 0.10) * go, -f * (0.17 + run * 0.14) * go * z])), Space.turnTo(e.yaw, -tilt * 0.5, 0), z); }
      if (e.T && l < 26 && !this.loud) { const m = G.met[e.id] || {}, done = e.T.keeper ? G.know.exact  : m.chat && m.ask && !this.extra(e).length, y = 2.12 * z + (e.k === 3 ? 0.25 : e.k === 0 ? 0.1 : 0) + Math.sin(t * 2 + e.s) * 0.03, r = Game.cam.right, c = done ? [0.25, 0.28, 0.3] : [3.4, 1.9, 0.35]; for (const q of [-1, 0, 1]) X.light(plus(plus(e.p, [0, y, 0]), r, q * 0.11), 0.048, c); }
    }
    for (const l of D.lanterns) if (D.air.lamp > 0.05 && Math.hypot(l[0] - eye[0], l[2] - eye[2]) < 50) X.light(plus(l, [l[0] > 0 ? -0.34 : 0.34, 2.68, 0]), 0.9, [0.32, 0.10, 0.02].map((v) => v * D.air.lamp));
    if (this.found) { const g = D.gate, k = 0.6 + 0.4 * Math.sin(t * 4); X.light([g[0], 7, g[2] + 1.05], 0.12, [0.1, 1.2 * k, 0.5 * k], 0, [0, 7, 0]); }
    if (C && N) { const g = Q.yaw(C.yaw), side = Q.rot(g, [-0.92, 0, -0.92]); if (V.len(minus(C.p, eye)) < 26) { D.put('cageBox', C.p, g, 1); D.put('cageDoor', plus(C.p, side), Q.yaw(C.yaw + smooth(0, 1, C.open) * 2.0), 1); } if (V.len(minus(N.p, eye)) < 45) this.ninaFig(N, t); }
  },
  draw() { if (this.fade > 0) this.fade = Math.max(0, this.fade - 0.03); Spy.draw.call(this); },
  // 左上の、時計と町の地図と手がかり
  board(all) {
    const c = this.case; if (!c) return; const h = Math.floor(c.hour), m = Math.floor((c.hour - h) * 6) * 10, key = h + ':' + (m || '00'); if (this.clockWas !== key) { this.clockWas = key; $('tc').textContent = key; } if (all) { const L = this.notes(); $('tl').replaceChildren(...L.map((x) => { const i = document.createElement('i'); i.textContent = x; return i; })); }
    const D = Depot, W = DEPOT.W, L = D.L, V2 = $('tmap'), g = V2.getContext('2d'), s = 4, A = D.air; if (!D.quarter) return; if (!this.map || this.map.seed !== D.seed) { const b = document.createElement('canvas'); b.width = W * s; b.height = L * s; const q = b.getContext('2d'); q.fillStyle = '#2b3442'; q.fillRect(0, 0, b.width, b.height); for (let k = 0; k < L; k++) for (let i = 0; i < W; i++) { const v = D.H[k * W + i], id = k * W + i; if (D.indoor.has(id)) q.fillStyle = '#8d97a6'; else if (v === QTR.water) q.fillStyle = '#2f6d8c'; else if (v > 2) q.fillStyle = '#8d97a6'; else continue; q.fillRect(i * s, (L - 1 - k) * s, s, s); } b.seed = D.seed; this.map = b; V2.width = b.width; V2.height = b.height; }
    g.drawImage(this.map, 0, 0); const at = (p) => [(p[0] - D.x0) / 2 * s, (L + p[2] / 2) * s], may = this.maybe(); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const j of D.quarter.jails) { const [x, y] = at(j.mid), on = may.some((q) => q.id === j.id), sure = on && may.length === 1; g.fillStyle = on ? sure ? '#ffb347' : '#f2d08a' : '#39434f'; g.fillRect(x - 10, y - 10, 20, 20); if (on) { g.fillStyle = '#1a2230'; g.font = '900 17px sans-serif'; g.fillText(sure ? '!' : '?', x, y + 1); } }
    if (c.know.tavern) { const [x, y] = at(D.at(15, 19)); g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = '#5b6472'; g.beginPath(); g.arc(x + 4, y - 2, 7.5, 0, 7); g.fill(); } for (const e of this.folk) if (e.T && !e.T.at) { const q = c.met[e.id]; if (q && q.ask && q.chat && !this.extra(e).length) continue; if (!q && Math.hypot(e.p[0] - Player.p[0], e.p[2] - Player.p[2]) > 26) continue; const [x, y] = at(e.p); g.fillStyle = '#ffb347'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
    { const [x, y] = at(D.gate); g.fillStyle = this.found ? '#6fe3a5' : '#4d7564'; g.fillRect(x - 8, y - 1, 16, 7); } { const [x, y] = at(Player.p), a = -Player.yaw; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#fff'; g.strokeStyle = '#101826'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.5); g.lineTo(-6.5, 7); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  },
  hud() { TownNow.hud.call(this); const v = $('veil'); if (this.freed) { const g = Depot.gate; $('left').innerHTML = `門まで<b>${Math.round(Math.hypot(g[0] - Player.p[0], g[2] - Player.p[2]))}</b>m`; Game._left = null; } else if (!this.loud && !this.box) { const n = Math.max(0, ...this.foes.filter((e) => e.plain).map((e) => e.note)); if (n < 0.25 && this.vk === '見えやすい') { v.innerHTML = '気配<b>町の人</b>'; v.className = 'ok'; this.vk = '見えやすい'; v._t = 1; } } },
  ready() { return this.prying ? this.pry / this.pryN() : TownNow.ready.call(this); },
  tips() {
    const T = Touch.on, K = this.case, C = Depot.cage, P = Player; if (!K || this.talk) return ''; const near = (e, r) => Math.hypot(e.p[0] - P.p[0], e.p[2] - P.p[2]) < r, may = this.maybe(), j = this.doorNear;
    if (this.loud) return HostOld.tips.call(this); if (this.waiting) return '<b>日暮れを待っている</b>見張りがいなくなるまで'; if (this.picking && !this.freed) return '<b>鍵を開けている</b>そばを離れるな'; if (this.prying) return K.know.key ? '<b>鍵を回している</b>だれも見ていないか？' : '<b>こじ開けている</b>時間がかかる。見られるな';
    if (this.freed) return this.foundT < 7 ? '<b>ニナ</b>ありがとう！ 北の門から出られるわ。ついていくね' : '<b>北の門へ急げ</b>もう、変装は通じない'; const g = this.foes.find((e) => e.plain && e.note > 0.25 && near(e, 13)); if (g) return this.y > 0.9 ? '<b>怪しまれている！</b>町の人は、屋根に登らない' : this.speed > 5 ? '<b>怪しまれている！</b>歩け' : this.loiter > 2 ? '<b>怪しまれている！</b>牢の戸から離れろ' : '<b>怪しまれている！</b>何げなく歩いて、離れろ';
    if (this.eyes.some((e) => near(e, 15) && e.mode === 'patrol')) return '<b>見回りロボット</b>顔を見られると、すぐに追われる。光の輪をよけて、人ごみか、建物のかげへ'; if (this.foes.some((e) => e.robo && near(e, 13))) return '<b>ロボット兵</b>顔を覚えている。床の光る線の中へ入るな';
    if (this.folk.some((e) => e.held && near(e, 7) && e.held.wait > 99)) return '<b>検問</b>「潜入者がいる」と通達が出ている。質問されたら、町の人らしく答えろ';
    if (this.can?.[0] === 'talk') return `<b>${this.can[2].T.name}</b>${T ? '「話す」' : 'スペース'}で話しかける`; if (j && this.hour < ASK.dusk) return `<b>${j.name}</b>昼は中に見張りがいる。${T ? '「待つ」' : 'スペース'}で日暮れを待てる`;
    if (Math.hypot(C.p[0] - P.p[0], C.p[2] - P.p[2]) < 7 && K.opened.includes(JAILS[K.jail].id)) return '<b>ニナがいる！</b>牢に近づけば、鍵を開けられる'; if (may.length === 1) return this.hour < ASK.dusk ? `<b>牢は${may[0].name}</b>地図の「!」。戸を開けるのは、日が暮れてから` : `<b>牢は${may[0].name}</b>地図の「!」へ。戸に近づけば、鍵を開けられる`;
    if (this.told2.timid && !this.told2.t1) { this.told2.t1 = this.tip; } if (this.told2.t1 && this.tip - this.told2.t1 < 9) return '<b>おびえている人には</b>まず世間話をして、安心させる'; { const w = this.lead(); if (w) return w; } if (K.know.pass && !K.know.exact) return '<b>酒場〈三日月〉へ</b>地図の三日月の印。おやじに合言葉を言おう';
    const s = this.tip; return s < 9 ? (T ? '<b>町の人になりすませ</b>左のスティックで歩き、右側をなぞって見回す' : '<b>町の人になりすませ</b>↑↓ で歩き、←→ かマウスで見回す') : s < 18 ? '<b>話を聞こう</b>頭の上に「…」の出ている人が、何か知っている' : s < 26 ? '<b>地図の「?」</b>牢になりそうな建物は4つ。話を聞いて、しぼりこめ' : s < 34 ? '<b>兵の前では、走るな</b>走る、登る、うろつくと怪しまれ、質問される' : s < 41 ? '<b>聞いた話は、左上に残る</b>兵の質問には、町の話で答えられる' : '';
  },
};
const TownNowReset = Town.reset || Spy.reset;

// ---- 夜の市場へのつなぎ。牢はもう空なので、助け出したあとから始まる ----
City.guise = 'guise'; Object.defineProperty(Town, 'guise', { get() { return this.led ? 'guise' : 'hero'; } }); Object.defineProperty(Quarter, 'guise', { value: 'guise' });      // 助けたあとも、町の人の服のまま逃げる
{ const begin = Town.begin; Object.assign(Town, {
  led: false,
  begin() {
    if (this !== Town || !this.led) { begin.call(this); return; } const show = this.show; this.show = false; begin.call(this); this.show = show; const C = Depot.cage, N = this.nina, P = Player; if (!C) return; C.off = true; C.open = 1; Depot.clearCell(C.i, C.k); P.p = plus(C.door, C.f, 1.2); P.p[1] = 0; Depot.slide(P.p); P.yaw = 0; this.yaw = 0; this.cam = null; this.freed = true; this.freedT = 2.4; this.lower(); N.p = [C.p[0], 0, C.p[2]]; N.trail = [{ p: N.p.slice(), n: 0, k: '' }]; N.L = N.n = 0; N.k = ''; this.mark4([P.p[0], 0, P.p[2]], ''); this.tip = 40;
    for (const e of this.foes) if (Math.hypot(e.p[0] - P.p[0], e.p[2] - P.p[2]) < 13) { const S = Depot.spots.filter((c) => { const p = Depot.at(...c); return Math.hypot(p[0] - P.p[0], p[2] - P.p[2]) > 18; }); e.p = Depot.at(...S[Math.random() * S.length | 0]); this.stroll(e); }
  },
});
}
document.addEventListener('keydown', (e) => { const S = Game.scene; if (S !== Quarter || !Quarter.talk || !Game.running || e.metaKey || e.code === 'Escape') return; if (!/^(Digit|Numpad)[1-9]$|^Arrow|^Key[WSE]$|^Space$|^Enter$|^NumpadEnter$|^Tab$/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) Quarter.key(e.code); }, true);
