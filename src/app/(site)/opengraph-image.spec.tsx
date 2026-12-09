/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import Image, { alt, contentType, size } from '@/app/(site)/opengraph-image';
import {
  OPEN_GRAPH_BACKGROUND,
  OPEN_GRAPH_PORTRAIT_CENTRE,
  OPEN_GRAPH_PORTRAIT_SIZE,
} from '@/lib/open-graph';
import { loadPage } from '@/lib/pages/load-page';
import { readMediaFile } from '@/lib/repositories/media';
import type { Media, Page } from '@/payload-types';
import { makeSiteSettings } from '@/test/make-site-settings';
import { flatWebp, pixelAt } from '@/test/pixel-at';
import { readPng } from '@/test/read-png';

vi.mock('@/lib/repositories/site-settings', () => ({
  getSiteSettings: vi.fn(async () => makeSiteSettings()),
}));
vi.mock('@/lib/pages/load-page', () => ({ loadPage: vi.fn() }));
vi.mock('@/lib/repositories/media', () => ({ readMediaFile: vi.fn() }));
// `next/og` is a wrapper that imports this renderer when it is first used,
// and Vitest's VM cannot follow that import. The route is handed the
// renderer itself, so what is drawn here is what the site draws.
vi.mock('next/og', () => import('next/dist/compiled/@vercel/og/index.node.js'));

/** No colour of the card's own, so wherever it shows, the portrait is. */
const RED = '#ff0000';

const headshot = { alt: 'the owner', filename: 'headshot.webp', id: 'media-1' } as Media;

const home = (blocks: Page['blocks']): Page =>
  ({ _status: 'published', blocks, id: 'page-home', slug: 'home', title: 'home' }) as Page;

const homeWithPortrait = (): Page =>
  home([
    { blockType: 'terminal', picture: headshot, pictureStyle: 'roundPortrait' },
  ] as Page['blocks']);

const draw = async (): Promise<Buffer> => Buffer.from(await (await Image()).arrayBuffer());

/** The corner of the square the portrait is drawn in, which a circle leaves empty. */
const CORNER = {
  x: OPEN_GRAPH_PORTRAIT_CENTRE.x - OPEN_GRAPH_PORTRAIT_SIZE / 2 + 4,
  y: OPEN_GRAPH_PORTRAIT_CENTRE.y - OPEN_GRAPH_PORTRAIT_SIZE / 2 + 4,
};

beforeEach(async () => {
  vi.mocked(loadPage).mockResolvedValue(homeWithPortrait());
  vi.mocked(readMediaFile).mockResolvedValue(
    await flatWebp({ colour: RED, height: 80, width: 80 })
  );
});

describe("the site's picture for a shared link", () => {
  it('is drawn at the size a large card takes', async () => {
    expect(readPng(await draw())).toEqual({ height: 630, isPng: true, width: 1200 });
  });

  it("shows the owner's portrait beside the text", async () => {
    expect(await pixelAt(await draw(), OPEN_GRAPH_PORTRAIT_CENTRE)).toBe(RED);
  });

  it('shows the portrait round, as the site does', async () => {
    expect(await pixelAt(await draw(), CORNER)).toBe(OPEN_GRAPH_BACKGROUND);
  });

  it('takes the portrait from the home Page', async () => {
    await draw();

    expect(loadPage).toHaveBeenCalledWith('home');
  });

  it("reads the portrait's own file", async () => {
    await draw();

    expect(readMediaFile).toHaveBeenCalledWith(headshot);
  });

  /** The owner may take the portrait off the home Page; the card is then words alone. */
  it('is drawn without a portrait when the home Page shows none', async () => {
    vi.mocked(loadPage).mockResolvedValue(home([]));

    expect(await pixelAt(await draw(), OPEN_GRAPH_PORTRAIT_CENTRE)).toBe(OPEN_GRAPH_BACKGROUND);
  });

  it('reads no file when the home Page shows no portrait', async () => {
    vi.mocked(loadPage).mockResolvedValue(home([]));

    await draw();

    expect(readMediaFile).not.toHaveBeenCalled();
  });

  /** A portrait the Page shows and storage cannot hand over is a fault, not a gap. */
  it('is not drawn when the portrait cannot be read', async () => {
    vi.mocked(readMediaFile).mockRejectedValue(new Error('Storage answered 500'));

    await expect(Image()).rejects.toThrow('Storage answered 500');
  });

  it('tells a scraper its size, its type and what it shows', () => {
    expect({ alt, contentType, size }).toEqual({
      alt: 'mkelley33 — full-stack AI forward deployed engineer',
      contentType: 'image/png',
      size: { height: 630, width: 1200 },
    });
  });
});
