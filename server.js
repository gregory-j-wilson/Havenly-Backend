const app = require('./app');
const http = require('http');
const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');

const server = http.createServer(app);

// Socket.IO setup for real-time messaging
const io = socketIo(server, {
  cors: {
    origin: [
      'http://localhost:3000',
      'http://localhost:19006',
      'https://havenly-web.vercel.app',
      process.env.CLIENT_URL
    ].filter(Boolean),
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Socket.IO authentication middleware
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  
  if (!token) {
    return next(new Error('Authentication error'));
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.userId;
    next();
  } catch (err) {
    next(new Error('Authentication error'));
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.userId}`);
  
  // Join user's personal room for direct messages
  socket.join(`user_${socket.userId}`);
  
  // Join a conversation room
  socket.on('join_conversation', (otherUserId) => {
    const conversationId = [socket.userId, otherUserId].sort().join('_');
    socket.join(`conversation_${conversationId}`);
    console.log(`User ${socket.userId} joined conversation with ${otherUserId}`);
  });
  
  // Send message event
  socket.on('send_message', (data) => {
    const { recipient_id, content, message_id } = data;
    const conversationId = [socket.userId, recipient_id].sort().join('_');
    
    // Emit to conversation room
    io.to(`conversation_${conversationId}`).emit('new_message', {
      id: message_id,
      sender_id: socket.userId,
      recipient_id,
      content,
      created_at: new Date().toISOString(),
      is_read: false
    });
    
    // Also emit directly to recipient's room
    io.to(`user_${recipient_id}`).emit('message_notification', {
      sender_id: socket.userId,
      content,
      timestamp: new Date().toISOString()
    });
  });
  
  // Typing indicator
  socket.on('typing', (otherUserId) => {
    io.to(`user_${otherUserId}`).emit('user_typing', {
      userId: socket.userId
    });
  });
  
  socket.on('stop_typing', (otherUserId) => {
    io.to(`user_${otherUserId}`).emit('user_stop_typing', {
      userId: socket.userId
    });
  });
  
  // Disconnect
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.userId}`);
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔌 Socket.IO enabled for real-time messaging`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});