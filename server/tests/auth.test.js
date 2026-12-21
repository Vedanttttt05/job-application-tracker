const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

// Test env must be set before the app (and config/env.js) is loaded.
process.env.JWT_SECRET = 'test-secret';
process.env.NODE_ENV = 'test';

let mongod;
let mongoose;
let app;
let User;

before(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();

  mongoose = require('mongoose');
  await mongoose.connect(process.env.MONGODB_URI);

  app = require('../src/app');
  User = require('../src/models/User');
}, { timeout: 600000 });

after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await User.deleteMany({});
});

const credentials = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  password: 'correct-horse',
};

async function registerUser(overrides = {}) {
  return request(app)
    .post('/api/auth/register')
    .send({ ...credentials, ...overrides });
}

describe('POST /api/auth/register', () => {
  it('creates a user and returns it with a token, without passwordHash', async () => {
    const res = await registerUser();

    assert.equal(res.status, 201);
    assert.equal(res.body.user.email, 'ada@example.com');
    assert.equal(res.body.user.name, 'Ada Lovelace');
    assert.equal(res.body.user.passwordHash, undefined);
    assert.equal(typeof res.body.token, 'string');
  });

  it('stores the password hashed, not in plain text', async () => {
    await registerUser();

    const stored = await User.findOne({ email: credentials.email }).select('+passwordHash');
    assert.notEqual(stored.passwordHash, credentials.password);
    assert.match(stored.passwordHash, /^\$2[aby]\$/);
  });

  it('returns 409 when the email is already registered', async () => {
    await registerUser();
    const res = await registerUser();

    assert.equal(res.status, 409);
    assert.equal(res.body.message, 'Email is already registered');
  });

  it('returns 400 with field errors for invalid input', async () => {
    const res = await registerUser({ email: 'not-an-email', password: 'short' });

    assert.equal(res.status, 400);
    assert.equal(res.body.message, 'Validation failed');
    const fields = res.body.errors.map((e) => e.field);
    assert.ok(fields.includes('email'));
    assert.ok(fields.includes('password'));
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await registerUser();
  });

  it('returns the user and a token for correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: credentials.email, password: credentials.password });

    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, credentials.email);
    assert.equal(res.body.user.passwordHash, undefined);
    assert.equal(typeof res.body.token, 'string');
  });

  it('returns 401 with a generic message for a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: credentials.email, password: 'wrong-password' });

    assert.equal(res.status, 401);
    assert.equal(res.body.message, 'Invalid email or password');
  });

  it('returns 401 with the same generic message for an unknown email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: credentials.password });

    assert.equal(res.status, 401);
    assert.equal(res.body.message, 'Invalid email or password');
  });
});

describe('GET /api/auth/me', () => {
  it('returns the signed-in user for a valid token', async () => {
    const registered = await registerUser();

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${registered.body.token}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, credentials.email);
    assert.equal(res.body.user.passwordHash, undefined);
  });

  it('returns 401 when no token is sent', async () => {
    const res = await request(app).get('/api/auth/me');

    assert.equal(res.status, 401);
    assert.equal(res.body.message, 'Authentication required');
  });

  it('returns 401 for an invalid token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-real-token');

    assert.equal(res.status, 401);
  });
});
