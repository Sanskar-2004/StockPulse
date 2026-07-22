import api from './api';

export const adminService = {
  getStats: () => api.get('/admin/stats'),
  toggleSimulation: () => api.post('/admin/simulation/toggle'),
  createStock: (stockData) => api.post('/admin/stocks', stockData),
  updateStock: (id, stockData) => api.put(`/admin/stocks/${id}`, stockData),
  deleteStock: (id) => api.delete(`/admin/stocks/${id}`),
};

export default adminService;
