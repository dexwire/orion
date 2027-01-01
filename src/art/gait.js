// How legs and arms move while walking and running. Curves of the joints over one cycle, as they are in people, and nothing else; rig.js puts them on a body.
// A cycle begins when the foot comes down. Angles in degrees: hip and arm: ahead is positive. knee and elbow: how far bent. toe: positive is up.
const TURN = Math.PI * 2, RAD = Math.PI / 180;
const mix = (a, b, t) => a + (b - a) * t;

/** A smooth closed curve through [when, value] points, as a table. It never overshoots a point that is a peak. */
function curve(points, n = 96) {
  const at = (i) => { const k = points.length, j = ((i % k) + k) % k; return [points[j][0] + Math.floor(i / k), points[j][1] * RAD]; };
  const slope = (i) => { const [a, p] = at(i - 1), [b, q] = at(i), [c, r] = at(i + 1), s = (q - p) / (b - a), t = (r - q) / (c - b); return s * t <= 0 ? 0 : (2 * s * t) / (s + t); };
  const table = new Float32Array(n + 1);
  for (let k = 0; k <= n; k++) {
    const t = k / n; let i = points.length - 1; while (i >= 0 && at(i)[0] > t) i--;
    const [a, p] = at(i), [b, q] = at(i + 1), w = b - a, u = (t - a) / w, u2 = u * u, u3 = u2 * u;
    table[k] = (2 * u3 - 3 * u2 + 1) * p + (u3 - 2 * u2 + u) * slope(i) * w + (3 * u2 - 2 * u3) * q + (u3 - u2) * slope(i + 1) * w;
  }
  return (phase) => { const x = (((phase % 1) + 1) % 1) * n, i = Math.floor(x); return mix(table[i], table[Math.min(n, i + 1)], x - i); };
}

const WALK = {
  hip: curve([[0, 23], [0.3, 4], [0.52, -14], [0.62, -7], [0.86, 25]]),
  knee: curve([[0, 4], [0.13, 15], [0.38, 5], [0.6, 36], [0.72, 56], [0.96, 3]]),
  toe: curve([[0, 16], [0.09, 0], [0.38, 0], [0.6, -42], [0.84, 0], [0.95, 16]]),
  arm: curve([[0, -24], [0.5, 17]]), elbow: curve([[0, 14], [0.54, 34]]),
};
const RUN = {
  hip: curve([[0, 30], [0.17, 12], [0.38, -20], [0.5, -12], [0.82, 46]]),
  knee: curve([[0, 20], [0.14, 38], [0.32, 20], [0.6, 104], [0.95, 17]]),
  toe: curve([[0, 4], [0.07, 0], [0.18, 0], [0.38, -48], [0.56, -74], [0.88, 2]]),
  arm: curve([[0, -40], [0.5, 28]]), elbow: curve([[0, 64], [0.5, 102]]),
};
/** How long a foot stays on the ground, as a share of the cycle. */
const STANCE = [0.6, 0.34];

/** How much of a run it is, 0 to 1, and how many cycles a second. leg: how long the legs are, in metres. */
export const runShare = (v) => { const t = Math.min(1, Math.max(0, (v - 1.9) / 2.6)); return t * t * (3 - 2 * t); };
export const cadence = (v, leg) => Math.min(1, v / 0.7) * (0.85 + 0.19 * Math.min(v, 9)) * Math.sqrt(0.5 / Math.max(0.2, leg));
/** How far the legs swing, so that the feet keep up with the ground without doing the splits. */
export function amplitude(v, leg, run) {
  const needs = (v * mix(...STANCE, run)) / Math.max(0.3, cadence(v, leg)), has = mix(0.62, 0.6, run) * leg;
  return Math.min(mix(1, 0.86, run), Math.max(0.55, needs / has));
}

/** One leg at a moment of its cycle. Writes into out: ahead and down (from hip to ankle, as shares of a stretched leg), toe and load (1 while it carries the body). thigh: how much of the leg is thigh. */
export function legAt(out, phase, run, size, thigh = 0.5) {
  const t = ((phase % 1) + 1) % 1, of = (k) => mix(WALK[k](t), RUN[k](t), run), hip = of('hip') * size, knee = of('knee') * mix(0.5, 1, size), shin = hip - knee;
  out.ahead = Math.sin(hip) * thigh + Math.sin(shin) * (1 - thigh); out.down = Math.cos(hip) * thigh + Math.cos(shin) * (1 - thigh); out.toe = of('toe') * size;
  const on = mix(...STANCE, run), edge = 0.07; out.load = Math.min(1, Math.max(0, (on + edge - t) / (edge * 2)) + Math.max(0, (t - 1 + edge) / edge)); return out;
}
/** The arm of the same side: it goes back when the leg goes ahead. The forearm follows a little later, so the hand swings farthest. */
export function armAt(out, phase, run, size) {
  out.arm = mix(WALK.arm(phase), RUN.arm(phase), run) * size; out.elbow = mix(WALK.elbow(phase - 0.05), RUN.elbow(phase - 0.05), run); return out;
}
/** How high the body is, as a share of the leg: walking, it is highest over the standing foot; running, in the air between two steps. */
export const bobAt = (phase, run) => mix(-0.035 - 0.018 * Math.cos(TURN * 2 * (phase - 0.04)), -0.03 - 0.05 * Math.cos(TURN * 2 * (phase - 0.13)), run);
