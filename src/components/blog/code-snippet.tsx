/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { CopyButton } from '@/components/blog/copy-button';
import { labelForLanguage } from '@/lib/code-languages';
import { highlightCode } from '@/lib/highlight';

/**
 * A block of code in a post, set apart from the prose around it. The look
 * of the code itself — the numbers, the colours — is in `globals.css` under
 * `.shiki`, because the highlighter writes that markup.
 *
 * The block is never the width of the text. On a phone it runs to both
 * edges of the screen, which is what `-mx-5` undoes: the post's own side
 * padding. From there up it is as wide as its longest line needs, at least
 * the prose's measure and at most the page. On a wide screen it also hangs
 * out to the left by the width of its margin (`--snippet-hang`), so the
 * numbers sit outside the column and the code starts where the prose does.
 */
export const CodeSnippet = async ({ code, language }: { code: string; language: string }) => {
  const html = await highlightCode(code, language);
  const label = labelForLanguage(language);
  return (
    <figure
      aria-label={label}
      className="border-edge bg-surface has-[.shiki:focus-visible]:outline-phosphor -mx-5 my-8 overflow-hidden border-y has-[.shiki:focus-visible]:outline-2 has-[.shiki:focus-visible]:outline-offset-2 sm:mx-0 sm:w-fit sm:max-w-full sm:min-w-[min(100%,var(--container-2xl))] sm:rounded-lg sm:border xl:-ml-[calc(var(--snippet-hang)+1px)] xl:max-w-[calc(100%+var(--snippet-hang)+1px)] xl:min-w-[calc(var(--container-2xl)+var(--snippet-hang)+1px)]"
    >
      <figcaption className="border-edge flex items-center justify-between gap-4 border-b py-2 pr-4 pl-(--snippet-hang)">
        <span className="text-fg-muted font-mono text-xs">{label}</span>
        <CopyButton code={code} />
      </figcaption>
      {/* Shiki output is trusted server-generated markup */}
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </figure>
  );
};
