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

/** The post's title and the day its author gave it, as a shared link states them. */
export const E2E_POST_TITLE = 'E2E Post';
export const E2E_POST_PUBLISHED_AT = '2026-01-01T00:00:00.000Z';

export interface SeedE2ePostResult {
  created: boolean;
}

/**
 * The post's one code block. Its second line is far wider than a phone, so
 * the suite can see the line numbers and that a long line scrolls inside
 * its block instead of pushing the page sideways.
 *
 * Its fifth line starts with a tab, which is what the editor stored for a
 * line typed under one four spaces in while it still wrote tabs
 * (`CodeBlock`): the suite can see that the two stand level on the post.
 */
export const E2E_POST_CODE = [
  'export const greet = (name: string): string => {',
  '  // A line a good deal longer than a phone is wide, which the block has to scroll.',
  "  if (name === '') {",
  "    const nobody = 'hello';",
  '\treturn nobody;',
  '  }',
  "  return 'hello ' + name;",
  '};',
].join('\n');

/** How many columns in each line of {@link E2E_POST_CODE} starts. */
export const E2E_POST_CODE_INDENTS = [0, 2, 2, 4, 4, 2, 2, 0];

/**
 * The name the code block was given in the editor: a path with no place to
 * break and wider than a phone, so the suite can see that it wraps inside
 * the block's caption.
 */
export const E2E_POST_CODE_NAME =
  'src/lib/greetings/a-directory-with-a-name-wider-than-a-phone/greet.ts';

/** Where the post's one worded link leads: off the site. */
export const E2E_POST_LINK = 'https://example.com/docs';

/**
 * An address typed into the post, which the editor makes a link of. It has
 * no place to break and is wider than a phone, so the suite can see that it
 * wraps instead of pushing the page sideways.
 */
export const E2E_POST_ADDRESS =
  'https://example.com/an-address-with-no-place-to-break-that-is-wider-than-a-phone';

const custom = (url: string): { linkType: 'custom'; newTab: boolean; url: string } => ({
  linkType: 'custom',
  newTab: false,
  url,
});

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
          blockName: E2E_POST_CODE_NAME,
          blockType: 'code',
          code: E2E_POST_CODE,
          id: 'e2e0c0de0000000000000001',
          language: 'ts',
        },
        format: '',
        type: 'block',
        version: 2,
      },
      {
        children: [
          {
            text: 'The post ends with a sentence long enough to wrap, and ',
            type: 'text',
            version: 1,
          },
          {
            children: [{ text: 'the documentation it was written from', type: 'text', version: 1 }],
            direction: null,
            fields: custom(E2E_POST_LINK),
            format: '',
            indent: 0,
            type: 'link',
            version: 3,
          },
          { text: ' — see ', type: 'text', version: 1 },
          {
            children: [{ text: E2E_POST_ADDRESS, type: 'text', version: 1 }],
            direction: null,
            fields: custom(E2E_POST_ADDRESS),
            format: '',
            indent: 0,
            type: 'autolink',
            version: 2,
          },
          { text: '.', type: 'text', version: 1 },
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
      publishedAt: E2E_POST_PUBLISHED_AT,
      slug: E2E_POST_SLUG,
      status: 'published',
      title: E2E_POST_TITLE,
    },
    overrideAccess: true,
  });
  return { created: true };
};
