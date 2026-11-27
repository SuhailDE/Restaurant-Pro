import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

// Ephemeral secure fallback for dev/preview when JWT_SECRET is not configured
const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');

export const config = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  clientUrl: process.env.CLIENT_URL || process.env.APP_URL || 'http://localhost:3000',
  mongoUri: process.env.MONGO_URI ? process.env.MONGO_URI.trim() : '',
  jwtSecret: process.env.JWT_SECRET ? process.env.JWT_SECRET.trim() : ephemeralJwtSecret,
  jwtExpire: process.env.JWT_EXPIRE || '7d',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY ? process.env.STRIPE_SECRET_KEY.trim() : '',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME ? process.env.CLOUDINARY_CLOUD_NAME.trim() : '',
    apiKey: process.env.CLOUDINARY_API_KEY ? process.env.CLOUDINARY_API_KEY.trim() : '',
    apiSecret: process.env.CLOUDINARY_API_SECRET ? process.env.CLOUDINARY_API_SECRET.trim() : '',
  },
  seedDemoPassword: process.env.SEED_DEMO_PASSWORD || 'RestaurantPro#2026',
};
