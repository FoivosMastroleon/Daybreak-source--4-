// Getting the newest game by itself. latest.json says what is newest; the game page (3 MB) or, rarely, the whole program is fetched and checked against it.
const fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const FILE = 'latest.json', GAME = 'Daybreak.html', PROGRAM = 'Daybreak-installer.exe', MB = 1048576;

/** where the files are kept: a GitHub project, as plain files in it or as its newest Release */
const places = repo => /^[\w.-]+\/[\w.-]+$/.test(repo || '') ? [`https://raw.githubusercontent.com/${repo}/main/`, `https://github.com/${repo}/releases/latest/download/`] : [];
const older = (a, b) => { const p = String(a).split('.').map(Number), q = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((p[i] || 0) !== (q[i] || 0)) return (p[i] || 0) < (q[i] || 0); return false; };
const file = (f, max) => !!f && /^[0-9a-f]{64}$/.test(f.sha256) && Number.isInteger(f.size) && f.size > 0 && f.size <= max;

/** a virus scanner may hold a fresh file for a moment */
const move = async (a, b) => { for (let i = 0; ; i++) try { fs.renameSync(a, b); return; } catch (e) { if (i > 8) throw e; await new Promise(r => setTimeout(r, 250)); } };

class Updater {
  /** o: { bases, home (the program's own folder), fetch, when(file) = build time of a page, version = this program's } */
  constructor(o) { Object.assign(this, { wait: 6000, stall: 20000 }, o); this.memo = path.join(this.home, 'update.json'); this.m = {}; try { this.m = JSON.parse(fs.readFileSync(this.memo, 'utf8')) || {}; } catch { /* the first time */ } }
  note(x) { Object.assign(this.m, x); try { fs.writeFileSync(this.memo, JSON.stringify(this.m)); } catch { /* it asks again next time */ } }

  /** the newest list among the places that answer; null = nobody did */
  async look() {
    const one = async base => {
      const c = new AbortController(), t = setTimeout(() => c.abort(), this.wait);
      try { const r = await this.fetch(base + FILE, { signal: c.signal, cache: 'no-store' }); if (!r.ok) return null; const s = await r.text(); if (s.length > 100000) return null; const j = JSON.parse(s); return Number.isInteger(j.time) && file(j.game, 60 * MB) ? { ...j, base } : null; } catch { return null; } finally { clearTimeout(t); }
    };
    const l = (await Promise.all(this.bases.map(one))).filter(Boolean); return l.length ? l.reduce((a, b) => b.time > a.time ? b : a) : null;
  }
  /** what this PC needs: 'program', 'game' or null */
  need(j, now) {
    const p = j.program; if (p && file(p, 400 * MB) && /^\d+\.\d+\.\d+$/.test(p.version) && older(this.version, p.version) && !(this.m.program === p.version && this.m.tries >= 2)) return 'program';
    return j.time > now && this.m.bad !== j.time ? 'game' : null;
  }
  async get(url, f, to, tell) {
    const c = new AbortController(); let t = setTimeout(() => c.abort(), this.stall), n = 0; const h = createHash('sha256'), tmp = to + '.new', out = fs.openSync(tmp, 'w'); let good = false;
    try {
      const r = await this.fetch(url, { signal: c.signal, cache: 'no-store' }); if (!r.ok || !r.body) throw new Error('answer ' + r.status);
      for (const rd = r.body.getReader(); ;) { const { done, value } = await rd.read(); if (done) break; clearTimeout(t); t = setTimeout(() => c.abort(), this.stall); n += value.length; if (n > f.size) throw new Error('too long'); h.update(value); fs.writeSync(out, value); tell(n, f.size); }
      if (n !== f.size || h.digest('hex') !== f.sha256) throw new Error('not the right file'); fs.fsyncSync(out); good = true;
    } finally { clearTimeout(t); c.abort(); fs.closeSync(out); if (!good) try { fs.unlinkSync(tmp); } catch { /* the next one overwrites it */ } }
    return tmp;
  }
  async game(j, tell) {
    const to = path.join(this.home, GAME), tmp = await this.get(j.base + GAME, j.game, to, tell);
    if (this.when(tmp) !== j.time) { fs.unlinkSync(tmp); throw new Error('not that version'); } await move(tmp, to); this.note({ trying: j.time, starts: 0 });
  }
  async program(j, tell) {
    this.note({ tries: this.m.program === j.program.version ? (this.m.tries || 0) + 1 : 1, program: j.program.version }); const d = path.join(this.home, 'update'); fs.mkdirSync(d, { recursive: true });
    const to = path.join(d, PROGRAM); let last; for (const b of [j.base, ...this.bases.filter(x => x !== j.base)]) try { await move(await this.get(b + PROGRAM, j.program, to, tell), to); return to; } catch (e) { last = e; } throw last;   // the installer is too big for the files of a project: it is usually in the Release
  }
  /** a new page that failed to start twice is put away, and the one before it is used */
  starting(time) { if (this.m.trying !== time) return; if ((this.m.starts || 0) >= 2) { this.note({ bad: time, trying: 0 }); try { fs.unlinkSync(path.join(this.home, GAME)); } catch { /* */ } } else this.note({ starts: (this.m.starts || 0) + 1 }); }
  started() { if (this.m.trying) this.note({ trying: 0, starts: 0 }); }
}
module.exports = { Updater, places, older, FILE, GAME, PROGRAM };
