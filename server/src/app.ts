import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { generalApiLimiter } from './middleware/rateLimiter.js';
import { getUploadDir } from './middleware/upload.js';
import { getAIProviderStatus } from './providers/ai/index.js';
import { prisma } from './lib/prisma.js';
import authRoutes from './routes/authRoutes.js';
import complaintRoutes from './routes/complaintRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import speechRoutes from './routes/speechRoutes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  const allowedOrigins = new Set(
    env.CLIENT_URL.split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
  if (process.env.VERCEL_URL) {
    allowedOrigins.add(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    allowedOrigins.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin) || origin.endsWith('.vercel.app')) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());
  app.use('/api', generalApiLimiter);

  // Serve uploaded evidence attachments
  app.use('/uploads', express.static(getUploadDir()));

  app.get('/api/health', async (_req, res) => {
    try {
      const complaintCount = await prisma.complaint.count();
      res.json({
        status: 'ok',
        dbConnected: true,
        service: 'AWAAZ API',
        ai: getAIProviderStatus(),
        demoRecordsCount: complaintCount,
        disclaimer:
          'AWAAZ Demonstration System — Not connected to any official government portal.',
      });
    } catch (error) {
      console.error('Healthcheck database check failed:', error);
      res.json({
        status: 'degraded',
        dbConnected: false,
        service: 'AWAAZ API',
        ai: getAIProviderStatus(),
        demoRecordsCount: 0,
        databaseError:
          error instanceof Error ? error.message : 'Database connection unavailable',
        disclaimer:
          'AWAAZ Demonstration System — Not connected to any official government portal.',
      });
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/complaints', complaintRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/speech', speechRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  app.use(errorHandler);
  return app;
}
