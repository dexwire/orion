// Plays the sounds that sounds.js makes: how loud, from which side, and when. The tunes are Perimeter's, which make themselves up as they go.
import { MUSIC_PITCH, RATE, SOUNDS, makeEcho, makeSound } from '../art/sounds.js';

const FAR = 38, MOST = 34, SAME = 5; // how far off, how many at once, and how many of one kind
// Notes in half steps above the low D, and how lively each place is. beat: seconds between notes.
const TUNES = {
  village: { notes: [0, 2, 4, 7, 9, 12, 14, 16, 19], bass: [0, 7, 9, 5], beat: 0.36, voice: 'string', rest: [2, 5] },
  forest: { notes: [0, 2, 5, 7, 9, 12, 14, 17, 19], bass: [0, 5, 7, 0], beat: 0.42, voice: 'string', rest: [3, 7] },
  snow: { notes: [12, 14, 16, 19, 21, 24, 26, 28], bass: [0, 4, 9, 7], beat: 0.6, voice: 'bell', rest: [4, 8] },
  // Low and a little crooked
  swamp: { notes: [0, 3, 5, 6, 7, 10, 12, 15, 17], bass: [0, 3, 5, -2], beat: 0.44, voice: 'string', rest: [2, 6] },
  canyon: { notes: [0, 2, 5, 7, 10, 12, 14, 17], bass: [0, -2, 5, 0], beat: 0.34, voice: 'string', rest: [2, 5] },
  // The battle for the castle
  battle: { notes: [0, 3, 5, 7, 8, 12, 15, 17, 19], bass: [0, 0, 3, -2], beat: 0.24, voice: 'string', rest: [0.5, 1] },
  volcano: { notes: [0, 3, 5, 7, 10, 12, 15], bass: [0, 3, -2, 0], beat: 0.5, voice: 'string', rest: [4, 8] },
  crystal: { notes: [7, 11, 14, 16, 19, 23, 26, 28], bass: [0, 4, -3, 2], beat: 0.7, voice: 'bell', rest: [3, 6] },
  colony: { notes: [0, 3, 5, 7, 10, 12, 15, 17], bass: [0, 5, 3, 7], beat: 0.3, voice: 'string', rest: [2, 5] },
  desert: { notes: [0, 1, 4, 5, 7, 8, 12, 13, 16], bass: [0, 5, 1, 0], beat: 0.38, voice: 'string', rest: [3, 6] },
  icecave: { notes: [7, 9, 14, 16, 21, 23, 26, 28], bass: [4, 0, 9, 7], beat: 0.8, voice: 'bell', rest: [3, 7] },
  shrooms: { notes: [2, 6, 7, 9, 13, 14, 18, 21], bass: [2, 7, 9, 2], beat: 0.44, voice: 'bell', rest: [2, 5] },
  roots: { notes: [0, 2, 4, 7, 9, 12, 14, 16], bass: [0, 5, 7, 2], beat: 0.5, voice: 'string', rest: [3, 6] },
  // A hammering beat
  goldmine: { notes: [0, 3, 5, 7, 10, 12, 15, 17, 19], bass: [0, 0, 5, 3], beat: 0.32, voice: 'string', rest: [2, 5] },
  // Drops that fall into still water
  grotto: { notes: [0, 3, 7, 10, 14, 15, 19, 22, 26], bass: [0, 3, -2, 5], beat: 0.56, voice: 'bell', rest: [2, 6] },
  magma: { notes: [0, 1, 3, 7, 8, 12, 13, 15], bass: [0, 1, -4, 0], beat: 0.46, voice: 'string', rest: [3, 7] },
  crypt: { notes: [0, 1, 5, 7, 8, 12, 13, 17], bass: [0, -4, 1, 0], beat: 0.62, voice: 'bell', rest: [3, 7] },
  sky: { notes: [4, 7, 9, 12, 14, 16, 19, 21, 24], bass: [5, 0, 9, 7], beat: 0.5, voice: 'bell', rest: [2, 5] },
};

export function createAudio(settings) {
  const Context = window.AudioContext ?? window.webkitAudioContext, none = { sound() {}, ui() {}, set() {}, update() {}, place() {} };
  if (!Context) return none;
  let ctx = null, out, music, press, echo, ear = null, cave = false, playing = 0, here = 'village', heat = 0;
  const heard = new Map(), samples = new Map(), buffers = new Map(), waiting = [...SOUNDS], loops = {};
  setTimeout(function make() { const until = performance.now() + (ear ? 7 : 24); while (waiting.length && performance.now() < until) { const name = waiting.shift(); samples.set(name, makeSound(name)); } if (waiting.length) setTimeout(make, 6); });
  function get(name) {
    if (!buffers.has(name) && samples.has(name)) { buffers.set(name, samples.get(name).map((data) => { const b = ctx.createBuffer(1, data.length, RATE); b.copyToChannel(data, 0); return b; })); samples.delete(name); }
    return buffers.get(name);
  }
  function start() {
    ctx = new Context(); press = new DynamicsCompressorNode(ctx, { threshold: -14, knee: 12, ratio: 5, attack: 0.004, release: 0.2 }); press.connect(ctx.destination); out = ctx.createGain(); music = ctx.createGain(); out.connect(press); music.connect(press); set();
    echo = ctx.createConvolver(); const [left, right] = makeEcho(ctx.sampleRate), room = ctx.createBuffer(2, left.length, ctx.sampleRate); room.copyToChannel(left, 0); room.copyToChannel(right, 1); echo.buffer = room; echo.connect(new GainNode(ctx, { gain: 0.5 })).connect(out);
  }
  let asked = -1e9;
  function wake() { if (!ctx) start(); if (ctx.state === 'running' || document.hidden || performance.now() - asked < 400) return; asked = performance.now(); ctx.resume().catch(() => {}); }
  addEventListener('keydown', wake); addEventListener('pointerup', wake); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : wake(); });
  function set() { if (!ctx) return; out.gain.setTargetAtTime(settings.sound * 0.8, ctx.currentTime, 0.03); music.gain.setTargetAtTime(settings.music * 0.8, ctx.currentTime, 0.03); }
  function sound(name, at = null, { gain = 1, pitch = 1, spread = 0.05, wet = 0.12, song = false } = {}) {
    if (!ctx || ctx.state !== 'running' || playing >= MOST || !get(name)) return;
    const now = ctx.currentTime, of = heard.get(name) ?? { at: -1, on: 0 }; if (!song && (now - of.at < 0.035 || of.on >= SAME)) return; // ten of the same at once are one, only louder
    let side = 0; if (cave) wet = Math.max(wet, 0.12) * 3;
    if (at && ear) { const dx = at.x - ear.x, dz = at.z - ear.z, d = Math.hypot(dx, (at.y ?? ear.y) - ear.y, dz); if (d > FAR) return; side = d < 0.5 ? 0 : ((dx * Math.cos(ear.look) - dz * Math.sin(ear.look)) / d) * Math.min(1, d / 6); gain *= (1 - d / FAR) / (1 + (d / 9) ** 2); if (gain < 0.01) return; }
    const all = get(name), source = new AudioBufferSourceNode(ctx, { buffer: all[Math.floor(Math.random() * all.length)], playbackRate: pitch * (1 + (Math.random() * 2 - 1) * spread) }), volume = new GainNode(ctx, { gain }), pan = new StereoPannerNode(ctx, { pan: side * 0.55 });
    source.connect(volume).connect(pan).connect(song ? music : out); if (wet) pan.connect(new GainNode(ctx, { gain: wet * (song ? settings.music : 1) })).connect(echo); playing++; of.at = now; of.on++; heard.set(name, of); source.onended = () => { playing--; of.on--; pan.disconnect(); }; source.start();
  }
  function loop(name, level) { if (!loops[name]) { if (level < 0.01 || !get(name)) return; const source = new AudioBufferSourceNode(ctx, { buffer: get(name)[0], loop: true }), volume = new GainNode(ctx, { gain: 0 }); source.connect(volume).connect(out); source.start(); loops[name] = volume.gain; } loops[name].setTargetAtTime(level, ctx.currentTime, 1.4); }
  const tune = { wait: 2, left: 0, at: 3, phrase: null, again: false }, note = (voice, step, gain) => sound(voice, null, { pitch: 2 ** ((step - MUSIC_PITCH[voice]) / 12), gain, spread: 0.001, wet: 0.45, song: true });
  function play(dt) {
    tune.wait -= dt; if (tune.wait > 0) return; const name = heat > 0 ? 'battle' : TUNES[here] ? here : 'village', { notes, bass, beat, voice, rest } = TUNES[name];
    if (tune.left === 0) { // every other tune repeats the last one, so there is something to recognise
      tune.again = !tune.again && tune.phrase?.name === name;
      if (!tune.again) { const steps = []; for (let i = 0; i < 16; i++) { const rests = Math.random() < (i % 4 === 0 ? 0.12 : i % 2 ? 0.62 : 0.4); tune.at = Math.max(0, Math.min(notes.length - 1, tune.at + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)])); steps.push(rests ? null : tune.at); } steps[14] = steps[15] = null; tune.phrase = { name, steps }; }
      tune.left = 16;
    }
    if (tune.phrase.name !== name) { tune.left = 0; tune.wait = heat > 0 ? 0.1 : 1.5; return; }
    const i = 16 - tune.left, step = tune.phrase.steps[i]; if (step !== null) note(voice, notes[step] + 12, 0.24 + (i % 4 ? 0 : 0.05) + Math.random() * 0.05); if (i % 4 === 0) note('low', bass[i / 4], 0.3); if (i % 4 === 2) note('string', bass[(i - 2) / 4] + 7, 0.1);
    tune.left--; tune.wait += beat * (i % 2 ? 0.94 : 1.06); if (tune.left === 0) tune.wait = rest[0] + Math.random() * (rest[1] - rest[0]);
  }
  const feet = new WeakMap(); let settle = 0, bird = 2, crowd = 3;
  return {
    sound, set, ui: (name, pitch = 1) => sound(name, null, { spread: 0.01, wet: 0.2, pitch }),
    fight() { heat = 6; },
    /** listener: { x, y, z, look }. walkers: everyone whose steps are heard. place: { name, cave, share, fire } */
    update(dt, listener, walkers, place) {
      ear = listener; cave = place.cave; here = place.name; heat = Math.max(0, heat - dt); wake(); if (ctx.state !== 'running') return;
      crowd = Math.min(3, crowd + dt * 9); // so many steps of others are heard in a second
      for (const f of walkers) {
        let foot = feet.get(f); if (!foot) feet.set(f, (foot = { steps: f.footfalls, hooves: f.hooves, flap: 0, wait: 0 })); foot.wait -= dt;
        foot.flap = f.gliding && (f.flying ?? f.vy > -0.6) ? foot.flap + dt : 0; // wings that only glide are still if (foot.flap > 0.8) { foot.flap = 0.1; sound('flap', f); }
        // The figures count their feet as they come down, so what is heard is what is seen. One sound for each, and never a rattle.
        const hoof = f.hooves !== foot.hooves, step = f.footfalls !== foot.steps; foot.steps = f.footfalls; foot.hooves = f.hooves; if ((!step && !hoof) || foot.wait > 0) continue;
        const own = f === walkers[0]; if (!own && crowd < 1) continue; if (!own) crowd--; foot.wait = hoof ? 0.07 : 0.13; foot.left = !foot.left;
        const under = place.under(f), snowy = (place.share?.snow ?? 0) > 0.5 || (place.share?.desert ?? 0) > 0.5, heavy = Math.min(1.5, Math.max(0.75, (f.tall ?? 1.5) / 1.5)) ** 0.5;
        sound(f.kind === 'rock' ? 'stepMonster' : under === 'water' ? 'stepWater' : hoof ? (under === 'stone' ? 'hoofStone' : 'hoof') : under === 'stone' ? 'stepStone' : snowy ? 'stepSnow' : 'stepGrass', f, { gain: (own ? 0.6 : 0.5) * (f.sneak ? 0.35 : 1) * (foot.left ? 0.85 : 1) * heavy, pitch: (foot.left ? 0.96 : 1.03) / heavy, spread: 0.06, wet: 0 });
      }
      settle -= dt; if (settle <= 0) { settle = 0.25; const s = place.share ?? {}; const own = walkers[0], air = own.gliding ? 0.35 + 0.4 * Math.min(1, own.speed / 9) : own.vy < -9 ? 0.5 : 0; loop('wind', place.cave ? air * 0.5 : air + 0.25 + 0.3 * (s.forest ?? 0) + 0.3 * (s.desert ?? 0)); loop('coldwind', place.cave ? (here === 'icecave' ? 0.3 : 0) : s.snow ?? 0); loop('rumble', place.cave ? (here === 'magma' ? 0.7 : 0.2) : s.volcano ?? 0); loop('fire', place.fire ?? 0); }
      bird -= dt; if (bird < 0) { bird = 2 + Math.random() * 6; const a = Math.random() * 6.3; if (place.cave) sound('drip', { x: ear.x + Math.cos(a) * 7, y: ear.y, z: ear.z + Math.sin(a) * 7 }, { spread: 0.25, gain: 0.8 }); else if ((place.share?.swamp ?? 0) + (place.share?.volcano ?? 0) > 0.5) sound('bubble', { x: ear.x + Math.cos(a) * 8, y: ear.y, z: ear.z + Math.sin(a) * 8 }, { spread: 0.25, pitch: place.share.volcano > 0.5 ? 0.7 : 1 }); else if ((place.share?.forest ?? 0) > 0.6 && Math.random() < 0.15) sound('hoot', { x: ear.x + Math.cos(a) * 12, y: ear.y, z: ear.z + Math.sin(a) * 12 }, { wet: 0.5, gain: 0.7 }); else if ((place.share?.snow ?? 0) + (place.share?.volcano ?? 0) + (place.share?.desert ?? 0) < 0.5) sound('bird', { x: ear.x + Math.cos(a) * 9, y: ear.y, z: ear.z + Math.sin(a) * 9 }, { wet: 0.5, spread: 0.12 }); }
      play(dt);
    },
  };
}
