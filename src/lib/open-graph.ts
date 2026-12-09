/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * What a shared link says of a page: its Open Graph data, less the picture.
 * The pictures are the two `opengraph-image.tsx` routes, which Next adds to
 * whatever is declared here.
 *
 * A page that declares `openGraph` replaces the layout's object wholesale —
 * metadata is merged one top-level key at a time — so a page with something
 * of its own to say must say all of it again. Building every such object
 * here is what keeps the site's name on all of them.
 */

import type { Post } from '@/payload-types';

/** The size every scraper asks for: 1.91 to 1, wide enough for a large card. */
export const OPEN_GRAPH_IMAGE_SIZE = { height: 630, width: 1200 } as const;

/** The dark theme's canvas (`--bg`), which both pictures are drawn on. */
export const OPEN_GRAPH_BACKGROUND = '#0b0f14';

/** The space both pictures keep clear around what they show. */
export const OPEN_GRAPH_PADDING = 80;

/** How wide the owner's portrait is drawn on the site's picture: a circle. */
export const OPEN_GRAPH_PORTRAIT_SIZE = 300;

/**
 * The middle of that portrait: against the right-hand padding, halfway
 * down. The route lays the picture out to put it here, and the specs look
 * here for it.
 */
export const OPEN_GRAPH_PORTRAIT_CENTRE = {
  x: OPEN_GRAPH_IMAGE_SIZE.width - OPEN_GRAPH_PADDING - OPEN_GRAPH_PORTRAIT_SIZE / 2,
  y: OPEN_GRAPH_IMAGE_SIZE.height / 2,
} as const;

/** The site is written in one language; `<html lang>` says the same. */
const LOCALE = 'en_US';

export interface SiteOpenGraph {
  locale: string;
  siteName: string;
  type: 'website';
  url: string;
}

export interface PostOpenGraph {
  locale: string;
  /** The day the author says the post was last updated; absent when none was given. */
  modifiedTime?: string;
  publishedTime: string;
  siteName: string;
  tags: string[];
  title: string;
  type: 'article';
  url: string;
}

interface SiteOpenGraphInput {
  /** The owner's name, from Site settings: the site is a person's. */
  siteName: string;
  /**
   * The page's address, which Next resolves against the site's origin and
   * the request's pathname. `'./'` is "this page" everywhere but the root
   * route, whose own pathname is `/index` — the home page passes `'/'`.
   */
  url: string;
}

interface PostOpenGraphInput {
  post: Pick<Post, 'lastUpdatedAt' | 'publishedAt' | 'slug' | 'tags' | 'title'>;
  siteName: string;
}

/** Any page that is not a post. */
export const siteOpenGraph = ({ siteName, url }: SiteOpenGraphInput): SiteOpenGraph => ({
  locale: LOCALE,
  siteName,
  type: 'website',
  url,
});

/**
 * A post. The title is the post's alone: the site's name has a tag of its
 * own here, so the browser title's "· mkelley33" would say it twice.
 */
export const postOpenGraph = ({ post, siteName }: PostOpenGraphInput): PostOpenGraph => ({
  locale: LOCALE,
  // Only the date the author gave: the record's own moves on every save.
  ...(post.lastUpdatedAt ? { modifiedTime: post.lastUpdatedAt } : {}),
  publishedTime: post.publishedAt,
  siteName,
  tags: post.tags ?? [],
  title: post.title,
  type: 'article',
  url: `/blog/${post.slug}`,
});
