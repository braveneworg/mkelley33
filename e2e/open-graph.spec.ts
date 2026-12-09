/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';

import { E2E_POST_PUBLISHED_AT, E2E_POST_SLUG, E2E_POST_TITLE } from '@/lib/e2e/post-seed';
import {
  OPEN_GRAPH_BACKGROUND,
  OPEN_GRAPH_IMAGE_SIZE,
  OPEN_GRAPH_PORTRAIT_CENTRE,
} from '@/lib/open-graph';
import { siteConfig } from '@/lib/site-config';

/**
 * What a shared link shows is decided by the tags in a page's `<head>` and
 * by the picture one of them points at. Only a built site can say what
 * those are: a page that declares Open Graph data replaces what the layout
 * declared, whole, and a picture drawn when it is asked for fails where a
 * unit spec never looks. Production served an error page as every post's
 * picture until 2026-12-09, with every spec green.
 */

/** The eight bytes every PNG opens with; an error page would not. */
const PNG_SIGNATURE = '89504e470d0a1a0a';

/** Where a PNG states its width and its height, four bytes each. */
const PNG_WIDTH_OFFSET = 16;
const PNG_HEIGHT_OFFSET = 20;

/** A tag is read from the head alone: that is as far as a scraper looks. */
const tag = (page: Page, property: string): Locator =>
  page.locator(`head meta[property="${property}"]`);

/**
 * Asks this server for the picture a page names. The tag gives the address
 * on the live domain, which is the one a scraper would be handed.
 */
const fetchPicture = async (
  page: Page,
  request: APIRequestContext
): Promise<{ body: Buffer; contentType: string | undefined; status: number }> => {
  const address = new URL((await tag(page, 'og:image').getAttribute('content')) ?? '');
  expect(address.origin).toBe(siteConfig.url);

  const response = await request.get(`${address.pathname}${address.search}`);
  return {
    body: await response.body(),
    contentType: response.headers()['content-type'],
    status: response.status(),
  };
};

const expectPicture = ({
  body,
  contentType,
  status,
}: {
  body: Buffer;
  contentType: string | undefined;
  status: number;
}): void => {
  expect(status).toBe(200);
  expect(contentType).toBe('image/png');
  expect(body.subarray(0, 8).toString('hex')).toBe(PNG_SIGNATURE);
  expect(body.readUInt32BE(PNG_WIDTH_OFFSET)).toBe(OPEN_GRAPH_IMAGE_SIZE.width);
  expect(body.readUInt32BE(PNG_HEIGHT_OFFSET)).toBe(OPEN_GRAPH_IMAGE_SIZE.height);
};

test('the home page says it is a website, at the address of the site', async ({ page }) => {
  await page.goto('/');

  await expect(tag(page, 'og:type')).toHaveAttribute('content', 'website');
  // Not /index, which is what the root route calls itself.
  await expect(tag(page, 'og:url')).toHaveAttribute('content', siteConfig.url);
  await expect(tag(page, 'og:site_name')).toHaveAttribute('content', 'Michaux Kelley');
  await expect(tag(page, 'og:locale')).toHaveAttribute('content', 'en_US');
});

test("the home page's picture is one a scraper can fetch", async ({ page, request }) => {
  await page.goto('/');

  expectPicture(await fetchPicture(page, request));
});

/**
 * The portrait is an upload: the Seed puts it on the home Page, and the
 * build has to find it there and read its file from wherever uploads are
 * kept. If any of that comes up empty the picture is still a picture, of
 * words alone, so the only way to know is to look where the portrait goes.
 */
test("the site's picture shows the portrait from the home Page", async ({ page }) => {
  await page.goto('/');
  const address = new URL((await tag(page, 'og:image').getAttribute('content')) ?? '');

  // A browser shows a picture it is sent to as a page holding that picture.
  await page.goto(`${address.pathname}${address.search}`);
  const colour = await page.evaluate(({ x, y }) => {
    const picture = document.querySelector('img');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (picture === null || context === null) {
      return 'no picture';
    }
    canvas.width = picture.naturalWidth;
    canvas.height = picture.naturalHeight;
    context.drawImage(picture, 0, 0);
    const [red = 0, green = 0, blue = 0] = context.getImageData(x, y, 1, 1).data;
    return `#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
  }, OPEN_GRAPH_PORTRAIT_CENTRE);

  expect(colour).toMatch(/^#[0-9a-f]{6}$/);
  expect(colour).not.toBe(OPEN_GRAPH_BACKGROUND);
});

for (const path of ['/blog', '/cv']) {
  test(`${path} gives its own address and the site's picture`, async ({ page, request }) => {
    await page.goto(path);

    await expect(tag(page, 'og:type')).toHaveAttribute('content', 'website');
    await expect(tag(page, 'og:url')).toHaveAttribute('content', `${siteConfig.url}${path}`);
    await expect(tag(page, 'og:site_name')).toHaveAttribute('content', 'Michaux Kelley');
    expectPicture(await fetchPicture(page, request));
  });
}

test('a post says it is an article, with the day it was published', async ({ page }) => {
  await page.goto(`/blog/${E2E_POST_SLUG}`);

  await expect(tag(page, 'og:type')).toHaveAttribute('content', 'article');
  await expect(tag(page, 'og:url')).toHaveAttribute(
    'content',
    `${siteConfig.url}/blog/${E2E_POST_SLUG}`
  );
  // The site's name has a tag of its own, so the title is the post's alone.
  await expect(tag(page, 'og:title')).toHaveAttribute('content', E2E_POST_TITLE);
  await expect(tag(page, 'og:site_name')).toHaveAttribute('content', 'Michaux Kelley');
  await expect(tag(page, 'article:published_time')).toHaveAttribute(
    'content',
    E2E_POST_PUBLISHED_AT
  );
});

test("a post's picture is one a scraper can fetch", async ({ page, request }) => {
  await page.goto(`/blog/${E2E_POST_SLUG}`);

  expectPicture(await fetchPicture(page, request));
});
