/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import sharp from 'sharp';

import { OPEN_GRAPH_PORTRAIT_SIZE } from '@/lib/open-graph';
import { portraitForCard } from '@/lib/open-graph-portrait';
import { flatWebp, pixelAt } from '@/test/pixel-at';

const RED = '#ff0000';
const BLUE = '#0000ff';
const DATA_URI = /^data:image\/png;base64,/;

/** The picture inside the address `portraitForCard` hands back. */
const decode = (address: string): Buffer => Buffer.from(address.replace(DATA_URI, ''), 'base64');

describe('a portrait made ready for the card', () => {
  /** The renderer is handed the picture itself, so it has nothing to fetch. */
  it('is an address that holds the picture', async () => {
    const upload = await flatWebp({ colour: RED, height: 40, width: 40 });

    expect(await portraitForCard(upload)).toMatch(DATA_URI);
  });

  /** Uploads are WebP, which the renderer is not known to read. */
  it('is a PNG, whatever was uploaded', async () => {
    const upload = await flatWebp({ colour: RED, height: 40, width: 40 });

    expect((await sharp(decode(await portraitForCard(upload))).metadata()).format).toBe('png');
  });

  it('is a square twice as wide as it is drawn, for a sharp edge', async () => {
    const upload = await flatWebp({ colour: RED, height: 40, width: 40 });
    const { height, width } = await sharp(decode(await portraitForCard(upload))).metadata();

    expect({ height, width }).toEqual({
      height: OPEN_GRAPH_PORTRAIT_SIZE * 2,
      width: OPEN_GRAPH_PORTRAIT_SIZE * 2,
    });
  });

  /**
   * As the site shows it: the middle of the picture, nothing squeezed and
   * nothing padded. The upload here is ten times as wide as it is high,
   * blue but for a red square in its middle.
   */
  it('is the middle of a picture that is not square', async () => {
    const upload = await sharp({
      create: { background: BLUE, channels: 3, height: 40, width: 400 },
    })
      .composite([
        {
          input: { create: { background: RED, channels: 3, height: 40, width: 40 } },
          left: 180,
          top: 0,
        },
      ])
      .webp({ lossless: true })
      .toBuffer();
    const portrait = decode(await portraitForCard(upload));
    const quarter = OPEN_GRAPH_PORTRAIT_SIZE / 2;

    expect(await pixelAt(portrait, { x: quarter, y: quarter })).toBe(RED);
  });
});
