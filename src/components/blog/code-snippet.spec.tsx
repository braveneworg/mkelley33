/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { CodeSnippet } from '@/components/blog/code-snippet';
import { highlightCode } from '@/lib/highlight';

vi.mock('@/lib/highlight', () => ({
  highlightCode: vi.fn().mockResolvedValue('<pre class="shiki"><code>const x = 1;</code></pre>'),
}));

const renderSnippet = async (language: string, name?: string | null): Promise<void> => {
  render(await CodeSnippet({ code: 'const x = 1;', language, name }));
};

describe('CodeSnippet', () => {
  it('shows the highlighted code', async () => {
    await renderSnippet('ts');

    expect(screen.getByText('const x = 1;')).toBeInTheDocument();
  });

  it('highlights the code in the language of the block', async () => {
    await renderSnippet('tsx');

    expect(highlightCode).toHaveBeenLastCalledWith('const x = 1;', 'tsx');
  });

  it("captions the code with its language's name", async () => {
    await renderSnippet('ts');

    expect(screen.getByRole('figure', { name: 'TypeScript' })).toBeInTheDocument();
  });

  it('captions a language it does not know as plain text', async () => {
    await renderSnippet('klingon');

    expect(screen.getByRole('figure', { name: 'Plain text' })).toBeInTheDocument();
  });

  it('shows the name its author gave the block', async () => {
    await renderSnippet('ts', 'src/lib/greet.ts');

    expect(screen.getByText('src/lib/greet.ts')).toBeInTheDocument();
  });

  it('keeps the language beside the name', async () => {
    await renderSnippet('ts', 'src/lib/greet.ts');

    expect(screen.getByText('TypeScript')).toBeInTheDocument();
  });

  it('captions a named block with its name, then its language', async () => {
    await renderSnippet('ts', 'src/lib/greet.ts');

    expect(
      screen.getByRole('figure', { name: 'src/lib/greet.ts, TypeScript' })
    ).toBeInTheDocument();
  });

  it('trims the space around a name', async () => {
    await renderSnippet('ts', '  greet.ts  ');

    expect(screen.getByRole('figure', { name: 'greet.ts, TypeScript' })).toBeInTheDocument();
  });

  it.each([undefined, null, '', '   '])(
    'captions a block named %j with its language alone',
    async (name) => {
      await renderSnippet('ts', name);

      expect(screen.getByRole('figure', { name: 'TypeScript' })).toBeInTheDocument();
    }
  );

  it('offers to copy the code', async () => {
    await renderSnippet('ts');

    expect(screen.getByRole('button', { name: 'Copy code' })).toBeInTheDocument();
  });
});
