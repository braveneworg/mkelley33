/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** The eight bytes every PNG opens with; an error page would not. */
const PNG_SIGNATURE = '89504e470d0a1a0a';
const SIGNATURE_LENGTH = 8;

/** Where a PNG states its width and its height, four bytes each. */
const WIDTH_OFFSET = 16;
const HEIGHT_OFFSET = 20;
const HEADER_LENGTH = 24;

export interface PngHeader {
  height: number;
  isPng: boolean;
  width: number;
}

/** What a file says of itself in its first bytes, if it is a PNG at all. */
export const readPng = (bytes: Buffer): PngHeader => {
  const isPng =
    bytes.length >= HEADER_LENGTH &&
    bytes.subarray(0, SIGNATURE_LENGTH).toString('hex') === PNG_SIGNATURE;
  return {
    height: isPng ? bytes.readUInt32BE(HEIGHT_OFFSET) : 0,
    isPng,
    width: isPng ? bytes.readUInt32BE(WIDTH_OFFSET) : 0,
  };
};
