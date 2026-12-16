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
    User.syncIndexes(),
    Ride.syncIndexes(),
    RideRequest.syncIndexes(),
  ]);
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

const sampleStudent = {
  name: 'Aarav Sharma',
  studentId: 'CS2024001',
  email: 'aarav@college.edu',
  phone: '9876543210',
  password: 'Password123',
  confirmPassword: 'Password123',
};

describe('Phase 2 – Health, Database & Authentication', () => {
  test('GET /api/health returns ok and connected database status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  test('POST /api/auth/register creates student, hashes password, and returns JWT', async () => {
    const res = await request(app).post('/api/auth/register').send(sampleStudent);

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('aarav@college.edu');
    expect(res.body.user.studentId).toBe('CS2024001');
    expect(res.body.user.passwordHash).toBeUndefined();

    const dbUser = await User.findOne({ email: 'aarav@college.edu' }).select('+passwordHash');
    expect(dbUser).toBeTruthy();
    expect(dbUser.passwordHash).not.toBe(sampleStudent.password);
    expect(dbUser.passwordHash.startsWith('$2')).toBe(true);
  });

  test('POST /api/auth/register rejects duplicate email and duplicate studentId', async () => {
    await request(app).post('/api/auth/register').send(sampleStudent);

    const dupEmail = await request(app)
      .post('/api/auth/register')
      .send({ ...sampleStudent, studentId: 'CS2024002' });
    expect(dupEmail.status).toBe(409);

    const dupId = await request(app)
      .post('/api/auth/register')
      .send({ ...sampleStudent, email: 'other@college.edu', studentId: 'cs2024001' });
    expect(dupId.status).toBe(409);
  });

  test('POST /api/auth/register validates required fields and password match', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      studentId: '',
      email: 'not-an-email',
      phone: '12',
      password: '123',
      confirmPassword: '456',
    });

    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  test('POST /api/auth/login authenticates valid user and rejects invalid credentials', async () => {
    await request(app).post('/api/auth/register').send(sampleStudent);

    const ok = await request(app).post('/api/auth/login').send({
      email: 'aarav@college.edu',
      password: 'Password123',
    });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();
    expect(ok.body.user.passwordHash).toBeUndefined();

    const wrongPass = await request(app).post('/api/auth/login').send({
      email: 'aarav@college.edu',
      password: 'WrongPassword',
    });
    expect(wrongPass.status).toBe(401);

    const missingUser = await request(app).post('/api/auth/login').send({
      email: 'nobody@college.edu',
      password: 'Password123',
    });
    expect(missingUser.status).toBe(401);
  });

  test('GET /api/auth/me protects route and returns user for valid JWT', async () => {
    const noToken = await request(app).get('/api/auth/me');
    expect(noToken.status).toBe(401);

    const badToken = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badToken.status).toBe(401);

    const reg = await request(app).post('/api/auth/register').send(sampleStudent);
    const valid = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);

    expect(valid.status).toBe(200);
    expect(valid.body.user.email).toBe('aarav@college.edu');
    expect(valid.body.user.passwordHash).toBeUndefined();
  });

  test('PATCH /api/users/me and /api/users/me/password update profile and password securely', async () => {
    const reg = await request(app).post('/api/auth/register').send(sampleStudent);
    const token = reg.body.token;

    const updated = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Aarav K. Sharma', phone: '9998887776' });

    expect(updated.status).toBe(200);
    expect(updated.body.user.name).toBe('Aarav K. Sharma');
    expect(updated.body.user.phone).toBe('9998887776');

    const badPass = await request(app)
      .patch('/api/users/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'wrong', newPassword: 'NewPassword123' });
    expect(badPass.status).toBe(401);

    const goodPass = await request(app)
      .patch('/api/users/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'Password123', newPassword: 'NewPassword123' });
    expect(goodPass.status).toBe(200);

    const loginNew = await request(app).post('/api/auth/login').send({
      email: 'aarav@college.edu',
      password: 'NewPassword123',
    });
    expect(loginNew.status).toBe(200);
  });

  test('RideRequest partial unique index blocks duplicate PENDING but allows re-request after REJECTED', async () => {
    const rideId = new mongoose.Types.ObjectId();
    const studentId = new mongoose.Types.ObjectId();

    const first = await RideRequest.create({
      rideId,
      studentId,
      pickupLocation: 'Main Gate',
      dropLocation: 'Metro Station',
      preferredBoardingAt: new Date(Date.now() + 3600000),
      status: 'PENDING',
    });

    await expect(
      RideRequest.create({
        rideId,
        studentId,
        pickupLocation: 'Library',
        dropLocation: 'Metro Station',
        preferredBoardingAt: new Date(Date.now() + 3600000),
        status: 'PENDING',
      })
    ).rejects.toThrow();

    first.status = 'REJECTED';
    await first.save();

    const second = await RideRequest.create({
      rideId,
      studentId,
      pickupLocation: 'Library',
      dropLocation: 'Metro Station',
      preferredBoardingAt: new Date(Date.now() + 3600000),
      status: 'PENDING',
    });
    expect(second.status).toBe('PENDING');
  });
});
