'use strict';
// 遊んでいる途中で音が消えたら、自動でもどす
//   iPad や iPhone は、通知、Siri、ほかのアプリの音などで、ゲームの音を途中で止めることがある。止まったら鳴らし直し、それでもだめなら音の仕組みを作り直す
const Revive = {
  at: -1, still: 0, off: 0, broke: false, made: 0, ear: null, buf: null, of: null,
  // 画面にさわった時、キーを押した時。iPad は、さわった時だけ音を始められる
  touch() {
    const c = Sound.ctx; if (!c || !Game.running) return;
    if (this.broke && performance.now() - this.made > 4000) { this.rebuild(); return; }
    if (c.state !== 'running') this.nudge(c);
  },
  nudge(c) { try { const p = c.resume(); if (p && p.catch) p.catch(() => {}); } catch {} },
  // 0.5秒ごとに、音が進んでいるか、こわれた値になっていないかを見る
  watch() {
    const c = Sound.ctx; if (!c || !Game.running || document.hidden) { this.at = -1; this.still = this.off = 0; return; }
    if (c.state === 'closed') { this.broke = true; return; }
    if (c.state !== 'running') { this.nudge(c); if (++this.off >= 6) this.broke = true; return; }
    this.off = 0; this.still = c.currentTime === this.at ? this.still + 1 : 0; this.at = c.currentTime; if (this.still >= 4) { this.broke = true; return; }
    if (this.of !== c) { this.of = c; this.ear = c.createAnalyser(); this.ear.fftSize = 256; this.buf = new Float32Array(256); Sound.out.connect(this.ear); }
    if (!this.ear.getFloatTimeDomainData) { this.broke = false; return; } this.ear.getFloatTimeDomainData(this.buf); this.broke = false; for (const x of this.buf) if (!Number.isFinite(x)) { this.broke = true; break; }
    if (this.broke && performance.now() - this.made > 4000) this.rebuild();
  },
  // 音の仕組みを、初めから作る。読みこんだ曲は、そのまま使う
  rebuild() {
    const old = Sound.ctx; this.made = performance.now(); this.broke = false; this.at = -1; this.still = this.off = 0; Sound.ctx = null; for (const k of this.keep) Sound[k] = null;
    Music.bus = Music.now = null; Music.song = ''; Music.hot = -1; Music.cueEnd = 0; Music.wait = {}; try { const p = old && old.close(); if (p && p.catch) p.catch(() => {}); } catch {} Sound.start(); if (Sound.ctx) this.nudge(Sound.ctx);
  },
  keep: ['rainG', 'mob', 'bikes'],
};
for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) document.addEventListener(e, () => Revive.touch(), { capture: true, passive: true });
setInterval(() => Revive.watch(), 500);
// M で音を消した時、もどした時は、画面に出す
{ const toggle = Sound.toggle; Sound.toggle = function () { const m = toggle.call(this); Game.sfx(m ? '音を消した（Mでもどる）' : '音を出した', 1.1); return m; }; }
