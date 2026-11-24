// One-time setup: turns the local MongoDB service (already started with `replSetName: rs0`)
// into an initiated single-node replica set. Safe to run again.
import { MongoClient } from 'mongodb';
import { env } from '../src/config/env.js';
import { logger } from '../src/lib/logger.js';

const REPLICA_SET = 'rs0';

async function main() {
  const url = new URL(env.MONGO_URI);
  const host = url.host || '127.0.0.1:27017';
  // Connect to the single node directly: the replica set may not exist yet.
  const client = new MongoClient(`mongodb://${host}/?directConnection=true`);
  await client.connect();
  const admin = client.db('admin');
  try {
    const status = await admin.command({ replSetGetStatus: 1 });
    logger.info({ set: status.set, members: status.members?.length }, 'Replica set already initiated');
  } catch (err) {
    const codeName = (err as { codeName?: string }).codeName;
    if (codeName === 'NotYetInitialized') {
      await admin.command({ replSetInitiate: { _id: REPLICA_SET, members: [{ _id: 0, host }] } });
      logger.info({ set: REPLICA_SET, host }, 'Replica set initiated');
    } else if (codeName === 'NoReplicationEnabled') {
      throw new Error(
        `mongod is not running with a replica set. Add "replication:\\n  replSetName: ${REPLICA_SET}" to mongod.cfg and restart the MongoDB service.`,
      );
    } else {
      throw err;
    }
  } finally {
    await client.close();
  }
}

main().catch((err: unknown) => {
  logger.fatal({ err }, 'Replica set setup failed');
  process.exit(1);
});
