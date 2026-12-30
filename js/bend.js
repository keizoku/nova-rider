'use strict';
// 谷の急カーブ。谷の計算（js/dune.js の Gorge）は、まっすぐな道のりのまま続け、画面に描く時だけ、カメラの先を90度に折り曲げる
//   カメラのまわりは動かさないので、当たりや狙いはそのまま使える。曲がった先は、がけの向こうに隠れる
//   Gorge.turns = { first, every, R } の時だけ、急カーブがある。空と太陽は、曲がった分だけ回る
const BEND_GLSL = `uniform vec4 uBend[3]; uniform vec3 uBendE;
vec3 bend1(vec3 p, float d0, vec4 b, bool raw){ if(b.y<=0.0) return p; float q = clamp(d0-b.x,0.0,b.y), h = q*b.z, s = sign(b.z), R = 1.0/abs(b.z), w = p.x-b.w, i = w*s, m = 0.6*R, l = 0.34*R; if(raw&&i>m){ float k = smoothstep(0.0,0.15,q/b.y)*smoothstep(1.0,0.85,q/b.y); i = mix(i,m+l*(1.0-exp(-(i-m)/l)),k); w = i*s; }
  float r = -p.z-b.x-q; if(raw&&r>0.0) w = min(i,m+l+r)*s; return vec3(b.w+(1.0-cos(h))/b.z+w*cos(h)+r*sin(h),p.y,-b.x-sin(h)/b.z+w*sin(h)-r*cos(h)); }
vec3 bendAt(vec3 p){ float d0 = -p.z; vec3 q = p; if(uBend[2].y>0.0) q = bend1(q,d0,uBend[2],true); if(uBend[1].y>0.0) q = bend1(q,d0,uBend[1],true); vec4 b = uBend[0]; if(b.y<=0.0) return q; q = bend1(q,d0,b,true); vec3 e = bend1(uBendE,-uBendE.z,b,true), v = q-e; float h = -clamp(-uBendE.z-b.x,0.0,b.y)*b.z; return uBendE+vec3(v.x*cos(h)-v.z*sin(h),v.y,v.x*sin(h)+v.z*cos(h)); }
`;
const Bend = {
  L: [], on: false, eye: [0, 0, 0], head: 0, scrape: 0,
  // 頂点を画面に置くところへ、折り曲げる計算をはさむ（main.js の Render.program から呼ぶ）
  patch(vs) { const n = vs.replace(/uVP\*vec4\((\w+),1\.0\)/g, 'uVP*vec4(bendAt($1),1.0)'); if (n === vs) return vs; const i = n.includes('vec3 pos(float r') ? n.indexOf('float cut(') : n.indexOf('void main('); return n.slice(0, i) + BEND_GLSL + n.slice(i); },
  // j 番目の急カーブ。s 始まり、L 長さ、k 曲がり（右が正）、a 軸の横位置
  get(j) {
    const T = Gorge.turns; if (!T || j < 0) return null; if (T.plan) return T.plan[j] || null; const s = T.first + j * T.every + Gorge.rnd(j, 901) * T.every * 0.22, L = T.R * Math.PI / 2, last = Gorge.ice && Gorge.last; if (T.wild) return this.wild(j, T); if (last && s + L > last.c - 190) return null;
    return { s, L, k: this.side(j) / T.R, a: Gorge.cx(s + L / 2), j };
  },
  // 荒野の曲がりくねった道。ゆるい曲がりから、ヘアピンに近い曲がりまで混ざる
  wild(j, T) { const r = Gorge.rnd(j, 903), R = 36 + Gorge.rnd(j, 904) * 20, h = r < 0.3 ? 0.8 + r : r < 0.75 ? Math.PI / 2 : 1.75 + (r - 0.75), s = T.first + j * T.every + Gorge.rnd(j, 901) * T.every * 0.18, L = R * h; return { s, L, k: this.weave(j, T) / R, a: Gorge.cx(s + L / 2), j }; },
  // 左右どちらへ曲がるか。行きすぎて、道が自分と交わらないようにする
  weave(j) { let H = 0, s = 1; for (let i = 0; i <= j; i++) { if (i < j && !Gorge.rails && Gorge.rope?.skip === i) continue; const r = Gorge.rnd(i, 903), h = r < 0.3 ? 0.8 + r : r < 0.75 ? Math.PI / 2 : 1.75 + (r - 0.75); s = Gorge.rnd(i, 902) < 0.5 ? -1 : 1; if (Math.abs(H + s * h) > 1.9) s = -s; H += s * h; } return s; },
  // 同じ向きは2回まで
  side(j) { const r = (i) => Gorge.rnd(i, 902) < 0.5 ? -1 : 1; return j > 1 && r(j - 1) === r(j - 2) && r(j) === r(j - 1) ? -r(j) : r(j); },
  near(d, back, ahead, fn) { const T = Gorge.turns; if (!T) return; if (T.plan) { for (const b of T.plan) if (b.s < d + ahead && b.s + b.L > d - back) fn(b); return; } for (let j = Math.max(0, Math.floor((d - back - T.first) / T.every) - 2); T.first + j * T.every < d + ahead; j++) { const b = this.get(j); if (b && b.s + b.L > d - back) fn(b); } },
  // カメラの場所を決める。毎回、描く前に呼ぶ
  look(eye) {
    this.eye = eye; this.L = []; this.head = 0; if (!Gorge.turns) return; const d = -eye[2]; let was = null, next = null, then = null; const plan = Gorge.turns.plan; for (let j = 0; ; j++) { if (plan ? j >= plan.length || plan[j].s > d + 900 : Gorge.turns.first + j * Gorge.turns.every > d + 700) break; const b = this.get(j); if (!b) continue; if (b.s <= d) { was = b; this.head += clamp(d - b.s, 0, b.L) * b.k; } else if (!next) next = b; else { then = b; break; } } this.L = [was, next, then];
  },
  load(on) {
    if (!on && !this.on) return; this.on = on; const gl = Render.gl, a = new Float32Array(12); if (on) this.L.forEach((b, i) => { if (b) a.set([b.s, b.L, b.k, b.a], i * 4); }); for (const p of Render.bent) { if (p.flat) continue; gl.useProgram(p.p); gl.uniform4fv(p.u.uBend, a); gl.uniform3fv(p.u.uBendE, this.eye); }
  },
  one(p, d0, b) { if (!b) return p; const q = clamp(d0 - b.s, 0, b.L), h = q * b.k, w = p[0] - b.a, r = -p[2] - b.s - q; return [b.a + (1 - Math.cos(h)) / b.k + w * Math.cos(h) + r * Math.sin(h), p[1], -b.s - Math.sin(h) / b.k + w * Math.sin(h) - r * Math.cos(h)]; },
  // 点が、折り曲げたあとどこに見えるか
  at(p) { if (!Gorge.turns || !this.L.length) return p; const [b, n, m] = this.L, d0 = -p[2]; let q = this.one(this.one(p, d0, m), d0, n); if (!b) return q; const E = this.eye, e = this.one(E, -E[2], b), h = -clamp(-E[2] - b.s, 0, b.L) * b.k; q = this.one(q, d0, b); const x = q[0] - e[0], z = q[2] - e[2]; return [E[0] + x * Math.cos(h) - z * Math.sin(h), q[1], E[2] + x * Math.sin(h) + z * Math.cos(h)]; },
  // 太陽の向き。曲がった分だけ、谷から見て反対へ回る
  sun() { return this.spin(DUNE_SUN, -this.head); },
  spin(v, h) { if (!h) return v; const c = Math.cos(h), s = Math.sin(h); return [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c]; },
  // d から e までに、どれだけ向きが変わるか。曲がり角の向こうの敵は狙えない
  between(d, e) { let h = 0; const lo = Math.min(d, e), hi = Math.max(d, e); this.near(lo, 0, hi - lo, (b) => { h += (clamp(hi - b.s, 0, b.L) - clamp(lo - b.s, 0, b.L)) * b.k; }); return h; },
  // いま曲がっている強さ（-1〜1、右が正）。lead で、少し先を見る
  now(d, lead = 0) { let r = 0; this.near(d, 0, lead + 1, (b) => { r = Math.sign(b.k) * Math.min(1, Math.abs(b.k) * 46) * soft(b.s - lead, b.s + b.L * 0.2, d) * (1 - soft(b.s + b.L * 0.82, b.s + b.L, d)); }); return r; },
  free(d, m = 0) { let r = true; this.near(d, 14 + m, 26 + m, () => { r = false; }); return r; },
  // 曲がる時、外へふくらむ速さ。速いほど強い
  push(d, speed, k = 8.5) { return -this.now(d) * k * Math.min(1.7, (speed / 32) ** 2); },
  tip(d, speed, safe = 1e9) { let t = ''; this.near(d, -4, Math.max(45, speed * 2.4), (b) => { if (t || d > b.s + b.L * 0.5) return; const r = b.k > 0; t = `<b>${r ? '右' : '左'}へ急カーブ！</b>${Touch.on ? `スティックを${r ? '右' : '左'}` : r ? '→' : '←'}で、内側へ寄れ`; if (speed > safe && d < b.s + 4) t = `<b>${r ? '右' : '左'}へ急カーブ！ 速すぎる！</b>加速をやめないと、スピンする`; }); return t; },
  // 近づいた時の合図。外のがけにこすったら、火花と少しのけが
  ride(S, dt, lim) {
    this.near(S.d, 0, Math.max(45, S.speed * 2.4), (b) => { if (S.bendJ === b.j || S.d > b.s) return; S.bendJ = b.j; Sound.tone(0.16, 740, 740, 0.10, 'square'); setTimeout(() => Sound.tone(0.16, 990, 990, 0.14, 'square'), 140); });
    const k = this.now(S.d); this.scrape -= dt; if (Math.abs(k) < 0.5 || Game.dead || S.clear || S.drop) return; if (S.u * -Math.sign(k) < lim - 0.15 || S.speed < 24) return; if (this.scrape > 0) return; this.scrape = 1.6; const p = plus(Player.p, [-Math.sign(k) * 1.2, 1.4, 0]); S.chips(p, 16); S.spark(p, 12, 12); Sound.thud(0.8); Sound.burst(0.4, 1500, 300, 0.4, 'lowpass'); S.hurt(6, Player.p); S.speed *= 0.75; Game.sfx('がけをこすった!', 1);
  },
  // すべりとスピン。速すぎるまま急カーブに入ると後ろがすべり出し（skid 0〜1）、こらえきれないと1回転する（whirl は残りの秒）
  //   切るほど早くすべる。加速をやめれば立て直せる。twirl は体だけの向きで、進む向きや狙いには使わない
  safe: (S) => S.ice ? [40, 45] : [30.5, 36],
  slip(S, dt, c) {
    const T = S.ice ? 1.25 : 1.05, k = this.now(S.d), [lo, hi] = this.safe(S), G = Game; S.grip -= dt; if (G.dead || S.clear || S.drop) { S.whirl = S.skid = S.peak = 0; S.twirl = damp(S.twirl, 0, 9, dt); return; }
    const spray = (n, r) => { if (Math.random() < dt * n) S.puff(plus(Player.p, [(Math.random() - 0.5) * 2.4, 0.2, (Math.random() - 0.3) * 2]), r); };
    if (S.whirl > 0) {
      S.whirl -= dt; const f = clamp(1 - S.whirl / T, 0, 1), e = f * f * (3 - 2 * f) * 0.6 + f * 0.4; S.twirl = lerp(S.twirl0, S.turn * Math.PI * 2, e); c.x = 0; c.fire = c.boost = c.slow = false; S.burst = S.buffer = 0; S.speed = damp(S.speed, lo * 0.42, 3.2, dt); spray(90, S.ice ? 2.6 : 1.5);
      if ((S.squeal -= dt) < 0) { S.squeal = 0.13; Sound.burst(0.22 * (1 - f * 0.7), S.ice ? 4200 : 1500, S.ice ? 1700 : 420, 0.2); }
      if (S.whirl <= 0) { S.whirl = S.twirl = 0; S.grip = 2.5; S.crouch = 0.5; Sound.thud(0.4); } return;
    }
    const over = (S.speed - lo) / (hi - lo), bend = Math.abs(k) > 0.3, x = Math.abs(c.x); if (bend && !S.air && S.grip <= 0 && over > 0) S.skid += clamp(over, 0, 1.1) * (0.65 + 0.95 * x) * dt; else S.skid = Math.max(0, S.skid - (c.slow ? 2.2 : 1.5) * dt);
    if (bend) S.turn = -Math.sign(k); S.peak = Math.max(S.peak, S.skid); S.twirl = damp(S.twirl, (S.turn || 0) * S.skid * 0.75, 10, dt);
    if (S.skid > 0.25) { spray(60 * S.skid, S.ice ? 1.8 : 1.2); if ((S.squeal -= dt) < 0) { S.squeal = 0.12; Sound.burst(0.07 + 0.14 * S.skid, S.ice ? 5200 : 1900, S.ice ? 2600 : 700, 0.16); } }
    if (S.skid >= 1) { S.whirl = T; S.twirl0 = S.twirl; S.skid = S.peak = 0; S.slide += S.turn * 5; G.sfx('スピン!!', 1.5); G.addShake(0.45); Sound.whoosh(1); if (!S.ice) S.squawk([0.09, 0.09, 0.09, 0.3], 1.25, 1, true); for (let i = 0; i < 12; i++) S.puff(plus(Player.p, [(Math.random() - 0.5) * 3, 0.3, (Math.random() - 0.5) * 3]), 1.6); return; }
    if (!bend && S.peak > 0 && S.skid < 0.2) { if (S.peak > 0.45) { G.score += 150; G.sfx('ドリフト成功!! +150', 1.1); Sound.tone(0.12, 880, 1320, 0.16, 'triangle'); } S.peak = 0; }
  },
  warn(S) { return S.whirl > 0 ? '<b>スピン！</b>' + (S.ice ? '立て直すまで、雪崩に注意' : '足がすべった') : S.skid > 0.2 ? `<b>すべる！</b>加速をやめて、立て直せ` : ''; },
  // 外側のがけぎわに立つ、光る矢印
  signs(d) { this.near(d, 30, 260, (b) => { if (b.inner) return; const s = -Math.sign(b.k), n = Gorge.sea ? 5 : 7; for (let i = 0; i < n; i++) { const q = b.s + b.L * (0.02 + i / (n - 1) * 0.9), u = s * (Gorge.wide(q, s) - 1.6), p = Gorge.at(q, u); Dune.put('turnSign', plus(p, [0, -0.3, 0]), Q.mul(Q.yaw(Gorge.yaw(q)), Q.yaw(-s * 0.55)), [-s * 2.1, 1.9, 1.9], { lit: 1, glow: 0.35 + 1.5 * Math.max(0, Math.sin(Game.time * 7 - i * 0.9)) }); } }); },
};
Object.assign(BEASTS, {
  // 矢印の標識。右向きに作り、左の時は裏返す
  turnSign() { const S = new Shape(); S.tube([0, 0, -0.1], [0, 3.3, -0.1], 0.09, 0.07, GUNMETAL, METAL, 8); S.box(0, 2.6, 0, 0.95, 0.72, 0.05, [0.05, 0.05, 0.055], PAINTED); for (const x of [-0.38, 0.22]) for (const y of [-1, 1]) S.tube([x - 0.16, 2.6 + y * 0.46, 0.09], [x + 0.26, 2.6, 0.09], 0.085, 0.085, [1, 0.55, 0.12], LAMP(2.6), 6); return S; },
});
Object.assign(Gorge, { turns: null });
{ const gap = Gorge.gap, things = Gorge.things;
  Gorge.gap = function (k) { const g = gap.call(this, k); return g && this.turns && !Bend.free(g.c, g.h + 18) ? null : g; };      // 急カーブの中と前後には、裂け目も岩も置かない
  Gorge.things = function (k) { const has = this.cells.has(k), L = things.call(this, k); if (has || !this.turns) return L; const F = L.filter((o) => Bend.free(o.d, 12)); this.cells.set(k, F); return F; }; }
