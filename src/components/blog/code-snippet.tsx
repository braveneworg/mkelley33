/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { CopyButton } from '@/components/blog/copy-button';
import { labelForLanguage } from '@/lib/code-languages';
import { highlightCode } from '@/lib/highlight';

interface CodeSnippetProps {
  code: string;
  language: string;
  name?: string | null;
}

/**
 * A block of code in a post, set apart from the prose around it. The look
 * of the code itself — the numbers, the colours — is in `globals.css` under
 * `.shiki`, because the highlighter writes that markup.
 *
 * The block starts where the prose does and sets its own width. On a phone
 * it runs to both edges of the screen, which is what `-mx-5` undoes: the
 * post's own side padding. From there up its left edge is the text's, and
 * it is as wide as its longest line needs: at least the prose's measure and
 * at most the page. The caption's label is set in by the width of the
 * block's margin (`--snippet-indent`), so it stands over the code and not
 * over the numbers.
 *
 * `name` is what the author typed beside the word "Code" in the editor —
 * most often the file the code is from. A block with one shows it ahead of
 * its language; a block without shows the language alone. A name is often a
 * path, which has no place to break, so it may break anywhere instead of
 * pushing the page sideways on a phone.
 */
export const CodeSnippet = async ({ code, language, name }: CodeSnippetProps) => {
  const html = await highlightCode(code, language);
  const label = labelForLanguage(language);
  const shownName = name?.trim() ?? '';
  return (
    <figure
      aria-label={shownName ? `${shownName}, ${label}` : label}
      className="border-edge bg-surface has-[.shiki:focus-visible]:outline-phosphor -mx-5 my-8 overflow-hidden border-y has-[.shiki:focus-visible]:outline-2 has-[.shiki:focus-visible]:outline-offset-2 sm:mx-0 sm:w-fit sm:max-w-full sm:min-w-[min(100%,var(--container-2xl))] sm:rounded-lg sm:border"
    >
      <figcaption className="border-edge flex items-center justify-between gap-4 border-b py-2 pr-4 pl-(--snippet-indent)">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-xs">
          {shownName ? <span className="text-fg wrap-anywhere">{shownName}</span> : null}
          <span className="text-fg-muted">{label}</span>
        </div>
        <CopyButton code={code} />
      </figcaption>
      {/* Shiki output is trusted server-generated markup */}
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </figure>
  );
};
