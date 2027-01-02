// What the codex says about every foe.
import { FOE_IDS, foeById, homesOf } from '../rules/foes.js';
import { DEFENCES, defenceOf } from '../rules/defences.js';
import { WAYS, healthOf, hurtsOf, learnsFrom, loadoutOf, paceAt, xpOf } from '../rules/loadout.js';
import { ABILITIES } from '../rules/traits.js';
import { MOVES } from '../rules/moves.js';
import { KINDS } from '../world/biomes.js';
import { mettle } from '../rules/hits.js';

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
  hareblade: ['r.Rabbitfolk', 'Nobody expects the rabbit. That is how it got the sword.', 'It bounds in and out. Strike the moment it lands.'],
  petalwitch: ['mag.growth', 'Pretty, sweet-smelling, and it will bury you under the roses.', 'Step off the flowers before they open, then run at it.'],
  leafblade: ['r.Foxfolk', 'You hear the leaves rustle. Then you hear it laugh.', 'It dashes past you. Turn round first, it needs a breath.'],
  tusker: ['r.Elephantfolk', 'The jungle has paths because this one walks through it.', 'Never stand in front of it. Go round and hit it from the side.'],
  stalker: ['r.Catfolk', 'It has watched you since the last clearing, and it is no longer curious.', 'It leaps from far off. One step back, and it lands within your reach.'],
  mossback: ['r.Trollkin', 'Sat down in the wet a hundred years ago. Something is growing on it.', 'Keep off the green puddles. It is strong, but you walk faster.'],
  capbrute: ['r.Mushroomfolk', 'What happens when nobody picks them.', 'A slow hop, then a slow slam. Strike between the two.'],
  shardguard: ['mag.sound', 'Cut from one piece, and told to stand there. It is good at that.', 'Four splinters fly in a fan. Close to it you have only the blade to mind.'],
  nightfang: ['r.Wolffolk', 'The moor is quiet because this one is listening.', 'It comes out of the dark in one leap. Keep your back to a wall.'],
  gravecaller: ['mag.shadow', 'Knows everyone who is buried here by name, and wakes them one by one.', 'Go for the caller, not for the bones. It is frail.'],
  meddler: ['r.Gremlin', 'If it worked yesterday and does not today, one of these has been by. It kept the screws.', 'What it throws sparks a moment after it lands. Step out of the circle, then catch it before it runs.'],
  oldpetal: ['mag.growth', 'Every spring begins with her. She has opinions on who gets to see it.', 'Five beds of flowers burst at once. Find the gap, then it is your turn.'],
  oldreaper: ['r.Scarecrow', 'Comes when the harvest is in, and counts what is left standing.', 'Five flames in a fan. Stand close to it, and leave when the scythe goes up.'],
  oldivory: ['r.Elephantfolk', 'Remembers every traveller. None of them fondly.', 'Get out of its way, let it pass, and jump when the ground shakes.'],
  oldcap: ['r.Mushroomfolk', 'The first one. All the others are its ideas.', 'It is slow in everything but the jump. Watch for the wide circle.'],
  oldbarrow: ['r.Skeleton', 'He was buried with his sword, his shield and all of his guards.', 'Lead the bones away from him, and do not let him catch you in a straight line.'],
  oldhorn: ['r.Goatfolk', 'The avalanche is its voice. What follows is its head.', 'Jump over the cold wave, and step aside from everything else.'],
  olddune: ['r.Lizardfolk', 'Owns as far as it can see, and it sits on the highest dune.', 'It is fast for its size. Dodge the charge, then stay on its back.'],
  oldember: ['r.Dragonborn', 'The mountain went out. This one did not.', 'Near it, its fire has gaps too small to use. Keep to the side and strike after the slam.'],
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
  denlair: ['r.Bearfolk', 'Was told once that it could sleep for just five more minutes. Somebody came to wake it.', 'It charges after it strikes. Step aside, and let it run into the roots.'],
  rimelair: ['mag.ice', 'She asked the winter to stay for one more dance. It has been a long one.', 'Six circles of ice. Keep walking in a curve, and strike while her hands are down.'],
  drakelair: ['r.Dragonborn', 'Took the throne by sitting on it. Nobody could sit there afterwards.', 'When he goes up, run. When he comes down, he is yours for a moment.'],
  foremanlair: ['r.Dwarf', 'The shift never ends, because he has the only clock.', 'Rocks come down in five places. Stay near him and there is room between them.'],
  drownedlair: ['r.Crocfolk', 'The well was deep enough for it once. It has grown.', 'It runs the whole length of the lair. Stand by a wall, and step aside late.'],
  rotlair: ['r.Treefolk', 'A king of the forest, until something moved in under the bark.', 'Jump over the wave of spores, and clear away the slimes before they pile up.'],
  oraclelair: ['r.Genie', 'Sees everything that will happen, and enjoys telling you about the last part.', 'Shots fly out on all sides. Go near and slip through between two of them.'],
  ravenlair: ['r.Ravenfolk', 'Has sung at every funeral since the first. It is only waiting for one more.', 'A wide fan of bolts, then a dive. Use a pillar for one and your feet for the other.'],
  jackallair: ['r.Wolffolk', 'Weighs every heart that comes in. None has been light enough so far.', 'He charges, then he strikes. Dodge both, and only then answer.'],
  tomblair: ['r.Mummy', 'Took his gold, his servants and his temper with him.', 'The ground bursts in five places at once. Look for the gap, then run to him.'],
  worldend: ['elements', 'It was the sun of another world, until somebody let it go out. Now it waits at the end of this one.', 'Stay close to it, for its light swallows what comes from afar. Learn where the floor burns. After every night it is spent for a moment: that is when it can be beaten.'],
};
const HOMES = { ...Object.fromEntries(Object.entries(KINDS).map(([b, k]) => [b, k.name])), icecave: 'Ice caves', magma: 'Fire caves', goldmine: 'Gold mines', grotto: 'Grottoes', shrooms: 'Mushroom caverns', crystal: 'Crystal caves', crypt: 'Crypts', roots: 'Root hollows', tomb: 'Desert tombs' };
const metres = (n) => `${Math.round(n)} metre${Math.round(n) === 1 ? '' : 's'}`, EL = { force: 'stone', shadow: 'shadow', poison: 'poison', fire: 'fire', ice: 'ice', gold: 'gold', life: 'roots', storm: 'lightning', steel: 'steel', rage: 'rage', water: 'water', stone: 'stone', light: 'light', moon: 'moonlight', sound: 'sound', time: 'time', mind: 'dreams', blood: 'blood' };
const cap = (s) => s[0].toUpperCase() + s.slice(1), pct = (v) => `${Math.round(v * 100)}%`, list = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0]);
const AFTER = { root: 'holds you in place', ice: 'slows you', weak: 'makes blows hurt you more', soft: 'makes your blows weaker', hush: 'keeps you from using abilities', poison: 'poisons you', fire: 'burns you', blood: 'makes you bleed' };
const after = (fx) => { const l = Object.keys(fx ?? {}).map((k) => AFTER[k]).filter(Boolean); return l.length ? ` It ${list(l)}${fx.root || fx.ice || fx.soft || fx.weak || fx.hush ? ' for a moment' : ''}.` : ''; };
const ATTACKS = {
  bite: ['Strike', 'k.hurt', (r) => `A blow up close, within ${metres(r)}.`], slam: ['Slam', 'str.might', (r) => `Hits everything within ${metres(r)} of it.`],
  shoot: ['Shot', 'wpn.throwing', (r, m) => `${m.n > 1 ? `${m.n} bolts of ${EL[m.el]}${m.all ? ' in every direction' : ' at once'}` : `A bolt of ${EL[m.el]}`}, up to ${metres(r)}.`], charge: ['Charge', 'quick', (r) => `Runs straight through you, up to ${metres(r)}.`],
  leap: ['Leap', 'dex.mobility', (r) => `Jumps on you from up to ${metres(r)} away.`], pool: ['Eruption', 'elements', (r, m) => `${m.n > 1 ? `${m.n} circles` : 'A circle'} of ${EL[m.el]} on the ground, and it bursts a moment later.`],
  call: ['Call', 'cha.leadership', (r, m) => `Brings ${m.n} ${foeById(m.kind).name.toLowerCase().replace(/man$/, 'men').replace(/y$/, 'ie').replace(/men$/, 'men ').trim()}${/man$/.test(foeById(m.kind).name) ? '' : 's'} to help.`], ring: ['Wave', 'waves', (r) => `A wave runs outwards for ${metres(r)}. Jump over it.`],
  rays: ['Broken light', 'mag.light', (r, m) => `${m.n} beams burn the floor from the middle to the edge${m.then ? `, ${m.then + 1} times in a row, and never where they were before` : ''}. Stand between them.`], corona: ['Corona', 'o.feather', (r, m) => `Everything burns that is more than ${metres(m.r)} away from it. Run to it${m.then ? ', and then away from it, because its own feet burn next' : ''}.`],
  night: ['Nightfall', 'mag.shadow', () => 'The whole floor burns but for three pools of light. Afterwards it is spent for a few seconds, and everything hurts it half as much again.'],
  cone: ['Sweep', 'waves', (r, m) => `${cap(EL[m.el])} bursts out in front of it, up to ${metres(r)}. Step to its side.`], line: ['Line', 'quick', (r, m) => `A line of ${EL[m.el]}, ${metres(r)} long. Step to one side.`],
  boon: ['Strength', 'str.fury', (r, m) => `For ${Math.round(m.time)} seconds ${m.all ? 'it and its friends near it' : 'it'} ${list([m.guard && `take${m.all ? '' : 's'} ${pct(m.guard)} less damage`, m.might && `deal${m.all ? '' : 's'} ${pct(m.might)} more`, m.speed && `run${m.all ? '' : 's'} faster`, m.quick && `strike${m.all ? '' : 's'} more often`].filter(Boolean))}.`],
  mend: ['Healing', 'con.regeneration', (r, m) => `When hurt, it heals ${m.all ? 'itself and its friends near it' : 'itself'} by ${pct(m.share)}. Hit it hard before that, or stun it.`],
};
export const GROUPS = [['Wild folk', (f) => !f.rock && !f.boss], ['Living stone', (f) => f.rock && !f.boss], ['Lords of the dungeons', (f) => f.boss && !f.world], ['At the end of the world', (f) => f.world]].map(([name, is]) => ({ name, list: FOE_IDS.map(foeById).filter(is) }));
export const TOTAL = FOE_IDS.length;
export const foeIcon = (id) => LORE[id][0];
/** Everything the page shows about one foe at a level. way: foes of one kind do not all learn the same. hero: the level of who reads it. */
export function pageOf(id, level, way = 0, hero = level) {
  const f = foeById(id), [, about, tip] = LORE[id], { wild, caves } = homesOf(id), knows = loadoutOf(id, level, way % WAYS), speed = f.speed * (1 + knows.pace), born = f.moves.length;
  return { f, about, tip, ...mettle(id), homes: f.world ? ['Where the world ends, in the last section'] : wild.length > 9 ? ['Anywhere far from town'] : [...wild, ...caves].map((b) => HOMES[b]), first: f.world ? 'volcano' : id === 'rockgiant' ? 'canyon' : [...wild, ...caves][0].replace('tomb', 'desert'), health: healthOf(id, level, 1, way % WAYS), pace: speed < 3 ? 'Slow' : speed < 4 ? 'Steady' : speed < 5 ? 'Quick' : 'Very quick',
    xp: Math.round(xpOf(id, level) * learnsFrom(hero, level) * paceAt(hero) * 10) / 10, spent: knows.spent, others: knows.others.map((a) => ABILITIES.get(a).name),
    defends: defenceOf(id, level) && DEFENCES[defenceOf(id, level)],
    attacks: [...f.moves, ...knows.moves].map((m, i) => { const [move, dmg, , , reach, more = {}] = m; return { m, born: i < born, name: more.id ? MOVES.get(more.id).name : ATTACKS[move][0], icon: ATTACKS[move][1], path: more.id && ABILITIES.get(more.id).path.name, text: ATTACKS[move][2](reach, { el: 'force', ...more }) + after(more.fx), damage: Math.round(dmg * hurtsOf(id, level, way % WAYS)) }; }) };
}
