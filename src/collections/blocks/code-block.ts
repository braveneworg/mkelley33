/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { indentWithSpaces, INDENT_WIDTH } from '@/lib/code-indentation';
import { CODE_LANGUAGES, type CodeLanguage, labelForLanguage } from '@/lib/code-languages';

import type { Block, FieldHook } from 'payload';

/**
 * The one language whose lines do not start with their indent: the first
 * column of a diff is its mark — added, removed, or neither — and a tab
 * after it lines the code up under the marks.
 */
const MARKS_ITS_LINES: CodeLanguage = 'diff';

/**
 * Until 2026-12-09 the editor wrote tabs and drew each four columns wide,
 * and the site drew one two wide, so a block could look right in the editor
 * and be indented wrongly on the post. The posts written before then still
 * store those tabs. Nothing rewrites them: a read hands the code over
 * indented with spaces (`indentWithSpaces` says what a tab stood for), so
 * the site shows it and the editor opens it, and a post is stored that way
 * the next time it is saved. A tab can still be pasted in, so the hook stays.
 */
const readIndentAsSpaces: FieldHook = ({ siblingData, value }) =>
  typeof value === 'string' && siblingData?.language !== MARKS_ITS_LINES
    ? indentWithSpaces(value)
    : value;

export const CodeBlock: Block = {
  slug: 'code',
  fields: [
    {
      name: 'language',
      type: 'select',
      defaultValue: 'ts',
      options: CODE_LANGUAGES.map((value) => ({ label: labelForLanguage(value), value })),
      required: true,
    },
    {
      name: 'code',
      type: 'code',
      // Spaces, and as many to an indent as the site sets: what the editor
      // shows is then what the post shows. Payload's own setting is tabs.
      admin: { editorOptions: { insertSpaces: true, tabSize: INDENT_WIDTH } },
      hooks: { afterRead: [readIndentAsSpaces] },
      required: true,
    },
  ],
  interfaceName: 'CodeBlockFields',
  jsx: {
    export: ({ fields }) => ({
      children: fields.code,
      props: { language: fields.language },
    }),
    import: ({ children, props }) => ({
      code: children,
      language: typeof props?.language === 'string' ? props.language : 'text',
    }),
  },
};
