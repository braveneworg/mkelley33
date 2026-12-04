/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Puts the Seed's copy of one Page over the Page a database already holds,
 * and publishes it (`pnpm seed:replace <address>`).
 *
 * This is the one way the Seed changes a record that exists, and it is not
 * the fill: `pnpm seed` still only creates what is missing, so running it
 * against the live site can never put old text back. A replacement happens
 * when the owner names the Page, one Page at a time (owner's decision,
 * 2026-12-01 — the CV is rewritten from the Resume in the repo, not typed
 * into the admin line by line).
 *
 * What it leaves alone is what makes that safe to ask for:
 *
 * - the Page keeps its id, so every menu and link that points at it still
 *   does;
 * - the save is an ordinary published save, so what it replaced stays in the
 *   Page's version history, and the admin can restore it;
 * - it does not create a Page — the fill does — and it does not publish on
 *   the owner's behalf: a Page the owner has unpublished, or one holding
 *   changes saved and not yet published, is refused with the reason.
 *
 * A Page's pictures are uploaded again with it, so a Page that shows one
 * leaves the old upload in the Media library beside the new.
 */

import { ARGUMENT_SEPARATOR } from '@/lib/db-backup';
import { findPageId, pageLabel, toPageData } from '@/lib/seed/fill-pages';
import { type PageSeed, pagesLinkedFrom, picturesOnPage } from '@/lib/seed/page-seed';
import type { Seed } from '@/lib/seed/seed-files';
import { withPictures } from '@/lib/seed/seed-uploads';

import type { Payload } from 'payload';

const PAGES = 'pages';

/** `pnpm seed:replace <address> --check` — say what would happen, and write nothing. */
const CHECK_FLAG = '--check';

const USAGE = 'name one Page by its address: pnpm seed:replace <address> [--check]';

/** What the command was asked to do. */
export interface ReplaceRequest {
  /** Only look: report whether the Page can be replaced, and write nothing. */
  readonly check: boolean;
  /** The address of the Page to replace. */
  readonly slug: string;
}

/**
 * Reads the command's arguments (`process.argv.slice(2)`). Exactly one
 * address, because a replacement is asked for by name; anything it does not
 * understand stops it rather than being passed over.
 */
export const replaceRequest = (args: readonly string[]): ReplaceRequest => {
  const given = args.filter((arg) => arg !== ARGUMENT_SEPARATOR);
  const unknown = given.find((arg) => arg.startsWith('-') && arg !== CHECK_FLAG);
  if (unknown !== undefined) {
    throw new Error(`${unknown} is not something this command takes — ${USAGE}`);
  }
  const slugs = given.filter((arg) => arg !== CHECK_FLAG);
  const [slug] = slugs;
  if (slug === undefined || slugs.length > 1) {
    throw new Error(USAGE);
  }
  return { check: given.includes(CHECK_FLAG), slug };
};

/** A Page that can be replaced, with what the replacement needs. */
interface Replaceable {
  readonly id: string;
  readonly page: PageSeed;
  /** The id of every Page this one links to, by its address. */
  readonly pageIds: ReadonlyMap<string, string>;
  readonly refusal: null;
  /** When the Page was last written, to tell afterwards whether a save took. */
  readonly savedAt: string;
}

/** Why a Page cannot be replaced. */
interface Refused {
  readonly refusal: string;
}

const refuse = (refusal: string): Refused => ({ refusal });

/** What visitors are served of the Page with this id. */
const servedPage = (payload: Payload, id: string) =>
  payload.findByID({ collection: PAGES, depth: 0, draft: false, id });

/**
 * Why replacing the Page would publish something the owner has not: the
 * Page itself, taken down, or changes saved and not yet published. Null
 * when the newest state of the Page is the one visitors are served.
 */
const whyOwnerMustPublishFirst = async (
  payload: Payload,
  id: string,
  slug: string,
  status: unknown
): Promise<null | string> => {
  if (status !== 'published') {
    return `the ${slug} Page is unpublished — publish it in the admin and run this again`;
  }
  const newest = await payload.findByID({ collection: PAGES, depth: 0, draft: true, id });
  return newest._status === 'published'
    ? null
    : `the ${slug} Page has unpublished changes — publish or discard them in the admin and run this again`;
};

/**
 * The ids of the Pages a Page links to, or the address of the first one the
 * database lacks: a link is stored as the id of its target.
 */
const linkedPageIds = async (
  payload: Payload,
  page: PageSeed
): Promise<{ missing: string } | { pageIds: Map<string, string> }> => {
  const pageIds = new Map<string, string>();
  for (const target of new Set(pagesLinkedFrom(page))) {
    const id = await findPageId(payload, target);
    if (id === null) {
      return { missing: target };
    }
    pageIds.set(target, id);
  }
  return { pageIds };
};

/** Reads only: whether the Page can be replaced, and what replacing it takes. */
const look = async (
  payload: Payload,
  pages: readonly PageSeed[],
  slug: string
): Promise<Refused | Replaceable> => {
  const page = pages.find((carried) => carried.slug === slug);
  if (page === undefined) {
    return refuse(`the Seed carries no ${slug} Page`);
  }
  const id = await findPageId(payload, slug);
  if (id === null) {
    return refuse(`there is no ${slug} Page to replace — \`pnpm seed\` creates it`);
  }
  const { _status, updatedAt } = await servedPage(payload, id);
  const waiting = await whyOwnerMustPublishFirst(payload, id, slug, _status);
  if (waiting !== null) {
    return refuse(waiting);
  }
  const linked = await linkedPageIds(payload, page);
  if ('missing' in linked) {
    return refuse(
      `the Seed's ${slug} Page links to the ${linked.missing} Page, which does not exist — \`pnpm seed\` creates it`
    );
  }
  return { id, page, pageIds: linked.pageIds, refusal: null, savedAt: updatedAt };
};

/** What a replacement would do, or why it would be refused. */
export interface ReplacementPlan {
  /** How the report names the Page. */
  readonly label: string;
  /** Why the Page cannot be replaced, or null when it can. */
  readonly refusal: null | string;
  /** How many pictures a replacement would upload. */
  readonly uploads: number;
}

/** Reads only. Safe to run against any database, as often as needed. */
export const inspectReplacement = async (
  payload: Payload,
  pages: readonly PageSeed[],
  slug: string
): Promise<ReplacementPlan> => {
  const found = await look(payload, pages, slug);
  return found.refusal === null
    ? {
        label: pageLabel(found.page),
        refusal: null,
        uploads: picturesOnPage(found.page).length,
      }
    : { label: `page ${slug}`, refusal: found.refusal, uploads: 0 };
};

/** What a replacement did. */
export interface PageReplacement {
  /** How the report names the Page. */
  readonly label: string;
  /** How many pictures it uploaded. */
  readonly uploads: number;
}

/**
 * Replaces the Page at `slug` with the Seed's copy, published. Throws with
 * the reason when the Page cannot be replaced, before anything is written.
 */
export const replacePage = async (
  payload: Payload,
  { directory, pages }: Pick<Seed, 'directory' | 'pages'>,
  slug: string
): Promise<PageReplacement> => {
  const found = await look(payload, pages, slug);
  if (found.refusal !== null) {
    throw new Error(found.refusal);
  }
  const { id, page, pageIds, savedAt } = found;
  const { uploads } = await withPictures(
    payload,
    directory,
    // A save can fail after it has written the Page; its pictures are then in use.
    async () => (await servedPage(payload, id)).updatedAt !== savedAt,
    async (upload) =>
      payload.update({
        collection: PAGES,
        data: await toPageData(page, { pageIds, upload }),
        id,
      })
  );
  return { label: pageLabel(page), uploads: uploads.length };
};
