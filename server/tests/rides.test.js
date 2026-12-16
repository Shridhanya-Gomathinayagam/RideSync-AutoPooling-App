require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../server');
const User = require('../models/User');
const Ride = require('../models/Ride');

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
  await Promise.all([User.syncIndexes(), Ride.syncIndexes()]);
});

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

const registerUser = async (overrides = {}) => {
  const payload = {
    name: 'Aarav Sharma',
    studentId: 'CS2024001',
    email: 'aarav@college.edu',
    phone: '9876543210',
    password: 'Password123',
    confirmPassword: 'Password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  return res.body;
};

const futureIso = (hoursAhead = 24) =>
  new Date(Date.now() + hoursAhead * 60 * 60 * 1000).toISOString();

const sampleRidePayload = (overrides = {}) => ({
  pickupLocation: 'Main Campus Gate',
  dropLocation: 'Central Railway Station',
  departureAt: futureIso(24),
  autoName: 'Ramesh Auto',
  autoPhone: '9123456780',
  totalSeats: 3,
  totalFare: 150,
  notes: 'Near clock tower',
  ...overrides,
});

describe('Phase 3 – Core Ride APIs', () => {
  test('unauthenticated requests to /api/rides are rejected with 401', async () => {
    const res = await request(app).get('/api/rides');
    expect(res.status).toBe(401);
  });

  test('POST /api/rides creates ride with creator occupying 1 seat and rejects past dates', async () => {
    const { token } = await registerUser();

    const pastRes = await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${token}`)
      .send(sampleRidePayload({ departureAt: new Date(Date.now() - 3600000).toISOString() }));
    expect(pastRes.status).toBe(400);

    const res = await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${token}`)
      .send(sampleRidePayload());

    expect(res.status).toBe(201);
    expect(res.body.ride.seatsBooked).toBe(1);
    expect(res.body.ride.availableSeats).toBe(2);
    expect(res.body.ride.farePerPerson).toBe(150);
    expect(res.body.ride.status).toBe('OPEN');
    expect(res.body.ride.createdBy.phone).toBeUndefined();
    expect(res.body.ride.autoPhone).toBe('9123456780');
  });

  test('GET /api/rides supports search, date, minSeats, sorting, and hides cancelled rides', async () => {
    const { token } = await registerUser();

    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const tomorrowDateStr = tomorrow.toISOString().slice(0, 10);

    await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${token}`)
      .send(
        sampleRidePayload({
          pickupLocation: 'North Gate',
          dropLocation: 'City Mall',
          departureAt: tomorrow.toISOString(),
          totalSeats: 4,
          totalFare: 200,
        })
      );

    const cancelTarget = await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${token}`)
      .send(
        sampleRidePayload({
          pickupLocation: 'North Gate',
          dropLocation: 'Airport',
          departureAt: futureIso(48),
          totalSeats: 2,
          totalFare: 100,
        })
      );

    await request(app)
      .patch(`/api/rides/${cancelTarget.body.ride._id}/cancel`)
      .set('Authorization', `Bearer ${token}`);

    const filtered = await request(app)
      .get(`/api/rides?pickup=north&drop=mall&date=${tomorrowDateStr}&minSeats=2&sort=fare_asc`)
      .set('Authorization', `Bearer ${token}`);

    expect(filtered.status).toBe(200);
    expect(filtered.body.rides).toHaveLength(1);
    expect(filtered.body.rides[0].dropLocation).toBe('City Mall');

    const allActive = await request(app)
      .get('/api/rides')
      .set('Authorization', `Bearer ${token}`);
    expect(allActive.body.rides.some((r) => r.status === 'CANCELLED')).toBe(false);
  });

  test('GET /api/rides/:id and /api/rides/my work and handle invalid/missing IDs', async () => {
    const u1 = await registerUser();
    const u2 = await registerUser({
      name: 'Priya Nair',
      studentId: 'EC2024002',
      email: 'priya@college.edu',
      phone: '9876500001',
    });

    const created = await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${u1.token}`)
      .send(sampleRidePayload());
    const rideId = created.body.ride._id;

    const details = await request(app)
      .get(`/api/rides/${rideId}`)
      .set('Authorization', `Bearer ${u2.token}`);
    expect(details.status).toBe(200);
    expect(details.body.ride._id).toBe(rideId);

    const invalidId = await request(app)
      .get('/api/rides/not-a-valid-id')
      .set('Authorization', `Bearer ${u2.token}`);
    expect(invalidId.status).toBe(400);

    const myU1 = await request(app)
      .get('/api/rides/my')
      .set('Authorization', `Bearer ${u1.token}`);
    expect(myU1.status).toBe(200);
    expect(myU1.body.rides).toHaveLength(1);

    const myU2 = await request(app)
      .get('/api/rides/my')
      .set('Authorization', `Bearer ${u2.token}`);
    expect(myU2.status).toBe(200);
    expect(myU2.body.rides).toHaveLength(0);
  });

  test('PATCH /api/rides/:id and /cancel enforce creator ownership and state rules', async () => {
    const owner = await registerUser();
    const other = await registerUser({
      name: 'Priya Nair',
      studentId: 'EC2024002',
      email: 'priya@college.edu',
      phone: '9876500001',
    });

    const created = await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${owner.token}`)
      .send(sampleRidePayload({ totalSeats: 3, totalFare: 150 }));
    const rideId = created.body.ride._id;

    const nonOwnerEdit = await request(app)
      .patch(`/api/rides/${rideId}`)
      .set('Authorization', `Bearer ${other.token}`)
      .send({ totalFare: 180 });
    expect(nonOwnerEdit.status).toBe(403);

    const ownerEdit = await request(app)
      .patch(`/api/rides/${rideId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ totalFare: 180, totalSeats: 1 });
    expect(ownerEdit.status).toBe(200);
    expect(ownerEdit.body.ride.totalFare).toBe(180);
    expect(ownerEdit.body.ride.status).toBe('FULL');

    const nonOwnerCancel = await request(app)
      .patch(`/api/rides/${rideId}/cancel`)
      .set('Authorization', `Bearer ${other.token}`);
    expect(nonOwnerCancel.status).toBe(403);

    const ownerCancel = await request(app)
      .patch(`/api/rides/${rideId}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(ownerCancel.status).toBe(200);
    expect(ownerCancel.body.ride.status).toBe('CANCELLED');

    const editAfterCancel = await request(app)
      .patch(`/api/rides/${rideId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ totalFare: 200 });
    expect(editAfterCancel.status).toBe(400);
  });
});
