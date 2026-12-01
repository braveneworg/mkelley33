/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { RESUME_DOCX } from '@/lib/resume-formats';
import { serveResume } from '@/lib/serve-resume';

/**
 * The Resume's permanent address as a Word file: whatever the owner last
 * uploaded to that slot in Site settings, and 404 while it is empty. See
 * `serveResume`.
 */
export function GET(request: Request): Promise<Response> {
  return serveResume(request, RESUME_DOCX);
}
