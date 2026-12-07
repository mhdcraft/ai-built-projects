import mongoose from 'mongoose';
import { logger } from './logger.js';

// No transactions in this project (standalone MongoDB). Multi-document writes stay consistent with
// a single-document atomic update first and a compensating update if a later write fails
// (see "Stock movements" in server/CLAUDE.md).

export async function connectDb(uri: string): Promise<typeof mongoose> {
  mongoose.set('strictQuery', true);
  const connection = await mongoose.connect(uri);
  logger.info({ db: connection.connection.name }, 'MongoDB connected');
  return connection;
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}
