/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { expect, test } from '@playwright/test';

import { E2E_POST_CODE } from '@/lib/e2e/post-seed';

import { seedDecidedConsent } from './consent-helpers';

/**
 * A code block's look is the stylesheet's doing — numbers drawn beside the
 * lines, colours from custom properties, a width of its own — and a unit
 * spec, which lays nothing out, cannot see any of it. Only a built page in
 * a browser can.
 */

const PHONE = { height: 780, width: 360 };
const DESKTOP = { height: 900, width: 1440 };

const LINE_COUNT = E2E_POST_CODE.split('\n').length;

test.beforeEach(async ({ page }) => {
  await seedDecidedConsent(page);
});

test('a code block names its language and numbers its lines', async ({ page }) => {
  await page.goto('/blog/e2e-post');

  const block = page.getByRole('figure', { name: 'TypeScript' });
  await expect(block).toBeVisible();

  const numbers = await block
    .locator('.line')
    .evaluateAll((lines) =>
      lines.map((line) => getComputedStyle(line, '::before').content.split('"')[1])
    );
  expect(numbers).toEqual(Array.from({ length: LINE_COUNT }, (_, index) => String(index + 1)));
});

test('a code block is coloured as its language', async ({ page }) => {
  await page.goto('/blog/e2e-post');

  const block = page.getByRole('figure', { name: 'TypeScript' });
  const colourOf = (text: string): Promise<string> =>
    block
      .locator('.line-code span', { hasText: text })
      .first()
      .evaluate((token) => getComputedStyle(token).color);

  // A keyword, a string and a comment: three colours, or the palette's
  // custom properties did not reach the page.
  const colours = await Promise.all([
    colourOf('export'),
    colourOf('hello'),
    colourOf('a good deal longer'),
  ]);
  expect(new Set(colours).size).toBe(3);
});

test('on a phone a long line scrolls inside its block, not the page', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/blog/e2e-post');

  const code = page.getByRole('figure', { name: 'TypeScript' }).locator('pre');
  await expect(code).toBeVisible();

  const [scrolls, pageWidth] = await Promise.all([
    code.evaluate((element) => element.scrollWidth > element.clientWidth),
    page.evaluate(() => document.documentElement.scrollWidth),
  ]);
  expect(scrolls).toBe(true);
  expect(pageWidth).toBe(PHONE.width);
});

test('on a wide screen the block starts where the prose does', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto('/blog/e2e-post');

  const left = (element: Element): number => Math.round(element.getBoundingClientRect().left);

  // The block's own edge, not the code's: the numbers sit inside the column
  // of text, and nothing reaches out into the margin beside it.
  const [block, prose] = await Promise.all([
    page.getByRole('figure', { name: 'TypeScript' }).evaluate(left),
    page.getByText('A deterministic post for the E2E suite.').first().evaluate(left),
  ]);
  expect(block).toBe(prose);
});
