/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { postDescription } from '@/lib/post-description';
import { BOLD, link, paragraph, richText, text } from '@/test/lexical';

describe('postDescription', () => {
  it('is the words of the excerpt, without what was done to them', () => {
    const excerpt = richText(
      paragraph('A ', text('strict', BOLD), ' policy: see ', link('https://example.com', 'why'))
    );

    expect(postDescription({ excerpt })).toBe('A strict policy: see why');
  });

  it('puts a space between two paragraphs', () => {
    const excerpt = richText(paragraph('The first.'), paragraph('The second.'));

    expect(postDescription({ excerpt })).toBe('The first. The second.');
  });

  it('is nothing for a post with no excerpt', () => {
    expect(postDescription({ excerpt: null })).toBeUndefined();
  });

  /** The editor leaves an empty paragraph behind when its words are deleted. */
  it('is nothing for an excerpt the owner emptied', () => {
    expect(postDescription({ excerpt: richText(paragraph()) })).toBeUndefined();
  });
});
