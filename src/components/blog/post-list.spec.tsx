/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { PostList } from '@/components/blog/post-list';
import { BOLD, link, paragraph, richText, text } from '@/test/lexical';
import { makePost } from '@/test/make-post';

describe('PostList', () => {
  it('renders a link, date, read time, and excerpt per post', () => {
    const post = makePost({
      excerpt: richText(paragraph('How to build a blog.')),
      readTime: 4,
      slug: 'create-a-nextjs-blog',
      title: 'How to create a Next.js blog using MDX',
    });
    render(<PostList posts={[post]} />);
    expect(
      screen.getByRole('link', {
        name: /how to create a next\.js blog using mdx/i,
      })
    ).toHaveAttribute('href', '/blog/create-a-nextjs-blog');
    expect(screen.getByText('2024-02-06')).toBeInTheDocument();
    expect(screen.getByText('4 min')).toBeInTheDocument();
    expect(screen.getByText('How to build a blog.')).toBeInTheDocument();
  });

  it('shows what the owner made bold or code in an excerpt as that', () => {
    const excerpt = richText(paragraph('A ', text('strict', BOLD), ' policy, ', text('nonce', 16)));

    render(<PostList posts={[makePost({ excerpt })]} />);

    expect([screen.getByText('strict').tagName, screen.getByText('nonce').tagName]).toEqual([
      'STRONG',
      'CODE',
    ]);
  });

  it('follows a link in an excerpt', () => {
    const excerpt = richText(paragraph('See ', link('https://example.com/csp', 'the docs')));

    render(<PostList posts={[makePost({ excerpt })]} />);

    expect(screen.getByRole('link', { name: /the docs/ })).toHaveAttribute(
      'href',
      'https://example.com/csp'
    );
  });

  /** The editor leaves an empty paragraph behind when its words are deleted. */
  it('shows nothing for an excerpt the owner emptied', () => {
    const { container } = render(
      <PostList posts={[makePost({ excerpt: richText(paragraph()) })]} />
    );

    expect(container.querySelector('article p')).not.toBeInTheDocument();
  });

  it('shows the day the author says a post was last updated', () => {
    render(<PostList posts={[makePost({ lastUpdatedAt: '2024-03-09T12:00:00.000Z' })]} />);

    expect(screen.getByText(/^updated/)).toHaveTextContent('updated 2024-03-09');
  });

  it('shows no update for a post whose author gave none', () => {
    render(<PostList posts={[makePost({ lastUpdatedAt: null })]} />);

    expect(screen.queryByText(/^updated/)).not.toBeInTheDocument();
  });

  it('renders the empty state when there are no posts', () => {
    render(<PostList posts={[]} />);
    expect(screen.getByText(/total 0/i)).toBeInTheDocument();
  });

  it('omits read time, excerpt, and tags when absent', () => {
    const post = makePost({
      excerpt: null,
      readTime: null,
      slug: 'no-metadata-post',
      tags: null,
      title: 'A post with no extras',
    });
    const { container } = render(<PostList posts={[post]} />);
    expect(screen.getByRole('link', { name: /a post with no extras/i })).toHaveAttribute(
      'href',
      '/blog/no-metadata-post'
    );
    expect(screen.getByText('2024-02-06')).toBeInTheDocument();
    expect(screen.queryByText(/min$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^#/)).not.toBeInTheDocument();
    expect(container.querySelector('article p')).not.toBeInTheDocument();
  });
});
