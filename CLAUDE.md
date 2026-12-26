# Daybreak: notes for Claude Code

Read this first. It is how the project works and how the owner likes to work. README.md has the full history of every version and where each feature lives.

## The owner
- Foivos. He writes short, informal English ("bro", "go", typos) and is often away from the screen.
- Answer short and plain. No jargon, no long reports. Say what changed, what he has to do (numbered steps if any), and what is not tested.
- When he says "go" or "do the next phase", carry on without asking for approval between steps. Ask only when a choice can't be undone or is really his to make.
- When he reports a bug, believe him and look at the code. Don't answer that nothing changed before you have checked against his description: one time the cause was his controller's button order, not the code.
- Never commit or push unless he asks. He uploads releases himself on GitHub.

## Content rules (always)
- English only. Set in Port Mercy, USA, with American names. A satirical, GTA-like story.
- Never put copyrighted music in the game. Players load their own songs with the Music button.
- The character DrLove is loosely inspired by a real rapper. Never name that rapper anywhere in the game or the docs.
- No protected characters, real brands or logos.
- Drugs stay fictional and satirical: no real recipes, doses or how-to.

## What it is
A browser game in TypeScript with no engine, using three.js 0.170 for 3D. It has real-time brawls, driving, police, a 7-chapter story and side jobs. It ships as one self-contained HTML file (`dist/index.html`, about 3.3 MB) and as a Windows program (Electron, in `app/`).

Online co-op: 2 or 3 friends, peer to peer over WebRTC, one of them hosting. There is no server to rent. If the host leaves, another player takes over. Every PC keeps its own saves.

## Commands
- `npm install`, then `npm install --prefix app` once.
- `npm run build`: checks the types and writes `dist/index.html`. Always run it after changes.
- `npm test`: 23 tests for the co-op rules and the save files. They must pass.
- `node test/update.test.cjs`: 20 tests for the updater.
- `npm run win`: builds `out/Daybreak-installer.exe`. On Windows it runs directly; on Linux it needed Wine.
- Open `dist/index.html` in Chrome to play. The claude.ai copy of the game can't connect online; a file or the program can.

## Layout (the main places)
- `src/game.ts`: the Game class, with the frame loop, maps, saves and rendering (`resize()`, `renderMe()`).
- `src/core.ts`: units and input. A tile is `T = 16` px. The picture is always 176 high (`LH`); its width `LW` follows the screen from 240 to 420 (`setWide`). Also the keyboard map, controllers (`pollPads`, `padButton`, the `PAD` table by situation) and player 2.
- `src/padread.ts`: reads any controller's button order (standard, DirectInput, unknown Xbox) and runs Menu > Controls > Set up, which saves a layout per controller in localStorage.
- `src/ui.ts`: text and boxes. `Hi.narrow()` draws menus in a centred 240-wide column on wide screens.
- `src/screen.ts`: full screen (F11, Alt+Enter, Settings, a browser button).
- `src/story.ts`, `story2.ts`, `story3.ts`, `missions.ts`: the story, objectives and mission films. `questTarget()` at the end of story2 drives the guide arrow.
- `src/brawl.ts`: fights. `world.ts`, `walk.ts`: collisions and jumping. `maps.ts`, `maps2.ts`: maps. `src/r3d/`: the 3D renderer.
- `src/pause.ts`: the menu tabs (Game, Map, Items, Crew, Jobs, People, Respect, Settings, Controls).
- `src/net/`: co-op. `lobby.ts` (codes, Continue), `session.ts` (host election, takeover), `coop.ts` (what each PC simulates), `fight.ts`, `campaign.ts`, `backup.ts`. Meeting goes through public MQTT brokers (`post.ts`, `meet.ts`).
- `src/disk.ts`: saves go to browser storage, or to real files in the Windows program (`window.desk`).
- `app/`: the Windows program. `main.cjs` (window, closing, full screen), `preload.cjs` (the only bridge to the page), `files.cjs` (saves), `update.cjs` + `launcher.html` (self-update), `release.mjs`, `updates.json` (which GitHub repo).

## Things that must not break
- **Same version for everyone online.** `build.mjs` stamps a fingerprint (`BUILD`); players with different files can't connect. Any change means a new release for everyone.
- **Old saves.** Add new flags with safe defaults; `migrate()` in game.ts upgrades old saves. Never rename save keys.
- **Single player.** It must still be possible to finish the story after every change.
- **Wide screens.** Check new screens at 16:9, ultra-wide and the narrow 240 shape. Use `LW`/`LH`, never fixed 240/176, and put menus inside `Hi.narrow`.
- **The launcher** must never block the game: no internet, a slow download or a bad file means the version that is there starts.

## Releasing an update (the owner uploads it)
1. Raise `version` in `app/package.json` (it is also written into the page).
2. Write `app/notes.txt`: one short line per change. The launcher shows these lines.
3. `npm run build`, copy `dist/index.html` to `app/Daybreak.html`, then `node app/release.mjs game`. That writes `out/release/latest.json` and `Daybreak.html`.
4. Tell him to upload those two files to the GitHub release: open it, click the pencil, replace the old two, Update release. Also put them on the repo's main page. The launcher checks both places and takes the newer one.
5. Only if `app/*.cjs`, the launcher or Electron changed: `npm run win`, then `node app/release.mjs` (without `game`). The launcher then downloads and installs the new installer by itself. `Daybreak-installer.exe` must be added to the same release.

Repo: https://github.com/FoivosMastroleon/Daybreak-source--4- (public). Installer link for friends: `.../releases/latest/download/Daybreak-installer.exe`.

## Tests in test/online (Python + Playwright)
They drive the real game in Chrome: co-op scenarios with 2 or 3 players on bad connections (`co*.py`), whole-story bots (`sbot.py` for one player, `co17.py` for two), controllers (`pad3.py`), the Windows program (`app1.py`–`app4.py`) and wide screens (`wide.py`). They were written on Linux and still have Linux paths (`/home/claude/...`, `/usr/bin/google-chrome`) in `h.py`, `net_h.py` and `app1.py`. Change those paths before running them on Windows. Some need the local MQTT broker (`broker.mjs`).

## Open points
- Not yet tried: the public MQTT brokers from two different homes with this version, and a full update of the program itself (a new installer through the launcher) on a real Windows PC. Game updates through the launcher work: the owner confirmed it.
- The story bots skip the driving missions; those were tested separately.
- Unanswered question to the owner: keep the hero's name "Mars", or bring back "Marmito"?
