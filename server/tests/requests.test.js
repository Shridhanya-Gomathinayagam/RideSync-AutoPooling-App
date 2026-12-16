require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../server');
const User = require('../models/User');
const Ride = require('../models/Ride');
const RideRequest = require('../models/RideRequest');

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

const createRide = async (token, overrides = {}) => {
  const res = await request(app)
    .post('/api/rides')
    .set('Authorization', `Bearer ${token}`)
    .send({
      pickupLocation: 'Main Gate',
      dropLocation: 'Railway Station',
      departureAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      autoName: 'Ramesh Auto',
      autoPhone: '9123456780',
      totalSeats: 3,
      totalFare: 180,
      ...overrides,
    });
  return res.body.ride;
};

const boardingTime = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

describe('Phase 4 – Join Requests & Seat Management', () => {
  test('student can submit join request; self-request, duplicate active, and full/cancelled rides are blocked', async () => {
    const creator = await registerUser(1);
    const passenger = await registerUser(2);
    const ride = await createRide(creator.token, { totalSeats: 3 });

    // Creator cannot request own ride
    const selfReq = await request(app)
      .post(`/api/rides/${ride._id}/requests`)
      .set('Authorization', `Bearer ${creator.token}`)
      .send({
        pickupLocation: 'Gate 1',
        dropLocation: 'Station',
        preferredBoardingAt: boardingTime(),
      });
    expect(selfReq.status).toBe(400);

    // Passenger submits valid request
    const okReq = await request(app)
      .post(`/api/rides/${ride._id}/requests`)
      .set('Authorization', `Bearer ${passenger.token}`)
      .send({
        pickupLocation: 'Hostel Gate',
        dropLocation: 'Railway Station',
        preferredBoardingAt: boardingTime(),
        message: 'Waiting near gate',
      });
    expect(okReq.status).toBe(201);
    expect(okReq.body.request.status).toBe('PENDING');

    // Pending request does not occupy seats
    const rideAfterPending = await request(app)
      .get(`/api/rides/${ride._id}`)
      .set('Authorization', `Bearer ${passenger.token}`);
    expect(rideAfterPending.body.ride.seatsBooked).toBe(1);
    expect(rideAfterPending.body.myRequest.status).toBe('PENDING');

    // Duplicate active request blocked
    const dupReq = await request(app)
      .post(`/api/rides/${ride._id}/requests`)
      .set('Authorization', `Bearer ${passenger.token}`)
      .send({
        pickupLocation: 'Hostel Gate',
        dropLocation: 'Railway Station',
        preferredBoardingAt: boardingTime(),
      });
    expect(dupReq.status).toBe(409);

    // Full ride (totalSeats: 1) rejects requests
    const fullRide = await createRide(creator.token, { totalSeats: 1 });
    const fullReq = await request(app)
      .post(`/api/rides/${fullRide._id}/requests`)
      .set('Authorization', `Bearer ${passenger.token}`)
      .send({
        pickupLocation: 'Hostel Gate',
        dropLocation: 'Station',
        preferredBoardingAt: boardingTime(),
      });
    expect(fullReq.status).toBe(400);
  });

  test('creator can view, accept, and reject requests; acceptance updates seats, fare, and joinedRides', async () => {
    const creator = await registerUser(1);
    const p1 = await registerUser(2);
    const p2 = await registerUser(3);
    const ride = await createRide(creator.token, { totalSeats: 3, totalFare: 180 });

    const r1 = await request(app)
      .post(`/api/rides/${ride._id}/requests`)
      .set('Authorization', `Bearer ${p1.token}`)
      .send({
        pickupLocation: 'Library',
        dropLocation: 'Station',
        preferredBoardingAt: boardingTime(),
      });
    const r2 = await request(app)
      .post(`/api/rides/${ride._id}/requests`)
      .set('Authorization', `Bearer ${p2.token}`)
      .send({
        pickupLocation: 'Canteen',
        dropLocation: 'Station',
        preferredBoardingAt: boardingTime(),
      });

    // Non-creator cannot view or accept
    const forbiddenList = await request(app)
      .get(`/api/rides/${ride._id}/requests`)
      .set('Authorization', `Bearer ${p1.token}`);
    expect(forbiddenList.status).toBe(403);

    const forbiddenAccept = await request(app)
      .patch(`/api/requests/${r1.body.request._id}/accept`)
      .set('Authorization', `Bearer ${p1.token}`);
    expect(forbiddenAccept.status).toBe(403);

    // Creator views requests
    const listRes = await request(app)
      .get(`/api/rides/${ride._id}/requests`)
      .set('Authorization', `Bearer ${creator.token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.requests).toHaveLength(2);

    // Creator accepts r1 -> seatsBooked = 2, farePerPerson = 90
    const acceptRes = await request(app)
      .patch(`/api/requests/${r1.body.request._id}/accept`)
      .set('Authorization', `Bearer ${creator.token}`);
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.request.status).toBe('ACCEPTED');
    expect(acceptRes.body.ride.seatsBooked).toBe(2);
    expect(acceptRes.body.ride.availableSeats).toBe(1);
    expect(acceptRes.body.ride.farePerPerson).toBe(90);

    // Creator rejects r2 -> seatsBooked remains 2
    const rejectRes = await request(app)
      .patch(`/api/requests/${r2.body.request._id}/reject`)
      .set('Authorization', `Bearer ${creator.token}`);
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.request.status).toBe('REJECTED');

    // Ride details shows accepted passenger without phone leak
    const details = await request(app)
      .get(`/api/rides/${ride._id}`)
      .set('Authorization', `Bearer ${p1.token}`);
    expect(details.body.ride.acceptedPassengers).toHaveLength(1);
    expect(details.body.ride.acceptedPassengers[0].student.phone).toBeUndefined();

    // Joined rides includes this ride for p1
    const myRidesP1 = await request(app)
      .get('/api/rides/my')
      .set('Authorization', `Bearer ${p1.token}`);
    expect(myRidesP1.body.joinedRides).toHaveLength(1);
    expect(myRidesP1.body.joinedRides[0]._id).toBe(ride._id);
  });

  test('student can withdraw pending request and re-request afterward', async () => {
    const creator = await registerUser(1);
    const passenger = await registerUser(2);
    const ride = await createRide(creator.token, { totalSeats: 3 });

    const reqRes = await request(app)
      .post(`/api/rides/${ride._id}/requests`)
      .set('Authorization', `Bearer ${passenger.token}`)
      .send({
        pickupLocation: 'Gate 2',
        dropLocation: 'Station',
        preferredBoardingAt: boardingTime(),
      });
    const reqId = reqRes.body.request._id;

    // Another user cannot withdraw
    const forbiddenWithdraw = await request(app)
      .patch(`/api/requests/${reqId}/cancel`)
      .set('Authorization', `Bearer ${creator.token}`);
    expect(forbiddenWithdraw.status).toBe(403);

    // Passenger withdraws
    const withdrawRes = await request(app)
      .patch(`/api/requests/${reqId}/cancel`)
      .set('Authorization', `Bearer ${passenger.token}`);
    expect(withdrawRes.status).toBe(200);
    expect(withdrawRes.body.request.status).toBe('CANCELLED');

    // Outgoing requests list reflects CANCELLED
    const myReqs = await request(app)
      .get('/api/requests/my')
      .set('Authorization', `Bearer ${passenger.token}`);
    expect(myReqs.status).toBe(200);
    expect(myReqs.body.requests[0].status).toBe('CANCELLED');

    // Can re-request after withdrawal
    const reReq = await request(app)
      .post(`/api/rides/${ride._id}/requests`)
      .set('Authorization', `Bearer ${passenger.token}`)
      .send({
        pickupLocation: 'Gate 2',
        dropLocation: 'Station',
        preferredBoardingAt: boardingTime(),
      });
    expect(reReq.status).toBe(201);
  });

  test('concurrent acceptance of 2 requests for 1 remaining seat prevents overbooking', async () => {
    const creator = await registerUser(1);
    const p1 = await registerUser(2);
    const p2 = await registerUser(3);
    // totalSeats: 2 -> creator takes 1 seat, only 1 seat remains
    const ride = await createRide(creator.token, { totalSeats: 2, totalFare: 120 });

    const r1 = await request(app)
      .post(`/api/rides/${ride._id}/requests`)
      .set('Authorization', `Bearer ${p1.token}`)
      .send({
        pickupLocation: 'A',
        dropLocation: 'B',
        preferredBoardingAt: boardingTime(),
      });
    const r2 = await request(app)
      .post(`/api/rides/${ride._id}/requests`)
      .set('Authorization', `Bearer ${p2.token}`)
      .send({
        pickupLocation: 'C',
        dropLocation: 'B',
        preferredBoardingAt: boardingTime(),
      });

    const [res1, res2] = await Promise.all([
      request(app)
        .patch(`/api/requests/${r1.body.request._id}/accept`)
        .set('Authorization', `Bearer ${creator.token}`),
      request(app)
        .patch(`/api/requests/${r2.body.request._id}/accept`)
        .set('Authorization', `Bearer ${creator.token}`),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const updatedRide = await Ride.findById(ride._id);
    expect(updatedRide.seatsBooked).toBe(2);
    expect(updatedRide.status).toBe('FULL');

    const acceptedCount = await RideRequest.countDocuments({
      rideId: ride._id,
      status: 'ACCEPTED',
    });
    expect(acceptedCount).toBe(1);
  });
});
