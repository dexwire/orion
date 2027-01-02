# Orion Online

By Dexwire Games.

A third-person action game in the browser. Every world is made from a seed, with a town, villages and dungeons. You make a hero, beat foes, and spend the XP on a tree of 876 abilities. Friends can walk into each other's worlds.

It puts four older games together: the looks of [Perimeter](https://github.com/dexwire/perimeter), the tree and XP of [Classless](https://github.com/dexwire/classless), the movement, charging and targeting of Dungeon, and the shared worlds of IMC.

## How it plays

- **Heroes.** 36 creatures, all with one heroic build, and horns, ears, tails, hair, beards and colours to mix. Everyone starts out tiny and grows with every bit of health they gain. Health climbs slowly, apart from Constitution: each ability of it adds more than the last, and some forty of them make a hero a giant. Abilities of Strength, and some others about a big body, add health and size too, and say so. Looks change nothing about strength.
- **The start.** Everyone can run, jump and strike, wears old shorts, and has 6 XP, enough for any first ability with everything on the way there. Dash, charged attacks, wings, flight and the storm dive are abilities of the tree, in the paths Mobility, Wings and Power Moves. Blows with a weapon go where the hero runs or looks, and bare fists are slow until the Unarmed path makes them fast. Target lock is for shots and spells only, and comes with some of the abilities.
- **The tree.** As in Classless: three or four choices at every step until you reach a path. Each choice (Body, Strength, Muscle, Might) is bought once for 1 XP, has to be before anything behind it, and gives a little of what it is named after: Body health, Power damage, Mind shorter waits (`src/rules/gifts.js`). Foes get the same. Then come abilities in it that cost 1, 4, 10 and 25 XP, more with every step. The first ability of a path costs more with every path you already know: 1, 5, 10, 16, 23 and so on (`branchCost` in `src/rules/hero.js`). All 876 work, in 73 paths, and no two in a path do the same thing. 550 go on a button, the rest always work. You can know as many as you like, and the Abilities page is where you choose the five on your buttons. Unlearning gives the XP back.
- **Dungeons.** About a dozen real caves in the hills of every world. You walk in through the mouth, down the tunnels and out again, with no portal and no loading. A warden stands at each mouth with work to do inside. The boss area opens once all but one or two of the foes have fallen, and the screen says how many are still to go.
- **Weapons.** Everyone starts with bare hands. The first ability of eight paths, and of every path of magic, gives a weapon. Rare Range gives a bow, Epic Range a crossbow, Lash a ball and chain, Boomerang a boomerang and Reckless Swing a great axe: fourteen kinds in all, each with its own way of fighting. Every other ability of that path makes it hit harder, and it has five looks on the way to the mastery. The bag is where you switch.
- **Lands that open one by one.** A world has 11 lands, and each is one biome, never the same as one next to it. Only the first is open at the start, and walls of light stand around the others. They lie in a spiral: once around the town, then once around further out. A whole world takes one hero about one and a half to three hours, and friends who split up less: `node tools/length.mjs` works it out on paper. Do three different quests in the newest open land and beat its boss, in any order, and its quest giver sells the way into the next one, for half the gold those quests paid. In a shared world everyone's quests count, one purchase opens the land for all, and those who are there split the price. A golden mark and a pillar of light show who to see next, and the map keeps closed lands dark. [src/rules/sections.js](src/rules/sections.js) has the numbers, [src/world/sections.js](src/world/sections.js) the spiral and the walls.
- **The end of the world.** In the land that opens last lies a round floor of black glass, and on it waits the Hollow Sun (`src/rules/worldboss.js`, `src/world/arena.js`). Once that land is open the map, the compass and a beam of light show the way. Every attack is drawn on the floor before it burns, so the fight is about where you stand: between the rays, over the ring, close to the boss when everything further out glows, and in one of three blue lights when night falls. It changes at two thirds and at one third of its health, and after every night it is spent for a few seconds and takes half as much again. Alone it is hard: about three minutes, in which you have to get out of the way of three attacks out of four. Every friend makes it easier, because it gets less health for each of them and hits nobody harder, and it follows from hit to hit how many are there. It hardens when it loses health too fast, shots from far away lose most of their strength in its light, and half of every blow goes by how much health you have. Nobody else follows you onto the floor. Whoever falls wakes up at its edge, and it heals once nobody stands there. Beating it brings the sun back over that place for good, gold, potions, and the Crown of the sun, a hat that nobody sells. Half an hour later it can be fought again.
- **The town.** A steward who builds things for everyone in that world, and a crier who says where to go. There are no quests inside the walls for now, and no chests anywhere: [src/rules/open.js](src/rules/open.js) brings both back.
- **Gold.** It buys looks (outfits and dyes from the tailor, hats and more from the hatter) and single-use things from the trader, such as potions and bombs. Foes drop some of those too. Whatever lasts and makes a hero stronger is learned in the tree. Everything that is sold, and its price, is in [src/rules/goods.js](src/rules/goods.js).
- **The world.** Only the town is the same everywhere. Around it every world is new: its own mix out of 12 biomes, its own hills, roads, villages and small places, its own sky, and its own pick of foes, bosses and bandits.
- **Homes.** Every kind of creature builds its own kind of home. Above the ground homes stand in villages only: in every land one of its foes, with six homes around a fire and a path that leads there, and at most one of friendly folk, all far apart. In the haunted moors ravens and gremlins share it, and the work there. Below, a dungeon has its homes in its widest cavern. You can tell from afar who is waiting.
- **Towns below the ground.** Five in every world, each in another land: crystal, ice, gold and mushrooms, which are never met above, and a grotto, a fire cave or a root hollow. You walk in. The town comes first, with an elder who has work and a trader, and the wild caverns lie behind it.
- **Foes.** Each biome and each kind of dungeon has foes of its own, a big one that roams there, and a lord in every lair. Every land has one level, for its dungeons too. It is set when somebody first comes there, from the mean level of everyone in the world, plus two, or one in the first two lands and the last, and it never changes after that (`landLevel` in [src/rules/sections.js](src/rules/sections.js)). A land is never below one that opens before it. The big ones and the lords have the level of their land too. From level 2 on they also fight with abilities from the tree that suit their kind, under the same names, and use more of them as they level up, up to five at once. The name of the ability shows above them as they get ready, and every one gives a warning first. Two foes of one kind may have learned different things.
- **Defences.** Foes do not only hit (`src/rules/defences.js`). From level 2 on some raise a guard that stops most of a blow from the front, and others wrap themselves in a ward that swallows the next few hits however hard they are. From level 3 on a third sort jumps out of the way of single shots and blows. Each has a quick answer: go round a guard, or break it with a charged attack or anything that holds; wear a ward down with many small hits, or take it off by weakening or silencing; slow or hold a dodger, or hit everything around you. Foes that fight up close sprint at whoever keeps away from them.
- **Strength.** More of the same is worth less and less, and never nothing (`src/rules/might.js`). Shots and spells lose strength beyond seven metres, and you walk slower while you shoot or cast and for a moment after it. A weapon for close up takes a quarter off every blow that lands. Foes that are held, asleep, afraid, charmed or blind take 30% more from everyone, so tricks help the whole group. A foe gets used to being stunned or scared again and again, but not to webs and vines.
- **Footing.** Everyone is meant to feel weak when they come into a new land and to be a fair match for it when they leave. Its foes are above the heroes at first. Then heroes learn, and every quest done there makes everyone in that world deal 5% more and take 5% less in that land (`FOOTING` in `src/rules/sections.js`). `FOOTING=3 node tools/spar.mjs 5 1` fights with all three.
- **Levels.** One scale for everyone. Your level comes from the XP you have spent in the tree: level 5 is 100 XP, level 10 is 490, level 20 is 2170. A foe's level is what its own abilities would cost a hero. Foes at your level or one above give the usual XP, those further above give up to twice as much, those below give less, and those four or more below give none. The higher the level, the smaller the share of all XP that counts (`paceOf` in `loadout.js`), so the first level goes by quickly and later ones take longer and longer. Work in a land below your level fades in the same way. A foe of a higher level keeps pace with what heroes gain: they take and deal more, strike again sooner, and more so against several heroes. `node tools/fights.mjs` works out how long fights take and what they cost at every level, and `node tools/spar.mjs 4` has a simple player fight them with the real code of the game, which is closer to the truth for everyone who keeps away. Run it after changing what an ability is worth, and set `GROWS` in `loadout.js` by it.
- **Work.** The quest giver of every land, village elders, the guides at the towns below, and the wardens give it out, all of it in their own land. You can have five jobs at once, and any of them pays. Some need a fight. Others ask you to gather, to take back what was stolen, or to listen to a camp without being seen. None of them makes you wait for something to come back: a hunt asks for 4 of a kind or 6 of anything, and for less as soon as fewer are left, red blades on the map show where they are, what you carry already counts, and what is missing for a job comes back at once, out of your sight. A dungeon that was cleared stays so until everyone has left its land, and then it is full again ([src/rules/hunts.js](src/rules/hunts.js)).
- **Gathering.** Sparkles show what can be picked up, and F does it. There are 33 kinds, two or three for each kind of land. They give XP, the trader buys them, and they grow back. A hero can grow without ever fighting.
- **Sneaking.** Learned in the tree: Sneaker and Light Touch teach it, and Light Touch also picks pockets, for gold and XP. Persuasion has its own way: charm a foe with Good First Word and ask for its purse. Stolen goods need no ability. Clear the place first, or sneak or charm your way past. It goes on one of the six ability buttons, which switches it on and off. Foes see half as far, and hardly anything behind them. A blow they did not see coming does half as much again.
- **Masters.** Nine of them live in the villages, one for each part of the skill tree. Each has a trial for every path, and every trial can be passed three times.
- **Strengths and weaknesses.** Every attack is one of nine kinds. Every foe takes half as much again from some of them and less from others. The codex says which, once you have beaten one.
- **The menu.** Esc or ☰ opens it, with the skill tree, bag, map, codex, friends and settings. The skill tree shows all 876 abilities on one map and each can be read, learned or not. The title screen has it too, just to look at. Picking an ability plays a short clip of it, with your own hero (or a plain human) and scarecrows for foes. Clips are played live by the game's own effects: `src/play/clips.js` says what each one shows, `src/play/clip.js` is the stage. The codex has a page for each of the 71 foes, with what it has learned at every level, which fills in once you have beaten one.
- **Friends.** Ask someone by their player name. Once they accept, you can visit their worlds through the Worldglass in the castle, even while they are away. Your hero, XP and gear come with you. Cleared dungeons and what was built stay in that world.
- **Signing in** takes an email. A link comes by email, without a password or a code to keep, and the first time you pick a player name. The same email opens the same heroes in every browser. The link has to be opened in the browser that asked for it.
- **Playing alone** needs no account and no connection. It is saved in the browser, apart from the shared worlds.

## Controls

Everything a hero has learned to do goes on one of six buttons, also dashing, sneaking, gliding, flying and the storm dive. What can be switched on lights up while it is on. The camera keeps one distance, which only grows with the hero, and looks through whatever gets in the way.

| | Controller | Keyboard and mouse |
| --- | --- | --- |
| Move, look | Sticks | W A S D, mouse |
| Jump, hold to climb while flying | A | Space |
| Attack, hold to charge | RT | Left click |
| Abilities 1 to 6 | LT, LB, RB, LB+RB, B, X | Right click, Q, E, R, C, V |
| Use the chosen potion or bomb | D-pad down | H |
| Choose another one | Hold D-pad down | G |
| Lock on, change target | R3, flick the right stick | T, X |
| Talk, open, enter | Y | F |
| Learn, bag, map, menu | Up, right, left, Start | Tab, I, M, Esc |

Nothing stops while a menu is open, also for someone alone: foes keep coming, a line along the top shows your health, and a warning appears when you are hurt. With the map open you can walk on. W A S D and Space work as always, dragging the map looks round and the wheel comes closer. On a controller the left stick walks, the right one looks, Y jumps, LT and RT come closer or go farther, and the pad picks a place. A click on the map, a tap, or X and then A, pings a spot. Everyone has one ping at a time. It stands in the world as a beam with the distance, friends in the same world see it in a colour of its own with your name, and it goes away when you get there or pick it again. Touch screens get a pad and a jump button on the map.

In other menus, the stick or the pad moves, A picks, B goes back and LB and RB change the page. Text fields open a keyboard on the screen. Touch screens get their own buttons.

## Running it

The live game updates itself: every opening asks GitHub for the date of the newest version, and if it is not the one this browser played last, the page gets every file that changed and loads once more before the title (the last script in `index.html`). The same happens on coming back to the title screen after a while in the background. Nobody is interrupted while playing, and without a connection the version at hand starts.

It is plain JavaScript without a build step. `npm start` and open http://127.0.0.1:8080. `npm test` runs the tests.

| Folder | What it holds |
| --- | --- |
| `src/rules` | The tree, what every ability does, heroes, things and foes. `loadout.js` is what foes learn, and what beating them is worth |
| `src/world` | Making land and dungeons from a seed |
| `src/art`, `src/view` | Models, textures and light, and drawing a place |
| `src/play` | Moving, fighting, foes, camera, controls and sound |
| `src/ui` | Everything that is shown over the picture |
| `src/net` | `logic.js` has the rules of the shared worlds. `local.js` runs them in the page for someone alone, `cloud.js` asks the database for what lasts, `live.js` and `lines.js` join the browsers of those who play together, `pack.js` makes what they say small |
| `server` | The SpacetimeDB database around `logic.js` |

`src/art/bodies` is made by `npm run bake` from the models in `src/art`.

## The shared worlds

The database keeps what lasts: names, friends, heroes, worlds, and who is in which. Everything that happens many times a second (moving, blows, foes) goes straight from browser to browser over WebRTC and never touches it, so the free plan is enough.

- Whoever has been in a world the longest keeps it: their browser settles blows and foes for everyone there. If they leave, the next one goes on.
- Foes are worked out by someone close to them. Players who are far apart each have their own, and hardly hear of the others'.
- A line between two browsers can die without a word. After three seconds of silence a second one is made next to it, and everyone stays in sight until it works. Only after twelve seconds without any line are the others taken to be gone.
- If the connection to the database drops, the game goes on and gets it back by itself (`cloud.js`). Learning and buying wait until then. Only after some minutes without it does the game go back to the title.
- There is no relay. Some networks let no direct line through. Then a player is told so, plays in a copy of the world, and the game keeps trying. XP and gear count all the same.
- What a hero does between two saves is kept in a journal in the browser (`journal.js`). It goes to the database with every purchase and finished quest, on leaving a world, and every two minutes if there is anything new. After a crash the rest is sent the next time. Entries are numbered, so nothing counts twice.
- Browsers that are joined can see each other's internet address, as with any direct line. The letters that say how to reach a browser can only be read by the one they are for.

They need a [SpacetimeDB](https://spacetimedb.com) database, `orion-worlds`. GitHub publishes it: [publish-database.yml](.github/workflows/publish-database.yml) runs whenever something the database is built from changes on `main` (`server/src`, `src/net/logic.js`, `src/rules`), and by hand with Run workflow on the [Actions page](https://github.com/dexwire/orion/actions/workflows/publish-database.yml). It never deletes what is saved. If a change to the tables would need that, the run fails and the live database stays as it was. New columns therefore need a default value and go at the end of their table.

It logs in with the repository secret `SPACETIME_TOKEN`, which is what `spacetime login show --token` prints. If a run says the login was refused, log in again and replace the secret. Treat it like a password.

### Signing in

[SpacetimeAuth](https://spacetimedb.com/docs/core-concepts/authentication/spacetimeauth/), which belongs to the database and is in the free plan, asks for the email and sends the link. `src/net/mail.js` talks to it. It gives the page a token that says who someone is, and the page shows that to the database, which takes only tokens that SpacetimeAuth gave out for this game. The game does not ask it for the address, so no email is ever in the database.

Setting it up needs a login in a browser, so GitHub cannot do it. Once, after `spacetime login`, with every address the game is played at:

```sh
spacetime auth client create orion-worlds --name Orion
spacetime auth client set orion-worlds redirect_uris https://dexwire.github.io/orion/,http://127.0.0.1:8080/ --name Orion
spacetime auth client set orion-worlds post_logout_redirect_uris https://dexwire.github.io/orion/,http://127.0.0.1:8080/ --name Orion
spacetime auth config set orion-worlds display_name "Orion Online"
spacetime auth config set orion-worlds login.email true
spacetime auth config set orion-worlds login.anonymous false
spacetime auth client get orion-worlds --name Orion
```

The last one prints the client ID, which goes in `src/net/mail.js`. It is not a secret.

After a change to the tables, also run `spacetime generate --lang typescript --out-dir bindings --module-path .` and `npm run build` in `server`. After an update of `spacetimedb` in `server/package.json`, put the same version in the workflow.

To publish a database of your own from your own login:

```sh
curl -sSf https://install.spacetimedb.com | sh   # only once
spacetime login
cd server
npm install
spacetime publish your-name --server maincloud
```

Then put its name in `src/net/config.js` and in the workflow, and set up signing in for it as above.

To try it on one computer: `spacetime start`, publish with `--server local`, and open `http://127.0.0.1:8080/?host=http://127.0.0.1:3000`.

Emails are never in the database. Player names, heroes, worlds and who is friends with whom can be read by anyone who looks at the database directly. Moving, aiming and which foes fell are worked out in each player's browser, so this is made for playing with friends, not against cheaters.

## Credits

[three.js](https://threejs.org) (MIT). Icons from [game-icons.net](https://game-icons.net) (CC BY 3.0). Grenze Gotisch and Alegreya Sans (SIL Open Font License, in `fonts`). [SpacetimeDB](https://spacetimedb.com) client library, bundled in `vendor/spacetime.js`.
