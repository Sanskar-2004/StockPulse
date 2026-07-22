const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getSystemStats,
  toggleSimulation,
  createStock,
  updateStock,
  deleteStock,
} = require('../controllers/adminController');

// All routes here require being logged in AND being an admin
router.use(protect);
router.use(authorize('admin'));

router.get('/stats', getSystemStats);
router.post('/simulation/toggle', toggleSimulation);
router.post('/stocks', createStock);
router.put('/stocks/:id', updateStock);
router.delete('/stocks/:id', deleteStock);

module.exports = router;
