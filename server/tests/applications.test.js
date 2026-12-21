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
let Application;

before(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();

  mongoose = require('mongoose');
  await mongoose.connect(process.env.MONGODB_URI);

  app = require('../src/app');
  User = require('../src/models/User');
  Application = require('../src/models/Application');
}, { timeout: 600000 });

after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await Application.deleteMany({});
  await User.deleteMany({});
});

async function signUp(email) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'correct-horse' });
  return { token: res.body.token, id: res.body.user._id };
}

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

async function createApp(token, fields = {}) {
  return request(app)
    .post('/api/applications')
    .set(auth(token))
    .send({ company: 'Acme', role: 'Engineer', ...fields });
}

describe('applications: authentication', () => {
  it('returns 401 for every route without a token', async () => {
    const res = await request(app).get('/api/applications');
    assert.equal(res.status, 401);
  });
});

describe('applications: CRUD', () => {
  let alice;

  beforeEach(async () => {
    alice = await signUp('alice@example.com');
  });

  it('creates an application owned by the signed-in user', async () => {
    const res = await createApp(alice.token, { notes: 'Referred by a friend' });

    assert.equal(res.status, 201);
    assert.equal(res.body.company, 'Acme');
    assert.equal(res.body.role, 'Engineer');
    assert.equal(res.body.status, 'applied');
    assert.equal(res.body.notes, 'Referred by a friend');
    assert.equal(res.body.user, alice.id);
  });

  it('lists only the signed-in user applications, newest appliedDate first', async () => {
    await createApp(alice.token, { company: 'Older', appliedDate: '2026-01-01' });
    await createApp(alice.token, { company: 'Newer', appliedDate: '2026-03-01' });

    const res = await request(app).get('/api/applications').set(auth(alice.token));

    assert.equal(res.status, 200);
    assert.deepEqual(
      res.body.map((a) => a.company),
      ['Newer', 'Older']
    );
  });

  it('gets one application by id', async () => {
    const created = await createApp(alice.token);

    const res = await request(app)
      .get(`/api/applications/${created.body._id}`)
      .set(auth(alice.token));

    assert.equal(res.status, 200);
    assert.equal(res.body._id, created.body._id);
  });

  it('updates an application with PATCH', async () => {
    const created = await createApp(alice.token);

    const res = await request(app)
      .patch(`/api/applications/${created.body._id}`)
      .set(auth(alice.token))
      .send({ status: 'interview', notes: 'Phone screen Monday' });

    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'interview');
    assert.equal(res.body.notes, 'Phone screen Monday');
    assert.equal(res.body.company, 'Acme');
  });

  it('deletes an application and returns 204', async () => {
    const created = await createApp(alice.token);

    const del = await request(app)
      .delete(`/api/applications/${created.body._id}`)
      .set(auth(alice.token));
    assert.equal(del.status, 204);

    const after = await request(app)
      .get(`/api/applications/${created.body._id}`)
      .set(auth(alice.token));
    assert.equal(after.status, 404);
  });

  it('returns 400 with the field name when company is missing', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set(auth(alice.token))
      .send({ role: 'Engineer' });

    assert.equal(res.status, 400);
    assert.equal(res.body.message, 'Validation failed');
    assert.ok(res.body.errors.some((e) => e.field === 'company'));
  });

  it('returns 404 for a malformed id', async () => {
    const res = await request(app)
      .get('/api/applications/not-an-object-id')
      .set(auth(alice.token));

    assert.equal(res.status, 404);
  });
});

describe('applications: ownership', () => {
  let alice;
  let bob;
  let aliceApp;

  beforeEach(async () => {
    alice = await signUp('alice@example.com');
    bob = await signUp('bob@example.com');
    aliceApp = await createApp(alice.token);
  });

  it("returns 404 when reading another user's application", async () => {
    const res = await request(app)
      .get(`/api/applications/${aliceApp.body._id}`)
      .set(auth(bob.token));
    assert.equal(res.status, 404);
  });

  it("returns 404 when updating another user's application", async () => {
    const res = await request(app)
      .patch(`/api/applications/${aliceApp.body._id}`)
      .set(auth(bob.token))
      .send({ status: 'rejected' });
    assert.equal(res.status, 404);

    const unchanged = await Application.findById(aliceApp.body._id);
    assert.equal(unchanged.status, 'applied');
  });

  it("returns 404 when deleting another user's application", async () => {
    const res = await request(app)
      .delete(`/api/applications/${aliceApp.body._id}`)
      .set(auth(bob.token));
    assert.equal(res.status, 404);

    assert.ok(await Application.findById(aliceApp.body._id));
  });

  it("does not list another user's applications", async () => {
    const res = await request(app).get('/api/applications').set(auth(bob.token));

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, []);
  });
});

describe('applications: status filter', () => {
  let alice;

  beforeEach(async () => {
    alice = await signUp('alice@example.com');
    await createApp(alice.token, { company: 'A', status: 'applied' });
    await createApp(alice.token, { company: 'B', status: 'interview' });
    await createApp(alice.token, { company: 'C', status: 'interview' });
    await createApp(alice.token, { company: 'D', status: 'offer' });
  });

  it('returns only applications with the requested status', async () => {
    const res = await request(app)
      .get('/api/applications?status=interview')
      .set(auth(alice.token));

    assert.equal(res.status, 200);
    assert.equal(res.body.length, 2);
    assert.ok(res.body.every((a) => a.status === 'interview'));
  });

  it('returns 400 for a status that is not in the enum', async () => {
    const res = await request(app)
      .get('/api/applications?status=ghosted')
      .set(auth(alice.token));

    assert.equal(res.status, 400);
    assert.ok(res.body.errors.some((e) => e.field === 'status'));
  });
});

describe('applications: GET /api/applications/stats', () => {
  it('returns zero for every status when the user has no applications', async () => {
    const alice = await signUp('alice@example.com');

    const res = await request(app)
      .get('/api/applications/stats')
      .set(auth(alice.token));

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { applied: 0, interview: 0, offer: 0, rejected: 0, total: 0 });
  });

  it('counts applications per status and the total', async () => {
    const alice = await signUp('alice@example.com');
    await createApp(alice.token, { status: 'applied' });
    await createApp(alice.token, { status: 'applied' });
    await createApp(alice.token, { status: 'interview' });
    await createApp(alice.token, { status: 'rejected' });

    const res = await request(app)
      .get('/api/applications/stats')
      .set(auth(alice.token));

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { applied: 2, interview: 1, offer: 0, rejected: 1, total: 4 });
  });

  it("does not count other users' applications", async () => {
    const alice = await signUp('alice@example.com');
    const bob = await signUp('bob@example.com');
    await createApp(alice.token, { status: 'offer' });
    await createApp(bob.token, { status: 'offer' });
    await createApp(bob.token, { status: 'interview' });

    const res = await request(app)
      .get('/api/applications/stats')
      .set(auth(alice.token));

    assert.deepEqual(res.body, { applied: 0, interview: 0, offer: 1, rejected: 0, total: 1 });
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/applications/stats');
    assert.equal(res.status, 401);
  });
});
