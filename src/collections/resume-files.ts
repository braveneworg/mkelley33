/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import path from 'node:path';

import { findPublishedSiteSettings } from '@/globals/published-site-settings';
import { DOCX_MIME_TYPE, PDF_MIME_TYPE } from '@/lib/resume-formats';
import type { SiteSetting } from '@/payload-types';

import type { CollectionConfig } from 'payload';

/** A slot holds an id until Payload resolves it into the upload itself. */
const uploadId = (upload: SiteSetting['resume']): null | string | undefined =>
  typeof upload === 'object' ? upload?.id : upload;

/**
 * The uploads behind the Resume — the downloadable file of the owner's
 * professional history (see `CONTEXT.md`), as a PDF and as a Word file. Site
 * settings point at the current one of each, and the Resume's two permanent
 * addresses serve those.
 *
 * PDF and Word only: the addresses they are served at promise one each.
 * Which kind goes in which slot is the slot's rule, in Site settings.
 */
export const ResumeFiles: CollectionConfig = {
  slug: 'resume-files',
  access: {
    // An upload is not public by being uploaded. Visitors may read exactly
    // the ones the published Site settings point at: the Resume's PDF and
    // its Word file. One attached to a draft, replaced, or never attached
    // stays with the signed-in owner.
    read: async ({ req }) => {
      if (req.user) {
        return true;
      }
      const published = await findPublishedSiteSettings(req.payload);
      const ids = [published?.resume, published?.resumeDocx]
        .map(uploadId)
        .filter((id) => typeof id === 'string' && id !== '');
      return ids.length > 0 ? { id: { in: ids } } : false;
    },
  },
  admin: { useAsTitle: 'filename' },
  fields: [],
  labels: { plural: 'Resume files', singular: 'Resume file' },
  upload: {
    mimeTypes: [PDF_MIME_TYPE, DOCX_MIME_TYPE],
    // Used whenever no blob storage is configured: the E2E harness, the
    // integration specs, and a `pnpm seed` run without the blob token.
    // `UPLOADS_DIR` gives each integration spec a directory of its own.
    staticDir: path.resolve(process.env.UPLOADS_DIR ?? '.', 'resume-files'),
  },
};
