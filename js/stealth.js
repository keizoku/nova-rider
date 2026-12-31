'use strict';
// 基地の潜入を、撃ち合いではなく、隠れてやり過ごす遊びにする（js/spy.js への追加）
//   隠れ方は3つ。低い箱の後ろ（自動でかがむ）、灯りの消えた暗がり、ロッカーの中（完全に見えない）
//   ふだんのボタンは石投げ。落ちた音へ警備兵が見に行く。銃を抜けるのは、見つかった時だけ
//   警備兵は決まった道を回る。物音や人影に気づくと見に行き、何もなければ持ち場へ戻る
const HUSH = { stones: 3, refill: 7, ring: 11, reach: 1.45, lose: 3, hack: 12, dark: 0.6 };
Object.assign(SHAPES, {
  // 隠れられるロッカー。前は -Z。中からは、扉のすき間ごしに外が見える
  locker() {
    const S = new Shape(), C = [0.10, 0.17, 0.19], D = [0.028, 0.032, 0.036]; S.slab(0, 1.25, 0.93, 0.95, 1.25, 0.04, C, WALLM); for (const s of [-1, 1]) { S.slab(s * 0.93, 1.25, 0, 0.04, 1.25, 0.95, C, WALLM); S.slab(s * 0.42, 1.25, 0.1, 0.02, 1.2, 0.8, D, DULL); S.slab(s * 0.68, 1.25, -0.90, 0.235, 1.2, 0.035, C, WALLM); for (let i = 0; i < 4; i++) S.slab(s * 0.68, 1.95 - i * 0.09, -0.94, 0.14, 0.018, 0.008, D, DULL); S.slab(s * 0.51, 1.15, -0.95, 0.018, 0.09, 0.02, STEEL, STEELM); }
    S.slab(0, 2.46, 0, 0.97, 0.05, 0.97, PLANK2, STEELM); S.slab(0, 0.05, 0, 0.95, 0.05, 0.93, PLANK2, STEELM); S.slab(0, 0.45, -0.90, 0.40, 0.37, 0.03, C.map((x) => x * 1.25), WALLM); for (let i = 0; i < 9; i++) S.slab(0, 0.92 + i * 0.155, -0.90, 0.40, 0.030, 0.022, C.map((x) => x * 1.25), WALLM); for (const s of [-1, 1]) S.slab(s * 0.40, 1.3, -0.90, 0.022, 1.15, 0.032, C.map((x) => x * 1.25), WALLM); S.slab(0, 2.34, -0.92, 0.20, 0.022, 0.012, [0.2, 1.0, 0.55], LAMP(2.2)); return S;
  },
  pebble() { const S = new Shape(); S.box(0, 0, 0, 0.05, 0.035, 0.05, [0.35, 0.36, 0.38], METAL); return S; },
});
Object.assign(Depot, {
  lockers: [],
  // 壁ぎわに置く。通り道はふさがない
  stow(R, tight) {
    this.lockers = []; const W = DEPOT.W, H = this.H, m = (x, y) => y * W + x, end = this.goal, D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const o of this.rooms) { const C = []; for (let y = o.k0; y <= o.k1; y++) for (let x = o.i0; x <= o.i1; x++) { if (H[m(x, y)] || this.vents.some((v) => Math.abs(v.i - x) < 2 && (y === v.a - 1 || y === v.b + 1)) || Math.abs(x - o.enter) < 2 && y < o.k0 + 2 || o.leave !== undefined && Math.abs(x - o.leave) < 2 && y > o.k1 - 2 || Math.hypot(x - end[0], y - end[1]) < 1.5 || this.kits.some((k) => { const c = this.cellOf(k.p); return c[0] === x && c[1] === y; })) continue; for (const [a, b] of D4) if (this.h(x - a, y - b) >= 9 && !this.h(x + a, y + b)) C.push([x, y, a, b, R()]); }
      C.sort((a, b) => a[4] - b[4]); const L = [], want = !o.r ? 1 : o.kind === 'core' ? 2 : (o.i1 - o.i0 + 1) * (o.k1 - o.k0 + 1) > 48 ? 3 : 2;
      for (const [x, y, a, b] of C) { if (L.length >= want) break; if (H[m(x, y)] || H[m(x + a, y + b)] || L.some((l) => Math.hypot(l.i - x, l.k - y) < 3.5)) continue; H[m(x, y)] = DEPOT.locker; if (!tight()) { H[m(x, y)] = 0; continue; } const f = [a, 0, -b], p = this.at(x, y); L.push({ i: x, k: y, p, f, yaw: Math.atan2(-f[0], -f[2]), door: plus(p, f, 1.35), room: o.r }); }
      this.lockers.push(...L);
    }
  },
  // その場所の明るさ。0 まっ暗、1 明るい
  bright(p) { let s = 0; for (const l of this.lamps) { if (l.dead) continue; const d2 = (l.p[0] - p[0]) ** 2 + (l.p[2] - p[2]) ** 2 + Math.max(1, l.p[1] - p[1] - 1) ** 2, R2 = l.r * l.r; if (d2 >= R2) continue; const hy = l.p[1] > 4 ? 2.4 : 1, w = hy * (1 - d2 * d2 / (R2 * R2)) ** 2 / (1 + d2 * 0.3) * 2.2 / Math.sqrt(d2) * (l.small ? 0.7 : 1); if (w > 0.015 && this.sees(l.p, p, l.p[1], p[1] + 1.1)) s += w; } return soft(0.03, 0.14, s); },
});
const SpyOld = { reset: Spy.reset, tumble: Spy.tumble, rouse: Spy.rouse, shoot: Spy.shoot, hud: Spy.hud };
Object.assign(Spy, {
  words: { jump: '跳ぶ', eye: '目線', arrive: '月の大要塞へ潜入。', unit: 'm', body: '体力', beam: '石', dash: '走る', still: true },
  reset(keep) { Object.assign(this, { box: null, nearBox: null, stones: HUSH.stones, stoneT: 0, pebbles: [], rings: [], shots: 0, armed: false, held: false, spotted: 0, dodged: 0, light: 1, guest: null }); SpyOld.reset.call(this, keep); },
  veiled() { return !!this.box || !!this.duct || !!this.lean || this.y > CLIMB.tall || this.hide || this.light < 1 - HUSH.dark && this.speed < 5; },

  // ---- 隠れる ----
  lurk(dt, c) {
    const P = Player; this.armed = this.foes.some((e) => e.state === 'fight') || this.hot > 3 || !!this.eyes?.some((e) => e.mode !== 'home'); this.light = damp(this.light, Depot.bright(P.p), 9, dt);
    if (this.box) { const L = this.box; this.inT += dt; P.p = plus(L.p, L.f, 0.30); P.v = [0, 0, 0]; const off = Math.atan2(Math.sin(P.yaw - L.yaw), Math.cos(P.yaw - L.yaw)); P.yaw = L.yaw + clamp(off, -0.75, 0.75); this.push = Math.hypot(c.f, c.s) > 0.5 && this.inT > 0.6 ? (this.push || 0) + dt : 0; if (this.push > 0.35) this.leave(); }
    this.nearBox = this.box || this.busy() || Game.dead ? null : Depot.lockers.find((l) => Math.hypot(l.door[0] - P.p[0], l.door[2] - P.p[2]) < HUSH.reach) || null;
    if (this.stones < HUSH.stones && (this.stoneT += dt) > HUSH.refill) { this.stoneT = 0; this.stones++; }
    if (!this.armed && c.fire && !this.held && !this.box && !this.busy() && !Game.dead && !this.clear && this.rollT < 0) this.lob(); this.held = c.fire;
    for (const s of this.pebbles) { s.t += dt; if (s.rest) continue; s.v[1] -= 14 * dt; const q = plus(s.p, s.v, dt); if (Depot.over([q[0], 0, s.p[2]]) > q[1]) s.v[0] *= -0.25; if (Depot.over([s.p[0], 0, q[2]]) > q[1]) s.v[2] *= -0.25; s.p = plus(s.p, s.v, dt); if (s.p[1] < 0.05) { s.p[1] = 0.05; if (!s.hit) { s.hit = true; Sound.tone(0.16, 1900, 1500, 0.07, 'triangle'); Sound.burst(0.18, 4200, 1800, 0.05); setTimeout(() => Sound.tone(0.08, 1700, 1300, 0.06, 'triangle'), 130); this.rings.push({ p: s.p.slice(), t: 0 }); this.lure(s.p, HUSH.ring); } s.v = [s.v[0] * 0.45, -s.v[1] * 0.35, s.v[2] * 0.45]; if (Math.abs(s.v[1]) < 0.5) s.rest = true; } }
    this.pebbles = this.pebbles.filter((s) => s.t < 9); for (const r of this.rings) r.t += dt; this.rings = this.rings.filter((r) => r.t < 0.9);
    if (this.noise > 0 && (this.noisy = (this.noisy || 0) - dt) < 0) { this.noisy = 0.5; this.lure(P.p, this.noise, true); }
    // そばを通りすぎたら、やり過ごせた
    for (const e of this.foes) { if (e.state === 'fight') { e.close = false; continue; } const l = Math.hypot(e.p[0] - P.p[0], e.p[2] - P.p[2]); if (l < 4.5 && this.veiled() && !(e.hold > 0) && (this.duct || Depot.sees(e.p, this.box ? this.box.door : P.p, 1.6, 1.7 + this.y))) e.close = true; if (e.close && l > 6.5) { e.close = false; if (e.note < 0.3) { this.dodged++; Game.score += 150; Game.sfx('やり過ごした!', 1.2); Sound.tone(0.08, 620, 930, 0.16, 'sine'); } } }
  },
  enter(L) { const P = Player; this.box = L; this.inT = this.push = 0; L.seen = this.foes.some((e) => e.state === 'fight' && e.lostT < 0.5 && Math.hypot(e.p[0] - P.p[0], e.p[2] - P.p[2]) < 13); P.p = plus(L.p, L.f, 0.30); P.v = [0, 0, 0]; P.yaw = L.yaw; P.pitch = 0; this.speed = 0; this.cam = null; Sound.burst(0.16, 1500, 500, 0.12, 'lowpass'); Sound.tone(0.07, 260, 170, 0.12, 'square'); },
  leave() { const L = this.box; if (!L) return; this.box = null; Player.p = plus(L.p, L.f, 1.5); Player.p[1] = 0; Depot.slide(Player.p); Player.v = [0, 0, 0]; this.cam = null; this.rollCool = 0.3; Sound.burst(0.14, 900, 1800, 0.12, 'lowpass'); },
  tumble(c) { if (Game.dead) return; if (this.box) { if (this.inT > 0.25) this.leave(); return; } if (this.nearBox && this.rollT < 0) { this.enter(this.nearBox); return; } SpyOld.tumble.call(this, c); },

  // ---- 物音 ----
  lob() { if (this.stones < 1) { Sound.empty(); return; } this.stones--; const d = this.dir(Player.yaw); this.pebbles.push({ p: plus(plus(Player.p, [0, 1.5, 0]), d, 0.4), v: [d[0] * 10.5, 3.6 + Player.pitch * 7, d[2] * 10.5], t: 0 }); this.tossT = 0.35; Sound.whoosh(0.15); },
  // 音のした所へ、聞こえた兵が見に行く
  lure(p, r, vague) { const D = Depot.field(Depot.cellOf(p)), W = DEPOT.W; for (const e of this.foes) { if (e.state === 'fight' || e.hold > 0 || Math.hypot(e.p[0] - p[0], e.p[2] - p[2]) > r) continue; const [i, k] = Depot.cellOf(e.p), n = D[k * W + i]; if (n >= 0 && n * 2 < r * 1.5) this.seek(e, p, D, vague ? 1.6 : 2.6); } },
  seek(e, p, D = Depot.field(Depot.cellOf(p)), t = 2.6) { if (!e.hunt || Game.time - (e.heard || 0) > 2) { Sound.tone(0.09, 480, 720, 0.16, 'triangle'); e.pause = 0.5; } e.heard = Game.time; e.hunt = { p: p.slice(), D, t }; e.wait = 0; },
  // 見回り。部屋の中の3か所を、順に回る
  stroll(e) { const n = e.room; if (e.path !== n) { e.path = n; const S = Depot.spots.filter(([, k]) => k >= n.k0 && k <= n.k1); e.stops = []; for (let q = 0; q < 60 && e.stops.length < 3; q++) { const c = S[Math.random() * S.length | 0]; if (q > 45 || e.stops.every((o) => Math.hypot(o[0] - c[0], o[1] - c[1]) > 3)) e.stops.push(c); } e.leg = 0; } const c = e.stops[e.leg++ % e.stops.length]; e.goal = c; e.field = Depot.field(c, !!e.back); },
  // 気づいていない間の動き。返り値は [向き, 速さ]
  calm(e, dt, l, to, clearV, a, face) {
    const n = Game.wave, P = Player, S = SPY, dark = 1 - this.light, run = this.speed > 5, sees = clearV && !this.clear && a < S.cone && l < S.see * (1 - 0.5 * dark) * (this.hide ? 0.85 : 1); let go = null, sp = 0;
    if (sees) e.note = Math.min(1, e.note + dt * (l < 3 ? 1.6 : lerp(1.1, 0.30, l / S.see)) * lerp(1, 0.38, dark) * (this.hide ? 0.7 : 1) * (run ? 1.5 : this.speed < 0.5 ? 0.75 : 1) * (1 + Math.min(10, n) * 0.025) * this.shy(l)); else e.note = Math.max(0, e.note - dt * 0.30);
    if (l < 1.05 && this.y < 1.2 && !this.busy() && !this.box && !this.clear && !Game.dead) { e.note = Math.max(e.note, 0.45); e.alertY = to; }
    if (e.note >= 1) { this.rouse(e); return [null, 0]; } if (sees) e.alertY = to;
    if (e.pause > 0) { e.pause -= dt; if (e.hunt) face(Math.atan2(e.p[0] - e.hunt.p[0], e.p[2] - e.hunt.p[2]), 3); return [null, 0]; }
    if (e.note > 0.3 && (sees || !e.hunt)) { face(e.alertY ?? to, 2.6); if (!e.huh) { e.huh = true; Sound.tone(0.10, 480, 720, 0.16, 'triangle'); } if (e.note > 0.55 && sees && !e.hunt) this.seek(e, P.p, undefined, 2.2); return [null, 0]; }
    e.huh = false;
    if (e.hunt) { const d = Math.hypot(e.p[0] - e.hunt.p[0], e.p[2] - e.hunt.p[2]) < 1.2 ? null : Depot.downhill(e.hunt.D, e.p); if (d) return [d, e.guest ? 2.7 : 2.2, face(Math.atan2(-d[0], -d[2]), 4)]; e.hunt.t -= dt; e.yaw += Math.sin(e.t * 1.7 + e.seed) * 1.7 * dt; if (e.hunt.t <= 0) { e.hunt = null; e.back = true; if (e.guest) { e.room = Depot.rooms[Depot.rooms.length - 2]; } this.stroll(e); } return [null, 0]; }
    if (e.wait > 0) { e.wait -= dt; e.yaw += Math.sin(e.t * 1.2 + e.seed) * 0.9 * dt; return [null, 0]; }
    const d = Depot.downhill(e.field, e.p); if (d) { go = d; sp = 1.55; face(Math.atan2(-d[0], -d[2]), 3); } else { const [, k] = Depot.cellOf(e.p); if (k >= e.room.k0 && k <= e.room.k1) e.back = false; e.wait = 1.4 + Math.random() * 1.8; this.stroll(e); } return [go, sp];
  },
  rouse(e) { if (e.state === 'fight') return; const first = !this.foes.some((o) => o.state === 'fight') && this.hot <= 0; e.hunt = null; e.close = false; if (first) { this.spotted++; Game.harm += 12; } SpyOld.rouse.call(this, e); },
  shoot() { this.shots++; Game.harm += 1; SpyOld.shoot.call(this); this.lure(Player.p, 16); },
  // 見失った兵は、最後に見た所を調べてから戻る
  lose(e) { e.state = 'walk'; e.note = 0.2; e.lastD = null; e.back = true; this.seek(e, e.last || e.p, undefined, 3.5); if (!this.foes.some((o) => o.state === 'fight')) { this.hot = Math.min(this.hot, 1.5); Game.sfx('見失ったようだ……', 1.05); } },
  drag(e) { const L = this.box; L.seen = false; this.leave(); Game.inv = 0; this.hurt(16, this.chest()); Game.sfx('引きずり出された!!', 1.3); Sound.clank(); e.cool = 0.9; },

  // 奥の端末。離れても進みは残る。途中で見回りが来るので、隠れてやり過ごす
  goal(dt) {
    if (this.clear || Game.trip > 0) return; const G = Game, g = Depot.at(...Depot.goal), d = Math.hypot(g[0] - Player.p[0], g[2] + 1.5 - Player.p[2]); this.hacking = d < 2.2 && !this.box && this.rollT < 0 && this.y < 0.5; if (!this.hacking) return;
    if (!this.hackT) G.banner('データを抜き出し中', '離れても、続きからできる。だれか来たら隠れろ'); const was = this.hackT; this.hackT += dt; if (Math.floor(was * 2) !== Math.floor(this.hackT * 2)) Sound.tone(0.022, 900 + (this.hackT * 2 | 0) % 5 * 160, 1200, 0.04, 'sine');
    if (this.hackT > 2 && !this.guest) { const e = this.send(Depot.rooms[Depot.rooms.length - 1], 'ward'), o = Depot.doors[Depot.doors.length - 1]; e.p = plus(o.p, [0, 0, 2.2]); if (Depot.over(e.p)) e.p = o.p.slice(); e.guest = true; e.hold = 1.2; e.p[1] = 0; this.guest = e; e.hunt = { p: plus(g, [0, 0, 2]), D: Depot.field([Depot.goal[0], Depot.goal[1] - 1]), t: 4 }; e.heard = 1e9; G.sfx('足音が近づいてくる……', 1.2); for (const t of [0, 420, 840, 1260, 1680]) setTimeout(() => Sound.burst(0.10 + t / 16000, 700, 220, 0.07, 'lowpass'), t); }
    if (this.hackT >= HUSH.hack) { this.clear = 2.8; Sound.heal(); const ghost = !this.spotted, pure = !this.shots; G.score += 500 + (ghost ? 1500 : 0) + (pure ? 500 : 0); G.banner(G.label() + ' 突破!!', ghost ? `だれにも気づかれなかった！ +2000${this.dodged ? ` ・ やり過ごした ${this.dodged}回` : ''}` : pure ? '一発も撃たずに到達！ +500' : `データを手に入れた ・ 得点 ${G.score}`); for (const e of this.foes) { e.state = 'walk'; e.note = e.windup = 0; e.hunt = null; e.room = Depot.roomOf(e.p); this.stroll(e); } }
  },

  // ---- 見せる ----
  drawHush(t, blobs) {
    const D = Depot, X = Cosmos, P = Player; for (const l of D.lockers) { if (Math.abs(l.p[2] - P.p[2]) > 36) continue; const on = l === this.nearBox || l === this.box; D.put('locker', l.p, Q.yaw(l.yaw), 1, { glow: on ? 2 : 1 }); X.light(plus(plus(l.p, [0, 2.34, 0]), l.f, 0.98), on ? 0.30 : 0.14, on ? [0.1, 1.3, 0.6] : [0.02, 0.30, 0.14]); }
    for (const s of this.pebbles) D.put('pebble', s.p, Q.yaw(s.t * (s.rest ? 0 : 9)), 1, { glow: 1 }); for (const r of this.rings) { const k = r.t / 0.9; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, q = k * 5; X.light(plus(r.p, [Math.cos(a) * q, 0.04, Math.sin(a) * q]), 0.03, [0.5, 1.6, 2.4].map((x) => x * (1 - k)), 0, [-Math.sin(a) * 0.1 * (1 + q), 0, Math.cos(a) * 0.1 * (1 + q)]); } }
    // 警備兵に見える範囲を、床に点で示す
    for (const e of this.foes) { if (e.hold > 0 || e.state === 'fight' || Math.hypot(e.p[0] - P.p[0], e.p[2] - P.p[2]) > 24) continue; const c = e.note > 0.3 || e.hunt ? [3.2, 1.7, 0.15] : [0.25, 1.5, 1.9]; if (!e.call && !e.plain) for (let i = -14; i <= 14; i++) { const y = e.yaw + i / 14 * SPY.cone, d = [-Math.sin(y), 0, -Math.cos(y)]; let r = 1; while (r < SPY.see && !D.over(plus(e.p, d, r))) r += 0.5; for (let s = Math.abs(i) === 14 ? 1.2 : r - 0.35; s < r; s += 0.36) X.light(plus(plus(e.p, d, s), [0, 0.05, 0]), 0.055, c); } if (e.hunt) { const m = plus(e.p, [0, 2.5 * e.size, 0]); for (let i = 0; i < 7; i++) { const a = -2.6 + i * 0.62; X.light(plus(m, V.norm(Game.cam.right).map((x, j) => x * Math.cos(-a) * 0.09 + (j === 1 ? Math.sin(-a) * 0.09 : 0))), 0.028, [4.5, 2.8, 0.3]); } X.light(plus(m, [0, -0.16, 0]), 0.03, [4.5, 2.8, 0.3]); X.light(plus(m, [0, -0.27, 0]), 0.035, [4.5, 2.8, 0.3]); } }
  },
  hud() {
    SpyOld.hud ? SpyOld.hud.call(this) : Speeder.hud.call(this); const run = this.noise > 0, [s, k] = this.box ? ['ロッカーの中', 'ok'] : this.duct ? ['空気口の中', 'ok'] : this.mix ? ['人ごみの中', 'ok'] : run ? ['足音がひびいている', 'bad'] : this.hide ? ['物かげ', 'ok'] : this.lean ? ['壁ぎわ', 'ok'] : this.y > CLIMB.tall ? ['高い所', 'ok'] : this.light < 1 - HUSH.dark ? ['暗がり', 'ok'] : ['見えやすい', 'mid'], v = $('veil'); if (this.vk !== s || v.hidden || v._by !== this) { this.vk = s; v._by = this; v.hidden = false; v.innerHTML = `気配<b>${s}</b>`; v.className = k; }
    const j = this.can?.[1] || '跳ぶ', b = this.armed ? '銃' : '石'; if (this.jw !== j || this.words.jump !== j) { this.jw = this.words.jump = j; document.querySelector('#touch .jump').textContent = j; } if (this.words.beam !== b) { this.words.beam = b; $('beam').textContent = b; }
  },
  ready() { return this.hacking ? this.hackT / HUSH.hack : this.seen; },
  tips() {
    const T = Touch.on, P = Player, sp = T ? '「隠れる」' : 'スペース', fight = this.foes.some((e) => e.state === 'fight'), near = this.foes.some((e) => !(e.hold > 0) && e.state !== 'fight' && Math.hypot(e.p[0] - P.p[0], e.p[2] - P.p[2]) < 9);
    if (this.box) return this.box.seen ? `<b>入る所を見られた！</b>${T ? '「出る」' : 'スペース'}で出て逃げろ` : near ? '<b>息をひそめろ</b>通りすぎるのを待つ' : `<b>ロッカーの中</b>${T ? '「出る」' : 'スペース'}か、前へ進むと出る`;
    if (fight) return `<b>見つかった！</b>走って角を曲がり、姿を消せ。銃は最後の手段`; if (this.nearBox) return `<b>ロッカー</b>${sp}で中に隠れる`;
    if (this.hacking) return `<b>データを抜き出し中 ${Math.min(100, Math.round(this.hackT / HUSH.hack * 100))}%</b>離れても、続きからできる`; if (this.guest && !this.clear && this.guest.hunt) return '<b>見回りが来た！</b>ロッカーか、物かげへ';
    if (this.foes.some((e) => e.note > 0.25)) return '<b>怪しまれている！</b>灯りから外れて、物かげへ'; if (this.foes.some((e) => e.hunt && near)) return '<b>調べに来る</b>音のした所から離れろ';
    if (Depot.beams.some((b) => b.live && Math.abs(Depot.at(b.i, b.k)[2] - P.p[2]) < 5 && Depot.at(b.i, b.k)[2] < P.p[2])) return '<b>赤い光線</b>消えている間に通り抜けろ。転がれば、ふれずに抜けられる';
    if (this.hide && this.tip < 60) return '<b>物かげ</b>箱の向こうからは見えない。まわりこまれないように'; if (this.light < 1 - HUSH.dark && this.tip < 60) return '<b>暗がり</b>見つかりにくい。近くでは気づかれる';
    return this.tip < 8 ? (T ? '<b>気配を消して進め</b>左のスティックで歩き、右側をなぞって見回す' : '<b>気配を消して進め</b>↑↓ で歩き、←→ かマウスで見回す。A D で横歩き') : this.tip < 16 ? '<b>やり過ごせ</b>床の光る線の内側が、警備兵に見える範囲。入らずに、後ろを抜ける' : this.tip < 24 ? `<b>石を投げる</b>${T ? '「石」' : 'クリックか E'}。落ちた音の方へ、警備兵が見に行く` : this.tip < 31 ? `<b>走ると足音がひびく</b>歩けば聞こえない` : '';
  },
});
