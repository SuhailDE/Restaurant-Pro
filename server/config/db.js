import mongoose from 'mongoose';
import { config } from './env.js';

let usingMongo = false;

export async function connectDB() {
  if (!config.mongoUri) {
    usingMongo = false;
    console.log('[DB] No MONGO_URI configured — using persistent local JSON store (server/data/store.json)');
    return false;
  }

  try {
    await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    usingMongo = true;
    console.log(`[DB] Connected to MongoDB: ${mongoose.connection.host}`);
    return true;
  } catch (err) {
    usingMongo = false;
    console.warn(`[DB] MongoDB connection failed (${err.message}). Falling back to local persistent store.`);
    return false;
  }
}

export function isUsingMongo() {
  return usingMongo;
}
