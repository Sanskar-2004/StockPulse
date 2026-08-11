import { io } from 'socket.io-client';
import { updateStockPrice } from '../redux/slices/stocksSlice';
import { addNotification } from '../redux/slices/notificationsSlice';

let socket = null;

export const connectSocket = (dispatch, userId = null) => {
  // Prevent duplicate connections
  if (socket && socket.connected) {
    return socket;
  }

  // In production, connect to the deployed backend URL.
  // In local dev, connect to the same origin (Vite proxy forwards /socket.io to the backend).
  const serverUrl = import.meta.env.VITE_API_URL || window.location.origin;

  socket = io(serverUrl, {
    withCredentials: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => {
    console.log('🔌 Socket.io connected:', socket.id);
    // Join user-specific room for private notifications
    if (userId) {
      socket.emit('join:user', userId);
    }
  });

  // ── Real-time stock price updates ──────────────────────────────────────
  socket.on('price:update', (updatedStocks) => {
    if (Array.isArray(updatedStocks)) {
      updatedStocks.forEach((stockUpdate) => {
        dispatch(updateStockPrice(stockUpdate));
      });
    }
  });

  // ── Trade execution confirmation ────────────────────────────────────────
  socket.on('trade:executed', (tradeData) => {
    console.log('💹 Trade confirmed:', tradeData);
  });

  // ── Real-time notifications ────────────────────────────────────────────
  socket.on('notification:new', (notification) => {
    dispatch(addNotification(notification));
  });

  socket.on('disconnect', (reason) => {
    console.warn('🔌 Socket.io disconnected:', reason);
  });

  socket.on('connect_error', (error) => {
    console.error('❌ Socket.io error:', error.message);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    console.log('🔌 Socket.io closed manually.');
  }
};

export const getSocket = () => socket;

export const joinUserRoom = (userId) => {
  if (socket && socket.connected && userId) {
    socket.emit('join:user', userId);
  }
};
