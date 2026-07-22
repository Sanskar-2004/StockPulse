import api from './api';

export const tradeService = {
  buy: (symbol, quantity) => api.post('/trade/buy', { symbol, quantity }),
  sell: (symbol, quantity) => api.post('/trade/sell', { symbol, quantity }),
  getPortfolio: () => api.get('/trade/portfolio'),
  getOrders: (params) => api.get('/trade/orders', { params }),
  topup: (amount) => api.post('/trade/topup', { amount }),
  reset: () => api.post('/trade/reset'),
};

export default tradeService;
