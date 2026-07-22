const User = require('../models/User');
const Stock = require('../models/Stock');
const Order = require('../models/Order');
const Portfolio = require('../models/Portfolio');
const { createNotification } = require('./notificationController');
const { successResponse, errorResponse } = require('../utils/apiResponse');

/**
 * @desc    Execute a BUY order
 * @route   POST /api/trade/buy
 * @access  Private
 */
const buyStock = async (req, res) => {
  try {
    const { symbol, quantity } = req.body;
    const userId = req.user._id;

    if (!symbol || !quantity || quantity < 1) {
      return errorResponse(res, 'Valid symbol and quantity (≥ 1) are required', 400);
    }

    // Fetch current stock price
    const stock = await Stock.findOne({ symbol: symbol.toUpperCase() });
    if (!stock) return errorResponse(res, `Stock ${symbol} not found`, 404);

    const totalCost = parseFloat((stock.currentPrice * quantity).toFixed(2));

    // Check user wallet balance
    const user = await User.findById(userId);
    if (user.wallet < totalCost) {
      return errorResponse(res, `Insufficient funds. Required: ₹${totalCost}, Available: ₹${user.wallet.toFixed(2)}`, 400);
    }

    // Deduct wallet
    user.wallet = parseFloat((user.wallet - totalCost).toFixed(2));
    await user.save();

    // Upsert portfolio holding (avg buy price calculation)
    let portfolio = await Portfolio.findOne({ user: userId });
    if (!portfolio) {
      portfolio = await Portfolio.create({ user: userId, holdings: [], totalInvested: 0 });
    }

    const existingHolding = portfolio.holdings.find((h) => h.symbol === stock.symbol);
    if (existingHolding) {
      const prevTotal = existingHolding.avgBuyPrice * existingHolding.quantity;
      existingHolding.quantity += quantity;
      existingHolding.totalInvested += totalCost;
      existingHolding.avgBuyPrice = parseFloat(((prevTotal + totalCost) / existingHolding.quantity).toFixed(2));
    } else {
      portfolio.holdings.push({
        stock: stock._id,
        symbol: stock.symbol,
        companyName: stock.companyName,
        quantity,
        avgBuyPrice: stock.currentPrice,
        totalInvested: totalCost,
        sector: stock.sector,
      });
    }

    portfolio.totalInvested += totalCost;
    await portfolio.save();

    // Record order
    const order = await Order.create({
      user: userId,
      stock: stock._id,
      symbol: stock.symbol,
      type: 'BUY',
      quantity,
      price: stock.currentPrice,
      totalValue: totalCost,
      status: 'EXECUTED',
    });

    // Broadcast trade event via socket
    const io = req.app.get('io');
    if (io) {
      io.to(`user:${userId}`).emit('trade:executed', {
        type: 'BUY',
        symbol: stock.symbol,
        quantity,
        price: stock.currentPrice,
        totalValue: totalCost,
        walletBalance: user.wallet,
      });
    }

    // Create persistent notification
    await createNotification(io, userId, {
      type: 'TRADE',
      title: `Buy Order Executed ✅`,
      message: `Bought ${quantity} share${quantity > 1 ? 's' : ''} of ${stock.symbol} @ ₹${stock.currentPrice.toFixed(2)}. Total: ₹${totalCost.toFixed(2)}`,
      data: { symbol: stock.symbol, quantity, price: stock.currentPrice, type: 'BUY' },
    });

    return successResponse(res, {
      order,
      walletBalance: user.wallet,
      holding: portfolio.holdings.find((h) => h.symbol === stock.symbol),
    }, `Successfully bought ${quantity} shares of ${stock.symbol} at ₹${stock.currentPrice}`, 201);

  } catch (error) {
    console.error('Buy stock error:', error);
    return errorResponse(res, 'Trade execution failed', 500);
  }
};

/**
 * @desc    Execute a SELL order
 * @route   POST /api/trade/sell
 * @access  Private
 */
const sellStock = async (req, res) => {
  try {
    const { symbol, quantity } = req.body;
    const userId = req.user._id;

    if (!symbol || !quantity || quantity < 1) {
      return errorResponse(res, 'Valid symbol and quantity (≥ 1) are required', 400);
    }

    const stock = await Stock.findOne({ symbol: symbol.toUpperCase() });
    if (!stock) return errorResponse(res, `Stock ${symbol} not found`, 404);

    // Verify portfolio holding
    const portfolio = await Portfolio.findOne({ user: userId });
    if (!portfolio) return errorResponse(res, 'You have no portfolio holdings', 400);

    const holding = portfolio.holdings.find((h) => h.symbol === stock.symbol);
    if (!holding) return errorResponse(res, `You don't own any shares of ${stock.symbol}`, 400);
    if (holding.quantity < quantity) {
      return errorResponse(res, `Insufficient shares. You own ${holding.quantity} shares of ${stock.symbol}`, 400);
    }

    const totalRevenue = parseFloat((stock.currentPrice * quantity).toFixed(2));
    const costBasis = parseFloat((holding.avgBuyPrice * quantity).toFixed(2));
    const realizedPnL = parseFloat((totalRevenue - costBasis).toFixed(2));

    // Update holding
    holding.quantity -= quantity;
    holding.totalInvested = parseFloat((holding.totalInvested - costBasis).toFixed(2));

    // Remove holding if fully sold
    if (holding.quantity === 0) {
      portfolio.holdings = portfolio.holdings.filter((h) => h.symbol !== stock.symbol);
    }

    portfolio.totalInvested = Math.max(0, parseFloat((portfolio.totalInvested - costBasis).toFixed(2)));
    portfolio.realizedPnL += realizedPnL;
    await portfolio.save();

    // Credit wallet
    const user = await User.findById(userId);
    user.wallet = parseFloat((user.wallet + totalRevenue).toFixed(2));
    await user.save();

    // Record order
    const order = await Order.create({
      user: userId,
      stock: stock._id,
      symbol: stock.symbol,
      type: 'SELL',
      quantity,
      price: stock.currentPrice,
      totalValue: totalRevenue,
      status: 'EXECUTED',
    });

    // Broadcast via socket
    const io = req.app.get('io');
    if (io) {
      io.to(`user:${userId}`).emit('trade:executed', {
        type: 'SELL',
        symbol: stock.symbol,
        quantity,
        price: stock.currentPrice,
        totalValue: totalRevenue,
        realizedPnL,
        walletBalance: user.wallet,
      });
    }

    // Create persistent notification
    const pnlStr = realizedPnL >= 0 ? `+₹${realizedPnL.toFixed(2)}` : `-₹${Math.abs(realizedPnL).toFixed(2)}`;
    await createNotification(io, userId, {
      type: 'TRADE',
      title: `Sell Order Executed ${realizedPnL >= 0 ? '📈' : '📉'}`,
      message: `Sold ${quantity} share${quantity > 1 ? 's' : ''} of ${stock.symbol} @ ₹${stock.currentPrice.toFixed(2)}. P&L: ${pnlStr}`,
      data: { symbol: stock.symbol, quantity, price: stock.currentPrice, type: 'SELL', realizedPnL },
    });

    return successResponse(res, {
      order,
      walletBalance: user.wallet,
      realizedPnL,
    }, `Successfully sold ${quantity} shares of ${stock.symbol} at ₹${stock.currentPrice}. P&L: ₹${realizedPnL}`, 201);

  } catch (error) {
    console.error('Sell stock error:', error);
    return errorResponse(res, 'Trade execution failed', 500);
  }
};

/**
 * @desc    Get user's portfolio
 * @route   GET /api/trade/portfolio
 * @access  Private
 */
const getPortfolio = async (req, res) => {
  try {
    const portfolio = await Portfolio.findOne({ user: req.user._id }).populate('holdings.stock', 'currentPrice changePercent sector');

    if (!portfolio) {
      return successResponse(res, { holdings: [], totalInvested: 0, realizedPnL: 0 }, 'Portfolio is empty');
    }

    return successResponse(res, portfolio, 'Portfolio fetched successfully');
  } catch (error) {
    console.error('Get portfolio error:', error);
    return errorResponse(res, 'Failed to fetch portfolio', 500);
  }
};

/**
 * @desc    Get order history for the current user
 * @route   GET /api/trade/orders
 * @access  Private
 */
const getOrders = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const total = await Order.countDocuments({ user: req.user._id });
    const orders = await Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('stock', 'companyName sector');

    return successResponse(res, { orders, total, page: parseInt(page), pages: Math.ceil(total / limit) }, 'Orders fetched successfully');
  } catch (error) {
    console.error('Get orders error:', error);
    return errorResponse(res, 'Failed to fetch orders', 500);
  }
};

/**
 * @desc    Top up simulated wallet
 * @route   POST /api/trade/topup
 * @access  Private
 */
const topupWallet = async (req, res) => {
  try {
    const { amount } = req.body;
    const topupAmount = parseFloat(amount);

    if (isNaN(topupAmount) || topupAmount <= 0) {
      return errorResponse(res, 'Please provide a valid deposit amount > ₹0', 400);
    }

    if (topupAmount > 10000000) {
      return errorResponse(res, 'Simulated deposits are capped at ₹1,00,00,000 per transaction', 400);
    }

    const user = await User.findById(req.user._id);
    user.wallet = parseFloat((user.wallet + topupAmount).toFixed(2));
    await user.save();

    // Create persistent notification for record
    const io = req.app.get('io');
    await createNotification(io, req.user._id, {
      type: 'SYSTEM',
      title: `Deposit Credited 💰`,
      message: `Successfully added ₹${topupAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} to your trading wallet.`,
      data: { amount: topupAmount, nextBalance: user.wallet },
    });

    return successResponse(res, { walletBalance: user.wallet }, `Wallet credited with ₹${topupAmount.toLocaleString('en-IN')}`);
  } catch (error) {
    console.error('Wallet topup error:', error);
    return errorResponse(res, 'Deposit transaction failed', 500);
  }
};

/**
 * @desc    Reset sandbox trading account (clear portfolio, orders, reset wallet)
 * @route   POST /api/trade/reset
 * @access  Private
 */
const resetAccount = async (req, res) => {
  try {
    const userId = req.user._id;

    // Delete Portfolio holdings
    await Portfolio.findOneAndDelete({ user: userId });

    // Delete User Orders
    await Order.deleteMany({ user: userId });

    // Reset User Wallet back to ₹1,00,000
    const user = await User.findById(userId);
    user.wallet = 100000.00;
    await user.save();

    // Create system notification
    const io = req.app.get('io');
    await createNotification(io, userId, {
      type: 'SYSTEM',
      title: `Sandbox Reset ⚡`,
      message: `Your trading account has been reset. Wallet restored to ₹1,00,000.00.`,
      data: { wallet: 100000 },
    });

    return successResponse(res, { walletBalance: user.wallet }, 'Sandbox account reset successfully');
  } catch (error) {
    console.error('Reset account error:', error);
    return errorResponse(res, 'Account reset operation failed', 500);
  }
};



module.exports = { buyStock, sellStock, getPortfolio, getOrders, topupWallet, resetAccount };
