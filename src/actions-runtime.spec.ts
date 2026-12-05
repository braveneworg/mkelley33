/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import { readFileSync } from 'node:fs';

import { actionsUsed } from '@/lib/deploy/ci-workflow';

/**
 * Repo-policy check, not a unit test. GitHub retired the Node.js 20 runtime
 * for actions: a release built for it is forced onto Node.js 24 with a
 * warning on every job, and stops running once the fallback is removed.
 *
 * Each action below is listed with the first major built for Node.js 24.
 * That is a floor, and a floor is the right shape here: anything older is
 * the thing being ruled out, and anything newer is fine.
 *
 * An action missing from the list fails as well. Whoever adds one looks up
 * which of its majors runs on a supported runtime, once, instead of finding
 * out from a warning nobody reads.
 */
const FIRST_NODE_24_MAJOR = new Map([
  ['actions/cache', 5],
  ['actions/checkout', 5],
  ['actions/setup-node', 5],
  ['actions/upload-artifact', 6],
  ['pnpm/action-setup', 5],
]);

/** A step that runs an action from this repository has no release to be behind on. */
const isLocal = (reference: string): boolean => reference.startsWith('./');

const references = [
  ...new Set(
    ['.github/workflows/ci.yml', '.github/actions/setup/action.yml']
      .flatMap((file) => actionsUsed(readFileSync(file, 'utf8')))
      .filter((reference) => !isLocal(reference))
  ),
];

const majorOf = (reference: string): number =>
  Number(/@v(\d+)$/.exec(reference)?.[1] ?? Number.NaN);

const floorFor = (reference: string): number =>
  FIRST_NODE_24_MAJOR.get(reference.slice(0, reference.indexOf('@'))) ?? Number.NaN;

describe('the actions CI runs', () => {
  it('finds actions to check', () => {
    expect(references.length).toBeGreaterThan(0);
  });

  it.each(references)('%s is pinned to a major this spec knows the runtime of', (reference) => {
    expect(Number.isNaN(floorFor(reference))).toBe(false);
  });

  it.each(references)('%s is a release built for Node.js 24', (reference) => {
    expect(majorOf(reference)).toBeGreaterThanOrEqual(floorFor(reference));
  });
});
