/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import { findPublishedPage } from '@/collections/published-page';
import { wordsOfText } from '@/lib/pages/text-words';
import type { PageSeed } from '@/lib/seed/page-seed';
import { inspectReplacement, replacePage } from '@/lib/seed/replace-page';
import { pageLink, paragraph, richText } from '@/test/lexical';
import { createTestPayload } from '@/test/payload-harness';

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

const noMeta = { description: null, title: null };

const blog: PageSeed = {
  blocks: [{ blockType: 'postList', command: null }],
  command: 'ls ./blog',
  intro: null,
  meta: noMeta,
  slug: 'blog',
  title: 'blog',
};

const NEW_SUMMARY = 'Eleven years. See the blog';

/** The CV as the Seed carries it: new words, and a link to the blog by its address. */
const cv: PageSeed = {
  blocks: [
    {
      blockType: 'cvSummary',
      heading: 'Summary',
      text: richText(paragraph('Eleven years. See ', pageLink('blog', 'the blog'))),
    },
  ],
  command: 'cat ./new.md',
  intro: 'new intro',
  meta: { description: 'new description', title: 'new search title' },
  slug: 'cv',
  title: 'New Name',
};

/** A Page with a picture beside its text, which a replacement uploads. */
const about: PageSeed = {
  blocks: [
    {
      blockType: 'terminal',
      body: richText(paragraph('new about text')),
      command: null,
      picture: { alt: 'seed alt text', file: 'files/headshot.webp' },
      pictureStyle: 'plain',
    },
  ],
  command: null,
  intro: null,
  meta: noMeta,
  slug: 'about',
  title: 'about',
};

/** The committed Seed's own directory, for the real picture a replacement uploads. */
const seed = { directory: 'seed', pages: [blog, cv, about] };

const OLD_SUMMARY = 'Ten years.';

/** The CV as the live site holds it, with the words the Seed is to replace. */
const publishOldCv = () =>
  payload.create({
    collection: 'pages',
    data: {
      _status: 'published',
      blocks: [
        { blockType: 'cvSummary', heading: 'Summary', text: richText(paragraph(OLD_SUMMARY)) },
      ],
      command: 'cat ./old.md',
      intro: 'old intro',
      meta: { description: 'old description', title: 'old search title' },
      slug: 'cv',
      title: 'Old Name',
    },
  });

const publishEmpty = (slug: string) =>
  payload.create({
    collection: 'pages',
    data: { _status: 'published', blocks: [], slug, title: slug },
  });

/** The database as the live site has it: the blog, and the CV with its old words. */
const publishOld = async () => {
  await publishEmpty('blog');
  return publishOldCv();
};

/** What the admin's Save draft button sends for a Page that is published. */
const saveDraft = (id: string) =>
  payload.update({
    collection: 'pages',
    data: { _status: 'draft', title: 'Owner Draft' },
    draft: true,
    id,
  });

/** What the admin's Unpublish button sends. */
const unpublish = (id: string) =>
  payload.update({ collection: 'pages', data: { _status: 'draft' }, id });

/** The words of the summary on a Page, or on a version of one. */
const summaryOf = (page: { blocks?: unknown } | null): string => {
  const [block] = (page?.blocks ?? []) as { text?: Parameters<typeof wordsOfText>[0] }[];
  return wordsOfText(block?.text);
};

const servedSummary = async (): Promise<string> =>
  summaryOf(await findPublishedPage(payload, 'cv'));

const pictures = async (): Promise<number> =>
  (await payload.count({ collection: 'media' })).totalDocs;

describe('replacePage', () => {
  it("serves visitors the Seed's words in place of the old ones", async () => {
    await publishOld();

    await replacePage(payload, seed, 'cv');

    await expect(servedSummary()).resolves.toBe(NEW_SUMMARY);
  });

  it('replaces the heading, the command line, the intro and the search fields too', async () => {
    await publishOld();

    await replacePage(payload, seed, 'cv');

    const page = await findPublishedPage(payload, 'cv');
    expect({
      command: page?.command,
      intro: page?.intro,
      meta: page?.meta,
      title: page?.title,
    }).toEqual({ command: cv.command, intro: cv.intro, meta: cv.meta, title: cv.title });
  });

  /** A menu item is stored as the id of its Page, so the id must not change. */
  it('keeps the Page it replaces, so a menu that points at it still does', async () => {
    const { id } = await publishOld();

    await replacePage(payload, seed, 'cv');

    await expect(findPublishedPage(payload, 'cv')).resolves.toMatchObject({ id });
  });

  /** The way back: the admin's version history still holds what was replaced. */
  it("keeps the words it replaced in the Page's history", async () => {
    const { id } = await publishOld();

    await replacePage(payload, seed, 'cv');

    const { docs } = await payload.findVersions({
      collection: 'pages',
      where: { parent: { equals: id } },
    });
    expect(docs.map(({ version }) => summaryOf(version))).toContain(OLD_SUMMARY);
  });

  it('stores a link to a Page so that the site can follow it', async () => {
    await publishOld();

    await replacePage(payload, seed, 'cv');

    const page = await findPublishedPage(payload, 'cv');
    expect(JSON.stringify(page?.blocks)).toContain('"slug":"blog"');
  });

  it('names the Page it replaced', async () => {
    await publishOld();

    await expect(replacePage(payload, seed, 'cv')).resolves.toEqual({
      label: 'page cv',
      uploads: 0,
    });
  });

  it('uploads the pictures the Page shows, and says how many', async () => {
    await publishEmpty('about');

    await expect(replacePage(payload, seed, 'about')).resolves.toEqual({
      label: 'page about',
      uploads: 1,
    });
  });

  it('refuses a Page the Seed does not carry', async () => {
    await publishEmpty('uses');

    await expect(replacePage(payload, seed, 'uses')).rejects.toThrow(
      'the Seed carries no uses Page'
    );
  });

  /** Creating what is missing is the fill's job, and stays there. */
  it('refuses when the database has no such Page to replace', async () => {
    await publishEmpty('blog');

    await expect(replacePage(payload, seed, 'cv')).rejects.toThrow('there is no cv Page');
  });

  it('creates nothing when there is no Page to replace', async () => {
    await publishEmpty('blog');

    await replacePage(payload, seed, 'cv').catch(() => undefined);

    await expect(findPublishedPage(payload, 'cv')).resolves.toBeNull();
  });

  /** Replacing publishes, and it must not publish what the owner took down. */
  it('refuses a Page the owner has unpublished', async () => {
    const { id } = await publishOld();
    await unpublish(id);

    await expect(replacePage(payload, seed, 'cv')).rejects.toThrow('the cv Page is unpublished');
  });

  it('refuses a Page with changes the owner has saved and not published', async () => {
    const { id } = await publishOld();
    await saveDraft(id);

    await expect(replacePage(payload, seed, 'cv')).rejects.toThrow(
      'the cv Page has unpublished changes'
    );
  });

  it("leaves the owner's unpublished changes as they were", async () => {
    const { id } = await publishOld();
    await saveDraft(id);

    await replacePage(payload, seed, 'cv').catch(() => undefined);

    const newest = await payload.findByID({ collection: 'pages', draft: true, id });
    expect(newest.title).toBe('Owner Draft');
  });

  it('refuses a Page that links to one the database lacks', async () => {
    await publishOldCv();

    await expect(replacePage(payload, seed, 'cv')).rejects.toThrow(
      'links to the blog Page, which does not exist'
    );
  });

  it('writes nothing before it refuses', async () => {
    await publishOldCv();

    await replacePage(payload, seed, 'cv').catch(() => undefined);

    await expect(servedSummary()).resolves.toBe(OLD_SUMMARY);
  });

  /** A Page with no heading is one Payload refuses, after the picture is uploaded. */
  it('removes the pictures it uploaded for a Page the database refuses', async () => {
    await publishEmpty('about');
    const refused = { ...seed, pages: [{ ...about, title: '' }] };

    await replacePage(payload, refused, 'about').catch(() => undefined);

    await expect(pictures()).resolves.toBe(0);
  });
});

describe('inspectReplacement', () => {
  it('says a published Page can be replaced', async () => {
    await publishOld();

    await expect(inspectReplacement(payload, seed.pages, 'cv')).resolves.toEqual({
      label: 'page cv',
      refusal: null,
      uploads: 0,
    });
  });

  it('counts the pictures a replacement would upload', async () => {
    await publishEmpty('about');

    await expect(inspectReplacement(payload, seed.pages, 'about')).resolves.toMatchObject({
      uploads: 1,
    });
  });

  it('gives the reason a replacement would be refused', async () => {
    const { id } = await publishOld();
    await unpublish(id);

    await expect(inspectReplacement(payload, seed.pages, 'cv')).resolves.toMatchObject({
      refusal: expect.stringContaining('the cv Page is unpublished'),
    });
  });

  it('leaves the words on the Page as they were', async () => {
    await publishOld();

    await inspectReplacement(payload, seed.pages, 'cv');

    await expect(servedSummary()).resolves.toBe(OLD_SUMMARY);
  });

  it('uploads nothing', async () => {
    await publishEmpty('about');

    await inspectReplacement(payload, seed.pages, 'about');

    await expect(pictures()).resolves.toBe(0);
  });
});
