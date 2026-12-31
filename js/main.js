'use strict';
// NOVA RIDER の進行。画面、入力、場面の切り替え、記録。
// 場面は13と、星図の基地 Base（js/base.js）、大作戦の会話 Tale（js/tale.js）。Space（宇宙、js/space.js）、Fortress（巨大要塞、js/fortress.js）、Speeder（森、js/speeder.js）、City（夜の町の最後に走る大都市、js/city.js。街並みは js/metro.js と js/shinto.js）、Strider（荒野、js/bird.js）、Swinger（密林、js/vine.js）、Spy（基地、js/spy.js）、Rail（列車、js/train.js）、Sled（氷の惑星、js/sled.js）、Diver（深海、js/diver.js）、Turret（砦、js/turret.js）、Giant（巨大歩行兵器、js/giant.js）、Mine（廃坑、js/mine.js）、Town（夜の町、js/town.js）が、それぞれ update と draw を持つ
const $ = (id) => document.getElementById(id);
// 同じ場所に置いたほかのゲームの記録と混ざらないように、名前の頭に nova: を付ける
const store = { get(k, d) { try { return localStorage.getItem('nova:' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('nova:' + k, v); } catch {} } };
const C = { vermilion: [0.93, 0.29, 0.18], yellow: [0.98, 0.77, 0.20] };
const BEAM_COLOR = [0.35, 0.82, 0.98];
const input = { jumpPressed: false, dashPressed: false }, keys = new Set();
const Player = { p: [0, 0, 0], v: [0, 0, 0], yaw: 0, pitch: 0 };

// 遊び方。stage は「いくつ目の面か」。5面ごとに巨大要塞が来る。作戦では、宇宙と地上が交互に来る。地上は、森、荒野、基地、列車、雪山、廃坑、夜の町の順に回る。密林（Swinger）、深海（Diver）、砦（Turret）、巨大兵器（Giant）は、いまは遊びから外してある（ほかの場面が部品を使うので、ファイルは残す）。そのため、難しさ（wave）は2面ごとに上がる
const FORT = 5, isFort = (n) => n % FORT === 0;
const MODES = {
  base: { name: '星図', scene: () => Game.sortie ? MODES[Game.sortie.id].scene(Game.sortie.id === 'space' ? 1 : Game.stage) : Base, wave: () => Game.sortie ? LEVELS[Game.sortie.lv].wave : 1 },
  op: { name: '大作戦', scene: (n) => Game.told === n ? OP[clamp(n, 1, OP.length) - 1].scene() : Tale, wave: (n) => OP[clamp(n, 1, OP.length) - 1].wave },
  sol: { name: '黒い太陽', scene: () => Fortress, wave: (n) => n },
  story: { name: '勝ち抜き', scene: (n) => isFort(n) ? Fortress : (n - Math.floor(n / FORT)) % 2 ? Space : [Speeder, Strider, Spy, Rail, Sled, Mine, Town][((n - Math.floor(n / FORT)) / 2 - 1) % 7], wave: (n) => isFort(n) ? n / FORT : Math.ceil((n - Math.floor(n / FORT)) / 2) },
  space: { name: '宇宙', scene: (n) => isFort(n) ? Fortress : Space, wave: (n) => isFort(n) ? n / FORT : n },
  fort: { name: '要塞', scene: () => Fortress, wave: (n) => n },
  forest: { name: '森', scene: () => Speeder, wave: (n) => n },
  bird: { name: '荒野', scene: () => Strider, wave: (n) => n },
  spy: { name: '基地', scene: () => Spy, wave: (n) => n },
  town: { name: '夜の町', scene: () => Town, wave: (n) => n },
  rail: { name: '列車', scene: () => Rail, wave: (n) => n },
  sled: { name: '雪山', scene: () => Sled, wave: (n) => n },
  mine: { name: '廃坑', scene: () => Mine, wave: (n) => n },
};
const OLD = { space: 'spaceBest', forest: 'riderBest' };      // Big Jump の中にあった時の記録も引き継ぐ

// WebGL の入れ物。描き方は js/cosmos.js と js/grove.js
const Render = {
  scale: 1,
  init(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    this.canvas = canvas; this.empty = gl.createVertexArray();
    return true;
  },
  bent: [],
  program(vs, fs) {
    vs = Bend.patch(vs);      // 谷の急カーブ（js/bend.js）
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(t);
      gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const name = gl.getActiveUniform(p, i).name;
      u[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
    }
    const r = { p, u, flat: fs.length < 90 }; if (u.uBend) this.bent.push(r); return r;      // flat は影だけの描き方。影は、折り曲げる前の形で作る
  },
  resize() {
    const c = this.canvas, r = Math.min(window.devicePixelRatio || 1, 2) * this.scale;
    const w = Math.max(1, Math.round(c.clientWidth * r)), h = Math.max(1, Math.round(c.clientHeight * r));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  },
};

const Game = {
  running: false, time: 0, shake: 0, stop: 0, hp: 100, inv: 0, dead: false, deadT: 0, trip: 0,
  mode: 'story', stage: 1, scene: Space, score: 0, kills: 0, effects: true, calm: true, sens: 1,
  sortie: null, homeward: false, harm: 0, clock: 0, tries: 0,
  landed: 0,      // 惑星（Skim）まで降りた面。やられたら、惑星からやりなおす
  told: 0, onward: false,      // 大作戦で、会話を終えた章と、前の章から続けて来たか
  get solar() { return this.mode === 'op' || this.mode === 'sol' || this.sortie?.id === 'sol'; },      // 要塞が「黒い太陽」になる時
  get short() { return this.mode === 'op'; },      // 大作戦では、どの場面も短い
  get wave() { return MODES[this.mode].wave(this.stage); },

  // stage 面から始める。keep なら得点と撃破数を引き継ぐ（やられた後のやりなおし）
  start(stage, keep = false) {
    if (!keep) this.daybreak();
    if (this.mode === 'town' || this.mode === 'op') Photo.load();      // 夜の町の終わりに走る街の、壁と道の写真を先に読んでおく
    this.stage = stage; this.homeward = false; this.tries = keep ? this.tries + 1 : 0; if (!keep) { this.clock = this.harm = this.told = this.landed = 0; this.onward = false; }
    if (!keep) { this.score = this.kills = 0; Speeder.far = Strider.gone = Swinger.trek = Spy.gone = Rail.gone = Sled.gone = Diver.gone = Turret.held = Giant.gone = Mine.gone = Town.gone = City.gone = 0; }
    Object.assign(this, { hp: 100, inv: 0, dead: false, deadT: 0, trip: 0, shake: 0, stop: 0, intro: true }); Warp.out = Warp.white = 0;
    $('banner').hidden = $('flash').hidden = $('delta').hidden = $('talk').hidden = $('base').hidden = true; document.body.classList.remove('atbase');
    if (this.mode === 'op') { if (keep) { this.told = stage; Saga.keep(); } else if (Saga.get().n === stage) Saga.load(); }
    this.enter(keep);
  },
  enter(keep) {
    this.scene = MODES[this.mode].scene(this.stage); if (this.scene === Space && Fall.on && this.landed === this.stage) this.scene = Skim; if (!keep) City.on = false; if (this.scene === Town && City.on) this.scene = City; if (this.scene === Town && !Town.led) this.scene = Quarter; this.locked = null; this._guide = '';
    input.jumpPressed = input.dashPressed = false;
    $('grip').hidden = true; document.body.classList.remove('gripping'); this.scene.reset(keep); labels(); if (this.scene !== Quarter) { $('town').hidden = $('ask').hidden = true; document.body.classList.remove('asking'); }
  },
  // 面を終えた。作戦で場面が変わる時は true を返し、画面が白くなっている間に入れ替える
  next() {
    if (this.scene === Space && Fall.on) { Fall.begin(); return true; }      // 宇宙で勝ったら、同じ面のまま惑星へ（js/fall.js）
    if (this.mode === 'op') {      // 会話の場面へ。最後の章のあとは、結びの会話
      if (this.stage >= OP.length) this.told = 'end'; else { this.stage++; this.onward = true; Saga.keep(); }
      this.jump = false; this.trip = 1; Sound.whoosh(1); return true;
    }
    if (this.mode === 'base') { this.homeward = true; this.jump = false; this.trip = 1; Sound.whoosh(1); return true; }
    this.stage++; if (this.stage >= best()) store.set('best-' + this.mode, this.stage);
    const to = MODES[this.mode].scene(this.stage); this.jump = !to.ground;                // 宇宙と要塞へは、ハイパー空間を通る（js/warp.js）
    if (this.jump && !this.scene.ground) { this.leap(); return true; }
    if (to === this.scene) return false;
    this.trip = 1; Sound.whoosh(1); Sound.tone(0.2, 90, 420, 1.1, 'sawtooth');
    return true;
  },
  leap() { const from = this.scene; this.scene = Warp; this.locked = null; this._guide = ''; Warp.reset(from); labels(); },
  daybreak() { City.on = Town.led = false; Quarter.case = null; },      // 夜の町は、昼の聞き込みから
  // 大作戦で、会話を終えて出撃する
  sally() { this.daybreak(); this.told = this.stage; const to = MODES.op.scene(this.stage); this.jump = !to.ground; if (this.jump) this.leap(); else { this.enter(true); this.trip = 0.5; this.banner(this.label(), this.scene.words.arrive + this.news()); } },
  // 星図から出撃する。id はミッション、lv は難しさ（0〜2）
  launch(id, lv) {
    this.landed = 0; this.sortie = { id, lv }; this.mode = 'base'; this.stage = LEVELS[lv].wave; Object.assign(this, { score: 0, kills: 0, harm: 0, clock: 0, tries: 0, hp: 100, dead: false, shake: 0 });
    Speeder.far = Strider.gone = Swinger.trek = Spy.gone = Rail.gone = Sled.gone = Diver.gone = Turret.held = Giant.gone = Mine.gone = Town.gone = City.gone = 0; const to = MODES[this.mode].scene(this.stage); this.jump = !to.ground; $('base').hidden = true; document.body.classList.remove('atbase'); if (this.jump) this.leap(); else { this.enter(false); this.trip = 0.5; this.banner(this.label(), this.scene.words.arrive + this.news()); }
  },
  // 任務を終えて、基地へ戻る。評価をつけて記録する
  home() {
    const op = this.mode === 'op', id = op ? 'op' : this.sortie.id, lv = op ? 0 : this.sortie.lv, was = Log.rank(), g = grade(this.harm, this.tries || op && !Saga.get().whole, op); Log.put(id, lv, g); const now = Log.rank(), r = { id, lv, g, hurt: this.harm, time: this.clock, kills: this.kills, tries: this.tries, up: now !== was ? now : '' }; if (op) Saga.put({ n: 0, done: true });
    this.homeward = false; this.sortie = null; this.mode = 'base'; this.stage = 1; this.hp = 100; this.dead = false; this.told = 0; this.enter(true); Base.debrief(r);
  },
  label() { return this.mode === 'base' ? (this.sortie ? `${MODES[this.sortie.id].name} ${LEVELS[this.sortie.lv].name}` : '星図') : this.mode === 'op' ? `第${this.stage}章` : this.mode === 'story' ? `勝ち抜き ${this.stage}` : `第${this.stage}波`; },
  news() {
    const n = this.wave; if (this.mode === 'op') return OP[this.stage - 1].say; if (this.scene === Base) return '行き先を選べ';
    if (this.scene === Fortress) { const K = Fortress.K; return `${K.name}：${K.brief}`; }
    if (this.scene === Skim) return Skim.brief();
    if (this.scene === Speeder) return n === 1 ? '森を駆け抜けろ！ めざすは、森の出口' : '追っ手をかわして、森の出口へ';
    if (this.scene === Strider) return n % 3 === 0 ? (n % 6 ? '途中で砲車が来る！ 谷の向こうの通信塔へ' : '途中で大型が来る！ 谷の向こうの通信塔へ') : n === 1 ? '鳥を駆って谷を抜けろ！ めざすは通信塔' : '追っ手をかわして、谷の向こうの通信塔へ';
    if (this.scene === Swinger) return n % 3 === 0 ? '川に大蛇がいる！ 木の上の隠れ家へ' : n === 1 ? 'つるから枝へ飛び移り、木の上の隠れ家へ' : '兵をかわして、木の上の隠れ家へ';
    if (this.scene === Quarter) return n === 1 ? '町の人になりすまして話を聞き、ニナのいる牢をさがせ' : '見回りが増えている。話を聞いて、ニナのいる牢をさがせ';
    if (this.scene === Town) return 'ニナといっしょに、屋根づたいに町を脱出しろ';
    if (this.scene === City) return `ニナと走りぬけろ。${City.pl.goal}に、迎えの船が降りる`;
    if (this.scene === Mine) return n === 1 ? '頭の灯りをたよりに奥へ。トロッコを見つけて逃げろ' : '地底人が増えている。トロッコで逃げきれ';
    if (this.scene === Giant) return n === 1 ? '光る関節を2つこわし、倒れたら登って動力を撃て' : 'さらに頑丈な巨大兵器だ。関節をこわして登れ';
    if (this.scene === Turret) return n === 1 ? '四方から来る敵から、砦を守りぬけ' : n % 2 ? '砲車が増えている。砦を守りぬけ' : 'さらに大群だ！ 砦を守りぬけ';
    if (this.scene === Diver) return n === 1 ? '救命カプセルを探し、仲間を母艦へ運べ' : n % 3 === 0 ? '大型の機械魚もいる。仲間を助け出せ' : '海の主に気をつけろ。仲間を助け出せ';
    if (this.scene === Sled) return n === 1 ? '雪崩から逃げろ！ ふもとの格納庫まで滑り降りろ' : '雪崩がさらに速い。追っ手も来る';
    if (this.scene === Rail) return n === 1 ? '屋根を走って先頭へ！ 秘密の設計図を奪え' : '長い列車だ。先頭の車両から、設計図を奪え';
    if (this.scene === Spy) return n % 3 === 0 && !Spy.part ? 'いちばん奥に、よろいの隊長がいる！ まず、案内の端末をさがせ' : `${SECTOR[Spy.part].name}。${SECTOR[Spy.part].aim}`;
    return n === 1 && Fall.on ? '敵の編隊を一掃して、惑星へ降りろ' : n % 3 === 0 ? '大きな砲艦が来る！ 横から撃て' : n % 2 === 0 ? '赤いエースが混ざっている' : '敵の編隊を撃ち落とせ';
  },

  update(dt) {
    if (!this.dead && !atBridge() && this.scene !== Warp && this.trip <= 0) this.clock += Math.min(dt, 0.1);
    if (this.trip > 0) {
      const was = this.trip; this.trip -= Math.min(dt, 0.1) * 0.7; this.inv = Math.max(this.inv, 1);
      if (was > 0.5 && this.trip <= 0.5) if (this.homeward) this.home(); else if (this.jump) this.leap(); else { this.enter(true); if (this.scene !== Tale) this.banner(this.label(), this.scene.words.arrive + this.news()); }
    }
    this.scene.update(dt); Wing.step(Math.min(dt, 0.1)); if (this.scene !== Warp) Warp.after(Math.min(dt, 0.1)); else Warp.white = Math.max(0, Warp.white - dt * 2.6);
    $('wipe').style.opacity = this.trip > 0 ? clamp(1.6 - Math.abs(this.trip - 0.5) * 3.2, 0, 1) : Math.max(this.scene.fade || 0, Warp.white * (this.effects ? 1 : 0.4));
  },

  heal(n) { const up = Math.min(100, this.hp + n) - this.hp; this.hp += up; if (up > 0) this.hpMove(up); },
  hpMove(d) { if (d < 0) this.harm -= d;                                   // 機体の耐久の増減を、画面のふちと数字で知らせる
    const f = $('flash'), n = $('delta');
    f.classList.toggle('good', d > 0); this.replay(f);
    n.textContent = (d > 0 ? '+' : '−') + Math.abs(d); n.classList.toggle('good', d > 0); this.replay(n);
    if (d < 0 && $('life').animate) $('life').animate([0, -9, 8, -6, 4, 0].map((x) => ({ transform: `translateX(${x}px)` })), 350);
  },
  addShake(a) { this.shake = Math.min(1, this.shake + a); },
  banner(title, text) { $('banner').innerHTML = `<b>${title}</b><span>${text}</span>`; this.replay($('banner')); },
  replay(el) { el.hidden = false; el.getAnimations().forEach((a) => { a.cancel(); a.play(); }); },
  sfx(text, size) {                                // 「3機連続」などの知らせ。左右交互に出して重ならせない
    if (!this.effects) return;
    const e = document.createElement('div'), side = this.side = -(this.side || 1);
    e.className = 'sfx'; e.textContent = text;
    e.style.left = 50 + side * (17 + Math.random() * 6) + '%'; e.style.top = Touch.on ? `calc(var(--pop) + var(--t) + ${side > 0 ? 26 : 0}px)` : 26 + Math.random() * 26 + '%';      // 指で遊ぶ時は、行く先を隠さないように上へ
    e.style.fontSize = size * 4.6 + 'vmin';
    $('sfx').append(e); while ($('sfx').children.length > 2) $('sfx').firstChild.remove();
    setTimeout(() => e.remove(), 900);
  },
  // 世界の点が画面のどこに映るか（中央が 0、端が ±1）。後ろなら null
  toScreen(p) {
    const c = this.cam; if (Gorge.turns) p = Bend.at(p); const d = p.map((x, i) => x - c.eye[i]), z = V.dot(d, c.fwd);
    return z < 0.1 ? null : { x: V.dot(d, c.right) / z / c.tx, y: V.dot(d, c.up) / z / c.ty, z };
  },
};

function best(mode = Game.mode) { let old = 0; try { old = +localStorage.getItem(OLD[mode]) || 0; } catch {} return Math.max(mode === Game.mode ? Game.stage : 1, +store.get('best-' + mode, 1), old); }

// ---- 画面と入力 ----
let everPlayed = false, freeLook = false, everLocked = false, drag = false, last = 0, slow = 0, slowFrom = 0;

// 場面によって変わる、ボタンの名前
function labels() {
  document.body.classList.toggle('ducks', !!Game.scene.words.duck); $('reticle').style.opacity = ''; Rear.label(); document.querySelector('#touch .jump').textContent = Game.scene.words.jump; document.querySelector('#touch .dash').textContent = Game.scene.words.dash || '加速';
  $('read').firstElementChild.style.display = Game.scene.words.still ? 'none' : '';
  $('eye').textContent = Game.scene.cockpit ? 'うしろ' : Game.scene.words.eye; $('body').textContent = Game.scene.words.body || '機体'; $('beam').textContent = Game.scene.words.beam || 'ビーム'; if (Game.scene !== Spy && Game.scene !== Town && Game.scene !== Quarter) $('veil').hidden = true;
}
function play() {
  if (Game.dead) Game.start(Game.stage, true); else if (!everPlayed) Game.start(Game.stage);
  everPlayed = true; Sound.start(); if (atBridge()) { full(); resume(); return; }
  if (Touch.on) {
    full(); resume(); return;
  }
  lockPointer(true);
}
// Android は全画面・横向きにする（iPad の全画面は下スワイプで終わってしまうので使わない）
function full() {
    const root = document.documentElement; if (Touch.on && /Android/.test(navigator.userAgent)) try { root.requestFullscreen?.({ navigationUI: 'hide' })?.then(() => screen.orientation?.lock?.('landscape'))?.catch(() => {}); } catch {}
}
// マウスを画面に固定する。before は、メニューから始める時
function lockPointer(before) {
  if (Touch.on) return;
  const fail = () => {  if (!before) { freeLook = true; return; }                          // マウス固定が使えない環境では、ドラッグで狙う
    if (everLocked) $('note').textContent = 'もう一度クリックしてください';
    else { freeLook = true; resume(); }
  };
  if (freeLook || !Render.canvas.requestPointerLock) { freeLook = true; if (before) resume(); return; }
  try { const r = Render.canvas.requestPointerLock(); if (r && r.catch) r.catch(fail); } catch { fail(); }
}
function resume() {
  Game.running = true; last = 0; $('note').textContent = ''; $('menu').hidden = true; $('hud').hidden = false; document.body.classList.add('playing');
  if (Game.intro) { Game.intro = false; if (Game.scene !== Tale) Game.banner(Game.label(), Game.news()); }
}
function pause() {
  if (!Game.running) return;
  Game.running = false; keys.clear(); Touch.clear(); Sound.pause(); document.body.classList.remove('playing', 'atbase'); $('base').hidden = $('talk').hidden = true; if (Game.mode === 'op' && Game.told !== 'end') Saga.keep();
  menuText(); $('hud').hidden = true; $('sfx').replaceChildren(); $('menu').hidden = false; $('menu').scrollTop = 0; $('go').focus();
}
function gameOver() { pause(); if (document.pointerLockElement) document.exitPointerLock(); }

// メニューの見出しとボタンを、いまの状況に合わせる
function menuText() {
  const over = Game.dead, G = Game, op = G.mode === 'op', atlas = G.mode === 'base', S = Saga.get(), top = op ? S.top : clamp(best(), 10, 999);      // 10 までは最初から選べる。その先は進んだ所まで
  $('state').textContent = over ? 'やられた…' : everPlayed ? '一時停止' : '';
  $('state').hidden = !over && !everPlayed;
  $('result').hidden = !everPlayed; $('lead').hidden = everPlayed;
  $('result').textContent = `${G.label()}${op ? `「${OP[G.stage - 1].title}」` : ''} ・ 撃破 ${G.kills} ・ 得点 ${G.score}${op ? '' : `${Speeder.far > 0 ? ` ・ 森を ${(Speeder.far / 1000).toFixed(1)}km` : ''}${Strider.gone > 0 ? ` ・ 荒野を ${(Strider.gone / 1000).toFixed(1)}km` : ''}${Swinger.trek > 0 ? ` ・ 密林を ${(Swinger.trek / 1000).toFixed(1)}km` : ''}${Spy.gone > 0 ? ` ・ 基地を ${Math.round(Spy.gone)}m` : ''}${Rail.gone > 0 ? ` ・ 屋根を ${Math.round(Rail.gone)}m` : ''}${Sled.gone > 0 ? ` ・ 雪山を ${(Sled.gone / 1000).toFixed(1)}km` : ''}${Diver.gone > 0 ? ` ・ 深海を ${(Diver.gone / 1000).toFixed(1)}km` : ''}${Turret.held > 0 ? ` ・ 砦を ${Math.round(Turret.held)}秒` : ''}${Giant.gone > 0 ? ` ・ 灰の平原を ${Math.round(Giant.gone)}m` : ''}${Town.gone > 0 ? ` ・ 夜の町を ${Math.round(Town.gone)}m` : ''}${City.gone > 0 ? ` ・ 東京の街を ${Math.round(City.gone)}m` : ''}${Mine.gone > 0 ? ` ・ 坑道を ${(Mine.gone / 1000).toFixed(1)}km` : ''}`}${op || atlas ? ` ・ 階級 ${Log.rank()}` : ` ・ これまでの最高 ${G.mode === 'story' ? '勝ち抜き ' + best() : `第${best()}波`}`}`;
  $('wo').setAttribute('aria-pressed', op); $('ws').setAttribute('aria-pressed', !op); $('modes').hidden = op; $('ways').className = op ? 'op' : 'solo';
  $('about').innerHTML = op ? (everPlayed ? '' : S.n > 1 ? `前回は<b>第${S.n}章「${OP[S.n - 1].title}」</b>まで進んだ。` : S.done ? 'クリア済み。もう一度、最初から挑める。' : '新人パイロットのきみが、仲間と「黒い太陽」に立ち向かう。章ごとに自動で記録する。') : [...$('modes').children].find((b) => b.dataset.m === G.mode)?.dataset.t || ''; $('about').hidden = !$('about').innerHTML;
  $('go').textContent = over ? `${G.label()}からもう一度` : everPlayed ? (G.scene === Base ? '星図へ戻る' : 'つづける') : atlas ? '基地へ入る' : op ? (S.n > 1 ? `続きから（第${S.n}章）` : '物語を始める') : '出撃する';
  $('again').textContent = op ? (everPlayed ? 'この章を最初から' : '第1章から始める') : '最初からやりなおす';
  $('again').hidden = op ? (everPlayed ? over || G.scene === Tale : S.n < 2) : !everPlayed || atlas; $('home').hidden = !everPlayed || G.scene === Base || !atlas; $('levels').hidden = $('cap').hidden = atlas || op && top < 2; $('levels').classList.toggle('book', op);
  $('cap').firstChild.data = op ? '章を選ぶ' : '途中から始める'; for (const i of $('cap').children) i.hidden = G.mode !== 'story';
  for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.m === G.mode);
  $('levels').replaceChildren(...Array.from({ length: top }, (_, k) => {
    const n = k + 1, b = document.createElement('button');
    b.textContent = op ? `${n}　${OP[k].title}` : n; b.className = kind(op ? OP[k].scene() : MODES[G.mode].scene(n));
    if (!op) b.setAttribute('aria-label', `${n} から始める（${{ space: '宇宙', forest: '森', bird: '荒野', vine: '密林', spy: '基地', rail: '列車', sled: '雪山', diver: '深海', turret: '砦', giant: '巨大兵器', mine: '廃坑', town: '夜の町', fort: '巨大要塞' }[b.className]}）`);
    if (n === (op && !everPlayed ? S.n : G.stage)) b.setAttribute('aria-current', 'true');
    b.addEventListener('click', () => { if (op) Saga.fresh(n); G.start(n); everPlayed = true; play(); });
    return b;
  }));
}
// 遊び方を変える。大作戦は、記録のある章から始まる
function choose(mode) {
  Game.sortie = null; Game.mode = mode; store.set('mode', mode); store.set('menu', '2'); if (mode !== 'op') store.set('solo', mode); everPlayed = false;
  if (mode === 'op' && !Saga.get().n) Saga.fresh(1); Game.start(mode === 'op' ? Saga.get().n : 1); menuText();
}
const kind = (scene) => scene === Fortress ? 'fort' : scene === Space || scene === Skim ? 'space' : scene === Strider ? 'bird' : scene === Swinger ? 'vine' : scene === Spy ? 'spy' : scene === Rail ? 'rail' : scene === Sled ? 'sled' : scene === Diver ? 'diver' : scene === Turret ? 'turret' : scene === Giant ? 'giant' : scene === Mine ? 'mine' : scene === Town || scene === Quarter || scene === City ? 'town' : 'forest';
function lookBy(dx, dy, k) {
  Player.yaw -= dx * k * Game.sens;
  Player.pitch = clamp(Player.pitch - dy * k * Game.sens, -1.55, 1.55);
}

document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement) { everLocked = true; if (!Game.running) resume(); } else if (!freeLook && !atBridge() && !Game.homeward) pause();
});
document.addEventListener('mousemove', (e) => { if (Game.running && !Touch.on && (!freeLook || drag)) lookBy(e.movementX, e.movementY, 0.0022); });
document.addEventListener('mousedown', (e) => { if (!Game.running || Touch.on) return; drag = true; if (e.button === 0) keys.add('Mouse'); });
document.addEventListener('mouseup', (e) => { drag = false; if (e.button === 0) keys.delete('Mouse'); });
document.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('blur', () => { if (!Touch.on) pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
document.addEventListener('keydown', (e) => {
  if (!Game.running || e.metaKey) return;
  if (e.code === 'Escape') { pause(); return; }
  if (atBridge()) { if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (!e.repeat) Game.scene.key(e.code); return; }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === 'Space') input.jumpPressed = true;
  if (e.code.startsWith('Shift')) input.dashPressed = true;
  if (e.code === 'KeyM') Sound.toggle();
  if (e.code === 'KeyV') Game.scene.flip();
  if (e.code === 'KeyQ') Rear.toggle();
  if (e.code === 'KeyR' && Game.mode !== 'base') { if (Game.mode === 'op') Game.start(Game.stage, true); else Game.start(1); resume(); }
});
document.addEventListener('keyup', (e) => keys.delete(e.code));

function loop(now) {
  requestAnimationFrame(loop);
  const dt = last ? (now - last) / 1000 : 1 / 60;
  last = now;
  if (Game.running) {
    Game.update(dt);
    if (dt < 0.08) slow = damp(slow, dt, 1, dt);  // 重い時は解像度を自動で下げる（裏に回った時の間引きは無視）
    if (slow > 0.021 && Render.scale > 0.5 && slowFrom >= 0) {
      slowFrom = slowFrom || slow;
      if (Render.scale < 0.75 && slow > slowFrom * 0.9) { Render.scale = 1; slowFrom = -1; }   // 下げても速くならない（省電力の30fps制限など）なら元に戻す
      else { Render.scale -= 0.1; slow = 0.016; }
    }
  }
  Game.scene.draw(); Route.show();
}

function boot() {
  const was = store.get('menu', '') === '2' ? store.get('mode', '').replace(/^sky$/, 'space') : '';      // 初めて開いた時は、大作戦から
  City.cockpit = store.get('runner', '0') === '1'; Town.cockpit = Quarter.cockpit = store.get('eyes', '0') === '1'; Mine.cockpit = store.get('miner', '0') === '1'; Space.cockpit = store.get('cockpit', '0') === '1'; Speeder.cockpit = store.get('handle', '0') === '1'; Strider.cockpit = store.get('saddle', '0') === '1'; Swinger.cockpit = store.get('climber', '0') === '1'; Spy.cockpit = store.get('eyes', '0') === '1'; Rail.cockpit = store.get('roof', '0') === '1'; Sled.cockpit = store.get('sled', '0') === '1'; Diver.cockpit = store.get('diver', '0') === '1'; Turret.cockpit = store.get('turret', '0') === '1'; Giant.cockpit = store.get('giant', '0') === '1';
  if (store.get('solo', '') === 'sky') store.set('solo', 'space');      // 「惑星」は「宇宙」にまとめた
  choose($('modes').querySelector(`[data-m="${/^\w+$/.test(was) ? was : 'op'}"]`) ? was : 'op');
  try { if (!Render.init($('view'))) throw new Error('WebGL2 を使えません'); }
  catch (e) { console.error(e); $('note').textContent = 'このブラウザでは3D表示を使えません。最新の Chrome か Safari で開いてください。'; $('go').disabled = true; return; }
  Game.sens = +store.get('sens', 1) || 1; $('sens').value = Game.sens;
  $('sens').addEventListener('input', (e) => { Game.sens = +e.target.value; store.set('sens', Game.sens); });
  Game.effects = store.get('effects', matchMedia('(prefers-reduced-motion: reduce)').matches ? '0' : '1') === '1';
  Game.calm = store.get('calm', '1') === '1';
  for (const [id, k] of [['fx', 'effects'], ['calm', 'calm']]) { $(id).checked = Game[k]; $(id).addEventListener('change', (e) => { Game[k] = e.target.checked; store.set(k, Game[k] ? '1' : '0'); }); }
  for (const b of $('modes').children) b.addEventListener('click', () => { if (Game.mode !== b.dataset.m) choose(b.dataset.m); });      // 遊び方を変えたら、その1面から
  $('wo').addEventListener('click', () => { if (Game.mode !== 'op') choose('op'); }); $('ws').addEventListener('click', () => { if (Game.mode === 'op') { const m = store.get('solo', 'base'); choose(MODES[m] && m !== 'op' && m !== 'sol' ? m : 'base'); } });
  $('go').addEventListener('click', play); $('home').addEventListener('click', () => { choose('base'); everPlayed = true; play(); });
  $('again').addEventListener('click', () => { if (Game.mode !== 'op') Game.start(1); else if (everPlayed) Game.start(Game.stage, true); else { Saga.fresh(1); Game.start(1); } play(); });
  Touch.tap('eye', () => Game.scene.flip()); Touch.init(); Base.init(); Tale.init();
  requestAnimationFrame(loop);
}
boot();
