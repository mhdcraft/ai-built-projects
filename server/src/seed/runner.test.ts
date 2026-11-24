import mongoose from 'mongoose';
import { pino } from 'pino';
import { describe, expect, it, vi } from 'vitest';
import { createRandom } from './random.js';
import type { Seeder } from './registry.js';
import { assertSeedAllowed, parseSeedArgs, runSeed } from './runner.js';

const logger = pino({ level: 'silent' });

describe('parseSeedArgs', () => {
  it('defaults to no reset, all seeders, normal size', () => {
    expect(parseSeedArgs([])).toEqual({ reset: false, size: 'normal' });
  });

  it('reads --reset, --only and --size', () => {
    expect(parseSeedArgs(['--reset', '--only=users', '--size=large'])).toEqual({
      reset: true,
      only: 'users',
      size: 'large',
    });
  });

  it('rejects unknown flags and sizes', () => {
    expect(() => parseSeedArgs(['--force'])).toThrow();
    expect(() => parseSeedArgs(['--size=huge'])).toThrow();
  });
});

describe('assertSeedAllowed', () => {
  it('refuses in production', () => {
    expect(() => assertSeedAllowed('production')).toThrow(/production/);
  });

  it('allows development and test', () => {
    expect(() => assertSeedAllowed('development')).not.toThrow();
    expect(() => assertSeedAllowed('test')).not.toThrow();
  });
});

describe('createRandom', () => {
  it('gives the same sequence for the same seed', () => {
    const a = createRandom(42);
    const b = createRandom(42);
    expect(Array.from({ length: 5 }, () => a.int(1, 100))).toEqual(
      Array.from({ length: 5 }, () => b.int(1, 100)),
    );
  });

  it('stays within bounds', () => {
    const r = createRandom();
    for (let i = 0; i < 1000; i++) {
      const n = r.int(3, 7);
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(7);
    }
  });
});

describe('runSeed', () => {
  it('runs with an empty registry and drops the database on --reset', async () => {
    await mongoose.connection.collection('leftovers').insertOne({ x: 1 });
    const ran = await runSeed({ args: parseSeedArgs(['--reset']), seeders: [], logger });
    expect(ran).toEqual([]);
    expect(await mongoose.connection.collection('leftovers').countDocuments()).toBe(0);
  });

  it('runs only the seeder named by --only, in registry order otherwise', async () => {
    const calls: string[] = [];
    const make = (name: string): Seeder => ({ name, run: vi.fn(async () => void calls.push(name)) });
    const seeders = [make('users'), make('catalog')];

    await runSeed({ args: parseSeedArgs([]), seeders, logger });
    expect(calls).toEqual(['users', 'catalog']);

    calls.length = 0;
    await runSeed({ args: parseSeedArgs(['--only=catalog']), seeders, logger });
    expect(calls).toEqual(['catalog']);
  });

  it('fails on an unknown --only name', async () => {
    await expect(runSeed({ args: parseSeedArgs(['--only=nope']), seeders: [], logger })).rejects.toThrow(
      /nope/,
    );
  });
});
