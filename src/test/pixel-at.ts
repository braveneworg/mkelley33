/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import sharp from 'sharp';

const HEX = 16;
const CHANNELS = 3;

/** The colour of one pixel of a picture, as `#rrggbb`. */
export const pixelAt = async (
  picture: Buffer,
  { x, y }: { x: number; y: number }
): Promise<string> => {
  const pixel = await sharp(picture)
    .extract({ height: 1, left: x, top: y, width: 1 })
    .removeAlpha()
    .raw()
    .toBuffer();
  return `#${[...pixel.subarray(0, CHANNELS)]
    .map((channel) => channel.toString(HEX).padStart(2, '0'))
    .join('')}`;
};

/** A picture of one flat colour, in the format the owner's uploads are in. */
export const flatWebp = async ({
  colour,
  height,
  width,
}: {
  colour: string;
  height: number;
  width: number;
}): Promise<Buffer> =>
  sharp({ create: { background: colour, channels: 3, height, width } })
    .webp({ lossless: true })
    .toBuffer();
