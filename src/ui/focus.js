// Moves through menus with a controller or the arrow keys, and types with one: every button, field and slider can be reached.
const USED = 'button:not([disabled]), input:not([disabled]), textarea, [data-focus]';

export function createFocus(input, audio) {
  let board = null;
  const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[hidden], [inert]'); };
  const root = () => board?.box ?? [...document.querySelectorAll('.panel:not([hidden])')].at(-1);
  const all = () => [...(root()?.querySelectorAll(USED) ?? [])].filter(shown);
  const go = (e) => { api.moved = true; e.focus({ preventScroll: true, focusVisible: true }); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  function step(x, y) {
    const here = document.activeElement, list = all(); if (!list.length) return;
    if (!list.includes(here)) return go(list.find((e) => e.matches('[data-first], .on')) ?? list[0]);
    if (here.type === 'range' && x) { here.value = Number(here.value) + x * Number(here.step || 1); here.dispatchEvent(new Event('input', { bubbles: true })); return; }
    const a = here.getBoundingClientRect(); let best = null, much = 1e9;
    const body = x && here.closest('.body'); for (const e of list) { if (e === here || (body && !body.contains(e))) continue; const b = e.getBoundingClientRect(), ahead = x ? (x > 0 ? b.left - a.right : a.left - b.right) : y > 0 ? b.top - a.bottom : a.top - b.bottom, mid = x ? (x > 0 ? b.left + b.width / 2 - a.left - a.width / 2 : a.left + a.width / 2 - b.left - b.width / 2) : y > 0 ? b.top + b.height / 2 - a.top - a.height / 2 : a.top + a.height / 2 - b.top - b.height / 2; if (mid <= 2 || ahead < -Math.min(x ? b.width : b.height, x ? a.width : a.height) * 0.6) continue; const side = x ? Math.max(0, b.top - a.bottom, a.top - b.bottom) + Math.abs(b.top + b.height / 2 - a.top - a.height / 2) * 0.06 : Math.max(0, b.left - a.right, a.left - b.right) + Math.abs(b.left + b.width / 2 - a.left - a.width / 2) * 0.06, v = Math.max(0, ahead) + side * (x ? 3 : 0.4); if (v < much) { much = v; best = e; } }
    if (best) { go(best); audio.ui('tick'); }
  }
  // ---- A keyboard on the screen, for a controller
  const ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm-_'];
  function type(field) {
    const box = document.createElement('div'); box.className = 'panel keys'; let up = !field.value;
    const put = (c) => { if (field.maxLength > 0 && field.value.length >= field.maxLength) return; field.value += c; field.dispatchEvent(new Event('input', { bubbles: true })); if (up && !field.dataset.caps) { up = false; draw(); } seen(); }, seen = () => { box.querySelector('output').textContent = field.value || ' '; };
    const draw = () => { const at = document.activeElement?.dataset?.k; box.innerHTML = `<output></output>${ROWS.map((r) => `<div>${[...r].map((c) => `<button type="button" data-k="${c}">${up || field.dataset.caps ? c.toUpperCase() : c}</button>`).join('')}</div>`).join('')}<div><button type="button" data-k="up">Shift</button><button type="button" class="wide" data-k=" ">Space</button><button type="button" data-k="back">Delete</button><button type="button" class="main" data-k="done">Done</button></div>`; seen(); go(box.querySelector(`[data-k="${CSS.escape(at ?? 'q')}"]`)); };
    const back = () => { field.value = field.value.slice(0, -1); field.dispatchEvent(new Event('input', { bubbles: true })); seen(); }, close = () => { box.remove(); board = null; go(field); };
    box.addEventListener('click', (e) => { const k = e.target.dataset.k; if (!k) return; if (k === 'done') close(); else if (k === 'back') back(); else if (k === 'up') { up = !up; draw(); } else put(e.target.textContent === 'Space' ? ' ' : e.target.textContent); });
    document.body.append(box); board = { box, close, back }; draw();
  }
  addEventListener('keydown', (e) => { if (!input.open || e.target.matches?.('[data-own]')) return; const way = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code]; if (!way || (e.target.matches('input:not([type=range])') && way[0])) return; e.preventDefault(); step(...way); });
  const api = {
    moved: false,
    /** Call every frame while a menu is open. back: what B does. tab: what the bumpers do. */
    update(dt, { back, tab }) {
      const p = input.pads, own = !board && document.activeElement?.matches?.('[data-own]'); if (input.menuWay && !own) step(input.menuWay.x, input.menuWay.y); const here = document.activeElement;
      if (p.has('A') && !own) { if (here?.matches?.('input:not([type=range]):not([type=checkbox])') && root()?.contains(here)) type(here); else if (all().includes(here)) here.click(); else step(0, 1); }
      if (p.has('B')) board ? board.close() : back?.(); if (p.has('X') && board) board.back(); if (p.has('START') && board) { board.close(); input.now.delete('pause'); } if (!board) { if (p.has('LB')) tab?.(-1); if (p.has('RB')) tab?.(1); }
      if (input.scroll && !own && input.device === 'gamepad') { let e = here; while (e && e !== document.body && !(e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; e = e && e !== document.body ? e : [...(root()?.querySelectorAll('.scroll') ?? [])].find((q) => q.scrollHeight > q.clientHeight + 4); if (e) e.scrollTop += input.scroll * 1100 * dt; }
    },
    first(box) { if (input.device !== 'touch') { const e = box.querySelector('[data-first]') ?? box.querySelector('.tabs .on') ?? [...box.querySelectorAll(USED)].find(shown); if (e) go(e); } }, typing: () => !!board,
  };
  addEventListener('pointerdown', () => { api.moved = false; }, true);
  return api;
}
