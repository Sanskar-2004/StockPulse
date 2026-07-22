import { createSlice } from '@reduxjs/toolkit';
import { createSelector } from '@reduxjs/toolkit';

const stocksSlice = createSlice({
  name: 'stocks',
  initialState: {
    stocks: [],
    selectedStock: null,
    isLoading: false,
    error: null,
    lastUpdated: null,
    filters: {
      search: '',
      sector: '',
      sortBy: 'symbol',
      sortOrder: 'asc',
    },
  },
  reducers: {
    setStocks: (state, action) => {
      state.stocks = action.payload;
      state.isLoading = false;
      state.lastUpdated = Date.now();
    },
    updateStockPrice: (state, action) => {
      // Called via socket price:update events
      const { symbol, currentPrice, change, changePercent, volume, high, low } = action.payload;
      const stock = state.stocks.find((s) => s.symbol === symbol);
      if (stock) {
        stock.previousPrice = stock.currentPrice;
        stock.currentPrice = currentPrice;
        stock.change = change;
        stock.changePercent = changePercent;
        if (volume !== undefined) stock.volume = volume;
        if (high !== undefined) stock.high = high;
        if (low !== undefined) stock.low = low;
        stock.lastUpdated = Date.now();
      }
    },
    setSelectedStock: (state, action) => {
      state.selectedStock = action.payload;
    },
    setStocksLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    setStocksError: (state, action) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
  },
});

export const {
  setStocks,
  updateStockPrice,
  setSelectedStock,
  setStocksLoading,
  setStocksError,
  setFilters,
} = stocksSlice.actions;

// Base Selectors
export const selectAllStocks = (state) => state.stocks.stocks;
export const selectSelectedStock = (state) => state.stocks.selectedStock;
export const selectStocksLoading = (state) => state.stocks.isLoading;
export const selectStocksError = (state) => state.stocks.error;
export const selectStockFilters = (state) => state.stocks.filters;
export const selectStocksLastUpdated = (state) => state.stocks.lastUpdated;

// Memoized derived selectors (prevents re-render on every 2s tick)
export const selectTopGainers = createSelector(
  [selectAllStocks],
  (stocks) => [...stocks].sort((a, b) => (b.changePercent || 0) - (a.changePercent || 0)).slice(0, 5)
);

export const selectTopLosers = createSelector(
  [selectAllStocks],
  (stocks) => [...stocks].sort((a, b) => (a.changePercent || 0) - (b.changePercent || 0)).slice(0, 5)
);

export const selectMostActive = createSelector(
  [selectAllStocks],
  (stocks) => [...stocks].sort((a, b) => (b.volume || 0) - (a.volume || 0)).slice(0, 5)
);

export const selectStockBySymbol = (symbol) => (state) =>
  state.stocks.stocks.find((s) => s.symbol === symbol);

export default stocksSlice.reducer;
