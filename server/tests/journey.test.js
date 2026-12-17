require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../server');
const User = require('../models/User');
const Ride = require('../models/Ride');
const RideRequest = require('../models/RideRequest');
const Notification = require('../models/Notification');

let mongoServer;

const getTestMongoUri = () => {
  if (process.env.MONGO_URI_TEST) return process.env.MONGO_URI_TEST;
  if (process.env.MONGO_URI && !process.env.MONGO_URI.includes('<username>')) {
    const parsed = new URL(process.env.MONGO_URI);
    parsed.pathname = '/autopool_test';
    return parsed.toString();
  }
  return null;
};

beforeAll(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key_for_jest';
  process.env.JWT_EXPIRES_IN = '1d';

  let uri = getTestMongoUri();
  if (!uri) {
    mongoServer = await MongoMemoryServer.create({
      binary: { version: '7.0.14' },
    });
    uri = mongoServer.getUri();
  }

  await mongoose.connect(uri);
  await Promise.all([
    User.createIndexes(),
    Ride.createIndexes(),
    RideRequest.createIndexes(),
    Notification.createIndexes(),
  ]);
}, 60000);

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

const registerUser = async (idx) => {
  const res = await request(app).post('/api/auth/register').send({
    name: `Student ${idx}`,
    studentId: `JR20260${idx}`,
    email: `journey${idx}@college.edu`,
    phone: `987650001${idx}`,
    password: 'Password123',
    confirmPassword: 'Password123',
  });
  return res.body;
};

const createRide = async (token, totalSeats = 3) => {
  const res = await request(app)
    .post('/api/rides')
    .set('Authorization', `Bearer ${token}`)
    .send({
      pickupLocation: 'Campus Gate',
      dropLocation: 'Railway Station',
      departureAt: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
      autoName: 'City Auto',
      autoPhone: '9123456780',
      totalSeats,
      totalFare: 180,
    });
  return res.body.ride;
};

const requestAndAccept = async (rideId, passengerToken, creatorToken) => {
  const reqRes = await request(app)
    .post(`/api/rides/${rideId}/requests`)
    .set('Authorization', `Bearer ${passengerToken}`)
    .send({
      pickupLocation: 'Hostel',
      dropLocation: 'Railway Station',
      preferredBoardingAt: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
    });
  const accRes = await request(app)
    .patch(`/api/requests/${reqRes.body.request._id}/accept`)
    .set('Authorization', `Bearer ${creatorToken}`);
  return accRes.body.request;
};

describe('Individual Passenger Journey Tracking & Ride Completion', () => {
  test('accepted request starts with NOT_STARTED; student starts and completes own journey; duplicates and unauthorized users rejected', async () => {
    const creator = await registerUser(1);
    const p1 = await registerUser(2);
    const p2 = await registerUser(3);
    const ride = await createRide(creator.token, 3);

    const accepted = await requestAndAccept(ride._id, p1.token, creator.token);
    expect(accepted.journeyStatus).toBe('NOT_STARTED');
    expect(accepted.completedAt).toBeNull();

    // Cannot complete before starting
    const completeBeforeStart = await request(app)
      .patch(`/api/ride-requests/${accepted._id}/complete-journey`)
      .set('Authorization', `Bearer ${p1.token}`);
    expect(completeBeforeStart.status).toBe(400);

    // Another student cannot start p1's journey
    const otherStart = await request(app)
      .patch(`/api/ride-requests/${accepted._id}/start-journey`)
      .set('Authorization', `Bearer ${p2.token}`);
    expect(otherStart.status).toBe(403);

    // p1 starts journey
    const started = await request(app)
      .patch(`/api/ride-requests/${accepted._id}/start-journey`)
      .set('Authorization', `Bearer ${p1.token}`);
    expect(started.status).toBe(200);
    expect(started.body.request.journeyStatus).toBe('IN_PROGRESS');
    expect(started.body.request.startedAt).toBeTruthy();

    // Duplicate start rejected
    const dupStart = await request(app)
      .patch(`/api/ride-requests/${accepted._id}/start-journey`)
      .set('Authorization', `Bearer ${p1.token}`);
    expect(dupStart.status).toBe(409);

    // Another student cannot complete p1's journey
    const otherComplete = await request(app)
      .patch(`/api/ride-requests/${accepted._id}/complete-journey`)
      .set('Authorization', `Bearer ${p2.token}`);
    expect(otherComplete.status).toBe(403);

    // p1 completes journey -> ride becomes COMPLETED since p1 is the only accepted passenger
    const completed = await request(app)
      .patch(`/api/ride-requests/${accepted._id}/complete-journey`)
      .set('Authorization', `Bearer ${p1.token}`);
    expect(completed.status).toBe(200);
    expect(completed.body.request.journeyStatus).toBe('COMPLETED');
    expect(completed.body.request.completedAt).toBeTruthy();
    expect(completed.body.ride.status).toBe('COMPLETED');

    // Duplicate completion rejected
    const dupComplete = await request(app)
      .patch(`/api/ride-requests/${accepted._id}/complete-journey`)
      .set('Authorization', `Bearer ${p1.token}`);
    expect(dupComplete.status).toBe(409);
  });

  test('pending and rejected requests cannot start or complete journeys', async () => {
    const creator = await registerUser(1);
    const p1 = await registerUser(2);
    const ride = await createRide(creator.token, 3);

    const pendingRes = await request(app)
      .post(`/api/rides/${ride._id}/requests`)
      .set('Authorization', `Bearer ${p1.token}`)
      .send({
        pickupLocation: 'Gate',
        dropLocation: 'Station',
        preferredBoardingAt: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
      });
    const reqId = pendingRes.body.request._id;

    expect(
      (
        await request(app)
          .patch(`/api/ride-requests/${reqId}/start-journey`)
          .set('Authorization', `Bearer ${p1.token}`)
      ).status
    ).toBe(400);

    await request(app)
      .patch(`/api/requests/${reqId}/reject`)
      .set('Authorization', `Bearer ${creator.token}`);

    expect(
      (
        await request(app)
          .patch(`/api/ride-requests/${reqId}/complete-journey`)
          .set('Authorization', `Bearer ${p1.token}`)
      ).status
    ).toBe(400);
  });

  test('ride stays active while any accepted passenger is not completed, and completes only when all finish', async () => {
    const creator = await registerUser(1);
    const p1 = await registerUser(2);
    const p2 = await registerUser(3);
    const ride = await createRide(creator.token, 3);

    const acc1 = await requestAndAccept(ride._id, p1.token, creator.token);
    const acc2 = await requestAndAccept(ride._id, p2.token, creator.token);

    // Both start journey
    await request(app)
      .patch(`/api/ride-requests/${acc1._id}/start-journey`)
      .set('Authorization', `Bearer ${p1.token}`);
    await request(app)
      .patch(`/api/ride-requests/${acc2._id}/start-journey`)
      .set('Authorization', `Bearer ${p2.token}`);

    // p1 completes -> p2 is still IN_PROGRESS, so ride remains FULL (active)
    const p1Done = await request(app)
      .patch(`/api/ride-requests/${acc1._id}/complete-journey`)
      .set('Authorization', `Bearer ${p1.token}`);
    expect(p1Done.status).toBe(200);
    expect(p1Done.body.ride.status).toBe('FULL');

    const acc2Fresh = await RideRequest.findById(acc2._id);
    expect(acc2Fresh.journeyStatus).toBe('IN_PROGRESS');

    // p2 completes -> now all accepted passengers are COMPLETED -> ride becomes COMPLETED
    const p2Done = await request(app)
      .patch(`/api/ride-requests/${acc2._id}/complete-journey`)
      .set('Authorization', `Bearer ${p2.token}`);
    expect(p2Done.status).toBe(200);
    expect(p2Done.body.ride.status).toBe('COMPLETED');

    const creatorNotifs = await Notification.find({ recipientId: creator.user._id });
    expect(
      creatorNotifs.filter((n) => n.type === 'PASSENGER_JOURNEY_COMPLETED')
    ).toHaveLength(2);
    expect(creatorNotifs.filter((n) => n.type === 'RIDE_COMPLETED')).toHaveLength(1);
  });

  test('simultaneous completion of remaining passengers marks ride COMPLETED with single RIDE_COMPLETED notification', async () => {
    const creator = await registerUser(1);
    const p1 = await registerUser(2);
    const p2 = await registerUser(3);
    const ride = await createRide(creator.token, 3);

    const acc1 = await requestAndAccept(ride._id, p1.token, creator.token);
    const acc2 = await requestAndAccept(ride._id, p2.token, creator.token);

    await request(app)
      .patch(`/api/ride-requests/${acc1._id}/start-journey`)
      .set('Authorization', `Bearer ${p1.token}`);
    await request(app)
      .patch(`/api/ride-requests/${acc2._id}/start-journey`)
      .set('Authorization', `Bearer ${p2.token}`);

    const [res1, res2] = await Promise.all([
      request(app)
        .patch(`/api/ride-requests/${acc1._id}/complete-journey`)
        .set('Authorization', `Bearer ${p1.token}`),
      request(app)
        .patch(`/api/ride-requests/${acc2._id}/complete-journey`)
        .set('Authorization', `Bearer ${p2.token}`),
    ]);

    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);

    const updatedRide = await Ride.findById(ride._id);
    expect(updatedRide.status).toBe('COMPLETED');

    const rideCompletedNotifs = await Notification.countDocuments({
      recipientId: creator.user._id,
      type: 'RIDE_COMPLETED',
    });
    expect(rideCompletedNotifs).toBe(1);
  });

  test('backward-compatible with legacy accepted requests missing journeyStatus field', async () => {
    const creator = await registerUser(1);
    const p1 = await registerUser(2);
    const ride = await createRide(creator.token, 2);
    const acc1 = await requestAndAccept(ride._id, p1.token, creator.token);

    // Simulate pre-migration DB document without journeyStatus
    await RideRequest.collection.updateOne(
      { _id: new mongoose.Types.ObjectId(acc1._id) },
      { $unset: { journeyStatus: '' } }
    );

    const started = await request(app)
      .patch(`/api/ride-requests/${acc1._id}/start-journey`)
      .set('Authorization', `Bearer ${p1.token}`);
    expect(started.status).toBe(200);
    expect(started.body.request.journeyStatus).toBe('IN_PROGRESS');
  });

  test('ride creator can start and complete their own host journey', async () => {
    const creator = await registerUser(1);
    const p1 = await registerUser(2);
    const ride = await createRide(creator.token, 2);

    // Non-creator cannot trigger creator journey endpoints
    const forbidden = await request(app)
      .patch(`/api/rides/${ride._id}/start-journey`)
      .set('Authorization', `Bearer ${p1.token}`);
    expect(forbidden.status).toBe(403);

    const started = await request(app)
      .patch(`/api/rides/${ride._id}/start-journey`)
      .set('Authorization', `Bearer ${creator.token}`);
    expect(started.status).toBe(200);
    expect(started.body.ride.creatorJourneyStatus).toBe('IN_PROGRESS');

    const completed = await request(app)
      .patch(`/api/rides/${ride._id}/complete-journey`)
      .set('Authorization', `Bearer ${creator.token}`);
    expect(completed.status).toBe(200);
    expect(completed.body.ride.creatorJourneyStatus).toBe('COMPLETED');
    expect(completed.body.ride.status).toBe('COMPLETED');
  });
});
