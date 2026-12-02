/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Looks at a database the way the Seed would, and writes nothing. It answers
 * the two questions worth asking before a fill of the live site, or after
 * one that failed part-way: what would be created, and what state are the
 * Site settings and their Resume in.
 */

import { findPageId, pageLabel } from '@/lib/seed/fill-pages';
import { postExists, postLabel } from '@/lib/seed/fill-posts';
import {
  menusNeverStored,
  serviceExists,
  serviceLabel,
  SITE_SETTINGS_LABEL,
  siteSettingsExist,
  whyMenusMustWait,
} from '@/lib/seed/fill-seed';
import type { Seed } from '@/lib/seed/seed-files';
import type { SiteSetting } from '@/payload-types';

import type { Payload } from 'payload';

/**
 * What a Resume slot in the Site settings points at: `attached` when the
 * upload is there, `dangling` when it is gone, `none` when the slot is
 * empty.
 */
export type ResumeSlot = 'attached' | 'dangling' | 'none';

export interface SeedInspection {
  /**
   * Why a fill would not add the menus the Site settings have never had, or
   * null when it would, or when there are none to add.
   */
  readonly menusMustWait: null | string;
  /**
   * What the database lacks: Seed records, and menus that Site settings
   * saved before menus existed have never had. A fill would create these.
   */
  readonly missing: string[];
  /** Seed records the database has. A fill would leave these alone. */
  readonly present: string[];
  /** The Resume's PDF, as the Site settings point at it. */
  readonly resume: ResumeSlot;
  /** The Resume's Word file, as the Site settings point at it. */
  readonly resumeDocx: ResumeSlot;
  /**
   * `missing` — never saved. `draft-only` — saved, never published.
   * `unpublished` — published once and then unpublished; visitors still get
   * the last published version.
   */
  readonly siteSettings: 'draft-only' | 'missing' | 'published' | 'unpublished';
  /**
   * Resume uploads neither slot of the Site settings points at. A Seed that
   * failed after uploading leaves one; so does replacing a Resume file in
   * the admin. They are private, and the owner can delete them there.
   */
  readonly unattachedResumeFiles: number;
}

const SITE_SETTINGS = 'site-settings';

const statusOf = (
  exists: boolean,
  record: { _status?: null | string; createdAt?: null | string }
): SeedInspection['siteSettings'] => {
  if (!exists) {
    return 'missing';
  }
  if (!record.createdAt) {
    return 'draft-only';
  }
  return record._status === 'published' ? 'published' : 'unpublished';
};

const slotOf = async (payload: Payload, slot: SiteSetting['resume']): Promise<ResumeSlot> => {
  if (typeof slot !== 'string') {
    return 'none';
  }
  const { totalDocs } = await payload.count({
    collection: 'resume-files',
    where: { id: { equals: slot } },
  });
  return totalDocs > 0 ? 'attached' : 'dangling';
};

/** Reads only. Safe to run against any database, as often as needed. */
export const inspectSeed = async (payload: Payload, seed: Seed): Promise<SeedInspection> => {
  const missing: string[] = [];
  const present: string[] = [];
  const sort = (label: string, exists: boolean): void => {
    (exists ? present : missing).push(label);
  };

  for (const page of seed.pages) {
    sort(pageLabel(page), (await findPageId(payload, page.slug)) !== null);
  }
  const settingsExist = await siteSettingsExist(payload);
  sort(SITE_SETTINGS_LABEL, settingsExist);
  const newMenus = settingsExist ? await menusNeverStored(payload) : [];
  missing.push(...newMenus.map(({ label }) => label));
  for (const service of seed.services) {
    sort(serviceLabel(service), await serviceExists(payload, service));
  }
  for (const post of seed.posts) {
    sort(postLabel(post), await postExists(payload, post));
  }

  const record = await payload.findGlobal({ depth: 0, slug: SITE_SETTINGS });
  const resume = await slotOf(payload, record.resume);
  const resumeDocx = await slotOf(payload, record.resumeDocx);
  const uploads = await payload.count({ collection: 'resume-files' });
  const attached = [resume, resumeDocx].filter((slot) => slot === 'attached').length;

  return {
    menusMustWait: newMenus.length === 0 ? null : await whyMenusMustWait(payload),
    missing,
    present,
    resume,
    resumeDocx,
    siteSettings: statusOf(settingsExist, record),
    unattachedResumeFiles: uploads.totalDocs - attached,
  };
};
