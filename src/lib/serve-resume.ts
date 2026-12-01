/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { getSiteSettings } from '@/lib/repositories/site-settings';
import type { ResumeFormat } from '@/lib/resume-formats';

const NOT_UPLOADED = 404;
const STORAGE_FAILED = 502;
const SETTINGS_UNAVAILABLE = 503;

/** Five minutes, the same window the pages revalidate on. */
const CACHE_CONTROL = 'public, max-age=300';

/**
 * Answers a request for the Resume in one format, at that format's permanent
 * address. It serves whatever the owner last uploaded to the format's slot
 * in Site settings, so a link to the address from anywhere keeps working
 * when the file is replaced. With the slot empty there is nothing here: 404,
 * whatever the other slot holds.
 *
 * The upload's own address belongs to storage and changes with every upload,
 * so the file is fetched from there and passed through rather than
 * redirected to.
 */
export const serveResume = async (
  request: Request,
  { contentType, disposition, path, uploadUrl }: ResumeFormat
): Promise<Response> => {
  let url: null | string;
  try {
    url = uploadUrl(await getSiteSettings());
  } catch (error) {
    // The repository does not catch (docs/adr/0001), and the routes run per
    // request, so the failure has to be answered here.
    console.error(`resume: the Site settings could not be read for ${path}:`, error);
    return new Response('The Resume is temporarily unavailable.', {
      status: SETTINGS_UNAVAILABLE,
    });
  }
  if (url === null) {
    return new Response('No Resume is available.', { status: NOT_UPLOADED });
  }

  try {
    // Relative when Payload serves the file itself, absolute when storage does.
    const upload = await fetch(new URL(url, request.url));
    if (!upload.ok) {
      console.error(`resume: storage answered ${upload.status} for the upload behind ${path}`);
      return new Response('The Resume could not be loaded.', { status: STORAGE_FAILED });
    }
    return new Response(upload.body, {
      headers: {
        'Cache-Control': CACHE_CONTROL,
        // The name a download gets, whatever the owner's upload was called.
        'Content-Disposition': `${disposition}; filename="${path.slice(1)}"`,
        'Content-Type': contentType,
      },
    });
  } catch (error) {
    console.error(`resume: storage could not be reached for ${path}:`, error);
    return new Response('The Resume could not be loaded.', { status: STORAGE_FAILED });
  }
};
