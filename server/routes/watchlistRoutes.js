const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { protect, validate } = require('../middleware/authMiddleware');
const { getWatchlist, addToWatchlist, removeFromWatchlist } = require('../controllers/watchlistController');

router.use(protect);

router.get('/', getWatchlist);
router.post('/add', [body('symbol').trim().notEmpty().withMessage('Symbol required')], validate, addToWatchlist);
router.delete('/remove/:symbol', removeFromWatchlist);

module.exports = router;
