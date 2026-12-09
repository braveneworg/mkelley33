/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Media, Page } from '@/payload-types';

/**
 * The owner's portrait, as a Page shows it: the picture of the first
 * Terminal Block the owner set to "Round portrait". There is no field that
 * says "this is me" — that choice of style is the owner saying so, and it
 * is the one the site itself draws as a face.
 *
 * `null` when the Page shows none: no such Block, one with no picture, or
 * an upload that could not be resolved (an id where a document belongs).
 * A picture shown as uploaded is not a portrait; it may be of anything.
 */
export const findPortrait = (page: null | Page): Media | null => {
  const [portrait] = (page?.blocks ?? []).flatMap((block) =>
    block.blockType === 'terminal' &&
    block.pictureStyle === 'roundPortrait' &&
    typeof block.picture === 'object' &&
    block.picture !== null
      ? [block.picture]
      : []
  );
  return portrait ?? null;
};
