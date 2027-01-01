'use strict';
// スマホの、左手だけの加速。前へ進むのは自動で、左のスティックを前に倒している間、加速する
//   drive 荒野、雪山、密林、東京の街：前に倒すと加速。「加速」のボタンは出さない
//   walk  列車：自動で前へ歩き、屋根の敵の前では止まる。前に倒すと走る。手前に引くと止まる
//   foot  廃坑、巨大兵器：倒しきると走る
//   森（上下は高さ）、宇宙、惑星、要塞（上下は機首）、基地、夜の町（足音で見つかる）は変えない。「加速」「走る」のボタンを使う
const Throttle = {
  on: false, set: new Set(), word: '', was: '',
  rule(S) {
    if (S === Strider || S === Sled || S === Swinger || S === City) return 'drive'; if (S === Rail) return 'walk';
    if (S === Mine) return S.ride ? '' : 'foot'; if (S === Giant) return 'foot'; return '';
  },
  // 列車で、屋根の敵が前に立ちふさがっている時は、自動では近づかない
  wait(S) { return !S.hurry() && S.foes.some((e) => e.hp > 0 && (e.kind === 'ward' || e.kind === 'brute' && !e.hide) && e.s > S.s && e.s - S.s < 11); },
  // そりの左右。左手の少しのずれは無視して、ずらした分だけ、ゆるやかに曲がりを増やす
  ease(x, f) { const a = Math.abs(x) / Math.sqrt(1 - clamp(f, 0, 0.6) ** 2); return Math.sign(x) * Math.pow(clamp((a - 0.14) / 0.80, 0, 1), 1.5); },
  // 前に倒したか。行ったり来たりしないように、切れる所は少し低くする
  push(a, b) { const f = Touch.f, r = Math.abs(Touch.x); return f > (this.on ? b : a) && f > r * (this.on ? 0.45 : 0.7); },
  tick(S) {
    for (const k of this.set) keys.delete(k); this.set.clear(); if (!Touch.on) { this.on = false; return; }
    const how = this.rule(S), hold = (k) => { if (!keys.has(k)) { keys.add(k); this.set.add(k); } }, calm = Game.dead || Game.trip > 0; let on = false; Touch.r = Touch.x;
    if (how === 'drive' || how === 'walk') {
      on = this.push(0.5, 0.35); if (Touch.f > 0) Touch.r = clamp(Touch.x / Math.sqrt(1 - Math.min(0.8, Touch.f) ** 2), -1, 1);      // 前に倒したままでも、いっぱいまで曲がれる
      if (how === 'walk' && !calm && !Touch.duck && Touch.f > -0.25 && (on || !this.wait(S))) hold('KeyW');
      if (S === Sled) Touch.r = this.ease(Touch.x, Touch.f);
    } else if (how === 'foot') on = this.push(0.85, 0.7);
    this.on = on && !calm; if (this.on) hold('ShiftLeft'); this.show(how);
  },
  show(how) {
    const k = how + (this.on ? 1 : 0); if (k === this.was) return; this.was = k; const B = document.body.classList;
    B.toggle('push', how === 'drive' || how === 'walk'); B.toggle('pushing', this.on); B.toggle('nodash', how === 'drive' || how === 'walk' || how === 'foot');
  },
};
{ const update = Game.update; Game.update = function (dt) { Throttle.tick(this.scene); update.call(this, dt); };
  const clear = Touch.clear; Touch.clear = function () { clear.call(this); for (const k of Throttle.set) keys.delete(k); Throttle.set.clear(); Throttle.on = false; }; }
