// What the codex says about every foe.
import { FOE_IDS, foeById, healthOf, homesOf, hurtsOf, xpOf } from '../rules/foes.js';

/** [icon, a few words about it, how to deal with it] */
const LORE = {
  raider: ['r.Goblin', 'Took to the road when honest work ran out. Most of them were bad at the honest work.', 'It lifts its blade before every blow. Step back, then strike.'],
  slinger: ['wpn.ranged', 'Can knock an apple off a fence at fifteen paces, and has eaten well because of it.', 'It keeps its distance. Run at it in a curve, not in a straight line.'],
  brute: ['r.Orc', 'Settles every argument by hitting the ground until the other side agrees.', 'Leave the red circle before the hammer lands. It is slow to lift it again.'],
  hexer: ['mag.shadow', 'Reads aloud from books that should have stayed shut.', 'Keep moving. The dark pool opens where you were standing.'],
  wolfkin: ['r.Wolffolk', 'Hunts in company, and howls about it afterwards.', 'It jumps on you from afar. Step aside and it lands in front of your blade.'],
  bearkin: ['r.Bearfolk', 'Only wants to be left alone with its honey. You are near the honey.', 'It takes a lot of blows. Hit twice, then get out of its circle.'],
  ratling: ['r.Mousefolk', 'Small, quick, and sure that everything you carry is really its own.', 'One is nothing. Do not let several get behind you.'],
  croaker: ['r.Frogfolk', 'Sings at dusk. It is a warning, not a song.', 'Watch where it means to land, and be somewhere else.'],
  sporeling: ['r.Mushroomfolk', 'Grew up in the dark and has never once been invited in.', 'Its clouds linger. Fight it on clean ground.'],
  sandscale: ['r.Lizardfolk', 'Sleeps under the sand with one eye out. That was not a pebble.', 'It runs straight through you. Go sideways, never backwards.'],
  frosthorn: ['r.Goatfolk', 'Head first is its answer to everything, and it has not needed another.', 'When it lowers its head, step aside. It cannot turn while it runs.'],
  cinderling: ['r.Tiefling', 'Warm company, for about a second.', 'Two sparks fly at a time. Slip between them and get close.'],
  strawman: ['r.Scarecrow', 'The crows were never afraid of it. They were its friends.', 'It hops over your head. Turn around as soon as it lands.'],
  antlered: ['r.Deerfolk', 'Keeps the old paths of the forest, and decides who walks on them.', 'It lowers its antlers and runs. One step to the side is all it takes.'],
  thornbark: ['r.Treefolk', 'You walked past it twice and called it a nice tree.', 'Roots burst out where you stand. Keep moving, and come in from behind.'],
  snapjaw: ['r.Crocfolk', 'Waits in the reeds with a smile that it never takes off.', 'It rushes in for the bite. Dodge that, and it has to turn around first.'],
  ooze: ['r.Slimefolk', 'Something fell into the bog, and the bog got up.', 'It flattens whoever it lands on. Walk out of the circle, then strike.'],
  shellback: ['r.Turtlefolk', 'In no hurry at all. It has been angry since last spring.', 'Hard to bring down and slow to turn. Go round it.'],
  icefur: ['r.Bearfolk', 'Sleeps through the summer, and there is no summer here.', 'Its slam spreads ice. Two blows, then out of the circle.'],
  snowhunter: ['r.Wolffolk', 'Follows your tracks. You made them so nice and deep.', 'It shoots as well as it bites. Put a rock between you.'],
  wrapped: ['r.Mummy', 'Was promised a quiet rest under the sand. Then you came.', 'Slow, but the ground under you turns foul. Do not stand still.'],
  djinn: ['r.Genie', 'Grants three wishes, all of them its own.', 'It floats away from you and throws gold. Corner it.'],
  rustguard: ['r.Construct', 'Its orders were to guard the mine. Nobody told it that the mine is gone.', 'Its hammer needs a moment to come up again. That is your moment.'],
  digger: ['r.Dwarf', 'What it digs up is its own, and so is the ground around it.', 'It throws rocks while you are far. Get close.'],
  perched: ['r.Gargoyle', 'Sat so still for so long that someone built a tower under it.', 'It drops on you from afar. Leave the circle, then hit it while it folds its wings.'],
  ashscale: ['r.Dragonborn', 'Says its grandmother was a dragon. Everyone here says that.', 'Three flames spread out as they fly. Near it there is no gap, far away there is.'],
  boneguard: ['r.Skeleton', 'Died on duty and did not think that was a reason to stop.', 'Quick with a blade, but light. Every good blow throws it back.'],
  oldstraw: ['r.Scarecrow', 'Every field had one. This one had every field.', 'The strawmen it calls are quick to burn. Clear them, then jump away from its slam.'],
  oldbark: ['r.Treefolk', 'Older than the road, the gate and the town. It has complaints about all three.', 'Watch for the ring that runs outwards, and jump. It hardly moves, so you can.'],
  oldjaw: ['r.Crocfolk', 'They named the swamp after someone it ate.', 'It charges further than you think. Keep a tree between you and it.'],
  restless: ['r.Vampire', 'Swore to stand guard until relieved. Nobody ever came.', 'Slow and steady. Its reach is longer than it looks.'],
  mourner: ['r.Ravenfolk', 'Weeps for everyone who comes down here, starting a little early.', 'Three bolts spread like a fan. Far away there is room between them.'],
  gloomhoot: ['r.Owlfolk', 'Too big to fly any more, and in a bad mood about it.', 'Stay near it, and walk away when the circle shows.'],
  rocky: ['r.Gargoyle', 'A heap of stones that remembers being a mountain.', 'It is slow. Two or three blows, then out of its reach.'],
  rockgiant: ['r.Giantkin', 'The hill that got up. It sleeps on treasure and does not share.', 'Jump over the wave that runs outwards. Never stand still in front of it.'],
  shroomlair: ['mag.growth', 'Every mushroom in the cavern is one of her children. She has counted them.', 'Bring down the little ones she calls before you turn back to her.'],
  grottolair: ['mag.water', 'The deep voice in the well that children are told about.', 'After its great leap it stays down for a moment. That is your time.'],
  icelair: ['mag.ice', 'The first winter never left. It only moved underground.', 'Its shards fly in a wide fan. Stand far to one side, or right beside it.'],
  crystallair: ['mag.sound', 'Hums a note that makes your teeth ache and the walls grow.', 'It fires in every direction at once. Go near, where the gaps are easy to see.'],
  goldlair: ['cha.fame', 'Greed, piled up for so long that it stood up by itself.', 'It runs at you. Put yourself where it will miss, then strike its back.'],
  firelair: ['mag.fire', 'Somebody lit it to forge a sword for a king. Nobody put it out.', 'Watch the ground more than the monster. Jump when the fire runs outwards.'],
  cryptlair: ['r.Skeleton', 'He kept the graves in good order. Then he ran out of graves.', 'He calls the dead to help him. Lead them away from him first.'],
  tomblair: ['r.Mummy', 'Took his gold, his servants and his temper with him.', 'The ground bursts in five places at once. Look for the gap, then run to him.'],
};
const HOMES = { meadow: 'Meadows', forest: 'Forests', swamp: 'Swamps', snow: 'Snowfields', desert: 'Deserts', canyon: 'Canyons', volcano: 'Ashlands', icecave: 'Ice caves', magma: 'Fire caves', goldmine: 'Gold mines', grotto: 'Grottoes', shrooms: 'Mushroom caverns', crystal: 'Crystal caves', crypt: 'Crypts', tomb: 'Desert tombs' };
const metres = (n) => `${Math.round(n)} metre${Math.round(n) === 1 ? '' : 's'}`, EL = { force: 'stone', shadow: 'shadow', poison: 'poison', fire: 'fire', ice: 'ice', gold: 'gold', life: 'roots' };
const ATTACKS = {
  bite: ['Strike', 'k.hurt', (r) => `A blow up close, within ${metres(r)}.`], slam: ['Slam', 'str.might', (r) => `Hits everything within ${metres(r)} of it.`],
  shoot: ['Shot', 'wpn.throwing', (r, m) => `${m.n > 1 ? `${m.n} bolts of ${EL[m.el]}${m.all ? ' in every direction' : ' at once'}` : `A bolt of ${EL[m.el]}`}, up to ${metres(r)}.`], charge: ['Charge', 'quick', (r) => `Runs straight through you, up to ${metres(r)}.`],
  leap: ['Leap', 'dex.mobility', (r) => `Jumps on you from up to ${metres(r)} away.`], pool: ['Eruption', 'elements', (r, m) => `${m.n > 1 ? `${m.n} circles` : 'A circle'} of ${EL[m.el]} on the ground, and it bursts a moment later.`],
  call: ['Call', 'cha.leadership', (r, m) => `Brings ${m.n} ${foeById(m.kind).name.toLowerCase().replace(/man$/, 'men').replace(/y$/, 'ie').replace(/men$/, 'men ').trim()}${/man$/.test(foeById(m.kind).name) ? '' : 's'} to help.`], ring: ['Wave', 'waves', (r) => `A wave runs outwards for ${metres(r)}. Jump over it.`],
};
export const GROUPS = [['Wild folk', (f) => !f.rock && !f.boss], ['Living stone', (f) => f.rock && !f.boss], ['Lords of the dungeons', (f) => f.boss]].map(([name, is]) => ({ name, list: FOE_IDS.map(foeById).filter(is) }));
export const TOTAL = FOE_IDS.length;
export const foeIcon = (id) => LORE[id][0];
/** Everything the page shows about one foe at a level. */
export function pageOf(id, level) {
  const f = foeById(id), [, about, tip] = LORE[id], { wild, caves } = homesOf(id);
  return { f, about, tip, homes: wild.length > 6 ? ['Anywhere far from town'] : [...wild, ...caves].map((b) => HOMES[b]), first: id === 'rockgiant' ? 'canyon' : [...wild, ...caves][0].replace('tomb', 'desert'), health: healthOf(id, level), xp: xpOf(id, level), pace: f.speed < 3 ? 'Slow' : f.speed < 4 ? 'Steady' : f.speed < 5 ? 'Quick' : 'Very quick',
    attacks: f.moves.map(([move, dmg, wait, , reach, more = {}]) => ({ move, name: ATTACKS[move][0], icon: ATTACKS[move][1], text: ATTACKS[move][2](reach, { el: 'force', ...more }), damage: Math.round(dmg * hurtsOf(level)), wait })) };
}
