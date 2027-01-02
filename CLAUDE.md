# Daybreak: read this first

State: version 9.3.0, 2 January 2027. This file is what you need every day. `README.md` is the history: one section per version, with the files each feature lives in. Don't read it all; search it (`grep -n "^## " README.md`, then the section you need).

## The owner
- Foivos. Short, informal English ("bro", "go"). Often away from the screen.
- Answer short and plain, no jargon. Say what changed, what he has to do, and what you did not test.
- "go" or "next" means: carry on, take the decisions yourself. Ask only when something can't be undone or is really his choice.
- When he reports a bug, believe him and find the cause before you answer.
- Never commit, push or upload. He does that himself. He likes a one-line `feat: ...` message to copy.

## The game
A satirical, GTA-like story in the browser: brawls in real time, driving, police, 7 chapters, side jobs, a fixed camera from above. TypeScript + three.js 0.170, no engine. Everything becomes ONE file, `dist/index.html` (about 23 MB, 18 of them are the songs). The Windows program in `app/` (Electron) shows the same file. One player, or 2 to 3 friends online, PC to PC, no server.

**His PC:** Windows, RTX 3060 12 GB, 1080p, controller. **Goal: 60 pictures a second, never a stutter.**

## Rules that never change
- No engine, no rewrite of things that work, no second system next to an existing one, no temporary fix. Find the cause.
- Every feature works alone AND online, for every player.
- Old saves keep working. New flags need a safe default; never rename a save key (`migrate()` in `game.ts`).
- English only. The city is Port Mercy, USA, with American names.
- Everybody in it is made up: no names of real people, no brands, logos or characters that belong to somebody.
- Drugs are a joke, never a manual: no real doses or recipes.
- Music: only the owner's own songs (`music/`, he is Data Structures). Players can load their own.
- Rastaman (Desmond Clarke) is a dignified, funny botanist. No accent jokes.
- Only say something is fixed when you have seen it work.

## Commands
| what | command |
|---|---|
| once | `npm install` (and `npm install --prefix app` for the Windows program) |
| build, after every change | `npm run build` (checks the types, writes `dist/index.html`) |
| only the types | `npm run typecheck` |
| fast tests, 40 s | `npm test` (online rules and saves), `npm run test:update` (the updater) |
| tests that play the game | `python test/online/run.py quick`, or `solo`, `online`, `all`, or names. `-j 2` = two at a time |
| the city as text | `python tools/city.py [x0 y0 x1 y1]` |
| release files | `npm run release` → `out/release/` |
| Windows installer | `npm run win` |

The playing tests need `pip install playwright pillow` and Chrome. They find Chrome and the project by themselves (`test/online/paths.py`). They were made on Linux: on Windows expect to fix a small thing or two there, and only there.

## Work fast in this code
- **Lines are long**, some over 1000 characters. Always cut what you print: `grep -n "word" src/*.ts | cut -c1-300`. For edits, match a short unique piece, not the whole line.
- Never put a `//` comment in the middle of a one-line function: the rest of the line disappears.
- **`src/r3d/*.ts` has `@ts-nocheck`.** The type check finds nothing there. Build, open the page, look at the console.
- Every file starts with a comment that says what it does. `head -3 src/*.ts | cut -c1-200` is the best map there is.
- In the game press `/` for commands: `go lake`, `star`, `dmt`, `car`, `stars 3`, `fight 3`, `time 22`, `god`, `help`. In the console: `game`, `__near`, `__outback`, `__scripts`, `__dev`.
- After a change run only the tests it touches, then `quick`. Run `all` before a release, not after every edit.
- For anything you can see, take a picture and look at it: `python test/online/look90.py name map,x,y,distance,hour` → `shots3d/name.jpg`.
- `test/online/old/` has about 380 one-time scripts. Ignore them.

## Where things are
- **Loop, player, saves:** `game.ts`. Units and buttons `core.ts` (a tile is `T = 16`). Moving `walk.ts`, `flight.ts`. Fights `brawl.ts`, `combat.ts`, `arts.ts` (special weapons), `streetarts.ts` (the same outside a fight). Hitting people in the street `punch.ts`, `react.ts`.
- **The street:** `world.ts` (collision, people), `traffic.ts`, `schedule.ts` (everybody's day), `law.ts` (crime, police), `vehicles.ts`.
- **Maps:** `maps.ts`, `maps2.ts`, `city.ts`, `park.ts`, `mountain.ts`, `outback.ts`; `widen.ts` makes the streets wide and lines them up.
- **Story:** `story.ts`, `story2.ts`, `story3.ts`, `missions.ts`, `between.ts`. Side jobs are `JOBS`. Scripts hang on `SCRIPTS`, systems on `HOOKS`.
- **Clothes:** `GEAR` and `SLOTS` in `data.ts`, `dress()` in `game.ts` (which piece where), `lookToCast` and `LEGS` in `r3d/chars.ts` (how it looks), shops in `wear.ts`. A new slot also goes into `dress()` in `net/coop.ts`.
- **Screen:** `ui.ts`, `kit.ts`, `hud.ts`, `pause.ts`, `worldmap.ts`, `inventory.ts`.
- **3D (`src/r3d/`):** `index.ts` (draws a frame), `world3d.ts` (builds an area), `props.ts`, `surfaces.ts` (ground), `chars.ts` + `fuse.ts` + `anim.ts` (people), `post.ts` (picture effects), `trips.ts` (what every drug does to the picture: no milk, no scribbles, one idea each), `bend.ts` (houses, trees and benches that change shape on a trip; things know their foot by `aBend`), `party3d.ts` (the floor, lamps and mirror ball of the secret party), `pace.ts` (keeps the speed).
- **Missions together:** `together.ts`.
- **The city by itself (9.1):** `party.ts` (secret party), `radio.ts` (pirate radio: `air(g)` is what the song does), `surprises.ts` (small scenes), `rumble.ts` (vibration), `ambient.ts` (birds, waves, wind; no crickets, he finds them annoying).
- **Skateboard (9.3):** `board.ts` (how it rolls), `skate.ts` (button, tricks, points, the hall `baths`, the job), `relief.ts` (floors that go up and down: `def.relief`), `r3d/skate3d.ts`. It's walking with another speed: no second movement system.
- **Prizes of the secret party (9.3):** `CARD`, `gifts` in `party.ts`, how they look in `r3d/glow.ts`. Never import `party.ts` from a file that loads early (menu, screen): the red doors disappear. Use a hook.
- **What you hear:** `songs.ts` (`Score.pick`). In the street the bass of a party comes first, then the radio. Under all that the main song (`ground`, `GROUND` = areas with another one).
- **A thing on a roof:** an object with `up`, its button is `HOOKS.roofAct`.
- **Online (`src/net/`):** `session.ts` (who hosts, saves), `line.ts` (how good a connection is), `coop.ts` (the street), `fight.ts`, `lobby.ts`, `rtc.ts`.
- **Windows program:** `app/main.cjs`, `files.cjs` (saves), `update.cjs` + `launcher.html`.

## How the one city works (new in 9.0, read before touching streets, 3D or online)
- Every area keeps its own map and its own coordinates. `near.ts` keeps the areas within 24 tiles awake and drawn at an offset, and builds those within 46 bit by bit.
- Walking over a border only changes numbers (`cross()`). Anything new that stores a position must be moved there too, or it jumps at the border.
- `asIf(g, n, f)` runs code as if you were in the area next door: `game.world`, `game.save.map` and `game.player` are swapped while it runs. Never `await` inside it.
- A `warp` with `seam` is an open street, not a door.
- **But every player can choose "Separate areas"** (Settings > City map, `apart()` in `near.ts`): then `near(g)` is empty and every border is a door. Anything new at a border must work both ways, and online with one of each (`co98.py`).
- Fights cross borders too (`nearTick` runs in a fight). Enemies turn back `LEASH` tiles from where it began (`brawl.ts`).
- Pinewood Ridge got 11 rows on top in 9.0.1. Saves without `wide: 2` are moved down once in `migrate()`.
- What you bump into is `FOOT` in `shapes.ts`, for people and players. A new prop bigger than a tile needs a footprint there.
- **Online:** the host runs his area and the awake ones around him. A guest runs the areas the host is far from. What a PC knows about an area hangs on its world (`Street` in `coop.ts`). When they meet, the street is handed over as it is (`offer`, `take_`, `toReal`). A new message about people or cars of one area must be added to `LOCAL`.
- **Who hosts:** the best connection (`net/line.ts`, rule 5 in `session.ts`), so it can be anybody and it can change. Never write code that counts on "the first player".
- **The clock** belongs to the host (`time_` in `coop.ts`). Never `save.time += dt`: use `game.pass()`. A script may add minutes (`save.time += 30`), that reaches everybody.
- `HOOKS.tick` runs at the host only. What depends on where THIS player stands or what he drives also goes into `HOOKS.own`. What a story hands out: `game.giveAll()`, `reward`, `giveGear`, `respect`. What belongs to one player is in `PERSONAL_FLAGS` (`campaign.ts`).
- **What you DO in a mission is done by everybody online:** `activity({...})` + `together(g, id)` in `together.ts` (Juniper's stones, the dance, the masts). Never set the flag of such a step yourself: `finish` does it once everybody has a `did_...`. A choice that each player makes for himself: `later(g, fn)`.
- A friend's scene never touches my camera or my feet: only the box with his words.
- Everybody online needs exactly the same file. Any change means everybody updates.

## Job number one: make it run faster
Measured on the owner's kind of card (RTX 3060) in 9.0.1: 57 to 60 pictures a second across the city, longest wait between two pictures 67 ms (was 750). **Measure first, change one thing, measure again, keep it only if it helped.**

How to measure:
1. Menu > Settings > `Speed readout`: pictures per second, slowest picture, processor ms, graphics card ms. Under 16.6 ms each is the goal. The log also gets one line per area.
2. Drive across the city along the wide streets and note where it stutters. Then Chrome's Performance panel on that spot.
3. `perf90.py` (draw calls, triangles, update time in six places), `hitch90.py` (the slowest steps while you cross the city), `mem90.py` (memory). `HTML=older.html` compares with an older build.

What is known (RTX 3060, window 1200x880, first visit):
- A normal frame takes 6 to 10 ms of processor time while driving.
- The next area is made ready in `syncNear` (`r3d/index.ts`): build steps, shaders, then the ground picture in pieces, 3 to 6 ms a frame. It's `cold` (not drawn) until all of it is there. Every long step belongs in a generator with a `yield`.
- Never let a shader be made while drawing: that's 100 to 700 ms. `warm(group)` asks for it ahead of time, `rehearse` does people and cars at the start.
- What's left, 20 to 45 ms each: a person seen for the first time (`makeChar`, about 20 ms), `makeWorld` + `settleWorld` (15 + 10 ms, already in two frames), a few build steps (xaravgi 65 and 79).
- Memory: about 450 MB more than 8.11, because up to ten areas are alive. The ground pictures are thrown away once they're on the card (`letGo`).
- The page is not minified (`minify: false` in `build.mjs`). Minified it would start faster, but check that nothing depends on names.

Don't make it faster by making it uglier. `pace.ts` already lowers sharpness by itself on a weak card.

## Before you say "done"
1. `npm run build` and `npm test` pass.
2. The playing tests for what you touched pass, then `quick`.
3. You looked at a picture of it.
4. It works for a guest online, not only for the host.
5. An old save still opens.

"Target crashed" in a playing test with an audio error before it means that a time limit (`timeout 100 python ...`) killed the browser. The game didn't crash.

These tests fail by chance now and then, `run.py` writes LUCK next to them: co21 "Bob is held", co23 car and police, co31 "Bob calls one", co35 "a flying kick", moves "throw" and "jump kick", chairs "Pick up" and "enemy picks one up", fishing needle.

## A release (he uploads it)
1. Raise `version` in `app/package.json`. Put the new lines on top of `app/notes.txt` (the launcher shows them). Add a section on top of `README.md` and correct this file if something here changed.
2. `run.py all`, then `npm run release`.
3. He uploads `out/release/latest.json` and `out/release/Daybreak.html` to the GitHub release and to the repo's main page, replacing the old two. The launcher takes the newer one. Limit: 25 MB per file through the website.
4. Only if `app/*.cjs`, the launcher or Electron changed: `npm run win`, then `node app/release.mjs` (without `game`), and `Daybreak-installer.exe` goes into the same release.

Repo: https://github.com/FoivosMastroleon/Daybreak-source--4- (public)

## Open
- Sound on real speakers, and the speed at full screen 1080p with a controller in a real evening of play: never measured.
- Online (9.0 to 9.1) was only tested with 2 and 3 players on one PC, bad lines simulated, not over the internet.
- The moon song: he said the moon "maybe needs some editing in terms of level". Too loud, too quiet or the wrong song? Ask him.
- The installer in the 9.0.1 release is new. It isn't in `latest.json`, so people who have the program keep their old one (it closes instead of restarting when you change the graphics style; it works). `node app/release.mjs` without `game` would send everybody the new one.
- Vibration was only tested with a pretend controller, never in a real hand.
- Later: Steam.
