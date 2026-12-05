/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { CODE_LANGUAGES, labelForLanguage, normalizeLanguage } from '@/lib/code-languages';

describe('CODE_LANGUAGES', () => {
  it('keeps every language a published post already stores', () => {
    expect(CODE_LANGUAGES).toEqual(
      expect.arrayContaining([
        'ts',
        'tsx',
        'js',
        'jsx',
        'bash',
        'json',
        'css',
        'html',
        'md',
        'text',
      ])
    );
  });

  it('lists no language twice', () => {
    expect(new Set(CODE_LANGUAGES).size).toBe(CODE_LANGUAGES.length);
  });
});

describe('labelForLanguage', () => {
  it.each([
    ['ts', 'TypeScript'],
    ['tsx', 'TSX'],
    ['bash', 'Shell'],
    ['md', 'Markdown'],
    ['text', 'Plain text'],
  ])('names %s as a reader would', (language, label) => {
    expect(labelForLanguage(language)).toBe(label);
  });

  it('gives every language a name of its own', () => {
    const labels = CODE_LANGUAGES.map((language) => labelForLanguage(language));

    expect(new Set(labels).size).toBe(CODE_LANGUAGES.length);
  });

  it('leaves no language under the value it is stored as', () => {
    const unnamed = CODE_LANGUAGES.filter((language) => labelForLanguage(language) === language);

    expect(unnamed).toEqual([]);
  });

  it('names a language it does not know as plain text', () => {
    expect(labelForLanguage('klingon')).toBe('Plain text');
  });
});

describe('normalizeLanguage', () => {
  it('keeps a language it knows', () => {
    expect(normalizeLanguage('tsx')).toBe('tsx');
  });

  it('reads a language it does not know as plain text', () => {
    expect(normalizeLanguage('klingon')).toBe('text');
  });
});
