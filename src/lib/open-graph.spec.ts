/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import {
  OPEN_GRAPH_IMAGE_SIZE,
  OPEN_GRAPH_PADDING,
  OPEN_GRAPH_PORTRAIT_CENTRE,
  OPEN_GRAPH_PORTRAIT_SIZE,
  postOpenGraph,
  siteOpenGraph,
} from '@/lib/open-graph';
import { makePost } from '@/test/make-post';

describe('the picture a shared link shows', () => {
  it('is the size a large card is drawn at', () => {
    expect(OPEN_GRAPH_IMAGE_SIZE).toEqual({ height: 630, width: 1200 });
  });

  /** Where the specs look for the portrait, and where the route puts it. */
  it('has the portrait at its right, halfway down and clear of the edge', () => {
    // 80 pixels of padding and a 300 pixel portrait, on a 1200 by 630 card.
    expect({
      centre: OPEN_GRAPH_PORTRAIT_CENTRE,
      padding: OPEN_GRAPH_PADDING,
      size: OPEN_GRAPH_PORTRAIT_SIZE,
    }).toEqual({ centre: { x: 970, y: 315 }, padding: 80, size: 300 });
  });
});

describe('what a shared link says of a page', () => {
  it('calls the page a website', () => {
    expect(siteOpenGraph({ siteName: 'Owner Name', url: './' }).type).toBe('website');
  });

  it('names the site after its owner', () => {
    expect(siteOpenGraph({ siteName: 'Owner Name', url: './' }).siteName).toBe('Owner Name');
  });

  it('gives the address it was handed', () => {
    expect(siteOpenGraph({ siteName: 'Owner Name', url: '/' }).url).toBe('/');
  });

  it('says the site is written in American English', () => {
    expect(siteOpenGraph({ siteName: 'Owner Name', url: './' }).locale).toBe('en_US');
  });
});

describe('what a shared link says of a post', () => {
  const share = (overrides: Parameters<typeof makePost>[0] = {}) =>
    postOpenGraph({ post: makePost({ slug: 'hello', ...overrides }), siteName: 'Owner Name' });

  it('calls the post an article', () => {
    expect(share().type).toBe('article');
  });

  it("gives the post's own address", () => {
    expect(share().url).toBe('/blog/hello');
  });

  /** The site's name has a tag of its own, so the title is not given it twice. */
  it("gives the post's title alone", () => {
    expect(share({ title: 'A title' }).title).toBe('A title');
  });

  it('names the site after its owner', () => {
    expect(share().siteName).toBe('Owner Name');
  });

  it('says the site is written in American English', () => {
    expect(share().locale).toBe('en_US');
  });

  it('gives the day the post was published', () => {
    expect(share({ publishedAt: '2024-02-06T12:00:00.000Z' }).publishedTime).toBe(
      '2024-02-06T12:00:00.000Z'
    );
  });

  it('gives the day the author says the post was last updated', () => {
    expect(share({ lastUpdatedAt: '2024-03-09T12:00:00.000Z' }).modifiedTime).toBe(
      '2024-03-09T12:00:00.000Z'
    );
  });

  /** Never the record's own date, which moves on every save. */
  it('gives no update the author did not give', () => {
    expect(share({ lastUpdatedAt: null })).not.toHaveProperty('modifiedTime');
  });

  it("gives the post's tags", () => {
    expect(share({ tags: ['nextjs', 'typescript'] }).tags).toEqual(['nextjs', 'typescript']);
  });

  it('gives no tags for a post that has none', () => {
    expect(share({ tags: null }).tags).toEqual([]);
  });
});
