const express = require('express');
const router = express.Router();

const {
  register,
  login,
  logout,
  refreshToken,
  getProfile,
  updateProfile,
  changePassword,
} = require('../controllers/authController');

const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validationMiddleware');
const {
  registerValidators,
  loginValidators,
  updateProfileValidators,
} = require('../middleware/validators/authValidators');

// Public routes
router.post('/register', registerValidators, validateRequest, register);
router.post('/login', loginValidators, validateRequest, login);
router.post('/refresh', refreshToken);

// Protected routes (require valid JWT)
router.post('/logout', protect, logout);
router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfileValidators, validateRequest, updateProfile);
router.put('/change-password', protect, changePassword);

module.exports = router;
