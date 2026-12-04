/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import type { PageSeed } from '@/lib/seed/page-seed';
import { replacePage, replaceRequest } from '@/lib/seed/replace-page';
import { paragraph, richText } from '@/test/lexical';

import type { Payload } from 'payload';

describe('replaceRequest', () => {
  it('reads the address of the Page to replace', () => {
    expect(replaceRequest(['cv'])).toEqual({ check: false, slug: 'cv' });
  });

  /** pnpm hands the separator on (docs/lessons/testing/pnpm-hands-the-separator-to-the-script.md). */
  it('reads the address past the separator pnpm hands on', () => {
    expect(replaceRequest(['--', 'cv'])).toEqual({ check: false, slug: 'cv' });
  });

  it('only looks when asked to check', () => {
    expect(replaceRequest(['cv', '--check'])).toEqual({ check: true, slug: 'cv' });
  });

  it('takes the check before the address as well', () => {
    expect(replaceRequest(['--check', 'cv'])).toEqual({ check: true, slug: 'cv' });
  });

  it('refuses to guess which Page when none is named', () => {
    expect(() => replaceRequest([])).toThrow('pnpm seed:replace <address>');
  });

  it('replaces one Page at a time', () => {
    expect(() => replaceRequest(['cv', 'uses'])).toThrow('pnpm seed:replace <address>');
  });

  /** A flag it does not know is not taken for an address, or passed over. */
  it('refuses a flag it does not know', () => {
    expect(() => replaceRequest(['cv', '--force'])).toThrow('--force');
  });
});

/**
 * The failure paths of a replacement, which a real database will not produce
 * on demand: a save that fails after the pictures are uploaded, with or
 * without having written the Page first
 * (docs/lessons/seed/a-cleanup-must-not-outrank-the-failure.md).
 */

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
  meta: { description: null, title: null },
  slug: 'about',
  title: 'about',
};

const seed = { directory: 'seed', pages: [about] };

const PAGE_ID = 'page-1';
const UPLOAD_ID = 'upload-1';
const saveFailure = new Error('the database refused the save');

interface Fake {
  readonly deleteUpload: ReturnType<typeof vi.fn>;
  readonly payload: Payload;
}

/**
 * A Payload that holds the Page, published, takes its picture, and fails to
 * save it. With `writesFirst` the save writes the Page before it fails, as
 * one does when only the version history could not be saved.
 */
const failingPayload = (
  { writesFirst }: { writesFirst: boolean },
  deleteUpload = vi.fn().mockResolvedValue({})
): Fake => {
  let updatedAt = 'before the save';
  return {
    deleteUpload,
    payload: {
      create: vi.fn().mockResolvedValue({ id: UPLOAD_ID }),
      delete: deleteUpload,
      find: vi.fn().mockResolvedValue({ docs: [{ id: PAGE_ID }] }),
      findByID: vi
        .fn()
        .mockImplementation(() =>
          Promise.resolve({ _status: 'published', id: PAGE_ID, updatedAt })
        ),
      update: vi.fn().mockImplementation(() => {
        updatedAt = writesFirst ? 'after the save' : updatedAt;
        return Promise.reject(saveFailure);
      }),
    } as unknown as Payload,
  };
};

describe('replacePage when the save fails', () => {
  it('fails with the save failure', async () => {
    const { payload } = failingPayload({ writesFirst: false });

    await expect(replacePage(payload, seed, 'about')).rejects.toBe(saveFailure);
  });

  it('removes the picture it had just uploaded', async () => {
    const { deleteUpload, payload } = failingPayload({ writesFirst: false });

    await replacePage(payload, seed, 'about').catch(() => undefined);

    expect(deleteUpload).toHaveBeenCalledWith({ collection: 'media', id: UPLOAD_ID });
  });

  it('still fails with the save failure when the cleanup fails too', async () => {
    const { payload } = failingPayload(
      { writesFirst: false },
      vi.fn().mockRejectedValue(new Error('lock timeout'))
    );

    await expect(replacePage(payload, seed, 'about')).rejects.toBe(saveFailure);
  });

  /** The Page now shows the picture, and deleting it would leave a hole. */
  it('keeps the picture when the Page was written before the failure', async () => {
    const { deleteUpload, payload } = failingPayload({ writesFirst: true });

    await replacePage(payload, seed, 'about').catch(() => undefined);

    expect(deleteUpload).not.toHaveBeenCalled();
  });
});
