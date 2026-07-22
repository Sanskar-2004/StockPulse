const express = require('express');
const router = express.Router();

const {
  getStocks,
  getStockBySymbol,
  getTopGainers,
  getTopLosers,
  getMostActive,
  getSectors,
  getStockHistory,
} = require('../controllers/stockController');

const { protect } = require('../middleware/authMiddleware');

// All stock routes require authentication
router.use(protect);

router.get('/', getStocks);
router.get('/sectors', getSectors);
router.get('/gainers', getTopGainers);
router.get('/losers', getTopLosers);
router.get('/trending', getMostActive);
router.get('/:symbol/history', getStockHistory);
router.get('/:symbol', getStockBySymbol);

module.exports = router;
