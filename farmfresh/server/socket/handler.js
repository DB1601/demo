const socketHandler = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // Join role-based and user rooms
    socket.on('join', ({ userId, role }) => {
      socket.join(`${role}_${userId}`);
      socket.join(`user_${userId}`);
      console.log(`👤 ${role} ${userId} joined their room`);
    });

    // Join order-specific room for live tracking
    socket.on('join:order', ({ orderId }) => {
      socket.join(`order_${orderId}`);
    });

    socket.on('leave:order', ({ orderId }) => {
      socket.leave(`order_${orderId}`);
    });

    // Driver broadcasts their live GPS location
    socket.on('driver:location', ({ orderId, lat, lng, driverName }) => {
      io.to(`order_${orderId}`).emit('delivery:location', { orderId, lat, lng, driverName, timestamp: Date.now() });
    });

    // Driver status (online/offline)
    socket.on('driver:status', ({ userId, isOnline }) => {
      io.emit('driver:status', { userId, isOnline });
    });

    // Bulk order room
    socket.on('join:bulk', ({ bulkOrderId }) => {
      socket.join(`bulk_${bulkOrderId}`);
    });

    // Admin room
    socket.on('join:admin', () => {
      socket.join('admin_room');
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });
};

module.exports = socketHandler;
