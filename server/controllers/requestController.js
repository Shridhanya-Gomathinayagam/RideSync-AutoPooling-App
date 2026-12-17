const Ride = require('../models/Ride');
const RideRequest = require('../models/RideRequest');
const { formatRide } = require('../utils/rideFormat');
const { createNotification } = require('../utils/notify');

const createRequest = async (req, res, next) => {
  try {
    const { rideId } = req.params;
    const { pickupLocation, dropLocation, preferredBoardingAt, message } = req.body;

    const ride = await Ride.findById(rideId);
    if (!ride) {
      res.status(404);
      return next(new Error('Ride not found'));
    }

    if (ride.createdBy.toString() === req.user._id.toString()) {
      res.status(400);
      return next(new Error('You cannot request to join your own ride'));
    }

    if (ride.status !== 'OPEN' || ride.seatsBooked >= ride.totalSeats) {
      res.status(400);
      return next(new Error('This ride is not accepting new requests'));
    }

    if (ride.departureAt <= new Date()) {
      res.status(400);
      return next(new Error('Cannot request a ride that has already departed'));
    }

    const boardingDate = new Date(preferredBoardingAt);
    if (Number.isNaN(boardingDate.getTime())) {
      res.status(400);
      return next(new Error('Invalid preferred boarding time'));
    }

    const existingActive = await RideRequest.findOne({
      rideId,
      studentId: req.user._id,
      status: { $in: ['PENDING', 'ACCEPTED'] },
    });
    if (existingActive) {
      res.status(409);
      return next(new Error('You already have an active request for this ride'));
    }

    const requestDoc = await RideRequest.create({
      rideId,
      studentId: req.user._id,
      pickupLocation: pickupLocation.trim(),
      dropLocation: dropLocation.trim(),
      preferredBoardingAt: boardingDate,
      message: message ? message.trim() : '',
      status: 'PENDING',
    });

    await requestDoc.populate('studentId', 'name studentId');

    await createNotification({
      recipientId: ride.createdBy,
      type: 'REQUEST_CREATED',
      message: `${req.user.name} requested to join your ride (${ride.pickupLocation} → ${ride.dropLocation}).`,
      rideId: ride._id,
      requestId: requestDoc._id,
    });

    return res.status(201).json({ request: requestDoc });
  } catch (error) {
    return next(error);
  }
};

const getRideRequests = async (req, res, next) => {
  try {
    const { rideId } = req.params;
    const ride = await Ride.findById(rideId);
    if (!ride) {
      res.status(404);
      return next(new Error('Ride not found'));
    }

    if (ride.createdBy.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Only the ride creator can view join requests'));
    }

    const requests = await RideRequest.find({ rideId })
      .populate('studentId', 'name studentId')
      .sort({ createdAt: -1 });

    return res.status(200).json({ requests });
  } catch (error) {
    return next(error);
  }
};

const getMyRequests = async (req, res, next) => {
  try {
    const requests = await RideRequest.find({ studentId: req.user._id })
      .populate({
        path: 'rideId',
        populate: { path: 'createdBy', select: 'name studentId' },
      })
      .sort({ createdAt: -1 });

    const formatted = requests.map((doc) => {
      const obj = doc.toObject();
      if (obj.rideId) {
        obj.rideId = formatRide(obj.rideId);
      }
      return obj;
    });

    return res.status(200).json({ requests: formatted });
  } catch (error) {
    return next(error);
  }
};

const acceptRequest = async (req, res, next) => {
  try {
    const reqDoc = await RideRequest.findById(req.params.id);
    if (!reqDoc) {
      res.status(404);
      return next(new Error('Join request not found'));
    }

    const ride = await Ride.findById(reqDoc.rideId);
    if (!ride) {
      res.status(404);
      return next(new Error('Ride not found'));
    }

    if (ride.createdBy.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Only the ride creator can accept requests'));
    }

    if (['CANCELLED', 'COMPLETED', 'CLOSED'].includes(ride.status)) {
      res.status(400);
      return next(new Error(`Cannot accept requests for a ${ride.status.toLowerCase()} ride`));
    }

    if (ride.departureAt <= new Date()) {
      res.status(400);
      return next(new Error('Cannot accept requests for a ride that has already departed'));
    }

    // Atomically transition PENDING -> ACCEPTED so concurrent calls cannot double-accept
    const claimedReq = await RideRequest.findOneAndUpdate(
      { _id: reqDoc._id, status: 'PENDING' },
      { $set: { status: 'ACCEPTED', journeyStatus: 'NOT_STARTED' } },
      { new: true }
    );

    if (!claimedReq) {
      res.status(409);
      return next(new Error('This request has already been processed'));
    }

    // Atomically reserve 1 seat only if seatsBooked < totalSeats and ride is OPEN
    const updatedRide = await Ride.findOneAndUpdate(
      {
        _id: ride._id,
        status: 'OPEN',
        $expr: { $lt: ['$seatsBooked', '$totalSeats'] },
      },
      [
        {
          $set: {
            seatsBooked: { $add: ['$seatsBooked', 1] },
            status: {
              $cond: [
                { $gte: [{ $add: ['$seatsBooked', 1] }, '$totalSeats'] },
                'FULL',
                'OPEN',
              ],
            },
          },
        },
      ],
      { new: true }
    ).populate('createdBy', 'name studentId');

    if (!updatedRide) {
      // Roll back request status if no seat was available
      await RideRequest.updateOne(
        { _id: claimedReq._id, status: 'ACCEPTED' },
        { $set: { status: 'PENDING' } }
      );
      res.status(409);
      return next(new Error('No seats remaining on this ride'));
    }

    await claimedReq.populate('studentId', 'name studentId');

    await createNotification({
      recipientId: claimedReq.studentId._id || claimedReq.studentId,
      type: 'REQUEST_ACCEPTED',
      message: `Your request to join ${ride.pickupLocation} → ${ride.dropLocation} was accepted.`,
      rideId: ride._id,
      requestId: claimedReq._id,
    });

    return res.status(200).json({
      request: claimedReq,
      ride: formatRide(updatedRide),
    });
  } catch (error) {
    return next(error);
  }
};

const rejectRequest = async (req, res, next) => {
  try {
    const reqDoc = await RideRequest.findById(req.params.id);
    if (!reqDoc) {
      res.status(404);
      return next(new Error('Join request not found'));
    }

    const ride = await Ride.findById(reqDoc.rideId);
    if (!ride) {
      res.status(404);
      return next(new Error('Ride not found'));
    }

    if (ride.createdBy.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Only the ride creator can reject requests'));
    }

    const updatedReq = await RideRequest.findOneAndUpdate(
      { _id: reqDoc._id, status: 'PENDING' },
      { $set: { status: 'REJECTED' } },
      { new: true }
    ).populate('studentId', 'name studentId');

    if (!updatedReq) {
      res.status(409);
      return next(new Error('Only pending requests can be rejected'));
    }

    await createNotification({
      recipientId: updatedReq.studentId._id || updatedReq.studentId,
      type: 'REQUEST_REJECTED',
      message: `Your request to join ${ride.pickupLocation} → ${ride.dropLocation} was rejected.`,
      rideId: ride._id,
      requestId: updatedReq._id,
    });

    return res.status(200).json({ request: updatedReq });
  } catch (error) {
    return next(error);
  }
};

const cancelRequest = async (req, res, next) => {
  try {
    const reqDoc = await RideRequest.findById(req.params.id);
    if (!reqDoc) {
      res.status(404);
      return next(new Error('Join request not found'));
    }

    if (reqDoc.studentId.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Only the requesting student can withdraw this request'));
    }

    const updatedReq = await RideRequest.findOneAndUpdate(
      { _id: reqDoc._id, status: 'PENDING' },
      { $set: { status: 'CANCELLED' } },
      { new: true }
    );

    if (!updatedReq) {
      res.status(400);
      return next(new Error('Only pending requests can be withdrawn'));
    }

    const ride = await Ride.findById(updatedReq.rideId);
    if (ride) {
      await createNotification({
        recipientId: ride.createdBy,
        type: 'REQUEST_WITHDRAWN',
        message: `${req.user.name} withdrew their join request for ${ride.pickupLocation} → ${ride.dropLocation}.`,
        rideId: ride._id,
        requestId: updatedReq._id,
      });
    }

    return res.status(200).json({ request: updatedReq });
  } catch (error) {
    return next(error);
  }
};

const startJourney = async (req, res, next) => {
  try {
    const reqDoc = await RideRequest.findById(req.params.id);
    if (!reqDoc) {
      res.status(404);
      return next(new Error('Join request not found'));
    }

    if (reqDoc.studentId.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Only the requesting student can start their journey'));
    }

    if (reqDoc.status !== 'ACCEPTED') {
      res.status(400);
      return next(new Error('Only accepted requests can start a journey'));
    }

    const ride = await Ride.findById(reqDoc.rideId);
    if (!ride) {
      res.status(404);
      return next(new Error('Ride not found'));
    }

    if (['CANCELLED', 'COMPLETED'].includes(ride.status)) {
      res.status(400);
      return next(new Error(`Cannot start journey for a ${ride.status.toLowerCase()} ride`));
    }

    const updatedReq = await RideRequest.findOneAndUpdate(
      {
        _id: reqDoc._id,
        studentId: req.user._id,
        status: 'ACCEPTED',
        $or: [
          { journeyStatus: 'NOT_STARTED' },
          { journeyStatus: { $exists: false } },
          { journeyStatus: null },
        ],
      },
      { $set: { journeyStatus: 'IN_PROGRESS', startedAt: new Date() } },
      { new: true }
    ).populate('studentId', 'name studentId');

    if (!updatedReq) {
      res.status(409);
      return next(new Error('Journey has already been started or completed'));
    }

    return res.status(200).json({ request: updatedReq });
  } catch (error) {
    return next(error);
  }
};

const completeJourney = async (req, res, next) => {
  try {
    const reqDoc = await RideRequest.findById(req.params.id);
    if (!reqDoc) {
      res.status(404);
      return next(new Error('Join request not found'));
    }

    if (reqDoc.studentId.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Only the requesting student can complete their journey'));
    }

    if (reqDoc.status !== 'ACCEPTED') {
      res.status(400);
      return next(new Error('Only accepted requests can complete a journey'));
    }

    const ride = await Ride.findById(reqDoc.rideId).populate('createdBy', 'name studentId');
    if (!ride) {
      res.status(404);
      return next(new Error('Ride not found'));
    }

    if (ride.status === 'CANCELLED') {
      res.status(400);
      return next(new Error('Cannot complete journey for a cancelled ride'));
    }

    const completedAt = new Date();
    const updatedReq = await RideRequest.findOneAndUpdate(
      {
        _id: reqDoc._id,
        studentId: req.user._id,
        status: 'ACCEPTED',
        journeyStatus: 'IN_PROGRESS',
      },
      { $set: { journeyStatus: 'COMPLETED', completedAt } },
      { new: true }
    ).populate('studentId', 'name studentId');

    if (!updatedReq) {
      if (reqDoc.journeyStatus === 'COMPLETED') {
        res.status(409);
        return next(new Error('Journey is already completed'));
      }
      res.status(400);
      return next(new Error('Journey must be started before it can be completed'));
    }

    await createNotification({
      recipientId: ride.createdBy._id || ride.createdBy,
      type: 'PASSENGER_JOURNEY_COMPLETED',
      message: `${req.user.name} reached their destination for ${ride.pickupLocation} → ${ride.dropLocation}.`,
      rideId: ride._id,
      requestId: updatedReq._id,
    });

    const [acceptedCount, remainingCount] = await Promise.all([
      RideRequest.countDocuments({ rideId: ride._id, status: 'ACCEPTED' }),
      RideRequest.countDocuments({
        rideId: ride._id,
        status: 'ACCEPTED',
        journeyStatus: { $ne: 'COMPLETED' },
      }),
    ]);

    let finalRide = ride;
    if (acceptedCount > 0 && remainingCount === 0) {
      const completedRide = await Ride.findOneAndUpdate(
        {
          _id: ride._id,
          status: { $nin: ['COMPLETED', 'CANCELLED'] },
        },
        { $set: { status: 'COMPLETED' } },
        { new: true }
      ).populate('createdBy', 'name studentId');

      if (completedRide) {
        finalRide = completedRide;
        await createNotification({
          recipientId: ride.createdBy._id || ride.createdBy,
          type: 'RIDE_COMPLETED',
          message: `All passengers have reached their destinations. Ride ${ride.pickupLocation} → ${ride.dropLocation} is now COMPLETED.`,
          rideId: ride._id,
        });
      } else {
        const refreshed = await Ride.findById(ride._id).populate('createdBy', 'name studentId');
        if (refreshed) finalRide = refreshed;
      }
    }

    return res.status(200).json({
      request: updatedReq,
      ride: formatRide(finalRide),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createRequest,
  getRideRequests,
  getMyRequests,
  acceptRequest,
  rejectRequest,
  cancelRequest,
  startJourney,
  completeJourney,
};
