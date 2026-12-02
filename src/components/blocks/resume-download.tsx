/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { BlockSection } from '@/components/blocks/block-section';
import { CvDownloadLink } from '@/components/cv/cv-download-link';
import { getSiteSettings } from '@/lib/repositories/site-settings';
import { RESUME_DOCX_PATH, RESUME_PATH } from '@/lib/site-config';

/**
 * The buttons that download the Resume from its permanent addresses: one for
 * each format Site settings hold, the PDF and the Word file. With neither
 * there is nothing to download, and nothing is shown.
 */
export const ResumeDownload = async () => {
  const { resumeDocxUrl, resumeUrl } = await getSiteSettings();
  if (resumeUrl === null && resumeDocxUrl === null) {
    return null;
  }
  return (
    <BlockSection>
      <CvDownloadLink
        resumeDocx={resumeDocxUrl === null ? undefined : RESUME_DOCX_PATH}
        resumePdf={resumeUrl === null ? undefined : RESUME_PATH}
      />
    </BlockSection>
  );
};
