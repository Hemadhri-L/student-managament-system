const jwt = require('jsonwebtoken');

function initSocket(io) {
  // Authenticate socket using JWT
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('No token'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.user.email} (${socket.user.role})`);

    // Join personal room for targeted events
    socket.join(`user_${socket.user.id}`);

    // Role-based rooms
    socket.join(`role_${socket.user.role}`);

    socket.on('disconnect', () => {
      console.log(`❌ Disconnected: ${socket.user.email}`);
    });
  });
}

module.exports = initSocket;