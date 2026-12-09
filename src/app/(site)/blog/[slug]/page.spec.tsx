/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import PostPage, { generateMetadata } from '@/app/(site)/blog/[slug]/page';
import { getPostBySlug, listPublishedPosts } from '@/lib/repositories/posts';
import type { Post } from '@/payload-types';
import { makePost } from '@/test/make-post';

vi.mock('@/lib/repositories/posts', () => ({
  getPostBySlug: vi.fn(),
  listPublishedPosts: vi.fn(),
}));
vi.mock('@/lib/repositories/comments', () => ({
  listApprovedCommentsForPost: async () => [],
}));
vi.mock('@/lib/repositories/site-settings', () => ({
  getSiteSettings: async () => ({ name: 'The Owner' }),
}));
vi.mock('@/components/blog/comment-form', () => ({ CommentForm: () => null }));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

const at = (slug: string) => ({ params: Promise.resolve({ slug }) });

/** Renders the page of one published post and hands back its structured data. */
const show = async (overrides: Partial<Post>): Promise<Record<string, string>> => {
  const post = makePost({ slug: 'hello', ...overrides });
  vi.mocked(getPostBySlug).mockResolvedValue(post);
  vi.mocked(listPublishedPosts).mockResolvedValue([post]);
  const { container } = render(await PostPage(at('hello')));
  return JSON.parse(container.querySelector('script')?.textContent ?? '{}');
};

describe('post metadata', () => {
  const publish = (overrides: Partial<Post>): void => {
    vi.mocked(getPostBySlug).mockResolvedValue(makePost({ slug: 'hello', ...overrides }));
  };

  it("takes the browser title from the post's own", async () => {
    publish({ title: 'A title' });

    expect((await generateMetadata(at('hello'))).title).toBe('A title');
  });

  it('tells a shared link that the post is an article, at its own address', async () => {
    publish({});

    expect((await generateMetadata(at('hello'))).openGraph).toMatchObject({
      type: 'article',
      url: '/blog/hello',
    });
  });

  it('names the site after its owner in a shared link, from Site settings', async () => {
    publish({});

    expect((await generateMetadata(at('hello'))).openGraph?.siteName).toBe('The Owner');
  });

  it('says nothing of an article where no post is published', async () => {
    vi.mocked(getPostBySlug).mockResolvedValue(null);

    expect(await generateMetadata(at('nothing-here'))).toEqual({ title: 'command not found' });
  });
});

describe('the post route', () => {
  it('shows the day the post was published', async () => {
    await show({ publishedAt: '2024-02-06T12:00:00.000Z' });

    expect(screen.getByText('2024-02-06')).toBeInTheDocument();
  });

  it('shows the day the author says the post was last updated', async () => {
    await show({ lastUpdatedAt: '2024-03-09T12:00:00.000Z' });

    expect(screen.getByText(/^updated/)).toHaveTextContent('updated 2024-03-09');
  });

  it('shows no update for a post whose author gave none', async () => {
    await show({ lastUpdatedAt: null });

    expect(screen.queryByText(/^updated/)).not.toBeInTheDocument();
  });

  it('tells a search engine when the post was last updated', async () => {
    const jsonLd = await show({ lastUpdatedAt: '2024-03-09T12:00:00.000Z' });

    expect(jsonLd.dateModified).toBe('2024-03-09T12:00:00.000Z');
  });

  it('tells a search engine of no update the author did not give', async () => {
    const jsonLd = await show({ lastUpdatedAt: null });

    expect(jsonLd).not.toHaveProperty('dateModified');
  });

  it('is a 404 where no post is published', async () => {
    vi.mocked(getPostBySlug).mockResolvedValue(null);

    await expect(PostPage(at('nothing-here'))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
