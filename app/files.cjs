// Saves as files: one file per name. A file is written next to the old one, pushed to the disk and then swapped in, so a power cut leaves
// either the old save or the new one, never half of one. The version before it stays as .bak.
// The campaigns are written every second, in two turns with checksums (store.ts), so those are written in
// place and don't wait for the disk: that would cost a frame. (Windows doesn't let you swap a file while it's being pushed to the disk.)
const fs = require('fs'), path = require('path');
const NAME = /^[A-Za-z0-9_-]{1,120}$/, MAX = 20 * 1024 * 1024;
class Files {
  constructor(dir) { this.dir = dir; this.busy = new Set(); fs.mkdirSync(dir, { recursive: true }); }
  file(k) { if (!NAME.test(k)) throw new Error('bad name'); return path.join(this.dir, k + '.json'); }
  read(f) { try { return fs.readFileSync(f, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } }
  get(k) { const f = this.file(k), s = this.read(f); return s !== null && s !== '' ? s : this.read(f + '.bak'); }
  set(k, v) {
    const f = this.file(k); if (v.length > MAX) throw new Error('too big'); if (/^daybreak-co-c.*-[01]$/.test(k)) { fs.writeFileSync(f, v, 'utf8'); this.push(f); return; }
    const t = f + '.new', h = fs.openSync(t, 'w'); try { fs.writeFileSync(h, v, 'utf8'); fs.fsyncSync(h); } finally { fs.closeSync(h); }
    try { fs.copyFileSync(f, f + '.bak'); } catch { /* there was none */ }
    for (let i = 0; ; i++) try { fs.renameSync(t, f); return; } catch (e) { if (i > 20 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15); }   // a virus scanner may be looking at it
  }
  /** onto the disk, whenever it has time */
  push(f) { if (this.busy.has(f)) return; this.busy.add(f); const end = () => this.busy.delete(f); fs.open(f, 'r+', (e, h) => { if (e) end(); else fs.fsync(h, () => fs.close(h, end)); }); }
  del(k) { const f = this.file(k); for (const x of [f, f + '.bak']) try { fs.unlinkSync(x); } catch { /* gone */ } }
  keys() { return [...new Set(fs.readdirSync(this.dir).map(n => /^([A-Za-z0-9_-]{1,120})\.json(\.bak)?$/.exec(n)).filter(Boolean).map(m => m[1]))]; }
}
module.exports = { Files };
