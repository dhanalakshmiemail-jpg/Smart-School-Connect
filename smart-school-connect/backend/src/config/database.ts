import mongoose from 'mongoose';
import { env } from './env';

// Serverless-friendly: reuse one connection across invocations of the same warm instance.
interface Cache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}
const g = globalThis as unknown as { __sscMongoose?: Cache };
const cache: Cache = g.__sscMongoose ?? (g.__sscMongoose = { conn: null, promise: null });

export async function connectDatabase(): Promise<typeof mongoose> {
  if (cache.conn && mongoose.connection.readyState === 1) return cache.conn;
  if (!cache.promise) {
    mongoose.set('strictQuery', true);
    cache.promise = mongoose.connect(env.MONGODB_URI, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 8000,
      maxPoolSize: 5,
    });
  }
  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null; // allow a retry on the next request
    throw err;
  }
  return cache.conn;
}

export const isDatabaseConnected = () => mongoose.connection.readyState === 1;
