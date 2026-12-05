/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import { wordsOfText } from '@/lib/pages/text-words';
import { BOLD, link, pageLink, paragraph, richText, text } from '@/test/lexical';
import { createTestPayload } from '@/test/payload-harness';

import type { MongooseAdapter } from '@payloadcms/db-mongodb';
import type { Payload } from 'payload';

let payload: Payload;
let reset: () => Promise<void>;
let teardown: () => Promise<void>;

beforeAll(async () => {
  ({ payload, reset, teardown } = await createTestPayload());
}, 120_000);

beforeEach(async () => {
  await reset();
});

afterAll(async () => {
  await teardown();
});

/** Italic and inline code, as the editor's text format flags. */
const ITALIC = 2;
const CODE = 16;

const SLUG = 'strict-csp';

const publishPost = (excerpt: null | ReturnType<typeof richText> = null) =>
  payload.create({
    collection: 'posts',
    data: {
      body: richText(paragraph('The post itself.')),
      excerpt,
      publishedAt: '2026-12-05T12:00:00.000Z',
      slug: SLUG,
      status: 'published',
      title: 'A strict policy',
    },
  });

/**
 * Puts the excerpt back to what the live site stored while it was a plain
 * text box. A save through Payload would write rich text, so only the stored
 * record can be made to look like a live one
 * (docs/lessons/payload/an-array-never-stored-reads-as-empty.md).
 */
const storeAsTyped = async (excerpt: string): Promise<void> => {
  const { connection } = payload.db as MongooseAdapter;
  await connection.collection('posts').updateMany({}, { $set: { excerpt } });
};

/** The post as a visitor is served it. */
const served = async () => {
  const { docs } = await payload.find({
    collection: 'posts',
    overrideAccess: false,
    where: { slug: { equals: SLUG } },
  });
  return docs[0];
};

interface Run {
  format: number;
  text: string;
}

interface Node {
  children?: Node[];
  format?: unknown;
  text?: unknown;
}

const runsOfNode = ({ children, format, text: words }: Node): Run[] =>
  typeof words === 'string'
    ? [{ format: Number(format), text: words }]
    : (children ?? []).flatMap(runsOfNode);

/** Each paragraph of a text as its runs of words, with how each run is set. */
const paragraphsOf = (excerpt: unknown): Run[][] =>
  ((excerpt as null | { root: Node })?.root.children ?? []).map(runsOfNode);

/** The newest excerpt on the live site when the box became an editor, as it was typed. */
const TYPED =
  'A **strict policy** is the last line of defense. If someone gets a `<script>`\n' +
  'tag into your page, the browser refuses to run\n' +
  'it.';

describe('an excerpt stored while it was a plain text box', () => {
  it('is served with the Markdown typed into it as bold and code', async () => {
    await publishPost();
    await storeAsTyped(TYPED);

    const post = await served();

    expect(paragraphsOf(post?.excerpt)).toEqual([
      [
        { format: 0, text: 'A ' },
        { format: BOLD, text: 'strict policy' },
        { format: 0, text: ' is the last line of defense. If someone gets a ' },
        { format: CODE, text: '<script>' },
        { format: 0, text: ' tag into your page, the browser refuses to run it.' },
      ],
    ]);
  });

  it('reads emphasis as italic and a Markdown link as a link', async () => {
    await publishPost();
    await storeAsTyped('It is *not* hard: see [the docs](https://example.com/csp).');

    const post = await served();

    expect([paragraphsOf(post?.excerpt), JSON.stringify(post?.excerpt)]).toEqual([
      [
        [
          { format: 0, text: 'It is ' },
          { format: ITALIC, text: 'not' },
          { format: 0, text: ' hard: see ' },
          { format: 0, text: 'the docs' },
          { format: 0, text: '.' },
        ],
      ],
      expect.stringContaining('"url":"https://example.com/csp"'),
    ]);
  });

  it('starts a paragraph at an empty line', async () => {
    await publishPost();
    await storeAsTyped('The first.\n\nThe second.');

    const post = await served();

    expect(paragraphsOf(post?.excerpt)).toEqual([
      [{ format: 0, text: 'The first.' }],
      [{ format: 0, text: 'The second.' }],
    ]);
  });

  /** Six of the seven live excerpts hold no Markdown at all. */
  it('keeps words that are not Markdown as they are', async () => {
    const typed = 'The scaffolding: AGENTS.md, CLAUDE.md, MCP servers, and skills — explained.';
    await publishPost();
    await storeAsTyped(typed);

    const post = await served();

    expect(paragraphsOf(post?.excerpt)).toEqual([[{ format: 0, text: typed }]]);
  });

  /** A heading is not something an excerpt holds, so its mark stays a character. */
  it('reads only the Markdown the editor has a button for', async () => {
    await publishPost();
    await storeAsTyped('# Not a heading');

    const post = await served();

    expect(JSON.stringify(post?.excerpt)).not.toContain('"heading"');
  });

  it('has nothing to show for a box that held only space', async () => {
    await publishPost();
    await storeAsTyped(' \n ');

    const post = await served();

    expect(post?.excerpt).toBeNull();
  });

  it('is handed to the admin as rich text, for the editor to open', async () => {
    const { id } = await publishPost();
    await storeAsTyped(TYPED);

    const post = await payload.findByID({ collection: 'posts', id });

    expect(wordsOfText(post.excerpt)).toBe(
      'A strict policy is the last line of defense. If someone gets a <script> ' +
        'tag into your page, the browser refuses to run it.'
    );
  });

  /** A save that leaves the excerpt out must not trip over what is stored. */
  it('does not stop the owner changing something else on the post', async () => {
    const { id } = await publishPost();
    await storeAsTyped(TYPED);

    const updated = await payload.update({ collection: 'posts', data: { title: 'Renamed' }, id });

    expect(updated.title).toBe('Renamed');
  });
});

describe('the excerpt of a post', () => {
  it('keeps bold, italic, code and a link as the owner set them', async () => {
    const excerpt = richText(
      paragraph(
        text('Bold', BOLD),
        text('italic', ITALIC),
        text('code', CODE),
        link('https://example.com', 'a link')
      )
    );
    await publishPost(excerpt);

    const post = await served();

    expect(post?.excerpt).toEqual(excerpt);
  });

  it('comes back with the Page a link points at, so the site can follow it', async () => {
    const uses = await payload.create({
      collection: 'pages',
      data: { _status: 'published', blocks: [], slug: 'uses', title: 'Uses' },
    });
    await publishPost(richText(paragraph('See ', pageLink(uses.id, 'what I use'))));

    const post = await served();

    expect(JSON.stringify(post?.excerpt)).toContain('"slug":"uses"');
  });

  it('may be left empty', async () => {
    await publishPost();

    const post = await served();

    expect(post?.excerpt ?? null).toBeNull();
  });
});
