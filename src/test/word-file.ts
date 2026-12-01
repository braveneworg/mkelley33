/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { readFileSync } from 'node:fs';

import { DOCX_MIME_TYPE } from '@/lib/resume-formats';

import type { Payload } from 'payload';

/**
 * A small, real Word file. Payload reads an upload's content to decide what
 * it is, so a spec cannot hand it made-up bytes under a `.docx` name. It is
 * nobody's Resume: the Seed carries none until the owner uploads one.
 */
export const WORD_FILE = 'src/test/fixtures/a-word-file.docx';

export const wordFileBytes = (): Buffer => readFileSync(WORD_FILE);

/** Uploads the Word file to the Resume's collection, as the admin would. */
export const uploadWordFile = (payload: Payload, name: string): Promise<{ id: string }> => {
  const data = wordFileBytes();
  return payload.create({
    collection: 'resume-files',
    data: {},
    file: { data, mimetype: DOCX_MIME_TYPE, name, size: data.length },
  });
};
