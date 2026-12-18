import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Task from '../models/Task.js';

const DEMO_EMAIL = 'demo@taskmanager.ai';

async function seed() {
  await connectDB();
  await Promise.all([User.syncIndexes(), Task.syncIndexes()]);

  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    user = await User.create({
      name: 'Demo User',
      email: DEMO_EMAIL,
      password: 'demo12345',
    });
    console.log(`Created demo user: ${DEMO_EMAIL} (password: demo12345)`);
  } else {
    console.log(`Demo user already exists: ${DEMO_EMAIL}`);
  }

  const existingCount = await Task.countDocuments({ user: user._id });
  if (existingCount === 0) {
    const dayMs = 24 * 60 * 60 * 1000;
    const now = Date.now();

    await Task.insertMany([
      {
        user: user._id,
        title: 'Finalize REST API authentication & rate limiting',
        description:
          'Verify JWT token validation, bcrypt hashing, and rate-limiter headers across /api/auth and /api/ai endpoints.',
        priority: 'high',
        status: 'in-progress',
        category: 'Engineering',
        deadline: new Date(now + 1 * dayMs),
        aiGenerated: true,
        subtasks: [
          { title: 'Verify 401 responses on missing or expired Bearer tokens', completed: true },
          { title: 'Confirm user-scoped Mongoose queries block cross-user reads', completed: true },
          { title: 'Run Supertest API integration suite', completed: false },
        ],
      },
      {
        user: user._id,
        title: 'Prepare sprint demo & architecture walkthrough',
        description:
          'Document database relationships, Express controller/service layering, and AI fallback behavior for review.',
        priority: 'high',
        status: 'todo',
        category: 'Work',
        deadline: new Date(now - 1 * dayMs), // intentionally overdue for demo visibility
        aiGenerated: false,
        subtasks: [
          { title: 'Capture desktop and mobile dashboard screenshots', completed: false },
          { title: 'Review API documentation table in README.md', completed: false },
        ],
      },
      {
        user: user._id,
        title: 'Refactor task filter bar for mobile breakpoints',
        description:
          'Ensure search input, status pills, and sort controls stack cleanly at 375px width without horizontal overflow.',
        priority: 'medium',
        status: 'done',
        category: 'Design',
        deadline: new Date(now - 2 * dayMs),
        aiGenerated: false,
        subtasks: [
          { title: 'Test 375px and 768px responsive grids', completed: true },
          { title: 'Verify contrast and focus rings', completed: true },
        ],
      },
      {
        user: user._id,
        title: 'Study MongoDB compound indexing strategies',
        description:
          'Review how { user: 1, status: 1, deadline: 1 } accelerates filtered task queries and dashboard stats.',
        priority: 'low',
        status: 'done',
        category: 'Learning',
        deadline: new Date(now + 5 * dayMs),
        aiGenerated: true,
        subtasks: [],
      },
      {
        user: user._id,
        title: 'Configure production deployment on Render & Vercel',
        description:
          'Set MongoDB Atlas URI, JWT_SECRET, CLIENT_URL, and VITE_API_URL environment variables for production.',
        priority: 'medium',
        status: 'in-progress',
        category: 'Work',
        deadline: new Date(now + 3 * dayMs),
        aiGenerated: false,
        subtasks: [
          { title: 'Add client/vercel.json SPA rewrite rule', completed: true },
          { title: 'Verify /api/health returns database: connected', completed: false },
        ],
      },
      {
        user: user._id,
        title: 'Plan next week productivity goals',
        description:
          'Review completed milestones, archive finished tasks, and set top 3 priorities for Monday.',
        priority: 'low',
        status: 'todo',
        category: 'Personal',
        deadline: new Date(now + 6 * dayMs),
        aiGenerated: false,
        subtasks: [],
      },
    ]);
    console.log('Seeded 6 sample tasks in MongoDB.');
  } else {
    console.log(`Demo user already has ${existingCount} tasks.`);
  }

  await mongoose.disconnect();
  console.log('MongoDB seed complete.');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
