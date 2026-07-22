const express = require('express');
const router = express.Router();

// Placeholder routes for future phases
// These will be expanded in Phases 2-8

router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

module.exports = router;
