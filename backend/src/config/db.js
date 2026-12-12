import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 3000,
      maxPoolSize: Number(process.env.MONGO_MAX_POOL_SIZE) || 20,
      minPoolSize: 2,
      // Build indexes automatically only in development; in production create them via a migration.
      autoIndex: env.nodeEnv !== 'production',
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return { inMemory: false };
  } catch (error) {
    const isLocalUri =
      env.mongoUri.includes('127.0.0.1') || env.mongoUri.includes('localhost');

    if (env.nodeEnv === 'development' && isLocalUri) {
      console.warn(
        `Local MongoDB unavailable (${error.message}). Starting in-memory MongoDB for development...`
      );
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      const memUri = memoryServer.getUri();
      const conn = await mongoose.connect(memUri);
      console.log(`In-Memory MongoDB Connected: ${conn.connection.host}`);
      return { inMemory: true };
    }

    console.error(`MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};
