const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();

const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

router.get('/', (req, res) => {
  const readyState = mongoose.connection.readyState;
  res.status(200).json({
    status: 'ok',
    service: 'RideSync API',
    database: DB_STATES[readyState] || 'unknown',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
