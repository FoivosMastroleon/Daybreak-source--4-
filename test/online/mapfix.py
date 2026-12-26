def ed(f,pairs):
    s=open('/home/claude/xaravgi/src/'+f).read()
    for a,b in pairs:
        if a not in s: print('NOT IN',f,a[:110]); continue
        s=s.replace(a,b,1)
    open('/home/claude/xaravgi/src/'+f,'w').write(s)
# the mountain beside the forest, not on top of it: the city stays big on the map
ed('worldmap.ts',[("while (hit()) y--; out.set(id,","while (hit()) y--; if (id === 'mountain' && out.has('forest')) { const p = out.get('forest')!; out.set(id, { id, x: p.x - F.w - 6, y: p.y + p.h - F.h, w: F.w, h: F.h, name: F.name }); continue; } out.set(id,")])
ed('inventory.ts',[("    case 'cactus':","    case 'rune': g.fillStyle = '#6a7078'; g.beginPath(); g.moveTo(cx - 0.62 * s, cy + 0.95 * s); g.lineTo(cx - 0.7 * s, cy - 0.35 * s); g.quadraticCurveTo(cx - 0.45 * s, cy - 1.05 * s, cx + 0.1 * s, cy - 1.0 * s); g.quadraticCurveTo(cx + 0.7 * s, cy - 0.9 * s, cx + 0.66 * s, cy - 0.2 * s); g.lineTo(cx + 0.6 * s, cy + 0.95 * s); g.closePath(); g.fill(); g.strokeStyle = c; g.lineWidth = 0.17 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 0.05 * s, cy + 0.6 * s); g.lineTo(cx - 0.05 * s, cy - 0.65 * s); g.lineTo(cx + 0.32 * s, cy - 0.3 * s); g.lineTo(cx - 0.05 * s, cy + 0.02 * s); g.moveTo(cx - 0.05 * s, cy - 0.65 * s); g.lineTo(cx - 0.4 * s, cy - 0.3 * s); g.stroke(); break;\n    case 'cactus':")])
ed('mountain.ts',[("icon: 'tab', color: '#3ac0d8'","icon: 'rune', color: '#4ae8ff'")])
