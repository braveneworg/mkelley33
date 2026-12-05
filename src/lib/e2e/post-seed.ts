/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Post } from '@/payload-types';

import type { Payload } from 'payload';

/**
 * The one published post the E2E suite navigates to (the comments spec
 * submits against it). Seeded by the harness BEFORE `next build` — every
 * page uses ISR, so the post must exist when `/blog/[slug]` prerenders.
 */
export const E2E_POST_SLUG = 'e2e-post';

export interface SeedE2ePostResult {
  created: boolean;
}

/**
 * The post's one code block: four lines, the second far wider than a phone,
 * so the suite can see the line numbers and that a long line scrolls inside
 * its block instead of pushing the page sideways.
 */
export const E2E_POST_CODE = [
  'export const greet = (name: string): string => {',
  '  // A line a good deal longer than a phone is wide, which the block has to scroll.',
  "  return 'hello ' + name;",
  '};',
].join('\n');

const E2E_POST_BODY = {
  root: {
    children: [
      {
        children: [{ text: 'A deterministic post for the E2E suite.', type: 'text', version: 1 }],
        direction: null,
        format: '',
        indent: 0,
        type: 'paragraph',
        version: 1,
      },
      {
        fields: {
          blockName: '',
          blockType: 'code',
          code: E2E_POST_CODE,
          id: 'e2e0c0de0000000000000001',
          language: 'ts',
        },
        format: '',
        type: 'block',
        version: 2,
      },
    ],
    direction: null,
    format: '',
    indent: 0,
    type: 'root',
    version: 1,
  },
} as Post['body'];

/** Bold, as the editor's text format flag. */
const BOLD = 1;

/**
 * What the list of posts shows under the post's title. One word is bold, so
 * the suite can tell the excerpt's formatting reached the page.
 */
const E2E_POST_EXCERPT = {
  root: {
    children: [
      {
        children: [
          { format: 0, text: 'A ', type: 'text', version: 1 },
          { format: BOLD, text: 'deterministic', type: 'text', version: 1 },
          { format: 0, text: ' post for the E2E suite.', type: 'text', version: 1 },
        ],
        direction: null,
        format: '',
        indent: 0,
        type: 'paragraph',
        version: 1,
      },
    ],
    direction: null,
    format: '',
    indent: 0,
    type: 'root',
    version: 1,
  },
} as NonNullable<Post['excerpt']>;

/** Idempotent: re-running against a warm database never duplicates the post. */
export const seedE2ePost = async (payload: Payload): Promise<SeedE2ePostResult> => {
  const existing = await payload.find({
    collection: 'posts',
    limit: 1,
    where: { slug: { equals: E2E_POST_SLUG } },
  });
  if (existing.docs.length > 0) {
    return { created: false };
  }
  await payload.create({
    collection: 'posts',
    data: {
      body: E2E_POST_BODY,
      excerpt: E2E_POST_EXCERPT,
      publishedAt: '2026-01-01T00:00:00.000Z',
      slug: E2E_POST_SLUG,
      status: 'published',
      title: 'E2E Post',
    },
    overrideAccess: true,
  });
  return { created: true };
};
