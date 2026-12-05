/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { wordsOfText } from '@/lib/pages/text-words';
import type { Post } from '@/payload-types';

/**
 * What a post says about itself where only words fit — a search result, a
 * link shared elsewhere, a feed reader: the words of its excerpt, without
 * the bold, the code and the links the list of posts shows them with.
 * Nothing for a post with no excerpt, or one the owner emptied.
 */
export const postDescription = ({ excerpt }: Pick<Post, 'excerpt'>): string | undefined =>
  wordsOfText(excerpt) || undefined;
