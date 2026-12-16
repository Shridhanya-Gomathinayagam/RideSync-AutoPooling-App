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
    name: `User ${idx}`,
    studentId: `ST20260${idx}`,
    email: `user${idx}@college.edu`,
    phone: `980000000${idx}`,
    password: 'Password123',
    confirmPassword: 'Password123',
  });
  return res.body;
};

const futureIso = (hours = 24) =>
  new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

describe('Phase 6 – End-to-End Workflows, Security & Edge Cases', () => {
  test('full multi-user E2E workflow: register -> publish -> search -> request -> accept -> notify -> FULL', async () => {
    const driver = await registerUser(1);
    const passenger1 = await registerUser(2);
    const passenger2 = await registerUser(3);

    // 1. Driver publishes a 2-seat ride (1 seat left for passengers)
    const rideRes = await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${driver.token}`)
      .send({
        pickupLocation: 'Engineering Block',
        dropLocation: 'City Center',
        departureAt: futureIso(12),
        autoName: 'Green Auto',
        autoPhone: '9111222333',
        totalSeats: 2,
        totalFare: 120,
      });
    expect(rideRes.status).toBe(201);
    const rideId = rideRes.body.ride._id;

    // 2. Passenger 1 searches for the ride
    const searchRes = await request(app)
      .get('/api/rides?pickup=engineering&drop=city')
      .set('Authorization', `Bearer ${passenger1.token}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.rides).toHaveLength(1);
    expect(searchRes.body.rides[0]._id).toBe(rideId);

    // 3. Passenger 1 submits join request
    const reqRes = await request(app)
      .post(`/api/rides/${rideId}/requests`)
      .set('Authorization', `Bearer ${passenger1.token}`)
      .send({
        pickupLocation: 'Main Gate',
        dropLocation: 'City Center',
        preferredBoardingAt: futureIso(12),
        message: 'Ready at gate',
      });
    expect(reqRes.status).toBe(201);
    const requestId = reqRes.body.request._id;

    // 4. Driver receives notification and accepts
    const driverNotifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${driver.token}`);
    expect(driverNotifs.body.unreadCount).toBe(1);

    const acceptRes = await request(app)
      .patch(`/api/requests/${requestId}/accept`)
      .set('Authorization', `Bearer ${driver.token}`);
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.ride.seatsBooked).toBe(2);
    expect(acceptRes.body.ride.availableSeats).toBe(0);
    expect(acceptRes.body.ride.farePerPerson).toBe(60);
    expect(acceptRes.body.ride.status).toBe('FULL');

    // 5. Passenger 1 receives acceptance notification and marks it read
    const p1Notifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${passenger1.token}`);
    expect(p1Notifs.body.unreadCount).toBe(1);
    expect(p1Notifs.body.notifications[0].type).toBe('REQUEST_ACCEPTED');

    // 6. Passenger 2 cannot request the FULL ride
    const p2Req = await request(app)
      .post(`/api/rides/${rideId}/requests`)
      .set('Authorization', `Bearer ${passenger2.token}`)
      .send({
        pickupLocation: 'Hostel',
        dropLocation: 'City Center',
        preferredBoardingAt: futureIso(12),
      });
    expect(p2Req.status).toBe(400);
  });

  test('never exposes passwordHash or other students phone numbers across endpoints', async () => {
    const driver = await registerUser(1);
    const passenger = await registerUser(2);

    const rideRes = await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${driver.token}`)
      .send({
        pickupLocation: 'North Gate',
        dropLocation: 'Station',
        departureAt: futureIso(10),
        autoName: 'Blue Auto',
        autoPhone: '9000111222',
        totalSeats: 3,
        totalFare: 150,
      });
    const rideId = rideRes.body.ride._id;

    await request(app)
      .post(`/api/rides/${rideId}/requests`)
      .set('Authorization', `Bearer ${passenger.token}`)
      .send({
        pickupLocation: 'Library',
        dropLocation: 'Station',
        preferredBoardingAt: futureIso(10),
      });

    const listRes = await request(app)
      .get('/api/rides')
      .set('Authorization', `Bearer ${passenger.token}`);
    expect(listRes.body.rides[0].createdBy.phone).toBeUndefined();
    expect(listRes.body.rides[0].createdBy.passwordHash).toBeUndefined();

    const reqListRes = await request(app)
      .get(`/api/rides/${rideId}/requests`)
      .set('Authorization', `Bearer ${driver.token}`);
    expect(reqListRes.body.requests[0].studentId.phone).toBeUndefined();
    expect(reqListRes.body.requests[0].studentId.passwordHash).toBeUndefined();
  });

  test('handles invalid ObjectIds (400), nonexistent resources (404), and repeated state transitions', async () => {
    const driver = await registerUser(1);
    const passenger = await registerUser(2);
    const fakeId = new mongoose.Types.ObjectId().toString();

    // Invalid ObjectIds -> 400
    const badRide = await request(app)
      .get('/api/rides/invalid-id-123')
      .set('Authorization', `Bearer ${driver.token}`);
    expect(badRide.status).toBe(400);

    const badNotif = await request(app)
      .patch('/api/notifications/invalid-id-123/read')
      .set('Authorization', `Bearer ${driver.token}`);
    expect(badNotif.status).toBe(400);

    // Nonexistent valid ObjectIds -> 404
    const missingRide = await request(app)
      .get(`/api/rides/${fakeId}`)
      .set('Authorization', `Bearer ${driver.token}`);
    expect(missingRide.status).toBe(404);

    const missingReq = await request(app)
      .patch(`/api/requests/${fakeId}/accept`)
      .set('Authorization', `Bearer ${driver.token}`);
    expect(missingReq.status).toBe(404);

    const missingNotif = await request(app)
      .patch(`/api/notifications/${fakeId}/read`)
      .set('Authorization', `Bearer ${driver.token}`);
    expect(missingNotif.status).toBe(404);

    // Repeated state transitions
    const rideRes = await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${driver.token}`)
      .send({
        pickupLocation: 'Gate',
        dropLocation: 'Mall',
        departureAt: futureIso(10),
        autoName: 'Auto 1',
        autoPhone: '9888777666',
        totalSeats: 3,
        totalFare: 90,
      });
    const rideId = rideRes.body.ride._id;

    const reqRes = await request(app)
      .post(`/api/rides/${rideId}/requests`)
      .set('Authorization', `Bearer ${passenger.token}`)
      .send({
        pickupLocation: 'Gate',
        dropLocation: 'Mall',
        preferredBoardingAt: futureIso(10),
      });
    const reqId = reqRes.body.request._id;

    // Accept once -> 200, accept again -> 409, withdraw accepted -> 400
    expect(
      (
        await request(app)
          .patch(`/api/requests/${reqId}/accept`)
          .set('Authorization', `Bearer ${driver.token}`)
      ).status
    ).toBe(200);
    expect(
      (
        await request(app)
          .patch(`/api/requests/${reqId}/accept`)
          .set('Authorization', `Bearer ${driver.token}`)
      ).status
    ).toBe(409);
    expect(
      (
        await request(app)
          .patch(`/api/requests/${reqId}/cancel`)
          .set('Authorization', `Bearer ${passenger.token}`)
      ).status
    ).toBe(400);

    // Cancel ride once -> 200, cancel again -> 400
    expect(
      (
        await request(app)
          .patch(`/api/rides/${rideId}/cancel`)
          .set('Authorization', `Bearer ${driver.token}`)
      ).status
    ).toBe(200);
    expect(
      (
        await request(app)
          .patch(`/api/rides/${rideId}/cancel`)
          .set('Authorization', `Bearer ${driver.token}`)
      ).status
    ).toBe(400);
  });
});
