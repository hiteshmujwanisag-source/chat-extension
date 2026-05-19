require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const {
  addToQueue,
  removeFromQueue,
  tryMatch,
  getPartner,
  cleanupSocket,
  isInRoom,
  isInQueue,
  leaveRoom,
} = require('./matchmaking');

const { cleanMessage } = require('./profanity');

const PORT = process.env.PORT || 3001;

// ─── Express Setup ────────────────────────────────────────────────────────────

const app = express();

app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST'],
  })
);

app.use(express.json());

// Basic HTTP rate limiter (for any REST endpoints)
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── HTTP + Socket.IO Server ──────────────────────────────────────────────────

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  transports: ['websocket', 'polling'],
});

// ─── Per-socket message rate limiting ────────────────────────────────────────

// Track last message timestamp per socket for 1 msg/sec enforcement
const lastMessageTime = new Map();

function isRateLimited(socketId) {
  const now = Date.now();
  const last = lastMessageTime.get(socketId) || 0;
  if (now - last < 1000) {
    return true;
  }
  lastMessageTime.set(socketId, now);
  return false;
}

// ─── Socket.IO Events ─────────────────────────────────────────────────────────

io.on('connection', (socket) => {
  console.log(`[+] Connected: ${socket.id}`);

  // ── find_partner ────────────────────────────────────────────────────────────
  socket.on('find_partner', () => {
    // If already in a room, do nothing
    if (isInRoom(socket.id)) {
      return;
    }

    // If already in queue, do nothing
    if (isInQueue(socket.id)) {
      return;
    }

    addToQueue(socket.id);
    socket.emit('searching');

    const match = tryMatch(socket.id);

    if (match) {
      const { roomId, partnerId } = match;
      const partnerSocket = io.sockets.sockets.get(partnerId);

      if (!partnerSocket) {
        // Partner disconnected before we could match — re-queue self
        cleanupSocket(socket.id);
        addToQueue(socket.id);
        socket.emit('searching');
        return;
      }

      // Join both sockets to the room
      socket.join(roomId);
      partnerSocket.join(roomId);

      // Notify both
      socket.emit('matched', { roomId });
      partnerSocket.emit('matched', { roomId });

      console.log(`[~] Matched: ${socket.id} <-> ${partnerId} in room ${roomId}`);
    }
  });

  // ── send_message ────────────────────────────────────────────────────────────
  socket.on('send_message', ({ message }) => {
    if (!isInRoom(socket.id)) return;

    // Validate
    if (typeof message !== 'string') return;
    const trimmed = message.trim();
    if (!trimmed) return;
    if (trimmed.length > 300) {
      socket.emit('error_message', { text: 'Message too long (max 300 characters).' });
      return;
    }

    // Rate limit
    if (isRateLimited(socket.id)) {
      socket.emit('error_message', { text: 'You are sending messages too fast.' });
      return;
    }

    // Clean profanity
    const cleaned = cleanMessage(trimmed);

    // Relay to partner
    const partnerId = getPartner(socket.id);
    if (!partnerId) return;

    const partnerSocket = io.sockets.sockets.get(partnerId);
    if (partnerSocket) {
      partnerSocket.emit('receive_message', { message: cleaned });
    }
  });

  // ── typing ──────────────────────────────────────────────────────────────────
  socket.on('typing', () => {
    if (!isInRoom(socket.id)) return;
    const partnerId = getPartner(socket.id);
    if (!partnerId) return;
    const partnerSocket = io.sockets.sockets.get(partnerId);
    if (partnerSocket) {
      partnerSocket.emit('stranger_typing');
    }
  });

  // ── stop_typing ─────────────────────────────────────────────────────────────
  socket.on('stop_typing', () => {
    if (!isInRoom(socket.id)) return;
    const partnerId = getPartner(socket.id);
    if (!partnerId) return;
    const partnerSocket = io.sockets.sockets.get(partnerId);
    if (partnerSocket) {
      partnerSocket.emit('stranger_stop_typing');
    }
  });

  // ── skip ────────────────────────────────────────────────────────────────────
  socket.on('skip', () => {
    if (!isInRoom(socket.id)) {
      // If in queue, remove and re-add (no-op effectively, but safe)
      removeFromQueue(socket.id);
    } else {
      // Notify partner
      const partnerId = leaveRoom(socket.id);
      if (partnerId) {
        const partnerSocket = io.sockets.sockets.get(partnerId);
        if (partnerSocket) {
          partnerSocket.emit('partner_disconnected');
          // Auto-requeue partner
          addToQueue(partnerId);
          partnerSocket.emit('searching');

          // Try to match partner immediately
          const partnerMatch = tryMatch(partnerId);
          if (partnerMatch) {
            const { roomId: newRoomId, partnerId: newPartnerId } = partnerMatch;
            const newPartnerSocket = io.sockets.sockets.get(newPartnerId);
            if (newPartnerSocket) {
              partnerSocket.join(newRoomId);
              newPartnerSocket.join(newRoomId);
              partnerSocket.emit('matched', { roomId: newRoomId });
              newPartnerSocket.emit('matched', { roomId: newRoomId });
              console.log(`[~] Matched: ${partnerId} <-> ${newPartnerId} in room ${newRoomId}`);
            } else {
              cleanupSocket(partnerId);
              addToQueue(partnerId);
              partnerSocket.emit('searching');
            }
          }
        }
      }
    }

    // Re-queue self
    addToQueue(socket.id);
    socket.emit('searching');

    const match = tryMatch(socket.id);
    if (match) {
      const { roomId, partnerId } = match;
      const partnerSocket = io.sockets.sockets.get(partnerId);
      if (!partnerSocket) {
        cleanupSocket(socket.id);
        addToQueue(socket.id);
        socket.emit('searching');
        return;
      }
      socket.join(roomId);
      partnerSocket.join(roomId);
      socket.emit('matched', { roomId });
      partnerSocket.emit('matched', { roomId });
      console.log(`[~] Matched: ${socket.id} <-> ${partnerId} in room ${roomId}`);
    }
  });

  // ── disconnect ──────────────────────────────────────────────────────────────
  socket.on('disconnect', () => {
    console.log(`[-] Disconnected: ${socket.id}`);

    const partnerId = cleanupSocket(socket.id);
    lastMessageTime.delete(socket.id);

    if (partnerId) {
      const partnerSocket = io.sockets.sockets.get(partnerId);
      if (partnerSocket) {
        partnerSocket.emit('partner_disconnected');
        // Auto-requeue partner
        addToQueue(partnerId);
        partnerSocket.emit('searching');

        // Try to match partner immediately
        const partnerMatch = tryMatch(partnerId);
        if (partnerMatch) {
          const { roomId: newRoomId, partnerId: newPartnerId } = partnerMatch;
          const newPartnerSocket = io.sockets.sockets.get(newPartnerId);
          if (newPartnerSocket) {
            partnerSocket.join(newRoomId);
            newPartnerSocket.join(newRoomId);
            partnerSocket.emit('matched', { roomId: newRoomId });
            newPartnerSocket.emit('matched', { roomId: newRoomId });
            console.log(`[~] Matched: ${partnerId} <-> ${newPartnerId} in room ${newRoomId}`);
          } else {
            cleanupSocket(partnerId);
            addToQueue(partnerId);
            partnerSocket.emit('searching');
          }
        }
      }
    }
  });
});

// ─── Start ────────────────────────────────────────────────────────────────────

server.listen(PORT, () => {
  console.log(`✅ Anonymous Chat Server running on http://localhost:${PORT}`);
});
