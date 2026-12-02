/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * What stays in code about the site. The owner's identity and links are Site
 * settings and live in the database (docs/adr/0001) — read them with
 * `getSiteSettings` from `@/lib/repositories/site-settings`. The domain is
 * here because changing it is a deploy, not an edit.
 */
export interface SiteConfig {
  handle: string;
  url: string;
}

export const siteConfig: SiteConfig = {
  handle: 'mkelley33',
  url: 'https://mkelley33.com',
};

/**
 * The Resume's permanent address as a PDF. The file behind it is whatever the
 * owner last uploaded in Site settings; the address itself never changes, so
 * links to it from elsewhere keep working.
 */
export const RESUME_PATH = '/michaux-kelley-resume.pdf';

/** The same Resume as a Word file, at a permanent address of its own. */
export const RESUME_DOCX_PATH = '/michaux-kelley-resume.docx';
