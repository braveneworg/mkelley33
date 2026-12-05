/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { act, Suspense } from 'react';

import { render, screen } from '@testing-library/react';

import { PostBody } from '@/components/blog/post-body';
import type { Post } from '@/payload-types';
import { autolink, docLink, link, pageLink, paragraph, richText } from '@/test/lexical';
import { makePost } from '@/test/make-post';

vi.mock('@/lib/highlight', () => ({
  highlightCode: vi.fn().mockResolvedValue('<pre class="shiki"><code>const x = 1;</code></pre>'),
}));

describe('PostBody', () => {
  it('renders paragraph text from a serialized lexical body', () => {
    render(<PostBody body={makePost().body} />);
    expect(screen.getByText('body text')).toBeInTheDocument();
  });

  it('puts an arrow after a link that leaves the site', () => {
    const body = richText(paragraph('Read ', link('https://example.com/docs', 'the docs'), '.'));

    render(<PostBody body={body} />);

    expect(screen.getByRole('link', { name: /^the docs/ })).toHaveTextContent('↗');
  });

  it('puts an arrow after an address the editor turned into a link', () => {
    render(<PostBody body={richText(paragraph(autolink('https://example.com')))} />);

    expect(screen.getByRole('link')).toHaveTextContent('↗');
  });

  it('opens a link that leaves the site in a new tab without handing over the opener', () => {
    render(<PostBody body={richText(paragraph(link('https://example.com', 'the docs')))} />);

    const anchor = screen.getByRole('link');
    expect(anchor).toHaveAttribute('target', '_blank');
    expect(anchor).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('says aloud that a link that leaves the site opens a new tab', () => {
    render(<PostBody body={richText(paragraph(link('https://example.com', 'the docs')))} />);

    expect(screen.getByRole('link')).toHaveAccessibleName(/\(opens in new tab\)$/);
  });

  it('puts no arrow after a link to an address on this site', () => {
    render(<PostBody body={richText(paragraph(link('/blog', 'every post')))} />);

    expect(screen.getByRole('link')).toHaveTextContent(/^every post$/);
  });

  it('puts no arrow after a link to a Page', () => {
    const uses = { _status: 'published', id: 'page-1', slug: 'uses' };

    render(<PostBody body={richText(paragraph(pageLink(uses, 'what I use')))} />);

    expect(screen.getByRole('link')).toHaveTextContent(/^what I use$/);
  });

  it('follows a link to another post to that post', () => {
    const other = { id: 'post-1', slug: 'first-post', status: 'published' };

    render(<PostBody body={richText(paragraph(docLink('posts', other, 'my first post')))} />);

    expect(screen.getByRole('link', { name: 'my first post' })).toHaveAttribute(
      'href',
      '/blog/first-post'
    );
  });

  it('renders a code block through the CodeSnippet converter', async () => {
    const body = {
      root: {
        children: [
          {
            children: [{ text: 'body text', type: 'text', version: 1 }],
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
              code: 'const x = 1;',
              id: 'a1b2c3d4e5f60718293a4b5c',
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

    await act(async () => {
      render(
        <Suspense fallback={null}>
          <PostBody body={makePost({ body }).body} />
        </Suspense>
      );
    });

    expect(await screen.findByText('const x = 1;')).toBeInTheDocument();
    expect(await screen.findByRole('figure', { name: 'TypeScript' })).toBeInTheDocument();
    expect(screen.getByText('body text')).toBeInTheDocument();
  });

  it('shows the name a code block was given in the editor', async () => {
    const body = {
      root: {
        children: [
          {
            fields: {
              blockName: 'src/lib/greet.ts',
              blockType: 'code',
              code: 'const x = 1;',
              id: 'a1b2c3d4e5f60718293a4b5c',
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

    await act(async () => {
      render(
        <Suspense fallback={null}>
          <PostBody body={makePost({ body }).body} />
        </Suspense>
      );
    });

    expect(await screen.findByText('src/lib/greet.ts')).toBeInTheDocument();
  });

  it('shows a code block that omits its fields as empty plain text', async () => {
    const body = {
      root: {
        children: [
          {
            fields: {
              blockName: '',
              blockType: 'code',
              id: 'a1b2c3d4e5f60718293a4b5c',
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
    } as unknown as Post['body'];

    await act(async () => {
      render(
        <Suspense fallback={null}>
          <PostBody body={makePost({ body }).body} />
        </Suspense>
      );
    });

    expect(await screen.findByRole('figure', { name: 'Plain text' })).toBeInTheDocument();
  });
});
