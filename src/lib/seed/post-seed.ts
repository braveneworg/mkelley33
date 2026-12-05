/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Posts as they sit in the Seed. Only published posts are carried, so a
 * post has no status here: the fill publishes every one it creates. Read
 * time is left out as well, because a save computes it. Comments are
 * Visitor data and are never part of the Seed (see `CONTEXT.md`).
 */

import { z } from 'zod';

import {
  pagesLinkedInText,
  picturesInText,
  type RichText,
  richTextSchema,
} from '@/lib/seed/seed-text';
import { type PictureSeed, text } from '@/lib/seed/seed-values';

/** Lower-case words joined by hyphens — what a URL fragment can carry unescaped. */
const SLUG = /^[a-z0-9-]+$/;

const postSeedSchema = z.strictObject({
  body: richTextSchema,
  excerpt: richTextSchema.nullable(),
  /** Present only on a post whose author gave it a last-updated date. */
  lastUpdatedAt: z.iso.datetime().optional(),
  publishedAt: z.iso.datetime(),
  slug: z.string().regex(SLUG),
  tags: z.array(text),
  title: text,
});

export type PostSeed = z.infer<typeof postSeedSchema>;

/** Every post the Seed creates. */
export const postsSeedSchema = z
  .array(postSeedSchema)
  .refine((posts) => new Set(posts.map(({ slug }) => slug)).size === posts.length, {
    message: 'two posts share a slug',
  });

/** The texts of a post: what it says, and the excerpt when it has one. */
const textsOfPost = ({ body, excerpt }: PostSeed): RichText[] =>
  excerpt === null ? [body] : [body, excerpt];

/** The addresses of the Pages this post links to, from its text and its excerpt. */
export const pagesLinkedFromPost = (post: PostSeed): string[] =>
  textsOfPost(post).flatMap(pagesLinkedInText);

/** The pictures this post shows, which the Seed uploads when it creates the post. */
export const picturesInPost = (post: PostSeed): PictureSeed[] =>
  textsOfPost(post).flatMap(picturesInText);
