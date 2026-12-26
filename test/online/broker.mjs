import { Aedes } from 'aedes'; import http from 'http'; import { WebSocketServer, createWebSocketStream } from 'ws';
const a = await Aedes.createBroker(); const s = http.createServer(), w = new WebSocketServer({ server: s, handleProtocols: () => 'mqtt' }); let bytes = 0, plain = false;
w.on('connection', c => { const st = createWebSocketStream(c); a.handle(st); });
a.on('publish', (p, c) => { if (!c) return; bytes += p.payload.length; if (/sdp|DAYBREAK|here/.test(p.payload.toString('latin1'))) plain = true; console.log(p.topic, p.payload.length, plain ? 'READABLE' : 'scrambled'); });
a.on('client', c => console.log('client', c.id)); a.on('clientDisconnect', c => console.log('gone', c.id)); a.on('connectionError', (c, e) => console.log('ERR', e.message)); a.on('clientError', (c, e) => console.log('ERR', e.message));
s.listen(+process.argv[2] || 18883, '127.0.0.1', () => console.log('up'));
