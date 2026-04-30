import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);
export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!user) { socketRef.current?.disconnect(); return; }

    const socket = io(window.location.origin, {
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join', { userId: user._id, role: user.role });
      if (user.role === 'admin') socket.emit('join:admin');
    });

    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => setConnected(false));

    return () => { socket.disconnect(); socketRef.current = null; };
  }, [user?._id]);

  const joinOrderRoom = (orderId) => socketRef.current?.emit('join:order', { orderId });
  const leaveOrderRoom = (orderId) => socketRef.current?.emit('leave:order', { orderId });
  const joinBulkRoom = (bulkOrderId) => socketRef.current?.emit('join:bulk', { bulkOrderId });
  const broadcastDriverLocation = (orderId, lat, lng) => {
    socketRef.current?.emit('driver:location', { orderId, lat, lng, driverName: user?.name });
  };

  const on = (event, cb) => {
    socketRef.current?.on(event, cb);
    return () => socketRef.current?.off(event, cb);
  };
  const off = (event, cb) => socketRef.current?.off(event, cb);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, connected, on, off, joinOrderRoom, leaveOrderRoom, joinBulkRoom, broadcastDriverLocation }}>
      {children}
    </SocketContext.Provider>
  );
};
