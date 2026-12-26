'use strict';
// 宇宙の敵編隊の入ってき方（js/space.js への追加）。正面からまっすぐ来るのをやめ、斜め、真下、左右、背後から弧をえがいて入る
//   道は、自分から見た [右, 上, 前] m の4点を通る曲線。side で左右、flip で上下を裏返すので、同じ形でも毎回ちがって見える
//   入り終わると、turns の数までは襲いかかり、残りは散って前を横切る。どの形も、終わりには後ろを取る機会ができる
const ENTRY = {
  slash: { say: '斜めから急襲!!', T: 3.4, p: [[-231, 115, 42], [-105, 59, 115], [21, 4, 144], [164, -59, 186]], gap: 0.24, wide: 15 },
  cross: { say: '左右から交差!!', T: 3.3, p: [[-224, 66, 66], [-98, 31, 119], [28, -4, 140], [175, -42, 182]], gap: 0.30, wide: 14, two: true },
  climb: { say: '真下から急上昇!!', T: 3.4, p: [[-90, -172, 38], [-52, -71, 105], [15, 30, 142], [128, 124, 202]], gap: 0.26, wide: 18 },
  brush: { say: '背後から斜めに通過!!', T: 3.2, p: [[210, 95, -190], [85, 34, -25], [-20, 0, 125], [-190, -50, 290]], gap: 0.22, wide: 13 },
  hook: { say: '回りこんで来る!!', T: 4.0, p: [[-323, 51, 162], [-200, 47, 280], [-51, 21, 298], [34, 4, 196]], gap: 0.22, wide: 17, raid: true },
  heavy: { say: '砲艦接近!!', T: 6.0, p: [[-430, 120, 230], [-300, 85, 330], [-150, 45, 370], [-50, 15, 330]], gap: 0.35, wide: 30, raid: true },
};
{ const step = Space.step, reset = Space.reset, curve = ([a, b, c, d], u) => { const v = 1 - u; return a.map((x, i) => v * v * v * x + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u * u * u * d[i]); };
  // 4点を通る曲線にするための、まん中2点の置きかえ（1/3 と 2/3 で通る）
  const through = ([a, b, c, d]) => [a, a.map((x, i) => (-5 * x + 18 * b[i] - 9 * c[i] + 2 * d[i]) / 6), a.map((x, i) => (2 * x - 9 * b[i] + 18 * c[i] - 5 * d[i]) / 6), d];
  Object.assign(Space, {
    reset() { this.bag = []; this.cover = 0; reset.call(this); },
    // 続けて同じ形にしない
    pick() { if (!this.bag.length) { this.bag = ['slash', 'cross', 'climb', 'brush', 'hook'].sort(() => Math.random() - 0.5); if (this.bag[0] === this.came) this.bag.push(this.bag.shift()); if (!this.waves && this.bag[0] === 'hook') this.bag.reverse(); } return this.came = this.bag.shift(); },
    send(kinds, name) {
      const big = kinds.includes('whale'); name = name || (big ? 'heavy' : this.pick()); this.waves++;
      const E = ENTRY[name], P = Player.p, side = Math.random() < 0.5 ? -1 : 1, flip = !E.raid && name !== 'climb' && name !== 'brush' && Math.random() < 0.35 ? -1 : 1, fwd = this.dir(this.yaw, clamp(this.pitch, -0.7, 0.7)), right = V.norm(V.cross(fwd, [0, 1, 0])), up = V.cross(right, fwd), more = Math.floor(Game.wave / 4), quick = 1 + Math.min(0.22, Game.wave * 0.02);
      kinds.forEach((kind, i) => {
        const K = SHIPS[kind], other = E.two && i % 2 === 1, s = other ? -side : side, row = E.two ? i >> 1 : i, hp = K.hp + (kind === 'whale' ? more * 2 : more), off = [(E.two ? 0 : row) * -s * 7, row * (i % 2 ? 1 : -1) * E.wide * 0.5, row * E.wide * 0.8 + (other ? 34 : 0)];      // ななめに並ぶ
        const way = { c: through(E.p.map((p) => [p[0] * s + off[0], p[1] * (other ? -flip : flip) + off[1], p[2] + off[2]])), T: E.T / quick, right, up, fwd, raid: E.raid }, at = this.along(way, 0), nx = this.along(way, 0.05);
        this.foes.push({ kind, r: K.r, hp, max: hp, p: at, f: V.norm(nx.map((x, k) => x - at[k])), roll: 0, state: 'enter', enter: way, sp: 150, trail: [], hot: 0, t: -row * E.gap, cool: 1.2 + Math.random(), shots: 0, flash: 0, seed: Math.random() * 9, goal: null });
      });
      Sound.tone(0.12, 220, 440, 0.35, 'sawtooth'); Game.sfx(E.say, 1.1); Sound.whoosh(1);
    },
    along(w, u) { const q = curve(w.c, u); return Player.p.map((x, i) => x + w.right[i] * q[0] + w.up[i] * q[1] + w.fwd[i] * q[2]); },
    // 入ってくる間。曲線の少し先を追うので、小惑星はよけて飛ぶ
    enter(e, w, l, sp, go) {
      const E = e.enter, u = clamp(e.t / E.T, 0, 1); if (u >= 1 || (u > 0.55 && e.six && e.chased > 0.3)) {
        const busy = this.foes.filter((o) => o.state === 'attack' && o.kind !== 'whale').length; e.base = null; e.enter = null;
        if (e.kind === 'whale') go('attack'); else if (e.six) { e.hot = 6; go('flee'); } else if (E.raid && busy < this.turns + 1) go('attack'); else if (E.raid) { const a = e.seed * 4; e.goal = V.norm(E.right.map((x, i) => x * Math.cos(a) + E.up[i] * Math.sin(a) - E.fwd[i] * 0.15)); go('away'); } else go(busy < this.turns && e.seed > 2 ? 'attack' : 'roam');
        return [e.f, e.sp, 1.6];
      }
      const to = this.along(E, Math.min(1, u + 0.09)), g = to.map((x, i) => x + Player.v[i] * 0.09 * E.T - e.p[i]), far = V.len(g); return [far > 0.1 ? V.norm(g) : e.f, clamp(far / (0.09 * E.T), 40, 330), 5];
    },
    // 追いかけている間も安全ではない。長く食いつくと、相手の仲間が助けに来る
    step(dt, c) {
      step.call(this, dt, c); if (Game.dead || this.clear > 0) return;
      this.cover = this.six && !this.tail ? this.cover + dt : Math.max(0, this.cover - dt * 0.5);
      if (this.cover < Math.max(2.4, 4.2 - Game.wave * 0.2) || this.foes.some((e) => e.state === 'tail')) return;
      const P = Player.p, e = this.foes.filter((e) => e !== this.six && e !== this.target && e.kind !== 'whale' && ['roam', 'away', 'attack'].includes(e.state)).sort((a, b) => V.len(a.p.map((x, i) => x - P[i])) - V.len(b.p.map((x, i) => x - P[i])))[0]; if (!e) return;
      e.state = 'tail'; e.t = 0; this.cover = -5; this.hunt = Math.max(this.hunt, 14); Game.sfx('仲間が後ろへ!!', 1.1);
    },
  });
}
