/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { CodeSnippet } from '@/components/blog/code-snippet';
import { highlightCode } from '@/lib/highlight';

vi.mock('@/lib/highlight', () => ({
  highlightCode: vi.fn().mockResolvedValue('<pre class="shiki"><code>const x = 1;</code></pre>'),
}));

const renderSnippet = async (language: string): Promise<void> => {
  render(await CodeSnippet({ code: 'const x = 1;', language }));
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

  it('offers to copy the code', async () => {
    await renderSnippet('ts');

    expect(screen.getByRole('button', { name: 'Copy code' })).toBeInTheDocument();
  });
});
