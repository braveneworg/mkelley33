/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import { existsSync, readFileSync } from 'node:fs';

import { z } from 'zod';

/**
 * Repo-policy check, not a unit test. Every run of the suite used to open
 * with two warnings from Vite, and a log that always warns teaches its
 * readers to skip the top of it:
 *
 * - the config was `vitest.config.ts` in a package that is not
 *   `"type": "module"`, so Node's own TypeScript loader — which Vite plans to
 *   make the default — would read its `import` lines as CommonJS and fail.
 *   The `.mts` extension says ESM on the file itself;
 * - it set `esbuild` options, which Vite 8 ignores in favour of oxc.
 *
 * The rename moved the file out of every `*.ts` glob, so the last block pins
 * that the type-checker and the formatter still read it.
 */

const CONFIG = 'vitest.config.mts';

const packageSchema = z.object({ scripts: z.record(z.string(), z.string()) });
const tsconfigSchema = z.object({ include: z.array(z.string()) });

const formatCheck = new Map(
  Object.entries(packageSchema.parse(JSON.parse(readFileSync('package.json', 'utf8'))).scripts)
).get('format:check');

const { include } = tsconfigSchema.parse(JSON.parse(readFileSync('tsconfig.json', 'utf8')));

describe('the Vitest config', () => {
  it('is a file Node loads as ESM', () => {
    expect(existsSync(CONFIG)).toBe(true);
  });

  it('has no CommonJS-by-default twin beside it', () => {
    expect(existsSync('vitest.config.ts')).toBe(false);
  });

  it('sets no esbuild options, which Vite ignores', () => {
    expect(readFileSync(CONFIG, 'utf8')).not.toMatch(/^\s*esbuild\s*:/m);
  });
});

describe('the checks that read the Vitest config', () => {
  it('type-checks .mts files', () => {
    expect(include).toContain('**/*.mts');
  });

  it('format-checks .mts files', () => {
    expect(formatCheck).toMatch(/\{[^}]*\bmts\b[^}]*\}/);
  });
});
