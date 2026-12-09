/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { expect, test } from '@playwright/test';

import { E2E_POST_CODE, E2E_POST_CODE_INDENTS, E2E_POST_CODE_NAME } from '@/lib/e2e/post-seed';

import { seedDecidedConsent } from './consent-helpers';

/**
 * A code block's look is the stylesheet's doing — numbers drawn beside the
 * lines, colours from custom properties, the width of the column — and a unit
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

// Where a line starts is the browser's doing: a tab is as wide as the
// stylesheet says, so only laid-out text shows whether two lines stand level.
test('every line of a code block starts two columns in for each indent', async ({ page }) => {
  await page.goto('/blog/e2e-post');

  const block = page.getByRole('figure', { name: 'TypeScript' });
  await expect(block).toBeVisible();

  // How far in the first character of each line is drawn, counted in
  // characters: the face is monospaced, so its own width is one column.
  const indents = await block.locator('.line-code').evaluateAll((lines) =>
    lines.map((line) => {
      const token = [...line.querySelectorAll('span')].find(
        (span) => (span.textContent ?? '').trim() !== ''
      );
      const words = token?.firstChild;
      if (!words) {
        return -1;
      }
      const text = words.textContent ?? '';
      const start = text.length - text.trimStart().length;
      const first = document.createRange();
      first.setStart(words, start);
      first.setEnd(words, start + 1);
      const { left, width } = first.getBoundingClientRect();
      return Math.round((left - line.getBoundingClientRect().left) / width);
    })
  );
  expect(indents).toEqual(E2E_POST_CODE_INDENTS);
});

test('a code block shows the name it was given in the editor', async ({ page }) => {
  await page.goto('/blog/e2e-post');

  await expect(
    page.getByRole('figure', { name: 'TypeScript' }).getByText(E2E_POST_CODE_NAME)
  ).toBeVisible();
});

test('on a phone a long name wraps inside the caption', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/blog/e2e-post');

  const block = page.getByRole('figure', { name: 'TypeScript' });
  const name = block.getByText(E2E_POST_CODE_NAME);
  await expect(name).toBeVisible();

  const copy = block.getByRole('button', { name: 'Copy code' });
  const [nameRight, copyLeft, copyRight, pageWidth] = await Promise.all([
    name.evaluate((element) => element.getBoundingClientRect().right),
    copy.evaluate((element) => element.getBoundingClientRect().left),
    copy.evaluate((element) => element.getBoundingClientRect().right),
    page.evaluate(() => document.documentElement.scrollWidth),
  ]);
  // The name stops short of the copy button, and neither is off the screen.
  expect(nameRight).toBeLessThanOrEqual(copyLeft);
  expect(copyRight).toBeLessThanOrEqual(PHONE.width);
  expect(pageWidth).toBe(PHONE.width);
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

test("on a wide screen the block is as wide as the post's column", async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto('/blog/e2e-post');

  const block = page.getByRole('figure', { name: 'TypeScript' });
  await expect(block).toBeVisible();

  // The column is the post's `article`, less its side padding. The seeded
  // code is far narrower than that, so a block that sized itself to its
  // longest line would stop short of the column's right edge.
  const [blockEdges, columnEdges] = await Promise.all([
    block.evaluate((element) => {
      const { left, right } = element.getBoundingClientRect();
      return [Math.round(left), Math.round(right)];
    }),
    block.evaluate((element) => {
      const column = element.closest('article');
      if (!column) {
        return [];
      }
      const { left, right } = column.getBoundingClientRect();
      const { paddingLeft, paddingRight } = getComputedStyle(column);
      return [
        Math.round(left + Number.parseFloat(paddingLeft)),
        Math.round(right - Number.parseFloat(paddingRight)),
      ];
    }),
  ]);
  expect(blockEdges).toEqual(columnEdges);
});
