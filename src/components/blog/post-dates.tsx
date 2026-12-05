/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Post } from '@/payload-types';

/** The day of a stored timestamp, as the site writes dates: `2024-02-06`. */
const dayOf = (timestamp: string): string => timestamp.slice(0, 10);

interface PostDatesProps {
  post: Pick<Post, 'lastUpdatedAt' | 'publishedAt'>;
}

/**
 * The dates a post shows, both of them the author's: the day it was
 * published, and the day it was last updated when the author gave one.
 * Neither is the record's own `updatedAt`, which moves on every save.
 */
export const PostDates = ({ post: { lastUpdatedAt, publishedAt } }: PostDatesProps) => (
  <>
    <time dateTime={publishedAt}>{dayOf(publishedAt)}</time>
    {lastUpdatedAt ? (
      <span>
        updated <time dateTime={lastUpdatedAt}>{dayOf(lastUpdatedAt)}</time>
      </span>
    ) : null}
  </>
);
