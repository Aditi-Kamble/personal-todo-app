process.env.JWT_SECRET = 'test-secret';
process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');

jest.setTimeout(180000);

let mongod;
let alice;
let bob;
let aliceTask;

const register = async (name, email) => {
  const res = await request(app).post('/api/auth/register').send({ name, email, password: 'secret123' });
  return res.body.token;
};
const as = (token) => ({ Authorization: `Bearer ${token}` });

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  alice = await register('Alice', 'alice@example.com');
  bob = await register('Bob', 'bob@example.com');
  const res = await request(app)
    .post('/api/tasks')
    .set(as(alice))
    .send({ title: "Alice's private task", priority: 'high' });
  aliceTask = res.body.task;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('task privacy', () => {
  test('requests without a token are rejected', async () => {
    expect((await request(app).get('/api/tasks')).status).toBe(401);
  });

  test('owner can read their task', async () => {
    const res = await request(app).get(`/api/tasks/${aliceTask._id}`).set(as(alice));
    expect(res.status).toBe(200);
  });

  test("another user's list never contains it", async () => {
    const res = await request(app).get('/api/tasks').set(as(bob));
    expect(res.body.tasks).toHaveLength(0);
  });

  test("another user cannot view, edit, complete or delete it", async () => {
    const url = `/api/tasks/${aliceTask._id}`;
    expect((await request(app).get(url).set(as(bob))).status).toBe(404);
    expect((await request(app).put(url).set(as(bob)).send({ title: 'hacked' })).status).toBe(404);
    expect((await request(app).patch(`${url}/toggle`).set(as(bob))).status).toBe(404);
    expect((await request(app).delete(url).set(as(bob))).status).toBe(404);
  });

  test('the task is untouched after those attempts', async () => {
    const res = await request(app).get(`/api/tasks/${aliceTask._id}`).set(as(alice));
    expect(res.body.task.title).toBe("Alice's private task");
    expect(res.body.task.completed).toBe(false);
  });

  test('a user id sent in the body cannot reassign ownership', async () => {
    const bobId = (await request(app).get('/api/profile').set(as(bob))).body.user.id;
    const res = await request(app)
      .post('/api/tasks')
      .set(as(alice))
      .send({ title: 'Sneaky', user: bobId });
    expect(res.body.task.user).not.toBe(bobId);
    expect((await request(app).get('/api/tasks').set(as(bob))).body.tasks).toHaveLength(0);
  });
});

describe('task overview', () => {
  test('overdue and upcoming are computed per user', async () => {
    const day = 86400000;
    await request(app).post('/api/tasks').set(as(bob)).send({ title: 'late', dueDate: new Date(Date.now() - day) });
    await request(app).post('/api/tasks').set(as(bob)).send({ title: 'soon', dueDate: new Date(Date.now() + 2 * day) });
    const stats = (await request(app).get('/api/tasks/stats').set(as(bob))).body;
    expect(stats.overdue).toBe(1);
    expect(stats.upcoming).toBe(1);
    expect(stats.all).toBe(2);
  });
});
