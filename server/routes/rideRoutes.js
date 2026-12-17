const express = require('express');
const { body } = require('express-validator');
const {
  createRide,
  getRides,
  getMyRides,
  getRideById,
  updateRide,
  cancelRide,
  startCreatorJourney,
  completeCreatorJourney,
} = require('../controllers/rideController');
const {
  createRequest,
  getRideRequests,
} = require('../controllers/requestController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getRides);
router.get('/my', getMyRides);
router.get('/:id', getRideById);

router.post(
  '/',
  [
    body('pickupLocation').trim().notEmpty().withMessage('Pickup location is required'),
    body('dropLocation').trim().notEmpty().withMessage('Destination is required'),
    body('departureAt').isISO8601().withMessage('Valid departure date and time is required'),
    body('autoName').trim().notEmpty().withMessage('Auto name is required'),
    body('autoPhone')
      .trim()
      .matches(/^[0-9+\-\s()]{7,20}$/)
      .withMessage('Valid auto/driver phone number is required'),
    body('totalSeats')
      .isInt({ min: 1, max: 20 })
      .withMessage('Total seats must be an integer between 1 and 20'),
    body('totalFare')
      .isFloat({ min: 0 })
      .withMessage('Estimated total fare must be 0 or greater'),
    body('notes')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Notes cannot exceed 500 characters'),
  ],
  validateRequest,
  createRide
);

router.patch(
  '/:id',
  [
    body('pickupLocation')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Pickup location cannot be empty'),
    body('dropLocation')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Destination cannot be empty'),
    body('departureAt')
      .optional()
      .isISO8601()
      .withMessage('Valid departure date and time is required'),
    body('autoName').optional().trim().notEmpty().withMessage('Auto name cannot be empty'),
    body('autoPhone')
      .optional()
      .trim()
      .matches(/^[0-9+\-\s()]{7,20}$/)
      .withMessage('Valid auto/driver phone number is required'),
    body('totalSeats')
      .optional()
      .isInt({ min: 1, max: 20 })
      .withMessage('Total seats must be an integer between 1 and 20'),
    body('totalFare')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Estimated total fare must be 0 or greater'),
    body('notes')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Notes cannot exceed 500 characters'),
  ],
  validateRequest,
  updateRide
);

router.patch('/:id/cancel', cancelRide);
router.patch('/:id/start-journey', startCreatorJourney);
router.patch('/:id/complete-journey', completeCreatorJourney);

router.post(
  '/:rideId/requests',
  [
    body('pickupLocation').trim().notEmpty().withMessage('Pickup location is required'),
    body('dropLocation').trim().notEmpty().withMessage('Drop-off location is required'),
    body('preferredBoardingAt')
      .isISO8601()
      .withMessage('Valid preferred boarding time is required'),
    body('message')
      .optional()
      .trim()
      .isLength({ max: 300 })
      .withMessage('Message cannot exceed 300 characters'),
  ],
  validateRequest,
  createRequest
);

router.get('/:rideId/requests', getRideRequests);

module.exports = router;
