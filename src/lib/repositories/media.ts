/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { getPayload } from 'payload';

import config from '@payload-config';

import { readUpload } from '@/lib/seed/read-upload';
import type { Media } from '@/payload-types';

/**
 * The bytes of the file behind a picture in the Media library, read from
 * wherever this environment keeps uploads: storage on the live site, this
 * machine's disk elsewhere. Not fetched from the picture's address — a
 * build has no server to ask.
 *
 * Nothing is caught (docs/adr/0001): a picture the site shows and storage
 * cannot hand over fails whatever asked for it.
 */
export const readMediaFile = async (media: Media): Promise<Buffer> => {
  const payload = await getPayload({ config });
  return readUpload(payload, payload.collections.media.config, media);
};
