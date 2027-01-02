// How everything that makes a hero hit harder adds up. The first bonuses count in full, and each one on top of them a little less, so that more of the same is never the only good choice.
/** What bonuses of so much in all are worth: 20% stays 18%, 50% is 38%, 100% is 62% and 200% is 91%. */
export const tapered = (b) => (b > 0 ? b / (1 + b * 0.6) : b);
/** The same for faster attacks, and for the chance to hit twice as hard. */
export const quickOf = tapered, critOf = (c) => (c > 0 ? c / (1 + c * 0.5) : c);
/** What holds or confuses a foe also opens it up: then everything hurts it more, whoever does it. That is how heroes win who do not live by damage. */
const OPENS = ['stun', 'root', 'sleep', 'fear', 'charm', 'blind', 'lift'];
export const exposed = (fx) => OPENS.some((k) => fx[k] > 0), OPENED = 1.3;
/** Shots and spells lose strength on a long way: full up to this many metres, and down to this much from twice as far on. far: how much farther a hero reaches. */
const NEAR = 7, FAINT = 0.4;
/** The boss at the end of a world has its own answer to distance, see worldboss.js, and so shots and spells carry farther there. */
const OPEN_NEAR = 9, OPEN_FAINT = 0.55;
export const overDistance = (d, far = 0, open = false) => { const n = (open ? OPEN_NEAR : NEAR) * (1 + far); return 1 - (1 - (open ? OPEN_FAINT : FAINT)) * Math.min(1, Math.max(0, d / n - 1)); };
/** Foes get used to being stunned, scared, charmed and the like: how much of the next one is left after so many seconds of it. It wears off again. Webs, vines and nets always hold in full. */
export const WEARS = ['stun', 'sleep', 'fear', 'charm', 'lift', 'silence', 'blind'], usedTo = (n) => 1 / (1 + n * 0.2), FORGETS = 0.35;
/** How often a blinded foe misses. */
export const BLIND = 0.65;
