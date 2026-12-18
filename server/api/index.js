import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';

export default async function handler(req, res) {
  if (req.url === '/api/health') {
    try {
      if (process.env.MONGO_URI) await connectDB();
    } catch {
      // Allow /api/health to report database: "disconnected" cleanly
    }
    return app(req, res);
  }

  try {
    await connectDB();
  } catch (err) {
    return res.status(503).json({
      message: process.env.MONGO_URI
        ? 'Database connection failed. Please verify MONGO_URI and Atlas Network Access (0.0.0.0/0).'
        : 'MONGO_URI is not configured on the backend yet.',
    });
  }

  return app(req, res);
}
