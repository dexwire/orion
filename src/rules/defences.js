// How foes defend themselves. Raw strength alone is a slow answer to each of these, and every one has a quick one.
import { FOE_IDS, foeById } from './foes.js';

/** from: the level they learn it at. time: how long it lasts. cool: seconds until the next one. */
export const DEFENCES = {
  guard: { name: 'Raises its guard', from: 2, time: 3, cool: 8, wait: 0.2, rest: 0.2, text: 'Most of a blow from the front is lost on it. Go round it, charge your attack, or stun, hold or scare it, and the guard is broken.' },
  ward: { name: 'Wraps itself in a ward', from: 2, time: 9, cool: 15, wait: 0.7, rest: 0.4, text: 'The next few hits hardly hurt it, however hard they are. Many small ones, helpers and poison use it up fast. Weakening or silencing it takes it off at once.' },
  dodge: { name: 'Jumps out of the way', from: 3, time: 0.4, cool: 5, wait: 0.4, rest: 0.25, text: 'It sees single blows and shots coming. Hit it while it strikes, hit everything around you, or slow it down or hold it first. Webs, nets and vines always catch it.' },
};
export const GUARDED = 0.8, WARDED = 0.9;
const WHO = {
  guard: 'raider brute sandscale frosthorn restless shellback rustguard digger ashscale boneguard shardguard capbrute rocky perched',
  ward: 'hexer croaker sporeling cinderling mourner gloomhoot thornbark wrapped djinn petalwitch gravecaller',
  dodge: 'slinger wolfkin ratling strawman antlered snowhunter hareblade leafblade stalker nightfang meddler',
};
const TAKES = Object.fromEntries(Object.entries(WHO).flatMap(([d, l]) => l.split(' ').map((id) => [id, d])));
for (const id of FOE_IDS) if ((foeById(id).big || foeById(id).boss) && !foeById(id).world) TAKES[id] = 'ward'; // the one at the end of a world needs none: it opens itself up, see worldboss.js
/** What a foe of this kind does to defend itself at a level, or null. Some just hit. */
export const defenceOf = (kind, level) => { const d = TAKES[kind]; return d && level >= DEFENCES[d].from ? d : null; };
/** Seconds until it can do that again. Those of higher levels are quicker about it. */
export const coolOf = (d, level) => DEFENCES[d].cool * (1 - 0.02 * Math.min(12, level - 2));
/** How many hits a ward takes. */
export const wardOf = (kind) => (foeById(kind).boss ? 8 : foeById(kind).big ? 6 : 3);
/** Whether what a blow does to a foe gets through its guard. */
export const breaksGuard = (fx) => !!fx && ['stun', 'root', 'lift', 'sleep', 'fear', 'charm', 'blind', 'pull'].some((k) => fx[k] > 0);
