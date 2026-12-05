/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import { readdirSync } from 'node:fs';
import path from 'node:path';

import { makeService } from '@/test/make-service';
import { createTestPayload } from '@/test/payload-harness';

import type { MongooseAdapter } from '@payloadcms/db-mongodb';
import type { Payload } from 'payload';

let payload: Payload;
let reset: () => Promise<void>;
let teardown: () => Promise<void>;

const RESUME = 'seed/files/michaux-kelley-resume.pdf';

const addService = async (slug: string): Promise<void> => {
  await payload.create({ collection: 'services', data: { ...makeService({ slug }), order: 0 } });
};

const saveSettings = async (): Promise<void> => {
  await payload.updateGlobal({
    data: { tagline: 'a tagline' },
    draft: true,
    slug: 'site-settings',
  });
};

/** The directory the harness made for this spec's uploads, one level above each collection's. */
const uploadsDirectory = (): string => {
  const { staticDir } = payload.collections['resume-files'].config.upload;
  if (staticDir === undefined) {
    throw new Error('The Resume uploads collection has no directory of its own.');
  }
  return path.dirname(staticDir);
};

/** Every index in the database, as `collection: index`, in a stable order. */
const everyIndex = async (): Promise<string[]> => {
  const { connection } = payload.db as MongooseAdapter;
  const collections = (await connection.db?.collections()) ?? [];
  const named = await Promise.all(
    collections.map(async (collection) => {
      const indexes = await collection.indexes();
      return indexes.map(({ name }) => `${collection.collectionName}: ${name}`);
    })
  );
  return named.flat().toSorted();
};

let indexesAtBoot: string[];

beforeAll(async () => {
  ({ payload, reset, teardown } = await createTestPayload());
  indexesAtBoot = await everyIndex();
}, 120_000);

afterAll(async () => {
  await teardown();
});

describe('createTestPayload', () => {
  /**
   * Mongoose builds indexes in the background once Payload has connected. A
   * test that runs before they are done meets a database with no
   * `unique: true` on it yet, and a duplicate goes in.
   */
  it('hands over a database whose indexes are all built', async () => {
    const { connection } = payload.db as MongooseAdapter;
    await Promise.all(Object.values(connection.models).map((model) => model.init()));

    await expect(everyIndex()).resolves.toEqual(indexesAtBoot);
  });
});

describe('reset', () => {
  it('removes every record', async () => {
    await addService('one');

    await reset();

    await expect(payload.count({ collection: 'services' })).resolves.toMatchObject({
      totalDocs: 0,
    });
  });

  /** Site settings are one record of a kind of their own, outside every collection. */
  it('removes what was saved to Site settings', async () => {
    await saveSettings();

    await reset();

    const settings = await payload.findGlobal({ draft: true, slug: 'site-settings' });
    expect(settings.tagline).toBeUndefined();
  });

  it('removes the history of what was saved', async () => {
    await saveSettings();

    await reset();

    await expect(payload.countGlobalVersions({ global: 'site-settings' })).resolves.toMatchObject({
      totalDocs: 0,
    });
  });

  /**
   * The database a test meets after a reset is the one Payload booted, with
   * the same indexes on the collections, on their histories and on the
   * globals. Without them no `unique: true` is enforced.
   */
  it('leaves every index where it was', async () => {
    const before = await everyIndex();

    await reset();

    await expect(everyIndex()).resolves.toEqual(before);
  });

  it('still refuses a second record at a taken address', async () => {
    await reset();
    await addService('taken');

    await expect(addService('taken')).rejects.toThrow();
  });

  /** Payload names an upload around the files already there. */
  it('removes the files that were uploaded', async () => {
    await payload.create({ collection: 'resume-files', data: {}, filePath: RESUME });

    await reset();

    expect(readdirSync(uploadsDirectory(), { recursive: true })).toEqual([]);
  });
});
