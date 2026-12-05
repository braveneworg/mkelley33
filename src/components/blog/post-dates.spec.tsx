/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { PostDates } from '@/components/blog/post-dates';
import { makePost } from '@/test/make-post';

describe('PostDates', () => {
  it('shows the day the post was published', () => {
    render(<PostDates post={makePost({ publishedAt: '2024-02-06T12:00:00.000Z' })} />);

    expect(screen.getByText('2024-02-06')).toHaveAttribute('dateTime', '2024-02-06T12:00:00.000Z');
  });

  it('shows the day the author says the post was last updated', () => {
    render(<PostDates post={makePost({ lastUpdatedAt: '2024-03-09T12:00:00.000Z' })} />);

    expect(screen.getByText('2024-03-09')).toHaveAttribute('dateTime', '2024-03-09T12:00:00.000Z');
  });

  it('says which of the two days is the update', () => {
    render(<PostDates post={makePost({ lastUpdatedAt: '2024-03-09T12:00:00.000Z' })} />);

    expect(screen.getByText(/^updated/)).toHaveTextContent('updated 2024-03-09');
  });

  it('says nothing about an update the author never gave a date', () => {
    render(<PostDates post={makePost({ lastUpdatedAt: null })} />);

    expect(screen.queryByText(/updated/)).not.toBeInTheDocument();
  });
});
