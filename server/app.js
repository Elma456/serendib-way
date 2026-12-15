import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import placeRoutes from './routes/placeRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import wishlistRoutes from './routes/wishlistRoutes.js';
import aboutRoutes from './routes/aboutRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import userRoutes from './routes/userRoutes.js';
import tripRoutes from './routes/tripRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { imagesOnly, securityHeaders } from './middleware/security.js';
import { UPLOAD_DIR } from './utils/files.js';

// The API itself, without a database connection or a port, so tests can use it too
const createApp = () => {
  const app = express();

  app.disable('x-powered-by');
  // set TRUST_PROXY=1 when the API sits behind one reverse proxy, so limits see real addresses
  if (process.env.TRUST_PROXY || process.env.VERCEL) {
    app.set('trust proxy', Number(process.env.TRUST_PROXY || 1));
  }

  const allowedOrigin =
    process.env.CLIENT_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:5173');

  app.use(securityHeaders);
  app.use(cors({ origin: allowedOrigin }));
  app.use(express.json({ limit: '100kb' }));

  // serve admin-uploaded images
  app.use('/uploads', imagesOnly, express.static(UPLOAD_DIR));

  app.use('/api/auth', authRoutes);
  app.use('/api/places', placeRoutes);
  app.use('/api', reviewRoutes);
  app.use('/api/wishlist', wishlistRoutes);
  app.use('/api/about', aboutRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/trips', tripRoutes);

  // keep these LAST
  app.use(notFound);
  app.use(errorHandler);

  return app;
};

export default createApp;
