'use strict';
// 森で、後ろを向いて撃つ（js/speeder.js への追加）。Q か、画面の「振り向く」で切りかえる
//   一度に後ろを見ていられるのは4秒まで。前を向いている間に、少しずつ回復する
//   その間、バイクは木や動物や倒木をよけて、道の方へ自分で走る。左右とマウスは、狙いだけを動かす
BIKES.gunner = () => {      // 後ろへ銃を向けた上半身。狙いの向きへ回る
  const S = new Shape(), J = [0.20, 0.105, 0.045], T = [0.055, 0.065, 0.075], H = [0.50, 0.035, 0.025], K = [0.022, 0.02, 0.018], C = [0.85, 0, 0], M = [0.16, 0.17, 0.19];
  S.tube([0, 0.60, 0.27], [0, 0.88, 0.16], 0.17, 0.18, J, C, 18); S.tube([0, 0.90, 0.16], [0, 1.02, 0.15], 0.07, 0.065, K, C, 12);
  const y = 1.14, z = (v) => 0.15 - v; S.loft([[0.18, 0.03, 0.04], [0.15, 0.10, 0.115], [0.09, 0.145, 0.16], [0.0, 0.158, 0.172], [-0.09, 0.142, 0.155], [-0.165, 0.09, 0.105], [-0.19, 0.03, 0.05]].map(([v, w, h]) => [z(v), w, h, y]), H, [0.3, 0.1, 0], 24);
  S.loft([[-0.03, 0.160, 0.050, 0.01], [-0.09, 0.150, 0.062, 0.005], [-0.165, 0.105, 0.055, 0], [-0.200, 0.05, 0.025, -0.005]].map(([v, w, h, q]) => [z(v), w, h, y + q]), [0.012, 0.015, 0.02], LENS, 22, 2.6); S.box(0, y + 0.15, 0.13, 0.028, 0.022, 0.13, [0.75, 0.70, 0.6], [0.4, 0, 0]);
  // 銃を持つ腕
  S.tube([0.20, 0.86, 0.18], [0.30, 0.80, 0.42], 0.075, 0.058, J, C, 12); S.tube([0.30, 0.80, 0.42], [0.20, 0.92, 0.70], 0.058, 0.044, J, C, 12); S.tube([0.20, 0.92, 0.69], [0.19, 0.93, 0.78], 0.052, 0.045, K, C, 10);
  S.box(0.19, 0.99, 0.84, 0.030, 0.045, 0.15, M, [0.35, 0.9, 0]); S.tube([0.19, 1.00, 0.96], [0.19, 1.00, 1.16], 0.024, 0.020, M, [0.3, 0.9, 0], 10); S.box(0.19, 1.05, 0.82, 0.014, 0.018, 0.07, K, C); S.box(0.19, 0.89, 0.79, 0.022, 0.06, 0.032, K, C);
  return S;
};
BIKES.riderBack = () => {      // 腰から下と、ハンドルに残した左手
  const S = new Shape(), J = [0.20, 0.105, 0.045], T = [0.055, 0.065, 0.075], H = [0.50, 0.035, 0.025], K = [0.022, 0.02, 0.018], C = [0.85, 0, 0], M = [0.16, 0.17, 0.19];
  S.tube([0, 0.40, 0.40], [0, 0.62, 0.26], 0.155, 0.17, J, C, 18); S.box(0, 0.44, 0.38, 0.165, 0.045, 0.12, K, C);
  // ハンドルに残した腕
  S.tube([-0.20, 0.84, 0.13], [-0.35, 0.58, -0.12], 0.075, 0.058, J, C, 12); S.tube([-0.35, 0.58, -0.12], [-0.32, 0.40, -0.54], 0.058, 0.044, J, C, 12); S.tube([-0.32, 0.395, -0.54], [-0.32, 0.37, -0.63], 0.052, 0.045, K, C, 10);
  S.both((s) => { S.tube([s * 0.11, 0.38, 0.40], [s * 0.27, 0.26, -0.06], 0.105, 0.080, T, C, 14); S.tube([s * 0.27, 0.26, -0.06], [s * 0.31, -0.10, 0.26], 0.078, 0.058, T, C, 12); S.tube([s * 0.30, 0.02, 0.17], [s * 0.32, -0.12, 0.29], 0.072, 0.066, K, C, 12); S.tube([s * 0.32, -0.15, 0.32], [s * 0.33, -0.18, 0.14], 0.055, 0.045, K, C, 10); });
  return S;
};

const Rear = {
  on: false, yaw: 0, pick: 0, off: 0, up: 0, t: 0, uses: 0, told: 0, MAX: 4, NEED: 1.5, FILL: 7, left: 4, beep: 0,      // 続けて見ていられる秒、振り向くのに要る残り、空から満ちるまでの秒
  // いま後ろを向いているか。ほかの場面は、いつも false
  back(S) { return this.on && S === Speeder && !Game.dead && !S.clear; },
  toggle(want = !this.on) {
    const S = Speeder; if (Game.scene !== S || want === this.on || want && (Game.dead || S.clear)) return; if (want && this.left < this.NEED) { Sound.empty(); return; } this.on = want; const P = Player;
    if (want) { this.uses++; this.yaw = S.yaw + Math.PI; this.off = this.up = this.pick = 0; } P.yaw = this.was = S.yaw; P.pitch = 0; S.cam = null; S.target = null; S.fade = Math.max(S.fade || 0, 0.35); Sound.whoosh(0.7); this.label();
  },
  label() { const b = $('rear'), on = Game.scene === Speeder; if (b.hidden === on) b.hidden = !on; const t = this.on ? '前を向く' : '振り向く'; if (this.shown !== t) { this.shown = t; b.textContent = t; } b.classList.toggle('on', this.on); document.body.classList.toggle('facing', this.on); },

  // 残り時間。切れると、前へ向き直る
  tick(S, dt) {
    if (!this.back(S)) { this.left = Math.min(this.MAX, this.left + dt * this.MAX / this.FILL); this.beep = 0; return; }
    this.left -= dt; const n = this.left < 1.2 ? 1 + Math.floor((1.2 - this.left) / 0.4) : 0; if (n > this.beep) { this.beep = n; Sound.tone(0.12, 760, 760, 0.07, 'square'); }
    if (this.left <= 0) { this.left = 0; this.toggle(false); Game.inv = Math.max(Game.inv || 0, 0.8); Game.sfx('前へ!!'); }
  },
  meter() { const on = Game.scene === Speeder && !Game.dead && (this.on || this.left < this.MAX), e = $('look'), k = this.left / this.MAX; if (e.hidden === on) e.hidden = !on; if (on) { e.firstElementChild.style.transform = `scaleX(${k.toFixed(3)})`; e.classList.toggle('low', this.on ? this.left < 1.2 : this.left < this.NEED); } $('rear').style.setProperty('--k', k.toFixed(3)); $('rear').classList.toggle('wait', !this.on && this.left < this.NEED); },

  // 行き先の候補をいくつも調べ、道に近くて、いちばん通りやすい向きを選ぶ
  drive(S, dt) {
    const P = Player.p, base = clamp(wrap(S.heading(95) - S.yaw), -0.6, 0.6), L = 78, T = [], V0 = Math.max(24, S.speed);
    if ((this.t -= dt) <= 0) {
      this.t = 0.06; Grove.around(P[0], P[2], L + 4, (t) => T.push([t.x - P[0], t.z - P[2], t.r * 1.15 + 0.5, 0, 0])); for (const a of Wild.herd) { const F = S.dir(a.yaw), v = a.kind === 'deer' ? a.v : 0; T.push([a.p[0] - P[0], a.p[2] - P[2], 1.9, F[0] * v, F[2] * v]); }
      let best = 1e9; for (let i = -14; i <= 14; i++) {
        const o = i * 0.05, f = S.dir(S.yaw + o); let bad = Math.abs(o - base) * 1.3 + Math.abs(o - this.pick) * 0.5 + Math.abs(o) * 0.25;
        for (const [x, z, r, vx, vz] of T) { const s = Math.max(0, x * f[0] + z * f[2]) / V0, X = x + vx * s, Z = z + vz * s, a = X * f[0] + Z * f[2], g = r + 1.0 - Math.abs(X * -f[2] + Z * f[0]); if (a > -1 && a < L && g > 0) bad += (g > 1.0 ? 9 : 2.2 * g) * (1.25 - a / L) ** 2; }
        if (bad < best) { best = bad; this.next = o; }
      }
      // 倒木は、低い物なら上を、高い物なら下を通る
      const f = S.dir(); let up = 0; Grove.logs(P[0] + f[0] * 16, P[2] + f[2] * 16, 30, (g) => { const x = g.x - P[0], z = g.z - P[2], a = x * f[0] + z * f[2], s = x * -f[2] + z * f[0]; if (a > -g.l && a < 44 + g.l && Math.abs(s) < g.l + 2) up = g.high ? -0.35 : 0.36; }); this.up = up;
    }
    this.pick = this.next || 0; Player.yaw = S.yaw + clamp(this.pick * 1.5, -0.5, 0.5); Player.pitch = damp(Player.pitch, this.up, 7, dt); this.was = Player.yaw;
  },
};
{
  const old = { update: Speeder.update, step: Speeder.step, reset: Speeder.reset, send: Speeder.send, think: Speeder.think, tips: Speeder.tips, shoot: Speeder.shoot, hud: Speeder.hud }, back = (S) => Rear.back(S);
  // 狙いの向き。ふつうは前、後ろ向きの時は後ろ
  Speeder.gaze = function () { return back(this) ? Rear.yaw : Player.yaw; };
  Speeder.reset = function (keep) { if (this === Speeder) { Rear.on = false; Rear.t = 0; Rear.left = Rear.MAX; } old.reset.call(this, keep); };
  Speeder.update = function (dt) { if (back(this)) input.jumpPressed = input.dashPressed = false; if (this === Speeder) Rear.tick(this, dt); old.update.call(this, dt); if (this === Speeder && Rear.on && !back(this)) Rear.toggle(false); };
  Speeder.step = function (dt, c) {
    if (!back(this)) return old.step.call(this, dt, c);
    // マウスと左右は狙いへ。機体の向きは自動で決める
    Rear.yaw += wrap(Player.yaw - Rear.was) - c.x * 1.5 * dt; const m = this.yaw + Math.PI; Rear.yaw = m + clamp(wrap(Rear.yaw - m), -0.85, 0.85);
    Player.yaw = Rear.was; Rear.drive(this, dt); old.step.call(this, dt, { x: 0, y: 0, fire: c.fire, boost: false }); Rear.was = Player.yaw;
  };
  // 後ろを向いている間は、敵が後ろに集まる。撃ってくるのは1台、強い波では2台まで
  Speeder.send = function () { old.send.call(this); if (!back(this)) return; const e = this.foes[this.foes.length - 1], b = this.dir(this.yaw + (Math.random() - 0.5) * 0.6), P = Player.p; if (e.role === 'side') e.role = 'lead'; e.p = [P[0] - b[0] * 58, 0, P[2] - b[2] * 58]; e.p[1] = landAt(e.p[0], e.p[2]) + 1.7; };
  Speeder.think = function (e, dt) {
    if (back(this) && !e.wild) { if (e.role !== 'tail') { const any = this.foes.filter((o) => o.role === 'tail' && o.hp > 0).length >= (Game.wave < 5 ? 1 : 2); e.role = any ? 'lead' : 'tail'; e.off = -21 - (e.seed * 7.3) % 17; if (e.role === 'lead') e.lat = Math.sign(e.lat || 1) * (2.5 + (e.seed * 3.7) % 6) + Math.sin(Game.time * (0.9 + (e.seed % 1) * 0.8) + e.seed) * Math.min(7, 2 + Game.wave * 0.6); } e.t = Math.min(e.t, 5); e.over = 0; }
    old.think.call(this, e, dt);
  };
  Speeder.shoot = function () { if (!back(this)) return old.shoot.call(this); const p = Player.p; Player.p = [p[0], p[1] + 0.95, p[2]]; const d = this.dir; this.dir = (y, q) => d.call(this, y ?? Rear.yaw, q); try { old.shoot.call(this); } finally { delete this.dir; this.dir = d; Player.p = p; } };
  Speeder.hud = function () { if (this === Speeder) { Rear.label(); Rear.meter(); } old.hud.call(this); };
  Speeder.tips = function () {
    if (back(this)) return Rear.uses < 3 && Math.abs(this.speed) > 0 ? (Touch.on ? '<b>後ろ向き</b>運転はおまかせ。左右で狙い、「ビーム」で撃つ。4秒たつと前へ戻る' : '<b>後ろ向き</b>運転はおまかせ。←→ かマウスで狙い、クリックか E で撃つ。4秒たつと前へ戻る。Q でも戻れる') : '';
    if (this === Speeder && this.tail && Rear.uses < 2 && Rear.left >= Rear.NEED) return Touch.on ? '<b>後ろにつかれた！</b>「振り向く」で後ろを撃て。「ブレーキ」で前へ行かせてもいい' : '<b>後ろにつかれた！</b>Q で振り向いて撃て。スペースの急ブレーキで前へ行かせてもいい';
    return old.tips.call(this);
  };
}
