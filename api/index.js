import connectDB from '../server/config/db.js';
import createApp from '../server/app.js';

const app = createApp();

export default async function handler(req, res) {
  const missing = ['MONGO_URI', 'JWT_SECRET'].filter((name) => !process.env[name]);
  if (missing.length) {
    return res.status(500).json({
      success: false,
      message: `Missing required environment variables: ${missing.join(', ')}`,
    });
  }

  try {
    await connectDB({ exitOnError: false });
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    return res.status(503).json({
      success: false,
      message: 'Database connection unavailable',
    });
  }

  return app(req, res);
}
