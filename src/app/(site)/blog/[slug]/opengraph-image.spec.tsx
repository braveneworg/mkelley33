/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import Image, { alt, contentType, size } from '@/app/(site)/blog/[slug]/opengraph-image';
import { getPostBySlug } from '@/lib/repositories/posts';
import type { Post } from '@/payload-types';
import { makePost } from '@/test/make-post';
import { readPng, type PngHeader } from '@/test/read-png';

vi.mock('@/lib/repositories/posts', () => ({ getPostBySlug: vi.fn() }));
// `next/og` is a wrapper that imports this renderer when it is first used,
// and Vitest's VM cannot follow that import. The route is handed the
// renderer itself, so what is drawn here is what the site draws.
vi.mock('next/og', () => import('next/dist/compiled/@vercel/og/index.node.js'));

/**
 * The picture is drawn when it is first asked for, so a fault in it is not
 * found by a build: every post's picture was an error page in production
 * until 2026-12-09. Each case here draws one for real.
 */
const draw = async (post: null | Post): Promise<PngHeader> => {
  vi.mocked(getPostBySlug).mockResolvedValue(post);
  const response = await Image({ params: Promise.resolve({ slug: 'hello' }) });
  return readPng(Buffer.from(await response.arrayBuffer()));
};

describe("a post's picture for a shared link", () => {
  it('is drawn at the size a large card takes', async () => {
    expect(await draw(makePost())).toEqual({ height: 630, isPng: true, width: 1200 });
  });

  it('is drawn for a post with no tags', async () => {
    expect((await draw(makePost({ tags: null }))).isPng).toBe(true);
  });

  it('is drawn for a title longer than one line', async () => {
    const title = 'A Strict Content Security Policy in Next.js 16, Built as a Pure Function';

    expect((await draw(makePost({ title }))).isPng).toBe(true);
  });

  it('is drawn where no post is published', async () => {
    expect((await draw(null)).isPng).toBe(true);
  });

  it('asks for the post at the address it was given', async () => {
    await draw(makePost());

    expect(getPostBySlug).toHaveBeenCalledWith('hello');
  });

  it('tells a scraper its size, its type and what it shows', () => {
    expect({ alt, contentType, size }).toEqual({
      alt: 'blog post — mkelley33.com',
      contentType: 'image/png',
      size: { height: 630, width: 1200 },
    });
  });
});
