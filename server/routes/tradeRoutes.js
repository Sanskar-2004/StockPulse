const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { protect, validate } = require('../middleware/authMiddleware');
const { buyStock, sellStock, getPortfolio, getOrders, topupWallet, resetAccount } = require('../controllers/tradeController');

const tradeValidation = [
  body('symbol').trim().notEmpty().withMessage('Stock symbol is required'),
  body('quantity')
    .isInt({ min: 1 })
    .withMessage('Quantity must be a positive integer'),
];

router.use(protect);

router.post('/buy', tradeValidation, validate, buyStock);
router.post('/sell', tradeValidation, validate, sellStock);
router.post('/topup', [body('amount').isFloat({ min: 0.01 }).withMessage('Valid deposit amount required')], validate, topupWallet);
router.post('/reset', resetAccount);
router.get('/portfolio', getPortfolio);
router.get('/orders', getOrders);

module.exports = router;
