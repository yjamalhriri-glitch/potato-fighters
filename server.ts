import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'potato-db.json');

interface StoredProfile {
  id: string;
  syncCode: string;
  pin: string;
  displayName: string;
  potatoCoins: number;
  bossCoins: number;
  equippedSkinId: string;
  equippedWeaponId: string;
  unlockedSkinIds: string[];
  unlockedWeaponIds: string[];
  upgrades: Record<string, number>;
  mmr: number;
  wins: number;
  losses: number;
  storyClearedChapter: number;
  dailyStreak: number;
  lastDailyClaimDate: string | null;
  tournamentWins: number;
  tournamentWeekId: string;
  tournamentStage: number;
  friends: Array<{ id: string; name: string; syncCode: string; rankTier: string; mmr: number }>;
  updatedAt: number;
}

interface StoredLeaderboardEntry {
  id: string;
  displayName: string;
  mmr: number;
  rankTier: string;
  wins: number;
  losses: number;
  storyClearedChapter: number;
  equippedSkinId: string;
  equippedWeaponId: string;
  tournamentWins: number;
}

interface DatabaseShape {
  profiles: Record<string, StoredProfile>;
  leaderboard: StoredLeaderboardEntry[];
  tournamentTop: Array<{ displayName: string; wins: number; mmr: number }>;
}

function getRankTier(mmr: number): string {
  if (mmr >= 2100) return 'Mythic Yukon';
  if (mmr >= 1750) return 'Diamond Tater';
  if (mmr >= 1450) return 'Platinum Mash';
  if (mmr >= 1200) return 'Gold Hash';
  if (mmr >= 1000) return 'Silver Fry';
  return 'Bronze Spud';
}

function getCurrentWeekId(): string {
  const now = new Date();
  const startOfYear = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  const days = Math.floor((now.getTime() - startOfYear.getTime()) / 86400000);
  const weekNum = Math.ceil((days + startOfYear.getUTCDay() + 1) / 7);
  return `${now.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

function getWeekEndTimestamp(): number {
  const now = new Date();
  const day = now.getUTCDay(); // 0=Sun..6=Sat
  const daysUntilNextMon = day === 0 ? 1 : 8 - day;
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysUntilNextMon, 0, 0, 0));
  return end.getTime();
}

function createInitialDatabase(): DatabaseShape {
  const seededLeaderboard: StoredLeaderboardEntry[] = [
    { id: 'seed-1', displayName: 'YukonSovereign', mmr: 2240, rankTier: 'Mythic Yukon', wins: 142, losses: 24, storyClearedChapter: 6, equippedSkinId: 'skin-100', equippedWeaponId: 'weapon-100', tournamentWins: 5 },
    { id: 'seed-2', displayName: 'CrispyKensei', mmr: 1980, rankTier: 'Diamond Tater', wins: 118, losses: 31, storyClearedChapter: 6, equippedSkinId: 'skin-092', equippedWeaponId: 'weapon-091', tournamentWins: 3 },
    { id: 'seed-3', displayName: 'TaterTempest', mmr: 1845, rankTier: 'Diamond Tater', wins: 96, losses: 28, storyClearedChapter: 6, equippedSkinId: 'skin-084', equippedWeaponId: 'weapon-077', tournamentWins: 2 },
    { id: 'seed-4', displayName: 'HashbrownHero', mmr: 1680, rankTier: 'Platinum Mash', wins: 84, losses: 33, storyClearedChapter: 5, equippedSkinId: 'skin-071', equippedWeaponId: 'weapon-064', tournamentWins: 2 },
    { id: 'seed-5', displayName: 'PoutinePaladin', mmr: 1520, rankTier: 'Platinum Mash', wins: 71, losses: 36, storyClearedChapter: 5, equippedSkinId: 'skin-062', equippedWeaponId: 'weapon-055', tournamentWins: 1 },
    { id: 'seed-6', displayName: 'GarlicGambit', mmr: 1390, rankTier: 'Gold Hash', wins: 58, losses: 31, storyClearedChapter: 4, equippedSkinId: 'skin-051', equippedWeaponId: 'weapon-048', tournamentWins: 1 },
    { id: 'seed-7', displayName: 'WaffleWarden', mmr: 1295, rankTier: 'Gold Hash', wins: 49, losses: 29, storyClearedChapter: 4, equippedSkinId: 'skin-040', equippedWeaponId: 'weapon-039', tournamentWins: 0 },
    { id: 'seed-8', displayName: 'CheddarVanguard', mmr: 1180, rankTier: 'Silver Fry', wins: 39, losses: 26, storyClearedChapter: 3, equippedSkinId: 'skin-033', equippedWeaponId: 'weapon-029', tournamentWins: 0 },
    { id: 'seed-9', displayName: 'LatkeLancer', mmr: 1090, rankTier: 'Silver Fry', wins: 32, losses: 25, storyClearedChapter: 3, equippedSkinId: 'skin-022', equippedWeaponId: 'weapon-019', tournamentWins: 0 },
    { id: 'seed-10', displayName: 'SmashedSquire', mmr: 960, rankTier: 'Bronze Spud', wins: 19, losses: 18, storyClearedChapter: 2, equippedSkinId: 'skin-012', equippedWeaponId: 'weapon-010', tournamentWins: 0 },
  ];

  return {
    profiles: {},
    leaderboard: seededLeaderboard,
    tournamentTop: [
      { displayName: 'YukonSovereign', wins: 5, mmr: 2240 },
      { displayName: 'CrispyKensei', wins: 3, mmr: 1980 },
      { displayName: 'TaterTempest', wins: 2, mmr: 1845 },
    ],
  };
}

function loadDatabase(): DatabaseShape {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_PATH)) {
      const initial = createInitialDatabase();
      fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(raw) as DatabaseShape;
  } catch {
    return createInitialDatabase();
  }
}

let db = loadDatabase();

function saveDatabase() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist database:', err);
  }
}

interface RoomPeer {
  clientId: string;
  ws: WebSocket;
  displayName: string;
  skinId: string;
  weaponId: string;
  mmr: number;
  ready: boolean;
  micMuted: boolean;
  speaking: boolean;
}

interface GameRoom {
  code: string;
  mode: 'online' | 'ranked' | 'private';
  hostId: string;
  status: 'waiting' | 'playing' | 'finished';
  peers: Map<string, RoomPeer>;
  createdAt: number;
}

const rooms = new Map<string, GameRoom>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(out) ? generateRoomCode() : out;
}

function serializeRoom(room: GameRoom) {
  return {
    code: room.code,
    mode: room.mode,
    hostId: room.hostId,
    status: room.status,
    peers: Array.from(room.peers.values()).map((p) => ({
      clientId: p.clientId,
      displayName: p.displayName,
      skinId: p.skinId,
      weaponId: p.weaponId,
      mmr: p.mmr,
      ready: p.ready,
      micMuted: p.micMuted,
      speaking: p.speaking,
    })),
  };
}

function broadcastToRoom(room: GameRoom, payload: unknown, excludeClientId?: string) {
  const raw = JSON.stringify(payload);
  for (const peer of room.peers.values()) {
    if (excludeClientId && peer.clientId === excludeClientId) continue;
    if (peer.ws.readyState === WebSocket.OPEN) {
      peer.ws.send(raw);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  // Cross-platform Cloud Profile Sync
  app.post('/api/profile/sync', (req, res) => {
    const profile = req.body as StoredProfile;
    if (!profile || !profile.syncCode || !profile.id) {
      res.status(400).json({ error: 'Invalid profile payload' });
      return;
    }
    const cleanCode = String(profile.syncCode).trim().toUpperCase();
    db.profiles[cleanCode] = {
      ...profile,
      syncCode: cleanCode,
      updatedAt: Date.now(),
    };

    // Upsert leaderboard entry
    const entry: StoredLeaderboardEntry = {
      id: profile.id,
      displayName: profile.displayName || 'Potato Fighter',
      mmr: Number(profile.mmr) || 1000,
      rankTier: getRankTier(Number(profile.mmr) || 1000),
      wins: Number(profile.wins) || 0,
      losses: Number(profile.losses) || 0,
      storyClearedChapter: Number(profile.storyClearedChapter) || 0,
      equippedSkinId: profile.equippedSkinId || 'skin-001',
      equippedWeaponId: profile.equippedWeaponId || 'weapon-001',
      tournamentWins: Number(profile.tournamentWins) || 0,
    };

    const existingIdx = db.leaderboard.findIndex((x) => x.id === entry.id);
    if (existingIdx >= 0) {
      db.leaderboard[existingIdx] = entry;
    } else {
      db.leaderboard.push(entry);
    }
    saveDatabase();
    res.json({ ok: true, profile: db.profiles[cleanCode] });
  });

  app.get('/api/profile/:syncCode', (req, res) => {
    const cleanCode = String(req.params.syncCode || '').trim().toUpperCase();
    const pin = String(req.query.pin || '').trim();
    const found = db.profiles[cleanCode];
    if (!found) {
      res.status(404).json({ error: 'Sync code not found. Check your code or save first.' });
      return;
    }
    if (found.pin && pin !== found.pin) {
      res.status(403).json({ error: 'Incorrect 4-digit PIN for this Fighter Sync Code.' });
      return;
    }
    res.json({ ok: true, profile: found });
  });

  app.get('/api/leaderboard', (req, res) => {
    const sortBy = String(req.query.sort || 'mmr');
    const list = [...db.leaderboard];
    if (sortBy === 'wins') {
      list.sort((a, b) => b.wins - a.wins || b.mmr - a.mmr);
    } else if (sortBy === 'story') {
      list.sort((a, b) => b.storyClearedChapter - a.storyClearedChapter || b.mmr - a.mmr);
    } else {
      list.sort((a, b) => b.mmr - a.mmr || b.wins - a.wins);
    }
    res.json({ entries: list.slice(0, 50) });
  });

  app.get('/api/tournament', (_req, res) => {
    const weekId = getCurrentWeekId();
    res.json({
      weekId,
      title: `Weekly Colosseum Cup (${weekId})`,
      endsAt: getWeekEndTimestamp(),
      prizePotatoCoins: 500,
      prizeBossCoins: 15,
      exclusiveSkinId: 'skin-096',
      exclusiveWeaponId: 'weapon-096',
      challengers: [
        { round: 1, name: 'Latke Lancer', skinId: 'skin-022', weaponId: 'weapon-019', mmr: 1120 },
        { round: 2, name: 'Poutine Paladin', skinId: 'skin-062', weaponId: 'weapon-055', mmr: 1520 },
        { round: 3, name: 'Crispy Kensei', skinId: 'skin-092', weaponId: 'weapon-091', mmr: 1980 },
      ],
      topHolders: db.tournamentTop.slice(0, 10),
    });
  });

  app.post('/api/tournament/win', (req, res) => {
    const { displayName, mmr, wins } = req.body as { displayName?: string; mmr?: number; wins?: number };
    if (!displayName) {
      res.status(400).json({ error: 'Missing displayName' });
      return;
    }
    const existing = db.tournamentTop.find((t) => t.displayName === displayName);
    if (existing) {
      existing.wins = Math.max(existing.wins + 1, wins || 1);
      existing.mmr = mmr || existing.mmr;
    } else {
      db.tournamentTop.push({ displayName, wins: wins || 1, mmr: mmr || 1000 });
    }
    db.tournamentTop.sort((a, b) => b.wins - a.wins || b.mmr - a.mmr);
    saveDatabase();
    res.json({ ok: true, topHolders: db.tournamentTop.slice(0, 10) });
  });

  app.get('/api/rooms', (_req, res) => {
    const publicRooms = Array.from(rooms.values())
      .filter((r) => r.mode !== 'private' && r.status === 'waiting' && r.peers.size < 2)
      .map(serializeRoom);
    res.json({ rooms: publicRooms, totalActive: rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let currentClientId = '';
    let currentRoomCode = '';

    const leaveCurrentRoom = () => {
      if (!currentRoomCode || !currentClientId) return;
      const room = rooms.get(currentRoomCode);
      if (!room) return;
      room.peers.delete(currentClientId);
      if (room.peers.size === 0) {
        rooms.delete(currentRoomCode);
      } else {
        if (room.hostId === currentClientId) {
          const nextHost = room.peers.values().next().value;
          if (nextHost) room.hostId = nextHost.clientId;
        }
        broadcastToRoom(room, { type: 'room:update', room: serializeRoom(room) });
      }
      currentRoomCode = '';
    };

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(String(data)) as Record<string, unknown>;
        const type = String(msg.type || '');

        if (type === 'room:create') {
          leaveCurrentRoom();
          const mode = (msg.mode === 'ranked' || msg.mode === 'private' ? msg.mode : 'online') as GameRoom['mode'];
          const clientId = String(msg.clientId || `p-${Math.random().toString(36).slice(2, 8)}`);
          currentClientId = clientId;
          const code = generateRoomCode();
          const peer: RoomPeer = {
            clientId,
            ws,
            displayName: String(msg.displayName || 'Potato Fighter'),
            skinId: String(msg.skinId || 'skin-001'),
            weaponId: String(msg.weaponId || 'weapon-001'),
            mmr: Number(msg.mmr) || 1000,
            ready: false,
            micMuted: true,
            speaking: false,
          };
          const room: GameRoom = {
            code,
            mode,
            hostId: clientId,
            status: 'waiting',
            peers: new Map([[clientId, peer]]),
            createdAt: Date.now(),
          };
          rooms.set(code, room);
          currentRoomCode = code;
          ws.send(JSON.stringify({ type: 'room:joined', clientId, room: serializeRoom(room) }));
          return;
        }

        if (type === 'room:matchmake') {
          leaveCurrentRoom();
          const mode = (msg.mode === 'ranked' ? 'ranked' : 'online') as 'online' | 'ranked';
          const clientId = String(msg.clientId || `p-${Math.random().toString(36).slice(2, 8)}`);
          currentClientId = clientId;

          // Find waiting public room of same mode
          let targetRoom: GameRoom | undefined;
          for (const room of rooms.values()) {
            if (room.mode === mode && room.status === 'waiting' && room.peers.size < 2) {
              targetRoom = room;
              break;
            }
          }

          const peer: RoomPeer = {
            clientId,
            ws,
            displayName: String(msg.displayName || 'Potato Fighter'),
            skinId: String(msg.skinId || 'skin-001'),
            weaponId: String(msg.weaponId || 'weapon-001'),
            mmr: Number(msg.mmr) || 1000,
            ready: false,
            micMuted: true,
            speaking: false,
          };

          if (targetRoom) {
            targetRoom.peers.set(clientId, peer);
            currentRoomCode = targetRoom.code;
            ws.send(JSON.stringify({ type: 'room:joined', clientId, room: serializeRoom(targetRoom) }));
            broadcastToRoom(targetRoom, { type: 'room:update', room: serializeRoom(targetRoom) });
          } else {
            const code = generateRoomCode();
            const room: GameRoom = {
              code,
              mode,
              hostId: clientId,
              status: 'waiting',
              peers: new Map([[clientId, peer]]),
              createdAt: Date.now(),
            };
            rooms.set(code, room);
            currentRoomCode = code;
            ws.send(JSON.stringify({ type: 'room:joined', clientId, room: serializeRoom(room) }));
          }
          return;
        }

        if (type === 'room:join') {
          leaveCurrentRoom();
          const code = String(msg.code || '').trim().toUpperCase();
          const room = rooms.get(code);
          if (!room) {
            ws.send(JSON.stringify({ type: 'room:error', error: `Room "${code}" was not found or expired.` }));
            return;
          }
          if (room.peers.size >= 4) {
            ws.send(JSON.stringify({ type: 'room:error', error: 'Room is full.' }));
            return;
          }
          const clientId = String(msg.clientId || `p-${Math.random().toString(36).slice(2, 8)}`);
          currentClientId = clientId;
          currentRoomCode = code;
          const peer: RoomPeer = {
            clientId,
            ws,
            displayName: String(msg.displayName || 'Potato Fighter'),
            skinId: String(msg.skinId || 'skin-001'),
            weaponId: String(msg.weaponId || 'weapon-001'),
            mmr: Number(msg.mmr) || 1000,
            ready: false,
            micMuted: true,
            speaking: false,
          };
          room.peers.set(clientId, peer);
          ws.send(JSON.stringify({ type: 'room:joined', clientId, room: serializeRoom(room) }));
          broadcastToRoom(room, { type: 'room:update', room: serializeRoom(room) });
          return;
        }

        if (type === 'room:leave') {
          leaveCurrentRoom();
          return;
        }

        const room = rooms.get(currentRoomCode);
        if (!room) return;

        if (type === 'room:ready') {
          const peer = room.peers.get(currentClientId);
          if (peer) {
            peer.ready = Boolean(msg.ready);
            broadcastToRoom(room, { type: 'room:update', room: serializeRoom(room) });
          }
          return;
        }

        if (type === 'room:start') {
          if (room.hostId === currentClientId && room.peers.size >= 2) {
            room.status = 'playing';
            broadcastToRoom(room, { type: 'match:start', room: serializeRoom(room) });
          }
          return;
        }

        if (type === 'room:chat') {
          const text = String(msg.text || '').slice(0, 140);
          const peer = room.peers.get(currentClientId);
          if (peer && text.trim()) {
            broadcastToRoom(room, {
              type: 'room:chat',
              senderId: currentClientId,
              senderName: peer.displayName,
              text: text.trim(),
              ts: Date.now(),
            });
          }
          return;
        }

        if (type === 'voice:state') {
          const peer = room.peers.get(currentClientId);
          if (peer) {
            peer.micMuted = Boolean(msg.micMuted);
            peer.speaking = Boolean(msg.speaking);
            broadcastToRoom(room, { type: 'room:update', room: serializeRoom(room) }, currentClientId);
          }
          return;
        }

        // Relay real-time gameplay sync & WebRTC voice signaling
        if (
          type === 'fighter:state' ||
          type === 'combat:hit' ||
          type === 'match:over' ||
          type === 'rtc:offer' ||
          type === 'rtc:answer' ||
          type === 'rtc:ice'
        ) {
          const targetId = msg.targetId ? String(msg.targetId) : null;
          const out = JSON.stringify({ ...msg, senderId: currentClientId });
          if (targetId) {
            const target = room.peers.get(targetId);
            if (target && target.ws.readyState === WebSocket.OPEN) {
              target.ws.send(out);
            }
          } else {
            for (const peer of room.peers.values()) {
              if (peer.clientId !== currentClientId && peer.ws.readyState === WebSocket.OPEN) {
                peer.ws.send(out);
              }
            }
          }
          if (type === 'match:over') {
            room.status = 'waiting';
            for (const p of room.peers.values()) p.ready = false;
            broadcastToRoom(room, { type: 'room:update', room: serializeRoom(room) });
          }
        }
      } catch {
        // Ignore malformed socket frames
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom();
    });
  });

  // Vite middleware in development, static dist/ in production
  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Potato Fighters server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
