import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let connectionListenersRegistered = false;
let dbConnectPromise: Promise<typeof mongoose> | null = null;

export async function connectDB(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (dbConnectPromise) {
    return dbConnectPromise;
  }

  dbConnectPromise = (async () => {
    const connectStart = Date.now();
    try {
      const conn = await mongoose.connect(env.MONGODB_URI, {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        maxPoolSize: 10,
        minPoolSize: 1,
        maxIdleTimeMS: 60000,
        autoIndex: !env.isProduction,
      });

      logger.info('MongoDB connected successfully', {
        context: {
          host: conn.connection.host,
          database: conn.connection.name,
          durationMs: Date.now() - connectStart,
        },
      });

      if (!connectionListenersRegistered) {
        mongoose.connection.on('error', (err) => {
          logger.error('MongoDB connection runtime error', { err });
        });

        mongoose.connection.on('disconnected', () => {
          logger.warn('MongoDB disconnected');
        });

        connectionListenersRegistered = true;
      }

      return conn;
    } catch (error) {
      logger.error('MongoDB initial connection failure', { err: error });
      // Do not call process.exit() in a serverless function.
      // Let the Express middleware return a controlled 503 response.
      throw error;
    } finally {
      dbConnectPromise = null;
    }
  })();

  return dbConnectPromise;
}

export async function disconnectDB(): Promise<void> {
  dbConnectPromise = null;
  await mongoose.disconnect();
}
