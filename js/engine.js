'use strict';
// 森の音。空中バイクのうなり、木のそばを抜ける風、枝の折れる音。すべてその場で合成する。
Object.assign(Sound, {
  bikes: null,
  // 左右の位置を付けて、出口へつなぐ
  side(pan = 0) { const c = this.ctx, n = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (n.pan) n.pan.value = clamp(pan, -1, 1); n.connect(this.out); return n; },

  // バイク1台分の声。のこぎり波のうなりを速く脈打たせ、その上に、かん高い笛のような音を重ねる
  bikeVoice() {
    const c = this.ctx, node = (k) => { const g = c.createGain(); g.gain.value = k; return g; }, osc = (type, to, k = 1) => { const o = c.createOscillator(), g = node(k); o.type = type; o.connect(g); g.connect(to); o.start(); return o; }, filt = (type, q) => { const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; return f; };
    const out = node(0), pan = this.side(), low = filt('lowpass', 5), mid = filt('bandpass', 3.5), throat = node(0.6), sing = node(0.6), sum = node(1); out.connect(pan); throat.connect(out); sing.connect(out); low.connect(throat); mid.connect(throat); sum.connect(low); sum.connect(mid);
    const v = { out, pan, low, mid, throat, sing, a: osc('sawtooth', sum, 0.42), b: osc('sawtooth', sum, 0.36), sub: osc('square', sum, 0.30), high: osc('triangle', sing, 0.24), high2: osc('sine', sing, 0.16), deep: node(0.4), deep2: node(0.3), foe: null, was: 0 };
    v.beat = osc('triangle', v.deep); v.deep.connect(throat.gain); v.beat.connect(v.deep2); v.deep2.connect(sing.gain); v.wob = c.createOscillator(); v.wobK = node(9); v.wob.frequency.value = 5.3; v.wob.connect(v.wobK); v.wobK.connect(v.high.frequency); v.wobK.connect(v.high2.frequency); v.wob.start();
    const s = c.createBufferSource(), h = this.hissF = filt('bandpass', 1.2), hg = v.hiss = node(0.1); s.buffer = this.noise; s.loop = true; s.connect(h); h.connect(hg); hg.connect(throat); s.start(); v.hissF = h; return v;
  },
  // s は速さ（0〜1）、load は踏みこみ（-1〜1）、lean は曲がり具合（0〜1）、k は高さの倍率
  bikeSet(v, s, load, lean, k, vol, pan) {
    const t = this.ctx.currentTime, set = (p, x, tc = 0.06) => p.setTargetAtTime(x, t, tc), push = Math.max(0, load), f = (62 + 92 * s + 26 * push + 10 * lean) * k;
    set(v.a.frequency, f); set(v.b.frequency, f * 1.012 + 0.9); set(v.sub.frequency, f / 2); set(v.high.frequency, f * 8.03); set(v.high2.frequency, f * 12.1); set(v.beat.frequency, (10 + 19 * s + 7 * push) * Math.sqrt(k));
    set(v.low.frequency, 260 + 900 * s * s + 1100 * push + 260 * lean); set(v.mid.frequency, 700 + 1100 * s + 700 * push); set(v.hissF.frequency, 1300 + 2600 * s); set(v.hiss.gain, 0.05 + 0.22 * s + 0.2 * push);
    set(v.deep.gain, 0.26 + 0.16 * lean + 0.12 * push); set(v.deep2.gain, 0.22 + 0.2 * lean); set(v.out.gain, vol, 0.05); if (v.pan.pan) set(v.pan.pan, clamp(pan, -1, 1), 0.04);
  },
  // 毎コマ呼ぶ。foes は { e, l 距離, pan, speed }
  ride(o, foes, dt) {
    if (!this.ctx) return; if (!this.bikes) this.bikes = [this.bikeVoice(), this.bikeVoice(), this.bikeVoice()];
    const [me, ...rest] = this.bikes, s = clamp(o.speed / 78, 0, 1), T = this.ctx.currentTime, swell = 1 + 0.14 * Math.sin(T * 1.9) * Math.sin(T * 0.7 + 1);
    this.bikeSet(me, s, o.load, o.lean, 1, o.dead ? 0 : (0.05 + 0.36 * s * s * s + 0.26 * Math.max(0, o.load) + 0.07 * o.lean) * swell * (1 + 0.5 * Math.min(0, o.load)), o.pan * 0.35);
    // 敵のバイク。近づくと高く大きく、遠ざかると低くなる
    for (const v of rest) if (v.foe && !foes.some((q) => q.e === v.foe && q.l < 75)) { v.foe = null; v.out.gain.setTargetAtTime(0, T, 0.08); }
    for (const q of foes.slice().sort((a, b) => a.l - b.l)) { if (q.l > 70 || rest.some((v) => v.foe === q.e)) continue; const v = rest.find((v) => !v.foe); if (!v) break; v.foe = q.e; v.was = q.l; }
    for (const v of rest) { const q = v.foe && foes.find((q) => q.e === v.foe); if (!q) continue; const go = clamp((q.l - v.was) / Math.max(dt, 0.004), -60, 60); v.was = q.l; v.go = damp(v.go || 0, go, 8, dt); this.bikeSet(v, clamp(q.speed / 78, 0, 1), 0.15, 0.3, 1.24 * (1 - v.go / 170), 0.62 / (1 + (q.l / 10) ** 2), q.pan); }
  },
  quiet() { if (this.bikes) for (const v of this.bikes) { v.foe = null; v.out.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12); } },
  // 加速した時の、ひと声
  surge() { if (!this.ctx) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(330, t + 0.38); o.frequency.exponentialRampToValueAtTime(210, t + 1.0); f.type = 'bandpass'; f.Q.value = 4; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.4); f.frequency.exponentialRampToValueAtTime(700, t + 1.0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.42, t + 0.22); g.gain.exponentialRampToValueAtTime(0.001, t + 1.0); o.connect(f); f.connect(g); g.connect(this.out); o.start(t); o.stop(t + 1.02); },

  // 短い雑音の粒。at 秒あとに鳴る
  grain(to, at, len, type, f0, f1, q, vol) { const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); s.connect(b); b.connect(g); g.connect(to); s.start(t, Math.random() * 1.5); s.stop(t + len + 0.01); },
  // 枝が折れる。size は太さ、near は近さ（どちらも 0〜1）
  snap(size, near = 1, pan = 0) {
    if (!this.ctx) return; const c = this.ctx, far = c.createBiquadFilter(), g = c.createGain(), r = Math.random; far.type = 'lowpass'; far.frequency.value = 900 + 11000 * near * near; g.gain.value = 0.2 + 0.8 * near; far.connect(g); g.connect(this.side(pan));
    const crack = (at, k) => { this.grain(far, at, 0.012 + 0.012 * k, 'highpass', 2600, 1500, 0.7, 1.5 * k); this.grain(far, at, 0.05 + 0.07 * k * size, 'bandpass', (1500 - 850 * size) * (0.8 + r() * 0.5), 420 - 200 * size, 2.5, 3.6 * k); };
    crack(0, 0.55 + 0.45 * size); let at = 0; const n = 3 + Math.round(size * 7); for (let i = 0; i < n; i++) { at += 0.012 + r() * r() * (0.05 + 0.05 * size); crack(at, (0.12 + 0.38 * r()) * (1 - i / (n + 2))); }
    if (size > 0.45) this.grain(far, 0, 0.16, 'lowpass', 240, 70, 1, 1.4 * size); this.grain(far, 0.02, 0.24 + 0.2 * size, 'bandpass', 5200, 2600, 0.8, 0.28 + 0.22 * size);      // 葉のこすれ
  },
  rustle(k, pan) { if (!this.ctx) return; const to = this.side(pan), r = Math.random; this.grain(to, 0, 0.09 + r() * 0.08, 'bandpass', 3200 + r() * 2500, 2200, 0.9, 0.22 * k); if (r() < 0.45) { this.grain(to, 0.01, 0.014, 'highpass', 2500, 1800, 0.7, 0.6 * k); this.grain(to, 0.01, 0.04, 'bandpass', 1500 + r() * 900, 700, 3, 1.1 * k); } },
  // 木のすぐ横を抜けた時の、空気のかたまり
  pass(k, pan) { if (!this.ctx) return; const to = this.side(pan); this.grain(to, 0, 0.20, 'bandpass', 1100, 240, 0.9, 0.85 * k); this.grain(to, 0.015, 0.16, 'lowpass', 300, 80, 1, 0.9 * k); },
});
{ const update = Sound.update; Sound.update = function (speed, charge, riding = false) { update.call(this, speed, charge); if (!riding) this.quiet(); }; }

// ---- 折れる枝 ----
Object.assign(Grove, {
  broken: new Set(),
  // 幹から横へ突き出した、枯れた太い枝。ぶつかると折れる
  snag(t) { if (t.r > 3.3 || (t.s * 37) % 1 > 0.62) return null; const w = (t.s * 91) % 1; return { id: t.x + t.z * 7, a: (t.s * 53) % 1 * 6.283, y: 1.5 + w * 2.1, l: t.r + 2.4 + ((t.s * 17) % 1) * 2.8, r: 0.10 + w * 0.07 }; },
  sapling(i, k) { const J = 13, r = (n) => this.rnd(i, k, n + 120), x = (i + r(1)) * J, z = (k + r(2)) * J; return r(3) > 0.42 || Math.abs(x) < 6 && z < 20 && z > -130 ? null : { id: 's' + i + ',' + k, x, z, h: 3 + r(4) * 6 }; },
  // p の所で枝か若木に当たっていれば、折ってその場所を返す
  crash(p, lift) {
    let hit = null; this.around(p[0], p[2], 8, (t) => { const s = !hit && this.snag(t); if (!s || this.broken.has(s.id)) return; const cx = Math.cos(s.a), cz = -Math.sin(s.a), x = p[0] - t.x, z = p[2] - t.z, al = x * cx + z * cz; if (al > t.r && al < s.l + 0.5 && Math.abs(x * cz - z * cx) < 0.9 && Math.abs(p[1] - t.y - s.y) < 1.1) hit = { id: s.id, size: 0.5 + s.r * 2.6, p: [t.x + cx * al, t.y + s.y, t.z + cz * al] }; });
    if (!hit && lift < 5) { const J = 13, i0 = Math.floor(p[0] / J), k0 = Math.floor(p[2] / J); for (let i = i0 - 1; i <= i0; i++) for (let k = k0 - 1; k <= k0 + 0; k++) { const s = this.sapling(i, k); if (s && !hit && !this.broken.has(s.id) && Math.hypot(p[0] - s.x, p[2] - s.z) < 0.75 + s.h * 0.09 && lift < s.h) hit = { id: s.id, size: 0.2 + s.h * 0.05, p: [s.x, p[1], s.z], leaf: true }; } }
    if (hit) { this.broken.add(hit.id); if (this.broken.size > 600) this.broken.delete(this.broken.values().next().value); } return hit;
  },
});

Object.assign(Speeder, {
  // 枝を折り、草をかすめ、木の横を抜ける。その音と、バイクの音の強弱
  brush(dt) {
    const P = Player, G = Game, f = this.dir(), r = [Math.cos(this.yaw), 0, -Math.sin(this.yaw)], k = clamp(this.speed / 74, 0, 1);
    if (!G.dead) {
      const h = Grove.crash(P.p, this.lift); if (h) { Grove.last = null; const pan = ((h.p[0] - P.p[0]) * r[0] + (h.p[2] - P.p[2]) * r[2]) * 0.4; Sound.snap(h.size, 0.75 + 0.25 * k, pan); this.twigs(h, 8 + h.size * 14); G.addShake(0.07 + h.size * 0.14); this.speed *= 1 - 0.025 * h.size; }
      if (this.lift < 1.75 && this.speed > 25 && (this.rubT = (this.rubT || 0) - dt) <= 0) { this.rubT = 0.10 + Math.random() * 0.28; Sound.rustle(k * clamp(2.3 - this.lift, 0.35, 1), Math.random() * 1.4 - 0.7); }
      Grove.around(P.p[0], P.p[2], 9, (t) => { const x = t.x - P.p[0], z = t.z - P.p[2], ah = x * f[0] + z * f[2], sd = x * r[0] + z * r[2], gap = Math.abs(sd) - t.r, id = 'p' + t.x; if (ah < 0 && ah > -4 && gap < 6 && !this.near.has(id)) { this.near.set(id, 2); Sound.pass(k * k * clamp(1 - gap / 6.5, 0.1, 1), Math.sign(sd) * 0.8); } });
    }
    for (const e of this.foes) { const w = e.p.map((x, i) => x - P.p[i]), l = V.len(w); if (l > 60) continue; const h = Grove.crash(e.p, e.up || 2); if (h) { Grove.last = null; Sound.snap(h.size, clamp(1.05 - l / 60, 0.1, 0.9), (w[0] * r[0] + w[2] * r[2]) / l * 0.9); this.twigs(h, 8); } }
    this.pushK = damp(this.pushK || 0, clamp((this.speed - (this.wasV ?? this.speed)) / dt / 22, -1, 1), 7, dt); this.wasV = this.speed;
  },
  twigs(h, n) { const v = Player.v; for (let i = 0; i < n; i++) { const d = V.norm([Math.random() - 0.5, Math.random() * 0.8 - 0.1, Math.random() - 0.5]), s = 3 + Math.random() * 9; this.bits.push({ p: h.p.map((x) => x + (Math.random() - 0.5) * 0.8), v: d.map((x, j) => x * s + v[j] * (0.55 + Math.random() * 0.5)), t: 0, life: 0.5 + Math.random() * 0.8, s: 0.15 + Math.random() * (0.3 + h.size * 0.7), q: Q.yaw(Math.random() * 6), hot: false, leaf: h.leaf && i % 3 === 0 }); } },
  hum(dt) {
    const P = Player.p, r = [Math.cos(this.yaw), 0, -Math.sin(this.yaw)]; if (this.fast && !this.wasFast) Sound.surge(); this.wasFast = this.fast;
    Sound.ride({ speed: this.speed, load: this.pushK || 0, lean: clamp(Math.abs(this.spin) * 0.8, 0, 1), pan: this.roll, dead: Game.dead }, this.foes.filter((e) => e.hp > 0).map((e) => { const w = e.p.map((x, i) => x - P[i]), l = V.len(w); return { e, l, pan: (w[0] * r[0] + w[2] * r[2]) / (l + 2), speed: e.speed }; }), dt);
  },
});
