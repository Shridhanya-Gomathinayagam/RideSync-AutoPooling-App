const Ride = require('../models/Ride');
const RideRequest = require('../models/RideRequest');
const { formatRide, escapeRegex } = require('../utils/rideFormat');

const SORT_MAP = {
  departure_asc: { departureAt: 1 },
  fare_asc: { totalFare: 1, departureAt: 1 },
  seats_desc: { totalSeats: -1, departureAt: 1 },
};

const createRide = async (req, res, next) => {
  try {
    const {
      pickupLocation,
      dropLocation,
      departureAt,
      autoName,
      autoPhone,
      totalSeats,
      totalFare,
      notes,
    } = req.body;

    const departureDate = new Date(departureAt);
    if (Number.isNaN(departureDate.getTime()) || departureDate <= new Date()) {
      res.status(400);
      return next(new Error('Departure date and time must be in the future'));
    }

    const seats = Number(totalSeats);
    const fare = Number(totalFare);

    const ride = await Ride.create({
      createdBy: req.user._id,
      pickupLocation: pickupLocation.trim(),
      dropLocation: dropLocation.trim(),
      departureAt: departureDate,
      autoName: autoName.trim(),
      autoPhone: autoPhone.trim(),
      totalSeats: seats,
      seatsBooked: 1,
      totalFare: fare,
      status: seats === 1 ? 'FULL' : 'OPEN',
      notes: notes ? notes.trim() : '',
    });

    await ride.populate('createdBy', 'name studentId');

    return res.status(201).json({ ride: formatRide(ride) });
  } catch (error) {
    return next(error);
  }
};

const getRides = async (req, res, next) => {
  try {
    const { pickup, drop, date, minSeats, includeClosed, includePast, sort } = req.query;

    const query = {};

    if (includeClosed === 'true') {
      query.status = { $nin: ['CANCELLED', 'COMPLETED'] };
    } else {
      query.status = { $in: ['OPEN', 'FULL'] };
    }

    if (pickup && pickup.trim()) {
      query.pickupLocation = new RegExp(escapeRegex(pickup.trim()), 'i');
    }

    if (drop && drop.trim()) {
      query.dropLocation = new RegExp(escapeRegex(drop.trim()), 'i');
    }

    if (date) {
      const start = new Date(`${date}T00:00:00.000Z`);
      const end = new Date(`${date}T23:59:59.999Z`);
      if (Number.isNaN(start.getTime())) {
        res.status(400);
        return next(new Error('Invalid date filter format (expected YYYY-MM-DD)'));
      }
      query.departureAt = { $gte: start, $lte: end };
    } else if (includePast !== 'true') {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      query.departureAt = { $gte: startOfToday };
    }

    if (minSeats !== undefined && minSeats !== '') {
      const seatsNeeded = Number(minSeats);
      if (!Number.isInteger(seatsNeeded) || seatsNeeded < 1) {
        res.status(400);
        return next(new Error('minSeats must be a positive integer'));
      }
      query.$expr = {
        $gte: [{ $subtract: ['$totalSeats', '$seatsBooked'] }, seatsNeeded],
      };
    }

    const sortOption = SORT_MAP[sort] || SORT_MAP.departure_asc;

    const rides = await Ride.find(query)
      .populate('createdBy', 'name studentId')
      .sort(sortOption);

    return res.status(200).json({ rides: rides.map(formatRide) });
  } catch (error) {
    return next(error);
  }
};

const getMyRides = async (req, res, next) => {
  try {
    const [createdRides, acceptedRequests] = await Promise.all([
      Ride.find({ createdBy: req.user._id })
        .populate('createdBy', 'name studentId')
        .sort({ departureAt: -1 }),
      RideRequest.find({ studentId: req.user._id, status: 'ACCEPTED' }).populate({
        path: 'rideId',
        populate: { path: 'createdBy', select: 'name studentId' },
      }),
    ]);

    const joinedRides = acceptedRequests
      .filter((r) => r.rideId)
      .map((r) => formatRide(r.rideId));

    return res.status(200).json({
      rides: createdRides.map(formatRide),
      joinedRides,
    });
  } catch (error) {
    return next(error);
  }
};

const getRideById = async (req, res, next) => {
  try {
    const ride = await Ride.findById(req.params.id).populate('createdBy', 'name studentId');
    if (!ride) {
      res.status(404);
      return next(new Error('Ride not found'));
    }

    const acceptedPassengers = await RideRequest.find({
      rideId: ride._id,
      status: 'ACCEPTED',
    })
      .populate('studentId', 'name studentId')
      .sort({ updatedAt: 1 });

    const formattedRide = formatRide(ride);
    formattedRide.acceptedPassengers = acceptedPassengers.map((p) => ({
      _id: p._id,
      student: p.studentId,
      pickupLocation: p.pickupLocation,
      dropLocation: p.dropLocation,
      preferredBoardingAt: p.preferredBoardingAt,
      journeyStatus: p.journeyStatus || 'NOT_STARTED',
      startedAt: p.startedAt || null,
      completedAt: p.completedAt || null,
    }));

    const myRequest = await RideRequest.findOne({
      rideId: ride._id,
      studentId: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      ride: formattedRide,
      myRequest: myRequest || null,
    });
  } catch (error) {
    return next(error);
  }
};

const updateRide = async (req, res, next) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) {
      res.status(404);
      return next(new Error('Ride not found'));
    }

    if (ride.createdBy.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Only the ride creator can edit this ride'));
    }

    if (['CANCELLED', 'COMPLETED'].includes(ride.status)) {
      res.status(400);
      return next(new Error(`Cannot edit a ${ride.status.toLowerCase()} ride`));
    }

    const {
      pickupLocation,
      dropLocation,
      departureAt,
      autoName,
      autoPhone,
      totalSeats,
      totalFare,
      notes,
    } = req.body;

    if (departureAt !== undefined) {
      const nextDeparture = new Date(departureAt);
      if (Number.isNaN(nextDeparture.getTime()) || nextDeparture <= new Date()) {
        res.status(400);
        return next(new Error('Departure date and time must be in the future'));
      }
      ride.departureAt = nextDeparture;
    }

    if (totalSeats !== undefined) {
      const nextSeats = Number(totalSeats);
      if (nextSeats < ride.seatsBooked) {
        res.status(400);
        return next(
          new Error(`Total seats cannot be less than already booked seats (${ride.seatsBooked})`)
        );
      }
      ride.totalSeats = nextSeats;
      if (['OPEN', 'FULL'].includes(ride.status)) {
        ride.status = ride.seatsBooked >= nextSeats ? 'FULL' : 'OPEN';
      }
    }

    if (pickupLocation !== undefined) ride.pickupLocation = pickupLocation.trim();
    if (dropLocation !== undefined) ride.dropLocation = dropLocation.trim();
    if (autoName !== undefined) ride.autoName = autoName.trim();
    if (autoPhone !== undefined) ride.autoPhone = autoPhone.trim();
    if (totalFare !== undefined) ride.totalFare = Number(totalFare);
    if (notes !== undefined) ride.notes = notes.trim();

    await ride.save();
    await ride.populate('createdBy', 'name studentId');

    return res.status(200).json({ ride: formatRide(ride) });
  } catch (error) {
    return next(error);
  }
};

const cancelRide = async (req, res, next) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) {
      res.status(404);
      return next(new Error('Ride not found'));
    }

    if (ride.createdBy.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Only the ride creator can cancel this ride'));
    }

    if (['CANCELLED', 'COMPLETED'].includes(ride.status)) {
      res.status(400);
      return next(new Error(`Ride is already ${ride.status.toLowerCase()}`));
    }

    ride.status = 'CANCELLED';
    await ride.save();
    await ride.populate('createdBy', 'name studentId');

    return res.status(200).json({ ride: formatRide(ride) });
  } catch (error) {
    return next(error);
  }
};

const startCreatorJourney = async (req, res, next) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) {
      res.status(404);
      return next(new Error('Ride not found'));
    }

    if (ride.createdBy.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Only the ride creator can start the host journey'));
    }

    if (['CANCELLED', 'COMPLETED'].includes(ride.status)) {
      res.status(400);
      return next(new Error(`Cannot start journey for a ${ride.status.toLowerCase()} ride`));
    }

    const updatedRide = await Ride.findOneAndUpdate(
      {
        _id: ride._id,
        createdBy: req.user._id,
        $or: [
          { creatorJourneyStatus: 'NOT_STARTED' },
          { creatorJourneyStatus: { $exists: false } },
          { creatorJourneyStatus: null },
        ],
      },
      { $set: { creatorJourneyStatus: 'IN_PROGRESS', creatorStartedAt: new Date() } },
      { new: true }
    ).populate('createdBy', 'name studentId');

    if (!updatedRide) {
      res.status(409);
      return next(new Error('Host journey has already been started or completed'));
    }

    return res.status(200).json({ ride: formatRide(updatedRide) });
  } catch (error) {
    return next(error);
  }
};

const completeCreatorJourney = async (req, res, next) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) {
      res.status(404);
      return next(new Error('Ride not found'));
    }

    if (ride.createdBy.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Only the ride creator can complete the host journey'));
    }

    if (ride.status === 'CANCELLED') {
      res.status(400);
      return next(new Error('Cannot complete journey for a cancelled ride'));
    }

    const updatedRide = await Ride.findOneAndUpdate(
      {
        _id: ride._id,
        createdBy: req.user._id,
        creatorJourneyStatus: 'IN_PROGRESS',
      },
      { $set: { creatorJourneyStatus: 'COMPLETED', creatorCompletedAt: new Date() } },
      { new: true }
    ).populate('createdBy', 'name studentId');

    if (!updatedRide) {
      if (ride.creatorJourneyStatus === 'COMPLETED') {
        res.status(409);
        return next(new Error('Host journey is already completed'));
      }
      res.status(400);
      return next(new Error('Host journey must be started before it can be completed'));
    }

    // Complete overall ride if there are no incomplete accepted passengers
    const remainingPassengers = await RideRequest.countDocuments({
      rideId: ride._id,
      status: 'ACCEPTED',
      journeyStatus: { $ne: 'COMPLETED' },
    });

    let finalRide = updatedRide;
    if (remainingPassengers === 0 && updatedRide.status !== 'COMPLETED') {
      const completed = await Ride.findOneAndUpdate(
        { _id: ride._id, status: { $nin: ['COMPLETED', 'CANCELLED'] } },
        { $set: { status: 'COMPLETED' } },
        { new: true }
      ).populate('createdBy', 'name studentId');
      if (completed) finalRide = completed;
    }

    return res.status(200).json({ ride: formatRide(finalRide) });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createRide,
  getRides,
  getMyRides,
  getRideById,
  updateRide,
  cancelRide,
  startCreatorJourney,
  completeCreatorJourney,
};
