/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import Image, { alt, contentType, size } from '@/app/(site)/opengraph-image';
import { makeSiteSettings } from '@/test/make-site-settings';
import { readPng } from '@/test/read-png';

vi.mock('@/lib/repositories/site-settings', () => ({
  getSiteSettings: vi.fn(async () => makeSiteSettings()),
}));
// `next/og` is a wrapper that imports this renderer when it is first used,
// and Vitest's VM cannot follow that import. The route is handed the
// renderer itself, so what is drawn here is what the site draws.
vi.mock('next/og', () => import('next/dist/compiled/@vercel/og/index.node.js'));

describe("the site's picture for a shared link", () => {
  it('is drawn at the size a large card takes', async () => {
    const response = await Image();

    expect(readPng(Buffer.from(await response.arrayBuffer()))).toEqual({
      height: 630,
      isPng: true,
      width: 1200,
    });
  });

  it('tells a scraper its size, its type and what it shows', () => {
    expect({ alt, contentType, size }).toEqual({
      alt: 'mkelley33 — full-stack AI forward deployed engineer',
      contentType: 'image/png',
      size: { height: 630, width: 1200 },
    });
  });
});
