const express = require('express');
const {
  getMyRequests,
  acceptRequest,
  rejectRequest,
  cancelRequest,
  startJourney,
  completeJourney,
} = require('../controllers/requestController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/my', getMyRequests);
router.patch('/:id/accept', acceptRequest);
router.patch('/:id/reject', rejectRequest);
router.patch('/:id/cancel', cancelRequest);
router.patch('/:id/start-journey', startJourney);
router.patch('/:id/complete-journey', completeJourney);

module.exports = router;
