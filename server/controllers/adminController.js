const Stock = require('../models/Stock');
const User = require('../models/User');
const Order = require('../models/Order');
const { startStockSimulation, stopStockSimulation, isSimulationRunning } = require('../services/stockSimulator');
const { successResponse, errorResponse } = require('../utils/apiResponse');

/**
 * @desc    Get system status & stats
 * @route   GET /api/admin/stats
 * @access  Private/Admin
 */
const getSystemStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalStocks = await Stock.countDocuments();
    const totalOrders = await Order.countDocuments();

    return successResponse(res, {
      totalUsers,
      totalStocks,
      totalOrders,
      isSimulationActive: isSimulationRunning(),
      dbMode: process.env.MONGODB_URI?.includes('localhost') || process.env.MONGODB_URI?.includes('127.0.0.1')
        ? 'Local/In-Memory Sandbox'
        : 'Production Atlas',
    }, 'Admin system stats fetched');
  } catch (error) {
    return errorResponse(res, 'Failed to fetch admin stats', 500);
  }
};

/**
 * @desc    Toggle stock price simulation engine
 * @route   POST /api/admin/simulation/toggle
 * @access  Private/Admin
 */
const toggleSimulation = async (req, res) => {
  try {
    const io = req.app.get('io');
    const currentlyRunning = isSimulationRunning();

    if (currentlyRunning) {
      stopStockSimulation();
    } else {
      startStockSimulation(io);
    }

    const nextState = isSimulationRunning();
    return successResponse(res, { isSimulationActive: nextState }, `Simulation engine ${nextState ? 'started 📡' : 'stopped 🛑'}`);
  } catch (error) {
    return errorResponse(res, 'Failed to toggle simulation state', 500);
  }
};

/**
 * @desc    Create new custom stock
 * @route   POST /api/admin/stocks
 * @access  Private/Admin
 */
const createStock = async (req, res) => {
  try {
    const { symbol, companyName, sector, industry, currentPrice, marketCap } = req.body;

    const exists = await Stock.findOne({ symbol: symbol.toUpperCase() });
    if (exists) return errorResponse(res, `Stock ${symbol.toUpperCase()} already exists`, 400);

    const price = parseFloat(currentPrice);
    const stock = await Stock.create({
      symbol: symbol.toUpperCase(),
      companyName,
      sector,
      industry,
      currentPrice: price,
      previousClose: price,
      open: price,
      high: price,
      low: price,
      marketCap: parseFloat(marketCap) || 100000000,
      volume: 0,
    });

    return successResponse(res, stock, `${symbol.toUpperCase()} created successfully`, 201);
  } catch (error) {
    return errorResponse(res, error.message || 'Failed to create stock', 500);
  }
};

/**
 * @desc    Update existing stock details
 * @route   PUT /api/admin/stocks/:id
 * @access  Private/Admin
 */
const updateStock = async (req, res) => {
  try {
    const { companyName, sector, industry, currentPrice } = req.body;
    const stock = await Stock.findById(req.params.id);
    if (!stock) return errorResponse(res, 'Stock not found', 404);

    if (companyName) stock.companyName = companyName;
    if (sector) stock.sector = sector;
    if (industry) stock.industry = industry;
    if (currentPrice) {
      const price = parseFloat(currentPrice);
      stock.currentPrice = price;
      stock.previousClose = price; // reset previous bounds
      stock.open = price;
      stock.high = price;
      stock.low = price;
    }

    await stock.save();
    return successResponse(res, stock, 'Stock updated successfully');
  } catch (error) {
    return errorResponse(res, error.message || 'Failed to update stock', 500);
  }
};

/**
 * @desc    Delete stock
 * @route   DELETE /api/admin/stocks/:id
 * @access  Private/Admin
 */
const deleteStock = async (req, res) => {
  try {
    const stock = await Stock.findByIdAndDelete(req.params.id);
    if (!stock) return errorResponse(res, 'Stock not found', 404);
    return successResponse(res, {}, `Stock ${stock.symbol} deleted successfully`);
  } catch (error) {
    return errorResponse(res, 'Failed to delete stock', 500);
  }
};

module.exports = {
  getSystemStats,
  toggleSimulation,
  createStock,
  updateStock,
  deleteStock,
};
