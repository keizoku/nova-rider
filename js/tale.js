'use strict';
// 大作戦。8つの章で1本の物語。章の前とあとに、旗艦の艦橋で仲間と話す（Tale）。戦う場面は、これまでのミッションを短くして使う（Game.short）
//   章の順番と会話は CHAPTERS、進みぐあいの記録は Saga。最後の要塞「黒い太陽」は js/op.js
const WHO = { cmd: 'ハルカ司令', kai: 'カイ', pico: 'ピコ', mio: 'ミオ博士', volg: 'ヴォルグ総帥', nina: 'ニナ' };
const CHAPTERS = [
  { id: 'space', title: '封鎖線を破れ', scene: () => Space, wave: 2, say: '敵の編隊を撃ち落とせ。カイたちが左右につく',
    pre: [['cmd', '目を覚ませ、新人。敵の艦隊が、この星の空をふさいだ。'], ['cmd', '町の人たちを逃がす船が出られない。戦闘機で道を開けてくれ。'], ['kai', 'おれはカイ。となりを飛ぶよ。初めての出撃でも、心配いらない！']],
    post: [['kai', 'やったな！ 船はみんな、ぶじに……うわっ、しまった！'], ['pico', 'カイ機、被弾！ 森の星へ落ちていきます！']] },
  { id: 'forest', title: '森に消えた仲間', scene: () => Speeder, wave: 2, say: '追っ手をかわして森を抜け、カイの所へ急げ',
    pre: [['pico', '案内ロボットのピコです。カイさんの救難信号は、巨木の森の奥から出ています。'], ['cmd', '敵のスピーダー部隊も、信号を追っている。先に見つけるんだ。'], ['pico', '空中バイクを降ろします。木にはぶつからないでくださいね！']],
    post: [['kai', '助かった……来てくれると思ってたよ。'], ['kai', '敵の通信機を拾ったんだ。月の基地で、何かとんでもない物を動かす気らしい。']] },
  { id: 'spy', title: '月の大要塞へ忍びこめ', scene: () => Spy, wave: 1, say: 'まず、案内の端末で計画のありかを調べろ',
    pre: [['cmd', '敵の計画は、月の地下に広がる大要塞のどこかにある。発着場の端末で、まず場所を調べるんだ。'], ['cmd', '大きな部隊では気づかれる。きみひとりで行ってもらう。銃は最後の手段だ。'], ['pico', '物かげ、暗がり、ロッカー。隠れてやり過ごせば、だいじょうぶ。たぶん、ですけど。']],
    post: [['pico', 'データを読みます……「黒い太陽」。星の光を吸いつくす、巨大な要塞です！'], ['volg', '見たな、NOVA 隊。ならば教えてやろう。次に消えるのは、おまえたちの太陽だ。'], ['cmd', 'ヴォルグ総帥……！ 急ごう。要塞の設計図が、列車で運ばれている。']] },
  { id: 'rail', title: '列車の中の設計図', scene: () => Rail, wave: 1, say: '屋根を走って先頭へ。「黒い太陽」の設計図を奪え',
    pre: [['cmd', '設計図があれば、「黒い太陽」の弱い所が分かる。積んであるのは、先頭の車両だ。'], ['kai', '最後尾の屋根に降ろすよ。先頭の機関車まで走れ！'], ['pico', '鉄の門が来たら、伏せてください！']],
    post: [['kai', '間に合った……。あの列車、線路の先から落ちていったぞ。'], ['pico', '設計図は手に入りました。でも、暗号です。わたしでは読めません。'], ['cmd', '読めるのは、通信士のニナだけだ。だが、ニナは町で敵につかまっている。']] },
  { id: 'town', title: '町のどこかに', scene: () => Town, wave: 1, say: '町の人になりすまし、ニナのいる牢をさがせ',
    pre: [['cmd', '町には「潜入者に気をつけろ」という通達が出ている。その服では、すぐに見つかる。'], ['kai', '町の人の服と、かばんを用意したよ。おお、似合うじゃないか。'], ['pico', '人の兵隊は、うまく答えればごまかせます。でも、ロボットは顔を覚えています。近づかないで！'], ['cmd', '昼のうちに話を聞いて、牢の場所をつきとめろ。助け出すのは、夜だ。']],
    post: [['nina', '来てくれて、ありがとう。設計図を見せて。……うん、読めるわ。'], ['nina', '「黒い太陽」の弱い所は、中心の炉心。くわしいことは、設計したミオ博士が知っているはず。'], ['pico', 'うわっ、船が撃たれました！ 荒野に不時着します、つかまって！']] },
  { id: 'bird', title: '荒野の騎鳥', scene: () => Strider, wave: 2, say: '鳥を駆って、谷の向こうの通信塔をめざせ',
    pre: [['pico', '船は動きません。通信塔は谷の向こう。歩いたら3日かかります。'], ['kai', '谷の人たちが、鳥を貸してくれるって。……でかいな。乗れるか？'], ['cmd', '……こえるか……谷には敵の機械が……気をつけ……']],
    post: [['cmd', '通信が戻った。ぶじでよかった。'], ['cmd', '朗報だ。ニナが、ミオ博士の居場所をつきとめた。敵から逃げて、氷の星の研究所に隠れている。']] },
  { id: 'sled', title: '雪崩より速く', scene: () => Sled, wave: 2, say: 'ミサイルをそりに積んだ。雪崩より速く、ふもとの格納庫へ',
    pre: [['mio', 'わたしを探していたのは、あなたね。ありがとう。'], ['mio', 'あの要塞は、星を温める機械になるはずだった。ヴォルグが兵器に変えてしまったの。'], ['mio', '止める方法は1つ。この研究所に隠した、炉心を撃ちぬくミサイルよ。……待って、今の音は？'], ['pico', '雪崩です！ 山が全部、落ちてきます！'], ['kai', 'そりに積んで滑り降りろ！ ふもとで待ってる！']],
    post: [['kai', 'ふう……雪はもう、しばらく見たくない。'], ['mio', 'ミサイルは、戦闘機に積んだわ。いつでも飛べる！'], ['cmd', '準備はそろった。全機、発進！ めざすは「黒い太陽」だ。']] },
  { id: 'fort', title: '黒い太陽', scene: () => Fortress, wave: 3, say: '敵の本拠地へ飛び込み、炉心を撃て。これが最後だ',
    pre: [['cmd', '出撃の朝、きみは新人だった。いまは、全員がきみの後ろを飛ぶ。'], ['mio', '赤い目から中へ入って、中心の炉心を撃って。そのあとは、すぐに逃げて！'], ['volg', '来るがいい、NOVA RIDER。おまえの星の、最後の夜だ。'], ['kai', '夜なら終わらせよう。行くぞ！']],
    post: [['volg', 'ばかな……光が……戻って……'], ['pico', '「黒い太陽」、消滅！ 吸われていた光が、星へ帰っていきます！'], ['kai', '見ろよ、朝だ。あんなにきれいな朝、初めて見た。'], ['mio', 'ありがとう。今度こそ、星を温める機械を作るわ。'], ['cmd', 'よくやった。きみはもう、新人ではない。NOVA RIDER だ。']] },
];
const OP = CHAPTERS;

// 物語の記録。{ n: いまの章, top: 進んだいちばん先の章, whole: 第1章から通しているか, harm, clock, kills, score, tries, done: 最後まで終えたか }
LANG.deep(WHO); LANG.deep(CHAPTERS.map((c) => [c, c.pre, c.post]));      // 英語の時は、せりふを先に英語にする
const Saga = {
  d: null,
  get() { if (!this.d) { let s = null; try { s = JSON.parse(store.get('saga', 'null')); } catch {} const k = (v, m = 1e9) => clamp(+v || 0, 0, m); s = s && typeof s === 'object' ? s : {}; const raw = s.v; if (raw !== 2 && raw !== 3) { const to = [0, 1, 2, 3, 4, 5, 6, 6, 7, 7, 7, 7]; s.n = to[s.n | 0] || 0; s.top = to[s.top | 0] || 0; s.v = 2; } if (raw !== 3) for (const q of ['n', 'top']) if (s[q] >= 5) s[q]++;      // 第5章に、町の章が入った
      // 全11章だったころの記録は、新しい章の番号に直す
    this.d = { n: Math.floor(k(s.n, OP.length)), top: Math.max(1, Math.floor(k(s.top, OP.length))), whole: !!s.whole, harm: k(s.harm), clock: k(s.clock), kills: k(s.kills), score: k(s.score), tries: k(s.tries), done: !!s.done, v: 3 }; } return this.d; },
  put(o) { Object.assign(this.get(), o); store.set('saga', JSON.stringify(this.d)); },
  // いまの Game の数字を、この章の記録として残す
  keep() { const G = Game; this.put({ n: G.stage, top: Math.max(this.get().top, G.stage), harm: G.harm, clock: G.clock, kills: G.kills, score: G.score, tries: G.tries }); },
  fresh(n) { this.put({ n, top: Math.max(this.get().top, n), whole: n === 1, harm: 0, clock: 0, kills: 0, score: 0, tries: 0 }); },
  load() { const { harm, clock, kills, score, tries } = this.get(); Object.assign(Game, { harm, clock, kills, score, tries }); },
};

// 話す人の顔
const FACES = (() => {
  const face = (bg, body) => `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="fg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient></defs><rect width="100" height="100" fill="${bg}"/>${body}<rect width="100" height="100" fill="url(#fg)"/></svg>`;
  const eyes = (c = '#2a1a16', y = 50, brow = '#2a1a16', tilt = 0) => [38, 62].map((x, i) => `<ellipse cx="${x}" cy="${y}" rx="5.4" ry="4" fill="#fff"/><circle cx="${x}" cy="${y}" r="3.3" fill="${c}"/><circle cx="${x + 1}" cy="${y - 1.2}" r="1" fill="#fff"/><path d="M${x - 6.5} ${y - 8 + (i ? tilt : 0)}Q${x} ${y - 11} ${x + 6.5} ${y - 8 + (i ? 0 : tilt)}" stroke="${brow}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`).join('');
  const head = (skin, shade) => `<path d="M42 66h16v16H42z" fill="${shade}"/><path d="M27 42C27 24 73 24 73 42C74 60 63 74 50 76C37 74 26 60 27 42Z" fill="${skin}"/><path d="M50 53q3 5 0 7" stroke="${shade}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  return {
    cmd: face('#1b3550', `<path d="M10 100C12 82 32 78 50 78S88 82 90 100Z" fill="#24324a"/><path d="M41 78l9 10 9-10v22H41z" fill="#d8dde6"/><path d="M14 92l14-4M86 92l-14-4" stroke="#f2b04e" stroke-width="3"/><path d="M24 58C18 22 82 22 76 58L72 66 28 66Z" fill="#6d7480"/>${head('#e2b594', '#c08f70')}<path d="M26 44C28 28 44 27 74 42C72 20 28 18 26 44Z" fill="#7d8592"/><path d="M22 33C30 12 70 12 78 33Q50 24 22 33Z" fill="#24324a"/><path d="M22 33Q50 24 78 33L80 38Q50 29 20 38Z" fill="#131c2c"/><circle cx="50" cy="23" r="4" fill="#f2b04e"/>${eyes('#38506a', 51, '#565c66', 1)}<path d="M43 66q7 3 14 0" stroke="#9c5648" stroke-width="2.4" fill="none" stroke-linecap="round"/>`),
    kai: face('#5a3a1e', `<path d="M10 100C12 82 32 78 50 78S88 82 90 100Z" fill="#c8752a"/><path d="M38 78l12 10 12-10 4 6-16 16-16-16z" fill="#eee3d0"/>${head('#c98f63', '#a56f47')}<path d="M24 46C18 16 44 10 54 14C76 12 82 32 76 47C73 40 70 36 66 33C60 38 46 38 38 32C32 36 27 40 24 46Z" fill="#33201a"/><path d="M36 17l-6-7 12 4 4-8 6 8 10-5-3 9z" fill="#33201a"/>${eyes('#5a3014', 50, '#33201a')}<path d="M41 63q9 9 18 0z" fill="#fff" stroke="#83402c" stroke-width="1.8" stroke-linejoin="round"/><path d="M24 48q-2 16 14 21" stroke="#20262e" stroke-width="2.6" fill="none"/><rect x="20" y="42" width="8" height="14" rx="4" fill="#20262e"/><circle cx="39" cy="69" r="3" fill="#20262e"/>`),
    pico: face('#17464c', `<path d="M50 20V9" stroke="#8a98a2" stroke-width="3"/><circle cx="50" cy="8" r="4.5" fill="#ff9d3c"/><path d="M28 100C28 84 38 80 50 80S72 84 72 100Z" fill="#c9d2d6"/><rect x="17" y="21" width="66" height="54" rx="25" fill="#e9eef0"/><rect x="25" y="32" width="50" height="32" rx="15" fill="#0e1f29"/><ellipse cx="39" cy="47" rx="5" ry="7" fill="#6ff0ff"/><ellipse cx="61" cy="47" rx="5" ry="7" fill="#6ff0ff"/><path d="M45 56q5 4 10 0" stroke="#6ff0ff" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="14" cy="48" r="7" fill="#ff9d3c"/><circle cx="86" cy="48" r="7" fill="#ff9d3c"/>`),
    mio: face('#38305c', `<path d="M10 100C12 82 32 78 50 78S88 82 90 100Z" fill="#eef0f4"/><path d="M42 78l8 12 8-12v22H42z" fill="#4f7f78"/><circle cx="60" cy="15" r="11" fill="#5a2f22"/><path d="M23 62C14 18 86 18 77 62L72 70 28 70Z" fill="#4c271c"/>${head('#f0c8a8', '#d29f7e')}<path d="M24 50C16 14 84 12 76 50C70 43 60 38 53 31C46 38 32 43 24 50Z" fill="#5a2f22"/>${eyes('#2f6a4e', 51, '#4c271c')}<g fill="none" stroke="#e8b85a" stroke-width="2"><circle cx="38" cy="51" r="9"/><circle cx="62" cy="51" r="9"/><path d="M47 51h6"/></g><path d="M43 66q7 5 14 0" stroke="#b4584c" stroke-width="2.4" fill="none" stroke-linecap="round"/>`),
    nina: face('#1f4a4a', `<path d="M10 100C12 82 32 78 50 78S88 82 90 100Z" fill="#2f9a94"/><path d="M40 78l10 9 10-9 3 5-13 13-13-13z" fill="#1d5f63"/><path d="M72 30C94 34 92 66 80 84C82 66 78 52 68 44Z" fill="#8a3a1c"/><path d="M24 58C18 16 82 16 76 58L72 64 28 64Z" fill="#93401f"/>${head('#eec3a2', '#cd9674')}<path d="M25 50C18 14 82 12 75 50C70 40 64 36 60 30C50 40 36 40 25 50Z" fill="#a84c25"/>${eyes('#2d5f7a', 51, '#6d2f17')}<path d="M43 65q7 6 14 0" stroke="#b4584c" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M23 48q0 14 13 20" stroke="#20262e" stroke-width="2.4" fill="none"/><rect x="19" y="42" width="8" height="13" rx="4" fill="#f2b04e"/><circle cx="37" cy="68" r="2.6" fill="#20262e"/>`),
    volg: face('#2a0a0c', `<path d="M4 100C8 78 28 72 50 72S92 78 96 100Z" fill="#17090c"/><path d="M50 4C84 6 86 50 78 84L50 96 22 84C14 50 16 6 50 4Z" fill="#241015"/><path d="M50 18C70 20 72 48 67 68L50 84 33 68C28 48 30 20 50 18Z" fill="#070406"/><path d="M50 26L64 40 61 64 50 76 39 64 36 40Z" fill="#5b5f68"/><path d="M50 26V76L39 64 36 40Z" fill="#757a84"/><path d="M38 46l10 5-9 2zM62 46l-10 5 9 2z" fill="#ff3a1e"/><path d="M46 62h8M46 66h8M47 70h6" stroke="#1a1416" stroke-width="1.6"/>`),
  };
})();

// 会話の場面。基地と同じ艦橋で、星図には次の行き先が浮かぶ
const Tale = {
  __proto__: Base, story: true, words: { jump: '', eye: '', arrive: '' }, L: [], i: 0, n: 0, on: false,
  get end() { return Game.told === 'end'; },
  reset() {
    Object.assign(this, { go: -1, zoom: 0, fade: 1, t: 0, i: 0, n: 0, last: null, cheer: 0, near: null, blip: 0, boomT: 0, out: false }); Object.assign(Player, { p: [0, 0, 0], v: [0, 0, 0], yaw: 0, pitch: 0 }); Object.assign(Game, { hp: 100, dead: false, inv: 0 });
    const k = Game.stage - 1, c = OP[k], was = Game.onward && !this.end ? OP[k - 1] : null; this.L = this.end ? c.post : [...(was ? was.post : []), { title: `第${k + 1}章`, name: c.title }, ...c.pre]; this.to(was || c, true); if (this.end) { this.last = { id: 'op' }; this.cheer = 1e9; }
  },
  to(c, now) { this.at = MISSIONS.findIndex((m) => m.id === (c.id === 'fort' ? 'sol' : c.id)); if (now) { this.pos = this.pos0 = this.at; return; } const n = MISSIONS.length; let d = this.at - (this.pos % n + n) % n; if (d > n / 2) d -= n; if (d < -n / 2) d += n; this.pos0 = this.pos + d; },
  get line() { return this.L[this.i]; },
  // 次のせりふへ。まだ出きっていなければ、全部出す
  step() {
    if (this.go >= 0 || this.out || Game.trip > 0.5) return; const l = this.line; if (l && !l.title && this.n < l[1].length) { this.n = l[1].length; this.write(); return; }
    if (this.i + 1 >= this.L.length) { this.leave(); return; } this.i++; this.n = 0; Sound.tone(0.05, 660, 760, 0.05, 'sine'); this.write();
  },
  skip() { if (this.go < 0 && !this.out && Game.trip <= 0.5) this.leave(); },
  leave() { if (this.end) { this.out = true; Game.homeward = true; Game.trip = 1; Sound.whoosh(1); return; } this.to(OP[Game.stage - 1]); this.go = 0; Sound.horn(); Sound.whoosh(1); $('talk').classList.add('go'); lockPointer(); },
  key(c) { if (c === 'KeyM') Sound.toggle(); if (['Enter', 'Space', 'KeyE', 'ArrowRight', 'KeyD'].includes(c)) { if (document.activeElement?.closest?.('#talk')) return; this.step(); } },
  write() {
    const l = this.line; if (!l) return; const t = !!l.title; $('talk').classList.toggle('chapter', t); $('talk').classList.toggle('foe', !t && l[0] === 'volg'); $('tf').hidden = t;
    if (t) { if (this.shown !== l) this.to(OP[Game.stage - 1]); $('tn').textContent = l.title; $('tt').textContent = l.name; } else { if (this.shown !== l) $('tf').innerHTML = FACES[l[0]]; $('tn').textContent = WHO[l[0]]; $('tt').innerHTML = ''; const a = document.createElement('span'), b = document.createElement('i'); a.textContent = l[1].slice(0, this.n); b.textContent = l[1].slice(this.n); $('tt').append(a, b); }
    this.shown = l; $('tx').textContent = this.i + 1 < this.L.length ? '次へ ▶' : this.end ? '基地へ戻る' : '出撃する';
  },
  show() { if (!Game.running) return; const on = Game.scene === this && Game.trip <= 0.5; if ($('talk').hidden === on) { $('talk').hidden = !on; document.body.classList.toggle('atbase', on); if (on) { $('talk').classList.remove('go'); this.shown = null; this.write(); if (document.pointerLockElement) document.exitPointerLock(); } } },
  update(dt) {
    const G = Game; dt = Math.min(dt, 0.1); G.time += dt; this.t += dt; this.fade = Math.max(0, this.fade - dt * 1.6); G.shake = Math.max(0, G.shake - dt); input.jumpPressed = input.dashPressed = false; this.pos = damp(this.pos, this.pos0, 5, dt); this.show(); Sound.update(0, 0); Music.step();
    if (this.end && (this.boomT -= dt) <= 0) { this.boomT = 0.6 + Math.random() * 0.8; Sound.explode(0.08); }
    const l = this.line; if (l && !l.title && G.trip <= 0.5 && this.n < l[1].length) { const was = Math.floor(this.n); this.n = Math.min(l[1].length, this.n + dt * 42); if (!G.effects) this.n = l[1].length; if (Math.floor(this.n) !== was) { this.write(); if ((this.blip -= 1) <= 0) { this.blip = 2; const f = { cmd: 420, kai: 330, pico: 880, mio: 560, volg: 110, nina: 610 }[l[0]]; Sound.tone(0.025, f, f * 1.06, 0.04, l[0] === 'volg' ? 'sawtooth' : 'triangle'); } } }
    if (this.go >= 0 && G.trip <= 0) { this.go += dt; this.zoom = soft(0, 0.9, this.go); if (this.go > 0.95 && this.go < 5) { this.go = 9; $('talk').hidden = true; document.body.classList.remove('atbase'); G.sally(); } }
  },
  init() {
    Touch.tap('tx', () => { document.activeElement?.blur?.(); this.step(); }); Touch.tap('ts', () => { document.activeElement?.blur?.(); this.skip(); }); Touch.tap('tm', () => pause());
    let at = -1e9; const el = $('talk'); el.addEventListener('pointerup', (e) => { if (!e.target.closest('button') && performance.now() - at > 120) { at = performance.now(); this.step(); } });
  },
};
const atBridge = () => Game.scene === Base || Game.scene === Tale;
