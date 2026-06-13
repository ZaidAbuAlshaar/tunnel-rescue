import { createServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { GameRoom } from './GameRoom.js';
import type { C2S } from '../shared/types.js';

const PORT = 3131;

// HTTP server doubles as WebSocket upgrade target and health-check endpoint
// so Playwright's webServer can poll it before running tests.
const http = createServer((req, res) => {
  res.writeHead(req.url === '/health' ? 200 : 404);
  res.end(req.url === '/health' ? 'ok' : '');
});

const wss = new WebSocketServer({ server: http });

const rooms      = new Map<string, GameRoom>();
const clientMeta = new WeakMap<WebSocket, { room: GameRoom; role: 'p1' | 'p2' }>();

function genCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    let msg: C2S;
    try { msg = JSON.parse(raw.toString()); } catch { return; }

    if (msg.t === 'createRoom') {
      let code = genCode();
      while (rooms.has(code)) code = genCode();
      const room = new GameRoom(code, ws);
      rooms.set(code, room);
      clientMeta.set(ws, { room, role: 'p1' });
      ws.send(JSON.stringify({ t: 'roomCreated', code, role: 'p1' }));

    } else if (msg.t === 'joinRoom') {
      const code = msg.code.trim().toUpperCase();
      const room = rooms.get(code);
      if (!room)         { ws.send(JSON.stringify({ t: 'error', msg: 'الغرفة غير موجودة' })); return; }
      if (room.isFull()) { ws.send(JSON.stringify({ t: 'error', msg: 'الغرفة ممتلئة' }));     return; }
      room.addP2(ws);
      clientMeta.set(ws, { room, role: 'p2' });
      ws.send(JSON.stringify({ t: 'roomJoined', role: 'p2' }));

    } else if (msg.t === 'startGame') {
      const meta = clientMeta.get(ws);
      if (meta?.role === 'p1') meta.room.startGame();

    } else if (msg.t === 'input') {
      clientMeta.get(ws)?.room.receiveInput(ws, msg.input);
    }
  });

  ws.on('close', () => {
    const meta = clientMeta.get(ws);
    if (!meta) return;
    meta.room.handleDisconnect(ws);
    rooms.delete(meta.room.code);
    clientMeta.delete(ws);
  });
});

http.listen(PORT, () => {
  console.log(`Game server listening — ws://localhost:${PORT}`);
  console.log(`Health check         — http://localhost:${PORT}/health`);
});
