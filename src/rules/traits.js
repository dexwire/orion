// Every trait in the game, as plain text so it is easy to read and rebalance.
//
//   @ Discipline | key | hue | what it covers
//   # Path | what it is | skill it trains | branch A | branch B | branch C
//   Ability | what it does | options
//
// Each path lists 14 abilities. The first opens three branches, and the first
// step of each branch opens three more. The last is the path's mastery.
// In order: start, C1, A1, A2, B1, B2, C2, A3, A4, B3, B4, C3, C4, mastery.
// Options (comma separated):
//   mp3            costs 3 MP                     2/rest, 1/day   limited uses
//   atk:spell      attack roll (spell, melee, ranged, unarmed)
//   save:Dex       the target rolls this save     dmg:2d6 fire    heal:1d8
//   +ac1 +hp5 +speed10 +init2                     always-on bonuses
//   train:heavy    armor training (light, medium, heavy, shield)
//   melee:d8 ranged:d8 unarmed:2d4                best weapon die you can use
//   expert:Stealth double proficiency             adv:Stealth     advantage
//   req:spell      cannot be learned without a spell (see SPELLS below). Anything a
//                  character may not have needs this, or must work without it.
//   gain:5 hurt:10 temp:15                        restores MP, costs HP, gives temporary HP

const SOURCE = `
@ Strength | str | 20 | Lifting, breaking, grabbing and raw force
# Might | Move things that should not move | Athletics | Titan | Breaker | Pushing
Heavy Lifter | Carry, drag and lift twice as much as anyone your size. | adv:Athletics
Shove | As a bonus action, push a creature your size or smaller 10 ft. | save:Str
Boulder Toss | Hurl a rock, barrel or table up to 40 ft. | 2/rest, save:Dex, dmg:3d8 bludgeoning
Earthshaker | Stomp. Everyone within 15 ft is hit and knocked prone on a failed save. | 1/rest, save:Dex, dmg:4d8 bludgeoning
Door Crusher | Deal double damage to doors, walls, shields and objects. |
Unstoppable | Nothing can grapple, restrain or slow you by force, and rubble never slows you down. | +speed10
Bull Rush | Charge 20 ft and send everyone in your way sprawling. | 2/rest, save:Str, dmg:2d6 bludgeoning
Tree Swing | Pick up a log, a cart or a statue and sweep everyone within 10 ft. | 2/rest, save:Dex, dmg:3d6 bludgeoning
Mountain Lift | Hold up a falling roof, gate or bridge for as long as you can stand. | 1/day
Wall Breaker | Walk through a wooden or brick wall as if it were a door. | 2/rest
Shield Splitter | On a melee hit, break the target's shield or lower its AC by 2. | 2/rest, save:Str
Heave Ho | Shove creatures up to two sizes larger than you. |
Domino | Push one enemy into another, and both fall over. | 3/rest, save:Str, dmg:2d4 bludgeoning
Unmatched | Once a day, succeed at any feat of strength, no matter how impossible it looks. | 1/day, expert:Athletics
# Fury | Trade caution for violence | Intimidation | Frenzy | War Cry | All In
Rage | For 1 minute, melee hits deal extra damage and you take half damage from weapons. | 2/rest, dmg:1d4 rage
Reckless Swing | Take advantage on a melee attack. Until your next turn, attacks against you have advantage too. |
Blood Rush | When you drop an enemy, move up to your speed and attack again. |
Last One Standing | While raging, falling to 0 HP leaves you at 1 HP instead. | 1/day
Terrifying Roar | Enemies within 30 ft are frightened of you for 1 round on a failed save. | 2/rest, save:Wis
Shared Fury | Allies who hear you deal extra damage on their next hit. | 1/rest, dmg:1d8 rage
All or Nothing | Put everything into one hit. It deals extra damage, and you lose your next turn. | 1/rest, dmg:5d8 rage
Whirling Rage | Strike every enemy beside you in one spin. | 1/rest, atk:melee, dmg:2d8 rage
Fed by Battle | While raging, heal whenever you drop an enemy. | heal:1d8
Challenge the Biggest | Shout down the strongest enemy. It must fight you and nobody else for 1 round. | 2/rest, save:Cha
Echoing Roar | Shake the walls. Enemies within 60 ft drop what they hold. | 1/rest, save:Wis
Leap and Smash | Jump up to 20 ft and land with your weapon first. | 2/rest, atk:melee, dmg:3d6 rage
Too Angry to Die | While raging, ignore the first hit that would drop you to 0 HP. | 1/day
Living Storm | Rage for a whole fight. Your melee hits all deal this much more. | 1/day, dmg:2d6 rage
# Grappling | Get hold of them and keep hold | Athletics | Lock | Throw | Takedowns
Iron Grip | You can grapple with one hand, and creatures you hold have disadvantage to escape. |
Takedown | When you grapple a creature, you may also knock it prone. | save:Str
Choke Hold | A creature you hold cannot speak, shout or cast, and takes damage each round. | dmg:1d8 bludgeoning
Pin | Restrain a creature you hold. Attacks against it have advantage. | save:Str
Human Missile | Throw a creature you hold 20 ft. It and whatever it hits both take damage. | save:Dex, dmg:2d8 bludgeoning
Giant Wrestler | You can grapple and throw creatures up to two sizes larger than you. |
Slam | When you knock a held creature prone, hurt it too. | dmg:2d6 bludgeoning
Sleeper Hold | A creature held for two rounds falls asleep. | 1/rest, save:Con
Joint Lock | While you hold a creature, it cannot use its weapon. | save:Str
Hurl Aside | Throw a held creature out of your way as a bonus action. | 3/rest, save:Str
Catch and Toss | Catch a charging enemy and use its speed to throw it 30 ft. | 2/rest, save:Dex, dmg:2d10 bludgeoning
Leg Sweep | Knock every creature beside you prone. | 2/rest, save:Dex
Crushing Weight | Land on a prone creature with everything you have. | 2/rest, dmg:3d8 bludgeoning
Titan's Embrace | Grapple anything of any size, and it cannot use magic to slip away. | 1/day, dmg:5d8 bludgeoning
# Climbing | Up the wall, over the cliff, onto its back | Athletics | Monster Climber | Mountaineer | Swimming
Sure Grip | Climb any surface with a crack or a ledge without rolling. |
Strong Swimmer | Swim as fast as you walk, even in armor and rough water. |
Up Its Leg | Climb onto a creature larger than you. It has disadvantage to shake you off. | save:Dex
Neck and Neck | While you ride a monster it did not agree to, hit the soft spot behind its head. | 2/rest, atk:melee, dmg:4d6 piercing
Cliff Hanger | Catch yourself, or someone falling beside you, with one hand. |
Rope Leader | Everyone tied to your rope climbs as well as you do. |
Lungs of Iron | Hold your breath and fight underwater for ten minutes. |
Grab the Horns | Steer a creature you have climbed. It moves where you point it this turn. | 2/rest, save:Str
Bring Down the Beast | Hang your whole weight off a big creature until it topples. | 1/rest, save:Str, dmg:3d10 bludgeoning
Rockfall | Kick loose stones down on everyone below you. | 2/rest, save:Dex, dmg:3d6 bludgeoning
Thin Air | Heights, wind and cold never tire you or make you dizzy. | +hp4
Rescue Dive | Dive in and drag somebody out of any water in one turn. | 2/rest
Undertow | Pull a swimmer down with you and hold them there. | 2/rest, save:Con, dmg:3d6 bludgeoning
Top of the World | Once a day, climb anything at a run, even a waterfall, a smooth tower or a dragon in flight. | 1/day, expert:Athletics, +speed10
# Giant Blood | Get big, then get bigger | Endurance | Giant Form | Long Arms | Big Presence
Big Boned | You count as one size larger for lifting, pushing and wearing. | +hp3
Loom | Stand over someone. They think twice, and attack anyone else at a disadvantage. | save:Wis
Grow | Double your height for 1 minute and gain 10 temporary HP. | 1/rest, temp:10
Towering | Grow as tall as a house for 1 minute and gain 30 temporary HP. | 1/day, temp:30
Giant's Reach | Your melee attacks reach 5 ft farther. |
Pluck | Snatch a small creature or a held object from 10 ft away. | 2/rest, save:Dex
Heavy Steps | When you walk, the ground shakes. Enemies beside you cannot run away. | save:Str
Stomp Flat | While grown, step on somebody. | 2/rest, save:Dex, dmg:4d8 bludgeoning
Hard to Hurt | Your skin thickens with your size. | +ac1
Backhand | Swat everyone in front of you off their feet. | 2/rest, save:Str, dmg:3d8 bludgeoning
Shoulder Ride | Two allies can ride on you and fight as if they stood on solid ground. |
Voice Like Thunder | Be heard a mile away, and shake the windows while you do it. | 3/rest, save:Con, dmg:2d6 thunder
Old Giant Tongue | Speak with giants, trolls and ogres, who treat you like a cousin. |
Walk Among Giants | Once a day, become a true giant for a whole fight and gain 60 temporary HP. | 1/day, temp:60, dmg:4d12 bludgeoning

@ Dexterity | dex | 158 | Speed, balance, reflexes and quiet hands
# Reaction | Act before the blow lands | Acrobatics | Untouchable | Riposte | Deflection
High Grounder | Advantage on your first attack of every fight. | +init2
Interceptor | Once per round, catch a projectile that would hit you. |
Dodger | Make an attack that hit you miss instead, once per round. | 3/rest
Slippery | When an area effect lets you save for half damage, a success means none. |
Parry | Once per round, use your reaction to reduce a melee hit. | dmg:1d10 blocked
Counterstrike | When you parry or a melee attack misses you, strike back at once. | +init2
Return to Sender | Throw a projectile you caught straight back. | atk:ranged, dmg:2d6 piercing
Blur | Attacks against you have disadvantage until your next turn. | 1/rest
Not There | When you dodge an attack, move 10 ft without anyone being able to react. |
Redirect | When you parry, turn the attack onto another enemy beside you. | 2/rest, atk:melee, dmg:2d6 slashing
Perfect Guard | Parry every melee attack against you for one round. | 1/rest
Cut from the Air | Knock down a projectile aimed at somebody within 10 ft of you. |
Spell Swat | Bat away a single-target spell aimed at you. | 1/rest
Time Slows | Take a whole extra turn right now, even when it is somebody else's. | 1/day, +init5
# Stealth | Be where nobody is looking | Stealth | Shadow Step | Infiltration | Hiding
Sneaker | You go unnoticed beyond 20 ft, even while walking. |
Hider | You can hide in nothing more than dim light or shadow. | adv:Stealth
Vanish | Hide as a bonus action, even in the middle of a fight. |
Ghost Walk | Turn invisible until you attack or 1 minute passes. | 1/rest
Climber | Climb virtually anything at full speed, ceilings included. |
Leave No Trace | Locks, traps and alarms you bypass show no sign you were there. | expert:Stealth
Strike from Nowhere | Attacking from hiding does not give you away if you miss. |
Smoke Out | Drop a smoke cloud that hides everyone within 15 ft. | 2/rest
Shadow Walk | Step into one shadow and out of another within 60 ft. | 2/rest
Through the Keyhole | Squeeze through any gap wider than your head. |
Borrowed Uniform | Walk past guards as if you belonged there, as long as you keep moving. | 2/rest, save:Wis
Blend In | Stand still against any wall, crowd or forest and you cannot be picked out. |
Hush | You and allies within 10 ft make no sound for 10 minutes. | 1/rest
Unseen | For ten minutes nobody can see, hear, smell or remember you. | 1/day
# Precision | One strike, in exactly the right place | Sleight of Hand | Ambush | Crippling Strikes | Light Fingers
Sneak Attack | Once per turn, add damage when you have advantage or an ally is beside the target. | dmg:1d6 precision
Smooth | Pick pockets, palm objects and swap items without being felt. | adv:Sleight of Hand
Deep Cut | Your sneak attack hits much harder. Roll this instead of the first die. | dmg:3d6 precision
Assassinate | A hit against a surprised creature is always a critical hit. |
Hamstring | On a sneak attack, halve the target's speed for 1 minute. | save:Con
Nerve Strike | On a sneak attack, the target loses its next action. | 1/rest, save:Con
Vanishing Act | Make a small object you are holding disappear, even while being searched. | expert:Sleight of Hand
First Blood | Your first hit in each fight deals extra damage. | dmg:2d6 precision
Heartseeker | Ignore armor completely on one attack. | 1/rest, dmg:4d6 precision
Blind Spot | On a sneak attack, the target cannot see you until its next turn. | 2/rest, save:Con
Silence Them | On a sneak attack, the target cannot speak or cast for 1 round. | 2/rest, save:Con
Quick Swap | Trade what is in somebody's hand for something in yours. | 2/rest, save:Dex
Sticky Fingers | Take one small object from an enemy when you hit it. |
One Perfect Strike | Name your target and wait a full round. Your next hit cannot miss. | 1/day, dmg:10d6 precision
# Mobility | Never stand still | Acrobatics | Runner | Tumbler | Leaping
Quick Feet | You move faster than most. | +speed10
Light Landing | Fall up to 40 ft without damage, and always land on your feet. |
Dash | Dart in any direction. Nothing can touch you while you do. | +speed10
Wall Runner | Run across walls and water as long as you end your turn on solid ground. |
Disengage | Leaving a creature's reach never provokes an attack. |
Tumble Through | Move through enemies' spaces, and gain advantage on your next attack when you do. | expert:Acrobatics
Great Leap | Jump 30 ft in any direction without a run-up. |
Full Tilt | For one round your speed is tripled. | 2/rest
Hit and Run | Attack in the middle of your movement and keep going. |
Slip Free | Escape any grip, rope or cage bar without a roll. | 2/rest
Cartwheel | Stand up, dodge and move 10 ft, all in one motion. | +ac1
Wall Jump | Leap from wall to wall to climb as high as the walls go. |
Air Step | Take one extra jump in mid-air. |
Never Touched | For 1 minute your speed is doubled and nothing can slow or stop you. | 1/day
# Wings | Grow wings and take to the sky | Acrobatics | Flight | Feathers | Storms
Fledgling | You grow small wings, in a shape and colour of your own. |
Wing Beat | One hard beat of your wings blows everyone in front of you away. |
Glide | Hold jump in the air to spread your wings and glide. |
Flight | Beat your wings to climb, and hover where you like. |
Feather Fan | Flick a wing and send a fan of sharp feathers flying. |
Razor Feathers | Your feathers are as hard as steel. |
Storm Dive | Drop out of the sky onto your foes. The higher you were, the harder you land. |
Long Flight | Stronger wings keep you up for longer. |
Tailwind | The wind is always behind you. |
Folded Wings | Wrap your wings around yourself like a shield. |
Under My Wing | Spread your wings over your friends. |
Swoop | Leap up and come down on a foe, claws first. |
Updraft | Call a wind from below that throws foes into the air. |
Lord of the Sky | For a while the sky is yours, and your wings never tire. |
# Power Moves | Wind up, then hit much harder | Athletics | Heavy Hits | Quick Hands | Iron Stance
Wind Up | Hold an attack to charge it. |
Steady Stance | You brace yourself while you charge. |
Gather Power | Hold an ability to charge it as well. |
Bigger Bang | Whatever you charge fully hits even harder. |
Quick Charge | You need less time to charge. |
Running Start | Throw your whole weight forward. |
On the Move | Charging no longer slows your steps. |
Shockwave | Hit the ground so hard that it ripples. |
Wide Swing | Put your whole body into it, and reach further. |
Hair Trigger | You are ready almost before you start. |
Deep Breath | Breathe in. Your next blow lands twice as hard. |
Stand Firm | Nothing slows you down or shoves you around. |
Iron Will | Grit your teeth and shrug off half of everything. |
Full Force | For a while every charge is quick, and every blow is enormous. |
# Riding | At home in the saddle | Animal Handling | Charge | Trick Riding | Bonded Mount
Steady Seat | A loyal riding horse is yours. You cannot be thrown from a mount, and mounting takes no time. |
Whistle | Your mount comes to you from up to a mile away. |
Lance Charge | After riding 20 ft in a line, add damage to your hit. | dmg:2d8 piercing
Trample | Ride straight through your enemies. | 2/rest, save:Dex, dmg:4d6 bludgeoning
Side Saddle | Hang from your mount's side to take cover behind it. | +ac1
Flying Dismount | Leap from the saddle onto a target up to 20 ft away. | save:Str, dmg:2d6 bludgeoning
Kindred Mount | Your mount heals when you do and will never leave you. | +speed10
Ride Them Down | An enemy you charge is knocked prone. | 2/rest, save:Str
Circle Strike | Attack at any point while riding past, without being struck back. |
Standing Rider | Fight on your mount's back as steadily as on the ground. |
Pass the Reins | Pull an ally up behind you without slowing down. |
Shared Shield | Once a round, take a hit meant for your mount, or let it dodge. | +ac1
Any Beast | Ride anything willing, from a boar to a griffon. |
Unbroken Charge | You and your mount cross 100 ft, hitting everyone in your path. | 1/day, save:Dex, dmg:8d6 bludgeoning
# Rope Work | Whips, chains, hooks and good knots | Sleight of Hand | Whip | Grappling Hook | Knots
Handy Rope | You always carry a good rope. Throw, tie and untie it from 30 ft away. |
Good Knot | Nobody escapes your knots without cutting them. | adv:Sleight of Hand
Lash | Crack a whip or chain at something up to 15 ft away. | atk:melee, dmg:1d8 slashing
Yank | Whip a weapon out of a hand, or feet out from under a body. | 3/rest, save:Str
Hook and Line | Fire a hook 60 ft and pull yourself to where it lands. | 3/rest
Swing Through | Swing over the fight and kick somebody on the way. | 2/rest, atk:unarmed, dmg:3d6 bludgeoning
Hogtie | Tie up a creature that is prone or held in a single turn. | 2/rest, save:Dex
Whirling Chain | Spin a chain so fast that nobody can step near you. | 2/rest, save:Dex, dmg:3d6 slashing
Around the Neck | Lash a creature and drag it 15 ft toward you. | 2/rest, save:Str, dmg:2d8 slashing
Get Over Here | Hook a creature up to 60 ft away and haul it to your feet. | 2/rest, save:Str, dmg:2d6 piercing
Safety Line | When an ally falls or is dragged off, pull them back at once. | 3/rest
Tripwire | String a line across a path. The first creatures through fall prone. | 3/rest, save:Dex
Hammock | Make a safe bed or bridge out of rope anywhere, even over a pit. |
Dancing Rope | Once a day, your ropes move by themselves for 1 minute and hold everyone you choose. | 1/day, save:Dex, dmg:6d6 bludgeoning
# Webs | Stick them, reel them in, or reel yourself in | Acrobatics | Reeling In | Web Lines | Sticky Traps
Web Shot | Spit a clump of silk that glues a creature to the spot. | atk:ranged, dmg:1d6 silk
Sticky Floor | Cover a 20 ft circle in web. Whoever walks in it wades through glue. | 3/rest, save:Dex
Reel In | Throw a line around a creature up to 60 ft away and haul it to your feet. | 3/rest, save:Str, dmg:2d6 silk
Cocoon | Wrap a creature up until it cannot move, shout or strike. | 2/rest, save:Dex
Web Line | Shoot a line at a wall, a cliff or a roof, and pull yourself to where it sticks. |
Pounce | Pull yourself onto a creature and land on it with everything you have. | 3/rest, atk:melee, dmg:3d6 silk
Trip Threads | Leave three threads on the ground that wrap up whoever touches them. | 2/rest, save:Dex
Round Up | Throw a net of lines over a crowd and draw it into one heap. | 2/rest, save:Str, dmg:2d6 silk
Swing Them Round | Catch a creature on a line, swing it once and let go. | 2/rest, save:Str, dmg:4d6 silk
Wall Crawler | Walk up walls as a spider does, fall on your feet, and throw your silk farther. |
Web Trampoline | Spin a web right under your feet and be thrown high into the air. Anyone can bounce on it while it lasts. | 3/rest
Stuck Fast | Whatever is caught is easy to hit, and stays caught for longer. |
Spider Bite | A bite that numbs and goes on hurting. | 3/rest, save:Con, dmg:2d8 poison
The Great Web | Once a day, a web drops over everything near you. Nothing in it goes anywhere. | 1/day, save:Dex, dmg:8d6 silk
# Thieving | If it is not nailed down | Sleight of Hand | Heist | Escape Artist | Pickpocketing
Light Touch | Take something small from a pocket or a table without being noticed. |
Palm It | Hide a small object on yourself so well that a search misses it. |
Case the Place | Look over a building and learn its guards, locks and way in. | 2/rest
Crack the Safe | Open any ordinary lock, vault or strongbox with ten quiet minutes. | 1/rest
Out of the Ropes | Slip any rope, cuff or grip as a bonus action. |
Squeeze Through | Fit through any gap your head fits through. |
Put It Back | Plant an object on somebody, who will swear it was always theirs. | 3/rest
Second Story | Go in by the roof or an upstairs window without a sound. | adv:Stealth
Perfect Copy | Swap a treasure for a fake that fools everyone for a day. | 1/day
Gone Already | When you are caught, you may be standing by the exit instead. | 1/rest
Chase Me | Lose anyone following you through a street, crowd or forest. | 2/rest, +speed5
Cut the Purse Strings | In a fight, take one thing off an enemy's belt. | 2/rest, save:Dex
Bump and Grab | Knock into somebody and take the thing they hold. | 2/rest, save:Dex
Steal Anything | Once a day, steal something nobody can steal: a name, a shadow, a crown being worn. | 1/day, expert:Sleight of Hand

@ Constitution | con | 52 | Toughness, armor and staying alive. Learn enough of it and you become a giant
# Mitigation | Take the hit and shrug | Endurance | Stonewall | Bodyguard | Thick Skin
Blocker | Reduce the damage you take by 1 each round. |
Hardened | Ignore the damage from one attack. | 1/day
Mitigator | Reduce damage from every hit you take by 2. |
First Strike Guard | The first attack against you in each fight always misses. |
Step In | When an ally within 5 ft is hit, take the damage for them. |
Living Wall | Allies directly behind you cannot be targeted by ranged attacks. | +ac1
Numb | Take half damage from one attack. | 3/rest
Dull the Edge | Critical hits against you deal normal damage. |
Unmoving | While you stay in place, reduce damage from every hit by 3 more. |
Shoulder to Shoulder | Allies beside you take 1 less damage from every hit. |
Human Wall | Enemies cannot move past you without stopping. | save:Str
Rolling with It | Fall back 10 ft to halve the damage of a hit. | 3/rest
Element Proof | Pick fire, cold, lightning or acid. Take half damage from it until you rest. | 1/rest
Immovable | For 1 minute, nothing can move you and all damage you take is halved. | 1/day
# Regeneration | Wounds close on their own | Medicine | Self-Healing | Lifesteal | Second Wind
Sustainer | Heal 1 HP at the start of each of your turns while you are above 0. |
Survivor | Heal yourself without help or supplies. | 1/day, heal:1d8+4
Regenerator | Whenever you are hit, heal 2 HP afterwards. |
Regrowth | Regrow lost fingers, eyes and limbs over a long rest, or heal a great deal at once. | 1/day, heal:4d8
Leech | Heal 3 HP whenever you hit with a melee attack. |
Drain | On a melee hit, deal extra damage and heal that amount. | 2/rest, dmg:2d8 necrotic
Deep Reserves | Catch your breath and heal in the middle of a fight. | 2/rest, heal:2d8
Knit Bones | Heal at the end of every fight. | heal:2d6
Spare Blood | Bleeding, poison and wounding effects on you end after one round. |
Drink Deep | Take a large share of life from an enemy you hit. | 1/rest, dmg:4d6 necrotic
Share the Life | When you steal life, give it to an ally within 30 ft instead. |
Rest Anywhere | Ten quiet minutes count as a short rest for you. | 1/day
Slow Heart | Appear completely dead for up to an hour, and heal while you do. | 1/day, heal:3d8
Undying | At 0 HP you wake up on your next turn with full HP. | 1/day
# Armor | Learn to live inside steel | Endurance | Fortress | Second Skin | Field Armor
Light Armor | You are trained in light armor. | train:light
Medium Armor | You are trained in medium armor. | train:medium
Heavy Armor | You are trained in heavy armor. | train:heavy
Plated | While you wear armor, critical hits against you become normal hits. | +ac1
Unburdened | Armor never slows you or spoils your stealth, and you can sleep in it. |
Tailored Fit | Your armor moves with you. | +ac1, +speed5
Glancing Blow | Your armor soaks a whole hit and only needs patching. | 1/day
Walking Fortress | Ignore damage of 3 or less while you wear heavy armor. |
Iron Fists | Punches in heavy armor hit like a hammer. | unarmed:1d8
Swift Dressing | Put on or take off any armor in a few seconds. |
Quiet Plates | Your armor makes no sound at all. | adv:Stealth
Padded Lining | Falls, clubs and fists deal half damage to you. |
Spiked | Anyone who grabs or bites you is hurt. | dmg:1d8 piercing
One with the Steel | You are trained in all armor, and it cannot be broken or removed. | train:light, train:medium, train:heavy, train:shield, +ac2
# Endurance | Outlast everything | Endurance | Iron Body | Refusal | Iron Guts
Tough | You have more to give than you look. | +hp5
Iron Stomach | Eat and drink anything. You resist poison and disease. |
Weatherproof | Heat, cold and thin air do not harm you, and you need only 2 hours of sleep. |
Mountain Heart | Your body is simply built differently. | +hp15
Stubborn | You have advantage on death saves. |
Not Today | When you would die, stand up with half your HP instead. | 1/day
Purge | Shake off any illness, poison or curse on yourself. | 1/day
Deep Breath | Hold your breath for an hour, and ignore smoke and gas. |
Long March | Walk or run all day and night without tiring. | +speed5
Too Stubborn | Once per rest, turn a failed save into a success. | 1/rest
Hold On | Allies beside you have advantage on death saves. |
Poison Proof | Poison does nothing to you. |
Eat Anything | Heal by eating nearly anything: bark, bones or boots. | 2/rest, heal:1d8
Last Breath | Keep fighting for a full minute after you should have fallen. | 1/day, +hp10
# Pain | Turn hurt into strength | Endurance | Payback | Blood Price | Grit
Grit Your Teeth | Pain never makes you lose focus, drop anything or cry out. |
Walk It Off | End one condition that affects your body. | 2/rest
Payback | After you are hit, your next hit deals extra damage. | dmg:1d8 rage
Mutual Harm | When a melee attack hits you, the attacker takes damage too. | 3/rest, dmg:2d8 rage
Bleed for It | Take 10 damage to act twice this turn. | 1/rest, hurt:10
Red Mist | Take 10 damage to make your next hit devastating. | 1/rest, hurt:10, dmg:6d6 rage
Stand Back Up | Get up from being knocked down for free, and gain 10 temporary HP. | 1/rest, temp:10
Eye for an Eye | Deal the damage of the last hit you took straight back. | 1/rest
Scarred | You learned from every wound. | +ac1, +hp5
Burn Bright | Take 10 damage to double your speed and your attacks for one round. | 1/day, hurt:10
Give My Strength | Take 10 damage to heal an ally for much more. | 2/rest, hurt:10, heal:4d8
Still Standing | Below half health, your attacks have advantage. |
Pain Is a Teacher | After a damage type hurts you, take half damage from it until you rest. | 1/rest
Beyond Pain | For 1 minute you feel nothing. Take the damage only when it ends. | 1/day
# Blood | The strongest magic is already in you | Medicine | Blood Weapons | Blood Bond | Blood Sense
Red Hand | Turn a cut on your palm into a weapon. Take 2 damage each time. | hurt:2, atk:unarmed, dmg:2d6 blood
Taste of Truth | A drop of blood tells you whose it is, how old it is and how they felt. |
Crimson Blade | Shape your blood into a blade for 1 minute that adds this to every hit. | 2/rest, hurt:5, dmg:1d8 blood
Red Rain | Fling blood as needles over everyone in a 20 ft cone. | 1/rest, hurt:8, save:Dex, dmg:6d6 blood
Blood Oath | Bind yourself to one ally until you rest. You always know where and how they are. | 1/rest
Shared Veins | Move damage between you and your bound ally as either of you likes. | 3/rest
Follow the Drop | Track any wounded creature, however far it runs. | adv:Medicine
Scab Armor | Your wounds harden into plates when you are hurt. | 2/rest, temp:12
Boil | Make the blood of a wounded creature burn. | 2/rest, hurt:5, save:Con, dmg:4d8 blood
Life Line | Save your bound ally from death, wherever they are. | 1/day, hurt:10, heal:5d8
Family Blood | Everyone who shares a drop with you gets a little of your strength until you rest. | 1/day, dmg:1d4 bonus
Pulse | Feel every heartbeat within 30 ft, even through walls. |
Still the Heart | Slow a creature's heart until it can barely stand. | 1/rest, save:Con, dmg:3d8 blood
Heart's Blood | Once a day, spill it all. Fall to the edge of death and take your enemy with you. | 1/day, hurt:20, save:Con, dmg:12d8 blood
# Venom | Drink poison until it is yours | Endurance | Poison Touch | Toxic Body | Potions of Harm
Small Doses | Taste any poison, name it and suffer nothing worse than hiccups. |
Milk the Fang | Draw venom from yourself or an animal and coat a weapon with it. | 3/rest, dmg:1d6 poison
Venom Strike | Scratch or bite, and leave something behind. | atk:unarmed, dmg:1d8 poison
Numbing Sting | The poison stops a limb from working for 1 minute. | 2/rest, save:Con
Bitter Blood | Anything that bites or swallows you regrets it. | dmg:2d6 poison
Poison Sweat | A creature that grabs you takes this and must let go. | save:Con, dmg:2d6 poison
Slow Poison | It does nothing for an hour, a day or a week. Then it does. | 1/rest, save:Con, dmg:5d8 poison
Spit | Spit venom into a creature's eyes from 30 ft and blind it for 1 round. | 3/rest, save:Dex, dmg:2d6 poison
Fever Dream | Your poison makes a creature see friends as enemies for 1 round. | 1/rest, save:Con
Toxic Cloud | Breathe out a 15 ft cloud that chokes everyone but you. | 2/rest, save:Con, dmg:4d6 poison
Feed on It | When something poisons you, heal instead. | 2/rest, heal:3d8
Sleeping Draught | One sip and a creature sleeps for an hour. Nothing gentle wakes it. | 2/rest, save:Con
Truth Serum | Whoever drinks it cannot lie for ten minutes. | 1/rest, save:Con
Deadliest Thing Alive | Once a day, a single touch carries enough poison to fell a giant. | 1/day, save:Con, dmg:12d6 poison

@ Intelligence | int | 225 | Knowledge, planning and solving puzzles
# Arcana | Understand how magic works | Arcana | Unweave | Scroll Study | Identify
Magnet | Sense magic within 60 ft and point to its source. |
Discerner | Touch a magic item or effect to learn what it does. |
Counterspell | As a reaction, stop a spell being cast within 60 ft. | 2/rest
Dispel | End one magical effect you can see. | 2/rest
Scroll Reader | Cast from any scroll, even for magic you never learned. |
Spell Thief | After you see a spell cast, cast it once yourself before you rest. | 1/rest
Attunement | Use any magic item, even one made for somebody else. |
Drain Magic | When you stop a spell, its power heals you. If you use magic, recover 3 MP too. | 1/rest, heal:2d6, gain:3
Null Circle | No magic works within 10 ft of you for 1 minute. | 1/day
Quick Scribe | Write a scroll during a rest. It holds a blast of force, or any spell you know. | 1/day, save:Dex, dmg:4d8 force
Double Reading | Cast from a scroll without using it up. | 1/rest
See the Weave | See magic as colored light, through walls and pockets. |
Curse Breaker | Lift a curse from a person or an object. | 1/day
Rewrite the Rules | Change one detail of a spell cast near you, such as its target or shape. | 1/day, expert:Arcana
# Lore | You read about this once | History | Linguist | Monster Lore | Scholarship
Well Read | Ask the dungeon master for one true fact about a place, people or legend. | 2/rest
Quick Study | After a night with a book, gain proficiency in its subject for a day. | 1/day
Polyglot | You read and speak every common language. |
Codebreaker | Crack ciphers, dead languages and magical writing given ten minutes. | expert:History
Naturalist | Recognise any creature and recall how it lives and fights. |
Known Weakness | Name a creature's weakness. Your party's next hit on it is a critical hit. | 1/rest
Walking Library | Add this to a check in a skill you have never trained. | 3/rest, dmg:1d6 bonus
True Name | Learn the real name of a creature, and with it some power over it. | 1/day, save:Cha
Silver Tongue | Speak so well in someone's own language that they treat you as family. | adv:Persuasion
Beast Book | Know which attacks a creature has before it uses them. | 2/rest
Trophy Hunter | Take a useful part from any monster: venom, scales, claws. |
Old Song | Recall a legend that holds a clue to where you are. | 2/rest
Teacher | Lend an ally one skill you are trained in for an hour. | 2/rest
Living Memory | Ask for the full history of any object, person or place. | 1/day
# Tactics | Win before it starts | Investigation | Command | Duelling | Sizing Up
Read the Field | Learn the exits, cover and hazards of any place at a glance. | +init2
Study Foe | Learn a creature's AC, HP or best save. | 3/rest
Coordinate | An ally who can hear you moves or attacks right away. | 2/rest
Ambush Plan | With a minute to prepare, your whole party acts first and has advantage in round one. | 1/day
Predict | Impose disadvantage on an attack against you. | 3/rest
Checkmate | Pick one enemy each fight. Add extra damage to every hit. | dmg:2d6 precision
Share Notes | Allies add this to attacks against a creature you have studied. | dmg:1d4 bonus
Open Ground | Move one ally 15 ft without anyone reacting. | 3/rest
Focus Fire | When you hit an enemy, the next ally to hit it deals extra damage. | dmg:1d8 precision
Bait | Leave an opening on purpose. If an enemy takes it, strike first. | 2/rest, atk:melee, dmg:2d8 precision
Tell | Learn what an enemy plans to do on its next turn. | 3/rest
Find the Leader | Know who is in charge of any group, and what happens if they fall. |
Break the Line | Point out a weak spot. Enemies lose their bonuses for standing together. | 2/rest
Grand Strategy | Rewind one round of a fight. Only your party remembers it. | 1/day
# Investigation | Follow the thread to the end | Investigation | Deduction | Trapfinding | Reconstruction
Attentive | You always notice loot and anything out of place. |
Reconstruct | Study a scene to learn what happened there within the last day. |
Perfect Recall | Remember everything you have seen, heard or read, word for word. |
Only Answer | Ask one yes or no question about the scene. The answer is true. | 2/day, expert:Investigation
Trap Sense | Notice traps within 10 ft without searching, and know how they fire. |
Disarm | Take apart any trap you can reach, and keep the parts. | adv:Sleight of Hand
Echo of the Past | Watch the last ten minutes of a place replay itself. | 1/day
Connect the Dots | Name two clues and learn whether they are linked. | 2/rest
Profile | From someone's belongings, know their habits, trade and mood. |
Bomb Sense | Set off a trap from a safe distance. | 2/rest
Turn It Around | Reset a trap so that it works for you. | 2/rest
Footage | Know who was last in a room, and when. | 2/rest
Hidden Compartment | Find every false bottom, secret drawer and hollow wall. | adv:Investigation
Case Closed | Name the culprit. Your dungeon master tells you if you are right. | 1/day
# Planning | You saw this coming | Investigation | Contingency | Sabotage | Preparation
Packed for This | You happen to be carrying one ordinary item you need. | 2/rest
Study the Route | Pick a place you will visit. Know its layout and guards. | 1/day
Plan B | Reroll any one roll you just made. | 2/rest
As I Planned | Explain how you prepared for this exact problem. You did. | 1/day
Weak Point | Spot how to break a machine, a building or a scheme. |
Bring It Down | Collapse a structure you have studied for a minute. | 1/rest, save:Dex, dmg:5d8 bludgeoning
Everyone in Place | Before a fight, move each ally wherever you like within 60 ft. | 1/rest
Backup | A hired hand, a hidden rope or a friend arrives just in time. | 1/day
Escape Route | You and your party can always leave a fight together. | 1/rest
Loose Screw | Something of the enemy's breaks at the worst moment. | 2/rest
False Trail | Send anyone who is chasing you in the wrong direction. | 1/rest, save:Int
Inside Man | You know somebody who works there. | 1/day
Timetable | Know when guards change, doors open and people sleep. |
Mastermind | Reveal that the last scene went wrong on purpose. Undo its worst result. | 1/day
# Engineering | Give me a lever long enough | Investigation | Siege Engines | Builder | Quick Fixes
Good Measure | Know at a glance how strong, heavy or steady a structure is. |
Lever and Pulley | Move something ten times too heavy for you with rope and wood. |
Field Catapult | Build a small catapult in ten minutes and hit anything within 200 ft. | 1/rest, save:Dex, dmg:4d10 bludgeoning
Battering Ram | Bring down a gate, or a line of soldiers, with one heavy push. | 1/rest, save:Str, dmg:5d8 bludgeoning
Bridge Builder | Cross any gap up to 60 ft with an hour and some trees. |
Barricade | Block a door or road so that nothing gets through for ten minutes. | 2/rest
Hold It Together | Keep a sinking boat, falling roof or broken wheel working for one more hour. | 2/rest
Giant Crossbow | Set up a crossbow as long as a cart. It pins whatever it hits. | 1/rest, atk:ranged, dmg:5d10 piercing
Range Tables | Allies who shoot or throw where you point add this to the damage. | 3/rest, dmg:2d6 bonus
Fort in a Day | Turn a camp into a small fort with walls, a gate and a watchtower. | 1/day
Water Works | Move a stream, drain a flooded room or flood a dry one. | 1/rest
Load Bearing | Point to the one stone, beam or bolt that holds it all up. | 2/rest
Improvised Lift | Raise or lower your whole party 100 ft safely. |
Wonder of the World | Once a day, finish a month of building in an hour. | 1/day, expert:Investigation
# Spellshaping | Bend a spell while you cast it | Arcana | Bigger | Sharper | Subtle
Loose Thread | Make any spell you cast look, sound or smell however you like. | req:spell
Quiet Casting | Cast without speaking or moving your hands. |
Widen | Double the size of the area your spell covers. | 2/rest, req:area
Two for One | A spell that targets one creature also targets a second. | 1/rest, req:single
Heighten | One target has disadvantage to resist your spell. | 2/rest, req:resisted
Overcharge | Pour more power in. Your spell deals this much extra. | 2/rest, dmg:3d8 bonus, req:harm
Delay | Cast a spell now, and have it go off up to an hour later. | 1/rest
Careful Shape | Leave any allies you choose out of your spell's area. | req:area
Long Reach | Double how far away you can cast. |
Seeking Spell | When a spell misses, roll the attack again. | 2/rest, req:aimed
Change the Element | Swap your spell's damage for fire, cold, lightning, acid or anything else. | req:harm
Spell in a Stone | Store a spell in an object. Anyone holding it can set it off. | 1/day
Thrifty | When you cast a spell, get 2 MP back. | 2/rest, gain:2
Make It Yours | Once a day, cast any spell you have ever seen, shaped however you like. | 1/day, gain:6

@ Wisdom | wis | 122 | Awareness, instinct, animals and calm
# Perception | See what others miss | Perception | Clear Sight | Danger Sense | Finding
Seeker | Notice secret doors and hidden entrances just by walking past. |
Seer | Notice hidden and invisible enemies within 30 ft. |
Night Eyes | See in total darkness as if it were daylight. |
True Sight | See through illusions, disguises and shapeshifting. | expert:Perception
Sixth Sense | You cannot be surprised, even asleep. | +init3
Perceptive | Spot the gap in a creature's guard. Your next attack on it has advantage. | 3/rest
Spotter | Point out a hidden enemy so your whole party can see it. | 2/rest
Hawk Sight | Read a letter from a mile away. |
Heat Sight | See warm bodies through walls and smoke. | 2/rest
Hear a Heartbeat | Count living creatures behind a door by listening. |
Ready for It | Act first in any fight you did not start. | +init3
Trace of Magic | Notice spells, wards and enchanted places on sight. |
Tremble | Feel anything that touches the ground within 60 ft. |
Nothing Hides | For 10 minutes you see everything within 100 ft, wherever it is. | 1/day
# Survival | At home where there are no roads | Survival | Hunting | Trailblazing | Tracking
Forager | Find food, water and shelter for six people anywhere. |
Tracker | Follow any trail less than a week old, and know who made it. |
Marked Prey | Mark a creature. You always know its direction and deal extra damage to it. | 1/rest, dmg:1d8 hunter
No Escape | Your marked prey cannot hide, turn invisible or outrun you. | adv:Survival
Pathfinder | Your group travels twice as fast and never gets lost. |
One with the Wild | Difficult ground never slows your group, and beasts leave you be. | expert:Survival
Read the Ground | Learn how many passed, how hurt they were and what they carried. |
Pack Tactics | You and your allies have advantage against your marked prey. | 1/rest
Trophy Shot | The killing blow on your marked prey resets the mark. | dmg:2d8 hunter
Shelter from Anything | Build a camp that storms and beasts cannot reach. | 1/day
Shortcut | Arrive somewhere in half the time, once per journey. | 1/day
Cover Tracks | Nobody can follow your group. |
Scent | Track by smell, even across water or a day of rain. | adv:Survival
Heart of the Wild | The land itself helps you: paths open, rivers slow and storms wait. | 1/day
# Foraging | The land feeds whoever knows it | Survival | Harvest | On the Move | From the Hedge
Green Thumb | You find more where others find one, and your hands are quick about it. |
Trail Snack | Something from your pocket that puts you back on your feet. | 3/rest, heal:1d8
Both Hands | You carry home far more of everything you gather. |
Know Every Leaf | You learn twice as much from every plant and stone you pick. |
Light Pack | However much you carry, it does not slow you down. | +speed5
Long Reach | Pick things from several steps away. |
Poultice | Chewed leaves on a wound. It looks bad and works well. | 2/rest, heal:2d8
Sharp Eyes | You spot everything worth picking from far away. |
Fair Price | You know what it is worth, and so does the trader. |
Busy Hands | Being hit does not stop you from gathering, and you have learned to take a knock. |
Bramble Seeds | Throw a handful of seeds that turn into thorns. | 2/rest, save:Dex, dmg:2d6 piercing
Pepper Dust | A handful of ground peppers, right in the eyes. | 3/rest, save:Con, dmg:1d6 poison
Good Roots | You eat better than kings do, and it shows. | +hp5
Harvest Moon | Whatever you pick is back in half the time, and there is always plenty of it. | 
# Beast Bond | Never travel alone | Animal Handling | Companion | Pack | Taming
Beast Speech | Understand animals and be understood by them. |
Animal Friend | Calm a hostile beast. | 2/rest, save:Wis
Loyal Companion | A beast up to your size joins you. It acts on your turn. | dmg:1d8+2 piercing
Dire Companion | Your companion grows a size and can carry you. | dmg:3d6+3 piercing
Borrowed Senses | See and hear through any animal within a mile. |
Call the Pack | Wild animals answer and fight beside you for 1 minute. | 1/day, dmg:4d6 piercing
Lasting Friend | A beast you have calmed remembers you and helps you when asked. | 1/day
Bite and Hold | Your companion pins what it bites. | save:Str, dmg:2d6 piercing
Guard Dog | Your companion takes a hit meant for you. | 2/rest
Swarm of Birds | Birds or insects blind everyone in a 20 ft circle. | 2/rest, save:Con, dmg:2d6 piercing
Messenger | Send an animal to find anyone and bring back an answer. |
Speak for the Herd | Ask a whole herd, flock or pack for one favor. | 1/day
Gentle Hand | Ride, feed or treat any animal without upsetting it. | adv:Animal Handling
King of Beasts | Call a legendary animal to your side for one fight. | 1/day, dmg:8d6 slashing
# Medicine | Keep everyone breathing | Medicine | Surgery | Cleansing | First Response
First Aid | Stabilise a dying creature without a roll. |
Bandage | Patch up a creature you can touch. | 3/rest, heal:1d8
Stitch | Given ten minutes, treat serious wounds. | 2/day, heal:4d8
Back on Your Feet | A creature that dropped to 0 HP in the last minute stands up at once. | 1/day, heal:2d8
Antidote | End one poison or disease in a creature you can touch. | 2/rest
Clean Air | You and allies within 10 ft are immune to poison and disease. | expert:Medicine
Quick Hands | Treat somebody as a bonus action. | 2/rest, heal:2d8
Steady Hands | Operate in the middle of a fight. | 1/rest, heal:3d8
Rebuild | Reattach a limb or restore sight, given an hour. | 1/day
Quarantine | Stop a disease or curse from spreading any further. |
Turn the Poison | Draw poison from a wound and keep it to use yourself. | 2/rest, dmg:3d6 poison
Pep Talk | A creature you treat has advantage on its next roll. | 3/rest
Field Hospital | During a rest, everyone in your party heals more. | 1/rest, heal:2d8
Not on My Watch | For one fight, nobody you can see can die. | 1/day
# Insight | Know the person in front of you, and yourself | Insight | Still Mind | Open Book | Balance
Honest Eyes | You can tell when somebody is lying to your face. |
Centered | End one fear or charm effect on yourself. | 2/rest
Meditate | Clear your mind for ten minutes to heal. If you use magic, recover 5 MP too. | 1/day, heal:2d8, gain:5
Unshakeable | You cannot be charmed, frightened or have your mind read. |
Read Intent | Learn what a creature wants most right now. | 2/rest
Old Soul | Ask what somebody has done that they regret, and know the answer. | 1/day, expert:Insight
Shared Calm | End fear and charm effects on everyone within 30 ft. | 1/rest
Inner Fire | Turn calm into strength. Your next three rolls have advantage. | 1/day
Empty Mind | Clear one curse, spell or voice from your head. | 1/rest
Read the Room | Learn who in a crowd is afraid, lying or armed. | 2/rest
Mirror | Say exactly what someone needs to hear. | 2/rest, save:Wis
Deep Roots | You have advantage on saves against magic of the mind. |
Trance | Four hours of stillness count as a long rest. |
Enlightened | For 1 minute you cannot fail a save. | 1/day
# Omens | The future drops hints | Insight | Good Fortune | Ill Fortune | Signs
Gut Feeling | Ask whether a plan will go well or badly, and get an honest shiver. | 2/rest
Read the Bones | Throw bones or cards and learn one true thing about tomorrow. | 1/day
Lucky Charm | Give an ally a die to add to any roll, even after they see it. | 3/rest, dmg:1d8 bonus
Try That Again | Let an ally roll again and keep the better result. | 2/rest
Black Cat | A creature you point at takes this off its next roll. | 3/rest, dmg:1d8 bonus
Bad Day | Everything goes wrong for one creature until it has rolled a success. | 1/rest, save:Wis
Seen This Before | You cannot be surprised, and you go early in every fight. | +init3
It Was Meant to Be | Turn one roll you or an ally just made into a 15. | 1/day
Shared Luck | When somebody rolls a natural 20, one other ally heals. | heal:2d8
Slip on Nothing | An enemy that is about to act falls over instead. | 2/rest, save:Dex
Fated Blow | Name how the next hit lands. It does. | 1/rest, dmg:4d10 fate
Follow the Birds | Nature shows you the way to safety, water or somebody lost. | 2/rest
Dream of Tomorrow | Sleep, and see one scene from the day ahead. | 1/day
Written in the Stars | Once a day, say what a die shows before it is rolled. It shows that. | 1/day, expert:Insight
# Ancestors | Those who came before still help | Religion | Old Warriors | Old Healers | Family Stories
Small Offering | Leave food or a song, and feel somebody kind stand near you. | adv:Religion
Ask Grandmother | Ask those who came before one question about the past. | 2/rest
Borrowed Sword Arm | An old warrior guides your hand and adds this to one hit. | 3/rest, dmg:2d6 spirit
Line of Heroes | Ghostly fighters charge through everyone in a 30 ft line. | 1/rest, save:Wis, dmg:6d6 spirit
Warm Hand | Someone long gone lays a hand on a wound. | 3/rest, heal:2d6
Not Your Time | They send back somebody who died within the last minute. | 1/day, heal:2d8
Family Trade | Until you rest, be good at one skill your ancestors knew. Add this to it. | 1/rest, dmg:1d6 bonus
Guard My Back | A spirit fends off anyone who comes at you from behind. | +ac1
Old Grudge | Your ancestors knew its ancestors. It has disadvantage against you for 1 minute. | 1/rest, save:Cha
Circle of Elders | Everyone within 20 ft is healed while the elders hum. | 1/day, heal:4d8
Watch Over Them | Spirits stand guard over an ally, who gains 10 temporary HP. | 2/rest, temp:10
Old Paths | Walk a road your people once walked, and never lose it. |
Heirloom | Hold an old object and see its owner's strongest memory. | 1/rest
We Are Many | Once a day, all of them come. Fight for 1 minute with an army of the past. | 1/day, save:Wis, dmg:10d8 spirit

@ Charisma | cha | 350 | Presence, words, music and belief
# Persuasion | Get to yes | Persuasion | Diplomacy | Bargaining | First Impressions
Friendly Face | Strangers start out liking you unless given a reason not to. | adv:Persuasion
Good First Word | Hostile creatures who understand you will hear one sentence before attacking. |
Peacemaker | Stop a fight for 1 minute as long as nobody on your side attacks. | 1/day, save:Wis
Beloved | Name a town you have helped. Its people will hide, feed and defend you. |
Haggler | Buy at half price and sell at full price. |
Favor Owed | You know someone here who owes you. Call it in. | 1/day, expert:Persuasion
Open Door | Talk your way past one guard or gatekeeper. | 1/day, save:Wis
Treaty | Two sides who shake hands in front of you feel bound to keep their word. | 1/day
Second Chance | Offer mercy, and a beaten enemy will surrender and mean it. | 1/rest, save:Wis
Sweeten the Deal | Turn a refusal into a price. | 2/rest
Investor | Someone rich will pay for your idea if you share the profit. | 1/day
Common Ground | Find something you share with anyone in a minute of talk. |
Remember Me | People you have met before are always glad to see you. |
Change of Heart | Turn one enemy into a true friend. | 1/day, save:Cha
# Deception | Be whoever they expect | Deception | Disguise | Misdirection | Bluffing
Straight Face | Your lies show no tell, even to magic. |
Fast Talk | Stall or distract a creature for 1 round. | 2/rest, save:Wis
Many Faces | Put on a convincing disguise in one minute. | adv:Deception
Perfect Double | Copy a person's voice, walk and handwriting after an hour with them. |
Feint | Trick a foe in melee. Your next attack on it has advantage. |
Turncoat | Convince an enemy that its own ally betrayed it. | 1/rest, save:Cha, expert:Deception
Big Lie | A creature believes one thing you say for an hour. | 1/day, save:Int
Borrowed Voice | Throw your voice so it comes from anywhere within 60 ft. |
New Name | Keep a complete false identity, with papers and people who vouch for it. |
Play Dead | Fool everyone into thinking you fell. | 1/rest, save:Int
Dirty Trick | Sand in the eyes, a kick to the shin. The target is blinded for 1 round. | 3/rest, save:Con
Double Talk | Say one thing aloud and let your friends hear something else. |
Planted Idea | Make someone believe your idea was theirs. | 1/rest, save:Int
Grand Illusion | A whole crowd believes your story until sunrise. | 1/day, save:Int
# Performance | Hold a room, or a battlefield | Performance | Battle Music | Mockery | Inspiration
Entertainer | Perform for free food and lodging anywhere people gather. |
Inspire | Give an ally a die to add to any one roll. | 3/rest, dmg:1d6 bonus
Battle Song | While you play, allies who hear you add 1 to attacks and saves. |
Encore | Let an ally take their whole turn again. | 1/day
Cutting Words | An insult so sharp it hurts, and the target has disadvantage on its next attack. | save:Wis, dmg:1d6 psychic
Enthrall | Everyone watching you ignores everything else for 1 minute. | 1/rest, save:Wis, expert:Performance
Rousing Words | You and everyone who hears you gain 10 temporary HP. | 1/rest, temp:10
War Drums | Allies who hear you deal extra damage for 1 round. | 2/rest, dmg:1d6 thunder
Marching Tune | Your party moves 10 ft faster while you play. |
Bad Reviews | An enemy you mock deals half damage until its next turn. | 2/rest, save:Cha
Showstopper | One dazzling moment. Everyone who sees it is stunned for 1 round. | 1/day, save:Wis
Lullaby | Play until those who listen drift off to sleep. | 1/rest, save:Wis
Song of Rest | Your party heals more during a rest. | 1/rest, heal:1d8
Legendary Encore | Give every ally another turn at once. | 1/day
# Conviction | Swear something and mean it | Persuasion | Guardian Vow | Judgement | Mercy
Sworn Word | Swear an oath aloud. You have advantage on saves against anything that would make you break it. |
Lay on Hands | Heal a creature by touch. | 2/rest, heal:2d6
Aura of Courage | You and allies within 10 ft cannot be frightened. |
Aura of Protection | You and allies within 10 ft are harder to hit. | +ac1
Challenge | Call out one enemy. It has disadvantage to attack anyone but you. | 2/rest, save:Wis
Righteous Strike | On a melee hit, strike with the whole weight of your oath. | 2/rest, dmg:3d8 radiant
Take Their Pain | Move up to 20 damage from a creature you touch to yourself. | 2/rest
Bright Banner | Allies who can see you have advantage on their next save. | 2/rest
Hold the Door | While you stand in a doorway, nothing gets past you. | 1/rest, save:Str
Marked for Justice | You always know where someone who wronged you has gone. |
Verdict | Speak a crime aloud. If it is true, the guilty take damage. | 1/rest, save:Cha, dmg:5d6 radiant
Gift of Life | Give some of your own health to somebody else. | 3/rest, hurt:5, heal:2d8
Clean Hands | Your touch ends poison, disease and curses. | 1/day
Oathkeeper | For 1 minute, your vow protects you. You shine, heal and hit harder. | 1/day, dmg:2d8 radiant
# Leadership | People follow you | Intimidation | Orders | Followers | Rallying
Strong Voice | Everyone within 100 ft hears you clearly and stops to listen. |
Rally | An ally you call to shakes off fear and heals. | 2/rest, heal:1d8
Point the Way | Pick a target. The next ally to attack it has advantage. | 3/rest
All Together | Every ally who can hear you may attack at once. | 1/day
Loyal Helper | An ordinary person joins you to carry, cook, guard and gossip. |
Small Army | Twelve volunteers will stand with you for one battle. | 1/day, dmg:4d8 volley
Last Stand | When things look worst, heal every ally who can hear you. | 1/day, heal:3d8
On My Mark | You and one ally attack together. Both have advantage. | 2/rest
Change Places | Swap the turn order of any two allies. | 2/rest
Informants | People all over town tell you what they hear. |
Right Hand | A trusted second runs things while you are away. |
Stay with Me | An ally at 0 HP stands up at your voice. | 1/day, heal:1d8
Shared Courage | Allies who can see you cannot be frightened. |
Army of Friends | Everyone you have ever helped arrives to help you. | 1/day, dmg:8d8 volley
# Fear | Let them imagine the rest | Intimidation | Terror | Threats | Reputation
Hard Stare | Hold a creature's eye. It looks away and hesitates. | save:Wis
Dark Rumors | People have heard about you. Most of it is worse than the truth. | adv:Intimidation
Scare Off | One enemy runs from you for 1 round. | 3/rest, save:Wis
Wave of Dread | Every enemy within 30 ft drops back and will not come closer for 1 minute. | 1/rest, save:Wis
Last Warning | Tell someone what happens if they do that. If they do it, they take this and are frightened. | 2/rest, save:Cha, dmg:4d6 psychic
Break Their Nerve | A frightened creature gives up and drops its weapon. | 1/rest, save:Wis
They Know My Name | Weak enemies let you pass without a fight. | 1/rest, save:Cha
Worst Fear | A creature sees the thing it fears most, and it hurts. | 2/rest, save:Wis, dmg:4d8 psychic
Feed on Fear | When somebody becomes frightened of you, gain 8 temporary HP. | 3/rest, temp:8
Make Them Talk | A frightened creature answers one question truthfully. | 2/rest, save:Cha
Look Behind You | An enemy turns around. The next attack on it has advantage. | 3/rest, save:Wis
Calling Card | Leave a mark. Whoever finds it cannot sleep that night. | 1/day
Protected by Me | No common thug or bandit dares touch the people you name. |
Nightmare Made Flesh | Once a day, become what they fear for 1 minute. Few stay to fight. | 1/day, save:Wis, dmg:8d8 psychic
# Fame | Everyone has heard of you | Performance | Crowd Favorite | High Society | Fans
Making a Name | In any town, somebody has heard a good story about you. |
Free Drinks | Eat, drink and sleep for nothing wherever people know you. |
Play to the Crowd | Do something showy in a fight and gain 8 temporary HP. | 2/rest, temp:8
Crowd Goes Wild | While people cheer for you, add this to every attack for 1 minute. | 1/rest, dmg:1d6 bonus
Perfect Manners | Know exactly how to act before a king, a priest or a crime boss. | adv:Persuasion
Invited Everywhere | Get into any party, palace or private club by the front door. | 1/day
Biggest Fan | An eager local runs errands, carries bags and asks too many questions. |
Signature Move | Name your best attack. Everyone gasps, and it hits harder. | 2/rest, dmg:3d8 bonus
Can't Hit This Face | The first enemy to attack you feels bad about it and misses. | 1/rest, save:Cha
Name Drop | Mention a powerful friend. Doors open and guards step aside. | 2/rest, save:Cha
Start a Fashion | Whatever you say, wear or eat, the whole town copies within a week. | 1/day
Word Gets Around | Spread a story across a city by morning. | 1/day
Mob of Admirers | Your fans get in the way of whoever is chasing you. | 1/rest, save:Str
Living Legend | Once a day, live up to a story about you, even one that never happened. | 1/day, expert:Performance

@ Magic | mag | 262 | Elements, spirits and changing shape
# Fire | Loud, bright and hard to stop | Arcana | Wildfire | Ember Craft | Burning Ground
Spark | Throw a bolt of fire up to 60 ft. | atk:spell, dmg:1d8 fire
Floor is Lava | Heat a 15 ft circle within 20 ft. It burns anyone who stands in it for 1 minute. | mp2, save:Dex, dmg:2d4 fire
Fire Tornado | A 20 ft cone of spinning flame. | mp3, save:Dex, dmg:4d6 fire
Explosion | Detonate a 20 ft circle within 90 ft. | mp5, save:Dex, dmg:8d6 fire
Firewall | Raise a wall of fire 30 ft long for 1 minute. | mp3, save:Dex, dmg:3d8 fire
Burning Weapons | Your party's weapons burn for 1 minute and add this to every hit. | mp4, dmg:1d8 fire
Ring of Fire | Fire circles you for 1 minute and burns anyone who comes close. | mp3, save:Dex, dmg:4d6 fire
Fire Breath | Breathe a 30 ft line of flame. | mp3, save:Dex, dmg:5d6 fire
Chasing Flames | Three fireballs hunt down three targets, and cannot miss. | mp3, dmg:3d6 fire
Dancing Ember | A small flame lights, cooks, cuts and carries messages for you. |
Phoenix Feather | An ally who falls rises again in a burst of flame. | mp5, 1/day, heal:4d8
Boiling Point | Heat a metal object until nobody can hold it. | mp2, save:Con, dmg:2d8 fire
Smoke and Ash | Fill a 30 ft circle with choking smoke. | mp2, save:Con
Heart of the Sun | Become living fire for 1 minute. Everything near you burns. | mp6, 1/day, dmg:10d6 fire
# Ice | Sharp edges and slow enemies | Arcana | Ice Weapons | Deep Freeze | Chill
Ice Dagger | Conjure a dagger of ice and throw it up to 30 ft. | atk:spell, dmg:1d6 cold
Frost | Chill a creature. It is hurt and its speed is halved for 1 round. | mp1, save:Con, dmg:2d6 cold
Ice Scimitars | Twin blades of ice for 1 minute. Attack with both each turn. | mp3, atk:spell, dmg:4d6 cold
Ice Shurikens | Throw a storm of blades, split between targets within 60 ft as you like. | mp4, atk:spell, dmg:8d4 cold
Frozen Ground | Ice over a 30 ft circle. Creatures that move on it fall prone. | mp2, save:Dex
Entomb | Lock a creature in solid ice for 1 minute. It saves again each round. | mp5, save:Con, dmg:4d8 cold
Frostbite | Numb a creature so badly that it cannot attack on its next turn. | mp3, save:Con, dmg:3d8 cold
Ice Lance | One long spear of ice that goes through a whole line of enemies. | mp4, save:Dex, dmg:5d8 cold
Frozen Armory | Make any weapon you can imagine out of ice. It lasts until you rest. | mp2
Blizzard | Snow blinds and slows everyone in a 40 ft circle. | mp5, save:Con, dmg:4d6 cold
Ice Bridge | Freeze water or air into a bridge 60 ft long. | mp2
Cold Snap | Shatter something frozen, such as a lock, sword or limb. | mp3, save:Con, dmg:4d8 cold
Winter Coat | Frost covers you. Anyone who hits you is chilled. | mp3, dmg:2d6 cold
Absolute Zero | Freeze everything in a 60 ft circle, even time, for a heartbeat. | mp6, 1/day, save:Con, dmg:10d6 cold
# Storm | Fast, noisy and everywhere at once | Nature | Lightning | Sky | Gales
Jolt | Shock a creature you can reach. It cannot react until its next turn. | atk:spell, dmg:1d8 lightning
Gust | Push everything in a 30 ft line back 15 ft. | mp1, save:Str
Chain Lightning | Lightning leaps between up to three targets within 60 ft. | mp3, save:Dex, dmg:4d8 lightning
Eye of the Storm | Call a storm for 1 minute. Each turn, drop a bolt on anyone beneath it. | mp5, save:Dex, dmg:5d10 lightning
Feather Wind | You and your party fall slowly and jump three times as far for 10 minutes. | mp2
Flight | You fly at double your speed for 10 minutes. | mp4
Whirlwind | Lift everyone in a 15 ft circle, then drop them. | mp3, save:Str, dmg:4d6 bludgeoning
Thunderclap | A boom knocks back and deafens everyone within 15 ft. | mp3, save:Con, dmg:3d8 thunder
Living Bolt | Turn into lightning and arrive anywhere you can see. | mp3, dmg:3d6 lightning
Cloud Step | Walk on air as though it were stairs. | mp3
Weather Eye | Call rain, fog, wind or sun over a whole town. | mp4, 1/day
Wall of Wind | Arrows, gas and small creatures cannot get past. | mp3
Vacuum | Pull the air from a 10 ft circle. No sound, no fire, no breath. | mp4, save:Con, dmg:3d8 cold
Heart of the Hurricane | Raise a hurricane that only spares your friends. | mp6, 1/day, save:Str, dmg:10d6 lightning
# Stone | Shape the ground under everyone's feet | Nature | Bulwark | Quake | Shaping
Pebble Shot | Fire a stone as hard as a sling. | atk:spell, dmg:1d8 bludgeoning
Shape Stone | Mold a 5 ft cube of rock or earth like clay. | mp1
Stone Skin | For 10 minutes, a creature you touch takes half damage from weapons. | mp3
Raise Wall | Pull a stone wall 40 ft long and 10 ft high out of the ground. | mp4
Tremor | Shake a 30 ft circle. Creatures in it are hurt and knocked prone. | mp3, save:Dex, dmg:3d8 bludgeoning
Swallow | Open the ground under a creature and close it again. | mp5, save:Str, dmg:6d8 bludgeoning
Tunnel | Open a 30 ft tunnel through earth or rock. | mp3
Stone Guardian | A statue wakes and stands guard for an hour. | mp4, dmg:2d10 bludgeoning
Rooted | Become as heavy as a hill. Nothing can move you, and you gain 15 temporary HP. | mp3, temp:15
Spikes | Stone spikes burst from the ground in a 20 ft line. | mp3, save:Dex, dmg:4d6 piercing
Quicksand | Turn the ground soft under everyone in a 20 ft circle. | mp3, save:Str
Ask the Stones | Walls and mountains tell you what they have seen. | mp2
Earth Glide | Walk through solid rock for 1 minute. | mp4
Move Mountains | Reshape the land for a mile around, given an hour. | mp6, 1/day
# Growth | Roots, vines and patient green things | Nature | Thicket | Orchard | Vines
Root | Restrain one medium or two small creatures within 30 ft. | mp1, save:Str
Vine | A vine you command grabs, swings, trips or carries. It can restrain a large creature. | mp2, save:Str, dmg:2d6 bludgeoning
Sap | Flood a 40 ft square. Small creatures are stuck and larger ones are slowed. | mp3, save:Str
Walking Tree | Wake a tree to fight for you for 1 minute. It can restrain huge creatures. | mp5, atk:spell, dmg:4d10 bludgeoning
Goodberry | Grow ten berries. Each heals a little and counts as a meal. | mp2, heal:1d4
Lifebloom | A flower heals everyone within 15 ft at the start of their turn for 1 minute. | mp4, heal:1d8
Thorn Cage | Trap a creature in thorns that hurt it when it moves. | mp3, save:Str, dmg:4d6 piercing
Grasping Forest | Trees reach out and hold everyone in a 40 ft circle. | mp5, save:Str, dmg:3d6 bludgeoning
Bark Armor | Your skin turns to bark. | mp2, temp:10
Poison Bloom | Flowers release a cloud that weakens whoever breathes it. | mp3, save:Con, dmg:4d6 poison
Tree Step | Walk into one tree and out of another, any distance away. | mp4
Seed Bomb | Throw a seed that explodes into thorns. | mp3, save:Dex, dmg:3d8 piercing
Green Bridge | Vines make you ladders, ropes and bridges. | mp2
Awaken the Forest | A whole forest gets up and fights for you. | mp6, 1/day, dmg:10d6 bludgeoning
# Moon | Healing, shields and quiet light | Medicine | Mending | Moonshield | Moonlight
Heal | Mend a creature within 30 ft. | mp1, heal:1d8
Moonlight | Cast soft light that shows hidden things and keeps undead away. |
Rejuvenate | Heal and split the total between any creatures you can see. | mp3, heal:4d8
Second Dawn | Bring back a creature that died within the last day. | mp6, 1/day, heal:2d8
Protect | Raise a dome 15 ft wide that absorbs 10 damage. | mp2
Patience | Release the healing you have been holding back, all at once. | mp3, 1/rest, heal:6d8
Moonbeam | A beam of cold light burns enemies and reveals shapeshifters. | mp3, save:Con, dmg:4d8 radiant
Soothing Tide | Heal everyone within 30 ft a little. | mp3, heal:2d8
Clean Slate | End every poison, curse and condition on one creature. | mp4
Silver Mirror | Bounce one spell back at whoever cast it. | mp4, 1/rest
Moon Ward | Anyone who attacks the creature you guard is hurt. | mp3, dmg:2d8 radiant
Dream Walk | Visit a sleeping person's dreams and speak with them. | mp3
Tidal Pull | Draw everyone in a 30 ft circle toward one point. | mp3, save:Str
Full Moon | For 1 minute, all your healing is doubled and the dark cannot touch your friends. | mp6, 1/day, heal:8d8
# Light | Burn away what hides in the dark | Religion | Dawn | Blessing | Smiting
Guiding Bolt | A streak of light. The next attack against the target has advantage. | atk:spell, dmg:1d8 radiant
Smite | When you hit with a weapon, add a burst of light. | mp2, dmg:2d8 radiant
Banish Undead | Undead and spirits within 30 ft flee you for 1 minute. | mp3, save:Wis, dmg:3d8 radiant
Sunburst | Blinding light fills a 30 ft circle. | mp5, save:Con, dmg:6d8 radiant
Bless | Three creatures add this to every attack and save for 1 minute. | mp2, dmg:1d4 bonus
Sanctuary | Nothing can harm a creature you choose until it attacks. Lasts 1 minute. | mp4, save:Wis
Blazing Smite | A heavier smite that also blinds for 1 round. | mp4, save:Con, dmg:5d8 radiant
Spear of Dawn | Throw a spear of sunlight that nothing can block. | mp4, atk:spell, dmg:6d6 radiant
Burning Truth | Nobody in your light can lie, hide or disappear. | mp3, save:Cha
Halo | You shine. Undead have disadvantage to attack you and your friends. | mp2
Guardian Angel | A spirit of light saves one creature from its next killing blow. | mp5, 1/day
Smite Wave | Your smite spreads to every enemy beside the target. | mp4, dmg:3d8 radiant
Holy Weapon | Your weapon glows for 10 minutes and adds light to every hit. | mp3, dmg:1d8 radiant
Second Sun | Turn night to day for a mile. Evil things burn. | mp6, 1/day, save:Con, dmg:10d6 radiant
# Shadow | Borrow power from the dark | Religion | Draining | Grave | Curses
Shadow Bolt | Launch a bolt of darkness up to 90 ft. | atk:spell, dmg:1d10 necrotic
Hex | Curse a creature. Your hits on it deal extra damage for 1 hour. | mp1, dmg:1d6 necrotic
Wither | Drain a creature. It has disadvantage on Strength and attacks for 1 minute. | mp3, save:Con, dmg:4d8 necrotic
Dark Bargain | Take 10 damage to recover 6 MP. | 2/day, gain:6, hurt:10
Speak with Dead | Ask a corpse three questions. | mp2
Raise Dead | A corpse rises and serves you until dawn. | mp4, 1/day, dmg:2d6 necrotic
Spreading Curse | When a creature you cursed falls, the curse jumps to another within 30 ft. |
Steal Strength | Take an enemy's power and add it to your next hit. | mp3, save:Con, dmg:3d8 necrotic
Night Falls | Drown a 40 ft circle in darkness only you can see through. | mp3
Bone Armor | Bones rise and wrap around you. | mp3, temp:15
Ghostly Hands | Hands of the dead reach up and hold your enemies. | mp3, save:Str, dmg:3d6 necrotic
Evil Eye | A cursed creature has disadvantage on everything for 1 round. | mp2, save:Wis
Doom | Mark a creature. In three rounds, all the pain comes at once. | mp5, save:Con, dmg:7d8 necrotic
Lord of Shadows | Your shadow stands up and fights at your side for 1 minute. | mp6, 1/day, atk:spell, dmg:8d8 necrotic
# Summoning | Call something else to do it | Arcana | Great Callings | Familiar | Spirits
Unseen Hand | A floating hand moves and carries small things within 30 ft. |
Summon Spirit | A small elemental fights beside you for 1 minute. | mp2, atk:spell, dmg:2d6 force
Greater Summons | Call something large. It lasts 1 minute and obeys you. | mp5, atk:spell, dmg:5d8 force
Open Gate | Link two places you have stood in. The door stays open for 1 minute. | mp6, 1/day
Small Companion | A little spirit animal scouts for you and shares its senses. | mp1
Swap Places | Trade places with your familiar, a summon or a willing ally within 60 ft. | mp2
Spirit Swarm | Three small spirits fight beside you for 1 minute. | mp4, atk:spell, dmg:6d6 force
Guardian Beast | Call a huge beast that protects one ally for 1 minute. | mp5, dmg:4d8 slashing
Dismiss | Send a summoned or ghostly creature back where it came from. | mp4, save:Cha
Two Bodies | See, speak and cast through your small companion. |
Pocket World | Your companion guards a hidden pocket that holds a wagon of goods. | mp1
Elemental Friend | Choose a fire, water, air or earth spirit for the job. | mp3, atk:spell, dmg:4d6 force
Spirit Shield | Spirits circle you and take hits in your place. | mp3, temp:15
Open the Door | Call something ancient. It grants one large favor. | mp6, 1/day
# Shapeshifting | Your body is a suggestion | Nature | Beast | Mimicry | Small Shapes
Claws | Grow claws for your unarmed strikes. They count as magical. | unarmed:1d6
Small Form | Turn into a cat, bird, rat or fish for up to 1 hour. | mp2
Beast Form | Turn into a wolf, bear or big cat for 10 minutes and gain 15 temporary HP. | mp3, temp:15, dmg:3d6 slashing
Monster Form | Turn into something huge for 1 minute and gain 40 temporary HP. | mp6, temp:40, 1/day, dmg:5d10 slashing
Borrowed Face | Look exactly like a person you have seen for 1 hour. | mp2
Adapt | Grow gills, wings, night eyes or a climbing grip for 1 hour. | mp3
Tiny Form | Become as small as an insect for 10 minutes. | mp3
Pounce | In beast form, leap on a target and knock it down. | mp2, save:Str, dmg:3d6 slashing
Thick Hide | Your skin stays tough in every shape. | +ac1
Many Hands | Grow an extra pair of arms for an hour. | mp3
Split Second Change | Change shape as a reaction to avoid a hit. | mp3, 2/rest
Swarm Form | Become a cloud of bats, bees or leaves. | mp4
Sharp Senses | Keep an animal's nose, ears or eyes in your own shape. | adv:Perception
Any Shape | Turn into any creature you have ever seen, for an hour. | mp6, 1/day, temp:50
# Mind | Change what they see and think | Arcana | Illusion | Dominion | Telepathy
Small Illusion | Create a small, silent image within 60 ft. |
Whisper | Speak in the mind of anyone you can see. They can answer. |
Mirror Images | Three copies of you appear. Attacks hit a copy first until all three are gone. | mp3
Living Nightmare | Show a creature its worst fear for 1 minute. | mp5, save:Wis, dmg:4d10 psychic
Sleep | Creatures in a 20 ft circle fall asleep for 1 minute or until hurt. | mp3, save:Wis
Obey | A creature obeys one short order that will not kill it. | mp4, save:Wis
Mind Link | Your whole party can talk silently at any distance for an hour. | mp3
Phantom Army | Dozens of soldiers seem to stand behind you. | mp4, save:Wis
Unmade Memory | Remove the last ten minutes from someone's memory. | mp4, 1/rest, save:Int
Nap Time | Put one creature to sleep with a touch. | mp1, save:Con
Puppet | Control a creature's body for 1 round. | mp5, save:Wis
Overhear Thoughts | Hear what someone is thinking right now. | mp2, save:Wis
Mind Spike | Stab at a mind. No armor can stop it. | mp3, save:Int, dmg:5d6 psychic
Dream Made Real | One thing you imagine becomes real for an hour. | mp6, 1/day
# Water | Patient, heavy and hard to hold | Nature | Tides | Deep Water | Currents
Splash | Throw a fist of water up to 60 ft. | atk:spell, dmg:1d8 water
Shape Water | Move, part, freeze or color a pool of water as you like. |
Wave | A wall of water knocks down everyone in a 20 ft line. | mp2, save:Str, dmg:3d6 water
Great Flood | Fill the whole room or street and sweep it clean. | mp5, save:Str, dmg:7d6 water
Water Breathing | Your party breathes water as easily as air until you rest. | mp2
Drown | Fill a creature's lungs with water from the inside. | mp4, save:Con, dmg:5d8 water
Healing Spring | Clean water rises from the ground and heals whoever drinks. | mp3, heal:4d6
Riptide | Pull every creature in a 20 ft circle to its center. | mp3, save:Str, dmg:3d8 water
Water Whip | A long whip of water that grabs what it hits. | mp2, atk:spell, dmg:3d8 water
Call from the Deep | A great tentacle rises from any water and holds on. | mp4, save:Str, dmg:4d8 bludgeoning
Pressure | A creature feels the weight of the whole ocean and cannot move. | mp3, save:Con, dmg:2d8 water
Bubble | A thick bubble around an ally soaks up the next hits. | mp2, temp:12
Become Water | Turn to water for 1 minute. Slip through any crack, and take half damage from weapons. | mp3
Rise of the Ocean | Once a day, bring the sea here, whatever is in it included. | mp6, 1/day, save:Str, dmg:10d6 water
# Sound | One note can break a wall | Performance | Shockwaves | Silence | Echoes
Pulse of Sound | Hit a creature within 60 ft with a clap of noise. | atk:spell, dmg:1d8 thunder
Throw Your Voice | Make any sound you know come from anywhere within 100 ft. |
Shatter | A shriek breaks glass, stone and bones in a 10 ft circle. | mp2, save:Con, dmg:3d8 thunder
Wall of Noise | A crashing wave of sound throws back everyone in a 30 ft cone. | mp4, save:Con, dmg:6d6 thunder
Hush Now | Nothing in a 20 ft circle makes a sound for ten minutes. | mp2
Steal a Voice | Take a creature's voice for 1 minute. It cannot speak or cast. | mp3, save:Con
Echo Map | Click your tongue and know the shape of everything within 100 ft. | mp1
Ringing Ears | A piercing note stuns a creature for 1 round. | mp3, save:Con, dmg:2d8 thunder
Resonance | Find the note that breaks one object or armor, and sing it. | mp3, save:Con, dmg:5d8 thunder
Swallow the Blast | When something explodes or roars, soak it up and take half damage. | mp2
Silent Steps | Your party makes no noise at all for an hour. | mp3
Say It Again | Repeat the last spell you cast at half strength. | mp2, dmg:3d6 thunder
Message on the Wind | Send your words to somebody you know, any distance away. | mp1
The Last Note | Once a day, sing the note that ends the song. | mp6, 1/day, save:Con, dmg:10d8 thunder
# Teleporting | Why walk? | Arcana | Blinking | Portals | Moving Things
Hop | Vanish and appear 10 ft away. | mp1
Fetch | Make a small object within 60 ft appear in your hand. |
Blink Strike | Appear beside a creature up to 30 ft away and hit it. | mp2, atk:spell, dmg:3d6 force
Everywhere at Once | Flash between up to six enemies and strike each one. | mp5, atk:spell, dmg:4d8 force
Two Doors | Open two linked doors within 100 ft of each other for 1 minute. | mp3
Far Door | Open a door to any place you know well. It stays open for one breath. | mp6, 1/day
Send Away | A creature vanishes and comes back at the end of its next turn. | mp3, save:Cha
Blink Out | When something would hit you, be somewhere else for a moment. | mp2
Leave Something Behind | Teleport 30 ft and leave a blast where you stood. | mp3, save:Dex, dmg:4d6 force
Trapdoor | Open a door under a creature and another high above. | mp4, save:Dex, dmg:6d6 bludgeoning
Arrows In, Arrows Out | A small door catches a shot and gives it back to whoever fired it. | mp2, save:Dex, dmg:2d10 piercing
Whole Party | Teleport everyone holding hands with you up to 100 ft. | mp4
Marked Coin | Always know where a marked object is, and call it back to you. |
Here, There and Home | Once a day, take your whole party anywhere in the world. | mp6, 1/day
# Gravity | Down is only a habit | Arcana | Falling Up | Light Feet | Heavy Air
Lift | The ground lets go of everyone in a 10 ft circle for a moment. | mp1, save:Str, dmg:1d6 force
Press Down | Everything in a 15 ft circle weighs five times as much. | mp3, save:Str, dmg:2d8 force
Hurl | Pick a creature up without touching it, and throw it. | mp3, save:Str, dmg:3d8 force
Ring of Stones | Stones leave the ground and circle you, and hit whoever comes near. | mp4, save:Dex, dmg:2d6 bludgeoning
Feather Step | You weigh as much as you want to. Mostly very little. |
Moon Walk | For a while you jump as if the ground had forgotten you. | mp3
Crush | One creature suddenly weighs as much as a house. | mp4, save:Con, dmg:6d8 force
Upside Down | For everyone around you the sky is now below. | mp5, save:Str, dmg:4d6 force
Falling Rocks | Three boulders fall, but sideways. | mp4, save:Dex, dmg:4d8 bludgeoning
Fall Forward | For a moment, ahead is down. You fall through whoever stands there. | mp3, save:Str, dmg:3d6 force
Second Step | Push off from nothing and jump again. |
Heavy Hand | Whoever is already held or slowed feels the full weight of your magic. | +hp2
Gravity Well | A point that everything falls towards, for 1 minute. | mp5, save:Str, dmg:3d6 force
Collapse | Once a day, fold a whole place into a single point, and let go. | mp6, 1/day, save:Str, dmg:12d8 force
# Time | A moment is longer than it looks | Arcana | Fast Forward | Slow Down | Looking Back
Spare Second | Take a moment nobody else has to look, think or step aside. | +init2
Rewind | Undo the last six seconds for one small object, and mend it. |
Haste | A creature moves twice as far and acts twice for 1 round. | mp3
Double Time | Take a whole extra turn, right now. | mp5, 1/rest
Slow | A creature moves at half speed and cannot react for 1 minute. | mp2, save:Wis
Freeze Frame | Stop one creature in time for 1 round. Nothing can hurt it or help it. | mp4, save:Wis
Take It Back | Roll again on something you just did. | mp3
Rush the Wound | A wound heals as fast as if weeks had gone by. | mp3, heal:4d8
Rust and Dust | Age a creature or an object by a hundred years for a heartbeat. | mp4, save:Con, dmg:5d8 time
Heavy Minutes | Everyone in a 20 ft circle moves as if through honey. | mp4, save:Wis
Long Rest, Short Night | Sleep eight hours in one. | mp2, 1/day
See What Was | Watch what happened in this place up to a year ago. | mp2
Return the Blow | Send a wound back to before it happened, and to whoever caused it. | mp4, save:Con, dmg:4d10 time
Stop the World | Once a day, stop time for everyone but you and take three turns. | mp6, 1/day

@ Weapons | wpn | 190 | Blades, bows, fists and shields
# Melee | Up close with steel | none | Great Weapons | Twin Blades | Swordplay
Common Weapons | You are trained with melee weapons up to d6. | melee:d6
Rare Weapons | You are trained with melee weapons up to d8, and better at blocking with them. | melee:d8, +ac1
Epic Weapons | You are trained with melee weapons up to d10. | melee:d10
Legendary Weapons | You are trained with every melee weapon, and can sweep two adjacent enemies in one swing. | melee:d12
Off Hand | Attack with a second light weapon as a bonus action. |
Blade Dance | Take an extra melee attack every turn. | +ac1
Disarming Strike | On a melee hit, knock the weapon from their hand. | 2/rest, save:Str
Giant Swing | Miss or not, your big swing hurts whoever it was aimed at. | dmg:1d6 slashing
Execution | Against a creature below half health, add a brutal blow. | 1/rest, dmg:4d10 slashing
Crossed Blades | Catch a weapon between yours. Its owner cannot attack this round. | 3/rest, save:Str
Flying Steel | Throw your second blade without losing a step. | atk:melee, dmg:2d6 piercing
Reach | Attack enemies 10 ft away with any melee weapon. |
Duelist | Alone against one enemy, you are much harder to hit. | +ac1
Blade Saint | For one minute every swing is an attack against everyone near you. | 1/day, atk:melee, dmg:6d8 slashing
# Ranged | Keep your distance | none | Long Shot | Quick Shot | Steady Aim
Common Range | You are trained with ranged weapons up to d6, with a reach of 30 ft. | ranged:d6
Rare Range | You are trained with ranged weapons up to d8, with a reach of 50 ft, and enemies beside you never spoil your aim. | ranged:d8
Epic Range | You are trained with ranged weapons up to d10, with a reach of 75 ft. | ranged:d10
Legendary Range | You are trained with every ranged weapon, reach 120 ft, and ignore cover. | ranged:d12
Rapid Fire | Take an extra ranged attack every turn. |
Arrow Storm | Hit every creature in a 20 ft circle. | 1/rest, save:Dex, dmg:5d8 piercing
Pinning Shot | On a hit, nail the target to the ground so it cannot move. | 2/rest, save:Str
Eagle Eye | Take one careful round to aim. Your next shot is a critical hit. | 1/rest
Through and Through | One shot hits everyone standing in a line. | 2/rest, save:Dex, dmg:3d10 piercing
Shoot on the Run | Move before and after every shot. |
Point Blank | Shoot someone beside you, and push them back 10 ft. | 3/rest, save:Str
Special Arrows | Carry fire, rope, whistle and smoke arrows, and swap freely. | dmg:1d6 fire
Called Shot | Hit exactly what you meant to: a hand, a rope, a button. | 2/rest
Impossible Shot | Hit any target you know exists, however far or hidden. | 1/day, dmg:8d10 piercing
# Unarmed | Your hands are enough | none | Flurry | Inner Force | Combos
Punch | Your fists count as real weapons. | unarmed:1d6
Combo | Strike with fists, knees and elbows, and push the target back 5 ft. | unarmed:2d4
Storm of Fists | A blur of blows. | unarmed:3d4
Hundred Hands | Your strikes land harder, and once per rest you can attack every creature within reach in one turn. | 1/rest, unarmed:3d6
Adept | On an unarmed hit, disarm the target or knock it prone. | save:Dex
Stunning Palm | On an unarmed hit, the target loses its next turn. | 2/rest, save:Con
Finisher | End a combo with a kick that sends them flying 15 ft. | 2/rest, save:Str, dmg:3d8 bludgeoning
Iron Palm | Break stone, wood and swords with your bare hands. |
Rush of Blows | Hit the same target four times in a heartbeat. | 2/rest, atk:unarmed, dmg:4d6 bludgeoning
Pressure Point | Numb an arm or leg for 1 minute. | 2/rest, save:Con
Breath of Fire | Turn your inner strength into flame. | 2/rest, save:Dex, dmg:4d6 fire
Counter Kick | When an enemy misses you, kick back. | atk:unarmed, dmg:1d8 bludgeoning
Drunken Steps | Sway and stumble. Nobody can guess your next move. | +ac1
Open Hand | One gentle touch. A moment later, everything it holds together comes apart. | 1/day, save:Con, dmg:10d8 force
# Shields | The best weapon has a flat side | none | Phalanx | Bashing | Guarding
Shield Training | You are trained with shields. | train:shield
Raise Shield | As a reaction, add 3 to your AC against one attack. | 3/rest
Cover Ally | Allies beside you add 2 to their AC while you hold a shield. |
Shield Wall | Hold your ground. Attacks from the front have disadvantage until you move. | +ac1
Bash | Hit with your shield as a bonus action. | save:Str, dmg:1d8 bludgeoning
Ricochet | Throw your shield at up to three targets. It comes back. | 2/rest, atk:melee, dmg:3d8 bludgeoning
Reflect | Block a spell aimed at you and send it back. | 1/rest
Tortoise | Your party huddles behind your shield. Area effects do half damage. | 1/rest
Stand Behind Me | Move up to 30 ft to block an attack on an ally. | 2/rest
Shield Charge | Run 20 ft behind your shield and flatten whoever is in the way. | 2/rest, save:Str, dmg:3d6 bludgeoning
Ringing Blow | A bash to the head stuns the target for 1 round. | 1/rest, save:Con
Set Your Feet | You cannot be pushed, pulled or knocked down while you hold a shield. |
Arrow Catcher | Ranged attacks have disadvantage against you. | +ac1
Wall of Legend | For 1 minute, nothing gets past your shield. | 1/day, +ac1
# Throwing | Everything is a weapon once | none | Trick Throws | Heavy Throws | Quick Hands
Good Arm | Throw anything you can lift in one hand up to 60 ft. | ranged:d6
Fan of Knives | Hit up to three targets at once. | 2/rest, save:Dex, dmg:3d4 piercing
Ricochet Throw | Bounce a throw around corners and behind cover. |
Boomerang | Whatever you throw comes back to your hand. |
Spear Thrower | Throw spears, axes and hammers with real weight. | ranged:d10
Impale | On a thrown hit, the weapon sticks and keeps hurting. | 2/rest, dmg:3d8 piercing
Hail of Blades | Empty your belt at everyone in a 20 ft cone. | 1/rest, save:Dex, dmg:6d4 piercing
Curve Ball | Throw around a person or a pillar to hit what is behind it. |
Trick Bounce | One throw hits two enemies. | 3/rest, atk:ranged, dmg:2d6 bludgeoning
Pin to the Wall | A heavy throw nails the target in place. | 2/rest, save:Str, dmg:2d8 piercing
Shield Breaker | Your throws smash shields and cover. |
Knife from Nowhere | You always have one more knife. |
Pocket Sand | Blind a target within 15 ft for 1 round. | 3/rest, save:Con
Never Misses | Throw one object that cannot miss, whatever is in the way. | 1/day, dmg:8d8 piercing
# Polearms | Keep them at the pointy end | none | Spear Dance | Hold the Line | Staff Fighting
Long Reach Training | You are trained with spears, staffs and other long weapons, and hit from 10 ft away. | melee:d10
Staff Spin | Hit with the other end of your weapon as a bonus action. | atk:melee, dmg:1d4 bludgeoning
Thrust and Step | Hit, then step back 5 ft without being struck. | atk:melee, dmg:1d10 piercing
Skewer | Run through two creatures standing in a line. | 2/rest, atk:melee, dmg:3d10 piercing
Brace | When something charges you, hit it first. | 3/rest, atk:melee, dmg:2d10 piercing
No Closer | A creature you hit as it approaches stops where it is. | save:Str
Sweep the Floor | Swing low and knock down everyone within 10 ft. | 2/rest, save:Dex, dmg:2d8 bludgeoning
Pole Vault | Leap 20 ft over anything and come down on your target. | 2/rest, atk:melee, dmg:3d8 piercing
Dragon's Tail | Spin your weapon in a full circle and cut everyone within reach. | 1/rest, atk:melee, dmg:4d8 slashing
Spear Wall | Allies beside you with long weapons may strike whenever you do. | 2/rest
Hook the Rider | Pull a creature off its mount, a ledge or a wall. | 2/rest, save:Str, dmg:2d8 slashing
Turning Staff | Spin your staff to knock arrows and spells aside. | dmg:1d10 blocked
Balance Point | While you hold a long weapon, you never fall and always land on your feet. | +ac1
Forest of Spears | Once a day, strike so fast that it looks like a hundred spears. | 1/day, atk:melee, dmg:10d8 piercing
# Improvising | A chair is a weapon if you believe | none | Heavy Furniture | Bar Fight | Close at Hand
Anything Works | Chairs, pans, fish and lamps hit as hard as real weapons in your hands. | melee:d8
Always Armed | You can find something to fight with anywhere, even in a cell. |
Chair Shot | Break something wooden over a creature. | 3/rest, atk:melee, dmg:2d8 bludgeoning
Flip the Table | Knock back everyone on the other side, then use the table as cover. | 2/rest, save:Dex, dmg:3d6 bludgeoning
Dirty Fighting | Kick, bite, spit and pull hair. The target loses its reaction. | save:Dex, dmg:1d6 bludgeoning
Headbutt | Not clever, but it works. Stun a creature for 1 round. | 1/rest, save:Con, dmg:2d8 bludgeoning
Pan Defense | Block a hit with whatever is in your hand. | 3/rest, dmg:2d8 blocked
Drop the Chandelier | Cut, kick or shoot something so that it falls on them. | 1/rest, save:Dex, dmg:5d8 bludgeoning
Swing a Friend | Use a willing ally as a weapon. You both hit. | 1/rest, atk:melee, dmg:4d8 bludgeoning
Everybody Fight | Start a brawl. Enemies hit each other for 1 round. | 1/rest, save:Wis
Roll with the Punches | The more it hurts, the more fun it gets. | 2/rest, temp:10
Broken Bottle | Smash whatever is closest. The pieces are a weapon too. | 3/rest, atk:melee, dmg:2d6 slashing
Use Their Own | Take the weapon out of a creature's hand and hit it with that. | 1/rest, save:Str, dmg:3d8 slashing
Armed with a Spoon | Once a day, win a fight with the least likely thing in the room. | 1/day, atk:melee, dmg:8d10 bludgeoning

@ Crafting | cra | 86 | Making, mending and inventing
# Smithing | Better gear from the same metal | Smithing | Weapons | Armor | Toolmaking
Repair | Fix any broken mundane object given ten minutes. |
Forge | Make any common weapon, armor or tool from raw materials. |
Sharpen | During a rest, hone one weapon. It adds this to every hit until your next rest. | dmg:1d4 slashing
Masterwork Blade | Craft a weapon with a +2 bonus, one at a time. | expert:Smithing
Reinforce | During a rest, give one creature's armor +1 AC until the next rest. |
Masterwork Plate | Craft armor that halves one damage type of your choice. | expert:Smithing
Perfect Tool | Make a tool built for one exact job. It cannot fail at it once. | 1/day
Balanced | Weapons you make or sharpen give their owner a better first strike. | +init2
Magic Metal | Work silver, star iron or dragonbone into any weapon. | dmg:1d8 force
Helmet Maker | Your party's helmets stop critical hits, once each per rest. | 1/rest
Light as Cloth | Rework heavy armor so that anyone can move in it. | 1/day
Traveling Forge | Work metal anywhere, with nothing but a campfire. |
Big Project | Build something large: a gate, a wagon, a siege engine. |
Legendary Work | Create one item that people will tell stories about. | 1/day, expert:Smithing
# Alchemy | Boil it and see | Alchemy | Remedies | Volatiles | Potions
Herbalist | Find and name useful plants, and brew simple potions from them. |
Healing Potion | Brew potions during a rest. Anyone can drink one. | 3/rest, heal:2d4+2
Elixir | Brew a drink that grants speed, strength or sharp senses for an hour. | 2/day
Panacea | Brew one dose that heals and cures any curse, poison or disease. | 1/day, heal:6d8
Firebomb | Throw a flask that bursts in a 10 ft circle. | 3/rest, save:Dex, dmg:3d6 fire
Acid Flask | Melt through armor, locks or flesh. The target loses 2 AC until it is repaired. | 2/rest, save:Dex, dmg:4d8 acid
Potent Brew | Brew one far stronger healing potion. | 1/rest, heal:4d8
Giant's Brew | The drinker doubles in size for 1 minute. | 1/rest, temp:15
Invisible Ink | Brew invisibility. It lasts 10 minutes or until the drinker attacks. | 1/day
Sticky Bomb | Glue everyone in a 10 ft circle to the floor. | 2/rest, save:Str
Lightning in a Bottle | Throw a storm. It jumps between three targets. | 1/rest, save:Dex, dmg:5d6 lightning
Double Batch | Your brews serve two people instead of one. |
Transmute | Turn one common material into another, like wood into stone. | 1/day
Philosopher's Flask | Brew one potion that can do whatever you need. | 1/day, expert:Alchemy
# Runes | Write magic into things | Arcana | Weapon Runes | Ward Runes | Spell Runes
Glowing Rune | Mark an object to glow, chime or warm up when you say so. |
Bind Rune | Store a blast of force in an object, or any spell you know. Anyone can release it once. | 1/day, save:Dex, dmg:3d8 force
Rune of Striking | Mark a weapon. It counts as magical and deals extra damage until your next rest. | 1/rest, dmg:1d6 force
Rune of Returning | A marked weapon flies back to its owner's hand from any distance. |
Alarm Rune | Mark a doorway or camp. You know at once when it is crossed. |
Warding Rune | Mark a creature. The next time it would drop to 0 HP, it stays at 1. | 1/day
Rune Trap | Leave a rune that bursts when stepped on. | 2/rest, save:Dex, dmg:4d8 force
Rune of Storms | A marked weapon can release a bolt of lightning. | 1/rest, save:Dex, dmg:5d6 lightning
Living Ink | Runes on your skin wake up and guard you. | +ac1
Seal | Close a door, a box or a mouth. Only you can open it. | 2/rest, save:Str
Circle of Safety | Draw a circle that monsters cannot cross for an hour. | 1/day, save:Cha
Rune of Memory | Store a sound, a picture or a message in a stone. |
Power Rune | Store strength in a rune and take it back to heal. If you use magic, recover 5 MP too. | 1/day, heal:3d8, gain:5
First Word | Write the oldest rune. For 1 minute, what you write becomes true. | 1/day
# Gadgets | It will probably work | Tinkering | Machines | Traps | Lockbreaking
Tinker | Build small devices such as lighters, music boxes and grappling hooks. |
Lockpicks | Open any ordinary lock without a roll, given a minute. |
Clockwork Helper | A cat-sized machine carries, watches and follows simple orders. |
Turret | Set up a machine that fires each round for 1 minute. | 1/rest, atk:ranged, dmg:2d8 piercing
Snare | Set a hidden trap that restrains whoever springs it. | 3/rest, save:Dex
Minefield | Bury charges in a 20 ft square. | 1/day, save:Dex, dmg:6d6 fire
Skeleton Gadget | Open any lock, even a magical one. | 1/day
Flying Machine | Your helper grows wings, and can carry you for a minute. | 1/rest
Upgrade | Give your helper armor, a blade or a lamp during a rest. | dmg:2d6 slashing
Net Launcher | Fire a net over a 15 ft square. | 2/rest, save:Dex
Flash Bomb | Blind everyone who is looking. | 2/rest, save:Con
Spyglass Kit | Look around corners, through keyholes and across valleys. |
Zip Line | Fire a line up to 100 ft and ride it. | 3/rest
Masterpiece | Finish the machine you have always dreamed of. It fights for one battle. | 1/day, atk:ranged, dmg:10d6 force
# Cooking | An army marches on its stomach | Survival | Feasts | Strange Dishes | Comfort Food
Camp Cook | Make a good meal from almost anything. Nobody in your party goes hungry. |
Hot Meal | Serve food during a rest. Everyone heals a little more. | 1/rest, heal:1d8
Hearty Feast | Feed your party before a hard day. Everyone gains 10 temporary HP. | 1/day, temp:10
Banquet | A meal so good that enemies will sit down and talk over it. | 1/day, save:Wis
Fire Pepper | One bite lets the eater breathe fire once. | 2/rest, save:Dex, dmg:3d6 fire
Monster Chef | Cook a monster to borrow one of its traits for an hour. | 1/day
Taste of Home | A favorite dish ends fear, sorrow and exhaustion. | 1/day
Second Helping | Everyone who eats your feast can reroll one die that day. | 1/day
Family Recipe | One dish that everybody loves, and tells the truth over. | 1/day, save:Wis
Jelly Bomb | Throw a dessert that is mostly sugar and danger. | 2/rest, save:Dex, dmg:3d6 acid
Mystery Stew | Nobody knows what it does until they eat it. Something wonderful happens. | 1/rest, temp:15
Soup for the Sick | A bowl of soup cures any poison or illness. | 1/rest
Trail Snacks | Hand out snacks that heal whenever they are eaten. | 3/rest, heal:1d8
Meal of a Lifetime | Your party eats like kings. Until they rest, everyone is healed and fearless. | 1/day, heal:6d8
# Tailoring | Dress for the adventure you want | Sleight of Hand | Magic Clothes | Costumes | Mending
Needle and Thread | Make or fix any clothes, bags, tents and sails. |
Patch It Up | Clothes and light armor you mend are as good as new, or better. |
Deep Pockets | Sew a pocket that holds as much as a wardrobe. |
Flying Carpet | Weave a carpet that carries four people for an hour. | 1/day
Dress the Part | Make an outfit that passes for any job, rank or country. | adv:Deception
Quick Change | Swap your whole outfit in one breath. |
Warm Socks | Whoever wears your clothes shrugs off heat, cold and rain. |
Cloak of Many Colors | Whoever wears it blends into any wall or forest. | adv:Stealth
Gloves for Every Job | Make gloves that climb, catch lightning or handle hot metal. | 1/rest
Seven League Boots | The wearer moves much faster until they rest. | +speed10
A Hundred Faces | Sew masks so good that your whole party can pass as other people. | 1/day
Living Thread | Thread that sews up a wound by itself. | 2/rest, heal:2d8
Silk Like Steel | Line your clothes with threads that turn a blade. | +ac1
Thread of Fate | Once a day, sew two things together that nothing in the world can part. | 1/day
# Painting | It looks so real because it is | Performance | Living Pictures | Painted Doors | Portraits
Quick Sketch | Draw anything you have seen in seconds, down to the last button. |
Good Likeness | Everyone who sees your portrait of a person will know them anywhere. |
Off the Page | A small painted animal comes alive and helps you for an hour. | 2/rest
Paint a Monster | Paint something terrible. It fights for you for 1 minute. | 1/day, atk:spell, dmg:4d10 slashing
Painted Window | Paint a window on a wall and look through to the other side. | 2/rest
Door on the Wall | Paint a door. It opens, once. | 1/rest
Speaking Portrait | A portrait you paint can talk, and remembers what it sees. | 1/rest
Splash of Color | Throw paint that blinds everyone in a 15 ft cone for 1 round. | 2/rest, save:Dex
Paint It Real | Paint a simple object, then pick it up and use it. It lasts until you rest. | 2/rest
Into the Picture | Step inside a painting and rest there in safety for an hour. | 1/day
False Wall | Paint a hallway, a pit or a wall that fools everyone who sees it. | 2/rest, save:Int
War Paint | Painted allies add this to every hit until they rest. | 1/day, dmg:1d6 bonus
Stolen Moment | Paint a memory, and anyone who looks can step into it. | 1/rest
The Great Work | Once a day, paint the world as it should be, and for an hour it is. | 1/day
`;

// For each ability in a path: the ability it follows, and its tier: the start, the
// three it opens, what those open, and the mastery. Every tier costs far more XP
// than the one before. Mastery follows no single ability. It opens once you know
// any MASTERY_NEEDS others in the path.
const FOLLOWS = [null, 0, 0, 2, 0, 4, 1, 2, 2, 4, 4, 1, 1, null];
const TIERS = [1, 2, 2, 3, 2, 3, 3, 3, 3, 3, 3, 3, 3, 4];
export const TIER_COSTS = [1, 4, 10, 25];
export const MASTERY_NEEDS = 6;

// Kinds of magic look like what they are, not like each other.
const HUES = { fire: 42, ice: 215, storm: 262, stone: 70, growth: 140, moon: 240, light: 92, shadow: 320, summoning: 185, shapeshifting: 115, mind: 345, water: 230, sound: 290, teleporting: 305, time: 78, gravity: 278 };

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Kinds of spells that other abilities build on: what to call one, and which count.
const cast = (a) => a.path.disc.key === 'mag' && (a.mp || a.atk === 'spell');
export const SPELLS = {
  spell: ['a spell', cast],
  harm: ['a spell that deals damage', (a) => cast(a) && a.dmg && a.dmgType !== 'bonus'],
  aimed: ['a spell that you roll to hit with', (a) => cast(a) && a.atk],
  resisted: ['a spell that a target can resist', (a) => cast(a) && a.save],
  area: ['a spell that covers an area', (a) => cast(a) && a.save && /circle|cone|\bline\b|square|within \d+ ft\b.*(everyone|all)|(everyone|enemies).*within/i.test(a.text)],
  single: ['a spell aimed at one creature', (a) => cast(a) && (a.atk || /^[^.]*\b(a|one) creature\b/i.test(a.text))],
};

function parseOptions(text) {
  const o = { bonus: {}, train: [], adv: [], expert: [] };
  for (const raw of text.split(',').map((s) => s.trim()).filter(Boolean)) {
    let m;
    if ((m = raw.match(/^mp(\d+)$/))) o.mp = +m[1];
    else if ((m = raw.match(/^(\d+)\/(rest|day)$/))) o.uses = { max: +m[1], per: m[2] };
    else if ((m = raw.match(/^\+(ac|hp|speed|init)(\d+)$/))) o.bonus[m[1]] = +m[2];
    else if ((m = raw.match(/^(atk|save):(\w+)$/))) o[m[1]] = m[2];
    else if ((m = raw.match(/^(gain|hurt|temp):(\d+)$/))) o[m[1]] = +m[2];
    else if ((m = raw.match(/^dmg:(\S+) (\w+)$/))) { o.dmg = m[1]; o.dmgType = m[2]; }
    else if ((m = raw.match(/^heal:(\S+)$/))) o.heal = m[1];
    else if ((m = raw.match(/^(melee|ranged|unarmed):(\S+)$/))) o[m[1]] = m[2];
    else if ((m = raw.match(/^(train|adv|expert):(.+)$/))) o[m[1]].push(m[2]);
    else if ((m = raw.match(/^req:(\w+)$/)) && SPELLS[m[1]]) o.req = m[1];
    else throw new Error(`Unknown trait option: ${raw}`);
  }
  return o;
}

export const DISCIPLINES = [];
export const PATHS = new Map();
export const ABILITIES = new Map();

for (const line of SOURCE.split('\n').map((l) => l.trim()).filter(Boolean)) {
  const parts = line.replace(/^[@#] /, '').split('|').map((s) => s.trim());
  if (line.startsWith('@')) {
    const [name, key, hue, about] = parts;
    DISCIPLINES.push({ name, key, hue: +hue, about, paths: [] });
  } else if (line.startsWith('#')) {
    const [name, about, skill, a, b, c] = parts;
    const disc = DISCIPLINES.at(-1);
    const path = { id: `${disc.key}.${slug(name)}`, hue: (disc.key === 'mag' && HUES[slug(name)]) || disc.hue, name, about, skill: skill === 'none' ? null : skill, disc, abilities: [], branches: [[c, 1, [6, 11, 12]], [a, 2, [3, 7, 8]], [b, 4, [5, 9, 10]]].map(([label, first, rest]) => ({ label, first, rest })) };
    disc.paths.push(path);
    PATHS.set(path.id, path);
  } else {
    const [name, text, options = ''] = parts;
    const path = DISCIPLINES.at(-1).paths.at(-1);
    const step = path.abilities.length;
    const needs = path.abilities[FOLLOWS[step]] || null;
    // Saved characters store these ids, so renaming an ability needs a migration.
    const ability = { id: `${path.id}.${slug(name)}`, name, text, step, tier: TIERS[step], cost: TIER_COSTS[TIERS[step] - 1], needs, mastery: step === 13, path, ...parseOptions(options) };
    path.abilities.push(ability);
    ABILITIES.set(ability.id, ability);
  }
}
