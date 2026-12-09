/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { expect, type Page, test } from '@playwright/test';

import { E2E_OWNER } from '@/lib/e2e/harness-config';
import { E2E_POST_CODE } from '@/lib/e2e/post-seed';

const SIGN_IN_REFUSED = /security check failed/i;

/** The harness's code block as the admin is handed it: its tab as spaces. */
const E2E_POST_CODE_AS_SPACES = E2E_POST_CODE.replace('\t', '    ');

/** The line of that block the editor's own indenting is tried under. */
const AFTER = "    const nobody = 'hello';";

// The Payload admin is where `next`, `payload` and the generated import map
// meet, and nothing else in the suite loads it. Both production admin
// outages on record answered HTTP 200 with a tree that never rendered
// (docs/lessons/deploy/env-gated-plugin-stale-import-map.md), so a status
// check proves nothing — the form has to actually be on the page.
test('payload admin renders its entry form', async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', (error) => pageErrors.push(error));

  await page.goto('/admin');

  // The harness seeds one account, so the admin opens on its sign-in screen.
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByLabel(/email/i)).toBeVisible();
  expect(pageErrors).toEqual([]);
});

/** Signs in the way the owner does: through the screen, past the security check. */
const signIn = async (page: Page): Promise<void> => {
  await page.goto('/admin/login');
  await page.getByLabel(/email/i).fill(E2E_OWNER.email);
  await page.getByLabel(/password/i).fill(E2E_OWNER.password);
  // The Turnstile test key solves itself; the button opens when it has.
  const button = page.getByRole('button', { name: 'Login' });
  await expect(button).toBeEnabled({ timeout: 20_000 });

  await button.click();

  await expect(page).toHaveURL(/\/admin$/, { timeout: 15_000 });
};

// The sign-in screen is this repo's, not Payload's: it carries the Turnstile
// challenge inside Payload's form. This is the only test that shows the
// token leaving the browser in the shape the server reads.
test('signs the owner in once the security check is passed', async ({ context, page }) => {
  await signIn(page);

  const cookies = await context.cookies();
  expect(cookies.map(({ name }) => name)).toContain('payload-token');
});

// A post's excerpt has an editor of its own, with fewer buttons than the
// post's. An editor whose parts the import map lacks renders nothing, so
// the excerpt has to be in it, with the bold the harness's post gives it.
test("opens a post's excerpt in its editor", async ({ page }) => {
  await signIn(page);
  await page.goto('/admin/collections/posts');
  await page.getByRole('link', { name: 'E2E Post' }).click();

  const excerpt = page
    .locator('.rich-text-lexical')
    .filter({ has: page.getByText('Excerpt', { exact: true }) })
    .locator('[contenteditable="true"]');
  await expect(excerpt).toHaveText('A deterministic post for the E2E suite.');
  await expect(excerpt.locator('strong')).toHaveText('deterministic');
});

// A code block's editor is Payload's, with this repo's settings for how it
// indents (`CodeBlock`). Only the editor itself shows that the settings
// reached it: under Payload's own, a line begun under one four spaces in
// starts with a tab, which the site draws half as wide as the editor does.
test('begins a new line of code with spaces, level with the line above', async ({ page }) => {
  await signIn(page);
  await page.goto('/admin/collections/posts');
  await page.getByRole('link', { name: 'E2E Post' }).click();

  // The line four spaces in. The block's own tab was read as spaces on the
  // way here, so the editor holds none to begin with.
  const line = page.locator('.monaco-editor .view-line', { hasText: 'const nobody' });
  await line.click({ timeout: 30_000 });
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('nobody;');

  const typed = await page.evaluate(() => {
    const { monaco } = globalThis as unknown as {
      monaco: { editor: { getModels: () => { getValue: () => string }[] } };
    };
    return monaco.editor.getModels().map((model) => model.getValue());
  });
  expect(typed).toEqual([E2E_POST_CODE_AS_SPACES.replace(AFTER, `${AFTER}\n    nobody;`)]);
});

// The right email and the right password, sent the way a script would send
// them: straight to the endpoint, with no challenge passed.
test('refuses the right password sent without the security check', async ({ request }) => {
  const response = await request.post('/api/users/login', { data: E2E_OWNER });

  expect(response.status()).toBe(403);
  expect(JSON.stringify(await response.json())).toMatch(SIGN_IN_REFUSED);
  expect(response.headers()['set-cookie']).toBeUndefined();
});

test('refuses a sign-in over GraphQL, which has nowhere to carry the check', async ({
  request,
}) => {
  const response = await request.post('/api/graphql', {
    data: {
      query:
        'mutation ($email: String!, $password: String) { loginUser(email: $email, password: $password) { token } }',
      variables: E2E_OWNER,
    },
  });
  const reply = JSON.stringify(await response.json());

  expect(reply).toMatch(SIGN_IN_REFUSED);
  expect(reply).not.toContain('"token"');
  expect(response.headers()['set-cookie']).toBeUndefined();
});
