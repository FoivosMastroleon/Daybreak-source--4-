# the game's own songs: which one plays where, joins, loudness, own list. Runs in real time without drawing. python3 song88.py [part]
import sys, base64
from h import *
import h, numpy as np
h.ARGS += ['--autoplay-policy=no-user-gesture-required']
JS = """() => {
 music.unlock(); const c = music.ctx; const bus = music.bus(); window.__rec = null; window.__peak = 0;
 const sp = c.createScriptProcessor(4096, 2, 2); const real = window.__end = music.bus(); real.connect(sp); sp.connect(c.destination);
 sp.onaudioprocess = e => { const a = e.inputBuffer.getChannelData(0), b = e.inputBuffer.getChannelData(1); if (window.__rec) { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = (a[i] + b[i]) / 2; __rec.push(o); } };
 window.__noTips = 1; game.ui.choice = null; let last = performance.now(); window.__live = setInterval(() => { const n = performance.now(), d = Math.min(0.05, (n - last) / 1000); last = n; if (game.ui.choice && game.ui.choice.opts[0] === 'NEW GAME') game.ui.choice = null; game.update(d); __input.endFrame(); window.__ticks = (window.__ticks||0)+1; }, 16);
 return [c.state, c.sampleRate]; }"""
async def setup(g):
    await g.E("window.music = window.music || game.music || window.__music"); print('audio', await g.E(JS))
    async def w(s): await g.pg.wait_for_timeout(int(s * 1000))
    g.w = w
    async def st(): return await g.E("(() => { const v = __score.cur; return v ? [v.id, v.whole ? 'whole' : 'loop', +v.pos()[0].toFixed(2), +v.out.gain.value.toFixed(3), Math.round(v.lp.frequency.value)] : null })()")
    g.now = st
    async def until(js, s=20):
        t = time.time()
        while time.time() - t < s:
            if await g.E(js): return round(time.time() - t, 2)
            await g.w(0.05)
        return None
    g.until = until
    async def rec(s):
        await g.E("window.__rec = []"); await g.w(s)
        d = await g.E("(() => { const a = __rec; window.__rec = null; let n = 0; for (const x of a) n += x.length; const o = new Float32Array(n); n = 0; for (const x of a) { o.set(x, n); n += x.length; } let s = ''; const u = new Uint8Array(o.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s) })()")
        return np.frombuffer(base64.b64decode(d), np.float32)
    g.rec = rec
def db(x): return round(float(10 * np.log10((x ** 2).mean() + 1e-12)), 1) if len(x) else None
OK = lambda n, c, *a: print(('ok   ' if c else 'BAD  ') + n, *a, flush=True)
async def places(g):
    await setup(g); await g.go('harbor', 5, 5)
    r = await g.E("(() => { const e = game.world.ents.find(e => e.id === 'rastaman'); return e && [e.x, e.y] })()"); print('rastaman at', r)
    for m, idw in [('moon', 'green'), ('dream', 'gaia'), ('cave', 'losing'), ('harbor', None), ('square', None)]:
        d = await g.E(f"(() => {{ try {{ game.busy=false; game.ui.say=null; game.loadMap('{m}', {r[0]+30 if m=='harbor' and r else 12}, 12, 'down'); game.fade=game.fadeTarget=0; return Object.keys(game.world.def).length }} catch (e) {{ return String(e) }} }})()")
        t = await g.until(f"{'__score.cur && __score.cur.id===' + repr(idw) if idw else '!__score.cur'}", 12); await g.w(3); n = await g.now(); x = await g.rec(2)
        OK(m, (n and n[0] == idw) if idw else n is None, 'started after', t, 's', n, db(x), 'dB', 'own list', await g.E("music.duck"))
    if r:
        for k in (1, 5, 8, 14):
            await g.E(f"(() => {{ const e = game.world.ents.find(e => e.id === 'rastaman'); game.loadMap('harbor', {r[0]}, {r[1]} + {k}, 'up'); game.fade=game.fadeTarget=0 }})()"); await g.w(2.5); print('  from Rastaman', k, 'tiles:', await g.now(), 'duck', await g.E("+music.duck.toFixed(2)"))
async def mix(g):   # how loud the other things are, each alone, at the settings a new player has
    def loud(x):   # like a meter: the loudest 0.4 seconds, and the peak
        k = int(44100 * .4); v = [db(x[i:i + k]) for i in range(0, max(1, len(x) - k), k // 4)]; return max(v), round(float(np.abs(x).max()), 3)
    await setup(g); await g.go('home', 3, 4); await g.w(2.5); print('settings (master, on)', await g.E("[music.master, music.enabled, __sfx.vol]"))
    for m, i, t in [('moon', 'green', 40), ('dream', 'gaia', 20), ('cave', 'losing', 190), ('harbor', 'nature', 20)]:
        await g.E(f"game.busy=false; game.loadMap('{m}', 6, 14, 'down'); game.fade=game.fadeTarget=0; game.ui.toasts=[]"); await g.until(f"__score.cur && __score.cur.id==='{i}'", 12); await g.E(f"(() => {{ const v = __score.cur; v.stop(0.05); __score.cur = null; __score.kept['{i}'] = {{pos: {t}, at: v.c.currentTime}}; const o = __score.pick.bind(__score); __score.pick = q => {{ const c = o(q); if (c) c.start = {t}; return c }}; window.__op = o; }})()"); await g.w(3.5); x = await g.rec(4); print('  song', i, await g.now(), db(x), 'dB', loud(x)); await g.E("delete __score.pick")
    await g.E("game.busy=false; game.loadMap('home', 3, 4, 'down'); game.fade=game.fadeTarget=0"); await g.w(4)
    for n in sys.argv[2:]:
        await g.w(0.6); await g.E("window.__rec = []"); await g.E(f"n => n.startsWith('say') ? __voice.speak('Mars', 'Hold on a second, I know that face. We have to talk about the money.') : __sfx.play(n)", n); x = await g.rec(1.2); print('  ', n, loud(x))
async def joins(g):   # the loops go round without a gap, a click or a missed beat
    await setup(g)
    from scipy.signal import correlate
    for m, i, seam in [('moon', 'green', 164.5716), ('dream', 'gaia', 187.5), ('cave', 'losing', 338.5691), ('harbor', 'nature', 186.0)]:
        await g.E(f"game.busy=false; game.loadMap('{m}', 6, 14, 'down'); game.fade=game.fadeTarget=0"); await g.E(f"(() => {{ const P = Object.getPrototypeOf(__score).pick; __score.pick = function (q) {{ const c = P.call(this, q); if (c) {{ c.start = {seam} - 7; c.vol = 0.5; }} return c }}; __score.kept = {{}}; if (__score.cur) {{ __score.cur.stop(0.02); __score.cur = null; }} }})()")
        await g.until(f"__score.cur && __score.cur.id==='{i}' && __score.cur.pos()[0] > {seam} - 4", 20); b0 = await g.E("[__score.cur.beat(), music.ctx.currentTime]"); x = await g.rec(8); b1 = await g.E("[__score.cur.beat(), music.ctx.currentTime, __score.cur.pos()[0], __score.cur.parts.length]"); bpm = {'green': 140, 'gaia': 128, 'losing': 140, 'nature': 160}[i]
        k = 441; e = np.array([db(x[j:j + k * 5]) for j in range(0, len(x) - k * 5, k * 5)]); d = np.abs(np.diff(x, 2)); lvl = [db(x[j:j + 22050]) for j in range(0, len(x) - 22050, 22050)]
        OK('join ' + i, abs((b1[0] - b0[0]) - (b1[1] - b0[1]) * bpm / 60) < 0.05 and e[2:-2].min() > -55, 'beats counted', round(b1[0] - b0[0], 2), 'should be', round((b1[1] - b0[1]) * bpm / 60, 2), 'quietest 50 ms', e[2:-2].min(), 'level each half second', lvl, 'sharpest step', round(float(d.max()), 3), 'at', round(float(d.argmax() / 44100), 2), 'usual', round(float(np.percentile(d, 99.9)), 3))
        await g.E("delete __score.pick")
async def scenes(g):
    await setup(g); await g.E("SAVE => 0", 0)
    # the player's own list: a made-up file
    await g.E("(() => { const r = 8000, n = r * 60, b = new ArrayBuffer(44 + n), v = new DataView(b), w = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, r, true); v.setUint32(28, r, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); for (let i = 0; i < n; i++) v.setUint8(44 + i, 128 + 60 * Math.sin(i * 0.35)); music.addFiles([new File([b], 'mine.wav', { type: 'audio/wav' })]); })()")
    own = lambda: g.E("[!music.el.paused, +music.el.currentTime.toFixed(1), +music.level.toFixed(3)]")
    await g.E("__songs.choose('both')"); await g.go('xaravgi', 20, 22); await g.w(4); a = await own(); OK('own list on the street', a[0] and a[2] > 0.2, a, await g.now())
    # a street fight
    await g.E("(() => { game.ui.toasts = []; const s = game.save.party[0]; s.level = 14; s.hp = 170; void game.runScript(async () => { window.__res = await game.startBattle([['goon', 3]], undefined, 0, undefined, { street: true }); }); })()")
    t = await g.until("__score.cur && __score.cur.id === 'electro'", 10); n = await g.now(); toast = await g.E("game.ui.toasts.map(t => t.text || t.t || JSON.stringify(t))"); await g.w(2); m = await own(); OK('street fight: Electro Ball', t is not None and n[2] < 13 and not m[0], 'after', t, 's', n, toast, 'own list waits', m)
    await g.w(3); x = await g.rec(3); print('     fight music', await g.now(), db(x), 'dB')
    await g.E("for (const b of game.brawl.bodies) if (b.side === 'foe') { b.f.hp = 0; b.hp = 0; b.state = 'down'; b.gone = true; }"); await g.until("!game.brawl", 12); await g.w(3); OK('after it: own list goes on where it was', (await g.now()) is None and (await own())[0] and (await own())[1] >= m[1], await own(), await g.E("window.__res"))
    # a boss doesn't get the street song
    # choices
    await g.E("localStorage.removeItem('daybreak-songs')")
    # the Mad Hippy, first time
    await g.E("game.set('ch2Start'); game.busy = false; game.loadMap('mountain', 10, 20, 'down'); game.fade = game.fadeTarget = 0; game.refreshNpcs && game.refreshNpcs()"); await g.w(4); print('     mountain before', await g.now(), await g.E("__score.bufs.has('losing')"))
    await g.E("(() => { const e = game.world.ents.find(e => e.id === 'madhippy'); window.__h = e && [e.x, e.y]; const S = window.__scripts || null; const f = (e.def && e.def.script) || 'madhippy'; game.player.x = game.player.fx = e.x; game.player.y = game.player.fy = e.y + 1; game.player.px = e.px; game.player.py = e.py + 16; game.player.dir = 'up'; game.player.faceA = -Math.PI / 2; const a = game.findAct(); window.__v = a && a.verb; a && a.run(); })()")
    print('     talk', await g.E("[__h, __v]")); await g.w(1.5); OK('first words: muffled', (await g.now() or [0])[0:2] == ['losing', 'whole'] and (await g.now())[4] < 3000, await g.now())
    for i in range(80):
        if await g.E("!!(game.ui.choice)"): break
        await g.E("__input.down('a')"); await g.w(0.08); await g.E("__input.up('a')"); await g.w(0.25)
        if i % 4 == 3: print('      ', await g.now(), (await g.E("game.ui.say && (game.ui.say.text || JSON.stringify(game.ui.say)).slice(0,60)")))
    OK('ear on the stone: open', (await g.now())[4] > 15000 and (await g.now())[1] == 'whole', await g.now(), await g.E("game.ui.choice && game.ui.choice.opts"))
    await g.E("__input.down('a')"); await g.w(0.08); await g.E("__input.up('a')")
    for i in range(60):
        if not await g.E("game.busy"): break
        await g.E("__input.down('a')"); await g.w(0.08); await g.E("__input.up('a')"); await g.w(0.2)
    p0 = await g.now(); await g.w(2); p1 = await g.now(); OK('afterwards it goes on, louder', p1[0] == 'losing' and p1[1] == 'whole' and p1[2] > p0[2], p0, p1, await g.E("game.flag('job_trance')"))
    await g.E("game.set('trPass'); psyb = __psy.beat; game.loadMap('cave', 13, 18, 'up')"); await g.w(3); n = await g.now(); b = await g.E("[psyb, __psy.beat, __psy.synth]"); OK('in the cave: the loop from 2:45', n[1] == 'loop' and 160 < n[2] < 170, n, b)
    await g.E("__psy.near; game.loadMap('mountain', 10, 20, 'down')"); await g.w(3); print('     back on the mountain', await g.now(), await g.E("[__psy.on, __psy.near]"))
    # what plays: only the game's / only mine
    P = "game.ui.choice = null; "
    await g.E("game.busy = false; game.loadMap('moon', 8, 14, 'down')"); await g.w(3); OK('both: moon has its song', (await g.now())[0] == 'green' and not (await own())[0], await g.now(), await own())
    await g.E("__songs.choose('mine')"); await g.w(4); OK('only mine: own list on the moon', (await g.now()) is None and (await own())[0], await own())
    await g.E("game.loadMap('cave', 8, 14, 'down')"); await g.w(3); OK('only mine: the cave keeps its song', (await g.now() or [0])[0] == 'losing', await g.now())
    await g.E("__songs.choose('game'); game.loadMap('home', 3, 4, 'down')"); await g.w(4); OK('only the game: silence at home', (await g.now()) is None and not (await own())[0], await own())
    await g.E("__songs.choose('both')"); await g.w(3); OK('both again: own list at home', (await own())[0], await own())
    await g.E("music.toggle(); game.loadMap('moon', 8, 14, 'down')"); await g.w(2); OK('music off: nothing', (await g.now()) is None and not (await own())[0], await own())
    await g.E("music.toggle()"); await g.w(3); OK('music on: the moon song', (await g.now() or [0])[0] == 'green', await g.now())
    # add the game's songs to your own list
    await g.E("(async () => { const b = await __score.file('nature'); music.addFiles([new File([b], __score.title('nature') + '.webm', { type: 'audio/webm' })]); })()"); await g.w(1); print('     list', await g.E("music.tracks.map(t => t.name)"))
    print('     memory: songs unpacked', await g.E("[...__score.bufs.entries()].map(([k, b]) => k + ' ' + Math.round(b.length * 8 / 1e6) + ' MB')"))
async def grid(g):   # the beat the game counts and the drum you hear are the same moment
    await setup(g); from scipy.signal import butter, sosfilt
    for i, bpm in [('losing', 140), ('green', 140), ('electro', 128), ('nature', 160), ('gaia', 128)]:
        r = await g.E(f"(async () => {{ const b = await __score.load('{i}'), s = __songs.SONGS['{i}'], d = b.getChannelData(0), a = Math.floor({{losing: 190, green: 40, electro: 15, nature: 30, gaia: 30}}['{i}'] * b.sampleRate), x = d.slice(a, a + b.sampleRate * 14); let t = ''; const u = new Uint8Array(x.buffer); for (let k = 0; k < u.length; k += 32768) t += String.fromCharCode.apply(null, u.subarray(k, k + 32768)); return [a / b.sampleRate, s.b0, btoa(t), b.sampleRate] }})()")
        x = np.frombuffer(base64.b64decode(r[2]), np.float32); sr = r[3]; y = np.abs(sosfilt(butter(2, [40, 150], 'band', fs=sr, output='sos'), x)); h1 = 32; e = np.sqrt((y[:len(y) // h1 * h1].reshape(-1, h1) ** 2).mean(1)); o = np.maximum(0, np.diff(np.convolve(e, np.ones(6) / 6, 'same')))
        t = r[0] + np.arange(len(o)) * h1 / sr; ph = (r[1] + t * bpm / 60) % 1; H = np.bincount((ph * 48).astype(int), o, 48); k = int(H.argmax()); c = (k + .5) / 48; c = c - 1 if c > .5 else c
        OK('grid ' + i, abs(c) * 60000 / bpm < 45, 'drum comes', round(c * 60000 / bpm), 'ms after the counted beat; clearness', round(float(H.max() / H.mean()), 1))
async def main(g):
    await globals()[sys.argv[1] if len(sys.argv) > 1 else 'places'](g)
if __name__ == '__main__': run(main)
