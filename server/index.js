const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// users: Map<socketId, { id, name, room, color, avatarInitials }>
const users = new Map();

const COLORS = [
  '#E74C3C', '#3498DB', '#2ECC71', '#F39C12', '#9B59B6',
  '#1ABC9C', '#E67E22', '#E91E63', '#00BCD4', '#FF6B6B',
  '#A29BFE', '#FD79A8', '#55EFC4', '#FDCB6E', '#6C5CE7'
];
let colorIdx = 0;

io.on('connection', socket => {
  console.log('[connect]', socket.id);

  socket.on('join', ({ name }) => {
    const initials = name
      .split(' ')
      .map(w => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    const user = {
      id: socket.id,
      name,
      initials,
      room: null,
      color: COLORS[colorIdx++ % COLORS.length],
    };
    users.set(socket.id, user);

    // Send full current state to the joining user
    socket.emit('init', { users: [...users.values()] });

    // Notify all others
    socket.broadcast.emit('user-joined', user);
    console.log('[join]', name);
  });

  socket.on('join-room', ({ roomId }) => {
    const user = users.get(socket.id);
    if (!user) return;

    const prevRoom = user.room;

    // Leave previous room
    if (prevRoom) {
      socket.leave(prevRoom);
      socket.to(prevRoom).emit('peer-left', { peerId: socket.id });
    }

    user.room = roomId || null;

    if (roomId) {
      // Capture peers before joining the socket room
      const peers = [...users.values()].filter(
        u => u.room === roomId && u.id !== socket.id
      );

      socket.join(roomId);

      // Tell this user who's already in the room (they'll call those peers)
      socket.emit('room-joined', { roomId, peers });

      // Tell existing occupants someone new arrived (they wait for the offer)
      socket.to(roomId).emit('peer-joined', { peer: user });
    } else {
      socket.emit('room-joined', { roomId: null, peers: [] });
    }

    // Broadcast updated position to everyone
    io.emit('user-updated', { id: socket.id, room: user.room });
  });

  // ── WebRTC signaling passthrough ──────────────────────────────
  socket.on('rtc-offer', ({ to, offer }) => {
    socket.to(to).emit('rtc-offer', { from: socket.id, offer });
  });

  socket.on('rtc-answer', ({ to, answer }) => {
    socket.to(to).emit('rtc-answer', { from: socket.id, answer });
  });

  socket.on('rtc-ice', ({ to, candidate }) => {
    socket.to(to).emit('rtc-ice', { from: socket.id, candidate });
  });

  // ── Disconnect ────────────────────────────────────────────────
  socket.on('disconnect', () => {
    const user = users.get(socket.id);
    if (user?.room) {
      io.to(user.room).emit('peer-left', { peerId: socket.id });
    }
    users.delete(socket.id);
    io.emit('user-disconnected', { id: socket.id });
    console.log('[disconnect]', socket.id);
  });
});

app.get('/health', (_req, res) => res.json({ ok: true, users: users.size }));

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () =>
  console.log(`Virtual Office server running on http://localhost:${PORT}`)
);
