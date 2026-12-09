/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { findPortrait } from '@/lib/pages/portrait';
import type { Media, Page, TerminalBlock } from '@/payload-types';

const media = (id: string): Media =>
  ({ alt: 'the owner', filename: `${id}.webp`, id, url: `/api/media/file/${id}.webp` }) as Media;

const terminal = (overrides: Partial<TerminalBlock>): TerminalBlock =>
  ({ blockType: 'terminal', pictureStyle: 'roundPortrait', ...overrides }) as TerminalBlock;

const pageOf = (blocks: Page['blocks']): Page =>
  ({ _status: 'published', blocks, id: 'page-home', slug: 'home', title: 'home' }) as Page;

describe("the owner's portrait", () => {
  it('is the picture a Page shows as a round portrait', () => {
    const page = pageOf([terminal({ picture: media('headshot') })]);

    expect(findPortrait(page)?.id).toBe('headshot');
  });

  it('is the first one, where a Page shows several', () => {
    const page = pageOf([
      terminal({ picture: media('first') }),
      terminal({ picture: media('second') }),
    ]);

    expect(findPortrait(page)?.id).toBe('first');
  });

  /** A picture shown as uploaded may be of anything: a diagram, a desk. */
  it('is not a picture shown as it was uploaded', () => {
    const page = pageOf([terminal({ picture: media('diagram'), pictureStyle: 'plain' })]);

    expect(findPortrait(page)).toBeNull();
  });

  it('is found past a Block that only looks like it has one', () => {
    const page = pageOf([
      terminal({ picture: media('diagram'), pictureStyle: 'plain' }),
      terminal({ picture: media('headshot') }),
    ]);

    expect(findPortrait(page)?.id).toBe('headshot');
  });

  /** An id rather than a document means the upload could not be resolved. */
  it('is not an upload that could not be resolved', () => {
    expect(findPortrait(pageOf([terminal({ picture: 'media-id' })]))).toBeNull();
  });

  it('is not there when the round portrait has no picture', () => {
    expect(findPortrait(pageOf([terminal({ picture: null })]))).toBeNull();
  });

  it('is not there on a Page of other Blocks', () => {
    const page = pageOf([{ blockType: 'chipList', chips: ['a chip'] }] as Page['blocks']);

    expect(findPortrait(page)).toBeNull();
  });

  it('is not there on a Page with no Blocks', () => {
    expect(findPortrait(pageOf(null))).toBeNull();
  });

  it('is not there where there is no Page', () => {
    expect(findPortrait(null)).toBeNull();
  });
});
