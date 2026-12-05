/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { expect, test } from '@playwright/test';

import { E2E_POST_ADDRESS, E2E_POST_LINK } from '@/lib/e2e/post-seed';

import { seedDecidedConsent } from './consent-helpers';

/**
 * Where the arrow after a link lands is the browser's doing: a unit spec
 * lays nothing out, so it can say the arrow is there and not that it stayed
 * beside the word it follows. Only a built page in a browser can.
 */

/** A wrap fault shows only where a line happens to end, so several widths. */
const PHONE_WIDTHS = [320, 360, 390, 414];
const PHONE_HEIGHT = 780;

test.beforeEach(async ({ page }) => {
  await seedDecidedConsent(page);
});

test('a link in a post that leaves the site shows an arrow and opens a new tab', async ({
  page,
}) => {
  await page.goto('/blog/e2e-post');

  const link = page.locator(`a[href="${E2E_POST_LINK}"]`);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(link.getByText('↗')).toBeVisible();
});

for (const width of PHONE_WIDTHS) {
  test(`at ${width}px the arrow stays beside the last word of its link`, async ({ page }) => {
    await page.setViewportSize({ height: PHONE_HEIGHT, width });
    await page.goto('/blog/e2e-post');

    for (const href of [E2E_POST_LINK, E2E_POST_ADDRESS]) {
      const link = page.locator(`a[href="${href}"]`);
      await expect(link).toBeVisible();

      // How far the arrow's top is from the top of the link's last letter,
      // in lines: next to nothing beside it, a whole line when it wrapped.
      const linesApart = await link.evaluate((anchor) => {
        const letters = anchor.firstChild;
        const arrow = anchor.querySelector('.inline-block');
        if (!(letters instanceof Text) || arrow === null) {
          throw new Error('the link has no words or no arrow');
        }
        const last = document.createRange();
        last.setStart(letters, letters.length - 1);
        last.setEnd(letters, letters.length);
        const letter = last.getBoundingClientRect();
        return Math.abs(arrow.getBoundingClientRect().top - letter.top) / letter.height;
      });
      expect(linesApart).toBeLessThan(0.5);
    }
  });

  test(`at ${width}px an address in a post wraps instead of widening the page`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: PHONE_HEIGHT, width });
    await page.goto('/blog/e2e-post');
    await expect(page.locator(`a[href="${E2E_POST_ADDRESS}"]`)).toBeVisible();

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}
