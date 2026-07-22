const Watchlist = require('../models/Watchlist');
const Stock = require('../models/Stock');
const { successResponse, errorResponse } = require('../utils/apiResponse');

/**
 * @desc    Get user's watchlist
 * @route   GET /api/watchlist
 * @access  Private
 */
const getWatchlist = async (req, res) => {
  try {
    const watchlist = await Watchlist.findOne({ user: req.user._id });
    return successResponse(res, watchlist?.stocks || [], 'Watchlist fetched');
  } catch (error) {
    return errorResponse(res, 'Failed to fetch watchlist', 500);
  }
};

/**
 * @desc    Add a stock to watchlist
 * @route   POST /api/watchlist/add
 * @access  Private
 */
const addToWatchlist = async (req, res) => {
  try {
    const { symbol } = req.body;
    if (!symbol) return errorResponse(res, 'Symbol is required', 400);

    const stock = await Stock.findOne({ symbol: symbol.toUpperCase() });
    if (!stock) return errorResponse(res, `Stock ${symbol} not found`, 404);

    let watchlist = await Watchlist.findOne({ user: req.user._id });
    if (!watchlist) {
      watchlist = await Watchlist.create({ user: req.user._id, stocks: [] });
    }

    // Check if already in watchlist
    const alreadyWatching = watchlist.stocks.find((s) => s.symbol === stock.symbol);
    if (alreadyWatching) {
      return errorResponse(res, `${stock.symbol} is already in your watchlist`, 400);
    }

    watchlist.stocks.push({
      stock: stock._id,
      symbol: stock.symbol,
      companyName: stock.companyName,
      sector: stock.sector,
    });
    await watchlist.save();

    return successResponse(res, watchlist.stocks, `${stock.symbol} added to watchlist`, 201);
  } catch (error) {
    console.error('Add to watchlist error:', error);
    return errorResponse(res, 'Failed to update watchlist', 500);
  }
};

/**
 * @desc    Remove a stock from watchlist
 * @route   DELETE /api/watchlist/remove/:symbol
 * @access  Private
 */
const removeFromWatchlist = async (req, res) => {
  try {
    const { symbol } = req.params;
    const watchlist = await Watchlist.findOne({ user: req.user._id });
    if (!watchlist) return errorResponse(res, 'Watchlist not found', 404);

    const prevLen = watchlist.stocks.length;
    watchlist.stocks = watchlist.stocks.filter((s) => s.symbol !== symbol.toUpperCase());

    if (watchlist.stocks.length === prevLen) {
      return errorResponse(res, `${symbol} not found in watchlist`, 404);
    }

    await watchlist.save();
    return successResponse(res, watchlist.stocks, `${symbol.toUpperCase()} removed from watchlist`);
  } catch (error) {
    console.error('Remove from watchlist error:', error);
    return errorResponse(res, 'Failed to update watchlist', 500);
  }
};

module.exports = { getWatchlist, addToWatchlist, removeFromWatchlist };
