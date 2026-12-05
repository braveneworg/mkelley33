/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import type * as postsRepo from '@/lib/repositories/posts';
import type { Post } from '@/payload-types';
import type { TestPayload } from '@/test/payload-harness';
import { createTestPayload } from '@/test/payload-harness';

let harness: TestPayload;
let repo: typeof postsRepo;

const body: Post['body'] = {
  root: {
    children: [
      {
        children: [{ text: 'hello content', type: 'text', version: 1 }],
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
};

beforeAll(async () => {
  harness = await createTestPayload();
  repo = await import('@/lib/repositories/posts');
  const mk = (slug: string, status: 'draft' | 'published', publishedAt: string) =>
    harness.payload.create({
      collection: 'posts',
      data: { body, publishedAt, slug, status, title: slug },
      overrideAccess: true,
    });
  await mk('newest-post', 'published', '2024-02-06T00:00:00.000Z');
  await mk('older-post', 'published', '2023-07-07T00:00:00.000Z');
  await mk('secret-draft', 'draft', '2024-03-01T00:00:00.000Z');
});

afterAll(async () => {
  await harness.teardown();
});

describe('listPublishedPosts', () => {
  it('returns only published posts, newest first', async () => {
    const posts = await repo.listPublishedPosts();
    expect(posts.map((p) => p.slug)).toEqual(['newest-post', 'older-post']);
  });

  it('computes readTime via the beforeChange hook', async () => {
    const posts = await repo.listPublishedPosts();
    expect(posts[0]?.readTime).toBe(1);
  });
});

describe('getPostBySlug', () => {
  /** What a link in the body is resolved from: the post it points at, as a visitor may read it. */
  describe('a post whose body links to other posts', () => {
    const linkTo = (id: string, words: string) => ({
      children: [{ text: words, type: 'text', version: 1 }],
      direction: null,
      fields: { doc: { relationTo: 'posts', value: id }, linkType: 'internal', newTab: false },
      format: '',
      indent: 0,
      type: 'link',
      version: 3,
    });

    const linkedValues = async (): Promise<unknown[]> => {
      const post = await repo.getPostBySlug('linking-post');
      const [paragraph] = post?.body.root.children ?? [];
      const links = (paragraph?.children ?? []) as { fields: { doc: { value: unknown } } }[];
      return links.map(({ fields }) => fields.doc.value);
    };

    beforeAll(async () => {
      const idOf = async (slug: string): Promise<string> => {
        const found = await harness.payload.find({
          collection: 'posts',
          overrideAccess: true,
          where: { slug: { equals: slug } },
        });
        return String(found.docs[0]?.id);
      };
      const linking = {
        root: {
          ...body.root,
          children: [
            {
              ...body.root.children[0],
              children: [
                linkTo(await idOf('older-post'), 'an older post'),
                linkTo(await idOf('secret-draft'), 'a draft'),
              ],
            },
          ],
        },
      } as Post['body'];
      await harness.payload.create({
        collection: 'posts',
        data: {
          body: linking,
          publishedAt: '2022-01-01T00:00:00.000Z',
          slug: 'linking-post',
          status: 'published',
          title: 'linking-post',
        },
        overrideAccess: true,
      });
    });

    afterAll(async () => {
      await harness.payload.delete({
        collection: 'posts',
        overrideAccess: true,
        where: { slug: { equals: 'linking-post' } },
      });
    });

    it('hands over a published post it links to, with its address', async () => {
      const [published] = await linkedValues();
      expect(published).toMatchObject({ slug: 'older-post', status: 'published' });
    });

    it('hands over only the id of a draft it links to', async () => {
      const [, draft] = await linkedValues();
      expect(typeof draft).toBe('string');
    });
  });

  it('returns the published post', async () => {
    const post = await repo.getPostBySlug('older-post');
    expect(post?.title).toBe('older-post');
  });

  it('returns null for drafts and unknown slugs', async () => {
    expect(await repo.getPostBySlug('secret-draft')).toBeNull();
    expect(await repo.getPostBySlug('nope')).toBeNull();
  });
});
