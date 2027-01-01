'use strict';
// 町の人の顔ぶれと、物語を増やす（js/plots.js への追加）
//   顔ぶれ：場所ごとに3人ずついて、町へ入るたびに入れ替わる。世間話も、一人ずつちがう
//   child 迷子をさがす / trade 品物を順に取りかえる / son 牢の番をしている、町の出の兵 / rat 食いちがう3人の話と密告者 / scrap ニナの紙きれから考える / omen 占い師のなぞなぞ
const CAST = [
  [{ name: '駅の売り子', w: '駅の売り子', skin: 3, open: 'いらっしゃい。旅の人？ お弁当、まだあるよ。', line: '兵隊が来てから、汽車はめっきり減ってね。お弁当も、半分しか売れないんだ。' },
   { name: '新聞売り', w: '駅の新聞売り', skin: 2, open: '夕刊だよ。……といっても、書いてあるのは兵隊の自慢話ばかりさ。', line: '本当のことを書いた記者は、みんな町を出ていったよ。今の新聞は、魚を包むのにちょうどいい。' },
   { name: '荷物をあずかる人', w: '駅の、荷物をあずかる人', skin: 1, open: 'お荷物ですか。一日なら、おあずかりしますよ。', line: 'この棚の赤いかばん、もう三年も取りに来ないんです。でも、捨てる気にはなれなくてね。' }],
  [{ name: '洗濯をする人', w: '下町の、洗濯をする人', skin: 5, timid: 1, open: '……なにか、ご用ですか。', line: '軍服ばかり洗わされるの。どれだけこすっても、火薬のにおいが取れないのよ。' },
   { name: '縫い物をする人', w: '下町の、縫い物をする人', skin: 3, timid: 1, open: '……ごめんなさいね、手がはなせなくて。', line: '祭りの着物をなおしているの。うちの母も、その母も、同じ糸で縫ってきたのよ。' },
   { name: '井戸ばたの人', w: '下町の、井戸ばたの人', skin: 1, timid: 1, open: '……水を、くみに来ただけです。', line: 'この井戸は、日でりの年にも、かれなかったんです。町でいちばん、えらいのは井戸ですよ。' }],
  [{ name: '荷かつぎ', w: '下町の荷かつぎ', skin: 2, open: 'おっと、ごめんよ。急ぎの荷物なんだ。', line: 'この町の坂は、ぜんぶ足がおぼえてる。目をつぶったって、港まで行けるよ。' },
   { name: '桶屋', w: '下町の桶屋', skin: 0, timid: 0, open: 'らっしゃい。水のもれない桶なら、うちだよ。', line: 'いい桶は、くぎを使わないのさ。板と板が、たがいに支えあうんだ。人も同じだね。' },
   { name: '豆腐売り', w: '下町の豆腐売り', skin: 4, open: 'とうふー、とうふ。朝のうちに、だいたい売れちまったけどね。', line: 'けさ、屋根の上のねこに、油あげを一枚やられたよ。逃げ足の速いこと、速いこと。' }],
  [{ name: '工場の人', w: '工場街の工場の人', skin: 0, open: '今日はもう、機械が止まっちまってね。', line: '前は、なべを作っていたんだ。今は、何の部品か教えてもらえない物を作っている。' },
   { name: 'かじ屋', w: '工場街のかじ屋', skin: 2, open: '火のそばは熱いぞ。はなれてな。', line: '剣を打てと言われたが、ことわった。おれが打つのは、包丁と、くわだけだ。' },
   { name: '油売り', w: '工場街の油売り', skin: 1, open: '灯りの油は、いらんかね。', line: '夜まで灯りのついている家がへったよ。みんな、早く戸を閉めちまうんだ。' }],
  [{ name: '帽子の人', w: '工場街の、帽子の人', skin: 4, timid: 1, open: 'し、静かに。兵隊に聞かれたらどうするんだ。', line: 'この帽子は、父のなんだ。かぶっていると、少しだけ強くなれる気がする。' },
   { name: '夜勤あけの人', w: '工場街の、夜勤あけの人', skin: 0, timid: 1, open: '……すみません、ねむくて。なんでしょう。', line: '夜どおし働くと、朝日が目にしみるんです。でも、あの赤い空だけは好きだなあ。' },
   { name: '時計なおし', w: '工場街の時計なおし', skin: 2, timid: 1, open: '……時計なら見ますが。ほかの話は、ちょっと。', line: '止まった時計も、中はまだ生きているんです。ねじを一つ回せば、また動きだします。' }],
  [{ name: '寺の庭番', w: '寺町の寺の庭番', skin: 1, open: 'お参りかね。ゆっくりしていきなさい。', line: 'この松は、三百年もここに立っている。兵隊が来ようと、去ろうと、知らん顔さ。' },
   { name: '絵かき', w: '寺町の絵かき', skin: 4, open: '動かないで！ ……いや、失礼。今の光がきれいでね。', line: '同じ門を、百枚かいたよ。一枚も、同じ絵にはならないのさ。' },
   { name: 'お茶屋の人', w: '寺町の、お茶屋の人', skin: 3, open: 'お茶はいかが。ひと休みしていってくださいな。', line: 'お茶の葉は、あわてて湯をそそぐと、へそを曲げるんですよ。待つのも、味のうちです。' }],
  [{ name: '祈る人', w: '寺町の、祈る人', skin: 5, timid: 1, open: '……あの子が、ぶじでありますように。', line: '毎日、石を一つ積むんです。百になったら、きっと帰ってくるって、決めているの。' },
   { name: '花を売る人', w: '寺町の、花を売る人', skin: 3, timid: 1, open: '……お花、いりませんか。', line: 'このごろは、白い花ばかり売れるんです。赤い花が売れる町に、もどってほしいな。' },
   { name: '手紙を書く人', w: '寺町の、手紙を書く人', skin: 2, timid: 1, open: '……あっ。見ないでください、書きかけなんです。', line: '字の書けない人の代わりに、手紙を書いているんです。いちばん多い言葉は「元気です」ですよ。' }],
  [{ name: '船乗り', w: '港の船乗り', skin: 4, open: 'よう。この堀は、海までつながってるんだぜ。', line: '沖でくじらを見たことがある。船より大きいのに、目はやさしかったなあ。' },
   { name: '網をなおす人', w: '港の、網をなおす人', skin: 0, open: 'そこの網、ふまないでおくれよ。', line: '網の目は、大きすぎても小さすぎてもだめだ。小さい魚は、来年のために逃がすのさ。' },
   { name: '灯台守', w: '港の灯台守', skin: 2, open: 'おや、陸の人かい。めずらしいね。', line: '灯台の火は、四十年、一晩も消したことがない。兵隊に消せと言われた、その晩もな。' }],
  [{ name: '魚を運ぶ人', w: '港の、魚を運ぶ人', skin: 1, timid: 1, open: '……見ない顔だね。', line: 'いい魚は、みんな兵隊が持っていく。町の人が食べるのは、しっぽばかりさ。' },
   { name: '氷を運ぶ人', w: '港の、氷を運ぶ人', skin: 0, timid: 1, open: '……早くしないと、とけちまう。', line: '山の氷を、わらで包んで運ぶんだ。夏の子どもたちの顔が見たくて、やめられないのさ。' },
   { name: '船を待つ人', w: '港の、船を待つ人', skin: 5, timid: 1, open: '……船は、まだでしょうか。', line: '姉が、向こうの島にいるんです。船が出なくなって、もう二か月になります。' }],
  [{ name: '屋台の人', w: '通りの屋台の人', skin: 0, open: 'さあさあ、焼きたてだよ。ひとつどうだい。', line: 'こがししょうゆのにおいで、兵隊まで並ぶんだ。腹がへるのは、みんな同じだね。' },
   { name: '似顔絵かき', w: '通りの似顔絵かき', skin: 4, open: 'いい顔だねえ。一枚、かかせてくれよ。', line: '兵隊の顔をかくとね、みんな、ふるさとの話を始めるんだ。こまっちまうよ。' },
   { name: '楽器をひく人', w: '通りの、楽器をひく人', skin: 2, open: '一曲、いかがです。お代は、笑顔でけっこう。', line: '楽しい曲は、ひいてはいけないんだそうです。だから、悲しい曲を、楽しくひいています。' }],
  [{ name: '酔った客', w: '酒場の、酔った客', skin: 2, open: 'うい……ここの酒はうまいぞ。', line: 'おれはな、むかし、空を飛んだことがあるんだぞ。……屋根から落ちただけだけどな。' },
   { name: '札遊びの客', w: '酒場の、札遊びの客', skin: 1, open: '待った。今、いい札が来てるんだ。', line: '勝つこつを教えようか。負けている時に、笑うことさ。相手が、勝手にあわててくれる。' },
   { name: '旅の商人', w: '酒場の、旅の商人', skin: 3, open: 'おや、あなたも旅の方？ ここは、にぎやかでいい。', line: '十の町を回りましたが、ここの夕焼けが一番です。屋根がみんな、金色になるんですよ。' }],
];
Object.assign(HINTS.not, {
  bath: [...HINTS.not.bath, '銭湯の跡には、のらねこの家族が住んでいるよ。人の気配があれば、いなくなるはずさ。', '元の銭湯なら、きのう、かわらを拾いに入ったばかりだ。だれもいなかったよ。'],
  mill: [...HINTS.not.mill, '古い工場は、戸がさびついて、もう何年も開いていないはずだよ。', 'あの工場には、くもの巣が張りっぱなしさ。だれも出入りしていない証拠だね。'],
  kura: [...HINTS.not.kura, '寺の蔵なら、けさ、虫干しをしていたよ。戸は開けっぱなしで、中が丸見えだった。', '寺の蔵に、人は入れられないよ。床まで、古い巻物でうまっているからね。'],
  dock: [...HINTS.not.dock, '港の倉庫は、おとといの雨で水びたしさ。人を入れておける所じゃない。', '倉庫の番人とは、飲み友だちでね。中は、あき箱ばかりだと言っていたよ。'],
});
HINTS.dusk.push('日が落ちると、牢の前の兵は半分になるよ。祭りの人ごみを見はりに行くのさ。', '明るいうちは、牢の中にも番人がいる。夜になると、みんな外へ出ていくね。');
HINTS.robot.push('あの空飛ぶやつは、顔を見るんだ。のき下を歩けば、上からは見えないよ。', 'ロボット兵の目は、町の人の服なんかじゃ、だませない。赤い光が見えたら、道を変えな。');
const SAYS = {
  fes: ['今夜は{}だからね。店じまいを早くする家も多いよ。', '子どもたちは、今夜の{}を楽しみにしているよ。それくらいしか、楽しみがないからね。'],
  bell: ['門番は、夜{}になると北の門を閉めちまう。遅れた人は、朝まで外さ。', '夜{}の鐘が鳴ったら、北の門は閉まる。おぼえておきな。'],
};
// ニナの紙きれ。牢の中の音、におい、見える物
const SCRAPS = {
  bath: ['水のしずくが、広い所にひびく', '古い石けんと、すすのにおい', '高い高い、えんとつの影'], mill: ['さびた歯車が、風できしむ', '機械の油のにおい', 'ぎざぎざの天井から、空が見える'],
  kura: ['鐘の音が、すぐ近くで鳴る', 'お香のにおいがする', '白いかべばかり。窓はない'], dock: ['水が、かべの外をたたく', '魚と、しおのにおい', '赤いれんがのすき間に、船が見える'],
};
const RIDDLES = {
  bath: 'むかしは毎日、みんなをあたためた。今は冷たくなって、長い首から、息もはかない。', mill: '歯がずらりと並んでいるのに、何も食べない。むかしは一日じゅう、うなっていた。',
  kura: '目のない、白い顔。古い物ばかり、だいじに抱いている。', dock: '赤い体で、水のそばに立つ。船が来るたびに、大きな口を開けた。',
};
const GOODS = ['焼き魚の包み', '油の小びん', '薬草の袋', '銀のボタン', '甘い酒の小びん', '古い地図'], DISHES = ['豆のスープ', '焼きもち', '魚の煮つけ'];
const ZONES = { station: '駅前', down: '下町', works: '工場街', temple: '寺町', dock: '港', main: '大通り' };

const Luck = { r: Math.random };      // 物語だけが使う乱数。ほかの場面の巡り合わせを変えない
const STORIES = {
  // 迷子をさがして、家の人へ知らせる
  child: {
    n: 2, set(c, A) { const [p, k] = c.at; A[p].timid = 0; A[k] = { ...A[k], name: '迷子の子', w: '迷子の子', size: 0.66, timid: 0, skin: 3, open: 'ひっく……。おうちが、どっちか分からないの。', line: 'さっきね、ねこを追いかけて走ってきたの。そうしたら、知らない道だったの。' }; },
    hint: (c) => `${c.cast[c.at[0]].w}の子が、けさから帰らないんだ。その人、牢のことを何か知っているらしいけど、それどころじゃないよ。`,
    ask(S, e, c, K) { if (e.id === c.at[0]) { S.learn('start'); return 'それどころじゃないんだ！ うちの子が、けさから帰らない。見つけてくれたら、知っていることを何でも話すよ。'; } return '……知らない人に、そういう話をしちゃいけないって、言われてるの。'; },
    extra(S, e, c, K) {
      if (e.id === c.at[1] && K.start && !K.child) return [['家の人がさがしている、と教える', () => { S.learn('child'); S.learn('ew'); S.say(e.T.name, `ほんと？ 帰り道、分かった！ ……あのね、歌のおねえちゃんが、${JAILS[c.jail].ew}の方へ連れていかれるのを、見たよ。`, [['気をつけて帰るんだよ、と言う', () => {}]]); }]];
      if (e.id === c.at[0] && K.child) return [['子どもは見つかった、と伝える', () => S.truth(e.T.name, 'ああ、よかった！ ありがとう。じつは、牢の掃除をさせられていてね。')]]; return [];
    },
    notes: (c, K) => [K.start && !K.child && '迷子の子をさがす', K.child && `${c.cast[c.at[0]].w}へ知らせる`],
    lead: (c, K) => K.child ? `<b>${c.cast[c.at[0]].w}へ</b>子どもは見つかった、と伝えよう` : K.start ? '<b>迷子の子をさがそう</b>小さな子が、町のどこかで泣いている' : '',
  },
  // 品物を、順に取りかえていく
  trade: {
    n: 3, set(c) { const G = GOODS.slice().sort(() => Luck.r() - 0.5); c.g1 = G[0]; c.g2 = G[1]; },
    hint: (c) => `${c.cast[c.at[0]].w}は、鍵でもうわさでも、何でも集めているよ。ただでは、ゆずってくれないけどね。`,
    ask(S, e, c, K) { if (e.id === c.at[0]) { S.learn('start'); S.learn('want1'); return `牢の鍵の写しなら、ある。でも、ただではやれないね。${c.g1}と取りかえよう。${c.cast[c.at[1]].w}が持っているはずだ。`; } return e.id === c.at[1] ? 'その話はこまるなあ。わたしは、品物の取りかえっこなら、いつでも歓迎だけどね。' : '娘さんのことは知らないな。余り物なら、いろいろあるんだけど。'; },
    extra(S, e, c, K) {
      const N = e.T.name; if (e.id === c.at[1] && K.want1 && !K.want2) return [[`${c.g1}がほしい、と頼む`, () => { S.learn('want2'); S.say(N, `いいよ。その代わり、${c.g2}がほしいんだ。${c.cast[c.at[2]].w}に聞いてみてくれないか。`, [['さがしてくる、と言う', () => {}]]); }]];
      if (e.id === c.at[2] && K.want2 && !K.got2) return [[`${c.g2}がほしい、と頼む`, () => { S.learn('got2'); S.say(N, `${c.g2}かい？ ちょうど余っているよ。お代はいらない、持っていきな。`, [['ありがたく受け取る', () => Game.sfx('品物を受け取った', 1.2)]]); }]];
      if (e.id === c.at[1] && K.got2 && !K.got1) return [[`${c.g2}を渡す`, () => { S.learn('got1'); S.say(N, `これこれ、助かるよ！ 約束の${c.g1}だ。だいじにしてくれよ。`, [['ありがたく受け取る', () => Game.sfx('品物を受け取った', 1.2)]]); }]];
      if (e.id === c.at[0] && K.got1) return [[`${c.g1}を渡す`, () => S.truth(N, 'ほう、本当に持ってくるとはね。約束だ。')]]; return [];
    },
    notes: (c, K) => [K.got1 ? `${c.g1}を、${c.cast[c.at[0]].w}へ` : K.got2 ? `${c.g2}を、${c.cast[c.at[1]].w}へ` : K.want2 ? `${c.g2}は、${c.cast[c.at[2]].w}` : K.want1 && `${c.g1}は、${c.cast[c.at[1]].w}`],
    lead: (c, K) => K.got1 ? `<b>${c.cast[c.at[0]].w}へ</b>${c.g1}を渡そう` : K.got2 ? `<b>${c.cast[c.at[1]].w}へ</b>${c.g2}を渡そう` : K.want2 ? `<b>${c.cast[c.at[2]].w}へ</b>${c.g2}をゆずってもらおう` : K.want1 ? `<b>${c.cast[c.at[1]].w}へ</b>${c.g1}をゆずってもらおう` : '',
  },
  // 牢の番をしている、町の出の兵
  son: {
    n: 2, set(c, A) { const [m, s] = c.at; c.dish = Luck.r() * 3 | 0; A[m].timid = 0; A[m].line = `うちの息子は、${DISHES[c.dish]}が大好きでね。帰ってきたら、山ほど作ってやるんだ。`; A[s] = { ...A[s], name: '非番の兵', w: '非番の兵', timid: 0, skin: 4, open: '……今は非番だ。あっちへ行ってくれ。', line: '毎晩、牢の前に立っている。中から、歌が聞こえるんだ。……ねむれなくなるよ。' }; },
    hint: (c) => `${c.cast[c.at[0]].w}の息子さんは、兵隊にとられて、牢の番をしているそうだ。やさしい子だったのにね。`,
    ask(S, e, c, K) { if (e.id === c.at[0]) { S.learn('start'); S.learn('charm'); return `息子が、牢の番をさせられているんだ。このお守りを見せれば、きっと話してくれる。非番の日は、${ZONES[TALKERS[c.at[1]].zone]}にいるよ。あの子の好きな物は、おぼえておきな。`; } return '……何も聞かなかったことにしてやる。行け。'; },
    extra(S, e, c, K) {
      if (e.id !== c.at[1] || !K.charm) return []; const N = e.T.name, m = c.met[e.id]; return [['お守りを見せる', () => S.say(N, 'それは、うちのお守り……。本当に、家から来たのか？ なら、おれの好物を言ってみろ。', DISHES.map((d, i) => [d, i === c.dish ? () => S.truth(N, '……母さんの味だ。もう、こんな仕事はいやなんだ。') : () => { m.fear = Game.time + 14; S.say(N, '……ちがうな。だれから、そのお守りを取った。', [['そっと離れる', () => {}]]); }, c.met[c.at[0]]?.chat && i === c.dish]))]];
    },
    notes: (c, K) => [K.charm && `お守りを、${ZONES[TALKERS[c.at[1]].zone]}の非番の兵へ`, K.charm && c.met[c.at[0]]?.chat && `息子の好物は、${DISHES[c.dish]}`],
    lead: (c, K) => K.charm ? c.met[c.at[0]]?.chat ? `<b>${ZONES[TALKERS[c.at[1]].zone]}の、非番の兵へ</b>お守りを見せよう` : `<b>息子の好物は？</b>${c.cast[c.at[0]].w}と、世間話もしておこう` : '',
  },
  // 3人の話が食いちがう。うそつきを信じると、兵を呼ばれる
  rat: {
    n: 5, set(c, A) { const no = [0, 1, 2, 3].filter((i) => i !== c.jail).sort(() => Luck.r() - 0.5), O = [0, 1, 2].sort(() => Luck.r() - 0.5); c.tale = {}; [c.jail, no[0], no[1]].forEach((j, i) => { c.tale[c.at[O[i]]] = j; }); c.rats = [c.at[O[1]], c.at[O[2]]]; c.tell = { [c.at[3]]: c.rats[0], [c.at[4]]: c.rats[1] }; for (const i of c.at) A[i].timid = 0; },
    hint: (c) => `娘さんを見たという人が、三人いる。${c.at.slice(0, 3).map((i) => c.cast[i].w).join('と、')}だ。でも、話が食いちがっているのさ。`,
    ask(S, e, c, K) {
      if (e.id in c.tell) { const r = c.tell[e.id]; S.learn('rat' + r); return `気をつけな。${c.cast[r].w}は、兵隊からお金をもらって、うそを教えているよ。`; }
      S.learn('start'); S.learn('tale' + e.id); return [`わたしは見たよ。娘さんは「${JAILS[c.tale[e.id]].name}」へ連れていかれた。まちがいない。`, `娘さんなら「${JAILS[c.tale[e.id]].name}」だよ。この目で、ちゃんと見たんだ。`, `ここだけの話、「${JAILS[c.tale[e.id]].name}」さ。兵隊が、娘さんを連れて入っていった。`][c.at.indexOf(e.id) % 3];
    },
    extra(S, e, c, K) {
      if (!K['tale' + e.id] || K['rat' + e.id] === 2) return []; const N = e.T.name, lie = c.rats.includes(e.id); return [['あなたを信じる、と言う', () => { if (!lie) { S.truth(N, '信じてくれるのかい。じゃあ、これも渡そう。番人が落とした鍵だ。'); return; } K['rat' + e.id] = 2; S.learn('no-' + JAILS[c.tale[e.id]].id); S.board(true); S.say(N, '……そうかい、ありがとうよ。おーい、兵隊さん！ ここに怪しいやつがいるぞ！', [['走って逃げる', () => { Sound.shout(0.6, 0, true); Game.sfx('密告された!!', 1.6); for (const f of S.foes.filter((f) => f.plain && f.state !== 'fight').sort((a, b) => V.len(minus(a.p, Player.p)) - V.len(minus(b.p, Player.p))).slice(0, 2)) { f.note = Math.max(f.note, 0.6); f.ease = 0; S.seek(f, Player.p); } }]]); }]];
    },
    notes: (c, K) => [...c.at.slice(0, 3).filter((i) => K['tale' + i] && !K['rat' + i]).map((i) => `${c.cast[i].w}の話：${JAILS[c.tale[i]].name}`), ...c.rats.filter((i) => K['rat' + i]).map((i) => `${c.cast[i].w}は、うそつき`)],
    lead: (c, K) => c.rats.every((i) => K['rat' + i]) ? `<b>${c.cast[c.at.slice(0, 3).find((i) => !c.rats.includes(i))].w}へ</b>うそつきではない。「信じる」と言おう` : K.start ? '<b>話が食いちがう</b>うそつきを信じると、兵を呼ばれる。だれがうそつきか、町の人に聞こう' : '',
  },
  // ニナの落とした紙きれから、牢を考える
  scrap: {
    n: 3, set(c, A) { const O = [0, 1, 2].sort(() => Luck.r() - 0.5); c.bits = {}; c.at.forEach((i, n) => { c.bits[i] = O[n]; A[i].timid = 0; }); },
    hint: (c) => `牢の窓から、紙きれが飛んでくるんだってさ。${c.cast[c.at[0]].w}が、拾ったらしいよ。`,
    ask(S, e, c, K) { const n = c.at.indexOf(e.id), q = c.at[(n + 1) % 3]; S.learn('start'); S.learn('bit' + c.bits[e.id]); S.learn('tavern'); return `風で飛んできた紙きれだよ。「${SCRAPS[JAILS[c.jail].id][c.bits[e.id]]}」と書いてある。${c.cast[q].w}も、拾ったと言っていたな。`; },
    notes: (c, K) => [0, 1, 2].filter((i) => K['bit' + i]).map((i) => `紙きれ「${SCRAPS[JAILS[c.jail].id][i]}」`),
    lead(c, K) { const n = [0, 1, 2].filter((i) => K['bit' + i]).length; return n > 1 ? '<b>酒場〈三日月〉へ</b>紙きれから牢の場所を考えて、おやじに話そう' : n ? '<b>紙きれをさがそう</b>あと1枚あれば、牢の場所が分かりそうだ' : ''; },
    bar(S, e, c, K) {
      const N = e.T.name, n = [0, 1, 2].filter((i) => K['bit' + i]).length; if (n < 2) return n ? [['紙きれの話をする', () => S.say(N, '1枚だけじゃ、わたしにも分からないな。ほかにも、拾った人がいるはずだ。', [['さがしてみる、と言う', () => {}]])]] : [];
      return [['紙きれの話をする', () => S.say(N, 'ほう、あの子の字だ。……それで、どこの牢だと思うね？', JAILS.map((j, i) => [j.name, i === c.jail ? () => S.truth(N, 'わたしも、そう思う。鍵は、常連の番人が忘れていったよ。') : () => S.say(N, 'それだと、紙きれの話と合わないな。もう一度、よく考えてみな。', [['考えなおす', () => {}]])]))]];
    },
  },
  // 占い師のなぞなぞ
  omen: {
    n: 1, set(c, A) { const i = c.at[0]; c.need = 3; A[i] = { ...A[i], name: '占い師', w: ZONES[TALKERS[i].zone] + 'の占い師', timid: 0, skin: 5, open: 'おや、来たね。星が、そう言っていたよ。', line: 'わたしの占いは、半分が星で、半分が町のうわさ。……これは、ないしょだよ。' }; },
    hint: (c) => `さがし物なら、${c.cast[c.at[0]].w}だよ。なぞなぞばかり言うけど、ふしぎと当たるんだ。`,
    ask(S, e, c) { S.learn('start'); return `娘さんの居場所は、星が知っている。でも、星は町の声で動くのさ。${c.need}人と世間話をしてから、またおいで。`; },
    extra(S, e, c, K) {
      if (e.id !== c.at[0] || !K.start || this.count(c) < c.need) return []; const N = e.T.name, J = JAILS[c.jail]; return [['星の答えを聞く', () => S.say(N, `星は、こう言っている。「${RIDDLES[J.id]}」……さあ、どこだろうね？`, JAILS.map((j, i) => [j.name, i === c.jail ? () => S.truth(N, 'お見事。星も、笑っているよ。') : () => { c.need = this.count(c) + 1; S.board(true); S.say(N, 'はずれ。星が、そっぽを向いたよ。あと1人、町の声を聞いてからおいで。', [['出直す', () => {}]]); }]))]];
    },
    count: (c) => Object.entries(c.met).filter(([i, m]) => m.chat && +i !== c.at[0]).length,
    notes(c, K) { const n = Math.max(0, c.need - this.count(c)); return [K.start && (n ? `世間話を、あと${n}人と` : `${c.cast[c.at[0]].w}に、答えを聞く`)]; },
    lead(c, K) { const n = Math.max(0, c.need - this.count(c)); return K.start ? n ? `<b>町の声を集めよう</b>世間話を、あと${n}人としてから、占い師へ` : `<b>${c.cast[c.at[0]].w}へ</b>星の答えを聞こう` : ''; },
  },
};
PLOTS.push(...Object.keys(STORIES));
Object.defineProperty(Quarter, 'yarn', { get() { return this.case && STORIES[this.case.plot]; } });
const YarnOld = {}; for (const k of ['open', 'crowd', 'notes', 'probe', 'extra', 'bar', 'lead', 'ask3', 'stir']) YarnOld[k] = Quarter[k];
Object.assign(Quarter, {
  open() {
    YarnOld.open.call(this); const c = this.case, R = Luck.r = makeRng(c.seed + 77), Y = STORIES[c.plot], mix = (L) => L.map((x) => [R(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), was = this.faces || [], A = {}; c.say = {};
    CAST.forEach((L, i) => { const n = c.plot === 'fake' && (i === 7 || i === 10) ? 0 : mix([0, 1, 2].filter((x) => x !== was[i]))[0]; (this.faces || (this.faces = []))[i] = n; A[i] = { ...L[n], timid: L[n].timid || 0, ...(Y ? {} : c.cast[i]) }; c.say[i] = R() * 3 | 0; }); A[11] = Y ? {} : c.cast[11] || {}; c.cast = A;
    if (Y) { const P = mix([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); c.at = P.slice(0, Y.n); const rest = [...P.slice(Y.n), 10]; Y.set(c, A); c.no = {}; const no = mix([0, 1, 2, 3].filter((i) => i !== c.jail)), N = c.plot === 'rat' ? 0 : 2; rest.forEach((i, n) => { A[i].ask = n < N ? 'not' : 'hint'; if (n < N) c.no[i] = [no[n], R() * 4 | 0]; }); for (const i of c.at) A[i].ask = 'own'; }
    else for (const i in c.no) c.no[i][1] += R() < 0.5 ? 2 : 0;
  },
  crowd(n) { YarnOld.crowd.call(this, n); for (const e of this.folk) if (e.T) { e.k = e.T.skin; e.size = e.T.size || 1; } this.homing(); },
  // 迷子は、見えない所で家の人のそばへ帰る
  homing() { const c = this.case; if (c.plot !== 'child' || !c.know.child) return; const f = (i) => this.folk.find((e) => e.id === i), p = f(c.at[0]), k = f(c.at[1]), far = (e) => Math.hypot(e.p[0] - Player.p[0], e.p[2] - Player.p[2]) > 20; if (p && k && !k.back && (!this.talk && far(k) && far(p))) { k.back = true; for (const d of [[0.9, 0], [-0.9, 0], [0, -0.9], [0, 0.9]]) { const q = [p.home[0] + d[0], 0, p.home[2] + d[1]]; if (!Depot.over(q)) { k.home = q; k.p = q.slice(); k.yaw = Math.PI; k.T = { ...k.T, open: 'おうちに帰れたよ！ ありがとう！' }; break; } } } },
  stir(dt) { YarnOld.stir.call(this, dt); this.homing(); },
  // 世間話は、その人の話をしてから、町のことを教えてくれる
  ask3(e, text) {
    const T = e.T, c = this.case, m = c.met[e.id]; if (m.chat || !T.line || this.chatNow) { YarnOld.ask3.call(this, e, text); return; } const P = [['世間話をする', () => { this.say(T.name, T.line, [['うなずいて、続きを聞く', () => { m.chat = 1; if (T.chat in CHATS || T.tells) this.learn(T.chat); this.board(true); this.ask3(e, this.gossip(T, e.id)); }]]); }]]; if (!m.ask) P.push(['連れていかれた娘さんのことを聞く', () => this.probe(e)]); P.push(...this.extra(e)); P.push([m.ask ? '礼を言って、立ち去る' : '何でもない、と立ち去る', () => {}]); this.say(T.name, text, P);
  },
  gossip(T, id) { const c = this.case, n = c.say[id] || 0; if (T.chat in CHATS) return n ? SAYS[T.chat][n - 1].replace('{}', FACTS[T.chat][c[T.chat]]) : FACTS[CHATS[T.chat]][c[T.chat]]; const L = HINTS[T.chat]; return L[n % L.length]; },
  probe(e) {
    const Y = this.yarn, T = e.T, c = this.case, m = c.met[e.id]; if (!Y || T.timid && !m.chat || T.ask === 'not') { YarnOld.probe.call(this, e); return; }
    m.ask = 1; let text; if (T.ask === 'own') text = Y.ask(this, e, c, c.know); else { text = Y.hint(c); this.learn('start0'); } this.board(true); this.ask3(e, text);
  },
  extra(e) { const Y = this.yarn; if (!Y) return YarnOld.extra.call(this, e); const c = this.case; return c.know.exact || e.T.keeper || !Y.extra || !c.at.includes(e.id) ? [] : Y.extra(this, e, c, c.know); },
  bar(e) {
    const Y = this.yarn, c = this.case, K = c.know; if (!Y || K.exact) { YarnOld.bar.call(this, e); return; } const N = e.T.name;
    this.say(N, 'いらっしゃい。ご注文は？', [...(Y.bar ? Y.bar(this, e, c, K) : []), ['連れていかれた娘さんのことを聞く', () => { this.learn('start0'); this.say(N, Y.hint(c), [['礼を言って、立ち去る', () => {}]]); }], ['何でもない、と立ち去る', () => {}]]);
  },
  notes() { const L = YarnOld.notes.call(this), Y = this.yarn, c = this.case; if (!Y || c.know.exact) return L; return [...L, ...Y.notes(c, c.know).filter(Boolean)]; },
  lead() {
    const Y = this.yarn, c = this.case, K = c && c.know; if (!Y) return YarnOld.lead.call(this); if (K.exact) return ''; const s = Y.lead(c, K); if (s) return s; if (!K.start0 || K.start) return '';
    return c.plot === 'rat' ? '<b>見たという3人に会おう</b>話をくらべて、うそを見ぬけ' : `<b>${c.cast[c.at[0]].w}へ</b>くわしい話を聞いてみよう`;
  },
});
