import sys; sys.path.insert(0, '/home/claude'); from h import *
calm="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    E=g.E
    await g.go('xaravgi', 14, 12, 15, 7, "game.startBattle = async () => {};")
    await E("(() => { const b = game.world.def.objs.find(o => o.t === 'bench'); "+calm+" __sit(game, b); for (let i = 0; i < 90; i++) { "+calm+" game.world.ents.forEach(e => { if (Math.abs(e.x-14) < 3) e.hidden = true; }); game.update(1/30); __input.endFrame(); } game.player.sitPose = 0; __seat.pose = 0; __seat.poseT = 99; })()"); await g.shot('ms', 12)
    print(await E("""(() => { const it = game.r3d.insts.get(game.player), k = it.k, out = {}; const V = it.k.root.position.constructor; const wp = o => { const v = new V(); o.getWorldPosition(v); return [v.x, v.y, v.z].map(q => +q.toFixed(3)); };
      out.root = wp(k.root); for (const n of Object.keys(k)) { const o = k[n]; if (o && o.isObject3D) out[n] = wp(o); else if (Array.isArray(o) && o[0]?.isObject3D) out[n] = o.map(wp); }
      // vertices of the character: lowest/most back per body part
      const parts = {}; k.root.traverse(o => { if (!o.isMesh || !o.geometry?.attributes?.position) return; const p = o.geometry.attributes.position, v = new V(); let a = [9,9,9], b = [-99,-99,-99]; for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); o.localToWorld(v); [v.x,v.y,v.z].forEach((q, j) => { a[j] = Math.min(a[j], q); b[j] = Math.max(b[j], q); }); } let n = o.name || o.parent?.name || '?'; parts[n + '#' + o.id] = [a.map(q=>+q.toFixed(2)), b.map(q=>+q.toFixed(2))]; });
      const b = game.world.def.objs.find(o => o.t === 'bench'); return JSON.stringify({ out, parts, bench: [b.x*1.5, b.y*1.5] }); })()"""))
run(f)
