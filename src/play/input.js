// One state of the controls, fed by a controller, keyboard and mouse, or touch. Carried over from the Dungeon game, with its layout where the moves are the same.
const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
const PADS = { jump: [PAD.A], attack: [PAD.RT], s0: [PAD.LT], s1: [PAD.LB], s2: [PAD.RB], s4: [PAD.B], s5: [PAD.LEFT], dash: [PAD.X], use: [PAD.Y], lock: [PAD.R3], potion: [PAD.DOWN], tree: [PAD.UP], bag: [PAD.RIGHT], map: [PAD.BACK], pause: [PAD.START], sneak: [PAD.L3] };
const KEYS = { jump: ['Space'], attack: ['KeyJ', 'Mouse0'], s0: ['KeyK', 'Mouse2'], s1: ['KeyQ'], s2: ['KeyE'], s3: ['KeyR'], s4: ['KeyC'], s5: ['KeyV'], dash: ['ShiftLeft', 'ShiftRight'], use: ['KeyF', 'Enter'], lock: ['KeyT', 'Mouse1'], next: ['KeyX'], potion: ['KeyH'], swap: ['KeyG'], tree: ['Tab', 'KeyL'], bag: ['KeyI', 'KeyB'], map: ['KeyM'], codex: ['KeyN'], pause: ['Escape', 'KeyP'], sneak: ['KeyZ'], walk: ['AltLeft', 'CapsLock'] };
/** What to press, for the hints on the screen. */
export const NAMES = {
  gamepad: { jump: 'A', attack: 'RT', s0: 'LT', s1: 'LB', s2: 'RB', s3: 'LB+RB', s4: 'B', s5: '←', dash: 'X', use: 'Y', lock: 'R3', potion: '↓', tree: '↑', bag: '→', map: '⧉', pause: '☰', sneak: 'L3' },
  keyboard: { jump: 'Space', attack: 'Left click', s0: 'Right click', s1: 'Q', s2: 'E', s3: 'R', s4: 'C', s5: 'V', dash: 'Shift', use: 'F', lock: 'T', potion: 'H', swap: 'G', tree: 'Tab', bag: 'I', map: 'M', codex: 'N', pause: 'Esc', sneak: 'Z' },
  touch: { jump: 'Jump', attack: 'Attack', s0: '1', s1: '2', s2: '3', s3: '4', s4: '5', s5: '6', dash: 'Dash', use: 'Talk', lock: 'Aim', potion: 'Item', tree: 'Learn', bag: 'Bag', map: 'Map', pause: 'Menu', sneak: 'Sneak' },
};
// With the map open, one can walk, look round and get over things. On a controller A, B and X belong to the map.
const ROAM = { jump: 'Y', dash: '-', sneak: 'L3' };
const CHORD = 0.1; // seconds. Both bumpers within this are one press.

export function stick(x, y, dead = 0.16, curve = 1.25) {
  const m = Math.hypot(x, y);
  if (m < dead) return [0, 0];
  const k = Math.min(1, (m - dead) / (0.96 - dead)) ** curve / m;
  return [x * k, y * k];
}

export class Input {
  constructor(canvas) {
    this.move = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; this.zoom = 0; this.flick = null; this.walk = false; this.open = false; this.mode = ''; // open: a menu has the controls. mode: 'menu' while one is open, or 'map' for the one menu a hero can walk with
    this.device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keyboard';
    this.onDevice = () => {}; this.invert = false; this.speed = 1;
    this.keys = new Set(); this.hits = new Set(); this.now = new Set(); this.touched = new Set(); this.before = []; this.fresh = []; this.mouse = [0, 0]; this.wheel = 0; this.bump = null; this.ready = true; this.pads = new Set(); this.menuWay = null; this.menuWait = 0;
    this.touch = { stick: null, look: null, move: [0, 0] }; this.canvas = canvas;
    const down = (code) => { this.keys.add(code); for (const [a, codes] of Object.entries(KEYS)) if (codes.includes(code)) this.hits.add(a); };
    addEventListener('keydown', (e) => { if (e.target.matches?.('input, textarea')) return; if (/^(Space|Arrow|Tab|Alt)/.test(e.code) && !(this.open && this.mode !== 'map' && e.code === 'Space')) e.preventDefault(); if (e.repeat || e.ctrlKey || e.metaKey) return; down(e.code); this.use('keyboard'); });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); if (this.mode === 'map' && e.code === 'Space') e.preventDefault(); });
    addEventListener('blur', () => { this.keys.clear(); this.touched.clear(); });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.wheel += Math.sign(e.deltaY) * 0.12; }, { passive: false });
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') { canvas.setPointerCapture(e.pointerId); this.use('touch'); const part = e.clientX < innerWidth * 0.42 ? 'stick' : 'look'; this.touch[part] ??= { id: e.pointerId, x: e.clientX, y: e.clientY }; return; }
      this.use('keyboard');
      if (this.open) return;
      if (document.pointerLockElement !== canvas) { this.grab(); if (canvas.requestPointerLock) return; }
      down(`Mouse${e.button}`);
    });
    addEventListener('pointermove', (e) => {
      const { stick: s, look: l } = this.touch;
      if (s?.id === e.pointerId) this.touch.move = [(e.clientX - s.x) / 62, -(e.clientY - s.y) / 62];
      if (l?.id === e.pointerId) { this.mouse[0] += (e.clientX - l.x) * 1.5; this.mouse[1] += (e.clientY - l.y) * 1.5; l.x = e.clientX; l.y = e.clientY; }
    });
    addEventListener('mousemove', (e) => { if (document.pointerLockElement === canvas) { this.mouse[0] += e.movementX; this.mouse[1] += e.movementY; } });
    const up = (e) => { this.keys.delete(`Mouse${e.button}`); if (this.touch.stick?.id === e.pointerId) { this.touch.stick = null; this.touch.move = [0, 0]; } if (this.touch.look?.id === e.pointerId) this.touch.look = null; };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== canvas) { for (const k of ['Mouse0', 'Mouse1', 'Mouse2']) this.keys.delete(k); if (!this.open && !this.let) this.hits.add('pause'); this.let = false; } });
    addEventListener('gamepadconnected', () => this.use('gamepad'));
  }

  /** A finger or the mouse on the map: on the pad it walks, anywhere else it looks round. */
  reach(part, e, x = e.clientX, y = e.clientY) { if (this.touch[part]) return; if (e.pointerType === 'touch') this.use('touch'); this.touch[part] = { id: e.pointerId, x, y }; if (part === 'stick') this.touch.move = [(e.clientX - x) / 62, -(e.clientY - y) / 62]; }
  grab() { if (this.device === 'keyboard') this.canvas.requestPointerLock?.()?.catch?.(() => {}); }
  /** Gives the mouse back, for a menu. */
  free() { if (document.pointerLockElement) { this.let = true; document.exitPointerLock(); } }
  use(device) { if (device !== this.device) { this.device = device; this.onDevice(device); } }
  name(action) { return NAMES[this.device][action] ?? ''; }
  trigger(action) { this.hits.add(action); this.touched.add(action); }
  release(action) { this.touched.delete(action); }
  pad() { for (const p of navigator.getGamepads?.() ?? []) if (p?.connected && p.axes.length >= 4) return p; return null; }
  rumble(strong, weak, ms) { if (this.device === 'gamepad') this.pad()?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {}); }

  update(dt) {
    const on = (...c) => c.some((q) => this.keys.has(q));
    const arrow = (c) => !this.open && on(c); // in a menu they choose things
    let x = (on('KeyD') || arrow('ArrowRight')) - (on('KeyA') || arrow('ArrowLeft')), y = (on('KeyW') || arrow('ArrowUp')) - (on('KeyS') || arrow('ArrowDown')), m = Math.hypot(x, y);
    if (m > 0) { const s = (on(...KEYS.walk) ? 0.4 : 1) / m; x *= s; y *= s; }
    this.look.x = this.mouse[0] * 0.0026 * this.speed; this.look.y = this.mouse[1] * 0.0022 * this.speed; this.zoom = this.wheel; this.flick = null;
    this.mouse = [0, 0]; this.wheel = 0;
    if (this.touch.stick) { const [tx, ty] = stick(...this.touch.move, 0.1, 1.2), c = Math.max(1, Math.hypot(tx, ty)); x = tx / c; y = ty / c; }
    const p = this.pad(); this.pads.clear(); this.menuWay = null;
    if (p) {
      const [lx, ly] = stick(p.axes[0], p.axes[1]), [rx, ry] = stick(p.axes[2], p.axes[3], 0.13, 1.9), down = p.buttons.map((b) => b.pressed || b.value > 0.35), hit = (i) => down[i] && !this.before[i];
      if (lx || ly || rx || ry || down.some(Boolean)) this.use('gamepad');
      if (lx || ly) { x = lx; y = -ly; }
      const tilt = Math.hypot(p.axes[2], p.axes[3]);
      if (tilt < 0.3) this.ready = true; else if (tilt > 0.7 && this.ready) { this.ready = false; this.flick = { x: p.axes[2] / tilt, y: -p.axes[3] / tilt }; }
      this.look.x += rx * 3.1 * dt * this.speed; this.look.y += ry * 2.1 * dt * this.speed;
      for (const [a, bs] of Object.entries(PADS)) if (bs.some(hit)) { if (a === 's1' || a === 's2') { if (this.bump && this.bump.a !== a) { this.hits.add('s3'); this.pads.add('s3'); this.bump = null; } else this.bump = { a, t: 0 }; } else this.hits.add(a); }
      for (const [name, i] of Object.entries(PAD)) if (hit(i)) this.pads.add(name);
      if (this.bump && (this.bump.t += dt) > CHORD) { this.hits.add(this.bump.a); this.bump = null; }
      this.both = down[PAD.LB] && down[PAD.RB];
      const [sx, sy] = this.mode === 'map' ? [0, 0] : p.axes, wx = down[PAD.LEFT] || sx < -0.55 ? -1 : down[PAD.RIGHT] || sx > 0.55 ? 1 : 0, wy = down[PAD.UP] || sy < -0.55 ? -1 : down[PAD.DOWN] || sy > 0.55 ? 1 : 0;
      if (wx || wy) { this.menuWait -= dt; if (this.menuWait <= 0) { this.menuWay = { x: wx, y: wy }; this.menuWait = this.menuHeld ? 0.13 : 0.34; this.menuHeld = true; } } else { this.menuWait = 0; this.menuHeld = false; }
      this.scroll = this.mode === 'map' ? 0 : ry; this.before = down;
    }
    if (this.invert) this.look.y *= -1;
    m = Math.max(1, Math.hypot(x, y)); this.move.x = x / m; this.move.y = y / m; this.now = this.hits; this.hits = new Set();
  }
  /** Takes this frame's steps and buttons away, because a menu is open. */
  still() { this.move.x = this.move.y = this.look.x = this.look.y = this.zoom = 0; this.now = new Set(); this.flick = null; }
  /** Leaves only what one can do with the map open. */
  roam() { const now = new Set(); for (const [a, b] of Object.entries(ROAM)) if (this.device === 'gamepad' ? this.pads.has(b) : this.now.has(a)) now.add(a); this.now = now; this.zoom = 0; this.flick = null; }
  held(action) { if (this.mode === 'menu' || (this.mode && !ROAM[action])) return false; if (this.mode && this.device === 'gamepad') return !!this.before[PAD[ROAM[action]]]; return this.touched.has(action) || (KEYS[action] ?? []).some((c) => this.keys.has(c)) || (action === 's3' ? this.both : (PADS[action] ?? []).some((i) => this.before[i])); }
  pressed(action) { return this.now.has(action); }
}
