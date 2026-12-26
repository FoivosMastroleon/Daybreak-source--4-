import sys; sys.path.insert(0, '/home/claude'); from h import *
MAPS = ['xaravgi','avenue','panorama','kormazSt','petarSt','paliatzi']
async def f(g):
    print(await g.E("""() => { const out = []; const T = 16, OPP = [['up',0,-1],['down',0,1],['left',-1,0],['right',1,0]];
      const calm = () => { game.busy = false; game.ui.say = null; game.ui.choice = null; game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null; };
      game.onStep = () => {}; game.startBattle = async () => {}; 
      for (const m of %s) { calm(); game.loadMap(m, 1, 1, 'down'); game.fade = game.fadeTarget = 0; const w = game.world, p = game.player, put = (x, y) => { p.x = x; p.y = y; p.px = x*16; p.py = y*16; p.moving = false; p.jumpT = 0; p.z = p.zFrom = w.perchAt(x, y) > 2.5 ? w.perchAt(x, y) : 0; };
        let sits = 0, bad = [];
        for (const b of w.def.objs.filter(o => o.t === 'bench')) { const c = [[b.x,b.y+1],[b.x+1,b.y+1],[b.x-1,b.y],[b.x+2,b.y],[b.x,b.y-1],[b.x+1,b.y-1]].filter(q => !w.blocked(q[0], q[1], p)); if (!c.length) { bad.push('noaccess ' + b.x + ',' + b.y); continue; }
          for (const q of [c[0], c[c.length-1]]) { put(q[0], q[1]); calm(); __sit(game, b); let t = 0; while (__seat.st !== 'sit' && t++ < 200) { calm(); game.update(1/30); __input.endFrame(); } if (__seat.st !== 'sit') { bad.push('stuck ' + __seat.st); __seat.st = 'off'; continue; } __input.down('a'); game.update(1/30); __input.endFrame(); __input.up('a'); t = 0; while ((__seat.st !== 'off' || p.moving) && t++ < 200) { calm(); game.update(1/30); __input.endFrame(); } if (w.blocked(p.x, p.y, p) || __seat.st !== 'off') bad.push('exit ' + b.x + ',' + b.y + ' ' + __seat.st); sits++; } }
        let roofs = 0, drops = 0, noway = 0, leaps = 0, bads = 0; const reach = new Set(), seenRoof = new Set();
        // rooftop components: is there any way down from every one of them?
        const P = (x, y) => x < 0 || y < 0 || x >= w.w || y >= w.h ? 0 : w.perchAt(x, y), comps = [];
        for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { if (P(x,y) <= 2.5 || seenRoof.has(y*w.w+x)) continue; const st = [[x,y]], cells = []; seenRoof.add(y*w.w+x); while (st.length) { const [a,b] = st.pop(); cells.push([a,b]); for (const [,dx,dy] of OPP) { const X=a+dx,Y=b+dy,k=Y*w.w+X; if (P(X,Y) > 2.5 && Math.abs(P(X,Y)-P(a,b)) < 0.6 && !seenRoof.has(k)) { seenRoof.add(k); st.push([X,Y]); } } } comps.push(cells); }
        for (const cells of comps) { roofs++; let down = 0; for (const [x,y] of cells) for (const [d,dx,dy] of OPP) { if (P(x+dx,y+dy) > 2.5) continue; game.drugT.coke = 0; game.zoapT = 0; game.save.party[0].hp = 60; calm(); put(x, y); p.dir = d; game.dropAt = y*w.w+x; game.dropT = game.clock; game.jump(); if (!p.moving) continue; const roofTo = p.z > 2.5; let t = 0; while (p.moving && t++ < 200) { game.world.update && 0; calm(); game.update(1/30); __input.endFrame(); } if (!roofTo) { drops++; down++; if (w.blocked(p.x, p.y, p) || game.save.party[0].hp < 1) bads++; } else leaps++; p.crumple = 0; } if (!down) { noway++; bad.push('nodrop@' + cells[0]); } }
        out.push(m + ': sits ' + sits + ' roofs ' + roofs + ' drops ' + drops + ' leaps ' + leaps + ' without a drop ' + noway + ' badland ' + bads + ' ' + bad.join(' | ')); }
      return out.join('\\n'); }""" % json.dumps(MAPS)))
run(f)
