/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import { readFileSync } from 'node:fs';

import {
  findPublishedSiteSettings,
  findSiteSettingsDraft,
} from '@/globals/published-site-settings';
import type * as siteSettingsRepo from '@/lib/repositories/site-settings';
import { fillSeed } from '@/lib/seed/fill-seed';
import { loadSeed, type Seed } from '@/lib/seed/seed-files';
import { createTestPayload } from '@/test/payload-harness';
import { uploadWordFile } from '@/test/word-file';

import type { Payload } from 'payload';

let payload: Payload;
let reset: () => Promise<void>;
let teardown: () => Promise<void>;

/** Where Payload serves an upload the Seed names (`files/…`), or null for an empty slot. */
const servedFrom = (file: null | string): null | string =>
  file === null ? null : `/api/resume-files/file/${file.replace('files/', '')}`;

/**
 * The committed Seed with the PDF as its only Resume, which is how these
 * specs start. The Seed gains a Word file at the first Capture after the
 * owner uploads one, and what a visitor may read must not depend on that.
 */
const pdfOnlySeed = (): Seed => {
  const seed = loadSeed('seed');
  return { ...seed, siteSettings: { ...seed.siteSettings, resumeDocx: null } };
};

const importFresh = async (): Promise<typeof siteSettingsRepo> => {
  vi.resetModules();
  return import('@/lib/repositories/site-settings');
};

beforeAll(async () => {
  ({ payload, reset, teardown } = await createTestPayload());
}, 120_000);

// Every test starts from an empty database and arranges what it needs.
beforeEach(async () => {
  await reset();
});

afterAll(async () => {
  await teardown();
});

describe('the Site settings repository', () => {
  it('throws while the database is unseeded', async () => {
    const { getSiteSettings } = await importFresh();

    await expect(getSiteSettings()).rejects.toThrow('Site settings are not published');
  });

  it("returns the committed Seed's settings once it is seeded", async () => {
    const seed = loadSeed('seed');
    await fillSeed(payload, seed);
    const { getSiteSettings } = await importFresh();

    const { footerMenu, headerMenu, resume, resumeDocx, ...seeded } = seed.siteSettings;
    await expect(getSiteSettings()).resolves.toEqual({
      ...seeded,
      footerMenu: [{ external: false, href: '/uses', label: 'uses' }],
      headerMenu: [
        { external: false, href: '/', label: './home' },
        { external: false, href: '/blog', label: './blog' },
        { external: false, href: '/services', label: './services' },
        { external: false, href: '/cv', label: './cv' },
        { external: false, href: '/contact', label: './contact' },
      ],
      resumeDocxUrl: servedFrom(resumeDocx),
      resumeUrl: servedFrom(resume),
    });
    // The Seed's menus are these same items, named by address.
    expect([...headerMenu, ...footerMenu].map(({ page }) => page)).toEqual([
      'home',
      'blog',
      'services',
      'cv',
      'contact',
      'uses',
    ]);
  });

  /** The owner's decision of 2026-11-23: hidden, and back when the Page is. */
  it('leaves a menu item out while its Page is unpublished', async () => {
    const seed = loadSeed('seed');
    await fillSeed(payload, seed);
    await payload.update({
      collection: 'pages',
      data: { _status: 'draft' },
      where: { slug: { equals: 'cv' } },
    });
    const { getSiteSettings } = await importFresh();

    const { headerMenu } = await getSiteSettings();

    expect(headerMenu.map(({ label }) => label)).toEqual([
      './home',
      './blog',
      './services',
      './contact',
    ]);
  });

  it('leaves a menu item out once its Page is deleted', async () => {
    const seed = loadSeed('seed');
    await fillSeed(payload, seed);
    await payload.delete({ collection: 'pages', where: { slug: { equals: 'uses' } } });
    const { getSiteSettings } = await importFresh();

    await expect(getSiteSettings()).resolves.toMatchObject({ footerMenu: [] });
  });

  /** The owner's unpublished edit must not leak onto the site. */
  it('keeps returning the published settings while a newer draft exists', async () => {
    const seed = loadSeed('seed');
    await fillSeed(payload, seed);
    await payload.updateGlobal({
      data: { tagline: 'an unpublished tagline' },
      draft: true,
      slug: 'site-settings',
    });
    const { getSiteSettings } = await importFresh();

    await expect(getSiteSettings()).resolves.toMatchObject({
      tagline: seed.siteSettings.tagline,
    });
  });

  /** Settings the owner has only ever drafted are not live. */
  it('throws when the settings exist only as a draft', async () => {
    await payload.updateGlobal({
      data: { tagline: 'never published' },
      draft: true,
      slug: 'site-settings',
    });
    const { getSiteSettings } = await importFresh();

    await expect(getSiteSettings()).rejects.toThrow('Site settings are not published');
  });

  /**
   * The admin offers Unpublish on Site settings. The site cannot render
   * without them, so unpublishing must not take them away from visitors: they
   * keep the last published version until the owner publishes again.
   */
  it('keeps returning the last published settings after an unpublish', async () => {
    const seed = loadSeed('seed');
    await fillSeed(payload, seed);
    await payload.updateGlobal({ data: { _status: 'draft' }, slug: 'site-settings' });
    const { getSiteSettings } = await importFresh();

    await expect(getSiteSettings()).resolves.toMatchObject({ name: seed.siteSettings.name });
  });

  it('does not pick up edits made while unpublished', async () => {
    const seed = loadSeed('seed');
    await fillSeed(payload, seed);
    await payload.updateGlobal({
      data: { _status: 'draft', tagline: 'edited while unpublished' },
      slug: 'site-settings',
    });
    const { getSiteSettings } = await importFresh();

    await expect(getSiteSettings()).resolves.toMatchObject({
      tagline: seed.siteSettings.tagline,
    });
  });

  it('returns the newest published version, not an older one', async () => {
    await fillSeed(payload, loadSeed('seed'));
    await payload.updateGlobal({
      data: { _status: 'published', tagline: 'published second' },
      slug: 'site-settings',
    });
    await payload.updateGlobal({ data: { _status: 'draft' }, slug: 'site-settings' });
    const { getSiteSettings } = await importFresh();

    await expect(getSiteSettings()).resolves.toMatchObject({ tagline: 'published second' });
  });
});

describe('publishing Site settings', () => {
  /** A blank profile link would render as an empty href in three places. */
  it.each(['github', 'linkedin'] as const)('refuses an empty %s link', async (link) => {
    await fillSeed(payload, loadSeed('seed'));
    const { socials } = await payload.findGlobal({ slug: 'site-settings' });

    await expect(
      payload.updateGlobal({
        data: { _status: 'published', socials: { ...socials, [link]: '' } },
        slug: 'site-settings',
      })
    ).rejects.toThrow();
  });
});

describe('the Resume in two formats', () => {
  /** What the owner does in the admin: upload the Word file, pick it, publish. */
  const publishWordFile = async (): Promise<void> => {
    const { id } = await uploadWordFile(payload, 'resume.docx');
    await payload.updateGlobal({
      data: { _status: 'published', resumeDocx: id },
      slug: 'site-settings',
    });
  };

  it('returns the address of the Word file once one is published', async () => {
    await fillSeed(payload, pdfOnlySeed());
    await publishWordFile();
    const { getSiteSettings } = await importFresh();

    await expect(getSiteSettings()).resolves.toMatchObject({
      resumeDocxUrl: '/api/resume-files/file/resume.docx',
    });
  });

  it('keeps the PDF when a Word file is added beside it', async () => {
    await fillSeed(payload, pdfOnlySeed());
    await publishWordFile();
    const { getSiteSettings } = await importFresh();

    await expect(getSiteSettings()).resolves.toMatchObject({
      resumeUrl: '/api/resume-files/file/michaux-kelley-resume.pdf',
    });
  });

  /**
   * Both kinds live in one collection, and each address promises one kind:
   * `/michaux-kelley-resume.pdf` must never hand out a Word file.
   */
  it('refuses to publish a Word file in the PDF slot', async () => {
    await fillSeed(payload, pdfOnlySeed());
    const { id } = await uploadWordFile(payload, 'resume.docx');

    await expect(
      payload.updateGlobal({ data: { _status: 'published', resume: id }, slug: 'site-settings' })
    ).rejects.toThrow();
  });

  it('refuses to publish a PDF in the Word slot', async () => {
    await fillSeed(payload, pdfOnlySeed());
    const { resume } = await payload.findGlobal({ depth: 0, slug: 'site-settings' });

    await expect(
      payload.updateGlobal({
        data: { _status: 'published', resumeDocx: resume },
        slug: 'site-settings',
      })
    ).rejects.toThrow();
  });
});

describe('who can read a Resume file', () => {
  /** Payload checks an upload's real content, so this is a real PDF under another name. */
  const pdf = readFileSync('seed/files/michaux-kelley-resume.pdf');

  const uploadPdf = (name: string): Promise<{ id: string }> =>
    payload.create({
      collection: 'resume-files',
      data: {},
      file: { data: pdf, mimetype: 'application/pdf', name, size: pdf.length },
    });

  const visibleToVisitors = async (): Promise<(null | string | undefined)[]> => {
    const { docs } = await payload.find({ collection: 'resume-files', overrideAccess: false });
    return docs.map(({ filename }) => filename);
  };

  it('lets visitors read the Resume the published settings point at', async () => {
    await fillSeed(payload, pdfOnlySeed());

    await expect(visibleToVisitors()).resolves.toEqual(['michaux-kelley-resume.pdf']);
  });

  /**
   * An upload is not public by being uploaded. One the owner has attached to
   * a draft, replaced, or never attached is none of a visitor's business.
   */
  it('hides an upload the published settings do not point at', async () => {
    await fillSeed(payload, pdfOnlySeed());
    await uploadPdf('next-version.pdf');

    await expect(visibleToVisitors()).resolves.toEqual(['michaux-kelley-resume.pdf']);
  });

  it('hides an upload attached only to a draft of the settings', async () => {
    await fillSeed(payload, pdfOnlySeed());
    const draftResume = await uploadPdf('draft-version.pdf');
    await payload.updateGlobal({
      data: { resume: draftResume.id },
      draft: true,
      slug: 'site-settings',
    });

    await expect(visibleToVisitors()).resolves.toEqual(['michaux-kelley-resume.pdf']);
  });

  it('lets visitors read the Word file the published settings point at, beside the PDF', async () => {
    await fillSeed(payload, pdfOnlySeed());
    const { id } = await uploadWordFile(payload, 'resume.docx');
    await payload.updateGlobal({
      data: { _status: 'published', resumeDocx: id },
      slug: 'site-settings',
    });

    const visible = await visibleToVisitors();

    expect([...visible].sort()).toEqual(['michaux-kelley-resume.pdf', 'resume.docx']);
  });

  it('hides a Word file the published settings do not point at', async () => {
    await fillSeed(payload, pdfOnlySeed());
    await uploadWordFile(payload, 'next-version.docx');

    await expect(visibleToVisitors()).resolves.toEqual(['michaux-kelley-resume.pdf']);
  });

  /** With no PDF, the Word file is still the one upload a visitor may read. */
  it('lets visitors read the Word file when it is the only Resume', async () => {
    await fillSeed(payload, pdfOnlySeed());
    const { id } = await uploadWordFile(payload, 'resume.docx');
    await payload.updateGlobal({
      data: { _status: 'published', resume: null, resumeDocx: id },
      slug: 'site-settings',
    });

    await expect(visibleToVisitors()).resolves.toEqual(['resume.docx']);
  });

  it('refuses visitors every upload while no settings are published', async () => {
    await uploadPdf('orphan.pdf');

    await expect(visibleToVisitors()).rejects.toThrow('not allowed');
  });

  it('shows the signed-in owner every upload', async () => {
    await fillSeed(payload, pdfOnlySeed());
    await uploadPdf('next-version.pdf');
    const owner = await payload.create({
      collection: 'users',
      data: { email: 'owner@example.com', password: 'a-long-test-password' },
    });

    const { docs } = await payload.find({
      collection: 'resume-files',
      overrideAccess: false,
      user: { ...owner, collection: 'users' },
    });

    expect(docs).toHaveLength(2);
  });
});

describe('the Site settings the owner previews', () => {
  it('are the newest draft, while visitors keep the published ones', async () => {
    await fillSeed(payload, loadSeed('seed'));
    await payload.updateGlobal({
      data: { tagline: 'an unpublished tagline' },
      draft: true,
      slug: 'site-settings',
    });

    await expect(findSiteSettingsDraft(payload)).resolves.toMatchObject({
      tagline: 'an unpublished tagline',
    });
    await expect(findPublishedSiteSettings(payload)).resolves.not.toMatchObject({
      tagline: 'an unpublished tagline',
    });
  });
});
