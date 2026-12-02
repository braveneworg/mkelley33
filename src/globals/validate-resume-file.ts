/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { UploadFieldSingleValidation } from 'payload';

/** A slot holds an id, or the upload itself once Payload has resolved it. */
const uploadId = (value: unknown): null | string => {
  if (typeof value === 'string') {
    return value;
  }
  return typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string'
    ? value.id
    : null;
};

/**
 * A Payload validator for one of the Resume's slots in Site settings. The
 * PDF and the Word file are uploads in the same collection, and each is
 * served at an address that promises its kind, so a slot takes uploads of
 * one MIME type only. An empty slot passes: either may be left out.
 *
 * `filterOptions` on the field already narrows the admin's picker to that
 * kind, and Payload's default validator would enforce it — but it reads the
 * upload with the saver's access, and saving a global never tells it that
 * access is overridden. The Seed saves without a signed-in user, and a
 * visitor may read only the uploads the published settings already point
 * at, so that check refuses the Seed's own Resume. This one reads with the
 * owner's access, and replaces the default (see
 * `docs/lessons/payload/a-custom-validate-replaces-required.md`).
 *
 * `kind` completes the sentence the admin shows: "This slot takes a PDF."
 */
export const validateResumeFile =
  (mimeType: string, kind: string): UploadFieldSingleValidation =>
  async (value, { event, req }) => {
    if (value === undefined || value === null || value === '') {
      return true;
    }
    // Every edit of the form validates; the lookup waits for the save.
    if (event === 'onChange') {
      return true;
    }
    const refusal = `This slot takes ${kind}.`;
    const id = uploadId(value);
    if (id === null) {
      return refusal;
    }
    const { totalDocs } = await req.payload.count({
      collection: 'resume-files',
      overrideAccess: true,
      req,
      where: { and: [{ id: { equals: id } }, { mimeType: { equals: mimeType } }] },
    });
    return totalDocs > 0 ? true : refusal;
  };
