/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { codeToHtml, type ShikiTransformer } from 'shiki';

import { normalizeLanguage } from '@/lib/code-languages';
import { CODE_THEME } from '@/lib/code-theme';

/**
 * Prepares each line for the stylesheet (`.shiki .line` in `globals.css`).
 *
 * The line's number goes on the line as `data-line` and is drawn from
 * there, so a reader who selects the code selects no numbers with it.
 *
 * The line's code goes into one element of its own. A tab stop is measured
 * from the start of the box the text is laid out in; with the number in
 * that same box, the first tab of a line came out as wide as whatever was
 * left before the next stop — a fraction of a character.
 */
const prepareLines: ShikiTransformer = {
  line: (node, line) => {
    node.properties['data-line'] = line;
    node.children = [
      {
        children: node.children,
        properties: { class: 'line-code' },
        tagName: 'span',
        type: 'element',
      },
    ];
  },
  name: 'prepare-lines',
};

/**
 * No limit on how long one line may take. The highlighter's own is half a
 * second, after which it shows the rest of the line uncoloured and says
 * nothing. The first line a cold process highlights can take longer than
 * that — it did on the CI runner, where the first test of the spec failed
 * for it — and a page built then is kept, half coloured, until it is next
 * rebuilt. The code is the owner's, not a visitor's, so there is no line
 * to defend against.
 */
const NO_TIME_LIMIT = 0;

/**
 * A block of code as highlighted markup, safe to set as HTML: the
 * highlighter escapes the code it is given. A language the site does not
 * offer is shown as plain text. Blank lines at the end are dropped, so the
 * last number belongs to a line with something on it.
 */
export const highlightCode = async (code: string, language: string): Promise<string> =>
  codeToHtml(code.trimEnd(), {
    lang: normalizeLanguage(language),
    theme: CODE_THEME,
    tokenizeTimeLimit: NO_TIME_LIMIT,
    transformers: [prepareLines],
  });
