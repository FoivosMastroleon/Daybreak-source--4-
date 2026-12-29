// Bundles the TypeScript game + the Barlow UI fonts (road-sign lettering, OFL) into ONE self-contained HTML file: dist/index.html
import { build } from 'esbuild';
import { createHash } from 'crypto';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'fs';

const r = await build({ entryPoints: ['src/main.ts'], bundle: true, minify: false, format: 'iife', target: 'es2020', write: false });
const raw = r.outputFiles[0].text, js = raw.replace("@@BUILD@@", createHash('sha256').update(raw).digest('hex').slice(0, 10));   // co-op: both PCs must run the same file
const face = (fam, w, st, f) => `@font-face{font-family:"${fam}";font-style:${st};font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${readFileSync('src/fonts/' + f).toString('base64')}) format("woff2");}`;
const fonts = [['PM Sign', '700', 'normal', 'barlow-condensed-latin-700-normal.woff2'], ['PM Sign', '800', 'italic', 'barlow-condensed-latin-800-italic.woff2'], ['PM Text', '500', 'normal', 'barlow-semi-condensed-latin-500-normal.woff2'], ['PM Text', '600', 'normal', 'barlow-semi-condensed-latin-600-normal.woff2'], ['PM Text', '700', 'normal', 'barlow-semi-condensed-latin-700-normal.woff2']].map(a => face(...a)).join('');
// the songs (src/songs.ts) travel inside the page as text, so the game stays one file and works without the internet
const songs = readdirSync('music').filter(f => f.endsWith('.webm')).sort().map(f => `<script type="text/plain" id="song-${f.slice(0, -5)}">${readFileSync('music/' + f).toString('base64')}</script>`).join('\n');
const html = readFileSync('src/index.html', 'utf8')
  .replace('<script>/*GAME*/</script>', () => songs + '\n<script>/*GAME*/</script>')
  .replace('/*FONTS*/', () => fonts)
  .replace('/*GAME*/', () => js)
  .replace('@@VERSION@@', () => JSON.parse(readFileSync('app/package.json', 'utf8')).version)
  .replace('@@TIME@@', () => String(Date.now()));   // the Windows program takes the newest page it finds
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
