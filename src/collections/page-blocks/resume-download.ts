/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Block } from 'payload';

/**
 * The buttons that download the Resume, one for each format Site settings
 * hold: a PDF, a Word file, or both. It has nothing to type: the files are
 * the ones in Site settings, and with neither there no button is shown.
 */
export const ResumeDownloadBlock: Block = {
  slug: 'resumeDownload',
  fields: [],
  interfaceName: 'ResumeDownloadBlock',
  labels: { plural: 'Resume downloads', singular: 'Resume download' },
};
