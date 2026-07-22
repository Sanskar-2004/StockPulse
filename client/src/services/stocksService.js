import api from './api';

export const stocksService = {
  getStocks: (params) => api.get('/stocks', { params }),
  getStockBySymbol: (symbol) => api.get(`/stocks/${symbol}`),
  getSectors: () => api.get('/stocks/sectors'),
  getTopGainers: (limit) => api.get('/stocks/gainers', { params: { limit } }),
  getTopLosers: (limit) => api.get('/stocks/losers', { params: { limit } }),
  getTrending: (limit) => api.get('/stocks/trending', { params: { limit } }),
  getStockHistory: (symbol, range) => api.get(`/stocks/${symbol}/history`, { params: { range } }),
};

export default stocksService;
