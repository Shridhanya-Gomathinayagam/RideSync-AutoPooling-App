const mongoose = require('mongoose');

const RIDE_STATUSES = ['OPEN', 'FULL', 'CLOSED', 'CANCELLED', 'COMPLETED'];
const JOURNEY_STATUSES = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'];

const rideSchema = new mongoose.Schema(
  {
    createdBy: {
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
      required: [true, 'Destination is required'],
      trim: true,
    },
    departureAt: {
      type: Date,
      required: [true, 'Departure date and time are required'],
    },
    autoName: {
      type: String,
      required: [true, 'Auto name is required'],
      trim: true,
    },
    autoPhone: {
      type: String,
      required: [true, 'Auto/driver phone number is required'],
      trim: true,
    },
    totalSeats: {
      type: Number,
      required: [true, 'Total seat capacity is required'],
      min: [1, 'Total seats must be at least 1'],
    },
    seatsBooked: {
      type: Number,
      required: true,
      default: 1,
      min: [1, 'Seats booked must be at least 1'],
    },
    totalFare: {
      type: Number,
      required: [true, 'Estimated total fare is required'],
      min: [0, 'Total fare cannot be negative'],
    },
    status: {
      type: String,
      required: true,
      enum: RIDE_STATUSES,
      default: 'OPEN',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
    creatorJourneyStatus: {
      type: String,
      enum: JOURNEY_STATUSES,
      default: 'NOT_STARTED',
    },
    creatorStartedAt: {
      type: Date,
      default: null,
    },
    creatorCompletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

rideSchema.index({ status: 1, departureAt: 1 });
rideSchema.index({ createdBy: 1, departureAt: -1 });

module.exports = mongoose.model('Ride', rideSchema);
module.exports.RIDE_STATUSES = RIDE_STATUSES;
