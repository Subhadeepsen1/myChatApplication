require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

const authRoutes = require('./routes/auth');
const User = require('./models/User');
const Message = require('./models/Message');

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(helmet());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);

// Database Connection
mongoose.connect(process.env.MONGO_URI, {
  // Use options if needed by older mongodb drivers, else ignored
})
  .then(() => console.log('MongoDB Connected'))
  .catch(err => console.error('MongoDB Connection Error:', err));

// Socket.io Setup
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Socket Authentication Middleware
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication error: No token provided'));
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = decoded; // Store user payload
    next();
  } catch (err) {
    next(new Error('Authentication error: Invalid token'));
  }
});

// Track online users: { userId: { id, username } }
const onlineUsers = {};

io.on('connection', async (socket) => {
  const userId = socket.user.id;
  
  // We need to fetch the username from DB, or decode it from token if included
  // Currently token only has id, so let's fetch from DB on connect
  try {
    const user = await User.findById(userId).select('username');
    if (user) {
      onlineUsers[userId] = { id: userId, username: user.username };
      console.log('A user connected:', user.username);
      io.emit('online_users', Object.values(onlineUsers));
    }
  } catch (err) {
    console.error('Error fetching connected user:', err);
  }

  // Send historical messages when connected
  Message.find().populate('sender', 'username').sort({ createdAt: 1 }).then(messages => {
    socket.emit('initial_messages', messages);
  }).catch(err => console.error(err));

  socket.on('send_message', async (data) => {
    try {
      // Save message to database
      const newMessage = new Message({
        sender: socket.user.id,
        content: data.content
      });
      await newMessage.save();
      
      const populatedMessage = await Message.findById(newMessage._id).populate('sender', 'username');

      // Broadcast to everyone
      io.emit('receive_message', populatedMessage);
    } catch (error) {
      console.error('Message save error:', error);
    }
  });

  // Typing indicators
  socket.on('typing', (username) => {
    socket.broadcast.emit('user_typing', username);
  });

  socket.on('stop_typing', (username) => {
    socket.broadcast.emit('user_stop_typing', username);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', userId);
    delete onlineUsers[userId];
    io.emit('online_users', Object.values(onlineUsers));
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
