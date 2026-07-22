import { createSlice } from '@reduxjs/toolkit';

const watchlistSlice = createSlice({
  name: 'watchlist',
  initialState: {
    items: [],        // Array of { symbol, companyName, sector, addedAt }
    isLoading: false,
    error: null,
  },
  reducers: {
    setWatchlist: (state, action) => {
      state.items = action.payload;
      state.isLoading = false;
    },
    addWatchlistItem: (state, action) => {
      // Optimistic add
      const exists = state.items.find((i) => i.symbol === action.payload.symbol);
      if (!exists) state.items.push(action.payload);
    },
    removeWatchlistItem: (state, action) => {
      state.items = state.items.filter((i) => i.symbol !== action.payload);
    },
    setWatchlistLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    setWatchlistError: (state, action) => {
      state.error = action.payload;
      state.isLoading = false;
    },
  },
});

export const {
  setWatchlist,
  addWatchlistItem,
  removeWatchlistItem,
  setWatchlistLoading,
  setWatchlistError,
} = watchlistSlice.actions;

export const selectWatchlist = (state) => state.watchlist.items;
export const selectWatchlistLoading = (state) => state.watchlist.isLoading;
export const selectIsWatching = (symbol) => (state) =>
  state.watchlist.items.some((i) => i.symbol === symbol);

export default watchlistSlice.reducer;
