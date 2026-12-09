/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import sharp from 'sharp';

import { OPEN_GRAPH_PORTRAIT_SIZE } from '@/lib/open-graph';

/** Twice the size it is drawn at, so the circle's edge is cut from more than it shows. */
const DENSITY = 2;

/**
 * The owner's portrait as the site's picture takes it: a square PNG, as an
 * address that holds the picture itself, so the renderer fetches nothing.
 *
 * Uploads are WebP, which the renderer is not known to read, and far
 * larger than the card needs. The square is the middle of the upload, as
 * `object-cover` gives the site's own round portrait.
 *
 * Apart from `open-graph.ts` so that a page, or a spec that only wants the
 * card's measurements, does not load sharp.
 */
export const portraitForCard = async (upload: Buffer): Promise<string> => {
  const side = OPEN_GRAPH_PORTRAIT_SIZE * DENSITY;
  const png = await sharp(upload).resize(side, side, { fit: 'cover' }).png().toBuffer();
  return `data:image/png;base64,${png.toString('base64')}`;
};
