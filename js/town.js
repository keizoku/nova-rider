'use strict';
// 敵に支配された夜の町。隠れ方や登り方は基地と同じ（js/spy.js、js/stealth.js、js/climb.js）。町の形と、探照灯、脱出の門はここ
//   空がある。月の光が、建物の影を落とす。屋根は、箱やはしごから上がって、跳び移れる
//   区画ごとに見回りの兵がいて、塔の探照灯が通りをなでる。塔に登れば、灯りを切れる
const MOON = V.norm([0.52, 0.74, 0.43]), TOWN = { W: 17, low: 2.75, mid: 4.125, high: 5.5, tower: 6.875, beam: 1.75 };
Object.assign(SHAPES, {
  // 敵の旗。上のはしが y=0
  bannerT() { const S = new Shape(), C = [0.26, 0.018, 0.014]; S.slab(0, -1.05, 0, 0.42, 1.05, 0.012, C, DULL); S.slab(0, 0.0, 0, 0.50, 0.03, 0.03, GUNMETAL, STEELM); for (const s of [-1, 1]) { S.slab(s * 0.36, -1.05, 0.004, 0.012, 1.0, 0.012, [0.5, 0.42, 0.30], DULL); for (let i = 0; i < 3; i++) S.box(s * 0.11, -0.72 - i * 0.24, 0.006, 0.14, 0.035, 0.012, [0.62, 0.56, 0.45], DULL); } return S; },
  // 探照灯の頭。前は -Z
  dome() { const S = new Shape(); S.box(0, 0, 0.05, 0.42, 0.40, 0.34, GUNMETAL, DULL); S.slab(0, 0, -0.32, 0.34, 0.32, 0.02, [1, 0.94, 0.8], LAMP(3)); S.slab(0, 0, -0.30, 0.40, 0.38, 0.03, STEEL, STEELM); S.slab(0, -0.62, 0.05, 0.10, 0.30, 0.10, STEEL, STEELM); return S; },
});
Object.assign(Depot, {
  buildTown(seed, wave) {
    const R = makeRng(seed * 6007 + 71), W = DEPOT.W = TOWN.W, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), N = 2 + Math.min(2, Math.floor(wave / 4)), deep = 9, L = this.L = 4 + (N + MARKET.n) * deep + this.roofRows + 1, H = this.H = new Float32Array(W * L), at = (i, k) => k * W + i, T = TOWN;
    this.x0 = -W; Object.assign(this, { rooms: [], doors: [], drums: [], lamps: [], beams: [], kits: [], doorAt: new Map(), seed, sky: true, vents: [], ladders: [], tower: null, lockers: [], beacons: [], houses: [], flags: [], lines: [] });
    for (let k = 0; k < L; k++) for (let i = 0; i < W; i++) if (!i || !k || i === W - 1 || k === L - 1) H[at(i, k)] = 9; const mid = 8, gate = ri(5, 11); this.goal = [gate, L - 2]; this.gate = this.at(gate, L - 1);
    const tight = () => { const D = this.field([mid, 1]); for (let c = 0; c < H.length; c++) if (!H[c] && D[c] < 0) return false; return true; };
    this.rooms.push({ r: 0, i0: 1, i1: W - 2, k0: 1, k1: 3, kind: 'town', enter: mid, leave: mid });
    for (let r = 0; r < N; r++) {
      const k0 = 4 + r * deep, room = { r: r + 1, i0: 1, i1: W - 2, k0, k1: k0 + deep - 1, kind: 'town', enter: mid, leave: mid }; this.rooms.push(room);
      // 横に3〜4軒。間は路地
      let x = 1, n = 0; const tw = r % 2 === 0 ? ri(1, 2) : -1; while (x < W - 1) {
        let w = Math.min(ri(3, 4), W - 1 - x); if (W - 1 - x - w === 1) w++; const plaza = n !== tw && R() < 0.16, d = ri(5, 6), a = k0 + (d < 6 ? ri(0, 1) : 0), h = n !== tw && R() < 0.30 ? [9.625, 11, 13.75][ri(0, 2)] : [T.low, T.low, T.mid, T.mid, T.high][ri(0, 4)], hs = { i0: x, i1: x + w - 1, k0: a, k1: a + d - 1, h, hue: ri(0, 4), n: this.houses.length };
        if (plaza) { for (let q = 0; q < 5; q++) { const i = ri(x, x + w - 1), k = ri(a, a + d - 1); H[at(i, k)] = DEPOT.low; } }
        else { this.houses.push(hs); const lowside = h > T.low && R() < 0.8 ? (R() < 0.5 ? 0 : 1) : -1; for (let k = hs.k0; k <= hs.k1; k++) for (let i = hs.i0; i <= hs.i1; i++) H[at(i, k)] = lowside === 0 && k < hs.k0 + 2 || lowside === 1 && k > hs.k1 - 2 ? (h > T.high ? T.high : h - 1.375) : h; }
        if (n === tw && !plaza) { const i = x + (w >> 1), k = a + 2; H[at(i, k)] = T.tower; const t = this.at(i, k); this.beacons.push({ i, k, p: [t[0], T.tower, t[2]], off: false, s: R() * 9, room: r + 1, live: wave > 1 || r > 0, note: 0 }); }
        x += w + 1; n++;
      }
    }
    this.bazaar(N, R, tight); this.erect(N, R);
    // 屋根へ上がる箱とはしご。どの家にも、できるだけ1つ
    for (const o of this.houses) { if (o.bz) continue; const C = []; for (let k = o.k0; k <= o.k1; k++) for (const [i, a] of [[o.i0 - 1, 1], [o.i1 + 1, -1]]) C.push([i, k, a, 0]); for (let i = o.i0; i <= o.i1; i++) for (const [k, b] of [[o.k0 - 1, 1], [o.k1 + 1, -1]]) C.push([i, k, 0, b]); C.sort(() => R() - 0.5); let done = 0; for (const [i, k, a, b] of C) { if (done > (R() < 0.5 ? 1 : 0)) break; if (this.h(i, k) || this.ladders.some((l) => { const c = this.cellOf(l.p); return c[0] === i && c[1] === k; })) continue; const top = this.h(i + a, k + b); if (top === T.low && R() < 0.6) { H[at(i, k)] = DEPOT.low; if (!tight()) H[at(i, k)] = 0; else done++; } else if (top <= T.high) { this.ladder(i + a, k + b, -a, -b); done++; } } }
    for (const b of this.beacons) { const C = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, c]) => this.h(b.i + a, b.k + c) < 6 && this.h(b.i + a, b.k + c) > 2); if (C.length) this.ladder(b.i, b.k, ...C[Math.floor(R() * C.length)]); }
    this.rig(); for (let q = 0, m = 0; q < 200 && m < N * 4; q++) { const i = ri(1, W - 2), k = ri(4, this.market.k0 - 1); if (H[at(i, k)] || this.ladders.some((l) => { const c = this.cellOf(l.p); return Math.abs(c[0] - i) + Math.abs(c[1] - k) < 1; })) continue; H[at(i, k)] = DEPOT.low; if (!tight()) { H[at(i, k)] = 0; continue; } m++; }
    this.roofing(R, wave);
    // 街灯。壁から出た腕の先
    for (const o of this.houses) for (const side of [0, 1]) { if (o.bz || R() < 0.45) continue; const i = ri(o.i0, o.i1), k = side ? o.k1 + 1 : o.k0 - 1; if (this.h(i, k) >= 2) continue; const p = this.at(i, k), s = side ? 1 : -1; this.lamps.push({ p: [p[0], 2.55, p[2] + s * 0.35], wall: [p[0], 2.75, p[2] + s * 1], c: R() < 0.7 ? [5.2, 2.7, 0.95] : [2.6, 3.3, 3.6], r: 10, dead: R() < 0.2, flick: R() < 0.12, s: R() * 9, small: true }); }
    for (const o of this.houses) if (!o.bz && R() < 0.5) { const i = ri(o.i0, o.i1), side = R() < 0.5, k = side ? o.k1 : o.k0; if (this.h(i, k) > 2.7 && this.h(i, side ? k + 1 : k - 1) < 2) { const p = this.at(i, k); this.flags.push({ p: [p[0], this.h(i, k) - 0.25, p[2] + (side ? -1.06 : 1.06)], yaw: side ? Math.PI : 0, s: R() * 9 }); } }
    for (const r of [2, N + 1]) for (let q = 0; q < 40; q++) { const o = this.rooms[r], i = ri(1, W - 2), k = ri(o.k0, o.k1); if (!H[at(i, k)]) { this.kits.push({ p: this.at(i, k) }); break; } }
    { const g = this.gate; this.lamps.push({ p: [g[0], 2.8, g[2] + 1.6], wall: null, c: [0.9, 3.6, 1.8], r: 9, s: 1, small: true, gate: true }); }
    this.glow(R); this.spots = []; for (let k = 1; k < L - 1; k++) for (let i = 1; i < W - 1; i++) if (!H[at(i, k)] && !(this.inRoofs(k) && k < this.roofs.k1 - 4)) this.spots.push([i, k]); this.dirty = this.gridDirty = true;
  },
  moonlit(p) { const q = [p[0], p[1] + 1.1, p[2]]; for (let s = 0.4; s < 13; s += 0.6) { const a = plus(q, MOON, s); if (this.over(a) > a[1]) return false; } return true; },
  shapeTown() {
    const S = new Shape(), W = DEPOT.W, R = makeRng(this.seed + 9), HUE = [[0.30, 0.245, 0.185], [0.25, 0.225, 0.20], [0.33, 0.29, 0.23], [0.235, 0.185, 0.145], [0.28, 0.27, 0.25], [0.40, 0.23, 0.10], [0.42, 0.29, 0.17], [0.36, 0.17, 0.10], [0.43, 0.35, 0.24]], M = [0.85, 0, 0], MW = [0.80, 0, 0], one = (p, u, w, n, col, mat) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) S.d.push(...p.map((x, i) => x + u[i] * a + w[i] * b), ...n, ...col, ...mat); }, DARK = [0.018, 0.02, 0.026], WOOD = [0.14, 0.085, 0.045];
    const hs = (i, k) => this.houses.find((o) => i >= o.i0 && i <= o.i1 && k >= o.k0 && k <= o.k1);
    for (let k = 0; k < this.L; k++) for (let i = 0; i < W; i++) {
      const h = this.H[k * W + i], c = this.at(i, k), o = hs(i, k), rim = h === 9, col = o ? HUE[o.hue] : HUE[(i * 3 + k >> 3) % 5];
      if (h < 2) one([c[0], 0, c[2]], [1, 0, 0], [0, 0, 1], [0, 1, 0], ...(this.inMarket(k) ? [[0.075, 0.072, 0.075], [0.20, 0.05, 0]] : [[0.105, 0.10, 0.095], [0.40, 0.05, 0]])); else one([c[0], h, c[2]], [1, 0, 0], [0, 0, 1], [0, 1, 0], o && o.old ? [0.17, 0.062, 0.034] : col.map((x) => x * 0.62), [0.9, 0, 0]);
      if (this.stalls.has(k * W + i)) { this.stall(S, c, R); continue; }
      if (h === DEPOT.low) { const C = [[0.17, 0.10, 0.05], [0.10, 0.12, 0.09], [0.15, 0.13, 0.10]][R() * 3 | 0]; S.slab(c[0], 0.68, c[2], 0.90, 0.64, 0.90, C, MW); for (const y of [0.10, 0.68, 1.28]) S.slab(c[0], y, c[2], 0.96, 0.07, 0.96, WOOD, MW); for (const a of [-1, 1]) for (const b of [-1, 1]) S.slab(c[0] + a * 0.90, 0.68, c[2] + b * 0.90, 0.07, 0.66, 0.07, WOOD, MW); continue; } if (h < 2) continue;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = i + a, K = k + b; if (X < 0 || K < 0 || X >= W || K >= this.L) continue; const g = this.h(X, K); if (g >= h) continue; const y0 = g < 2 ? 0 : g, nx = a, nz = -b, x = c[0] + a, z = c[2] - b, U = a ? [0, 0, 1] : [1, 0, 0], put = (u, y, d, w, hh, t, cc, mat) => S.slab(x + nx * d + U[0] * u, y, z + nz * d + U[2] * u, a ? t : w, hh, a ? w : t, cc, mat);
        one([x, (h + y0) / 2, z], U, [0, (h - y0) / 2, 0], [nx, 0, nz], col, M); put(0, h - 0.06, 0.03, 1.04, 0.08, 0.07, col.map((q) => q * 0.72), M); if (!y0) put(0, 0.18, 0.02, 1, 0.18, 0.04, col.map((q) => q * 0.45), M);
        const lad = this.ladders.some((l) => { const q = this.cellOf(l.p); return q[0] === X && q[1] === K && Math.abs(l.f[0] + a) + Math.abs(l.f[2] - b) < 0.1; }), gate = rim && (k === this.L - 1 && i === this.goal[0] || !k && i === this.rooms[0].enter); if (lad) continue;
        if (gate) { one([x, 1.3, z + nz * 0.02], U, [0, 1.3, 0], [nx, 0, nz], [0.004, 0.006, 0.01], [1, 0, 0]); for (const s of [-1, 1]) put(s * 0.95, 1.4, 0.06, 0.12, 1.4, 0.14, STEEL, STEELM); put(0, 2.75, 0.06, 1.1, 0.14, 0.14, STEEL, STEELM); put(0, 2.75, 0.21, 0.7, 0.035, 0.01, k ? [0.15, 1.0, 0.45] : [1.0, 0.55, 0.2], LAMP(k ? 3 : 1)); continue; }
        // 窓と扉。灯りのついた窓は、まばらに
        for (let y = y0 + 1.55; y < h - 0.7; y += 1.45) { const q = R(); if (y === y0 + 1.55 && !y0 && q < 0.17) { put(0, 1.05, 0.02, 0.50, 1.05, 0.03, WOOD.map((v) => v * 0.7), MW); for (const s of [-1, 1]) put(s * 0.56, 1.08, 0.04, 0.07, 1.10, 0.06, col.map((v) => v * 0.6), M); put(0, 2.16, 0.04, 0.63, 0.07, 0.07, col.map((v) => v * 0.6), M); put(0.36, 1.0, 0.06, 0.03, 0.03, 0.02, STEEL, METAL); break; }
          if (q > 0.62) continue; const lit = R() < (rim ? 0.30 : 0.22), w = 0.30 + R() * 0.12, e = lit ? (R() < 0.8 ? [1.0, 0.50, 0.16] : [0.45, 0.7, 0.9]) : DARK; put(0, y, 0.012, w, 0.44, 0.015, e, lit ? LAMP(0.26) : [0.12, 0.2, 0]); put(0, y, 0.03, 0.018, 0.44, 0.02, WOOD, MW); put(0, y + 0.02, 0.03, w, 0.016, 0.02, WOOD, MW); put(0, y - 0.48, 0.07, w + 0.10, 0.04, 0.10, col.map((v) => v * 0.7), M); put(0, y + 0.49, 0.04, w + 0.08, 0.05, 0.06, col.map((v) => v * 0.7), M); if (R() < 0.6) for (const s of [-1, 1]) put(s * (w + 0.19), y, 0.035, 0.17, 0.45, 0.022, [[0.06, 0.10, 0.09], [0.13, 0.07, 0.04], [0.07, 0.08, 0.11]][o ? o.hue % 3 : 0], MW); }
        const q = R(); if (q < 0.10) S.tube([x + nx * 0.07 + U[0] * 0.85, y0, z + nz * 0.07 + U[2] * 0.85], [x + nx * 0.07 + U[0] * 0.85, h, z + nz * 0.07 + U[2] * 0.85], 0.05, 0.05, RUST, STEELM, 8); else if (q < 0.17 && !y0) { const C = R() < 0.5 ? [0.16, 0.05, 0.03] : [0.05, 0.09, 0.10]; for (let j = 0; j < 5; j++) put(0, 2.38 - j * 0.07, 0.12 + j * 0.18, 0.95, 0.02, 0.10, C, MW); }
      }
      if (o && !o.old && h > 2.7 && R() < 0.10) { S.slab(c[0] + 0.3, h + 0.35, c[2], 0.32, 0.35, 0.26, STEEL, STEELM); } else if (o && !o.old && h < 6 && R() < 0.06) { S.tube([c[0], h, c[2]], [c[0], h + 2.2, c[2]], 0.025, 0.015, STEEL, METAL, 6); S.slab(c[0], h + 1.9, c[2], 0.4, 0.012, 0.012, STEEL, STEELM); S.slab(c[0], h + 1.6, c[2], 0.28, 0.012, 0.012, STEEL, STEELM); }
    }
    for (const l of this.lamps) if (l.wall) { S.tube(l.wall, plus(l.p, [0, 0.25, 0]), 0.03, 0.03, GUNMETAL, STEELM, 6); S.tower(l.p[0], l.p[2], [[l.p[1] + 0.28, 0.04], [l.p[1] + 0.2, 0.10], [l.p[1] + 0.06, 0.20]], GUNMETAL, STEELM, 12); }
    for (const l of this.ladders) this.rungs(S, l); return S;
  },
});
const BrightOld = Depot.bright; Depot.bright = function (p) { const b = BrightOld.call(this, p); return this.sky ? Math.max(b, this.moonlit(p) ? 0.5 : 0) : b; };

const Town = {
  __proto__: Spy, words: { ...Spy.words, arrive: '夜の町へ潜入。' }, cockpit: false, gone: 0,
  layout(n) { Depot.buildTown(Math.random() * 1e6 | 0, n); this.watch = 0; this.time = 0; this.pathOf = null; },
  begin() { const n = Game.wave, R = Math.random; for (const o of Depot.rooms) if (o.r) for (let i = 0, m = 1 + (R() < Math.min(0.75, 0.08 * n) ? 1 : 0) + (n > 7 && R() < 0.35 ? 1 : 0); i < m; i++) this.send(o, 'ward'); for (const e of this.foes) if (e.p[2] > -14) e.p = Depot.at(...Depot.spots.filter(([, k]) => k > 8 && k < 13)[0]); },
  step(dt, c) { Spy.step.call(this, dt, c); SPY.see *= 0.88; this.time += this.clear ? 0 : dt; if (!Game.dead) this.sweep(dt); },
  // 探照灯が向いている、地面の点
  spotAt(b, t = Game.time) { const s = b.s, k = b.p[2] - 1 + Math.sin(t * 0.33 + s) * 10; return [b.p[0] * 0.4 + Math.sin(t * 0.47 + s * 2) * 12, 0, k]; },
  sweep(dt) {
    const P = Player, D = Depot; let top = 0; for (const b of D.beacons) {
      if (b.off || !b.live) continue; const lamp = plus(b.p, [0, 1.5, 0]); b.at = this.watched === b ? b.at.map((x, i) => damp(x, i === 1 ? 0 : P.p[i], 2.2, dt)) : (b.at || this.spotAt(b)).map((x, i) => damp(x, this.spotAt(b)[i], 1.6, dt)); const d = V.norm(minus(b.at, lamp)), w = minus(this.chest(), lamp), l = V.len(w), off = l * Math.sin(Math.acos(clamp(V.dot(w, d) / l, -1, 1)));
      b.see = off < TOWN.beam && !this.clear && this.y < TOWN.tower && D.sees(lamp, P.p, lamp[1], this.y + (this.hide ? 0.8 : 1.5)); if (b.see) { b.note += dt * (1.15 + Math.min(0.6, Game.wave * 0.06)); if (!b.told) { b.told = true; Sound.tone(0.12, 480, 720, 0.18, 'triangle'); } } else { b.note = Math.max(0, b.note - dt * 0.5); if (!b.note) b.told = false; }
      if (b.note >= 1) { b.note = 0; if (this.hot <= 0) { this.watched = b; const n = this.foes.filter((e) => e.hp > 0).sort((x, y) => V.len(minus(x.p, P.p)) - V.len(minus(y.p, P.p))).slice(0, 2); Sound.siren(); Game.sfx('探照灯に見つかった!!', 1.3); for (const e of n) if (V.len(minus(e.p, P.p)) < 30) this.rouse(e); } } top = Math.max(top, b.note);
    } if (this.hot <= 0) this.watched = null; this.seen = Math.max(this.seen, top); const live = D.beacons.find((b) => !b.off && Math.abs(this.y - b.p[1]) < 0.4 && Math.hypot(b.p[0] - P.p[0], b.p[2] - P.p[2]) < 1.5); D.tower = live || null;
  },
  blackout(b) { b.off = true; Game.score += 400; Sound.clank(); Sound.tone(0.2, 160, 40, 0.8, 'sawtooth'); Game.sfx('探照灯を止めた!!', 1.4); for (const l of Depot.lamps) if (!l.gate && Math.abs(l.p[2] - b.p[2]) < 13) l.dead = true; },
  // 町を抜ける門
  goal() {
    if (this.clear || Game.trip > 0) return; const G = Game, g = Depot.at(...Depot.goal); this.hacking = false; if (Math.hypot(g[0] - Player.p[0], (g[2] + 1.45 - Player.p[2]) * 0.72) > 2.3 || this.y > 0.5) return;
    this.clear = 2.8; Sound.heal(); const ghost = !this.spotted, fast = Math.max(0, Math.round((150 - this.time) * 10)); G.score += 500 + (ghost ? 1500 : 0) + fast; this.result = [G.label() + ' 突破!!', (ghost ? '人質を助け出した！ +2000' : '人質を助け出した！') + ` ・ ${Math.round(this.time)}秒${fast ? ` +${fast}` : ''}`]; for (const e of this.foes) { e.state = 'walk'; e.note = e.windup = 0; e.hunt = null; e.room = Depot.roomOf(e.p); this.stroll(e); }
  },
  drawTown(t, spots, eye) {
    const D = Depot, X = Cosmos, P = Player; for (const f of D.flags) if (Math.abs(f.p[2] - P.p[2]) < 44) D.put('bannerT', f.p, Q.mul(Q.yaw(f.yaw), Space.turnTo(0, Math.sin(t * 1.1 + f.s) * 0.035 + 0.03, Math.sin(t * 0.8 + f.s) * 0.02)), f.size || 1);
    for (const b of D.beacons) { if (Math.abs(b.p[2] - P.p[2]) > 55 || !b.at) continue; const lamp = plus(b.p, [0, 1.5, 0]), d = V.norm(minus(b.at, lamp)), L = V.len(minus(b.at, lamp)), hot = b.note > 0.05 || this.watched === b, c = hot ? [1, 0.45, 0.25] : [0.85, 0.92, 1]; D.put('dome', lamp, Space.turnTo(Math.atan2(-d[0], -d[2]), Math.asin(clamp(d[1], -1, 1)), 0), 1, { glow: b.off ? 0 : 1 }); if (b.off) continue; spots.push({ p: plus(lamp, d, 0.5), r: 46, c: c.map((x) => x * 170), dir: d, cut: Math.cos(Math.atan2(2.6, L)) }); X.light(plus(lamp, d, 0.4), 0.9, c.map((x) => x * 1.6)); for (let i = 1; i < 15; i++) { const k = i / 15; X.light(plus(lamp, d, L * k), 0.45 + k * 1.7, c.map((x) => x * 0.018 * (1.2 - k)), 0, d.map((x) => x * L / 13)); } for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; X.light(plus(b.at, [Math.cos(a) * TOWN.beam, 0.05, Math.sin(a) * TOWN.beam]), 0.05, hot ? [3, 0.8, 0.2] : [0.7, 1.0, 1.3]); } }
    // 門と、待っている仲間のバイク
    { const g = D.gate, k = 0.6 + 0.4 * Math.sin(t * 4); if (!D.air && Math.abs(g[2] - P.p[2]) < 80) { X.light([g[0], 1.4, g[2] + 1.05], 1.6, [0.03, 0.34 * k, 0.15 * k]); X.light([g[0], 7, g[2] + 1.05], 0.12, [0.1, 1.2 * k, 0.5 * k], 0, [0, 7, 0]); } }
    if (D.air) return;
    // 月と星
    const far = (d, r, c) => X.light(plus(eye, V.norm(d), 130), r, c); const m = [0.42, 0.40, -0.80]; far(m, 5.2, [1.5, 1.6, 1.7]); far(m, 4.2, [2.4, 2.4, 2.3]); far(m, 22, [0.05, 0.065, 0.10]); if (!this.stars) { const R = makeRng(77); this.stars = Array.from({ length: Touch.on ? 70 : 150 }, () => [V.norm([R() * 2 - 1, 0.12 + R() * 0.9, -R() * 1.4 + 0.4]), 0.16 + R() * R() * 0.4, R()]); } for (const [d, r, s] of this.stars) far(d, r, [1.1, 1.2, 1.4].map((x) => x * (0.7 + 0.3 * Math.sin(t * (1 + s * 2) + s * 40))));
  },
  tips() {
    const T = Touch.on, P = Player; if (this.seen > 0.15 && Depot.beacons.some((b) => b.see)) return '<b>探照灯の中にいる！</b>すぐに光の輪から出ろ'; if (this.can?.[0] === 'off') return `<b>探照灯</b>${T ? '「切る」' : 'スペース'}で止める`; const s = Spy.tips.call(this); if (this.tip < 26 && !this.foes.some((e) => e.state === 'fight') && !this.box && !this.busy()) return this.tip < 9 ? `<b>人質を助け出せ</b>${T ? '左のスティックで進み、右側をなぞって見回す' : '↑↓ で進み、←→ かマウスで見回す。Shift で走る'}` : this.tip < 17 ? '<b>影を選べ</b>月の当たらない側は、見つかりにくい。光の輪にも入るな' : '<b>屋根へ上がれ</b>箱やはしごから登れる。路地は、走って跳べば越えられる'; return s;
  },
};
