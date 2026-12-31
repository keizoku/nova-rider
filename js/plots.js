'use strict';
// 昼の聞き込みの筋書き（js/hearsay.js への追加）。町へ入るたびに、5つの中から選ぶ
//   moon   合言葉を知って酒場へ行けば、おやじが牢の場所と鍵を教えてくれる
//   fake   おやじは、にせ者とすり替わっている。うその場所を教え、そこで兵が待ちぶせる。酔った客の話で気づけば、見やぶれる。本物は港にいる
//   away   おやじは兵に連れていかれた。留守番の人が、連絡役の名前を教えてくれる
//   errand おやじは見張られていて動けない。手紙を届けて、返事をもらってくると、教えてくれる
//   song   合言葉はない。歌が聞こえる方角を2つ聞けば、牢が分かる
//   合言葉を知っている人も、毎回変わる
const PLOTS = ['moon', 'fake', 'away', 'errand', 'song'];
const HOLDERS = { 4: '工場街の、帽子の人', 1: '下町の、洗濯をする人', 6: '寺町の、祈る人', 8: '港の、魚を運ぶ人' };
const PLACES2 = { 2: '下町の荷かつぎ', 3: '工場街の工場の人', 5: '寺町の寺の庭番', 7: '港の船乗り', 9: '通りの屋台の人' };
Object.assign(HINTS, {
  odd: ['おやじさん、けさから、ようすが変なんだ。いつもの酒をたのんでも、通じやしない。'],
  real: ['おやじさんにそっくりな人を、港で見たぜ。船乗りの格好をして、かくれているみたいだった。'],
  sing: ['夜になると、どこかから歌が聞こえるのさ。どっちの方からか、町の人に聞いてごらん。', '歌の話なら、みんな知っているよ。聞こえる方角が分かれば、場所も分かるだろうね。'],
});
const PlotOld = {}; for (const k of ['open', 'crowd', 'maybe', 'notes', 'probe', 'bar', 'unlock', 'pryN']) PlotOld[k] = Quarter[k];
Object.assign(Quarter, {
  want: null,      // 試す時に、筋書きを決める
  open() {
    PlotOld.open.call(this); const c = this.case, R = Math.random, one = (L) => L[R() * L.length | 0], id = c.plot = this.want || Deck.pick('plot', PLOTS), A = c.cast = {}; Deck.mark('plot', id); c.holder = +one(Object.keys(HOLDERS)); c.lie = (c.jail + 1 + (R() * 3 | 0)) % 4;
    if (c.holder !== 4) { A[c.holder] = { ask: 'pass' }; A[4] = { ask: 'not' }; }
    if (id === 'fake') A[10] = { chat: 'odd', tells: 1, ask: 'real' };
    if (id === 'away') { A[11] = { name: '留守番の人', open: 'いらっしゃい。' }; c.to = one([2, 5, 9]); }
    if (id === 'errand') c.to = one([3, 5, 7]);
    if (id === 'song') { for (const i of [0, 6]) A[i] = { ask: 'sing' }; for (const i of [1, 9]) A[i] = { ask: 'ew' }; for (const i of [5, 7]) A[i] = { ask: 'ns' }; A[4] = { ask: 'not' }; A[8] = { ask: 'not' }; }
    // 「あそこは空だ」と言う人ごとに、ちがう建物をわりあてる
    const no = [0, 1, 2, 3].filter((i) => i !== c.jail).sort(() => R() - 0.5), L = TALKERS.map((T, i) => i).filter((i) => ({ ...TALKERS[i], ...A[i] }).ask === 'not').sort(() => R() - 0.5); c.no = {}; L.forEach((i, n) => { c.no[i] = [no[n % 3], n < 3 ? 0 : 1]; });
  },
  crowd(n) { PlotOld.crowd.call(this, n); for (const e of this.folk) if (e.T) e.T = { ...e.T, ...this.case.cast[e.id] }; },
  maybe() { const c = this.case, K = c && c.know, J = c && JAILS[c.jail]; return PlotOld.maybe.call(this).filter((j) => !(K.ew && j.ew !== J.ew) && !(K.ns && j.ns !== J.ns)); },
  notes() {
    const c = this.case, K = c.know, L = PlotOld.notes.call(this), J = JAILS[c.jail]; if (K.exact) return L; if (K.odd && !K.fake) L.push('おやじの様子が変'); if (K.said && !K.fake) L.push(`おやじの話：${JAILS[c.lie].name}`); if (K.fake) L.push('おやじは、にせ者'); if (K.real) L.push(K.fake ? '本物は、港の船乗り' : '港に、おやじに似た人');
    if (K.to) L.push(`連絡役は、${PLACES2[c.to]}`); if (K.letter && !K.reply) L.push(`手紙を、${PLACES2[c.to]}へ`); if (K.reply) L.push('返事を、おやじへ'); if (K.ew && this.maybe().length > 1) L.push(`歌は、${J.ew}から`); if (K.ns && this.maybe().length > 1) L.push(`歌は、${J.ns}の方`); return L;
  },
  probe(e) {
    const T = e.T, c = this.case, m = c.met[e.id], J = JAILS[c.jail]; if (T.timid && !m.chat) { PlotOld.probe.call(this, e); return; } m.ask = 1; const v = T.ask; let text;
    if (v === 'not') { const [j, n] = c.no[e.id]; text = HINTS.not[JAILS[j].id][n]; this.learn('no-' + JAILS[j].id); }
    else if (v === 'pass') { text = FACTS.passSay[c.pass]; this.learn('pass'); this.learn('tavern'); }
    else if (v === 'tavern') { const w = HOLDERS[c.holder]; text = [`そういう話なら、酒場〈三日月〉のおやじさんだ。でも合言葉がいる。${w}が知っているよ。`, `看板に三日月のある酒場へ行ってごらん。合言葉は、${w}に聞くといい。`, `酒場〈三日月〉のおやじは、鍵を持ってるらしいぜ。合言葉なら、${w}だ。`][e.id % 3]; this.learn('tavern'); }
    else if (v === 'ew') { text = `夜になると、${J.ew}の方から、かすかに歌が聞こえるんだ。きれいな声だよ。`; this.learn('ew'); }
    else if (v === 'ns') { text = J.ns === '南' ? '歌が聞こえるのは、駅に近い方だけさ。港や寺町では、聞こえないよ。' : '歌が聞こえるのは、北の門に近い方だけさ。駅のあたりでは、聞こえないよ。'; this.learn('ns'); }
    else { text = HINTS[v][e.id % HINTS[v].length]; this.learn(v === 'sing' ? 'tavern' : v); }
    this.ask3(e, text);
  },
  // 本当の場所と鍵
  truth(N, lead) { const J = JAILS[this.case.jail]; this.learn('exact'); this.learn('key'); this.say(N, `${lead}娘さんは「${J.name}」だ。${J.look}。日が暮れたら、この鍵で開けな。`, [['鍵を受け取る', () => { Game.sfx('牢の鍵を手に入れた!!', 1.4); Sound.heal(); }]]); },
  spot() { const c = this.case; this.learn('fake'); if (c.know.said) this.learn('no-' + JAILS[c.lie].id); },
  // 筋書きで、特別に話せること
  extra(e) {
    const c = this.case, K = c.know, N = e.T.name; if (K.exact || e.T.keeper) return []; if (c.plot === 'fake' && e.id === 7 && K.pass && (K.fake || K.real)) return [['合言葉を言う', () => { this.spot(); this.truth(N, 'しっ。本物のおやじは、わたしだ。店にいるのは、敵の手先さ。'); }]];
    if (c.plot === 'away' && e.id === c.to && K.to && K.pass) return [['合言葉を言う', () => this.truth(N, 'おやじから、たのまれていたんだ。')]]; if (c.plot === 'errand' && e.id === c.to && K.letter && !K.reply) return [['手紙を渡す', () => { this.learn('reply'); this.say(N, 'たしかに受け取った。「船は、夜中に出せる」。おやじに、そう伝えてくれ。', [['酒場へもどる', () => {}]]); }]]; return [];
  },
  bar(e) {
    const c = this.case, K = c.know, N = e.T.name, bye = ['何でもない、と立ち去る', () => {}], id = c.plot; if (K.exact || id === 'moon') { PlotOld.bar.call(this, e); return; }
    const words = (good) => FACTS.pass.map((w, i) => [w, i === c.pass ? good : () => this.say(N, '……さあ、知らないね。飲まないなら、帰ってくれ。', [['出直す', () => {}]]), i === c.pass]), ask = ['連れていかれた娘さんのことを聞く', () => { this.learn('tavern'); this.say(N, 'さあてね。合言葉を知らない客には、水しか出せないよ。', [['出直す', () => {}]]); }];
    if (id === 'fake') {
      const X = JAILS[c.lie], usual = K.odd ? [['いつもの酒をたのむ', () => this.say(N, 'い、いつもの……？ ええと、それは、どれだったかな。', [['（この人は、おやじではない！）', () => { this.spot(); Game.sfx('にせの店主だ!!', 1.5); Sound.tone(0.14, 330, 180, 0.4, 'sawtooth'); }]])]] : [];
      if (K.fake) { this.say(N, 'なんだい、まだ用があるのかい。', [['気づかないふりをして、立ち去る', () => {}]]); return; }
      if (K.said) { this.say(N, `娘さんは「${X.name}」だよ。早く行ってやりな。`, [...usual, ['礼を言って、立ち去る', () => {}]]); return; }
      if (K.pass) { this.say(N, 'ご注文は？ ……ほう、何か言いたそうだな。', [...words(() => { this.learn('said'); this.say(N, `ああ、合言葉だね。よしよし。娘さんは「${X.name}」だ。日が暮れたら、一人で行きな。鍵は開けておくよ。`, [['礼を言って、立ち去る', () => {}]]); }), ...usual]); return; }
      this.say(N, 'いらっしゃい。ご注文は？', [ask, ...usual, bye]); return;
    }
    if (id === 'away') { this.say(N, 'おやじさんなら、けさ、兵隊に連れていかれたよ。私は留守番さ。', [['おやじの伝言はないか、と聞く', () => { this.learn('tavern'); this.learn('to'); this.say(N, `「合言葉は、${PLACES2[c.to]}に言え」だってさ。何のことだろうね。`, [['礼を言って、立ち去る', () => {}]]); }], bye]); return; }
    if (id === 'errand') {
      if (K.reply) { this.truth(N, '船が出せるのか。ありがたい。'); return; } if (K.letter) { this.say(N, `手紙を、${PLACES2[c.to]}へたのむ。返事を聞いてきてくれ。`, [['分かった、と言う', () => {}]]); return; }
      if (K.pass) { this.say(N, 'ご注文は？ ……ほう、何か言いたそうだな。', words(() => { this.learn('letter'); this.say(N, `待っていたよ。だが、わたしは見張られていて動けない。この手紙を、${PLACES2[c.to]}へ届けてくれ。返事が聞けたら、牢の場所を教えよう。`, [['手紙を受け取る', () => Game.sfx('手紙をあずかった', 1.2)]]); })); return; }
      this.say(N, 'いらっしゃい。ご注文は？', [ask, bye]); return;
    }
    // song
    if (K.ew && K.ns) { this.say(N, 'いらっしゃい。ご注文は？', [['歌の聞こえる方角を話す', () => this.truth(N, 'その歌は、まちがいない。')], bye]); return; }
    this.say(N, 'いらっしゃい。ご注文は？', [['連れていかれた娘さんのことを聞く', () => { this.learn('tavern'); this.say(N, '場所は、わたしも知らないんだ。でも、夜になると歌が聞こえる。どっちの方からか、町で聞いてきてくれ。鍵なら、ここにある。', [['さがしてみる、と言う', () => {}]]); }], bye]);
  },
  // うその場所の戸を開けると、待ちぶせ
  unlock(j, quiet) {
    const c = this.case, K = c.know, trap = !quiet && c.plot === 'fake' && K.said && !K.fake && j.id === JAILS[c.lie].id; PlotOld.unlock.call(this, j, quiet); if (!trap) return; this.spot(); const P = Player; Sound.siren(); Game.addShake(0.3); Game.sfx('わなだ!! おやじは、にせ者だ!!', 1.7);
    for (const e of this.foes.filter((e) => e.state !== 'fight').sort((x, y) => V.len(minus(x.p, P.p)) - V.len(minus(y.p, P.p))).slice(0, 3)) this.seek(e, P.p, undefined, 4); this.trapT = this.time;
  },
  pryN() { const c = this.case, j = this.doorNear; return c.plot === 'fake' && c.know.said && j && j.id === JAILS[c.lie].id ? ASK.key : PlotOld.pryN.call(this); },
  // 次にすることの案内
  lead() {
    const c = this.case, K = c.know; if (K.exact) return ''; if (c.plot === 'fake') {
      if (K.fake) return !K.real ? '<b>本物のおやじは、どこに？</b>酒場の酔った客が、何か見たらしい' : K.pass ? '<b>港の船乗りへ</b>その人が、本物のおやじだ。合言葉を言おう' : '<b>港の船乗りが、本物のおやじ</b>まず、合言葉を聞き出そう'; if (K.odd) return '<b>おやじの様子が変だ</b>酒場で、いつもの酒をたのんでみよう';
      if (K.said) return K['no-' + JAILS[c.lie].id] ? '<b>話が食いちがう</b>おやじの言った建物は、からだと聞いた。酒場の客にも聞いてみよう' : `<b>おやじの話では、${JAILS[c.lie].name}</b>日が暮れたら行ってみよう。でも、本当だろうか`; }
    if (c.plot === 'away' && K.to) return K.pass ? `<b>${PLACES2[c.to]}へ</b>合言葉を言おう` : '<b>合言葉を聞き出そう</b>連絡役に伝えれば、牢の場所が分かる'; if (c.plot === 'errand') { if (K.reply) return '<b>酒場〈三日月〉へ</b>おやじに、返事を伝えよう'; if (K.letter) return `<b>${PLACES2[c.to]}へ</b>あずかった手紙を渡そう`; }
    if (c.plot === 'song' && K.ew !== K.ns) return '<b>歌の聞こえる方角</b>あと1人、くわしい人をさがそう'; return '';
  },
});
