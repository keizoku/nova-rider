'use strict';
// 荒野の後半。崖のような超急斜面を駆け下りて、広い砂の盆地へ出る
//   Gorge.scarp = { a, b, … }。a から r1 かけて急に落ちこみ、b から r2 かけて平らにもどる。Gorge.basin = { a, b } は、谷が大きく開ける所
//   斜面は長いので、途中に2つの段（s.steps）があり、ゆるんだ先でまた落ちこむ。段のあとは柱の門、最後は後ろから大岩（s.balls）が転がってくる
//   Gorge.ant = { d, u, r, deep } は、砂がすり鉢にくぼむ所（js/pit.js）。どれも SAND_GLSL と同じ形
const SCARP = { k: 1.5, r1: 26, r2: 62, len: 495, ledge: 48, ease: 1.05, ball: 47, bump: 15, cruise: 35, boost: 42, slow: 27, after: 95, basin: 720, home: 165, wide: 72, flat: 0.45, brake: 62, hurt: 14 };
const SAND_GLSL = frostSwap(DUNE_GLSL, [
  ['float cxAt(float d){', `uniform vec3 uScarp, uDive[12]; uniform vec2 uBasin; uniform vec4 uAnt;
float runOut(float x, float r){ float t = x/r; return x<=0.0?0.0:x<r?r*(t*t*t-t*t*t*t*0.5):x-r*0.5; }
float diveAt(float d){ float y = 0.0; for(int i=0;i<12;i++){ vec3 v = uDive[i]; if(v.y<=0.0||d<=v.x) break; y += v.z*(runOut(d-v.x,36.0)-runOut(d-v.y,36.0)); } return y; }      // 列車の、地下へ落ちるトンネル（js/plunge.js）
float scarpAt(float d){ return uScarp.y>0.0 ? uScarp.z*(runOut(d-uScarp.x,${SCARP.r1.toFixed(1)})-runOut(d-uScarp.y,${SCARP.r2.toFixed(1)}))+diveAt(d) : uDive[0].y>0.0 ? diveAt(d) : 0.0; }
float basinAt(float d){ return uBasin.y>0.0 ? smoothstep(uBasin.x,uBasin.x+70.0,d)*(1.0-smoothstep(uBasin.y-110.0,uBasin.y,d)) : 0.0; }
float antAt(float d, float u){ if(uAnt.z<=0.0) return 0.0; float l = length(vec2(d-uAnt.x,u-uAnt.y)), q = clamp(1.0-l/uAnt.z,0.0,1.0); return uAnt.w*q*q*(1.9-0.9*q); }
float cxAt(float d){`],
  ['+2.2*sin(d*0.041+s*5.0); }', `+2.2*sin(d*0.041+s*5.0)+${SCARP.wide.toFixed(1)}*basinAt(d); }`],
  ['+1.6*smoothstep(W-7.0,W+1.0,abs(u)); }', '+1.6*smoothstep(W-7.0,W+1.0,abs(u))+basinAt(d)*0.9*sin(d*0.045+u*0.07)*sin(u*0.05+1.0)-scarpAt(d)-antAt(d,u); }'],
  ['+0.18*sin(d*0.053+s);', `+0.18*sin(d*0.053+s); k *= 1.0-${SCARP.flat.toFixed(2)}*basinAt(d);`],
  ['*abyss(w.y)', '*abyss(w.y+scarpAt(-w.z))'], ['smoothstep(-40.0,-2.0,w.y)', 'smoothstep(-40.0,-2.0,w.y+scarpAt(-w.z))'], ['smoothstep(0.0,45.0,w.y)', 'smoothstep(0.0,45.0,w.y+scarpAt(-w.z))'],
  ['float bed(vec3 p){ return p.y', 'float bed(vec3 p){ return p.y+scarpAt(-p.z)'],
]);
// 砂地の描き方だけを、上の形に差しかえる（雪山と深海は、もとの形から作るので変わらない）
{ const init = Dune.init, swap = (s) => s.split(DUNE_GLSL).join(SAND_GLSL).replace('c *= abyss(vW.y);', 'c *= abyss(vW.y+scarpAt(-vW.z));').replace('>90.0) discard;', '>90.0+110.0*basinAt(-vW.z)) discard;')
  // 斜面の上から見おろす時に、下の大地が切れないよう、がけの上を遠くまで描く
  .replace('if(uBend[0].y+uBend[1].y>0.0) a', 'if(uBend[0].y+uBend[1].y>0.0&&(uScarp.y<=0.0||r<uScarp.x-20.0||r>(uBasin.y>0.0?uBasin.y:uScarp.y+110.0))) a')
  // 鉄橋や吊り橋の深い谷の横は、空と同じかすみに、切れ目なくとけこませる
  .replace('c = mix(c,haze(vec3(r.x,0.0,r.z)),smoothstep(58.0,84.0,w)); }', 'c = mix(c,haze(r),smoothstep(50.0,82.0,w)); }')
  .replace('smoothstep(me+0.003,me-0.003,d.y)); o = vec4(c,900.0); }', 'smoothstep(me+0.003,me-0.003,d.y)); if(uVal.y>0.0){ float e = -uEye.z; c = mix(c,haze(d),smoothstep(uVal.x-150.0,uVal.x-40.0,e)*(1.0-smoothstep(uVal.y-10.0,uVal.y+50.0,e))*smoothstep(0.30,0.12,d.y)); } o = vec4(c,900.0); }')
  // 地平線の下は、かすんだ砂の大地にする
  .replace('o = vec4(c,900.0); }', 'if(uScarp.y>0.0) c = mix(c,vec3(0.56,0.415,0.275)*(0.86+0.28*texture(uTex,d.xz/max(-d.y,0.03)*0.05).r),smoothstep(0.0,-0.16,d.y)*0.85); o = vec4(c,900.0); }')
  // すり鉢の中は、しめった濃い色の砂。輪の形にくずれる
  .replace('alb = mix(rc,sc,sand);', 'if(uAnt.z>0.0){ vec2 aq = vec2(-vW.z-uAnt.x,vW.x-cxAt(-vW.z)-uAnt.y); float al = length(aq)/uAnt.z; if(al<0.75){ float ins = smoothstep(0.70,0.30,al); sc *= mix(1.0,0.66+0.13*sin(al*70.0+uTime*4.0+f*5.0),ins)*mix(1.0,0.22,smoothstep(0.10,0.03,al)); } } alb = mix(rc,sc,sand);')
  // 急な砂の坂も、岩ではなく砂として描く
  .replace('smoothstep(0.80,0.90,n0.y+(f-0.5)*0.22)', 'smoothstep(0.80,0.90,n0.y+(f-0.5)*0.22+(uScarp.y>0.0?0.75*(1.0-smoothstep(0.4,2.6,vW.y-vK.z)):0.0))')
  // 広い所では、すり鉢のまわりの面を細かくする
  .replace('float u = a<0.0?c*W:s*(W+a), d', 'float bk = uAnt.z>0.0?basinAt(r):0.0, cw = mix(c*W,c*W*(0.35+0.65*c*c)+uAnt.y*(1.0-c*c),bk); float u = a<0.0?cw:s*(W+a), d').replace('u = a<0.0?c*W:s*(W+a+notchAt(d,s));', 'u = a<0.0?mix(c*W,c*W*(0.35+0.65*c*c)+uAnt.y*(1.0-c*c),bk):s*(W+a+notchAt(d,s));');
  Dune.init = function () { const P = Render.program; Render.program = function (v, f, ...r) { return P.call(this, swap(v), swap(f), ...r); }; try { return init.call(this); } finally { Render.program = P; } };
  const frame = Dune.frame; Dune.frame = function (...a) {
    const S = Gorge.sandy() ? Gorge.scarp : null, B = S && Gorge.basin, A = B && Gorge.ant, gl = Render.gl; if (this.worn === undefined || this.worn === 'sand') for (const p of [this.gorge, this.plant, this.cast, this.beast, this.beastCast, this.sky, this.air]) if (p) { const u = p.u; gl.useProgram(p.p); if (u.uScarp) gl.uniform3f(u.uScarp, S ? S.a : 0, S ? S.b : 0, S ? SCARP.k : 0); if (u.uDive) { const f = new Float32Array(36); if (Gorge.rails || S) (S ? S.steps : Gorge.dives || []).slice(0, 12).forEach((v, i) => f.set(v, i * 3)); gl.uniform3fv(u.uDive, f); } if (u.uBasin) gl.uniform2f(u.uBasin, B ? B.a : 0, B ? B.b : 0); if (u.uAnt) gl.uniform4f(u.uAnt, A ? A.d : 0, A ? A.u : 0, A ? A.r : 0, A ? A.deep : 0); }
    return frame.apply(this, a);
  };
}
{ const part = (x, r) => { const t = x / r; return x <= 0 ? 0 : x < r ? r * (t * t * t - t * t * t * t / 2) : x - r / 2; };
  const wide = Gorge.wide, floor = Gorge.floor, wall = Gorge.wall, gap = Gorge.gap, things = Gorge.things, get = Bend.get;
  Object.assign(Gorge, {
    scarp: null, basin: null, ant: null,
    sandy() { return !this.ice && !this.sea && !this.field && !this.rails; },
    sheer(d) { const s = this.scarp; if (!s) return 0; let y = SCARP.k * (part(d - s.a, SCARP.r1) - part(d - s.b, SCARP.r2)); for (const [a, b, k] of s.steps) { if (d <= a) break; y += k * (part(d - a, 36) - part(d - b, 36)); } return y; },
    // その場所の下り坂の傾き
    drop(d) { const s = this.sandy() && this.scarp; if (!s) return 0; let y = SCARP.k * (soft(0, SCARP.r1, d - s.a) - soft(0, SCARP.r2, d - s.b)); for (const [a, b, k] of s.steps) y += k * (soft(0, 36, d - a) - soft(0, 36, d - b)); return y; },
    vast(d) { const b = this.basin; return b && this.sandy() ? soft(b.a, b.a + 70, d) * (1 - soft(b.b - 110, b.b, d)) : 0; },
    funnel(d, u) { const a = this.ant; if (!a) return 0; const l = Math.hypot(d - a.d, u - a.u), q = clamp(1 - l / a.r, 0, 1); return a.deep * q * q * (1.9 - 0.9 * q); },
    wide(d, s) { return wide.call(Gorge, d, s) + (Gorge.basin ? SCARP.wide * Gorge.vast(d) : 0); },
    floor(d, u) { const y = floor.call(this, d, u); if (!this.scarp || !this.sandy()) return y; const k = this.vast(d); return y - this.sheer(d) + (k ? k * 0.9 * Math.sin(d * 0.045 + u * 0.07) * Math.sin(u * 0.05 + 1) : 0) - (this.basin ? this.funnel(d, u) : 0); },
    wall(d, u) { const y = wall.call(this, d, u); return y && this.basin ? y * (1 - SCARP.flat * this.vast(d)) : y; },
    gap(k) { const g = gap.call(this, k), s = this.sandy() && this.scarp; return g && s && g.c > s.a - 100 && g.c < (this.basin ? this.basin.b + 40 : s.b + 150) ? null : g; },
    things(k) {
      const has = this.cells.has(k), L = things.call(this, k), s = this.sandy() && this.scarp; if (has || !s) return L; const b = this.basin; let F = L.filter((o) => o.d < s.a - 60 || o.d > s.b + SCARP.r2 + 70);
      for (const o of s.posts) if (Math.floor(o.d / 16) === k) F.push(o);
      // 盆地には、まん中を広くあけて、岩をまばらに置く
      if (b && k * 16 > b.a && k * 16 < b.b) { F = F.filter((o) => Math.abs(o.u) > 34); for (let i = 0; i < 4; i++) { const r = (n) => this.rnd(k, 860 + i * 6 + n), d = (k + r(0)) * 16, u = (r(1) * 2 - 1) * 84, W = this.wide(d, u < 0 ? -1 : 1) - 5; if (r(2) > 0.45 || Math.abs(u) > W || Math.abs(u) < 22 || this.ant && Math.hypot(d - this.ant.d, u - this.ant.u) < this.ant.r * 0.8 || F.some((o) => Math.hypot(o.d - d, o.u - u) < 8)) continue; F.push({ d, u, r: 1.6 + r(3) * 2.6, h: 6 + r(4) * 13, tall: true, a: r(5) * 6, s: r(4), id: 8e6 + k * 8 + i }); } }
      this.cells.set(k, F); return F;
    },
    // 吊り橋のあとの、急カーブの先に置く。短いコースには、盆地を作らない
    hew(short) {
      this.scarp = this.basin = this.ant = null; const from = this.rope ? this.rope.b + 40 : 300; let a = from + 90; for (let j = 0; j < 12; j++) { const b = get.call(Bend, j); if (b && b.s > from && !(this.rope && this.rope.skip === j)) { a = b.s + b.L + 72; break; } }
      const b = a + SCARP.len, posts = [], steps = [0.31, 0.62].map((f) => [a + SCARP.len * f, a + SCARP.len * f + SCARP.ledge, -SCARP.ease]), calm = (d) => steps.some((q) => d > q[1] - 16 && d < q[1] + 34); let side = this.rnd(4, 821) < 0.5 ? -1 : 1; for (let d = a + 58, i = 0; d < b - 8; d += 32, i++, side = -side) { if (calm(d)) continue; const post = (u, n) => posts.push({ d, u, r: 1.5 + this.rnd(i, 823) * 0.6, h: 7 + this.rnd(i, 824) * 4, tall: true, a: this.rnd(i, 825) * 6, s: this.rnd(i, 826), id: 9e6 + i * 2 + n });
        // 2つ目の区間は、間をくぐる柱の門
        if (d > steps[0][1] && d < steps[1][0]) { const m = side * this.rnd(i, 827) * 3.4; post(m - 5.2, 0); post(m + 5.2, 1); } else post(side * (2.2 + this.rnd(i, 822) * 4.5), 0); }
      this.scarp = { a, b, steps, balls: [], sent: 0, leap: 0, foot: b + SCARP.r2 * 0.62, posts, told: 0, top: 0, edge: 0, call: 0 }; let end = b + SCARP.r2 + 170; if (!short) { const A = b + SCARP.r2 + SCARP.after; this.basin = { a: A, b: A + SCARP.basin, told: 0 }; end = this.basin.b + SCARP.home; }
      this.cells.clear(); return end;
    },
  });
  // 斜面と盆地には、急カーブを作らない
  Bend.get = function (j) { const b = get.call(this, j), s = Gorge.sandy() && Gorge.scarp; return b && s && b.s + b.L > s.a - 60 && b.s < (Gorge.basin ? Gorge.basin.b + 30 : s.b + 130) ? null : b; };
}

{ const S0 = { step: Strider.step, plot: Strider.plot, tips: Strider.tips, reset: Strider.reset, route: Strider.route, refill: Strider.refill, hud: Strider.hud, drawGoal: Strider.drawGoal, draw: Strider.draw, loose: Strider.loose };
Object.assign(Strider, {
  reset(keep) { Gorge.scarp = Gorge.basin = Gorge.ant = null; this.nose = this.camRise = 0; S0.reset.call(this, keep); },
  plot() { S0.plot.call(this); const end = Gorge.hew(Game.short); if (this.goalD < end) this.goalD = Gorge.end = end; this.last = null; },
  route() { const r = S0.route.call(this), s = Gorge.scarp; if (s && this === Strider && this.d < s.b) (r.marks = r.marks || []).push({ d: (s.a + s.b) / 2, c: 'gap', r: 3 }); return r; },
  // 斜面の手前からふもとまでは、敵を送らない
  refill() { const s = this === Strider && Gorge.scarp; if (s && this.d > s.a - 170 && this.d < s.foot + 40) return; S0.refill.call(this); },
  step(dt, c) {
    const s = this === Strider ? Gorge.scarp : null, G = Game; if (!s || this.d < s.a - 200 || this.clear || Gorge.rope && Gorge.rope.on) { if (s) { this.nose = this.camRise = 0; } return S0.step.call(this, dt, c); }
    const was = this.d, on = was > s.a && was < s.b + SCARP.r2, k0 = Gorge.drop(was);
    if (was < s.foot + 30) { this.wait = Math.max(this.wait, 2.2); this.trap = Math.max(this.trap, 5); this.crags = this.crags.filter((q) => q.d < s.a - 30 || q.d > s.b + 90); }
    if (!s.told && was > s.a - 100) { s.told = 1; G.sfx('この先、がけだ!!', 1.5); for (const w of [0, 150, 300]) setTimeout(() => Sound.tone(0.15, 784, 784, 0.11, 'square'), w); this.squawk([0.09, 0.09, 0.3], 1.15, 1, true); }
    // 斜面では、地面といっしょに落ちていく。跳んだ高さは、斜面から測る
    const B = BIRD, keep = [B.cruise, B.boost, B.slow]; if (on && was < s.foot) { [B.cruise, B.boost, B.slow] = [SCARP.cruise, SCARP.boost, SCARP.slow]; this.whirl = this.skid = 0; }
    const f0 = Gorge.sheer(was); if (k0 > 0) { const n = was + this.speed * dt * 0.97 / Math.hypot(1, Gorge.slope(was)), y = Gorge.sheer(n) - f0; this.h -= y; if (this.cam) this.cam.y -= y; }
    S0.step.call(this, dt, c); [B.cruise, B.boost, B.slow] = keep; if (G.dead || this.drop) return;
    const k = Gorge.drop(this.d), g = Gorge.floor(this.d, this.u); if (k > 0.05 && !this.air && Math.abs(this.h - g) < 3) { this.h = g; Player.p[1] = g; }
    // 体と目線を、斜面に合わせてかたむける
    this.nose = damp(this.nose || 0, Math.atan(Gorge.drop(this.d + 5)), 6, dt); this.lift = -this.nose * 0.88; this.camUp = -this.nose * 0.56; this.camFar = this.nose * 1.6; this.camRise = this.nose * 3.2;
    for (const e of this.foes) if (e.hp > 0 && !e.gone && e.d > s.a + 6 && e.d < s.b) { if (e.kind === 'hawk' || e.kind === 'scout') { e.gone = true; e.hp = 0; } else { G.sfx('転げ落ちた!', 1.1); this.fell(e, [0, -3, 0]); } } this.foes = this.foes.filter((e) => e.hp > 0);
    if (!s.edge && this.d > s.a + 5) { s.edge = 1; if (!this.air) { this.air = true; this.vh = 7.5; this.float = BIRD.glide; } G.sfx('落ちるーっ!!', 1.7); Sound.whoosh(1); Sound.burst(0.5, 260, 1900, 1.2); G.addShake(0.4); this.squawk([0.12, 0.6], 1.1, 1, true); }
    // 段の先で、また宙へ飛び出す
    const lip = s.steps[s.leap]; if (lip && this.d > lip[1] + 5) { s.leap++; if (!this.air) { this.air = true; this.vh = 8; this.float = BIRD.glide; } G.sfx(s.leap > 1 ? 'まだ落ちるのか!!' : 'もう一段、落ちるぞ!!', 1.6); Sound.whoosh(1); Sound.burst(0.45, 260, 1700, 1); G.addShake(0.35); this.squawk([0.1, 0.4], 1.1, 1, true); }
    this.boulders(s, dt);
    if (k > 0.35) {
      const v = this.speed * Math.hypot(1, k); s.top = Math.max(s.top, v); if (!G.calm) G.shake = Math.max(G.shake, clamp((v - 35) / 40, 0, 1) * 0.24);
      if ((this.gust = (this.gust || 0) - dt) < 0) { this.gust = 0.18; Sound.burst(0.08 + v * 0.0015, 700 + v * 20, 420, 0.36); }
      if (Math.random() < dt * (this.air ? 20 : 75)) this.puff(plus(Player.p, [(Math.random() - 0.5) * 3, 0.2 - (this.air ? this.h - g : 0), 1.5 + Math.random() * 3]), 1.7); if (!this.air && Math.random() < dt * 22) this.chips(plus(Player.p, [(Math.random() - 0.5) * 2, 0.3, 0.6]), 2);
    }
    // ふもと。羽ばたいて勢いを殺せば、立って着地できる
    if (!s.call && this.d > s.foot - SCARP.brake) { s.call = 1; G.sfx('羽ばたけ!!', 1.5); Sound.tone(0.18, 990, 990, 0.12, 'square'); setTimeout(() => Sound.tone(0.18, 1320, 1320, 0.16, 'square'), 130); }
    if (was <= s.foot && this.d > s.foot) {
      const ok = this.air || c.hold, v = Math.round(s.top * 3.6); G.addShake(ok ? 0.6 : 1); Sound.thud(1); for (let i = 0; i < 30; i++) this.puff(plus(Player.p, [(Math.random() - 0.5) * 9, Math.random() * 1.6, (Math.random() - 0.3) * 7]), 2.6); this.crouch = 0.8;
      if (ok) { G.score += 800; G.sfx(`見事に着地!! 最高 ${v}km/h`, 1.4); G.heal(8); Sound.wing(); this.squawk([0.1, 0.1, 0.3], 1.05, 1, true); if (!this.air) { this.air = true; this.vh = 5; this.float = 0.6; } } else { G.inv = 0; this.hurt(SCARP.hurt, Player.p); if (!G.dead) G.sfx('勢いあまって、ころんだ!', 1.2); this.speed *= 0.45; this.chips(Player.p, 26); this.turn = Math.random() < 0.5 ? -1 : 1; this.twirl0 = 0; this.whirl = 1; }
    }
    if (this.d > s.foot && this.d < s.foot + 110 && this.speed > 30) this.speed = damp(this.speed, 27, 1.6, dt);
    const b = Gorge.basin; if (b && !b.told && this.d > b.a - 10) { b.told = 1; G.heal(30); Sound.heal(); G.sfx('広い砂の海だ!', 1.3); }
  },
  // 後ろから追いこしていく、転がる大岩
  boulders(s, dt) {
    const G = Game, from = s.steps[1][1] + 34; if (s.sent < 4 && this.d > from + s.sent * 26 && this.d < s.foot - 60) { const i = s.sent++, u = clamp(this.u + (i % 2 ? 0 : (Gorge.rnd(i, 828) < 0.5 ? -1 : 1) * 5), -8, 8); s.balls.push({ d: this.d - 26, u, h: 5, vh: 0, r: 1.7 + Gorge.rnd(i, 829) * 0.6, v: SCARP.ball, a: 0, hit: false }); if (!i) { G.sfx('後ろから、大岩だ!!', 1.6); Sound.landslide(0.8); this.squawk([0.09, 0.09, 0.09], 1.2, 1, true); } }
    for (const b of s.balls) {
      b.d += b.v * dt; b.a += b.v * dt / b.r; b.vh -= 24 * dt; b.h += b.vh * dt; if (b.h < 0) { b.h = 0; b.vh = 5 + Math.random() * 4; const p = Gorge.at(b.d, b.u), l = Math.abs(b.d - this.d); if (l < 60) { Sound.thud(0.6 * (1 - l / 60)); for (let i = 0; i < 4; i++) this.puff(plus(p, [(Math.random() - 0.5) * 3, 0.5, 1]), 2); this.chips(plus(p, [0, 0.5, 0]), 4); } }
      const W = Gorge.wide(b.d, b.u < 0 ? -1 : 1) - b.r; b.u = clamp(b.u, -W, W);
      if (!b.hit && !G.dead && Math.abs(b.d - this.d) < b.r + 1.2 && Math.abs(b.u - this.u) < b.r + 0.6 && Math.abs(b.h + b.r - (this.h - Gorge.floor(this.d, this.u)) - 1.4) < b.r + 1.3) { b.hit = true; this.hurt(SCARP.bump, Player.p); this.slide += (Math.sign(this.u - b.u) || 1) * 9; this.speed *= 0.75; G.addShake(0.6); Sound.thud(1); this.chips(Player.p, 16); }
      if (b.d > s.foot + 70) b.v = damp(b.v, 0, 1.4, dt);
    }
    s.balls = s.balls.filter((b) => b.v > 1.5 && b.d < this.d + 260);
  },
  loose() { S0.loose.call(this); const s = this === Strider && Gorge.scarp; if (s) for (const b of s.balls) { const p = Gorge.at(b.d, b.u), q = Q.mul(Q.yaw(Gorge.yaw(b.d)), [Math.sin(-b.a / 2), 0, 0, Math.cos(-b.a / 2)]); Dune.loose.push(p[0], p[1] + b.h + b.r * 0.9, p[2], b.r * 1.3, b.r * 1.2, b.r * 1.3, q[0], q[1], q[2], q[3], 0.4); } },
  tips() {
    const s = this === Strider && Gorge.scarp, T = Touch.on; if (s && !this.drop && !Game.dead) { if (s.balls.some((b) => b.d < this.d + 4 && b.d > this.d - 40)) return `<b>大岩が転がってくる！</b>${T ? 'スティックの左右' : '← →'}でよけろ`; if (this.d > s.a - 100 && this.d < s.a + 12) return '<b>超急斜面だ！</b>落ちるように、一気に駆け下りるぞ'; if (this.d > s.foot - SCARP.brake && this.d < s.foot) return `<b>羽ばたけ！</b>${T ? '「ジャンプ」' : 'スペース'}を押しつづけて、着地にそなえろ`; if (this.d > s.a && this.d < s.foot) return `<b>岩の柱をよけろ！</b>${T ? 'スティックの左右' : '← →'}で曲がる`; } return S0.tips.call(this);
  },
  hud() { S0.hud.call(this); const k = this === Strider ? Gorge.drop(this.d) : 0; if (k > 0.02) $('spd').textContent = Math.round(this.speed * Math.hypot(1, k) * 3.6); },
}); }
// 斜面とふもとには、大きな骨を置かない
{ const sight = Dune.sight; Dune.sight = function (d) { const s = Gorge.sandy() && Gorge.scarp; return sight.call(this, d) || !!s && d > s.a - 45 && d < (Gorge.ant ? Gorge.ant.d + 120 : s.b + 110); }; }
