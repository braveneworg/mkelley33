/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import { fillSeed } from '@/lib/seed/fill-seed';
import type { Seed } from '@/lib/seed/seed-files';

import type { Payload } from 'payload';

/**
 * The failure paths of the fill, which a real database will not produce on
 * demand. The first run against the live site hit one (2026-11-22): the
 * database refused the Site settings save part-way, and the cleanup that
 * followed failed too and reported its own error in place of the real one.
 */

const seed: Seed = {
  directory: 'seed',
  pages: [],
  posts: [],
  services: [],
  siteSettings: {
    description: 'seed description',
    footerMenu: [],
    headerMenu: [],
    name: 'Seed Name',
    repoUrl: null,
    resume: 'files/michaux-kelley-resume.pdf',
    resumeDocx: null,
    socials: {
      bluesky: null,
      github: 'https://example.com/github',
      linkedin: 'https://example.com/linkedin',
    },
    tagline: 'seed tagline',
    title: 'seed title',
  },
};

const UPLOAD_ID = 'upload-1';
const WORD_UPLOAD_ID = 'upload-2';
const saveFailure = new Error('the database refused the save');

interface Fake {
  readonly deleteUpload: ReturnType<typeof vi.fn>;
  readonly payload: Payload;
}

/**
 * A Payload whose Site settings were never saved, whose Resume upload
 * succeeds, and whose settings save fails. `recordAfterFailure` is what a
 * read of the settings returns once that save has failed.
 */
const failingPayload = (
  recordAfterFailure: { resume?: string; resumeDocx?: string },
  deleteUpload = vi.fn().mockResolvedValue({})
): Fake => {
  const findGlobal = vi.fn().mockResolvedValueOnce({}).mockResolvedValue(recordAfterFailure);
  return {
    deleteUpload,
    payload: {
      countGlobalVersions: vi.fn().mockResolvedValue({ totalDocs: 0 }),
      // The PDF is uploaded first, then the Word file when the Seed has one.
      create: vi
        .fn()
        .mockResolvedValueOnce({ id: UPLOAD_ID })
        .mockResolvedValue({ id: WORD_UPLOAD_ID }),
      delete: deleteUpload,
      findGlobal,
      updateGlobal: vi.fn().mockRejectedValue(saveFailure),
    } as unknown as Payload,
  };
};

describe('fillSeed when the Site settings save fails', () => {
  it('fails with the save failure', async () => {
    const { payload } = failingPayload({});

    await expect(fillSeed(payload, seed)).rejects.toBe(saveFailure);
  });

  it('removes the Resume it had just uploaded', async () => {
    const { deleteUpload, payload } = failingPayload({});

    await fillSeed(payload, seed).catch(() => undefined);

    expect(deleteUpload).toHaveBeenCalledWith({ collection: 'resume-files', id: UPLOAD_ID });
  });

  /**
   * The cleanup is a courtesy. When it fails as well, the error worth
   * reporting is still the one that stopped the Seed.
   */
  it('still fails with the save failure when the cleanup fails too', async () => {
    const { payload } = failingPayload({}, vi.fn().mockRejectedValue(new Error('lock timeout')));

    await expect(fillSeed(payload, seed)).rejects.toBe(saveFailure);
  });

  /**
   * A save can fail after it has written the record — its version history
   * is saved second. If the settings now point at the upload, the upload is
   * in use, and deleting it would leave them pointing at nothing.
   */
  it('keeps the Resume when the settings were saved before the failure', async () => {
    const { deleteUpload, payload } = failingPayload({ resume: UPLOAD_ID });

    await fillSeed(payload, seed).catch(() => undefined);

    expect(deleteUpload).not.toHaveBeenCalled();
  });

  it('still fails when the settings were saved before the failure', async () => {
    const { payload } = failingPayload({ resume: UPLOAD_ID });

    await expect(fillSeed(payload, seed)).rejects.toBe(saveFailure);
  });
});

describe('fillSeed with a Word file when the Site settings save fails', () => {
  const withWordFile: Seed = {
    ...seed,
    siteSettings: { ...seed.siteSettings, resumeDocx: 'files/michaux-kelley-resume.docx' },
  };

  it('removes both files it had just uploaded', async () => {
    const { deleteUpload, payload } = failingPayload({});

    await fillSeed(payload, withWordFile).catch(() => undefined);

    expect(deleteUpload.mock.calls).toEqual([
      [{ collection: 'resume-files', id: UPLOAD_ID }],
      [{ collection: 'resume-files', id: WORD_UPLOAD_ID }],
    ]);
  });

  it('keeps both when the settings were saved before the failure', async () => {
    const { deleteUpload, payload } = failingPayload({
      resume: UPLOAD_ID,
      resumeDocx: WORD_UPLOAD_ID,
    });

    await fillSeed(payload, withWordFile).catch(() => undefined);

    expect(deleteUpload).not.toHaveBeenCalled();
  });

  /** The PDF goes up first. If the Word file then cannot, the PDF must not stay behind alone. */
  it('removes the PDF when the Word file cannot be uploaded', async () => {
    const deleteUpload = vi.fn().mockResolvedValue({});
    const payload = {
      countGlobalVersions: vi.fn().mockResolvedValue({ totalDocs: 0 }),
      create: vi
        .fn()
        .mockResolvedValueOnce({ id: UPLOAD_ID })
        .mockRejectedValue(new Error('storage refused the upload')),
      delete: deleteUpload,
      findGlobal: vi.fn().mockResolvedValue({}),
      updateGlobal: vi.fn(),
    } as unknown as Payload;

    await fillSeed(payload, withWordFile).catch(() => undefined);

    expect(deleteUpload.mock.calls).toEqual([[{ collection: 'resume-files', id: UPLOAD_ID }]]);
  });

  /** One cleanup failing must not stop the other, or outrank the save's failure. */
  it('still fails with the save failure when the cleanup fails too', async () => {
    const { payload } = failingPayload({}, vi.fn().mockRejectedValue(new Error('lock timeout')));

    await expect(fillSeed(payload, withWordFile)).rejects.toBe(saveFailure);
  });
});

describe('fillSeed when creating a Page fails', () => {
  const pageSeed: Seed = {
    ...seed,
    pages: [
      {
        blocks: [
          {
            blockType: 'picture',
            caption: null,
            media: { alt: 'alt text', file: 'files/headshot.webp' },
          },
        ],
        command: null,
        intro: null,
        meta: { description: null, title: null },
        slug: 'uses',
        title: 'uses',
      },
    ],
  };

  /**
   * A Payload with no Pages, whose picture upload succeeds and whose Page
   * create fails. `pageAfterFailure` is what a search for the Page returns
   * once that create has failed.
   */
  const failingPagePayload = (
    pageAfterFailure: { id: string }[],
    deleteUpload = vi.fn().mockResolvedValue({})
  ): Fake => ({
    deleteUpload,
    payload: {
      create: vi.fn().mockResolvedValueOnce({ id: UPLOAD_ID }).mockRejectedValue(saveFailure),
      delete: deleteUpload,
      find: vi
        .fn()
        .mockResolvedValueOnce({ docs: [] })
        .mockResolvedValue({ docs: pageAfterFailure }),
    } as unknown as Payload,
  });

  it('fails with the create failure', async () => {
    const { payload } = failingPagePayload([]);

    await expect(fillSeed(payload, pageSeed)).rejects.toBe(saveFailure);
  });

  it('removes the picture it had just uploaded', async () => {
    const { deleteUpload, payload } = failingPagePayload([]);

    await fillSeed(payload, pageSeed).catch(() => undefined);

    expect(deleteUpload).toHaveBeenCalledWith({ collection: 'media', id: UPLOAD_ID });
  });

  /** A create can fail after it has written the Page: the versions are saved second. */
  it('keeps the picture when the Page was saved before the failure', async () => {
    const { deleteUpload, payload } = failingPagePayload([{ id: 'page-1' }]);

    await fillSeed(payload, pageSeed).catch(() => undefined);

    expect(deleteUpload).not.toHaveBeenCalled();
  });

  it('still fails with the create failure when the cleanup fails too', async () => {
    const { payload } = failingPagePayload(
      [],
      vi.fn().mockRejectedValue(new Error('the cleanup failed as well'))
    );

    await expect(fillSeed(payload, pageSeed)).rejects.toBe(saveFailure);
  });
});
