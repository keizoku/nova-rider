'use strict';
// 足の運び。足は、踏んだ所に置いたままにして、次の一歩の時だけ動かす（体と足がいっしょに流れて、すべって見えるのを防ぐ）
//   位置は平らな面の上の (x, y)。y が前。列車では (左右, 屋根の上の距離)、地上では (x, -z)。r は面の上での体の向き
const Gait = {
  side: (r, i, w) => [Math.cos(r) * (i ? w : -w), Math.sin(r) * (i ? w : -w)],
  length: (v) => clamp(0.42 + 0.16 * v, 0.45, 1.9),
  // 1歩進める。足が着いたら true
  step(g, x, y, vx, vy, r, dt, o = {}) {
    const v = Math.hypot(vx, vy), go = v > 0.35, wide = o.wide || 0.11, home = (i) => { const s = this.side(r, i, wide), f = (i ? -1 : 1) * 0.10; return [x + s[0] - Math.sin(r) * f, y + s[1] + Math.cos(r) * f]; };
    if (!g.F || g.F.some((f) => Math.hypot(f.x - x, f.y - y) > 2.2)) { g.F = [0, 1].map((i) => { const h = home(i); return { x: h[0], y: h[1], l: 0 }; }); g.sw = -1; g.f = 0; g.last = 0; }
    let land = false; if (g.sw < 0) { let i = go ? 1 - g.last : [0, 1].find((i) => { const h = home(i); return Math.hypot(g.F[i].x - h[0], g.F[i].y - h[1]) > 0.17; }) ?? -1; if (i >= 0) { g.sw = i; g.f = go ? (g.over || 0) : 0; g.from = [g.F[i].x, g.F[i].y]; } }
    if (g.sw >= 0) {
      const L = o.step || this.length(v), rate = go ? Math.max(1.6, v / L) : 3.4, F = g.F[g.sw]; g.f += rate * dt; const k = Math.min(1, g.f), left = (1 - k) / rate, s = this.side(r, g.sw, wide * (go ? 0.75 : 1)), to = go ? [x + vx * left + vx / v * L * 0.5 + s[0], y + vy * left + vy / v * L * 0.5 + s[1]] : home(g.sw), e = smooth(0.06, 0.94, k);
      F.x = lerp(g.from[0], to[0], e); F.y = lerp(g.from[1], to[1], e); F.l = Math.sin(k * Math.PI) * (o.lift || clamp(0.09 + v * 0.02, 0.1, 0.26)); if (g.f >= 1) { F.l = 0; g.over = Math.min(0.5, g.f - 1); g.last = g.sw; g.sw = -1; land = true; }
    } return land;
  },
  lost(g) { g.F = null; },
  // 描く時の足先。体から見た位置で返す
  leg(g, i, world, pel, q, size = 1) { const f = g.F[i], p = world(f.x, f.y); p[1] += (0.105 + f.l) * size; return Q.rot(Q.inv(q), minus(p, pel)).map((x) => x / size); },
  // 腰の高さ。足が開いた時に少し沈む
  dip(g) { if (!g.F) return 0; const [a, b] = g.F; return Math.min(0.13, Math.hypot(a.x - b.x, a.y - b.y) ** 2 * 0.115); },
};
