const Stock = require('../models/Stock');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/apiResponse');

/**
 * @desc    Get all stocks with optional search, sector filtering, sorting, and pagination
 * @route   GET /api/stocks
 * @access  Private
 */
const getStocks = async (req, res) => {
  try {
    const { search, sector, sortBy = 'symbol', sortOrder = 'asc', page = 1, limit = 50 } = req.query;

    const query = {};

    // Apply search filter (symbol or company name)
    if (search) {
      query.$or = [
        { symbol: { $regex: search, $options: 'i' } },
        { companyName: { $regex: search, $options: 'i' } },
      ];
    }

    // Apply sector filter
    if (sector) {
      query.sector = sector;
    }

    // Sorting
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Execute query with pagination
    const total = await Stock.countDocuments(query);
    const stocks = await Stock.find(query)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    return paginatedResponse(res, stocks, total, page, limit, 'Stocks fetched successfully');
  } catch (error) {
    console.error('Get stocks error:', error);
    return errorResponse(res, 'Failed to fetch stocks', 500);
  }
};

/**
 * @desc    Get single stock details by symbol
 * @route   GET /api/stocks/:symbol
 * @access  Private
 */
const getStockBySymbol = async (req, res) => {
  try {
    const { symbol } = req.params;
    const stock = await Stock.findOne({ symbol: symbol.toUpperCase() });
    
    if (!stock) {
      return errorResponse(res, `Stock with symbol ${symbol} not found`, 404);
    }

    return successResponse(res, stock, 'Stock details fetched successfully');
  } catch (error) {
    console.error('Get stock details error:', error);
    return errorResponse(res, 'Failed to fetch stock details', 500);
  }
};

/**
 * @desc    Get top gainers of the session
 * @route   GET /api/stocks/gainers
 * @access  Private
 */
const getTopGainers = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5;
    const gainers = await Stock.find()
      .sort({ changePercent: -1 })
      .limit(limit);

    return successResponse(res, gainers, 'Top gainers fetched successfully');
  } catch (error) {
    console.error('Get gainers error:', error);
    return errorResponse(res, 'Failed to fetch top gainers', 500);
  }
};

/**
 * @desc    Get top losers of the session
 * @route   GET /api/stocks/losers
 * @access  Private
 */
const getTopLosers = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5;
    const losers = await Stock.find()
      .sort({ changePercent: 1 })
      .limit(limit);

    return successResponse(res, losers, 'Top losers fetched successfully');
  } catch (error) {
    console.error('Get losers error:', error);
    return errorResponse(res, 'Failed to fetch top losers', 500);
  }
};

/**
 * @desc    Get most active stocks (by trading volume)
 * @route   GET /api/stocks/trending
 * @access  Private
 */
const getMostActive = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5;
    const active = await Stock.find()
      .sort({ volume: -1 })
      .limit(limit);

    return successResponse(res, active, 'Most active stocks fetched successfully');
  } catch (error) {
    console.error('Get active stocks error:', error);
    return errorResponse(res, 'Failed to fetch most active stocks', 500);
  }
};

/**
 * @desc    Get list of unique sectors
 * @route   GET /api/stocks/sectors
 * @access  Private
 */
const getSectors = async (req, res) => {
  try {
    const sectors = await Stock.distinct('sector');
    return successResponse(res, sectors, 'Sectors fetched successfully');
  } catch (error) {
    console.error('Get sectors error:', error);
    return errorResponse(res, 'Failed to fetch sectors', 500);
  }
};

/**
 * @desc    Get deterministic historical chart points for a stock
 * @route   GET /api/stocks/:symbol/history
 * @access  Private
 */
const getStockHistory = async (req, res) => {
  try {
    const { symbol } = req.params;
    const { range = '1D' } = req.query;

    const stock = await Stock.findOne({ symbol: symbol.toUpperCase() });
    if (!stock) {
      return errorResponse(res, `Stock with symbol ${symbol} not found`, 404);
    }

    // Determine config based on range
    let pointsCount = 30;
    let intervalMs = 24 * 60 * 60 * 1000; // 1 day
    let timeFormatter = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

    if (range === '1D') {
      pointsCount = 78;
      intervalMs = 5 * 60 * 1000; // 5 mins
      timeFormatter = (d) => d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    } else if (range === '1W') {
      pointsCount = 42;
      intervalMs = 4 * 60 * 60 * 1000; // 4 hours
      timeFormatter = (d) => d.toLocaleDateString('en-IN', { weekday: 'short', hour: '2-digit' });
    } else if (range === '1M') {
      pointsCount = 30;
      intervalMs = 24 * 60 * 60 * 1000;
    } else if (range === '1Y') {
      pointsCount = 52;
      intervalMs = 7 * 24 * 60 * 60 * 1000;
    } else if (range === '5Y') {
      pointsCount = 60;
      intervalMs = 30 * 24 * 60 * 60 * 1000;
      timeFormatter = (d) => d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
    }

    // Seeded random walk generator to keep the chart consistent
    const seed = `${symbol}-${range}`;
    let seedVal = 0;
    for (let i = 0; i < seed.length; i++) {
      seedVal = (seedVal << 5) - seedVal + seed.charCodeAt(i);
      seedVal |= 0;
    }
    const lcgRandom = () => {
      seedVal = (seedVal * 1664525 + 1013904223) | 0;
      return (seedVal >>> 0) / 0xffffffff;
    };

    const historyTemp = [];
    const now = Date.now();
    let price = stock.currentPrice;

    // Generate walk backwards from currentPrice to make it align with the actual price today
    for (let i = pointsCount - 1; i >= 0; i--) {
      const timestamp = now - i * intervalMs;
      const date = new Date(timestamp);
      
      const isPositiveBase = stock.changePercent >= 0;
      const bias = isPositiveBase ? 0.0004 : -0.0004;
      const step = (lcgRandom() * 2 - 1) * 0.012 + bias;

      if (i > 0) {
        price = price / (1 + step);
      }
      
      historyTemp.push({
        timestamp: date.toISOString(),
        label: timeFormatter(date),
        price: parseFloat(Math.max(0.01, price).toFixed(2)),
      });
    }

    // The last point must match exactly currentPrice
    historyTemp[historyTemp.length - 1].price = stock.currentPrice;

    return successResponse(res, { symbol: stock.symbol, range, history: historyTemp }, 'Stock history fetched successfully');
  } catch (error) {
    console.error('Get stock history error:', error);
    return errorResponse(res, 'Failed to fetch stock history', 500);
  }
};


module.exports = {
  getStocks,
  getStockBySymbol,
  getTopGainers,
  getTopLosers,
  getMostActive,
  getSectors,
  getStockHistory,
};

