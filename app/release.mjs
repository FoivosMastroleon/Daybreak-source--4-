// The files the launcher looks for, in out/release: node app/release.mjs   (what's new: app/notes.txt, one line each)
import { createHash } from 'crypto'; import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'fs'; import { fileURLToPath } from 'url';
const here = fileURLToPath(new URL('.', import.meta.url)), out = here + '../out/release/', sum = f => ({ sha256: createHash('sha256').update(readFileSync(f)).digest('hex'), size: statSync(f).size });
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const g = here + 'Daybreak.html', x = here + '../out/Daybreak-installer.exe', version = JSON.parse(readFileSync(here + 'package.json', 'utf8')).version, time = +/<meta name="daybreak" content="(\d+)">/.exec(readFileSync(g, 'utf8'))[1];
copyFileSync(g, out + 'Daybreak.html'); const j = { time, version, game: sum(g), notes: readFileSync(here + 'notes.txt', 'utf8').split('\n').map(l => l.trim()).filter(Boolean) };
if (existsSync(x) && process.argv[2] !== 'game') { copyFileSync(x, out + 'Daybreak-installer.exe'); j.program = { version, ...sum(x) }; }
writeFileSync(out + 'latest.json', JSON.stringify(j, null, 1)); console.log(j);
