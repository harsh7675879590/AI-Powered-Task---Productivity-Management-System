import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_automated_suite';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/ai_task_manager_test';
process.env.AI_API_KEY = '';

const { default: app } = await import('../src/app.js');
const { connectDB } = await import('../src/config/db.js');

describe('AI-Powered Task & Productivity Manager API', () => {
  let tokenA = '';
  let tokenB = '';
  let createdTaskId = '';

  before(async () => {
    await connectDB();
    await mongoose.connection.dropDatabase();
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  describe('Authentication', () => {
    it('rejects short password on register', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: '123',
      });
      assert.equal(res.status, 400);
      assert.ok(Array.isArray(res.body.errors));
    });

    it('registers User A and returns JWT', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
      });
      assert.equal(res.status, 201);
      assert.ok(res.body.token);
      assert.equal(res.body.user.email, 'alice@example.com');
      tokenA = res.body.token;
    });

    it('rejects duplicate email registration with 409', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Clone',
        email: 'alice@example.com',
        password: 'password123',
      });
      assert.equal(res.status, 409);
    });

    it('rejects wrong password on login with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'wrongpassword',
      });
      assert.equal(res.status, 401);
    });

    it('protects /api/auth/me and returns current user', async () => {
      const unauth = await request(app).get('/api/auth/me');
      assert.equal(unauth.status, 401);

      const auth = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${tokenA}`);
      assert.equal(auth.status, 200);
      assert.equal(auth.body.user.name, 'Alice');
    });
  });

  describe('Tasks CRUD, Isolation, Filters & Stats', () => {
    it('creates tasks for User A', async () => {
      const pastDate = new Date(Date.now() - 86400000).toISOString();
      const res1 = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          title: 'Finish backend API',
          description: 'Implement express endpoints',
          priority: 'high',
          status: 'in-progress',
          category: 'Work',
          deadline: pastDate,
        });
      assert.equal(res1.status, 201);
      createdTaskId = res1.body.task._id;

      const res2 = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          title: 'Read React docs',
          priority: 'low',
          status: 'done',
          category: 'Learning',
        });
      assert.equal(res2.status, 201);
    });

    it('isolates User A tasks from User B', async () => {
      const regB = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'password123',
      });
      tokenB = regB.body.token;

      const listB = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${tokenB}`);
      assert.equal(listB.status, 200);
      assert.equal(listB.body.count, 0);

      const getOther = await request(app)
        .get(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${tokenB}`);
      assert.equal(getOther.status, 404);
    });

    it('supports search, filtering, sorting, and stats', async () => {
      const filtered = await request(app)
        .get('/api/tasks?search=backend&priority=high&sort=deadline')
        .set('Authorization', `Bearer ${tokenA}`);
      assert.equal(filtered.status, 200);
      assert.equal(filtered.body.count, 1);
      assert.equal(filtered.body.tasks[0].title, 'Finish backend API');

      const overdueOnly = await request(app)
        .get('/api/tasks?overdue=true')
        .set('Authorization', `Bearer ${tokenA}`);
      assert.equal(overdueOnly.status, 200);
      assert.equal(overdueOnly.body.count, 1);

      const stats = await request(app)
        .get('/api/tasks/stats')
        .set('Authorization', `Bearer ${tokenA}`);
      assert.equal(stats.status, 200);
      assert.equal(stats.body.total, 2);
      assert.equal(stats.body.done, 1);
      assert.equal(stats.body.overdue, 1);
      assert.equal(stats.body.completionRate, 50);
    });

    it('updates and deletes a task', async () => {
      const updated = await request(app)
        .put(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ status: 'done' });
      assert.equal(updated.status, 200);
      assert.equal(updated.body.task.status, 'done');

      const deleted = await request(app)
        .delete(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${tokenA}`);
      assert.equal(deleted.status, 200);
    });
  });

  describe('AI Endpoints (Mock Fallback)', () => {
    it('generates mock description and steps when AI_API_KEY is unset', async () => {
      const desc = await request(app)
        .post('/api/ai/describe')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ title: 'Prepare sprint demo', category: 'Work' });
      assert.equal(desc.status, 200);
      assert.equal(desc.body.source, 'mock');
      assert.ok(desc.body.description.includes('Prepare sprint demo'));

      const steps = await request(app)
        .post('/api/ai/breakdown')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ title: 'Prepare sprint demo' });
      assert.equal(steps.status, 200);
      assert.equal(steps.body.source, 'mock');
      assert.ok(Array.isArray(steps.body.steps) && steps.body.steps.length >= 4);

      const suggestions = await request(app)
        .get('/api/ai/suggestions')
        .set('Authorization', `Bearer ${tokenA}`);
      assert.equal(suggestions.status, 200);
      assert.equal(suggestions.body.source, 'mock');
      assert.ok(typeof suggestions.body.summary === 'string');
      assert.ok(Array.isArray(suggestions.body.tips));
    });

    it('validates missing title on AI endpoints', async () => {
      const res = await request(app)
        .post('/api/ai/describe')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ title: '   ' });
      assert.equal(res.status, 400);
    });
  });
});
