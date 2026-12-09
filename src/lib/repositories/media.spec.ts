/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import { readMediaFile } from '@/lib/repositories/media';
import { readUpload } from '@/lib/seed/read-upload';
import type { Media } from '@/payload-types';

const mediaConfig = { slug: 'media' };
const payload = { collections: { media: { config: mediaConfig } } };

vi.mock('payload', () => ({ getPayload: vi.fn(async () => payload) }));
vi.mock('@payload-config', () => ({ default: {} }));
vi.mock('@/lib/seed/read-upload', () => ({ readUpload: vi.fn() }));

const picture = { alt: 'the owner', filename: 'headshot.webp', id: 'media-1' } as Media;

describe('readMediaFile', () => {
  it('hands back the bytes of the file behind a picture', async () => {
    vi.mocked(readUpload).mockResolvedValue(Buffer.from('the file'));

    expect((await readMediaFile(picture)).toString()).toBe('the file');
  });

  /** Wherever this environment keeps uploads: storage on the live site, a disk elsewhere. */
  it('reads it as an upload of the Media library', async () => {
    vi.mocked(readUpload).mockResolvedValue(Buffer.from('the file'));

    await readMediaFile(picture);

    expect(readUpload).toHaveBeenCalledWith(payload, mediaConfig, picture);
  });

  /** Owner content: a file that cannot be read is a failure, never a gap. */
  it('does not hide a file that could not be read', async () => {
    vi.mocked(readUpload).mockRejectedValue(new Error('Storage answered 500'));

    await expect(readMediaFile(picture)).rejects.toThrow('Storage answered 500');
  });
});
