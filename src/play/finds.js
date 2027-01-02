// Everything that is done without a fight: gathering what grows, taking back what was stolen, picking pockets, and listening to a camp from close by.
import { AGAIN, FINDS, LOOT, isBack } from '../rules/finds.js';
import { jobsOf } from '../rules/hero.js';

const TIME = 1.1, LISTEN = 5, CLOSE = 10.5, SHINE = { food: 'rage', herb: 'life', ore: 'light', fibre: 'moon' };

/** w: the world around, as in game.js. hero(): what the server knows of the hero. world(): the id of the world. now(): the server's clock. */
export function createFinds(w, { hero, world, now, act, toast, progress }) {
  const { zone, view, effects } = w, all = [...zone.finds.map((f) => ({ ...f, f: FINDS[f.kind] })), ...zone.loot.map((l) => ({ ...l, loot: true }))], asked = new Set(); let doing = null, beat = 0, heard = 0;
  const jobs = () => jobsOf(hero()).filter((j) => j.world === world() && j.have < j.need), there = (o) => !asked.has(o.id) && isBack(hero().picked?.[world()], o.id, now(), w.me?.has('regrow')), danger = (o, r) => w.foes.near(o.x, o.z, r).find((f) => !distracted(f) && (f.target === w.me || (!f.mine && (f.eyes ? f.eyes === w.id() : f.shown > 0))));
  // Somebody who cannot act, or only has eyes for a summon, an illusion or a friend, can be robbed in plain sight
  const helpless = (f) => f.stun > 0 || ['stun', 'sleep', 'root', 'fear', 'charm', 'blind'].some((k) => f.fx[k] > 0), distracted = (f) => { if (!(f.hp > 0)) return false; if (helpless(f)) return true; return f.mine ? !!f.target && f.target !== w.me : !!f.eyes && f.eyes !== w.id(); };
  const open_ = (o) => zone.sections.open(o.section); // not through the wall of a closed land
  const open = (f) => unaware(f) || distracted(f);
  const unaware = (f) => f.hp > 0 && !f.target && !f.angry, pocketed = (f) => hero().picked?.[world()]?.[`f${f.id}`] > now() / 60e3 - AGAIN.pocket, nimble = () => w.me.has('goods');
  /** Who keeps somebody from a bag: whoever is after them, and, unless they sneak, whoever still stands near it. Nobody has to have learned anything to take it. */
  const guard = (o) => danger(o, 25) ?? (w.me.sneak ? null : w.foes.near(o.x, o.z, 11).find((f) => f.hp > 0 && Math.abs(f.y - o.y) < 5 && !distracted(f)));
  const purse = (f, asked = false) => act('pocket', { id: f.id, level: f.level, kind: f.kindOf.id, ...(asked && { asked }) });
  const close = (f, d) => Math.hypot(f.x - w.me.x, f.z - w.me.z) - f.r < d;
  function refresh() { for (const o of all) view.hide(o.id, !there(o)); }
  const wants = (o, list = jobs()) => list.some((j) => (j.kind === 'gather' && j.zone === o.kind) || (j.kind === 'steal' && j.zone === o.id) || (!o.loot && (j.deed === 'find' || j.deed === o.f.sort)));
  refresh();
  const api = {
    all, there, refresh, get busy() { return !!doing; },
    /** What can be picked up or stolen where the hero stands, for the line on the screen. */
    near() {
      const { me } = w; if (doing) return doing.n; if (me.gliding || w.riding?.()) return null;
      const o = all.reduce((best, q) => { const d = Math.hypot(q.x - me.x, q.z - me.z); return d < (best?.d ?? (me.has('longpick') && !q.loot ? 5 : 2)) && Math.abs(q.y - me.y) < 2 && there(q) && open_(q) ? { q, d } : best; }, null)?.q;
      if (o) return o.loot ? { kind: 'loot', o, text: `Take back ${LOOT[o.what]}`, more: guard(o) ? `The ${guard(o).kindOf.name.toLowerCase()} is in the way` : 'Somebody stole it' } : { kind: 'find', o, text: `Gather ${o.f.name.toLowerCase()}`, more: { food: 'Something to eat', herb: 'A herb', ore: 'An ore', fibre: 'Something to spin or sew with' }[o.f.sort] };
      if (me.hp <= 0) return null; if (me.has('begs')) { const f = w.foes.near(me.x, me.z, 6).find((q) => q.hp > 0 && q.fx.charm > 0 && !q.kindOf.boss && close(q, 4) && !pocketed(q)); if (f) return { kind: 'pocket', asked: true, f, text: 'Ask for its purse', more: `${f.kindOf.name}, charmed` }; }
      if (!me.has('pockets')) return null; const f = w.foes.near(me.x, me.z, 2.4).find((q) => (me.sneak ? open(q) : distracted(q)) && !q.kindOf.boss && Math.hypot(q.x - me.x, q.z - me.z) - q.r < 1.7 && !pocketed(q)); return f ? { kind: 'pocket', f, text: 'Pick its pocket', more: distracted(f) ? `${f.kindOf.name}, ${helpless(f) ? 'helpless' : 'busy with somebody else'}` : f.kindOf.name } : null;
    },
    use(n) {
      const { me } = w; if (doing) return;
      const alert = n.kind === 'loot' && guard(n.o); if (alert) return toast(`The ${alert.kindOf.name.toLowerCase()} is in the way. Beat it, charm it, keep it busy, or sneak past.`);
      doing = { n, t: 0, x: me.x, z: me.z, time: n.kind === 'pocket' ? 0.7 : n.kind === 'find' ? TIME / (1 + me.stat('deft')) : TIME }; me.cancel(); const at = n.o ?? n.f; me.yaw = Math.atan2(me.x - at.x, me.z - at.z); w.sound('pickup', me, { pitch: 0.7, gain: 0.3 });
    },
    /** A blow that also takes the purse, once from each. */
    rob(f) { if (f.hp > 0 && !f.kindOf.boss && !pocketed(f)) purse(f).catch(() => {}); },
    /** Whatever can be picked up now, for those who see it on the map. */
    spots: () => all.filter((o) => !o.loot && there(o) && open_(o)),
    /** Camps, goods and sacks that a job asks for: { x, z, kind }. cave: only those in it, or null for the hills, where what lies in a dungeon is shown at its opening. */
    wanted(cave) {
      const list = jobs(), out = []; if (!list.length) return out; const mouth = (id) => zone.caves.find((d) => d.id === id);
      for (const o of all) if (wants(o, list) && there(o) && open_(o)) { if (cave ? o.cave === zone.caves.find((d) => d.cave === cave)?.id : !o.cave) out.push({ x: o.x, z: o.z, kind: o.loot ? 'steal' : 'gather' }); else if (!cave && o.loot) { const d = mouth(o.cave); out.push({ x: d.x, z: d.z, kind: 'steal' }); } }
      for (const j of list) if (j.kind === 'spy') { const p = zone.packs.find((q) => q.id === j.zone); if (!p) continue; const d = p.cave && mouth(p.cave); if (cave ? d?.cave === cave : true) out.push(d && !cave ? { x: d.x, z: d.z, kind: 'spy' } : { x: p.x, z: p.z, kind: 'spy' }); }
      // Those to fight: the closest camps where somebody is left, or will be again by the time the hero gets there. Bosses are shown by their dungeon
      for (const j of list) if (!j.deed && !['gather', 'steal', 'trial', 'boss'].includes(j.kind) && w.foes.prey) {
        const { left, gone } = w.foes.prey(j), camps = left.length ? left.map(([p]) => p) : [...new Set(gone.map((id) => w.foes.packs.find((p) => p.members.some((m) => m.id === id))))].filter((p) => !p.cave);
        for (const p of camps.sort((a, b) => Math.hypot(a.x - w.me.x, a.z - w.me.z) - Math.hypot(b.x - w.me.x, b.z - w.me.z)).slice(0, 5)) { const d = p.cave && mouth(p.cave); if (d ? cave === d.cave : !cave) out.push({ x: p.x, z: p.z, kind: 'hunt' }); else if (d && !cave && j.kind !== 'any') out.push({ x: d.x, z: d.z, kind: 'hunt' }); }
      }
      return out;
    },
    update(dt) {
      const { me } = w;
      if (doing) {
        const d = doing, f = d.n.f; d.t += dt; me.bent = true;
        if (me.hp <= 0 || (me.hurtT < 0.3 && !(d.n.kind === 'find' && me.has('busyhands'))) || me.attackTime >= 0 || me.act || Math.hypot(me.x - d.x, me.z - d.z) > 0.5 || (f && (d.n.asked ? !(f.fx.charm > 0) || !close(f, 5) : !open(f) || !close(f, 2.6))) || (d.n.kind === 'loot' && danger(d.n.o, 25))) { doing = null; me.bent = false; progress(0); }
        else if (d.t < d.time) { progress(d.t / d.time); if (d.n.o && Math.random() < dt * 14) effects.trail({ x: d.n.o.x, y: d.n.o.y + 0.3, z: d.n.o.z }, d.n.o.loot ? 'gold' : SHINE[d.n.o.f.sort], 1.3); }
        else {
          doing = null; me.bent = false; progress(0); w.sound('pickup', me);
          if (f && d.n.asked) purse(f, true).then(() => toast('It is glad to help.')).catch((e) => toast(e.message));
          else if (f) { if (!nimble() && Math.random() < 0.15) { f.angry = w.id(); f.look = 0; f.shown = 5; toast('It felt your hand in its pocket.'); } else purse(f).then(() => toast('It did not notice a thing.')).catch((e) => toast(e.message)); }
          else { const { o } = d.n; asked.add(o.id); view.hide(o.id, true); effects.lift(o, o.loot ? 'gold' : SHINE[o.f.sort]); act(o.loot ? 'loot' : 'gather', o.loot ? { id: o.id, level: zone.levelAt(o.x, o.z, o.y + 0.6) } : { id: o.id, kind: o.kind }).catch((e) => toast(e.message)).finally(() => { asked.delete(o.id); refresh(); }); }
        }
      }
      if ((beat -= dt) < 0) { beat = 0.25; if ((api.turn = ((api.turn ?? 0) + 1) % 24) === 0) refresh(); const list = jobs(); api.shine = all.filter((o) => Math.hypot(o.x - me.x, o.z - me.z) < 34 && there(o)); for (const o of api.shine) o.much = wants(o, list) ? 9 : 2.2; }
      for (const o of api.shine ?? []) if (Math.random() < dt * o.much) effects.trail({ x: o.x + (Math.random() - 0.5) * 0.9, y: o.y + 0.25 + Math.random() * 0.7, z: o.z + (Math.random() - 0.5) * 0.9 }, o.loot ? 'gold' : SHINE[o.f.sort], o.much > 5 ? 1.6 : 1);
      // Listening to a camp
      const job = me.hp > 0 && me.sneak && !doing ? jobs().find((j) => j.kind === 'spy' && zone.packs.some((p) => p.id === j.zone && Math.hypot(p.x - me.x, p.z - me.z) < CLOSE && (!p.cave || zone.under(me)))) : null, crowd = job ? w.foes.all().filter((f) => f.pack?.id === job.zone) : [];
      api.listening = null; if (job && crowd.length && crowd.every(unaware)) { heard += dt; api.listening = { kind: 'listen', text: 'Listening. Stay low and keep still', more: job.name }; progress(heard / LISTEN); if (heard > LISTEN) { heard = 0; progress(0); api.listening = null; w.deed(`spy.${job.zone}`); toast('You have heard enough. Now get away.'); w.sound('pickup', me); } } else if (heard) { heard = 0; if (!doing) progress(0); }
    },
  };
  return api;
}
