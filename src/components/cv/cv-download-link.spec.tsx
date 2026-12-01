/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CvDownloadLink } from '@/components/cv/cv-download-link';
import { trackEvent } from '@/lib/analytics';

vi.mock('@/lib/analytics', () => ({ trackEvent: vi.fn() }));

const PDF = '/michaux-kelley-resume.pdf';
const DOCX = '/michaux-kelley-resume.docx';

const pdfLink = () => screen.queryByRole('link', { name: /download \(pdf\)/i });
const wordLink = () => screen.queryByRole('link', { name: /download \(docx\)/i });

beforeEach(() => {
  vi.mocked(trackEvent).mockClear();
});

describe('CvDownloadLink', () => {
  it('renders a download link to the pdf', () => {
    render(<CvDownloadLink resumeDocx={DOCX} resumePdf={PDF} />);

    expect(pdfLink()).toHaveAttribute('href', PDF);
  });

  it('renders a download link to the Word file', () => {
    render(<CvDownloadLink resumeDocx={DOCX} resumePdf={PDF} />);

    expect(wordLink()).toHaveAttribute('href', DOCX);
  });

  it.each([
    ['pdf', pdfLink],
    ['Word file', wordLink],
  ])('asks the browser to download the %s', (_format, link) => {
    render(<CvDownloadLink resumeDocx={DOCX} resumePdf={PDF} />);

    expect(link()).toHaveAttribute('download');
  });

  /**
   * The owner's shorter label is what is shown. Read out of context — a
   * screen reader's list of links — "Download (PDF)" does not say what is
   * downloaded, so the name a screen reader hears says it is the Resume.
   */
  it.each([
    ['pdf', 'Resume: Download (PDF) ↓'],
    ['Word file', 'Resume: Download (DOCX) ↓'],
  ])('names the %s link as the Resume for a screen reader', (_format, name) => {
    render(<CvDownloadLink resumeDocx={DOCX} resumePdf={PDF} />);

    expect(screen.getByRole('link', { name })).toBeInTheDocument();
  });

  /** The added word is for screen readers alone: sighted visitors see the short label. */
  it('keeps the word "Resume" out of what is shown', () => {
    render(<CvDownloadLink resumeDocx={DOCX} resumePdf={PDF} />);

    expect(screen.getAllByText('Resume:').map(({ className }) => className)).toEqual([
      'sr-only',
      'sr-only',
    ]);
  });

  /**
   * Someone using voice control says the words they can see. The name must
   * still hold the shown label whole, or "click Download PDF" finds nothing.
   */
  it.each([
    ['pdf', pdfLink, 'Download (PDF) ↓'],
    ['Word file', wordLink, 'Download (DOCX) ↓'],
  ])('keeps the shown %s label whole inside that name', (_format, link, shown) => {
    render(<CvDownloadLink resumeDocx={DOCX} resumePdf={PDF} />);

    expect(link()).toHaveAccessibleName(expect.stringContaining(shown));
  });

  it('renders no Word link when there is no Word file', () => {
    render(<CvDownloadLink resumePdf={PDF} />);

    expect(wordLink()).not.toBeInTheDocument();
  });

  /** A link with nowhere to go would still be focusable, and would download the page. */
  it('renders no pdf link when there is no pdf', () => {
    render(<CvDownloadLink resumeDocx={DOCX} />);

    expect(pdfLink()).not.toBeInTheDocument();
  });

  it('renders nothing at all when there is neither', () => {
    const { container } = render(<CvDownloadLink />);

    expect(container).toBeEmptyDOMElement();
  });

  it('tracks a pdf download', async () => {
    const user = userEvent.setup();
    render(<CvDownloadLink resumeDocx={DOCX} resumePdf={PDF} />);

    await user.click(screen.getByRole('link', { name: /download \(pdf\)/i }));

    expect(trackEvent).toHaveBeenCalledWith('cv_download', { format: 'pdf' });
  });

  it('tracks a Word download', async () => {
    const user = userEvent.setup();
    render(<CvDownloadLink resumeDocx={DOCX} resumePdf={PDF} />);

    await user.click(screen.getByRole('link', { name: /download \(docx\)/i }));

    expect(trackEvent).toHaveBeenCalledWith('cv_download', { format: 'docx' });
  });
});
