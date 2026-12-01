/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import { validateResumeFile } from '@/globals/validate-resume-file';

const PDF = 'application/pdf';
const UPLOAD_ID = '6750f0a1b2c3d4e5f6a7b8c9';

type Options = Parameters<ReturnType<typeof validateResumeFile>>[1];

/** A save in which the uploads collection holds `matching` uploads of the slot's kind. */
const saving = (matching: number, event: Options['event'] = 'submit') => {
  const count = vi.fn().mockResolvedValue({ totalDocs: matching });
  const req = { payload: { count } };
  return { count, options: { event, req } as unknown as Options, req };
};

const validate = validateResumeFile(PDF, 'a PDF');

describe('validateResumeFile', () => {
  it('accepts an upload of the kind its slot takes', async () => {
    const { options } = saving(1);

    await expect(validate(UPLOAD_ID, options)).resolves.toBe(true);
  });

  /** One collection holds both kinds, and each address promises one. */
  it('refuses an upload of another kind, and says which kind the slot takes', async () => {
    const { options } = saving(0);

    await expect(validate(UPLOAD_ID, options)).resolves.toBe('This slot takes a PDF.');
  });

  /**
   * It reads with the owner's access. A visitor may read only the uploads
   * the published settings already point at, so a check made as a visitor
   * would refuse every upload that is about to be published — the Seed's
   * included, which saves without a signed-in user.
   */
  it('looks the upload up by id and kind, with the owner’s access', async () => {
    const { count, options, req } = saving(1);

    await validate(UPLOAD_ID, options);

    expect(count).toHaveBeenCalledWith({
      collection: 'resume-files',
      overrideAccess: true,
      req,
      where: { and: [{ id: { equals: UPLOAD_ID } }, { mimeType: { equals: PDF } }] },
    });
  });

  it('reads the id from an upload Payload has already resolved', async () => {
    const { count, options } = saving(1);

    await validate({ filename: 'resume.pdf', id: UPLOAD_ID }, options);

    expect(count).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { and: [{ id: { equals: UPLOAD_ID } }, { mimeType: { equals: PDF } }] },
      })
    );
  });

  /** Either slot may be left empty: that hides its download button. */
  it.each([null, undefined, ''])('accepts an empty slot (%s)', async (empty) => {
    const { options } = saving(0);

    await expect(validate(empty, options)).resolves.toBe(true);
  });

  it('looks nothing up for an empty slot', async () => {
    const { count, options } = saving(0);

    await validate(null, options);

    expect(count).not.toHaveBeenCalled();
  });

  /** The admin validates on every edit of the form; the lookup waits for the save. */
  it('looks nothing up while the form is being edited', async () => {
    const { count, options } = saving(0, 'onChange');

    await validate(UPLOAD_ID, options);

    expect(count).not.toHaveBeenCalled();
  });

  it('refuses a value that names no upload', async () => {
    const { options } = saving(1);

    await expect(validate({ filename: 'no id' }, options)).resolves.toBe('This slot takes a PDF.');
  });
});
