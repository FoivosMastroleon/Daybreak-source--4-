# Daybreak

A 2.5D RPG with a GTA-style story, set around Daybreak Square in Port Mercy, a worn-out American harbor city. TypeScript, three.js for the 3D view, no game engine.

## v9.3.0: a skateboard, a pool without water, jumping in fights, a house on the map

- **Riding: `src/board.ts` (new)**. `roll` turns what you hold into a speed (push, carve, brake, roll out; grass is `ROUGH`), `launch` is an ollie, `flip` a trick. `walk.ts` asks it instead of its own speed while `p.skate` is set, so bumping, borders, online and "separate areas" are the same as on foot. An ollie that would come down on something is a normal jump (`plan`)
- **The button, tricks, points, sound, hall and job: `src/skate.ts` (new)**. Key `board` (H), or the left stick held in (a click is still the snack). `landed` counts: a trick after a different one is worth more (`chain`), the same one again half. Flags that are mine: `skb` (I have one), `skBest`, `skTip`, `skN`, `skPaid`, `skDeck`. Shared: `sdk0` `sdk1` `skOpen` `skMet` `skLend` `skDrill` `skRun` `skHose` `skDone`. `skDrill` and `skRun` are things everybody does for himself (`activity`, `loose`)
- **The hall `baths`**: a map with `relief` (bowl and ramps). `src/relief.ts` (new) says how high the floor is, for people, camera and the board's slope. `src/r3d/skate3d.ts` (new): the board, how he stands on it, the floor, the lifeguard's chair, the duck. The two kids in there (`game.rollers`) are only a picture
- **Online**: friends get `sk` in the message about where I am (push, trick, board)
- **Jumping in fights: `brawl.ts`**. A fighter has `h` (what he stands on). `perch`, `airborne`, `onto`: up on everything you can stand on outside a fight, he lands in the middle and stays there, the edge holds him for 0.3 s. The others climb up or hit him from below
- **Home on the minimap: `homeAt`, `house` in `hud.ts`**
- **The card of the secret party: `party.ts`**. `CARD` = 1, 3, 5 stamps. A stamp is a won dance (`ptWins`, so old wins count), `gifts` hands out what's missing (`ptGift` = how many are out): after a win, on coming in, at the host. Every player has his own. `HOOKS.cardLine` is the row in the menu: never import `party.ts` in `pause.ts`, the maps would be built in another order and the red doors would be gone
- **What you win: `src/r3d/glow.ts` (new)**. Gear `glowsticks` (acc) and `sk_mirror` (skin), board colour 4. Mirror cloth, the lights on the ground (`shine`), the trail (`trail`): pictures added on top, never a real lamp. One of each is in `rehearse`, so there's no hitch. Ollie in the pool paints your board
- **Tests**: `gift93.py` (`solo`, `online`), `jump93.py`, `deep93.py`, `co93.py`. The tests don't listen to a controller that is plugged into the PC any more (it was steering them)

## v9.2.1: a main song

- **The song of the street: `songs.ts`**. `ground(g)` says what plays when no place, fight or moment asks for something: `MAIN` (`mainwalk`), or what `GROUND` has for that area (`rustworks`: `upopsifio`). It has a voice of its own (`base`), under the other one (`cur`): it steps back for everything `pick` returns, fades with the distance to a party or the Rastaman like your own list does, and goes on where it was. `BED` is how loud it is in each mood.
- **What plays** (`choice`) is `game` now until somebody chooses: the main song instead of your own list. `both`: your list in the streets, but the Rustworks keep theirs. Adding songs switches from `game` to `both` by itself (`mineToo`). Nothing was deleted from anybody's list.
- **Files**: `music/mainwalk.webm`, `music/upopsifio.webm`, Opus 128 kbit, -16 LUFS like the others. The page is 23.0 MB. Limit on the website: 25.
- **Tests**: `main92.py` (`solo`, `online`).

## v9.2.0: a city that bends, and a party worth climbing for

- **Things that change shape: `src/r3d/bend.ts` (new)**. The graphics card moves everything above the foot of a house, a tree, a bench, a lamp; the foot stays, so collisions and doors are right. Every corner knows where its thing stands (`aBend`: foot x, z, height, half width), written by `mark`, `markPlant` and `merge.ts` while an area is built. `xgBend` has one idea per trip: LSD whirls, MDMA leans over to you, DMT comes apart in slices, peyote opens like a flower, and the party (and ecstasy) dances. Strengths come from `TripPass` (`stepBend`), so they fade in and out with the picture. Sober it's one `if`. Things without `aBend` never bend: people, cars, anything with moving parts. It calms down while you stand on a roof.
- **For a new prop**: nothing to do, if it goes through `mergeSteps` or `mergeModel(obj, [], footOf(obj, true))`. Tall flat boxes need a cut every half unit or so (`Build.box` does it), or they bend like a plank.
- **The garden: `src/r3d/party3d.ts` (new)**. `ravefloor` (the floor, the specks of the mirror ball on the lawn, sparks, eight lamps), `mirrorball`, `drifthouse`. In `party.ts`: 30 dancers (`SPOT`), three who float (`HOVER`, `ptdz0` to `2`), sixteen beats each for himself and sixteen all together. The garden has a little LSD and ecstasy of its own (`tripAmts`, mood `party`).
- **Speed**: the city the same as 9.1.1, with and without drugs. The garden takes about 4 ms more than before (12 ms a picture on the RTX 3060), nearly all of it the people.
- **Tests**: `party91.py` gives the music a second to stop when you're home (it looked in the very moment you arrived). Known, by chance, in 9.1.1 too: `fly87.py` "still flying" and `co96.py` when nobody is on the street.

## v9.1.1: an easy tuner, better drug pictures, a "not today" that lasts, the square put right

- **Tuner**: `tune(g, stations)` in `outback.ts` is an old radio dial. The light is the station, the needle slows down and clicks in by itself, nothing drifts. Mast 1, 2, 3 (and aerial 1, 2, 3 of the radio) have one, two, three stations. State is still `W0` / `__tune`.
- **Drug pictures: `r3d/trips.ts`**. Every one rewritten except the three rooms of DMT (which lost the ghosts of the fences). Three rules: no milk (the dark stays dark), no scribbles (a pattern is carved into what's there, not drawn on top), one idea each. Patterns use `S`, a sheet without a seam, and no longer the slope of the surface, so a hedge isn't noise. `silk` + `fold` = the kaleidoscope, `cell` = threads and veins, `pool5` = light in honey, `pal` = the four colours.
- **Rematches: `rematch` in `game.ts`**. "Not today" used to add one day to the day of the last fight, so after a week he asked again at once. Now it counts from today, and `no` in `save.flags.rematch[flag]` keeps him from coming to you until you talk to him. Shared online.
- **The square: `widen.ts`**. When a street took a line of pavement, every piece of a hedge looked for a place by itself: the row ended up across the entrance. `back()` moves a row (hedge, fence) one step together with what stands behind it. `settle()`, last of all, takes people out of hedges, parked cars and the traffic, and `offRoad` sends story people to the same place.
- **No crickets** in `ambient.ts`.
- **Tests**: `fix911.py` (`solo`, `online`). `co21.py` and `surp91.py` failed by chance (9.1.0 too): they wait now until a passer-by has gone and everybody is on his feet, start a scene again that gave up by itself, play the groom on the square, and the host keeps his hands off the dog. Known: on the avenue, with you in the road, the groom gives up now and then.

## v9.1.0: the secret party, pirate radio, street surprises, vibration, street sounds

- **Follow the Bass: `src/party.ts` (new)**. Nine red doors (`SPOTS`), all far from the Echo Cave, one of them open on some nights (`nightOf`, `isNight`: everybody counts the same one from the day). 21:00 to 5:00, from chapter 2. No mark on the map. `psy.held` (`songs.ts`) is the bass outside, muffled, louder when you're close. Behind the door: the map `garden`, built with the island of `otherside.ts` and props from the cave. Dance against somebody (`dance(g, round, vs)` in `trance.ts`), cake, a raid some time after you win. Shared flags `ptRaid`, `ptOver`, `ptLate`, `ptBeen`; personal ones (`ptWon`, `ptAte`, ...) are in `PERSONAL_FLAGS`.
- **Pirate Radio: `src/radio.ts` (new)**. Job `radio` ("Dead Air"): three aerials (the wave game `tune` of `outback.ts`, through `activity` and `together`), the desk on the roof of the police station, the Bureau. After that `rdSong` is what the city hears and `air(g)` what it does: `calm`, `dance`, `fight`, `drive`. How close the Bureau is, `heat(g)`, every PC counts for itself from `rdT` and `rdH`. At 1: `rdFound`, somebody has to fight at the ladder, otherwise `rdOff` until tomorrow.
- **Things on a roof**: an object with `up` (a height) stands on the roof of its building: `world.ts` makes it solid up there, `world3d.ts` lifts it, `roofItems` keeps the place free, `HOOKS.roofAct` is its button.
- **Street surprises: `src/surprises.ts` (new)**. `KINDS`: thief, dog, tourist, drunk, drivers, groom. One every two to four minutes, on foot, when it's calm. The PC that runs the street runs the scene; the shared flag `evR` says how far it is. Nobody is paid twice (`DONE`).
- **Vibration: `src/rumble.ts` (new)**. Once a frame it looks at what happens and turns it into the two motors. `thump(strong, weak, sec)` for anything else. Key `daybreak-rumble`.
- **Street sounds: `src/ambient.ts` (new)**. Three loops (wind, sea, crickets) and a bird, gull or owl now and then, all made on the spot. Nothing was added to the file.
- **Speed**: the same as 9.0.6 (`perf90.py`, `hitch90.py`, and 200 frames in the street with every song).
- **Commands**: `party`, `surprise thief`, `radio losing`.
- **Tests**: `party91.py`, `radio91.py`, `surp91.py`, `feel91.py`.

## v9.0.6: every drug its own picture, MDMA and ecstasy, the city in one piece or in parts

- **One pass for all of it: `src/r3d/trips.ts` (new)**. `TripPass` replaces the old trip shader in `r3d/index.ts`. `game.tripAmts()` says how strong each one is (`KEYS`). Patterns are counted from the street (depth to position), so they lie still when you walk. Trails: the street a moment ago, moved along with the camera; the difference is what moved. On the lightest style there is no depth: patterns on the ground only, no trails. Made ready at the start (`warm`).
- **MDMA and ecstasy**: `mdma` and `ecstasy` in `ITEMS`, `drugT.mdma` and `drugT.xtc`, keys `md` and `xt`. MDMA: nobody starts a fight, 30% less damage, other names (`LOVE_NAMES`). Ecstasy: 1.35x running, faster hits, healing while you move. Both end in a short comedown.
- **Where**: new one-time finds at the END of the lists in `STASH` (`roofs.ts`; old saves count from the front), in `ROOF_POOL`, and Glowstick Ray in the Echo Cave (`cavedeal` in `trance.ts`).
- **City map, in one piece or in parts** (Settings > Gameplay, `daybreak-city` on this PC). `settle`, `apart()` and `gate()` in `near.ts`: in parts, `near` stays empty and every border is a door again, with `useWarp` and `driveWarp` as before 9.0. `gate` makes a door out of every edge tile that has room on the other side. What you see past the edge is `behind()` in `r3d/index.ts`. It never changes in a fight.
- **Online**: everybody his own choice. `ap` in the position message says "I come through doors", so a passenger follows him with the same black in between. A car that goes through a door is taken away for the others at once (`went`, `vdel`).
- **Tests**: `co98.py` (two players with different settings), `apart96.py` (every border, on foot and by car), `cavedeal96.py`, pictures with `drug96.py`.

## v9.0.5: pants, a helmet that is only a helmet, hat and backpack together

- **Cause**: the racing helmet had the slot of a jacket, and hats, chains and the backpack all shared `acc`. New slots: `head`, `pants`, `back` (`SLOTS` in `data.ts`; every menu reads that list). `dress()` puts each piece where `GEAR[id].slot` says, so nothing knows about anything else.
- **Old saves**: `tidyGear` (`data.ts`), called in `migrate()` and for every player of an old campaign (`fitGear` in `net/lobby.ts`). An item in the wrong slot moves, the upgrade of `acc` goes along, and if the place is taken it goes into the bag.
- **Pants and shorts**: `LEGS` in `r3d/chars.ts` says how wide, which colour and what's on them (pockets, stripes, rips, pads, prints). Shorts are a bare leg plus `shortLeg`. They beat the trousers of the outfit; waders and skins beat them.
- **Helmet**: a shell with an opening and a visor you can look through. Face, glasses, mask and long hair stay.
- **Online**: three more fields at the end of the clothes in the position message (`dress()` in `coop.ts`).
- **Tests**: `co97.py` (`solo`, `net`).

## v9.0.4: special weapons on the street, eating anywhere, a calmer trip

- **Special weapons outside a fight: `src/streetarts.ts` (new)**. `Air` is a `Brawl` without a fight: it hangs over the street, so the tricks are the same code (`release`, `smoke`, `updateProj`). What it hits is told to the street by `hitPerson` and `things` (`punch.ts`), like a punch; blotters and smoke put somebody in a daze (`daze`, `sober`). Kids, dogs and people of the story are left alone. The button (`artPick`) and the two icons (`artHud`) are shared by fight and street (`arts.ts`).
- **One waiting time**: `game.artCd`, and the fighter in a fight uses the same list. What still flies when a fight starts goes on in there (`intoFight`).
- **Online**: the cast is in the position message (`ct`), each friend's PC plays the picture (`S.pals`), only the PC of whoever threw it looks who's hit. A guest tells the host with `hit` (`w: 1` = from further away) and `daze` (in `LOCAL`).
- **Eating**: `snack()` on the street (V, or a click on the left stick). One picker for street and fight (`snackFor`) and one amount for bag, street, fight and a friend's fighter (`biteOf`, with the chef bonus). In a fight Y feeds you first when you're hurt (`hungry`), then it calls the crew. Food leaves the bag at the moment it heals, not when the message is closed. The hand goes to the mouth and the number is over the head, for friends too (`sm`).
- **DMT**: the door gives 3 the first time and 2 a day after that; the drain dealer sells it once you know the door, the Mad Hippy after his job. The trip is new (`r3d/index.ts`, `dm`, `dp` = how far, `ds` = which room first): a mandala, a dark hall of lattice with gold points, a garden of silk, melting into each other. No white flash, no shake, nothing pulses: the brightness of the whole picture never moves more than about 3 of 255 in a tenth of a second. Five visitors instead of seven, slow ones.
- **Tests**: `co96.py` (`solo`, `net`).

## v9.0.3: online: missions are done by everybody

What you DO in a mission used to be done by whoever got there first, and then it was gone for the others. Now everybody who is connected does his part.

- **`src/together.ts` (new)**: `activity({...})` says what there is to do (what the others read, how it goes, where, `play` = one's own copy, `done` / `finish` = the step of the story). `together(g, id)` plays it. Alone it just plays. Online the friends are asked ("I'm coming / Not now"), brought to the spot, and everybody plays at the same time. A small list shows how far each of them is.
- **When it counts**: what somebody has done is his own flag (`did_...`, personal). The host takes the step (`settle`) as soon as everybody who is connected has done it, so two who finish at the same moment can't wait for each other, and a new host simply goes on. Each part is a checkpoint (`coop.persist()`): a scene is otherwise only saved when it's over.
- **Nobody gets stuck**: whoever leaves the game, or hasn't touched a button for two minutes, isn't waited for. Say no and you're asked again after 40 seconds; the one who waits can go, his part stays done. A step can always be done later, alone.
- **Used by**: Juniper's three stones, the three rounds of dancing for the Mad Hippy, the three masts at Signal Flats. The dwarfs' fires are `loose`: nobody is called, each fire takes a flame from everybody on the island (`mark`).
- **Choices**: `later(g, fn)` is a scene only for me, once my hands are free. The animals and the forge ask everybody at the moment the job is done (before: a hint now and then), and so do the special weapons (`HOOKS.handed`). Somebody who isn't online when a special weapon is handed out finds it in his bag.
- Friends see each other hold a pose, wobble included. The animal that visits you is only yours (`only`).
- Left as it was: finding things, turning valves, driving, races and fights. One does it and it counts for all, and everybody can help in a fight.
- **Tests**: `co95.py` (two and three players, no, later, leaving, away, a bad line, the host gone in the middle). `co91.py` calls the friend over for the masts.

## v9.0.2: online: the best host, one clock, everybody his own shapes

- **Who hosts** (`net/line.ts`, `net/session.ts` rule 5): everybody pings everybody on the fast channel. `Ear` keeps delay, jitter, loss and broken lines of one friend, `Lines.cost` makes one number of it (lower is better; only what somebody SENDS counts for him). For 2 to 9 s (nearly always under 4) before the first vote they tell each other who they think is best (`net` message, `best`), nobody asks before all name the same one; no agreement in time = the order of the campaign. Two friends who only reach each other through the third one at first aren't judged by that way round (`detour`, 6 s at most). The newest save still wins the vote: then that one hosts for a moment and hands over. `weigh`: a host who is clearly worse for 15 s hands over, not within 90 s, and only when nobody is in the middle of anything (`mayMove`, `calm` in `coop.ts`). `PROTO` is 2. The log has a line `connections (0 is perfect)`.
- **One clock** (`time_` in `net/coop.ts`, `pass` in `game.ts`): only the host's clock runs, on real seconds, also while he watches a film. Guests work out what it says right now, never backwards. A script that adds time (bed, bus, sofa) is noticed there; a guest asks the host (`time` with `to`, so two who sleep till ten don't sleep twice), everybody hears `later`. Ten times as fast on a bench only when everybody sits.
- **Talks**: nobody's camera is moved by a friend's scene any more (`watching` is gone), the box with the words stays. Whoever talks plays the hands of the people in his scene (`cast`, `entRow`), the host passes it on (`lent`). `stage.ts` keeps who spoke last in a friend's scene apart (`theirs`). The film a mission starts with is only for whoever started it, the others get the title.
- **Shapes** (`forms.ts`, `mountain.ts`): choosing is a personal menu, it needs no turn. What a quest owes somebody is worked out from what is done and what he knows (`owedJuniper`, `owedForge`, `HOOKS.owedForm`), so nobody misses it (also old saves) and nobody gets it twice. In a shared fight the change goes to whoever runs it (`ft` in `net/fight.ts`, `HOOKS.beast`).
- **Rewards**: `game.giveAll({ item: n })` for what a story hands out. Finds, shopping and fishing stay personal.
- **Big Gus** (`giorgaras.ts`) is in `HOOKS.own`: a bar, a call and a stash for each player. `onArrest` runs online too. `wheels` in `story3.ts` = the race's start line, the mom's Fiat, the drive away from the raid: for whoever drives.
- Tests: `co94.py` (parts: host three clock talk shapes fight gus pad), eight new ones in `session.test.ts` with a line of its own for every pair (`line` in `sim.ts`).

## v9.0.1: the city closes up, honest collisions, no stops at a new area

- **Pinewood Ridge** has 11 more rows on top (`northWoods` in `otherside.ts`, `NORTH` and `fitNorth` in `net/campaign.ts`), so it meets Signal Flats. Saves from before are moved down once (`wide: 2` in the save, `migrate()`); an older friend's street too. Flying: `flight.ts` stops at the edge of the city, not of an area.
- **Cars** (`traffic.ts`): they appear and disappear out of sight (`Traffic.inView`) at the end of a lane, never in a wall; `Traffic.over` hands one to the next area on the right lane; one that can't go on finds its way back to the road; going round somebody it looks whether the other lane goes on. Police (`law.ts`, `spawnPatrol`) prefer a place you can't see too.
- **Fights** (`brawl.ts`): they can cross a border, the areas next door stay awake (`nearTick` runs in a fight). Enemies turn back `LEASH` = 18 tiles from where it began. Getting out of a car takes the nearest free spot on your side of a wall (`spot` in `game.ts`).
- **Shapes** (`shapes.ts` `FOOT`, `world.ts` `buildShapes`): the footprints were compared with the models. New or better: rocks, boulders, beanbag, tables, racks, the cave's mouth, pool, booth, tents, the big dish, mesas. A thing bigger than its tile closes the tiles it really covers. People and players use the same ones. `seat.ts` `sink()` = how deep you sit.
- **Getting an area ready** (`r3d/index.ts` `syncNear`): `sites` (every site keeps its progress), then `prep`: `warm` asks for the shaders, `ground` sends the ground picture in pieces of 8 x 4 tiles (only the painted ones, `painted` in `world3d.ts`), other pictures up to 0.4 million dots a frame. An area is `cold` (not drawn) until that's done; `hurry` finishes it if you're there first. Shaders are kept for good (`hold`). `rehearse` makes one of each kind of car and person at the start. The ground canvas sits in ordinary memory (`mkCanvas(..., true)`): six times faster to send. `World.paint()` makes it when the area is built in 3D, `letGo` throws it away once the card has it.
- `groundInfoSteps`, `mergeSteps`, `buildGrass` are generators now.
- Measured on an RTX 3060, first visit, across the city: longest wait between two pictures 750 ms before, 67 ms now; none over 100 ms, before 22. Memory is the same as in 9.0.
- Tests: `seam2.py`, `coll.py`, `co90.py`.

## v9.0: one city

- **`src/near.ts`** makes the outdoor areas one city. Every area keeps its own map and its own coordinates (story, saves and the net code count on them); the ones within 24 tiles are awake (people, traffic, schedule, police) and drawn at an offset, the ones within 46 are being built, a few milliseconds a frame. Over a border `cross()` only changes the numbers: camera, bodies, cars, effects are shifted by the distance between the two corners. `asIf(g, n, f)` runs code as if we were in a neighbouring area. A warp with `seam` is an open street, not a door.
- **Streets**: `widen.ts` and `park.ts`. The network is laid over the whole city, so lanes line up from area to area (`Traffic.over` hands a car to the next area). `m.past(x, y)` = the tile beyond the edge.
- **Drawing**: `r3d/index.ts` `syncNear`, `cross`, `views`; `raiseWorld3D` is a generator; `rim.ts` = hills, red rock and houses round the whole city.
- **`src/outback.ts`** + `r3d/outback3d.ts`, `r3d/bank.ts`: Lake Placebo and Signal Flats, both jobs, the door on the island (DMT) and the dead satellite (Starcaller). Finds are personal (`doorN`, `doorDay`, `satGot`), jobs are shared.
- **Online** (`net/coop.ts`): what a PC knows of an area sits on its world (`Street`). The host runs his area and the ones awake around him and says which (`R` in `p`); a guest runs all others. `offer`/`take_` hand a street over as it is, `toReal` turns pictures into people, `mv`/`vmove` move a car or a cop from one area to another. A friend's track is in tiles of the whole city. Messages about an area carry `A` and are heard there (`LOCAL`).
- Tests: `play90.py` (both jobs and finds), `seam1.py`, `seam2.py` (every border on foot and by car), `co90.py` (two players over borders), `co91.py` (jobs online), `co92.py` (three players, the host leaves), `perf90.py`, `hitch90.py`, `mem90.py`.

## v8.11: the Echo Cave, rebuilt

- **`src/r3d/grotto.ts`** has the room: `grottoWalls` (rock columns, crystals, threads of light, plants: all instanced, coloured by `zone()`, which gives every direction its own rock, crystal and lamp colour), `grottoFloor` (slabs, glowing cracks, puddles; the dance wheel is as it was), `grottoDress` (arch, banners, garlands, moving heads, fireflies) and `grottoProp` (pool, booth, speaker towers, tent, tea stall, geode, orrery...). `cave.ts` keeps what belongs to the dance.
- **Light**: a lamp can have `hex`, `k` and `pulse` (index.ts, `lights`); the nearest eight are real lights and fade in and out. Everything that glows on the beat is in `PULSE`.
- The music's layers (0 to 4) drive it all: the cave starts calm and lights up round by round. RING and the crowd's places stay free of furniture (`trance.ts`).
- grotto.ts and wild.ts import each other: nothing from wild.ts may be used while the file loads.
- Test: `cave90.py`; pictures `cave1.py`, `cave2.py`.

## v8.10: the cloak on the mountain

- **`src/r3d/cloak.ts`**: our own design (navy, a sunrise over peaks and a wayfinder's star in silver thread, bronze hem; dark plates with ember seams; rogue's hood). The cloak is a 9 x 13 net of points (Verlet, 60 steps a second, collides with body, legs, arms and ground) under a smooth skin of 29 x 39. It feels only part of the wearer's own movement, so it trails and doesn't whip. `tick` runs after all the bones are posed (`R3D.draw`), `still` settles it for portraits and the try-on picture.
- **Gear**: new slot `cloak` (`nightcloak`, over any clothes) and the skin `sk_ember` (armor, hood, cloak). No numbers, not for sale. Only looks with `cast` (players) go through it, so nobody else can wear it. Online the slot is the tenth field of the look text.
- **Where**: `nightpost` in the far north-west corner of `mountain`. `nightGot` is a personal flag: each player takes his own, the post is empty only for him.
- Tests: `cloak90.py` (walks there with the buttons and takes it), `cloak3.py`, `cloak5.py` (film strips: moving, bike, flying, bench, fight), online `co36.py`.

## v8.9.1: settings on the title screen

- `titleMenu` has SETTINGS: the pause menu with only Settings and Controls (`PauseView.title0`, `tabs`). A new picture style restarts from here without saving, so the save on the PC isn't touched.
- The title moves up when the menu has five rows; the button hint and the note about your songs sit bottom right. Test: `title90.py`.

## v8.9: online, everybody's in on it; hitting things in the street

- **Where am I?** `save.map` is part of the shared save, and the host's own area overwrote it at the guests' PCs every time he travelled. `Coop.mine()` and `load()` now keep each player's own. (That's what broke the bus list and the way back.)
- **Turns**: only scenes take the story's turn. Walking to another area, the bus, flying across, getting in a car and carjacking are `free`. What the story has waiting in a place (`onEnter`) goes through `Game.entered()`: online it waits until nobody else is in a scene (`Coop.enterSoon`), without telling them to hurry.
- **Scenes for everybody**: `tellScene` sends what's in the box (line, page, answers, the one you're on) every time it changes, `ui.mirror` draws it at the others, `watching` takes their camera there while they stand still. Small talk with passers-by stays a subtitle. The mission films (`missions.ts`) are passed on too (`introToo`).
- **Missions**: a `job_*` that becomes active is tracked by everybody (`watch`), a new objective takes everybody back to the story, and a friend's moving target (race, tail, chase) is everybody's arrow (`palTarget`). `noStoryGuide` belongs to the story, so it's shared.
- **Street**: `punch.ts` swings the weapon you carry (reach and speed from `WEAPONS`), `kick` is the flying kick. Friends see both (`ar`, `kk` in the position message).
- **Seats** (`seat.ts`): whoever sits keeps his place, whoever comes takes the free one; the side is in the position message.
- **Moving props**: the street is frozen once it's built (since 8.5), so props have to say that they move. `lively()` in `r3d/wild.ts` now does it for all of them.
- Tests: `hit89.py`, `swing89.py`; online `co35.py`.

## v8.8: the game has its own music

- **The songs** are by Data Structures ("Losing Control" features Keeva), used with permission. `music/*.webm` (Opus, all at -16 LUFS, quiet openings lifted a little) go into the page as text (`build.mjs`), so the game stays one file and works offline.
- **`src/songs.ts`**: `SONGS` (tempo, where each loop goes back to and from), `score.pick` (which song belongs here: cave > moon / other world > street fight > first meeting with the Mad Hippy > the mountain's mouth > near Rastaman), `Voice` (one song playing; the next time round is scheduled to the sample and the old echo rings over it), fades, dips under talk. Songs are unpacked when they may be needed soon; at most three stay in memory.
- **A new song**: put `name.webm` in `music/`, add a line to `SONGS`, and a line to `pick`.
- **Your own list** (`audio.ts`) steps back while a song from the game plays and goes on where it was. `choice()` = both / game / mine. The cave always plays its song, because the dance goes by it.
- **The dance**: `psy.beat` counts along with "Losing Control" (140 beats a minute). The old sequencer is only there if the song can't be played.
- **Online** the position message carries `mu` (song and position). Somebody who arrives starts where his friend is; two who arrive together: the guest moves over to the host's bar.
- **One way out for all sound**: `music.bus()`, with a limiter.
- Tests: `song88.py places | scenes | joins | grid | mix` (in real time, it listens to the output); online `co34.py`.

## v8.7: the sky has no borders, and menus that tell the truth

- **Flying over the edge** (`flight.ts`): `skyExit` (which area lies beyond this side), `across` (the same way through as on foot, `Game.warp`), and `HOOKS.arrived`, called at the end of `loadMap`, puts him back in the air. Online the position message carries `f` (pose, moving, fast, landing), drawn from `flyN` in `r3d/index.ts`.
- **Tracking** has one door: `Game.track` / `toggleTrack`. `trackOff` means "follow nothing, I said so"; `noStoryGuide` still means "this objective has no place on the map". A place can belong to a job (`wp.job`, `wp.giver`).
- **`src/stories.ts`**: the 31 missions of the story and their flags, read only. The Jobs menu is built from it and from `HOOKS.jobsList`.
- **Where people are** (`schedule.ts`): `nowOf` is the one answer for the street and for the menu, with time on the road between areas (`TRIP`). `nowLine` looks at the person himself when he is in your area. `whereabouts` in `people.ts` adds your crew and people without a plan.
- **`gearCat` / `GEAR_CATS`** in `data.ts`: only a heading. Slots, saves and what goes over the network are unchanged.
- **Lists that scroll**: `PauseView.list(..., bottom)`. The wheel is turned into up and down in `main.ts`.
- **Restart** (`screen.ts`): `reopen` and `comeBack`. A browser loads the page again; the Windows program has a `restart` command from 8.7; an older program blocks page loads, so there the game saves, closes, and goes on at the same spot when it is opened again.
- **`openWater`** in `r3d/water3d.ts`: one tileable picture of waves (slope, height, a net of light), made once, with mipmaps; the distance to the shore as a small texture; the light and the hour come from `index.ts`. Over water the blur at the bottom of the picture is weaker.
- Tests: `fly87.py`, `who87.py` (everybody, every hour), `menu87.py`, `water87.py <tag>`, `film87.py`, `app87.py` (the restart in the real program, new and old); online `co33.py`.

## v8.6: fights that fight back, and a crew that listens

- **`src/combat.ts`** holds the balance, in one place: how each type fights (`TYPE`, `OWN`), courage by level (`grit`), how much gear counts (`edge`, `armor`, `tuneFor`), health (`BODY_HP`, `BOSS_HP`), the most one blow can take (`MOST`), growth per player and per called crew member (`TOUGH`, `TOUGH_BOSS`, `CREW_ADDS`), Settings > Fights (`hardness`).
- **`src/brawl.ts`**: new state `guard` (`blocked`), `react` (one look at each punch: block, slip or nothing), `slip`, `angry` (boss rounds and "ENOUGH!"), `mercy` (a moment of safety after three quick hits), `mark` (whom he goes for when there are several of us), strings of hits, `tired` (open after a miss or a big one). A dodge cancels a swing except in the instant it lands.
- **Health with more people** is always `weigh()`: it keeps the share of health and is worked out only by the PC that owns the fight.
- **Crew**: `crew`, `waiting()`, `canCall()`, `orders()`, `bringIn()`, `sendHome()`. Somebody who is here can't be called again, by construction. At most `Brawl.ALL` at once. `Game.walker()` is who walks with you, `walkWith()`, `letGoOf()`, `crewMax()`. Saves from before keep the second in the list until you choose.
- **Online**: message `fc` (call / home) from a friend to the owner; `by` and `key` in the intro say whose crew member it is; his health goes back to his own save.
- Removed: "A LOCAL JUMPS IN TO HELP" (rank 5 used to create a fighter in every fight).
- Tests: `fair86.py [reps] [skill] [case]` a stand-in plays fights with real buttons and prints how they went; `crew86.py`; online `co31.py` (two players and their crews), `co32.py` (three against a boss).

## v8.5: ready for release, pictures and speed

- **`src/r3d/fuse.ts`**: a finished character (45 to 80 meshes) becomes 7 to 12 skinned meshes, one per kind of stuff; colour and roughness travel in the corners. One more mesh on `SHADOW_LAYER` does nothing but cast the shadow. Joints, lids and lips are still groups, so `anim.ts` is unchanged. `raw: 1` on a look keeps the pieces apart (the statue needs it).
- **`src/r3d/pace.ts`**: asks the card how long a picture took (`EXT_disjoint_timer_query_webgl2`; without it, the time between pictures) and walks a ladder of six steps down and up again. Also the speed readout, and one line per area in the log.
- **No waiting for the card**: the living avatar is read back through a pixel buffer and a fence (`fetch` / `fetched` in `r3d/index.ts`).
- **Who is drawn**: people well outside the picture are put away (`draw()`); at most one new unseen person is built per frame; spare models are capped at 56 (`spare`).
- **Depth materials** are split by kind of mesh (`shadowKind`), so three doesn't look up a shader at every change.
- **`src/r3d/rooms.ts`**: panelled walls and what hangs on them (`PLAN` per room). Nothing in it is solid. Wall tiles and dressing are merged.
- **`src/r3d/water3d.ts`** clear water; `islandSkirt` in `wild.ts` rock walls; `nearer()` keeps halos from being cut by the ground.
- **Shade**: `rimmed()` lets people receive shadows, ignoring anything nearer than about a metre (their own collar).
- Tests: `rev85.py <tag> [maps]` photographs every area with its cost pass by pass; `cpu85.py [prof]`, `stall85.py`, `hitch85.py`, `mem85.py` find what is slow; `pace85.py` the ladder; `face85.py` and `cast82.py` with `HTML=older.html` and `cmp.py` compare two builds; `spot85.py <tag> map,x,y,hour[,distance]`.

## v8.4: two special weapons and the Echo Cave

- **`src/arts.ts`** is the table of weapon tricks (`leaf`, `smoke`, `blot`, `bloom`): cooldown, timing, icon. A weapon has them through `arts` in `data.ts`. Buttons: LT / hold LT, or 1 / 2 (`{art1}`, `{art2}` in texts).
- **`src/brawl.ts`**: state `cast`, clouds (`zones`), and two conditions: `hazeT` (dizzy, slow, loses HP until he drops) and `tripT` (goes for his own friends; the last one dances). Bosses feel both for a shorter time and never change sides.
- **`src/rasta.ts`**: Rastaman, Auntie, Brad Nimbus and the job "The Long Roll". **`src/trance.ts`**: the Mad Hippy, the map `cave`, DJ Stalactite, the dance (`dance(g, round)`), the two agents and the job "Inside the Mountain".
- **`src/psy.ts`** counts the cave's beat (since 8.8 along with the song, 140 BPM). Lights, dancers and arrows all read `psy.beat`; without sound it runs on the clock.
- **3D**: `src/r3d/arms.ts` (the blunt, the nine shapes of the sceptre), `src/r3d/cave.ts` (walls, painted floor, wheel, lasers, totems), `fx.ts` `art()`.
- **Camera**: in a talk it stays where it is between two phrases (`talkHold` in `r3d/index.ts`).
- **Online**: `fa` with `a: 'cast'` is a trick; rows carry dizzy / tripping / alone. A friend on a low ledge can now join a fight.
- Dev words: `blunt`, `sceptre`, `rasta`, `hippy`, `cave`.
- Tests: `play84.py` plays both jobs from the first word to the last (wrong answers, lost fights, leaving the dance), `co30.py` the same things with a friend, `arts84.py` what the tricks do, `cam84.py` the camera, `quest84.py`, `arms84.py`, `cave84.py`, `menu84.py` pictures.

## v8.3: the interface

Same menus, options, keys and rules; only how they look and move. Nothing in here writes to the save.

- **`src/kit.ts`** is the shared set of parts, and every screen is made of it: `backdrop` (dark ink, the city, slow light), `foot` / `hints` / `cap` (the buttons: round and coloured with a controller, keycaps with a keyboard), `sign` (the small icons), `tag`, `toggle`, `slider`, `heading`, `caption`, `slab`.
- **Movement**: `glide(key, to)` slides a value to its target, `since(key)` runs 0..1 when something appears, `veil` fades a page in. They count pictures (`frame()`), so a slow computer never restarts an entrance.
- **Settings** stands in two columns (it used to run over the footer). It is still one list for the keys.
- **HUD**: running money, sun or moon, level line, framed minimap; enemy marks, boss and crew bars with the last hit shown (`bar(..., key)`).
- **Lobby** and the small page boxes: only CSS in `src/index.html`.
- Tests: `ui83.py <tag> [names]` photographs every screen, `tt83.py` the title, `ww83.py` a wide window, keyboard names, kiosk and lobby, `xx83.py` the rare ones. `menus83.py <out> [n]` presses the same keys in every menu and writes down what happened; run it with `HTML=older.html` too and compare the two files.

## v8.2: characters, second pass

Same designs, proportions, colours and expressions; only how they are built and move (`src/r3d/chars.ts`, `anim.ts`). No gameplay changes.

- **Limbs** (`tube`): an arm or a leg is one skinned mesh over three bones (upper, halfway, lower), so joints bend instead of sliding apart. One skeleton per person (`root.userData.skeleton`); `half` sets the bone in the middle, no animation code needs to know about it.
- **Clothes** (`drape`, `flap`): everything that hangs over the hips is skinned to the spine and to two flaps per leg, the front one follows a leg forward only, the back one backward only. `add()` does it by itself for anything on the spine that reaches low enough.
- **Hair, beards, hats**: `capShell` for things with one lower edge (rows of points end exactly on it), `shell` for the rest (points near the edge are moved onto it). `fall` makes long hair one piece. `weld` removes shading seams, `table` keeps curves fast.
- **Materials**: one weave size on every garment (`weave` writes `uv1` in metres), skin with a warm shade, one hair strand texture.
- **Animation**: `gait` blends walk and run, `LAG` lets head and forearms trail (never in a fight), a lean into turns, smooth blinks. `FILM.on` keeps people looking into the picture in films.
- Tests: `cast82.py <tag> face|body|back|big|head|poses [ids or w:outfit=...]` photographs the cast (HTML=other build to compare), `mk82.py` times building a person.

## v8.1: light, shadows, colour

Only `src/r3d` changed: no layout, collisions, camera or gameplay (`same80.py` gives the same fingerprint as 8.0).

- **One pipeline** (`src/r3d/post.ts`, inside the same `EffectComposer`): `ScenePass` draws the scene once (smooth edges, depth kept) and makes ambient occlusion and contact shadows from that depth at half size, cleaned up along edges, then adds haze and slow cloud shadows. Then bloom at half size, the soft top and bottom, trips, and `LookPass` (exposure, tone curve, grading, vignette). 8.0 drew the scene and its shadows twice for the same thing (`GTAOPass`). `lookPixels` is the same look for portraits: change one, change the other.
- **Shadows**: `softShadows(find, taps)` replaces three's filter: it looks for what stands in the way, then softens by how far away it is. `fitSun` in `index.ts` fits the shadow map to what the camera sees and moves it in whole dots, so edges stand still. Shadows are drawn once a frame.
- **Light** (`src/r3d/daylight.ts`): `DAY` is one table of the hours (sun, sky, light from the ground, reflections, haze, exposure). `roomlight` for rooms and sewers. The other worlds are in `lights()`. `rimmed` is the thin line of sky light on people. The sun stays off to the left on purpose: from the front, shadows hide behind their owners.
- **Speed**: `hideAway` skips people and cars that neither show nor throw a shadow into the picture. `adapt` on slow machines: smaller shadow map, then resolution, then no occlusion. The light setting (`cur`) takes a short path through `ScenePass` (`lite`): straight to the picture, nothing worked out from depth, fewer shadow samples.
- Tests: `light81.py [cine|hd|cur]` (talks, fights, trips, flying, rooms, films), `gfx80.py`, `look80.py`, `perf80.py`, `draws.py`, `adapt81.py` (stepping down on a slow machine).

## v8.0: the environment, second generation

Layout, coordinates and everything you can bump into are the same as in 7.9 (`test/online/same80.py` prints a fingerprint of every map's collisions; the two versions match). Only `src/r3d` changed.

- **Ground** (`src/r3d/surfaces.ts`): `MAKE` paints the tiling surfaces, `groundInfo(def)` works out what happened to this map's ground at 6 dots per tile (dry patches, turf on soil, moss, wear, grime, litter under trees), and the shader (`HEAD`) puts them together: each paving stone gets its own face, tone and tilt, asphalt gets tracks, repairs, oil and cracks, fine grain is added close up. `gNoise` is a sheet of random dots: one look-up per soft noise.
- **Kerbs** (`src/r3d/world3d.ts`): instanced stones along every raised edge, lower at crossings.
- **Plants** (`src/r3d/flora.ts`): `crown`, `trunk`, `treeOf` (which tree stands where), `fir`, `palm`, `cypress`, `bush`, `hedge(mask)`. Colours are baked into the points, so all broad leaves share one material (`foliage()`), all needles another. `buildGrass` instances turf, tall tufts, clover and flowers in blocks; `windTick` feeds the wind and the player's position.
- **Small things** (`src/r3d/decor.ts`): stones, twigs, cones, leaves, drains, covers. `Batch` splits into blocks, so what's off screen is skipped.
- **Materials** (`aged` in `src/r3d/shared.ts`): every `std()` paint fades and collects dust. `woodM` has grain and relief; `rough`, `mossyM` in `src/r3d/wild.ts` are bark, moss and stone.
- **Furniture** (`src/r3d/street.ts`): bench, bin, fence, railing, gate, shelter, lamp.
- Tests: `gfx80.py <tag>` (pictures of every area), `perf80.py` (time and triangles), `leak80.py` (memory over many area changes), `look80.py` (night, under a tree, indoors), `same80.py`.

## v7.9: scenes acted out, ladders, seats, menus with pictures

- **Scenes** (`src/stage.ts`, `src/r3d/stage3d.ts`): every line of talk goes through `HOOKS.line`. `CUES` are the moments staged by hand (a blanket, a towel, ten crystals on a cloth), the rest follows from the words (`THINGS`, `direction`, `speech`). `act(g, e, gesture, seconds, prop)`, `give(g, from, to, prop)`. New props go in `MAKE`, new gestures in `src/r3d/emo.ts`. Online everybody moves his own people and the pose travels with him. The talk camera is at the end of `camera()` in `src/r3d/index.ts`.
- **Opening film** (`SHOTS` in `src/intro.ts`): Mars, Tank, the backpack, Vincent. A cast member can have `act`, `prop`, `pack`; `rec` draws the phone frame; a `cam` with `follow` is measured from the first person.
- **What the story leaves lying around** (`src/dressing.ts`): the police tape (solid, for everybody) and the inspector's lunchbox. The chimney is in `roofItems`.
- **Ladders** (`climb` in `src/game.ts`): push up or down, let go = hang, run = faster, jump = slide. `window.__autoClimb` for tests.
- **Seats** (`src/seat.ts`): walks round to the front, halves by player id online. **Slide and swings**: `src/uses.ts`, `swingOf` in `src/r3d/street.ts`.
- **Cars** (`carAt`, `carried` in `src/walk.ts`; `brakeUnder` in `src/traffic.ts`): land on a moving car, ride along; drivers go round people who talk; the crew counts as people.
- **Menus** (`src/shopview.ts`): `ui.choose(..., { rich })` draws shops and skills with pictures. Items: up from the first row = the row of lists.
- **Old Hank** (`src/otherside.ts`): caps, dream, honey, moon, in that order; `HOOKS.noArrow` in the forest.
- Tests: `co28.py` (two players: a bench, a bike, the tape, props), `npcc.py` (who walks through what), `intro79.py` (pictures of the film).

## v7.8: tips, Xbox names first, cleaner page, dialogue pass

- **Page** (`src/index.html`, `resize` in `src/game.ts`): no strip under the game, no border, no buttons. The picture fills the window. `#boot` is the loading screen; `main.ts` takes it away after three frames.
- **Button names** (`src/keys.ts`): any text can hold `{jump}`, `{use}`, `{items}`... and shows the button of the device in use (`pads.last`; Xbox until a key is pressed). Never write a letter in a text.
- **Tips** (`src/tips.ts`): the `TIPS` list, each with a `when`. One at a time, never during talk, films or menus. Flags `tip_<id>` are personal online. `controlsCard` is the first-scene card; a friend online gets his own when he comes in (`tip_card`). `window.__noTips` turns everything off for tests.
- **Menu > Controls** (`src/pause.ts`): Xbox controller, Keyboard, Two players, Set up, Names, Tips.
- **Dialogue**: every line read; wrong names, contradictions and jokes without a subject rewritten. The chapter films (`RECAP` in `src/intro.ts`) say what happened.
- **Online people** (`who` in `src/net/coop.ts`): a guest took the name and lines of a passer-by from his own game, only the look came from the host. Now all of it comes from the host. Test: `co27.py`.
- Tests: `tips.py`, `co26.py` (host and friend), `films.py` (pictures of the chapter films).

## v7.7: enchanted gear, the rift, people who react, things that work

- **Enchanting** (`src/enchant.ts` = the rules, `src/arcane.ts` = the menu): star iron = EMBER (burns / less damage), moonglass = FROST (slows, freezes / faster), dreamglass = VERTIGO (dizzy, HP back / heals), all three = DAYBREAK (after the story). Levels I to V, X after the story; III and V add something. It belongs to the piece (`fighter.ench[id]`), so it travels with the fighter online. Done at Gladys Scrap, the forge, Old Hank, and wherever gear is upgraded. The glow: `shine`, `weapon` and `rift` in `src/r3d/index.ts`, sparks and rings in `src/r3d/fx.ts` (a ring travels as a floater that starts with a zero-width space, so friends see it).
- **The rift** (`src/arcane.ts`): after `gameDone`, one a day, the same place for everybody (`riftOf`, worked out from the day). Three waves, then deeper if you like.
- **People and drivers** (`src/react.ts`): `force`/`tough` = how hard and how much, `goDown`/`kill`, `witness`/`phone`/`called` (the police go where it happened; `law.hold` keeps the stars for a while), `angry` (he comes for you), `crash` (you drove into somebody), `owner` (a parked car that's somebody's), `backIn` (the driver goes on). Kids, dogs and people of the story are left out of it. Online the host runs it (`crash`, `bowl`, `hit` messages).
- **Small games** (`game.play(step)`): fishing, batting and balance run inside the frame. Reading `input.hit` after `await g.wait()` never works: by then the presses are gone.
- **Things with a Y** (`src/uses.ts`, `src/seat.ts`): seats of any kind, the swings move, the slide slides. `test/online/yaudit.py` presses Y on everything on every map.
- **Skyline Drive** (`src/park.ts`): a street along the park's east side. **Traffic** (`world.resetTraffic`): all the drivers are back each time you come into a street (before, two in five disappeared for good at every nap).
- **Sounds** (`src/motor.ts`): engines with gears, tyres, wind, the three nearest cars. `src/voice.ts`: a softer throat, three resonances, a bit of breath.
- **Surfaces** (`src/walk.ts` `off`): running, rolling and hitting on top of benches, bushes and cars.
- Dev commands: `crystals`, `enchant`, `rift`.
- Tests: `react.py`, `uses.py`, `fishing.py`, `ench.py`, `yaudit.py`, `co25.py` (all of it for host and friend).

## v7.6: real films, voices, effects, dev commands

- **Films** (`src/intro.ts`, `filmCam` in `src/r3d/index.ts`, `src/r3d/filmsky.ts`): shots have a camera on rails (`cam: { a, b }`: x, height, y, then the point it looks at, then the angle), a sky and a skyline. Shots without a `cam` find their own place (`findCam`). `cut: true` = straight cut to the same people. Pressing Z in the flashback used to wait forever for the cell door.
- **Voices** (`src/voice.ts`): every name has its own mumble, one syllable per group of vowels. Thoughts in brackets and text messages are silent. The mouths (`lips` in `src/r3d/anim.ts`) follow the same syllables.
- **Effects** (`src/r3d/fx.ts`): the renderer watches the bodies, so friends online get the same sparks and dust without any extra messages.
- **Sounds** (`src/sfx.ts`, `src/noises.ts`): step, grass, swing, heavy, thud, horn, door, siren.
- **Dev commands** (`src/dev.ts`): `/` opens the line. fly, moon, money, heal, dream, float, night, zoap, lsd and peyote also work typed straight in the street. Controller: Menu > Settings > Dev commands.
- Tests: `test/online/co24.py` (effects, voices, commands for host and friend), `filmz.py` (the film with keys pressed at every moment).

## v7.5: levels to 100, money, smoother fights, drivers, the police, wider streets

- **Levels** (`src/levels.ts`, `src/data.ts`): up to 100. Rivals are picked around the player's level (`foeLevel`), groups are weaker one by one (`gangK`), the crew is never more than two levels behind. A skill point every 5 levels (Menu > Crew > Skills).
- **Money**: gear with a level (`lvl` in `GEAR`), upgrades to +5, skins (slot `skin`: only the look, `SKINS3D` in `r3d/chars.ts`), training with Karl once a day, fines. Losing a fight costs a fifth of what you carry, $600 at most.
- **Fights** (`src/brawl.ts`): the same body and the same walls as the street, smoothed movement, buffered buttons, exact facing.
- **Cars** (`src/traffic.ts`, `src/law.ts`): about 60% of the cars. `dragged` = a driver pulled out (runs and calls the police, or fights), `hitCar` = you punch a car with somebody in it, `vehicleHit` = you get knocked down, `runOver` = you knock somebody down. Online all of this runs where the street runs.
- **Police** (`src/law.ts`): crimes count by who saw them, `last` + `radius` = the search circle (minimap), stars go out faster outside it, `payFine` up to 3 stars, patrol cars from 3 stars even when you're on foot.
- **Streets** (`src/widen.ts` `broaden`, `src/worldmap.ts` `filler`/`exitsOf`): one more tile of road where the pavement allows it, city blocks instead of grey edges on both maps, green gates between areas.
- **Water**: nobody stands on it. Boats, pools and fountains are no longer things to jump on.
- Tests: `test/online/co23.py` (cars, drivers, police and skins for host and friend), `balance.py`.

## v7.4: online apart, dropping things, the log file, a memory leak
- **Online, each his own way** (`net/coop.ts`): walking out of an area takes only you. The host runs the people and traffic of the map he is on; a guest on another map runs that map himself (`alone`), with real people, traffic and police, and his punches are judged there. When the host comes to his map he switches back to the host's street (`split()`); when the host leaves, he builds it again and runs it. A guest in the middle of a mission keeps his own street until it's done. The save keeps each player's map (`players[id].map`). A passenger goes along when the driver changes area. Arriving somewhere doesn't start a mission somebody else is already doing (`othersJob()`). With three players, two guests on a map without the host each run their own copy of the street (they see each other, not the same passers-by).
- **Drop things** (`src/drops.ts`, `r3d/drops3d.ts`): in the bag, Y (V on the keyboard) puts one of the selected thing on the ground (not key items, not what you wear). It shows as a small bag with an orange marker, and on the minimap. Anybody can pick it up (Pick up ...). Online the host keeps the list in the save and makes sure only one person gets it; alone it waits in your save.
- **Log file** (`src/log.ts`, `app/main.cjs`): errors, freezes of more than 2.5 s, memory every 5 minutes, online events (who is here, who is host, connection states, who went where), window crashes and "not answering" go to `%APPDATA%\Daybreak\logs\daybreak.log` (the one before: `daybreak.old.log`, at 2 MB). "Open the log folder" in the online window. The error report includes the last lines.
- **Graphics memory**: areas dropped from the 3D cache now give their buffers and textures back, and so do people and cars that leave (`freeGroup()` in `r3d/index.ts`; shared parts are kept, `r3d/shared.ts`). Before, every change of area left a little behind, which could crash the window after a long session.
- Tests: `test/online/co22.py` (apart), `drops.py`, `drop1.py`, `soak.py`, `gpumem.py`; the online tests now send each player on his own (`warp_all` in `net_h.py`).

## v7.3: online chairs and throws, rooftops, bus stops, collisions, flying, the edge of the map
- **Online chairs** (`src/net/chairs.ts`): picking up, carrying, putting down and knocking over a chair shows on every PC (chairs are numbered the same everywhere). A friend who walks into your fight carrying a chair keeps it in his hands; grabs, knees and throws by a friend (`fg` messages in `net/fight.ts`) and enemies grabbing a friend (he mashes free) all work. The owner of the fight decides what a friend's grab got.
- **Rooftops**: punches work up there (`punch.ts`).
- **Bus stops**: facing the stop always gives Ride. A car next to you only offers Steal when it is the thing you face or nothing else is (`actAt` / `findAct` in `game.ts`).
- **Collisions** (`walk.ts`): standing on something low (a bench) and stepping off now puts you back on the ground; before, you stayed "up" and could walk through walls and onto tables. Somebody stuck in a wall can work his way out but not walk on into the next one. Chairs get shoved aside (`shove()` in `loose.ts`), in the street and in fights.
- **Flying** (`flight.ts`): free, smooth movement at any angle of the stick, with a little drift, and a smooth glide down to the landing spot. Animals on foot turn to face the way they walk.
- **The edge of the map**: in 3D the ground carries on past the edge (the edge tiles stretched out under the outskirts, `world3d.ts`); the minimap does the same, a little darker (`hud.ts`).
- **Controller in menus** (`padnav.ts`): up and down go to the next row first, so from the faces you land on Start / Join, not on the buttons below.
- Tests: `test/online/co21.py` (online chairs and throws), `lobby2.py` (host and join with only a controller), and `fixes.py`, `jumps.py`, `coll.py`.

## v7.2: lock-on, glasses and masks, the online window with a controller
- **Lock-on** (`locking()` in `brawl.ts`): in a fight, the right stick click (R on the keyboard) locks on the nearest enemy; you walk any way and keep facing him, and punches, kicks and throws go at him. Push the right stick toward another enemy (Q / E on the keyboard) to switch; click again to let go. When he goes down, the next one is picked. A yellow ring marks him. The right stick is read for every kind of controller (`rstickOf` in `padread.ts`).
- **Emotes**: either stick picks on the wheel.
- **Portrait**: the animated face in the corner has 96 frames instead of 24 (`avatar()` in `r3d/index.ts`), so it no longer stutters.
- **Glasses and face slots** (`Slot` in `data.ts`): glasses (Rave Glasses, Frank's Shades, new Aviators) and face things (Bandana, Balaclava, Gas Mask, new Paper Mask) have their own slots, so you can wear a cap, glasses and a mask at once. Old saves are moved over (`migrate()`). The thrift shop sells the new two.
- **The online window with a controller** (`src/net/padnav.ts`): the stick or the arrows move between the buttons, A presses, B goes back, and a box to type in opens a keyboard on the screen (A types, X deletes, Y space, Start done). The game doesn't see the controller while the window is open (`pads.blocked`).
- **Friends' looks online**: the People tab shows you and your friends first, with the faces and clothes you chose; the lobby shows each player's face next to the name.
- Tests: `test/online/lock.py`, `lobbypad.py`, `slots.py`.

## v7.1: chairs, flying kicks, throws, a crew you call
- **Crew in fights** (`startBattle` in `game.ts`, `reserve` / `call()` in `brawl.ts`): alone, you fight by yourself and a sign (Y on a controller, V on the keyboard) brings your crew member running in. With a second controller player 2 plays him from the start. Online, no crew comes.
- **Flying kick** (`jumpKick`, `kicking`): jump, then punch while in the air. Whoever it meets lands on the floor (`floor` state: down a moment, then back up). Enemies do it from a few steps away.
- **Grab and throw** (`grab`, `holding`, `throwOut`, `flying`, `struggle`): RB or G grabs whoever is right in front, punch knees him (up to 3), grab again (or a direction) throws him. He knocks over whoever he lands on; into a wall hurts more. Big enemies grab you too: mash any button to break free. Bosses can't be grabbed. Online, only the fighters your own PC moves can be grabbed.
- **Chairs** (`src/loose.ts`, `r3d/loose3d.ts`): the chairs at the café tables, the terraces and the restaurant tables are loose. Y picks one up on the street, C swings it, Y puts it down; it comes into a fight with you. In a fight, RB / G next to a chair picks it up. A chair hit knocks people down; it breaks after 3 hits. Whoever is hit drops his chair. Chairs fall over when somebody crashes into them, when they're punched, or when a car drives through, and they're back at their tables when you come back after a while. Tough enemies pick them up too. Single player only for now.
- **Bosses** (`heavy()` in `brawl.ts`): the big bosses no longer flinch at every punch (the Mayor never got a hit in). They take a few, stagger once and come back angry.
- **Traffic**: a car that meets something in its lane backs up a car length and steers out round it while it rolls, instead of sliding sideways (`traffic.ts`, `pulled`). Traffic lights only at real crossroads, smaller, one head on the post, plain white stop lines (`r3d/signals.ts`).
- **The town's daily routine was not running** (the townspeople's walks, the benches, the passers-by): the tick hook in `story3.ts` replaced the others instead of adding to them. Fixed; it now calls them first.
- More things to stand on: barrels, mine carts, braziers, desks, flower pots (`PERCH` in `world.ts`).
- Tests: `test/online/moves.py`, `chairs.py`, `crew.py`, `boss2.py`.

## Full screen
The picture is always 176 units high; its width follows the window, from 240 (the old shape) to 420 (ultra-wide): `resize()` in `game.ts`, `LW` in `core.ts`. Menus are laid out for 240 and drawn in the middle (`Hi.narrow` in `ui.ts`); the map uses the full width. `src/screen.ts` switches it: F11 or Alt+Enter, Settings, or the button under the picture in a browser. The Windows program starts in full screen and remembers what you chose.

## The launcher and updates
The Windows program opens a small window first (`app/launcher.html`), looks for `latest.json` in the GitHub project named in `app/updates.json` (its files on `main`, and its newest Release; the newer of the two counts), fetches the new `Daybreak.html` or, if `program.version` is higher than its own, the new installer, checks size and SHA-256, and starts the game. `app/update.cjs` has the rules: no answer in 6 s, a cut download or a wrong file means the game that is there starts; a new version that fails to start twice is put away. With an empty `repo` there is no launcher.

To bring out a version: raise `version` in `app/package.json`, write `app/notes.txt`, build the page and the program, run `node app/release.mjs` (`node app/release.mjs game` for the page alone) and upload what is in `out/release` to the GitHub project. Tests: `node test/update.test.cjs`, `test/online/app2.py` (the program with a local server), `app3.py` (full screen).

## Online co-op (the whole story, 2 or 3 players)
Private campaigns for 2 or 3 fixed founders, one of them hosting. All 8 phases are in the code. Hidden on claude.ai, whose pages can't connect to other PCs: open `dist/index.html` as a file.
- **Campaign** (`src/net/campaign.ts`): one shared part (map, time, story flags, wanted level) and one profile per player (money, items, gear, crew, XP, shapes, respect, hints). `saveView()` makes it look like the old flat save, so `g.save.money` and `g.flag('x')` still work everywhere; `PERSONAL` and `PERSONAL_FLAGS` say which keys belong to a person. **A new flag is shared unless you add it there.** Single player is a campaign with one founder and still writes the old flat save.
- **Acting player** (`me`, `actor`, `scriptActor` in `game.ts`): `g.player` and the personal parts of `g.save` are those of whoever is acting. `update()` and `render()` run as the local player; a script runs as the person who started it, because its continuations always run between frames.
- **Session** (`src/net/session.ts`): only founders get in, a host needs the agreement of 2 founders, a change is confirmed when 2 founders have it on disk, the world runs only with 2 connected. The host calls `commit()`; `Differ` finds what changed.
- **Store** (`src/net/store.ts`): two copies on disk with checksums. **Transport** (`src/net/wire.ts`): what a session needs from any network.
- **Free connection** (`src/net/rtc.ts`, `src/net/key.ts`): WebRTC between the PCs, no server, no account, no Steam. `invite()` makes a code to send in any chat, `join(code)` answers it, `accept(answer)` finishes. With three players the one connected to both introduces the other two, and passes messages on if they can't reach each other. You are your secret key (`keyFile()`), and both ends prove it on every connection.
- **Finding each other** (`src/net/post.ts`, `src/net/meet.ts`): PCs that know the same secret meet on free public MQTT brokers (`POINTS`; several at once, any can be down) and exchange the two WebRTC messages there, encrypted (AES-GCM, key and topic from PBKDF2 of the secret). The secret is the short code of a new campaign, or the campaign's own data for "Continue". `Meet` sleeps when everybody is connected and wakes when somebody is missing. If no broker answers, the lobby shows the long codes. Tests set `window.__post` (their own broker, or `[]`).
- **Lobby** (`src/net/lobby.ts`): title menu, PLAY ONLINE. Plain HTML over the game. All players need the same page (`BUILD`, a fingerprint set by `build.mjs`).
- **Saves** go through `src/disk.ts`: browser storage, or files in the Windows program. `src/net/backup.ts` puts everything in one file and brings it in again (newer campaigns win, nothing is replaced without asking).
- **Windows program** (`app/`): Electron. `main.cjs` window, closing, updates (a newer `Daybreak.html` in `%APPDATA%\\Daybreak` or next to the .exe is used, by the `daybreak` meta tag); `preload.cjs` the only door for the page (`window.desk`); `files.cjs` atomic saves in `%APPDATA%\\Daybreak\\saves`; `after.cjs` icon and name. `npm --prefix app install` once, then `npm run build && npm run win` makes `out/Daybreak-installer.exe` (on Linux it needs Wine for the uninstaller). Not signed, so Windows shows a warning the first time. Tests: `test/online/app1.py`, `test/files.test.mjs`.
- **The street** (`src/net/coop.ts`): everybody moves their own character (15 messages a second); the host runs people, traffic and lights (10 a second) and guests draw them 0.14 s in the past. The group is always on one map: whoever leaves starts a 4 second countdown, or none if you stand together. If a guest ends up on another map than the host, he follows after 2.5 seconds (`together`). A small worker in `main.ts` keeps a hidden window running.
- **Scenes.** A conversation, a shop or a job runs on the PC of whoever started it (`runScript(fn, turn, who)`). The host hands out the turns (`take`, `grant`, `release`): one `story` scene at a time in the group, `free` ones (shops, passers-by) any time. Everybody else reads the lines as subtitles. What the scene changes goes to the host at once but is saved whole at the end; if its player drops out, `undo()` takes it back; if the host drops out, the scene goes on and its changes go to the next host (`journal`).
- **People a guest's scene moves** (`drive`) are moved by that guest's PC until it's over.
- **Pay.** `g.reward()` = money from the story, for everybody who's there. `g.addMoney()` = only yours. Gear, respect and XP of jobs and story fights go through `coop.gift()`; crew members also join absent players.
- **Nobody at the keyboard:** if somebody else is waiting, a line moves on after 10 seconds and a question that can be refused is refused after 20.
- **Fights** (`src/net/fight.ts`) run on the PC of whoever started them. Friends within 150 px (or anywhere in a boss arena) walk in: each moves his own fighter himself (`ctl: 'net'` at the owner, a mirror `Brawl` at the friend), the owner decides who is hit and sends the fight 20 times a second. Enemies get 35% more health per friend.
- **Punches** of a guest go to the host (`hit`), who runs `hitPerson()` on `view(id)`: the game as seen by that friend. The police use the same view: `prey()` picks the nearest player.
- **Cars** are driven on the driver's PC (`myCars`, `theirCars`); a friend can ride along (`g.riding`); `g.wheels` = the car I'm in. On a trip together everybody's car comes along (`parkAt`).
- **Errors** don't stop the game any more (`main.ts`): it goes on, gets you out of a fight that keeps failing (`rescue`) and offers a report to copy.
- **Handover** (`load`, `change`, `promote`, `demote` in `coop.ts`): when the host leaves, the next one takes over in about a second (5 to 6 if his PC just goes silent). `promote()` turns the pictures of people and cars into real ones in place, so the objects a fight, a scene or a wheel is holding stay the same. A host who leaves takes back his own half-done scene first (`base`, `rollback`) and names the next host (`handOver`). A guest who was silent for 5 seconds in a scene, or a host who was replaced, is told `over`: that scene starts again from the save.
- **Driving missions** (`g.watch`, `g.chase`): if the player who has one goes, the host runs `SCRIPTS.onEnter` again (`jobs`). So such a mission must be startable from its flags.
- **Pay waits for the end of the scene** (`gifts`, `give`), so a scene that starts over doesn't pay twice.
- `HOOKS.own` lists what runs on every PC, `HOOKS.tick` only on the host's.
- `npm test` runs the rules against a simulated network (`test/sim.ts`) with crashes, restarts and cut cables; `npm run test:rtc` connects three real browser windows opened from a file. `npm run build` checks types and builds.

## v5.4: a new look, one menu, emotes
- **Look** (`src/ui.ts`): flat ink panels with one cut corner (`cutRect`), leaning strips for anything small or selected (`slant`, `selRow`), road-sign lettering (Barlow Condensed and Semi Condensed, OFL, `src/fonts/`, embedded by `build.mjs`), one orange highlight. `fontOf(weight)`: 900 = slanted headline, 800 = sign lettering, lighter = reading text. Text sizes: xs s d n m b t h.
- **HUD** (`src/hud.ts`): no boxes, everything stands on the picture. The avatar is alive: `r3d.avatar()` plays 24 small pictures of Mars in what he's wearing, made one per frame by the picture queue (`shots()` / `shotTick()` in `src/r3d/index.ts`), so changing clothes changes it. Rectangular minimap, small speedometer.
- **Objective** (`objTick`, `toggleObj` in `ui.ts`): up for 10 seconds when it changes, 4 when a counter in it moves, then gone; O or a click of the right stick brings it back. Settings can keep it on.
- **Menu** (`src/pause.ts`): Game, Map, Items, Crew, Jobs, People, Respect, Settings, Controls. LB/RB, Q/E or the arrows change section. The map, items, people and respect screens are the old views, drawn inside it. `openPause(tab)` in `game.ts` opens it anywhere.
- **Emotes** (`src/emotes.ts`, poses in `src/r3d/emo.ts`, wheel pictures in `src/emoshots.ts`): hold SELECT / Tab, or press G. 18 of them on three pages. People react (`react`), and the middle finger (`insult`) starts a fight with passers-by (`streetFight` in `punch.ts`) and cops.
- **Input** (`src/core.ts`): SELECT is tap = map, hold = emotes (`sel`); Esc is the menu on the street and back everywhere else.

## v5.3: fights that respect walls, jumps that land, Xbox buttons
- **Fight collisions** (`src/brawl.ts`): walls are checked where the fighters are drawn (4.5 px above `b.y`; it used to be 5 px below), with a body as wide as it looks (`room()`, `World.bulky()`). Paths use the best standing point of each 8 px cell (`anchor`, `link`). Whoever goes down falls where there's space (`World.layAngle`). The fight camera and the health bars follow the ground up a hill, and roofs fade over whoever you fight.
- **Jump** (`src/walk.ts`): `PERCH` / `topOf()` in `world.ts` give nearly every prop a top to stand on; `barred()` decides what can be jumped over. Holes in the other worlds can be crossed. Cars waiting at a light can be stood on (they don't drive off with you).
- **Controls** (`PAD` in `src/core.ts`): Xbox layout, by situation (on foot, driving, fighting, menus). The stick is analog. `findAct()` in `game.ts` says what Y would do; `drawHint()` shows it.

## v5.2: the whole city, the sewers, traffic lights and clothes
- **City** (`src/city.ts`): seven new districts (Lantern Row, Hollow Pines, Overlook Drive, Liberty Field, Rustworks, Canal Market, Mercy Harbor) fill the rectangle; `join()` makes the two-way roads between maps. The fronts of BYTE ME and the Smokehouse are plazas now. New props in `src/r3d/city3d.ts`.
- **Sewers** (`src/sewers.ts`): map `sewers`, seven manholes, job `sewer` ("What Goes Down", from chapter 2, Wanda Plunk at the south end of the square), daily floating stashes, eight golden ducks, a boss.
- **Traffic** (`src/traffic.ts`): crossings come from the road list and have lights (`light(j, axis)`); drivers stop at red, brake for people on zebra crossings, indicate, go round anybody who stands in the way, back up (`reverse`) and turn round (`uTurn`). `span()` = the stretch a lane really runs on. `catchUp()` keeps a street alive while you were away or asleep. Models: `src/r3d/signals.ts`.
- **Wearables** (`GEAR`, `EFFECTS`, `SETS` in `src/data.ts`; behaviour and shops in `src/wear.ts`; try-on picture in `src/wearview.ts`; models in `src/r3d/chars.ts`).
- **Jump** (`plan()` in `src/walk.ts`): running jumps land on benches, tables, bins, crates, pipes, logs, rocks and cars; thin hedges and fences are cleared.
- Test cheats: SEWER = down the manhole with the job open, WARDROBE = one of every piece of clothing.

## v5.1: Mount Mercy, changing shape, and the dwarfs
- **Juniper** (`src/mountain.ts`), a yoga teacher: mornings in Skyline Park, otherwise at her treehouse on the new map `mountain`. Side job `yoga` ("Salute the Sun", from chapter 2): three sunrise stones, each a balance game (`balance`), then the player picks 2 of 4 animals and her garden of King Caps opens (8 a day).
- **Shapes** (`src/forms.ts`): T changes, C is what the animal does, 60 s of spirit that refills in 45 s. `g.form` is the current one (or null). Juniper: hawk (flies, sees stashes), wolf (speed, lunge), bear (charge, half damage), cat (police don't notice, leaps onto roofs). The forge: frog (giant leap, tongue), mole (digs for loot, unseen), fox (pickpocket), stone golem (cars bounce off, stomp). They work in fights (`HOOKS.brawlTick`, `HOOKS.formMods`). Models and animation: `src/r3d/beasts.ts`.
- **Dwarf Island** (map `dwarfs`, a third "other world" in `src/otherside.ts`), reached by eating a King Cap. Job `dwarfs`: carry a flame to three braziers before it dies (`FLAME`), then fight the landlord. After that the forge is open and each visit is a 120 s farm run: star iron (gear up to +10), runestones (new shapes, longer spirit), dwarf ale.
- Maps can have `views`: the camera steps back near a place worth looking at. Hills can have a `flat` top. Props in `src/r3d/mount.ts`.
- The guide arrow no longer follows the wrong person when two people share a bench.
- Test cheats (type the letters): YOGA = to the mountain with the job open, BEAR = all eight shapes, DWARF = to the island and back.

## 2.5D view
The world is drawn in 3D (`src/r3d/`) under the 2D UI canvas, with a fixed, street-aligned camera that never turns (up is always up the screen, on foot and in a car). The game logic, maps, story and UI are unchanged; the 3D renderer reads the same world every frame.
- `src/r3d/index.ts` — renderer, camera, day/night lighting, bloom + tilt-shift, projection for overlays (guide pins, health bars)
- `src/r3d/world3d.ts` — maps in 3D: the painted ground, buildings that reuse the 2D facade and roof art (signs baked in), interior walls with a cut-away front
- `src/r3d/props.ts` — 3D models for every map object
- `src/r3d/chars.ts` — the stylized 3D cast; every 2D look maps onto it (`lookToCast`)
- `src/r3d/anim.ts` — walk/run cycles driven by distance, idle, jump, punches, kicks, hurt, knock-down, riding
- `src/r3d/vehicles3d.ts` — cars, police cars, bikes and scooters
- `src/r3d/decor.ts` — set dressing (instanced): plants, bins, rubbish bags, crates, bollards, litter, leaves, AC units, drainpipes, roof parapets and aerials

Mission intros: when a main-story mission starts, a short letterboxed film cuts between face close-ups (whoever gave the job, character portraits of the people involved, Marmito) with the mission title. The list is `MISSIONS` in `src/missions.ts` (match on the objective text, title, cast, lines). Z = next shot, Enter = skip.

Wider streets: every road gets an extra lane (`src/widen.ts`): 2-wide streets become 3, the avenue 6. It runs once on the finished map definitions; story code keeps its original coordinates and converts them with `RM` (old saves are converted on load).

Kerbs are clear: `tidyStreets` (`src/widen.ts`) moves bins, dumpsters and street plates that stand next to a road, in front of parked bikes/cars or by a door back against a wall (never into a corridor; if any exit would become unreachable the move is undone). Raised pavements with real kerbs, 3D balconies, contact shading at wall bases, trees that sway, shaped car bodies. Pedestrians walk at a stroll, keep their distance and step aside if you walk into them.

Cars knock over bins, plants, café tables and fences instead of crashing into them; pedestrians dive out of the way. Crew graffiti (wildstyle, `src/r3d/graffiti.ts`) on ground-floor walls, side walls and garden walls.

Vehicle collisions (`vehPen` / `vehHits` / `depenetrate` in `src/game.ts`): cars move in small sub-steps and check their full outline against walls, parked vehicles and traffic both ways, so they stop flush instead of sliding into things. Parked cars get shoved a little on a fast hit, traffic honks; a car that starts a frame overlapping something is pushed out first, so it can't get wedged.

Fights never start with anyone stuck: in 3D the arena is centred on Marmito and a bit larger, and `settle()` / `nearestFree()` (`src/brawl.ts`) move anyone standing inside a prop or wall to the closest free spot, at the start and during the fight.

Talking faces: dialogue boxes and the "New objective" card show a round portrait of whoever is speaking (`R3D.faceCanvas`, rendered once from the 3D model and cached; `game.faceOf` matches the speaker name to a character). Text messages and title cards with no character show no face.

Marmito wears a black hoodie with the hood up, black trousers and red trainers (`CAST3D.marmito` in `src/r3d/chars.ts`, `LOOKS.player` in `src/data.ts`). Crowd looks (passers-by, goons, waiters...) get their own clothes, hair and skin per person, seeded by their id (`VARY` in `chars.ts`), so no two passers-by match.

Name tags: small names over story characters within ~8 tiles and passers-by up close (`drawNames` in `src/game.ts`; Settings > NAME TAGS to turn them off).

Marmito's place is a stoner flat: psychedelic wallpaper and an LED strip (`stonerPaper` in `src/r3d/world3d.ts`), a mandala tapestry, a KALI ZOAP poster, a floor bong, a coffee table with a small bong, grinder and joint, a lava lamp, a beanbag, pizza boxes, three plants under a pink grow light and haze under the ceiling (`src/r3d/props.ts`). Interactions are in `src/stoner.ts`.

Kali Zoap (`ITEMS.kalizoap`): the stash jar next to the TV gives 3 the first time, then 1 a day (up to 5 carried); the dealer in Panorama sells them for €15 once you've beaten him. Smoke one at the bong or from INVENTORY anywhere (`Game.smokeZoap`): a smoking animation, then 90 seconds of a colour trip (`trip` pass in `src/r3d/index.ts`: hue roll, wobble, colour fringes, rainbow edges, sparkles and a rainbow trail) and superpowers: run 40% faster, much higher jumps (up onto taller things), fists hit 1.8x harder with more knockback and you take 45% less damage (`Brawl.power`).

Hit boxes (`meleeHits` in `src/brawl.ts`): in 3D a hit lands only if the target is in front of you, roughly in line, and within the weapon's real reach (fists ~0.9 m centre to centre, knives a bit more, clubs and chains ~1.4 m). Fighters stand closer together and the AI steps in to that range. The 2D fallback keeps its original, chunkier boxes to match its bigger sprites.

Rooftops (`src/roofs.ts`): yellow fire-escape ladders on some building fronts (4 on Xaravgi Square, 3 on the avenue, 2 in Panorama, 1 on each side street). Walk up into a ladder to climb; every building is a walkable roof at its real height. You can't walk off an edge: climb down the ladder (walk down at the top), jump (F) across a one-tile gap to the next roof, or jump down one storey onto something lower. The camera rises with you. Each ladder roof hides a stash with a glowing beam: cocaine, LSD, peyote, Kali Zoap, and clothes.

Substances (`Game.takeDrug`, `trip` pass in `src/r3d/index.ts`): Cocaine, 45 s: cold, sharp picture with a heartbeat pulse, run 60% faster, punch faster and 25% harder, take a bit more damage, then a 25 s comedown (slower). LSD, 75 s: the screen swirls, breathes and melts into colour, you take half damage and everyone's name tag gets a new name. Peyote, 90 s: warm desert haze, every ladder and unfound stash on the map gets a marker, and the crew slowly heals.

Clothes change how Marmito looks (`Game.playerLook`, `lookToCast` in `chars.ts`): Old Hoodie = the black hood-up default, Tracksuit (blue), Leather Jacket, Tie-Dye Hoodie (rainbow, roof find), Panaz Crew Hoodie (red, PANAZ on the back, roof find), Balaclava (accessory: crimes draw half the heat, roof find), Rave Glasses and Gold Chain also show. Equip in INVENTORY > GEAR.

Dodge roll: tap the run button (X / B on a controller) to roll up to two tiles in the direction you're pushing; hold it to run. In fights the same tap is the dodge (brief invulnerability). Both use a Dark Souls style forward roll (`dodge` in `src/r3d/anim.ts`).

Panorama (`src/park.ts`): a grassy hill in the west lawn (real height in 3D, `hills` in the map, `hillAt` in `world3d.ts`) with a paved path to the top and three little stone fountains with running water; a wrought-iron railing all around the park with open iron gates where the four paths come in; three statues on the west side (The Orator, The Runner in bronze, The Thinker).

Mission guidance: a new story objective takes the pin back from any side job you were tracking (track jobs again from JOBS). Mission vehicles are found on whichever map you left them, and get a blue name tag (MOM'S WHITE FIAT etc.). The Fiat counts as delivered as soon as it's in Petar's street, even parked at the entrance; driving a different car there tells you so.

Fixes in 1.8: the Panorama railing is continuous (props on the line are cleared, corners have both sides); street-name plates are moved off the pavement in front of doors, exits, park gates and ladders and never stand inside the park (`clearEntrances` in `src/roofs.ts`). Cafe Avgi is now the COFFEESHOP. Fights: in 3D a fighter's collision footprint sits at their drawn feet, enemies never start inside walls, counters or cars, and parked vehicles are solid in fights. Walking: a car blocks a tile only if its real outline reaches into it, pushing against a car steps you right up to its bodywork, and props knocked over by cars no longer leave an invisible block.

Park railing (1.8.1): the railing blocks only the tile edge it stands on (`fenceEdges` / `edgeBlocked` in `src/world.ts`), so you can walk right up to it from inside the park or from the pavement; it can't be crossed by walking, rolling, jumping, pedestrians, fighters or cars.

People (START > PEOPLE, `src/people.ts`): 22 character cards. Someone counts as met once they talk to you (dialogue, a fight intro, a text message), with a NEW CONTACT toast; older saves are filled in from story progress. Met cards show their 3D face, a role tag in their crew colour and a few lines about them; the rest are "?" cards.

Traffic reset (`World.resetTraffic`): when you change area (any map load) and when you sleep, lane traffic goes back to its starting points and any car shoved or abandoned on the road goes back to its parking spot. Cars parked on the pavement and mission cars stay put. A traffic car stuck for 8 seconds out of sight respawns at its start.

Paliatzi 43 (`src/casagrande.ts`): a new street east of Petar's block (follow P. Mela St east) where Casa Grande 43 live: DrLove on the pavement ("ATSAAAALIII!", the wild one), Nitsiokan "the Pharaoh" and Soroupis (always exactly seven minutes away) in Casa Grande House, a home studio with decks, speakers, a mic, foam walls, a bong and their posters. Crew graffiti on the walls, a small park, a mini market (frappe, water), two roof stashes. Side jobs (from Nitsiokan and DrLove, after chapter 1): Seven Minutes (track down Soroupis via Agapoulas and the Panorama hill; reward €60 + 2 Kali Zoap), Atsaaaaliii! (battle three wack MCs on the square, in Panorama and on the avenue; €120 + the Casa Grande 43 hoodie), The Pharaoh's Chain (get Nitsiokan's grandfather's chain back from Stavros; €100 + Pharaoh's Chain). All three have People cards.

Pedestrians roam the whole map (pavements, paths, zebra crossings; never doors or story NPCs' spots): `roamStep` in `src/world.ts`; spawned in `spawnPeds` (`src/law.ts`). Story characters and shop owners stay where they are.
If WebGL isn't available the game falls back to the original 2D renderer.

## Run / build
    npm install
    node build.mjs        # -> dist/index.html (one self-contained file, open it in any browser)

## Controls
| | Keyboard | Xbox controller |
|---|---|---|
| Move | Arrows or WASD | Left stick or D-pad |
| Talk, take, get in or out | Y or Z | Y |
| Punch, special | C | X |
| Jump | F | A |
| Run (hold), dodge (tap) | B or X | B |
| Flying kick | F, then C in the air | A, then X in the air |
| Grab, throw (in fights); pick up a chair | G | RB |
| Call your crew, or eat (in fights) | V | Y |
| Items | I | LB |
| Change shape | T | RT |
| Map (tap), emotes (hold) | Tab | Select |
| Lock on (in fights), next target | R, then Q / E | Right stick click, then push it |
| Objective (on foot) | O | Right stick click |
| Menu | Enter | Start |

In menus: A or Y (Z) is OK, B (X) is back. Driving: B or X brakes, Y or Z gets out. Player 2: Start on a second controller. The game shows the same list in Menu > CONTROLS.

Controllers (`src/padread.ts`): the order of the buttons depends on the controller. Known ones use the browser's standard order; others are read as DirectInput (X, A, B, Y, arrows on axis 9), and Menu > CONTROLS > Set up asks for each button once and remembers it per controller. One that disconnects and comes back is still yours, and one that shows up twice counts once (`pollPads` in `src/core.ts`). Player 2 plays Tank in fights; on the street Tank follows. Test: `test/online/pad3.py`.

Phones get on-screen buttons.

Vehicles: walk up to any parked car, scooter or motorbike and press Z to steal it (witnesses and cops raise your wanted level). Driving: Up = gas, Down = brake then reverse, Left/Right = steer (lane assist straightens you along streets), hold X = handbrake, Z = get out when slow. Street exits work on wheels (the square connects south to Patision Avenue and west along Evripidou St straight to Panorama; blue plates name the streets, green signs point the way); Stavros Auto on Patision Avenue buys stolen rides.

Crew: Menu > CREW: FOLLOW ME / STAY BACK toggles whether your second crew member walks behind you (they still join fights; player 2 always brings Tamaloo back).

Music: since 8.8 the game has its own songs (see v8.8). You can also load your own songs with the Music button under the game (or M, or Menu > MUSIC, or drag a file onto the page). It is saved in your browser and mixed automatically: loud for the title/intro and chapter cards, low under dialogue, medium while playing, a bit louder in fights. M toggles it; Menu > MUSIC sets the volume. Code: src/audio.ts.

Side jobs: people with a blue marker have work for you. Menu > JOBS lists them and picks which one the guide arrow follows.

Mission guidance: the yellow arrow/marker always points at the next step (it routes through doors, street exits and the bus), and the current objective stays at the bottom of the screen. The route logic is `questTarget()` at the end of `src/story2.ts`.

## Where things live
- src/maps.ts    — the square's layout, interiors, where people stand
- src/story.ts, src/story2.ts — all dialogue, chapters 1–7, endings, mission guide
- src/story3.ts  — driving missions woven into the main story, the chop shop, 6 side jobs
- src/vehicles.ts — stealing, arcade driving, collisions, AI drivers (chases, tails, races)
- src/maps2.ts   — Patision Avenue (gas station, police station, chop shop, boxing gym)
- src/data.ts    — fighter types, moves, items, character looks
- src/brawl.ts   — real-time street brawls (co-op, weapons, enemy AI, pathfinding)
- src/game.ts    — scenes, player control, menus, day/night, saving
- src/world.ts   — map rendering, collisions, NPCs, traffic
- src/gfx.ts     — painted world art drawn in code: ground textures, buildings, props, cars, shadows
- src/sprites.ts — painted characters (any look: hair, caps, hoods, shades, beards…)
- src/ui.ts      — modern UI: rounded panels, dialogue, menus, toasts (drawn at full screen resolution)

## Opening film

A new game opens with a short letterboxed film (`src/intro.ts`), shot on the real maps at night in the rain:
1. Title over the square.
2. A sepia "years ago" flashback at Gioni's restaurant, ending with cell bars slamming down.
3. The Kormaz clubhouse.
4. Gioni walking up Pentelis St under a street lamp.

The narration runs as subtitles. Z jumps to the next shot and ENTER skips the film. Shots are plain data in `SHOTS`: map, camera from/to, duration, captions, cast, flashback/bars options.

## Crime, police and driving

- **Driving:** the default steering is EASY: point where you want to go and the car steers there.
  - Point **behind** the car (the ~100° cone at its back) and it brakes, then reverses, with the rear following the stick. Point forward again to drive off. Point sideways to swing round.
  - X/B is the handbrake.
  - CLASSIC tank steering (Up = gas, Down = brake/reverse) is in START > SETTINGS > STEERING.
- **Carjacking:** walk up to any car in traffic (cars stop for you if you stand in the road) and press Z. The driver runs, begs or fights, and you get +1 heat. Carjacking a police car is +2 stars and a fight.
- **People on the street:** every outdoor area has a few passers-by (tourists, office guys, students, tough guys, old men). Talk to them for CHAT / ROB / FIGHT.
  - Tourists pay up, tough guys bring a friend, and old men make you feel bad.
  - Robbing or fighting adds heat, more if somebody watches and much more if a cop does.
- **Losing the police:** cops need a clear line of sight (8 tiles on foot, 10 for patrol cars). Buildings, walls, trees and big props block it.
  - Out of sight, they go to where they last saw you and search around it; patrol cars cruise the nearby streets.
  - The HUD next to the stars says **SEEN**, **HIDDEN** (stars flashing and fading, about 7 s each), **HIDING** or **LYING LOW** (indoors).
  - **Dumpsters:** with stars, press Z on one to hide inside. Stars fade faster, but a cop standing right next to it may lift the lid.
  - **Cap & Shades** (Agapoulas' kiosk, €25) removes a star when nobody's watching.
  - Reinforcements now arrive near your last known spot, out of your sight, instead of next to you.
- **Police (`src/law.ts`):**
  - Under 1 star it's just heat that cools off.
  - From 1 star, cops on foot hunt you (one per star, max 3, faster at 3+). Near the Patision police station they come straight out of the door.
  - While you drive, patrol cars (1 / 2 / 3 at 1 / 2 / 4 stars) follow the roads to you and ram you. Stop next to one and you're busted.
  - Stars only fade (flashing) when no cop or patrol car can see you, about 8 s per star, faster indoors. Beat the cops and you get a few seconds' head start, and their patrol car is yours to steal.

## Inventory and vending machines

- **Inventory** (`src/inventory.ts`): press **I**, or START > INVENTORY. Three tabs of cards with drawn icons: ITEMS, GEAR, KEY ITEMS. Arrows move between cards, C switches tab, Z uses or equips, X closes.
  - **ITEMS:** food, drinks and tools.
  - **GEAR:** equip on any crew member, or take off.
  - **KEY ITEMS:** story items you're carrying (phone, keys, Morello's bag, card cloner, Dolphin Zero, owl coin, carburettor, Vespa keys, the plaster foot…).
- **New items:**
  - Water, Cola, Energy Drink (heals and makes you run faster for 60 s), Chips, Chocolate Bar, Croissant, Freddo Espresso.
  - First Aid Kit: whole crew to full HP (supermarket).
  - Cap & Shades: −1 star (kiosk).
  - V in a fight now eats the smallest snack that covers your missing HP.
- **Vending machines:** 10 around town, placed automatically against building walls: drinks (red), snacks (blue) and coffee (brown).
  - Buy, then USE IT NOW to heal on the spot, or KEEP IT for later.
  - Sometimes the snack gets stuck: KICK IT.
  - They're pinned on the map.

## City map and sounds

- **Map:** press **Tab** or **N**, or choose START > MAP. Every outdoor area is laid out by its real street connections and drawn from the actual tiles and buildings (`src/worldmap.ts`).
  - Pins: you (shown at the street door when you're indoors), the story target, the tracked job, anyone with a new job, plus fixed places (police, museum, The Map, Frank's house, shops…).
  - Arrows jump between pins, Z zooms, X closes. Add places to `PLACES` in `worldmap.ts`.
- **Sounds:** small synthesized interface sounds (`src/sfx.ts`, no audio files) for menu cursor, confirm, back, opening and closing the menu, dialogue, money in and out, job complete, punches, the map and starting the game. START > SOUND turns effects on or off and sets their volume, separately from the music.

## Side story: The Map

The Map is a cafe-bar in the south-east corner of Panorama, run by Mr BadLuck (a retired sailor obsessed with ancient Greece). His job, "The Odyssey of Mr BadLuck", opens in chapter 2 and has four parts:

1. Win the bust of Socrates back from the junkies in the Panorama weeds.
2. Get the Owl of Athena coin back from Stavros, by paying €150 or by selling him a stolen car.
3. The kouros found under the bar: drive it to the Archaeological Museum on Patision Avenue (an ambush is waiting), or sell it to Gioni's man (or Nezoski's, after chapter 7). Selling has consequences.
4. Buy a 1974 Vespa carburettor from the mechanic. Mr BadLuck's Vespa becomes yours, along with his sailor cap.

The twins Andreas and Giwrgos pour drinks until you are dizzy (the camera sways and the crew is healed), then lecture you about Freud. All story code is at the end of `src/story3.ts`, and the map is `addTheMap` in `src/maps2.ts`.

## Side story: Frank on Kritis St

Kritis St is a short dead-end street south of Panorama: walk or drive off the bottom of the park near the KRITIS ST sign. Frank lives there with his chihuahua Paris, who wears a pink sweater. He has three jobs, chained, from chapter 2:

1. **Frank's Emergency:** find his dealer Lakis Snowman by the Panorama canteen. Pay him €80 or fight his crew.
2. **Where Is Paris?:** Paris ran off with Frank's stash in her sweater pocket. Catch her in east Panorama.
3. **The Bakery Van:** steal Nezoski's white van from across the Kormaz clubhouse and drive it to Kritis St. You fight its owners, the cargo turns out to be flour, and Frank opens a koulouri stand. You get Frank's Shades.

Frank promises full money every time (€120, €200, €400), but only half arrives, by text, 2–3 in-game days later (12–18 real minutes). The rest never comes. The code is at the end of `src/story3.ts`, and the map is `addKritis` in `src/maps2.ts`.

## How the art works
Game logic runs on a 16px tile grid, but every canvas holds `D = 3` real pixels per logical pixel
(`src/core.ts`), so the art is painted with gradients, soft shadows and fine texture instead of hard pixels.
Ground shadows are drawn as silhouettes on their own layer and blurred once per map. The UI font is Inter, embedded in the build.

## v2.1
- Close-up pass on characters: skin-tinted noses, ears and lips, shorter faces, open eyes, softer female faces with lashes, hoodie strings and pocket, collars, a proper hood, a gold chain that lies on the chest, gas-mask model.
- Bus rides show a "BAKING..." loading screen with a burning blunt and smoke while the next street loads (`travelWithLoading`, `drawLoading` in game.ts).
- Followers climb ladders after you, walk the roofs and jump gaps (`updateFollowerClimb`, `followStep`).
- LSD draws faint drifting spirals at random spots (trip shader in r3d/index.ts, strength 0.16 × trip).
- 25 ladders across the streets (`LADDERS` in roofs.ts). Roofs restock daily from a pool of LSD, peyote, coke, Kali Zoap and clothes/masks (`ROOF_POOL`, `lootNow`).
- Diagonal walking when two directions are held (no corner-cutting through walls, fences or cars).
- End of every chapter plays a short film: "PREVIOUSLY" recap shots, then "NEXT" with what's coming (`RECAP`, `playChapterFilm` in intro.ts).

## v2.2
- Title screen and the opening film are framed on the square's central promenade.
- Arman (arman.ts): Gioni's delivery man on a white scooter with a red box. Loops the square on the inner lanes, double-parks at COSMICON, the souvlaki place, the gyros and the coffeeshop. Walk up and press Z to talk; he sells a Gyros pita (€5, +140 HP). People card included.
- Bus stops in every outdoor area (streets.ts `addBusStops`); any stop goes to any other area for €1, with the BAKING screen.
- Construction barriers (`addBarriers`) across every street that runs off the map without an exit; traffic turns back before them.
- Map menu: Z tracks the selected pin (a place, a bus stop, any active job, or the story), C zooms. A tracked place shows under the clock and clears when you arrive.

## v2.3
- Rooftops: F leaps forward along the roof (two tiles if there's room) and across alleys up to two tiles wide; tap X/B to dodge-roll along the roof (never off the edge); diagonal walking works up there too.
- Exits: a green "→ TO <AREA>" sign floats over any street that leads to another area when you get within ~6 tiles (9 when driving); a green sign post also stands at every exit (streets.ts `findExits`, `placeSigns`, `drawExits` in game.ts).
- Street signs: re-placed after all map clean-up passes, on the pavement by the kerb, clear of doors, exits, ladders and bus stops; new larger blue/green plates sized to their text.
- Cars: people collide with the real size of the 3D car and bike models (`bodyDims`, `touchesBody` in vehicles.ts), in the street and in fights.

## v2.4
- Giorgaras' kiosk (giorgaras.ts, park.ts): the east side street of Panorama is now a pedestrian street; the kiosk stands by the east gate. Giorgaras (fat, moustache, a growl for a voice: `sfx 'growl'` + a little screen shake) and Ferip (blue tracksuit, sunglasses) sell drinks and snacks and deny everything.
- The snitch watch: within 7 tiles and line of sight of either of them, a "GIORGARAS IS WATCHING" bar fills (about 9 s; faster if you carry or are on drugs, are wanted, or both see you). Full = they phone the police: 2 stars. If you're arrested within 36 game hours of their call, your drugs and the money the police took go behind their counter (`HOOKS.onArrest`); buy each item back for a €10 "finder's fee". 75 s cooldown between calls.
- Panorama hill is higher (4.4 m, wider) with a clear summit and a wooden shelter with a bench and table on top; sit there to rest half an hour and heal the crew. The camera now rises with you on the hill.
- People cards for Giorgaras and Ferip.

## v2.5
- LSD visions: besides the spirals, ghostly rainbow-tinted faces of Giorgio, Gioni, Morello and Giorgaras drift past one or two at a time, plus thin turning circles, squares and triangles; all faint and see-through (trip shader in r3d/index.ts, `buildFaceAtlas`).
- Steady intro: the title camera drifts slowly up and down the promenade only; in 3D the game and film cameras no longer snap to whole pixels, and buildings don't fade in and out during the title and films.
- Arman brakes for traffic cars, parked cars and people (`aiYield` in game.ts); traffic doesn't wait for him while he's waiting for it.
- Smoother walking: the time left over at the end of each tile step carries into the next step, so continuous walking and running no longer hitch at every tile.
- v2.5.1: calmer LSD trip: about a third of the swirl and wobble, and the visions (spirals, faces, shapes) at roughly half their opacity.
- v2.5.2: no faces in the LSD trip (spirals and shapes only).
- v2.5.3: rooftop jump and dodge start instantly mid-step (no waiting for the step to end); dodge mid-step works on the street too. Construction barriers never cover a ladder (the avenue ladder by Plutonos St was blocked).

## v2.6
- Music playlist (audio.ts): add any number of songs (several files at once, a whole folder, or drag and drop). START > SETTINGS > MUSIC: play all in order, shuffle all, next song, pick one song to repeat, remove a song, clear. The playlist and mode are kept in this browser (IndexedDB); the game still ships no music. Long menus scroll.
- Fixed invisible walls next to parked cars (e.g. Stavros' lot on the avenue, where the white Fiat waits): people's body radius against the car models was too big, blocking the tile in front of a car's bumper.
- v2.6.1: long fences (one object spanning several tiles: Stavros' yard, the playground) were drawn in 3D as one short panel, leaving an invisible wall; they're now split into one fence per tile, so every blocked tile has a fence you can see. An audit of all outdoor maps finds no blocked tile without a visible building, object, person or vehicle.

## v2.7
- Buruxi (buruxi.ts): every bench offers ROLL A BURUXI, always, no item needed. A rolling screen (grinding, rolling, licking, lighting) like the bus BAKING screen, then Marmito sits on the bench (new sit pose) and takes three pulls. 15 s dizzy (camera sway, a few stumbles) and 40% slower walking; +1 respect, at most once per in-game hour. HUD pill "BURUXI".
- v2.7.1: the rolled Buruxi now looks like the bus-screen blunt: the paper rolls into the same brown tapered cone, tilts, gets the filter tip and the twist, and lights with the same glowing ember.
- Fixed: the street decor (AC units, drainpipes, roof rims, aerials, plants and crates by the doors) had stopped building because of a variable used before it was declared (r3d/decor.ts); it's back.

## v2.8
- Close-up pass (r3d/chars.ts): rounder lower faces (less of a V chin), smaller and less bulging eyes, smaller nose, nostrils and ears, thinner brows; shorter, thicker neck with the head sitting lower; shoulder caps so there's no gap between arms and body; a smoother belly for big characters.
- Hood up: the hood fabric now wraps the sides and back of the neck, and the hem is open under the chin with its two front edges running down into the collar (no more closed ring round the face).
- Everything you wear shows on Marmito: racing helmet (red shell, dark visor, stripe), sailor's cap (white, black brim, gold badge), Frank's pink shades, Fight Night belt (gold plate), driving gloves, the Dolphin Zero on an orange lanyard, the Pharaoh's cartouche on the chain, white sneakers and brown work boots, alongside the existing hoodies, tracksuit, leather jacket, balaclava, gas mask, rave glasses and gold chain.

## v2.9
- Faces, pass 2: eyes sit deeper with a bigger iris, a highlight and an almond-shaped lower lid; warmer whites.
- Hair: strand-textured hair with a natural hairline (higher at the forehead, lower over the ears and at the back) instead of a bowl edge; more volume on top.
- Beards: strand texture, a soft uneven top edge along the cheeks, lips left bare, plus a moustache over the lip. Moustaches: full two-part shapes (a big walrus one for heavy-set men) instead of thin lines.
- Clothes: neater shoulders on T-shirts (no lumps) and a collar that sits on the neck.
- Movement a little slower for everyone: walk 4.4 -> 3.9 tiles/s, run 8 -> 7.1, on roofs 3.8 / 5.4, wandering NPCs 2.2 -> 2.0.

## v2.9.1
- A little slower again: walk 3.7, run 6.7, roofs 3.6 / 5.1 tiles/s.
- Fights (brawl.ts): movement is sub-stepped (max 2.5 px per check), so hard knockbacks and dodges can't skip into or through walls, fences or cars. Rivals route by where their feet are (they fit through one-tile gaps like park gates), never steer through a railing, use the same footprint to judge a straight walk as to move, start the route from the free tiles next to you when you stand against a wall, and sidestep along an obstacle if they get caught on a corner. Foes entering at the same spot spread out.

## v3.0
- Cinematic graphics by default (GFX in core.ts): the post-processing chain renders into a 4x multisampled target (smooth edges instead of jaggies), the 3D image goes up to 2600 px wide, textures are painted at 5x detail instead of 3x, 4096 shadow maps, ambient occlusion (GTAO) and a warm/cool colour grade with a light vignette. Same camera distance as before.
- START > SETTINGS > GRAPHICS switches between CINEMATIC, SHARP (smooth edges only) and CLASSIC (fastest); it saves the game and restarts the page. On a slow machine the ambient occlusion switches itself off first, then the resolution drops.
- v3.0.1: portraits (dialogue circles, People cards) match the cinematic look: rendered at twice the size and scaled down (smooth edges), bigger (288 px), and given the same ACES tone mapping and colour grade as the world (`gradePortrait` in r3d/index.ts). Beards leave a soft oval round the mouth instead of a square notch.
- v3.0.2: fixes for the Cinematic graphics. The 3D builder still assumed the old 3x texture detail when cutting building fronts, roofs and floor pieces out of the painted canvases (now 5x), so doors and windows vanished, some roofs went black and dark rectangles appeared on floors; it now uses the real detail factor. The ambient-occlusion pass no longer sees smoke, sprites, glass or water, which had made bong smoke render dark.
- v3.0.3: the Patision Avenue <-> Panorama link moved from Panorama's west road (by the park gate) to the west end of Kolokotroni St, right by the Panorama bus stop; arriving by car you're on the road heading east. Walking 3.4 and running 5.4 tiles/s (roofs 3.3 / 4.6), and traffic 1.7x quicker, so cars now pass a running Marmito.
- v3.1: real 3D grass (wind-swayed blade tufts on every lawn and park, skipped under props) and new trees built from layered leaf and needle cards (round trees, orange trees, tiered pines, cypresses, bushes, hedges). About 50 new street lamps along the kerbs, spaced out and kept clear of doors, exits, ladders, stops and benches, and never cutting a pavement off. Nights rebalanced for the cinematic graphics: 8 nearest lamps cast light, bigger warm light pools, and a brighter city-glow ambient.
- v3.1.1: nights no longer go near-black: a cool moonlight, a stronger blue ambient, slightly opened exposure and a small shadow lift, so roads, trees and pavements stay readable while the lamp pools still stand out.
- v3.2: bad trips. About one LSD tab in ten turns: after ~15s the colours drain into blood red, the screen beats like a heart and black tendrils crawl in from the edges. Shadow people with red eyes, many-legged crawlers, clusters of eyes that follow Marmito, burning sigils on the ground, hands reaching in from the edges, bleeding runes and whispers fill the city, with a heartbeat, drones and whispers on the sound. People get nightmare names and the HUD pill says BAD TRIP; small horrors drift past (hooded wraiths, eye-jellies with tentacles, winged imps), sometimes in little groups. v3.2.2: every creature redrawn with shading, red back-light, smoke, ribs, glossy chitin, veined wings, wet eyes and ember-spitting sigils. v3.2.3: hands come much more often (every 1.5-3s at full strength), 4-7 arms per group, from all four edges, sometimes two sides at once, each arm on its own timing. Still half damage like a normal trip. Test it instantly: type B-O-O while walking around (debug: window.__badtrip = true forces every tab).
- v3.3: three different substances working at once (Kali Zoap, cocaine, LSD, peyote, Buruxi) = Marmito lifts off: rises above the rooftops in 2.5s, floats with arms spread and legs dangling (leans in superhero-style with the legs trailing when he moves), sparkles and a rainbow trail, the camera pulls back to show the neighbourhood. Arrows fly anywhere over the map (run = faster); cars drive underneath; no cops or fights up there; the menu is locked (map and bag work). When one wears off he glides to the nearest free pavement and comes down. Test: type T-H-R-E-E.
- v3.4: new street HUD. Top left: the equipped weapon drawn in a box with its name (fists, iron fists, knife, club, bike chain, bottle, cards, spray can, keyboard, pistol), drug timers under it. Top right: time and money, wanted stars under them. Top middle: the objective. Bottom left: a round north-up minimap (streets, pavements, parks, buildings, exits, traffic, parked cars, people, police lights, a pin or rim arrow for the mission/tracked place, Marmito as an arrow), then his portrait with his level, and health as a burning blunt: the ember moves down the joint as HP drops, with ash, glow, curling smoke and sparks when you get hit, flashing red when low. The minimap and health hide while a dialogue box is open.
- v3.5: second graphics pass (cinematic and sharp modes). Ground: layered shader surfaces with relief (r3d/surfaces.ts): grass, soil with pebbles and twigs, asphalt, slabs, paving with moss, sand, rubber, parquet, tiles, carpet; ragged natural edges instead of tile steps, worn road paint. Buildings (r3d/buildings.ts): modelled window frames, sills, louvred shutters, three kinds of balcony railings, cloth awnings, sign boxes with lamps, doors, bells, drainpipes, weathered plaster. Rooftops: real clay tiles, coping stones, solar heaters, stair huts, water tanks, AC units, laundry, parasols, chimneys (solid ones are obstacles, see roofs.ts roofItems). Vehicles: new smooth hatchback, sedan, van, sports car, taxi, police car, motorbike and scooter, 16% smaller, exactly the size of their collision box. New street furniture and interiors (r3d/street.ts), new pines, smaller street signs. Still geometry is merged (r3d/merge.ts).

## v3.6
- HUD: portrait and burning-blunt health top left, weapon in a small circle under it, objective bottom centre, minimap bottom left (`hud.ts`, `ui.ts`).
- `shapes.ts`: collision footprints measured from the 3D models; `world.hits` / `nudge` use them for people, cars and brawls.
- `traffic.ts`: cars keep their distance, turn at junctions, overtake and clear out of the way of a fight. A wedged player car shuffles itself free (`wedgeT` in `game.ts`).
- `brawl.ts`: fighters find a route on an 8 px grid and are untangled if they overlap.
- `seat.ts`: walk to a bench, sit down, change pose, roll a Buruxi (X), stand up (Z or a direction).
- `flight.ts`: he leans into flight, banks and swoops down to land where he is, roofs included; jump takes off again.
- `game.ts` `jump()` / `drop()`: cocaine leaps up to 9 tiles between roofs; jumping off a roof costs a quarter of current HP from two floors, half from three, and never kills.
- `r3d/outskirts.ts`: instanced city blocks around every outdoor map.

## v3.7
- `schedule.ts` + `plans.ts`: everybody has a day. A plan is a list of `[hour, place]`; people walk there, sit on benches, smoke, chat, train and go home. Anyone a mission points at stays at their usual place (`needed`). Passers-by (`PEDS` in `law.ts`) have hours, favourite places and a walking speed.
- `neighbours.ts`: 17 new characters with their own business and People cards, plus four night-shift workers. People cards show where someone is right now.
- `game.ts` `rematch()`: beaten rivals want another go 2 to 4 in-game days later, stronger each time.
- `traffic.ts` / `vehicles.ts` `stepAI`: cars and Arman accelerate, brake, slow for corners and turn into side streets on a curve; drivers need 0.2 s to notice you. `game.vehicleHit()`: both shake for a second, -10% of current HP.
- `seat.ts`: sitting heals the crew slowly. `buruxi.ts`: full HP at once, then 40 s of slow walking.
- Menu: LOAD LAST SAVE and EXIT TO MENU.

## v5.0: the new story
The game moved from Athens to Port Mercy, USA. Map ids, flags, look ids and file names kept their old Greek names on purpose, so old saves still load (`Game.migrate` renames the crew and rewrites the objective with `objectiveNow`).

| In the code | In the game | In the code | In the game |
|---|---|---|---|
| marmito / player | Marcus "Mars" Miller | gioni | Johnny Brisket (the Smokehouse) |
| tamaloo | Tank | giorgio | Vincent Vale (BYTE ME) |
| petar | Pete | morello | Pinky |
| chelo | Smiley | nezoski | Nash |
| bino / nek | Beans / Zeke the Freak | kormaz | Rust Saints MC |
| panaz / karaflodemon / nio | Redline / Inkwell / Nitro | thymios | Old Hank |
| agapoulas (kiosk) | Honey Bob | giorgaras / ferip | Big Gus / Phil |
| stavros / lefteris | Duke / Fast Larry | arman | Dash |
| soroupis / nitsiokan | Syrup / Nile (Big House 43) | andreas / giwrgos | Andy / Randy |
| xaravgi, panorama, avenue | Daybreak Square, Skyline Park, Grand Avenue | forest | Pinewood Ridge |

To rename the hero: change `MARS` in `ME` constants, `newSave`, `faceOf` and `people.ts`, and "Mars" in dialogue.

- Plot: people wake up empty. Somebody digs up what the city dreams (crystals), grinds it into Glass, and Johnny puts it in his sauce. The shop that keeps moving is the door, and Vincent is the Landlord. Three endings: `endingSmash`, `endingTrade` ($150 every morning), `endingGive` (the shop by the market stays open for good).
- `src/story.ts` (prologue, chapter 1), `src/story2.ts` (chapters 2 to 7, `questTarget`, `objectiveNow`), `src/between.ts` (everything between the chapters).
- `src/between.ts`: no chapter starts right away. After each one there's something you must do (`o1`..`o6`), then `rest()`: a quiet day until the phone rings the next morning (`CALLS`), with the chapter film first.
  1. Take the bus and find Ray, then sleep a whole night (a nap doesn't count).
  2. The inspector's notebook: ask in the shop by the market when it's open, and find Sample B on a roof.
  3. Take the LSD tab and talk to the Man in the Hat, who only exists while it lasts (this tab never turns into a bad trip).
  4. The forest mission (`otherside.ts`), now part of chapter 4.
  5. Reach a Respect rank (25, or 50 if you're already past 32) and bring Old Hank 10 crystals for Hank's String.
  6. Watch the Smokehouse from a roof for one night (after 22:00).
- `HOOKS.objNote`: live counters after the objective (shop opening hours, respect, crystals).
- `HOOKS.moonFight`: the last fight is on the Moon. Smash crystals (I) to break Johnny's guard.
- The empties (Ray, the Wilsons, the health inspector) sit on benches all day; two of the endings wake them up.
- Films: buildings that stand between the camera and the people being filmed are removed for the shot (`fades` in `r3d/index.ts`). Shop signs glow in their own colors at night (they used to be white).

## v4.1
- The clock: 1 real second = 1 game minute, a day lasts 24 minutes (10x faster while sitting on a bench).
- `src/punch.ts` — C punches while walking; `hitPerson` decides who fights, runs or calls the police, and who joins in; `streetTick` runs it all. Kids, dogs and story people don't fight.
- `Brawl.free_` — open street fights: the area follows the player (`follow`), life goes on around it, holding X runs, losing everybody ends it as 'run'. Fights with an `ARCH[..].boss` keep the locked arena.
- Crystals (`moonglass`, `dreamglass`): `glassnode` objects in the other worlds (3 hits), 90 s trips, sold to dealers, built into gear by Thymios (`glassUpgrade`, up to +6), smashed in a fight with I (`Brawl.glass`) to break everybody's guard, bosses included.
- The forest: four-tile paths, meadows, seven amanita patches and three wild hives that come back every game day; Thymios prepares what you bring.

## v4.0
- `src/walk.ts` — Marmito moves freely in eight directions instead of tile by tile: same speed on diagonals, sliding along walls, slipping round corners. Jumps and rolls are planned at take-off (`plan`) so they always end somewhere he can stand; on a roof a ring shows where (green = roof, red = a fall that hurts). The partner follows his exact path (`trail`). NPCs still walk on tiles.
- `interact()` picks whoever or whatever is really in front of him. Fences can stand on a tile's edge (`e: 'n' | 's' | 'w' | 'e'`): the playground's do, and its bench has room in front.

## v3.9
- `src/otherside.ts` — THE OTHER SIDE: mandatory mission between chapters 4 and 5 (Parnitha forest, Thymios, three amanita patches, the wild hive, the mushroom hunters), the Dreamwood and the Moon, amanita and mad honey as items sold by dealers afterwards (90 s in another world, or the city itself changes for 60 s). Test cheats: T-R-E-E starts the mission, G-L-O-B-E goes to another world and back.
- `src/r3d/wild.ts` — models for all of it, the void under the islands, the hills round the forest, the changing city (`Morph`).
- `src/r3d/chars.ts` — characters rebuilt: rounder heads, big close-set eyes with small pupils, geometry hair and beards; the body is one smooth surface and every piece of clothing is cut from it, limbs overlap at the joints (no gaps).

## v3.8
- Benches: the seat is at knee height, so people sit on it instead of in it. Marmito walks round to the front along free tiles, makes room if somebody sits down next to him, and stands up onto a free tile. A seated person takes the bench's own tile.
- Ladders: each ladder has its own bay up the facade (`buildings.ts`): balconies, awnings, windows and lamps stop on either side. Ladders and graffiti fade with their building. Front graffiti gets a blank stretch of wall (`frontPiece`).
- `respect.ts`: Respect has six ranks with perks (shop discount, fewer ambushes, less heat, stronger crew, daily tribute and backup), a page in the menu and a crown in the HUD.
