import sys; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    E=g.E
    await g.go('xaravgi', 18, 34, 15, None, "game.save.wanted = 0;")
    # every new person, each menu option, twice
    print(await E("""(async () => { const out = []; const ps = __sched.WHO.filter(w => /^nb_/.test(w.def?.script || '')); const S = {}; game.save.bag.koulouri = 5;
      game.wait = async () => {}; game.fadeTo = async () => {}; let said = 0; const say0 = game.say; game.say = async (t, w) => { if (typeof t !== 'string' || !t) throw new Error('bad text ' + t); said++; }; game.startBattle = async (t) => { out.push('fight ' + JSON.stringify(t)); return 'win'; }; game.shop = async (i) => { for (const k of i) if (!ITEMS_[k]) out.push('no item ' + k); };
      const T = window.__hooks || {}; for (const w of ps) for (let opt = 0; opt < 3; opt++) { game.save.money = 500; let n = 0; game.ask = async (t, o) => { said++; n++; return n > 1 ? o.length - 1 : Math.min(opt, o.length - 1); }; game.save.party[0].hp = 10 + opt * 30; try { await __scripts['nb_' + w.id](game, { id: w.id, def: w.def }); } catch (e) { out.push(w.id + ' ' + opt + ': ' + e.message); } }
      out.push('people ' + ps.length + ' lines ' + said + ' money ' + game.save.money); 
      // rematch cycle
      const z = __sched.WHO.find(w => w.id === 'thanasis'), e = { id: 'thanasis', x: game.player.x, y: game.player.y - 1, dir: 'down', def: z.def }; game.ask = async () => 0; game.save.time = 5000;
      await game.trainerEncounter(e); out.push('beaten, rematch in ' + (game.rematchIn(z.def.trainer)/1440).toFixed(1) + 'd'); game.save.time += 5*1440; out.push('later ' + game.rematchIn(z.def.trainer)); await game.rematch(e, false); await (game.save.time += 5*1440, game.rematch(e, false)); out.push(JSON.stringify(game.save.flags.rematch));
      for (const h of [2, 9, 13, 18, 22]) out.push(h + 'h: ' + ['gioni','kioskman','thanasis','soroupisH','bino','eleni','couple'].map(k => k + '=' + __sched.nowLine((game.save.time = h*60 + 1440*9, game.clock += 1, game), k)).join(' | '));
      return out.join('\\n'); })()"""))
run(f)
