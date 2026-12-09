/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

const TAB = '\t';

/** One indent, as the site sets code: two spaces. */
export const INDENT_WIDTH = 2;

/**
 * How wide the editor drew a tab while it still wrote them — Payload's own
 * setting for a code field, which `CodeBlock` now replaces.
 */
const EDITOR_TAB_WIDTH = 4;

interface Line {
  /** The spaces and tabs the line starts with. */
  indent: string;
  rest: string;
}

const NOT_INDENT = /[^ \t]/;

const toLine = (line: string): Line => {
  const start = line.search(NOT_INDENT);
  const end = start === -1 ? line.length : start;
  return { indent: line.slice(0, end), rest: line.slice(end) };
};

/** The column a tab ends at, given the one it starts at. */
type TabEnd = (column: number) => number;

const oneIndentOn: TabEnd = (column) => column + INDENT_WIDTH;

const atTheNextStop: TabEnd = (column) => column + EDITOR_TAB_WIDTH - (column % EDITOR_TAB_WIDTH);

const widthOf = (indent: string, tabEnd: TabEnd): number =>
  [...indent].reduce((column, character) => (character === TAB ? tabEnd(column) : column + 1), 0);

/** A line of code that spaces alone indent, by an indent or more. */
const isIndentedWithSpaces = ({ indent, rest }: Line): boolean =>
  rest.trim() !== '' && !indent.includes(TAB) && indent.length >= INDENT_WIDTH;

/**
 * A block of code with the tabs its lines start with written as spaces, so
 * that it is indented the same wherever it is drawn. A tab is as wide as
 * whoever draws it says, and the editor and the site said different things:
 * the editor drew one four columns wide, the site two.
 *
 * What a tab stood for depends on the block around it:
 *
 * - Where tabs alone indent, a tab is one indent, and becomes two spaces.
 *   That is code typed into the editor, a press of the Tab key for each
 *   level.
 * - Where spaces indent as well, a tab is what the editor drew, a jump to
 *   the next fourth column. That is code pasted with its spaces and then
 *   worked on: after a line four spaces in, the editor began the next line
 *   with one tab, and the two stood level on its screen.
 *
 * One space is not an indent — it is how the second line of a comment is
 * lined up under the first — and a tab further along a line is left alone:
 * it lines columns up, and `tab-size` in `globals.css` draws it.
 */
export const indentWithSpaces = (code: string): string => {
  const lines = code.split('\n').map(toLine);
  if (!lines.some(({ indent }) => indent.includes(TAB))) {
    return code;
  }
  const tabEnd = lines.some(isIndentedWithSpaces) ? atTheNextStop : oneIndentOn;
  return lines.map(({ indent, rest }) => ' '.repeat(widthOf(indent, tabEnd)) + rest).join('\n');
};
