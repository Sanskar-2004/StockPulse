import api from './api';

export const watchlistService = {
  getWatchlist: () => api.get('/watchlist'),
  addToWatchlist: (symbol) => api.post('/watchlist/add', { symbol }),
  removeFromWatchlist: (symbol) => api.delete(`/watchlist/remove/${symbol}`),
};

export const notificationService = {
  getAll: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
};

export default watchlistService;
