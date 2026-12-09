/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import Link from 'next/link';
import { notFound } from 'next/navigation';

import { CommentsSection } from '@/components/blog/comments-section';
import { PostBody } from '@/components/blog/post-body';
import { PostDates } from '@/components/blog/post-dates';
import { serializeJsonLd } from '@/lib/json-ld';
import { postOpenGraph } from '@/lib/open-graph';
import { postDescription } from '@/lib/post-description';
import { listApprovedCommentsForPost } from '@/lib/repositories/comments';
import { getPostBySlug, listPublishedPosts } from '@/lib/repositories/posts';
import { getSiteSettings } from '@/lib/repositories/site-settings';
import { siteConfig } from '@/lib/site-config';

import type { Metadata } from 'next';

export const revalidate = 300;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  try {
    const posts = await listPublishedPosts();
    return posts.map((post) => ({ slug: post.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) {
    return { title: 'command not found' };
  }
  const { name } = await getSiteSettings();
  return {
    description: postDescription(post),
    // The description above is copied in by Next, and the picture is the
    // `opengraph-image.tsx` beside this file.
    openGraph: postOpenGraph({ post, siteName: name }),
    title: post.title,
  };
}

export default async function PostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) {
    notFound();
  }
  const all = await listPublishedPosts();
  const { name: authorName } = await getSiteSettings();
  const comments = await listApprovedCommentsForPost(post.id);
  const index = all.findIndex((p) => p.slug === post.slug);
  const newer = index > 0 ? all[index - 1] : undefined;
  const older = index >= 0 ? all[index + 1] : undefined;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    author: { '@type': 'Person', name: authorName },
    // Only the date the author gave: the record's own moves on every save.
    ...(post.lastUpdatedAt ? { dateModified: post.lastUpdatedAt } : {}),
    datePublished: post.publishedAt,
    description: postDescription(post),
    headline: post.title,
    url: `${siteConfig.url}/blog/${post.slug}`,
  };
  return (
    <article className="mx-auto w-full max-w-5xl px-5 py-16 sm:py-20">
      <p className="text-fg-muted font-mono text-sm">
        <span aria-hidden="true" className="text-phosphor">
          $
        </span>{' '}
        cat ./blog/{slug}.mdx
      </p>
      <h1 className="mt-4 font-mono text-3xl font-bold tracking-tight sm:text-4xl">
        <span aria-hidden="true"># </span>
        {post.title}
      </h1>
      <p className="text-fg-muted mt-3 flex flex-wrap gap-x-4 font-mono text-xs">
        <PostDates post={post} />
        {typeof post.readTime === 'number' ? <span>{post.readTime} min read</span> : null}
        {(post.tags ?? []).map((tag) => (
          <span className="text-phosphor" key={tag}>
            <span aria-hidden="true">#</span>
            {tag}
          </span>
        ))}
      </p>
      <PostBody body={post.body} />
      <nav
        aria-label="Adjacent posts"
        className="border-edge mt-12 flex flex-wrap justify-between gap-4 border-t pt-6 font-mono text-sm"
      >
        {older ? (
          <Link
            className="text-fg-muted hover:text-phosphor transition-colors"
            href={`/blog/${older.slug}`}
          >
            ← {older.title}
          </Link>
        ) : (
          <span />
        )}
        {newer ? (
          <Link
            className="text-fg-muted hover:text-phosphor transition-colors"
            href={`/blog/${newer.slug}`}
          >
            {newer.title} →
          </Link>
        ) : null}
      </nav>
      <CommentsSection comments={comments} postId={post.id} />
      <script
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
        type="application/ld+json"
      />
    </article>
  );
}
