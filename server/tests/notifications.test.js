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
    studentId: `CS20240${idx}`,
    email: `student${idx}@college.edu`,
    phone: `987654321${idx}`,
    password: 'Password123',
    confirmPassword: 'Password123',
  });
  return res.body;
};

const createRide = async (token) => {
  const res = await request(app)
    .post('/api/rides')
    .set('Authorization', `Bearer ${token}`)
    .send({
      pickupLocation: 'Main Gate',
      dropLocation: 'Metro Station',
      departureAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      autoName: 'Ramesh Auto',
      autoPhone: '9123456780',
      totalSeats: 3,
      totalFare: 150,
    });
  return res.body.ride;
};

const boardingTime = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

describe('Phase 5 – Notifications API', () => {
  test('unauthenticated requests to /api/notifications are rejected with 401', async () => {
    const res = await request(app).get('/api/notifications');
    expect(res.status).toBe(401);
  });

  test('creates notifications for join request, accept, reject, and withdraw events', async () => {
    const creator = await registerUser(1);
    const p1 = await registerUser(2);
    const p2 = await registerUser(3);
    const ride = await createRide(creator.token);

    // p1 requests -> notifies creator
    const req1 = await request(app)
      .post(`/api/rides/${ride._id}/requests`)
      .set('Authorization', `Bearer ${p1.token}`)
      .send({
        pickupLocation: 'Library',
        dropLocation: 'Metro Station',
        preferredBoardingAt: boardingTime(),
      });

    // p2 requests -> notifies creator
    const req2 = await request(app)
      .post(`/api/rides/${ride._id}/requests`)
      .set('Authorization', `Bearer ${p2.token}`)
      .send({
        pickupLocation: 'Hostel',
        dropLocation: 'Metro Station',
        preferredBoardingAt: boardingTime(),
      });

    const creatorNotifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${creator.token}`);
    expect(creatorNotifs.status).toBe(200);
    expect(creatorNotifs.body.unreadCount).toBe(2);
    expect(creatorNotifs.body.notifications[0].type).toBe('REQUEST_CREATED');

    // Creator accepts p1 -> notifies p1
    await request(app)
      .patch(`/api/requests/${req1.body.request._id}/accept`)
      .set('Authorization', `Bearer ${creator.token}`);

    const p1Notifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${p1.token}`);
    expect(p1Notifs.body.unreadCount).toBe(1);
    expect(p1Notifs.body.notifications[0].type).toBe('REQUEST_ACCEPTED');

    // Creator rejects p2 -> notifies p2
    await request(app)
      .patch(`/api/requests/${req2.body.request._id}/reject`)
      .set('Authorization', `Bearer ${creator.token}`);

    const p2Notifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${p2.token}`);
    expect(p2Notifs.body.unreadCount).toBe(1);
    expect(p2Notifs.body.notifications[0].type).toBe('REQUEST_REJECTED');

    // p2 re-requests and withdraws -> notifies creator
    const req2Again = await request(app)
      .post(`/api/rides/${ride._id}/requests`)
      .set('Authorization', `Bearer ${p2.token}`)
      .send({
        pickupLocation: 'Hostel',
        dropLocation: 'Metro Station',
        preferredBoardingAt: boardingTime(),
      });
    await request(app)
      .patch(`/api/requests/${req2Again.body.request._id}/cancel`)
      .set('Authorization', `Bearer ${p2.token}`);

    const creatorAfterWithdraw = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${creator.token}`);
    expect(
      creatorAfterWithdraw.body.notifications.some((n) => n.type === 'REQUEST_WITHDRAWN')
    ).toBe(true);
  });

  test('enforces notification ownership and marks single or all notifications as read', async () => {
    const creator = await registerUser(1);
    const passenger = await registerUser(2);
    const ride = await createRide(creator.token);

    await request(app)
      .post(`/api/rides/${ride._id}/requests`)
      .set('Authorization', `Bearer ${passenger.token}`)
      .send({
        pickupLocation: 'Library',
        dropLocation: 'Metro Station',
        preferredBoardingAt: boardingTime(),
      });

    const listRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${creator.token}`);
    const notifId = listRes.body.notifications[0]._id;

    // Passenger cannot mark creator's notification as read
    const forbidden = await request(app)
      .patch(`/api/notifications/${notifId}/read`)
      .set('Authorization', `Bearer ${passenger.token}`);
    expect(forbidden.status).toBe(403);

    // Creator marks single notification as read
    const markOne = await request(app)
      .patch(`/api/notifications/${notifId}/read`)
      .set('Authorization', `Bearer ${creator.token}`);
    expect(markOne.status).toBe(200);
    expect(markOne.body.notification.isRead).toBe(true);
    expect(markOne.body.unreadCount).toBe(0);

    // Create another unread notification and mark all as read
    await Notification.create({
      recipientId: creator.user._id,
      type: 'REQUEST_CREATED',
      message: 'Another notification',
      rideId: ride._id,
    });

    const markAll = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${creator.token}`);
    expect(markAll.status).toBe(200);
    expect(markAll.body.unreadCount).toBe(0);
  });
});
