/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { MongoMemoryServer } from 'mongodb-memory-server';

import { retryOnPortCollision } from '@/test/retry-port-collision';

import type { MongooseAdapter } from '@payloadcms/db-mongodb';
import type { Payload } from 'payload';

export interface TestPayload {
  payload: Payload;
  /**
   * Empties every collection and the uploads directory, so a test can start
   * from nothing without paying for a second Payload boot. Call it in
   * `beforeEach` when tests in one file write: each then arranges its own
   * state and none depends on the order they run in.
   */
  reset: () => Promise<void>;
  teardown: () => Promise<void>;
}

/**
 * Boots Payload against an in-memory MongoDB. Env vars must be set BEFORE
 * the payload config module is evaluated, so the config is imported
 * dynamically here — callers must not import `@payload-config` themselves.
 */
export const createTestPayload = async (): Promise<TestPayload> => {
  const mongod = await retryOnPortCollision(() => MongoMemoryServer.create());
  process.env.DATABASE_URL = mongod.getUri();
  process.env.PAYLOAD_SECRET ??= 'test-secret';
  // Uploads land in a directory of this spec's own, not in the working tree.
  const uploadsDir = mkdtempSync(path.join(tmpdir(), 'payload-uploads-'));
  process.env.UPLOADS_DIR = uploadsDir;
  const { getPayload } = await import('payload');
  const { default: config } = await import('@payload-config');
  const payload = await getPayload({ config });
  // The adapter is the Mongo one by construction: this harness booted it.
  const { connection } = payload.db as MongooseAdapter;
  // Mongoose builds the indexes in the background once Payload has
  // connected. Wait for them here, once: a test that ran first would meet a
  // database with no `unique: true` on it yet.
  await Promise.all(Object.values(connection.models).map((model) => model.init()));
  return {
    payload,
    reset: async () => {
      // Emptied, never dropped. Dropping takes the indexes with it, and
      // building all of them again cost three quarters of a second before
      // every test — most of what an integration spec took to run.
      const collections = (await connection.db?.collections()) ?? [];
      await Promise.all(collections.map((collection) => collection.deleteMany({})));
      // Payload names an upload around files already on disk, so a leftover
      // file would rename the next test's upload.
      rmSync(uploadsDir, { force: true, recursive: true });
      mkdirSync(uploadsDir, { recursive: true });
    },
    teardown: async () => {
      await payload.destroy();
      await mongod.stop();
      rmSync(uploadsDir, { force: true, recursive: true });
    },
  };
};
