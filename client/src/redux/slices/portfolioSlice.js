import { createSlice } from '@reduxjs/toolkit';

const portfolioSlice = createSlice({
  name: 'portfolio',
  initialState: {
    holdings: [],
    totalInvested: 0,
    realizedPnL: 0,
    orders: [],
    isLoading: false,
    error: null,
  },
  reducers: {
    setPortfolio: (state, action) => {
      const { holdings = [], totalInvested = 0, realizedPnL = 0 } = action.payload || {};
      state.holdings = holdings;
      state.totalInvested = totalInvested;
      state.realizedPnL = realizedPnL;
      state.isLoading = false;
    },
    setOrders: (state, action) => {
      state.orders = action.payload;
    },
    setPortfolioLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    setPortfolioError: (state, action) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    updateHoldingAfterBuy: (state, action) => {
      const { symbol, companyName, quantity, avgBuyPrice, totalInvested, sector } = action.payload;
      const existing = state.holdings.find((h) => h.symbol === symbol);
      if (existing) {
        const prevTotal = existing.avgBuyPrice * existing.quantity;
        existing.quantity += quantity;
        existing.totalInvested += totalInvested;
        existing.avgBuyPrice = (prevTotal + totalInvested) / existing.quantity;
      } else {
        state.holdings.push({ symbol, companyName, quantity, avgBuyPrice, totalInvested, sector });
      }
      state.totalInvested += totalInvested;
    },
    updateHoldingAfterSell: (state, action) => {
      const { symbol, quantity, costBasis } = action.payload;
      const holdingIdx = state.holdings.findIndex((h) => h.symbol === symbol);
      if (holdingIdx !== -1) {
        const holding = state.holdings[holdingIdx];
        holding.quantity -= quantity;
        holding.totalInvested = Math.max(0, holding.totalInvested - costBasis);
        if (holding.quantity <= 0) {
          state.holdings.splice(holdingIdx, 1);
        }
      }
      state.totalInvested = Math.max(0, state.totalInvested - costBasis);
    },
  },
});

export const {
  setPortfolio,
  setOrders,
  setPortfolioLoading,
  setPortfolioError,
  updateHoldingAfterBuy,
  updateHoldingAfterSell,
} = portfolioSlice.actions;

// Selectors
export const selectHoldings = (state) => state.portfolio.holdings;
export const selectTotalInvested = (state) => state.portfolio.totalInvested;
export const selectRealizedPnL = (state) => state.portfolio.realizedPnL;
export const selectOrders = (state) => state.portfolio.orders;
export const selectPortfolioLoading = (state) => state.portfolio.isLoading;

export const selectCurrentValue = (stocks) => (state) => {
  return state.portfolio.holdings.reduce((sum, holding) => {
    const stock = stocks.find((s) => s.symbol === holding.symbol);
    return sum + (stock ? stock.currentPrice * holding.quantity : holding.avgBuyPrice * holding.quantity);
  }, 0);
};

export const selectUnrealizedPnL = (stocks) => (state) => {
  return state.portfolio.holdings.reduce((sum, holding) => {
    const stock = stocks.find((s) => s.symbol === holding.symbol);
    if (!stock) return sum;
    return sum + (stock.currentPrice - holding.avgBuyPrice) * holding.quantity;
  }, 0);
};

export default portfolioSlice.reducer;
