'use strict';
// 音楽。本物の楽器の録音（VSCO 2 Community Edition、CC0）と合唱で作った、このゲームだけの曲を流す。曲は music/ にある
//   曲は輪になっていて、切れ目なくくり返す。前後に PAD 秒ずつ続きが付いているので、圧縮で少しずれても合う
//   敵がいない時は、音をこもらせて遠くで鳴らし、現れると目の前に開く
const TRACKS = {      // くり返す長さ（秒）。小節の数 × 4拍 × 60 ÷ 速さ。丸めると、つなぎ目がずれる
  chase: 64 * 240 / 160, dark: 36 * 240 / 80, spy: 32 * 240 / 92, ride: 40 * 240 / 132, wood: 40 * 240 / 150, snow: 40 * 240 / 144, war: 32 * 240 / 108, home: 24 * 240 / 66, win: 0,
};
const PAD = 0.25, LOUD = 0.36;
const Music = {
  bus: null, song: '', now: null, hot: -1, bufs: {}, wait: {}, cueEnd: 0,
  // どの曲か。hot が 1 なら目の前で、0 なら遠くで
  want() {
    const S = Game.scene, busy = S.tense || S.foes.length > 0 ? 1 : 0; if (Game.dead) return ['', 0]; if (S === Quarter) return S.quiet ? S.hour < 18.6 && !S.found ? ['home', 1] : ['spy', 1] : ['chase', 1]; if (S === Town) return S.quiet ? ['spy', 1] : ['chase', 1]; if (S === Spy) return S.quiet ? ['dark', 1] : ['war', 1]; if (S.quiet && S !== Mine) return ['home', 1];
    if (S === Fortress || S === Turret || S === Giant) return ['war', 1]; if (S === Swinger || S === Diver) return S.lord ? ['war', 1] : ['dark', busy];
    if (S === Skim) return S.phase === 'open' ? ['war', busy] : ['chase', 1]; if (S === Mine) return S.ride ? ['ride', 1] : ['dark', S.foes.length ? 1 : 0]; if (S === Strider) return ['ride', busy]; if (S === Sled) return ['snow', 1]; if (S === City) return ['chase', 1]; if (S === Speeder) return ['wood', busy]; if (S === Rail) return ['chase', 1]; return ['war', busy];      // 宇宙は、重い戦いの曲。ステージごとに、曲の組み合わせを変えてある
  },
  // 曲を読みこむ。スマホの記憶を使いすぎないように、最近の3曲だけ残す
  load(id) {
    if (this.bufs[id] || this.wait[id]) return; const c = Sound.ctx, off = (e) => { this.wait[id] = false; this.miss = { ...this.miss, [id]: performance.now() }; }; if (this.miss && performance.now() - this.miss[id] < 8000) return; this.wait[id] = true;
    const raw = window.MUSIC_DATA ? Promise.resolve().then(() => { const s = atob(MUSIC_DATA[id]), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }) : fetch(`music/${id}.m4a?v=${window.MUSIC_V ? MUSIC_V[id] : 0}`).then((r) => { if (!r.ok) throw r.status; return r.arrayBuffer(); });
    raw.then((a) => new Promise((ok, no) => { const p = c.decodeAudioData(a, ok, no); if (p && p.catch) p.catch(() => {}); })).then((b) => { this.wait[id] = false; this.bufs[id] = b; const k = Object.keys(this.bufs).filter((x) => x !== 'win' && x !== this.song && x !== id); while (k.length > 1) delete this.bufs[k.shift()]; }).catch(off);
  },
  build(c) { this.bus = c.createGain(); this.bus.gain.value = LOUD; this.bus.connect(Sound.out); },
  play(id, hot, fade) {
    const c = Sound.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), T = TRACKS[id]; s.buffer = this.bufs[id]; f.type = 'lowpass'; f.Q.value = 0.4; f.frequency.value = hot ? 18000 : 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + fade);
    if (T) { s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + T; } s.connect(f); f.connect(g); g.connect(this.bus); s.start(t, T ? PAD : 0); return { s, f, g };
  },
  stop(fade) { const v = this.now; this.now = null; if (!v) return; const t = Sound.ctx.currentTime, G = v.g.gain; G.cancelScheduledValues(t); G.setTargetAtTime(0, t, fade / 3); v.s.stop(t + fade * 1.6); },
  step() {
    const c = Sound.ctx; if (!c) return; if (!this.bus) this.build(c); const t = c.currentTime; if (this.cueEnd > t) return; this.cueEnd = 0;
    const [id, hot] = this.want(); if (id !== this.song) { this.stop(id ? 0.9 : 1.4); this.song = id; this.hot = -1; } if (!id) return;
    if (!this.bufs[id]) { this.load(id); return; }
    if (!this.now) { this.now = this.play(id, hot, 0.12); this.hot = hot; this.load('win'); }
    if (hot !== this.hot) { this.hot = hot; this.now.f.frequency.setTargetAtTime(hot ? 18000 : 900, t, hot ? 0.18 : 1.2); }
  },
  // ゴールに着いた時の、短い曲。鳴らせなければ false
  cue(id) { const c = Sound.ctx; if (!c || !this.bufs[id] || !this.bus) return false; this.stop(0.5); this.song = ''; this.play(id, 1, 0.01); this.cueEnd = c.currentTime + this.bufs[id].duration - 2.2; return true; },
};
