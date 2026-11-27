import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import fs from 'fs';
import helmet from 'helmet';
import http from 'http';
import path from 'path';
import { connectDB } from './server/config/db.js';
import { config } from './server/config/env.js';
import { csrfOriginGuard } from './server/middleware/authMiddleware.js';
import { errorHandler, notFoundHandler } from './server/middleware/errorMiddleware.js';
import authRoutes from './server/routes/authRoutes.js';
import categoryRoutes from './server/routes/categoryRoutes.js';
import couponRoutes from './server/routes/couponRoutes.js';
import dashboardRoutes from './server/routes/dashboardRoutes.js';
import foodRoutes from './server/routes/foodRoutes.js';
import orderRoutes from './server/routes/orderRoutes.js';
import reservationRoutes from './server/routes/reservationRoutes.js';
import reviewRoutes from './server/routes/reviewRoutes.js';
import uploadRoutes from './server/routes/uploadRoutes.js';
import { seedDatabase } from './server/seed.js';
import { initSocket } from './server/socket.js';

async function startServer() {
  await connectDB();
  await seedDatabase({ force: false });

  const app = express();
  app.set('trust proxy', 1);

  const server = http.createServer(app);
  initSocket(server);

  // Security headers (frameguard disabled for iframe embedding in preview environments)
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        return callback(null, origin);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Serve local uploaded images safely
  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  app.use('/uploads', express.static(uploadsDir));

  // Protect cookie-authenticated API mutations
  app.use('/api', csrfOriginGuard);

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.status(200).json({ success: true, service: 'RestaurantPro API', timestamp: new Date().toISOString() });
  });

  // REST API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/foods', foodRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/reservations', reservationRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/coupons', couponRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/upload', uploadRoutes);

  // 404 for unknown /api routes
  app.use('/api', notFoundHandler);

  // Frontend Vite integration (dev) or static dist serving (prod)
  if (config.nodeEnv !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(errorHandler);

  server.listen(config.port, '0.0.0.0', () => {
    console.log(`[RestaurantPro] Server running on http://0.0.0.0:${config.port} (${config.nodeEnv})`);
  });
}

startServer().catch((err) => {
  console.error('[RestaurantPro] Fatal startup error:', err);
  process.exit(1);
});
