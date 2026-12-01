/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { BUTTON_LINK_CLASSES } from '@/components/ui/button-link';
import { trackEvent } from '@/lib/analytics';

interface CvDownloadLinkProps {
  /** Where the Resume is served as a Word file. Left out, that button is not shown. */
  resumeDocx?: string;
  /** Where the Resume is served as a PDF. Left out, that button is not shown. */
  resumePdf?: string;
}

interface DownloadButtonProps {
  format: 'docx' | 'pdf';
  href: string;
  label: string;
}

const DownloadButton = ({ format, href, label }: DownloadButtonProps) => (
  <a
    className={BUTTON_LINK_CLASSES}
    download
    href={href}
    onClick={() => trackEvent('cv_download', { format })}
  >
    {label}
  </a>
);

/**
 * The buttons that download the Resume, one for each format it is given.
 * With neither there is nothing to download, and nothing is rendered.
 */
export const CvDownloadLink = ({ resumeDocx, resumePdf }: CvDownloadLinkProps) => {
  if (!resumePdf && !resumeDocx) {
    return null;
  }
  return (
    <div className="mt-5 flex flex-wrap gap-3 print:hidden">
      {resumePdf ? <DownloadButton format="pdf" href={resumePdf} label="Download (PDF) ↓" /> : null}
      {resumeDocx ? (
        <DownloadButton format="docx" href={resumeDocx} label="Download (DOCX) ↓" />
      ) : null}
    </div>
  );
};
