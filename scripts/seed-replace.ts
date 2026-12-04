/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * `pnpm seed:replace <address>` — puts the Seed's copy of one Page over the
 * Page the database `DATABASE_URL` names already holds, and publishes it.
 * It is the one command that changes a record that exists, so it takes the
 * Page by name and one at a time; `pnpm seed` stays fill-only. What it
 * replaced stays in the Page's version history in the admin.
 *
 * `pnpm seed:replace <address> --check` reports whether the Page could be
 * replaced, and how many pictures that would upload, and writes nothing.
 * Run it before a replacement on the live site.
 *
 * Both stop with the reason when the Page cannot be replaced: the Seed does
 * not carry it, the database has none (the fill creates it), it is
 * unpublished or holds unpublished changes, or it links to a Page the
 * database lacks.
 */

import { getPayload } from 'payload';

import config from '@payload-config';

import { localDiskWarning } from '@/lib/seed/local-disk-warning';
import { inspectReplacement, replacePage, replaceRequest } from '@/lib/seed/replace-page';
import { loadSeed } from '@/lib/seed/seed-files';

const SEED_DIRECTORY = 'seed';

const check = async (slug: string): Promise<number> => {
  const { pages } = loadSeed(SEED_DIRECTORY);
  const payload = await getPayload({ config });
  const { label, refusal, uploads } = await inspectReplacement(payload, pages, slug);
  console.info(
    [
      'seed:replace check — nothing was written',
      refusal === null
        ? `  would replace: ${label}, uploading ${String(uploads)} picture(s)`
        : `  would refuse: ${refusal}`,
    ].join('\n')
  );
  return refusal === null ? 0 : 1;
};

const replace = async (slug: string): Promise<number> => {
  const seed = loadSeed(SEED_DIRECTORY);
  const payload = await getPayload({ config });
  const report = await replacePage(payload, seed, slug);
  console.info(
    `seed:replace done — replaced: ${report.label}, uploaded ${String(report.uploads)} picture(s)`
  );
  const warning = localDiskWarning(report, process.env.BLOB_READ_WRITE_TOKEN);
  if (warning !== null) {
    console.warn(`seed:replace: ${warning}`);
  }
  return 0;
};

const run = (): Promise<number> => {
  const { check: checkOnly, slug } = replaceRequest(process.argv.slice(2));
  return checkOnly ? check(slug) : replace(slug);
};

// `run` reads the arguments before it returns a promise, so a slip there is caught too.
Promise.resolve()
  .then(run)
  .then((code) => process.exit(code))
  .catch((error: unknown) => {
    console.error(
      `seed:replace failed — ${error instanceof Error ? error.message : String(error)}`
    );
    process.exit(1);
  });
