/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import { CODE_LANGUAGES, type CodeLanguage } from '@/lib/code-languages';
import { highlightCode } from '@/lib/highlight';

/** The palette roles a piece of highlighted markup is coloured with. */
const rolesIn = (html: string): Set<string> =>
  new Set([...html.matchAll(/var\(--code-([a-z]+)\)/g)].map(([, role]) => role));

/**
 * One short passage per language, each with enough in it that a grammar
 * which loaded has more than one kind of thing to colour.
 */
const SAMPLES = new Map<CodeLanguage, string>([
  ['bash', 'pnpm add shiki # the highlighter\necho "$HOME"'],
  ['css', '.card { color: red; margin: 0 auto; }'],
  ['diff', '--- a/file.ts\n+++ b/file.ts\n@@ -1 +1 @@\n-const a = 1;\n+const a = 2;'],
  ['docker', '# the build stage\nFROM node:24-slim AS build\nCMD ["pnpm", "start"]'],
  ['graphql', 'query Posts { posts(limit: 3) { title } }'],
  ['html', '<a class="link" href="/blog">Blog</a>'],
  ['http', 'GET /blog HTTP/1.1\nHost: example.com\nAccept: text/html'],
  ['js', 'const greet = (name) => `hello ${name}`; // say hi'],
  ['json', '{ "name": "site", "private": true, "port": 3000 }'],
  ['jsx', 'const Card = () => <div className="card">hi</div>;'],
  ['md', '# Title\n\nSome **bold** text and `code`.\n\n- one\n- two'],
  ['prisma', 'model Post {\n  id    String @id\n  title String\n}'],
  ['python', 'def greet(name: str) -> str:\n    return f"hello {name}"  # say hi'],
  ['sql', "SELECT title FROM posts WHERE status = 'published' LIMIT 3;"],
  ['ts', 'export const greet = (name: string): string => `hello ${name}`;'],
  ['tsx', 'export const Card = ({ title }: { title: string }) => <h2>{title}</h2>;'],
  ['yaml', 'name: ci\non:\n  push:\n    branches: [main] # only main'],
]);

describe('highlightCode', () => {
  it('numbers every line, starting at one', async () => {
    const html = await highlightCode('const a = 1;\n\nconst c = 3;', 'ts');

    expect(html).toContain('data-line="1"');
    expect(html).toContain('data-line="2"');
    expect(html).toContain('data-line="3"');
    expect(html).not.toContain('data-line="4"');
  });

  it("holds each line's code in one element, apart from its number", async () => {
    const html = await highlightCode('\tconst a = 1;', 'ts');

    expect(html).toMatch(
      /<span class="line" data-line="1"><span class="line-code">.*<\/span><\/span>/
    );
  });

  it('does not number the blank lines a block ends with', async () => {
    const html = await highlightCode('const a = 1;\n\n', 'ts');

    expect(html).not.toContain('data-line="2"');
  });

  it("colours code from the site's palette, not a fixed one", async () => {
    const html = await highlightCode("const x = 'y';", 'ts');

    expect(rolesIn(html)).toEqual(new Set(['fg', 'keyword', 'punctuation', 'string']));
    expect(html).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });

  it('has a sample for every language except plain text', () => {
    expect([...SAMPLES.keys(), 'text'].toSorted()).toEqual([...CODE_LANGUAGES].toSorted());
  });

  it.each([...SAMPLES])('formats %s as its own language', async (language, sample) => {
    const html = await highlightCode(sample, language);
    const roles = rolesIn(html);
    roles.delete('fg');

    expect(roles.size).toBeGreaterThan(1);
  });

  it('leaves plain text uncoloured', async () => {
    const html = await highlightCode('const x = 1;', 'text');

    expect(rolesIn(html)).toEqual(new Set(['fg']));
  });

  it('shows a language it does not know as plain text', async () => {
    const html = await highlightCode('whatever', 'not-a-language');

    expect(html).toContain('whatever');
    expect(rolesIn(html)).toEqual(new Set(['fg']));
  });

  it('escapes markup in the code it is given', async () => {
    const html = await highlightCode('<script>alert(1)</script>', 'text');

    expect(html).not.toContain('<script>');
  });
});

describe('highlightCode on a slow machine', () => {
  const SECOND = 1000;

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * Left to itself the highlighter gives up on a line once it has spent half
   * a second on it, and shows the rest of the line uncoloured. The first
   * block a cold server highlights can take that long. Here every look at
   * the clock is a second after the last, so any limit at all would be met.
   */
  it('colours the whole of a line, however long that takes', async () => {
    let now = 0;
    vi.spyOn(Date, 'now').mockImplementation(() => {
      now += SECOND;
      return now;
    });

    const html = await highlightCode("const x = 'y';", 'ts');

    expect(rolesIn(html)).toEqual(new Set(['fg', 'keyword', 'punctuation', 'string']));
  });
});
