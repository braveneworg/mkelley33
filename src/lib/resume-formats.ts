/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * The two files the Resume is offered as (see `CONTEXT.md`): a PDF and a
 * Word file. Each has a slot of its own in Site settings and a permanent
 * address of its own, and either slot may be empty.
 *
 * Everything that has to agree about a format reads it from here: the
 * uploads collection (what it accepts), Site settings (what each slot
 * takes), and the two routes (what each serves).
 */

import { RESUME_DOCX_PATH, RESUME_PATH } from '@/lib/site-config';
import type { SiteSettingsContent } from '@/lib/site-settings-content';

export const PDF_MIME_TYPE = 'application/pdf';

export const DOCX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export interface ResumeFormat {
  /** What the file is served as. Its slot in Site settings takes no other kind. */
  readonly contentType: string;
  /**
   * `inline` lets the browser show the file in a tab. One it cannot show is
   * handed over as an `attachment`, so following the address downloads it.
   */
  readonly disposition: 'attachment' | 'inline';
  /** The permanent address the file is served at. */
  readonly path: string;
  /** Where storage serves the current upload, or null while the slot is empty. */
  readonly uploadUrl: (settings: SiteSettingsContent) => null | string;
}

export const RESUME_PDF: ResumeFormat = {
  contentType: PDF_MIME_TYPE,
  disposition: 'inline',
  path: RESUME_PATH,
  uploadUrl: ({ resumeUrl }) => resumeUrl,
};

export const RESUME_DOCX: ResumeFormat = {
  contentType: DOCX_MIME_TYPE,
  disposition: 'attachment',
  path: RESUME_DOCX_PATH,
  uploadUrl: ({ resumeDocxUrl }) => resumeDocxUrl,
};
