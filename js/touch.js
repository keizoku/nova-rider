'use strict';
// スマホの操作。左側をなぞると向き、右側をなぞると狙い、右下にボタン。
// words.pad のある場面（列車と雪山）では、スティックのかわりに、左下に十字キーを出す。真ん中はジャンプ。words.duck なら「伏せる」も出す
const Touch = {
  on: false, f: 0, r: 0, beam: false, duck: false, run: false, fingers: new Map(),
  R: 56,   // スティックの半径（px）

  init() {
    this.setMode(matchMedia('(pointer: coarse)').matches);
    window.addEventListener('pointerdown', (e) => { if (!Game.running) this.setMode(e.pointerType === 'touch'); }, true);
    const el = $('touch');
    el.addEventListener('pointerdown', (e) => this.down(e));
    el.addEventListener('pointermove', (e) => this.move(e));
    for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, (e) => this.up(e));
    for (const t of ['touchstart', 'touchmove']) el.addEventListener(t, (e) => e.preventDefault(), { passive: false });
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    // iPhone・iPad では、下の touchstart を止めると click が来ないことがある。指を離した時に直接動かす
    this.tap('pause', () => pause());
  },

  tap(id, fn) {
    const b = $(id); let at = -1e9;
    b.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') return; at = performance.now(); fn(); });
    b.addEventListener('click', () => { if (performance.now() - at > 700) fn(); });      // マウスやキーボードでは、ふつうの click
  },
  setMode(on) { this.on = on; document.body.classList.toggle('touch', on); },

  down(e) {
    if (!Game.running || e.target.closest('#pause, #eye')) return;   // この2つは普通のボタンとして扱う
    e.preventDefault();
    const b = e.target.closest('[data-b]'), used = [...this.fingers.values()].some((f) => f.kind === 'stick' || f.kind === 'pad');
    const pad = Game.scene.words.pad, onPad = pad && !b && !used && this.padHit(e);
    const kind = b ? b.dataset.b : onPad ? 'pad' : !pad && e.clientX < innerWidth * 0.45 && !used ? 'stick' : 'look';
    this.fingers.set(e.pointerId, { kind, b, x: e.clientX, y: e.clientY });
    $('touch').setPointerCapture?.(e.pointerId);
    if (b) b.classList.add('down');
    if (kind === 'jump') input.jumpPressed = true;
    if (kind === 'dash') input.dashPressed = true;
    if (kind === 'rear') Rear.toggle();
    if (kind === 'beam') { this.beam = true; }
    if (kind === 'duck') this.duck = true;
    if (kind === 'dash') this.run = true;
    if (kind === 'pad') { const f = this.fingers.get(e.pointerId); if (f.hop = this.middle(e)) { input.jumpPressed = true; $('pad').classList.add('j'); } else this.press(e); }
    if (kind === 'stick') { const s = $('stick'); s.hidden = false; this.stick(e.clientX, e.clientY, 0, 0); }
  },

  move(e) {
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    if (f.kind === 'pad') { if (f.hop && this.middle(e)) return; f.hop = false; $('pad').classList.remove('j'); this.press(e); return; }      // 真ん中を通りすぎただけでは跳ばない
    let dx = e.clientX - f.x, dy = e.clientY - f.y;
    if (f.kind === 'stick') {
      const l = Math.hypot(dx, dy);
      if (l > this.R) {                              // 指が離れすぎたら土台がついてくる
        f.x += dx * (1 - this.R / l); f.y += dy * (1 - this.R / l);
        dx *= this.R / l; dy *= this.R / l;
      }
      const m = Math.hypot(dx, dy);
      this.r = m > 10 ? dx / this.R : 0; this.f = m > 10 ? -dy / this.R : 0;
      this.stick(f.x, f.y, dx, dy);
      return;
    }
    // ボタンを押したまま指を動かしても視点が動く（溜めながら狙える）
    f.x = e.clientX; f.y = e.clientY;
    lookBy(dx, dy, 0.0058);
  },

  up(e) {
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    this.fingers.delete(e.pointerId);
    if (f.b) f.b.classList.remove('down');
    if (f.kind === 'beam') this.beam = false;
    if (f.kind === 'duck') this.duck = false;
    if (f.kind === 'dash') this.run = false;
    if (f.kind === 'stick' || f.kind === 'pad') this.center();
  },

  // 十字キー。少し外れても、左下を押せば中心からの向きで効く。ななめも、指をすべらせての切りかえもできる
  padHit(e) { const q = $('pad').getBoundingClientRect(), m = q.width * 0.45; return e.clientX < Math.min(innerWidth * 0.46, q.right + m) && e.clientY > q.top - m; },
  middle(e) { const q = $('pad').getBoundingClientRect(), h = q.width * 0.18; return Math.abs(e.clientX - q.left - q.width / 2) < h && Math.abs(e.clientY - q.top - q.height / 2) < h; },
  press(e) {
    const q = $('pad').getBoundingClientRect(), x = e.clientX - q.left - q.width / 2, y = q.top + q.height / 2 - e.clientY, l = Math.hypot(x, y), d = (v) => l > q.width * 0.09 && Math.abs(v) > l * 0.42 ? Math.sign(v) : 0;
    this.show(d(x), d(y));
  },
  show(r, f) { this.r = r; this.f = f; const c = $('pad').classList; c.toggle('u', f > 0); c.toggle('n', f < 0); c.toggle('w', r < 0); c.toggle('e', r > 0); },
  center() { this.show(0, 0); $('pad').classList.remove('j'); $('stick').hidden = true; },
  stick(x, y, dx, dy) {
    const s = $('stick');
    s.style.transform = `translate(${x}px, ${y}px)`;
    s.firstElementChild.style.transform = `translate(${dx}px, ${dy}px)`;
  },
  clear() {
    for (const f of this.fingers.values()) if (f.b) f.b.classList.remove('down');
    this.fingers.clear(); this.beam = this.duck = this.run = false; this.center();
  },
};
