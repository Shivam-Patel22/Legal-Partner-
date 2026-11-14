import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

export async function connectDB(): Promise<typeof mongoose> {
  try {
    const conn = await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      autoIndex: !env.isProduction, // Build indexes automatically in development/test
    });

    logger.info('MongoDB connected successfully', {
      context: { host: conn.connection.host, database: conn.connection.name },
    });

    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection runtime error', { err });
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });

    return conn;
  } catch (error) {
    logger.error('MongoDB initial connection failure', { err: error });
    // In test environment, let the test suite handle connection errors
    if (!env.isTest) {
      process.exit(1);
    }
    throw error;
  }
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}
