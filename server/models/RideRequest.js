const mongoose = require('mongoose');

const REQUEST_STATUSES = ['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED'];
const JOURNEY_STATUSES = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'];

const rideRequestSchema = new mongoose.Schema(
  {
    rideId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ride',
      required: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    pickupLocation: {
      type: String,
      required: [true, 'Pickup location is required'],
      trim: true,
    },
    dropLocation: {
      type: String,
      required: [true, 'Drop-off location is required'],
      trim: true,
    },
    preferredBoardingAt: {
      type: Date,
      required: [true, 'Preferred boarding time is required'],
    },
    message: {
      type: String,
      trim: true,
      maxlength: [300, 'Message cannot exceed 300 characters'],
    },
    status: {
      type: String,
      required: true,
      enum: REQUEST_STATUSES,
      default: 'PENDING',
    },
    journeyStatus: {
      type: String,
      required: true,
      enum: JOURNEY_STATUSES,
      default: 'NOT_STARTED',
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Prevent duplicate active (PENDING/ACCEPTED) requests while allowing re-requests after REJECTED/CANCELLED.
rideRequestSchema.index(
  { rideId: 1, studentId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['PENDING', 'ACCEPTED'] } },
  }
);
rideRequestSchema.index({ rideId: 1, status: 1 });
rideRequestSchema.index({ studentId: 1, createdAt: -1 });

module.exports = mongoose.model('RideRequest', rideRequestSchema);
module.exports.REQUEST_STATUSES = REQUEST_STATUSES;
module.exports.JOURNEY_STATUSES = JOURNEY_STATUSES;
