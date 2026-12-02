/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import { makeSiteSettings } from '@/test/make-site-settings';

import { GET } from './route';

const getSiteSettings = vi.fn();

vi.mock('@/lib/repositories/site-settings', () => ({
  getSiteSettings: () => getSiteSettings(),
}));

const fetchMock = vi.fn();

const request = new Request('https://mkelley33.com/michaux-kelley-resume.docx');

beforeEach(() => {
  getSiteSettings.mockReset();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GET /michaux-kelley-resume.docx', () => {
  describe('with a Word file uploaded', () => {
    beforeEach(() => {
      getSiteSettings.mockResolvedValue(
        makeSiteSettings({
          resumeDocxUrl: '/api/resume-files/file/resume-v2.docx',
          resumeUrl: '/api/resume-files/file/resume-v2.pdf',
        })
      );
      fetchMock.mockResolvedValue(new Response('word file bytes', { status: 200 }));
    });

    it('serves the current upload', async () => {
      const response = await GET(request);

      await expect(response.text()).resolves.toBe('word file bytes');
    });

    /** Both files sit in the same Site settings; this address is the Word file's alone. */
    it('fetches the Word file, not the PDF', async () => {
      await GET(request);

      expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
        'https://mkelley33.com/api/resume-files/file/resume-v2.docx'
      );
    });

    it('serves it as a Word file', async () => {
      const response = await GET(request);

      expect(response.headers.get('Content-Type')).toBe(
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
    });

    /**
     * A browser cannot show a Word file, so it is handed over as a download,
     * under the permanent name whatever the upload was called.
     */
    it('names the download after the permanent address', async () => {
      const response = await GET(request);

      expect(response.headers.get('Content-Disposition')).toBe(
        'attachment; filename="michaux-kelley-resume.docx"'
      );
    });

    it('answers 200', async () => {
      const response = await GET(request);

      expect(response.status).toBe(200);
    });
  });

  /** A PDF in the other slot does not stand in for the Word file. */
  it('answers 404 when no Word file is uploaded', async () => {
    getSiteSettings.mockResolvedValue(makeSiteSettings({ resumeDocxUrl: null }));

    const response = await GET(request);

    expect(response.status).toBe(404);
  });

  it('does not reach for storage when no Word file is uploaded', async () => {
    getSiteSettings.mockResolvedValue(makeSiteSettings({ resumeDocxUrl: null }));

    await GET(request);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers 503 when the Site settings cannot be read', async () => {
    getSiteSettings.mockRejectedValue(new Error('ECONNREFUSED'));

    const response = await GET(request);

    expect(response.status).toBe(503);
  });

  it('answers 502 when storage does not return the file', async () => {
    getSiteSettings.mockResolvedValue(makeSiteSettings());
    fetchMock.mockResolvedValue(new Response('gone', { status: 404 }));

    const response = await GET(request);

    expect(response.status).toBe(502);
  });
});
