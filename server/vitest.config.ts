import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globalSetup: ['./test/global-setup.ts'],
    setupFiles: ['./test/setup.ts'],
    // Env is validated at import time; tests connect to the in-memory replica set, not this URI.
    env: {
      NODE_ENV: 'test',
      MONGO_URI: 'mongodb://127.0.0.1:27017/inventory-test?replicaSet=rs0',
    },
    hookTimeout: 120_000,
  },
});
