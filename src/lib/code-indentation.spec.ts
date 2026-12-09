/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { indentWithSpaces } from '@/lib/code-indentation';

const lines = (...each: string[]): string => each.join('\n');

describe('indentWithSpaces', () => {
  it('leaves code that holds no tab as it is', () => {
    const code = lines('def greet(name):', '    if name:', '        return name', '  # odd');

    expect(indentWithSpaces(code)).toBe(code);
  });

  /**
   * The fault as it was reported: the pasted lines kept their spaces, and
   * each line typed after a line four spaces in was given one tab, which
   * the editor drew four columns wide and the site two.
   */
  it('reads a tab among lines indented with spaces as the editor drew it', () => {
    const stored = lines(
      '  try {',
      '    const first = read();',
      '\tconst second = parse(first);',
      '\tconst third = await save(second);',
      '  }'
    );

    expect(indentWithSpaces(stored)).toBe(
      lines(
        '  try {',
        '    const first = read();',
        '    const second = parse(first);',
        '    const third = await save(second);',
        '  }'
      )
    );
  });

  it('counts the spaces after such a tab from where the tab ended', () => {
    const stored = lines('if (a) {', '  if (b) {', '    if (c) {', '\t  d();', '\t\te();');

    expect(indentWithSpaces(stored)).toBe(
      lines('if (a) {', '  if (b) {', '    if (c) {', '      d();', '        e();')
    );
  });

  it('ends such a tab at the next fourth column, however far along it starts', () => {
    const stored = lines('  a', ' \tb', '   \tc');

    expect(indentWithSpaces(stored)).toBe(lines('  a', '    b', '    c'));
  });

  it('makes each tab one indent of two spaces where tabs alone indent', () => {
    const stored = lines('const f = () => {', '\treturn (', '\t\t<p>hi</p>', '\t);', '};');

    expect(indentWithSpaces(stored)).toBe(
      lines('const f = () => {', '  return (', '    <p>hi</p>', '  );', '};')
    );
  });

  /** The star of a comment's second line sits one space in, at any depth. */
  it('does not take one space of alignment for an indent', () => {
    const stored = lines('/**', ' * Says hello.', ' */', 'class A {', '\t/**', '\t * Hi.', '\t */');

    expect(indentWithSpaces(stored)).toBe(
      lines('/**', ' * Says hello.', ' */', 'class A {', '  /**', '   * Hi.', '   */')
    );
  });

  it('does not take the spaces on an empty line for an indent', () => {
    const stored = lines('a {', '\tb {', '    ', '\t\tc', '\t}');

    expect(indentWithSpaces(stored)).toBe(lines('a {', '  b {', '    ', '    c', '  }'));
  });

  it('keeps a tab that is not at the start of its line', () => {
    const stored = lines('name\tvalue', '\tone\t1');

    expect(indentWithSpaces(stored)).toBe(lines('name\tvalue', '  one\t1'));
  });

  it('has nothing to change in a block with no code', () => {
    expect(indentWithSpaces('')).toBe('');
  });
});
