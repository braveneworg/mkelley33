/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import type { Post } from '@/payload-types';
import { paragraph, richText } from '@/test/lexical';
import { createTestPayload } from '@/test/payload-harness';

import type { Payload } from 'payload';

let payload: Payload;
let reset: () => Promise<void>;
let teardown: () => Promise<void>;

beforeAll(async () => {
  ({ payload, reset, teardown } = await createTestPayload());
}, 120_000);

beforeEach(async () => {
  await reset();
});

afterAll(async () => {
  await teardown();
});

const SLUG = 'reading-a-file';

/**
 * A block as the editor stored it while it wrote tabs: lines pasted with
 * their spaces, and after the line four spaces in, two lines the editor
 * began with one tab each.
 */
const STORED = [
  'export const load = async () => {',
  '  try {',
  '    const first = read();',
  '\tconst second = parse(first);',
  '\tconst third = await save(second);',
  '  } catch {}',
  '};',
].join('\n');

const AS_THE_EDITOR_DREW_IT = STORED.replaceAll('\t', '    ');

/** A removed line of a diff, whose code starts with a tab after the mark. */
const DIFF = ['-\tconst a = 1;', '+\tconst a = 2;', ' \treturn a;'].join('\n');

const codeBlock = (code: string, language: string) => ({
  fields: { blockName: '', blockType: 'code', code, language },
  format: '',
  type: 'block',
  version: 2,
});

/** A post whose body is one paragraph and the code blocks given. */
const publishPost = (...blocks: ReturnType<typeof codeBlock>[]) =>
  payload.create({
    collection: 'posts',
    data: {
      body: {
        root: { ...richText(paragraph('The post itself.')).root, children: blocks },
      } as Post['body'],
      publishedAt: '2026-12-09T12:00:00.000Z',
      slug: SLUG,
      status: 'published',
      title: 'Reading a file',
    },
  });

interface StoredBlock {
  fields?: { code?: string };
}

/** The code of each block of a post, in order. */
const codeOf = (post: Post | undefined): (string | undefined)[] =>
  ((post?.body.root.children ?? []) as StoredBlock[]).map(({ fields }) => fields?.code);

/** The post as a visitor is served it. */
const served = async (): Promise<Post | undefined> => {
  const { docs } = await payload.find({
    collection: 'posts',
    overrideAccess: false,
    where: { slug: { equals: SLUG } },
  });
  return docs[0];
};

describe('a code block stored while the editor wrote tabs', () => {
  it('is served indented with spaces, as the editor drew it', async () => {
    await publishPost(codeBlock(STORED, 'ts'));

    expect(codeOf(await served())).toEqual([AS_THE_EDITOR_DREW_IT]);
  });

  it('is handed to the admin the same way, for the editor to open', async () => {
    const { id } = await publishPost(codeBlock(STORED, 'ts'));

    const post = await payload.findByID({ collection: 'posts', id });

    expect(codeOf(post)).toEqual([AS_THE_EDITOR_DREW_IT]);
  });

  /** The first column of a diff is its mark, not an indent. */
  it('keeps the tabs of a diff, where a line does not start with its indent', async () => {
    await publishPost(codeBlock(DIFF, 'diff'), codeBlock(STORED, 'ts'));

    expect(codeOf(await served())).toEqual([DIFF, AS_THE_EDITOR_DREW_IT]);
  });
});
