/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { ImageResponse } from 'next/og';

import {
  OPEN_GRAPH_BACKGROUND,
  OPEN_GRAPH_IMAGE_SIZE,
  OPEN_GRAPH_PADDING,
  OPEN_GRAPH_PORTRAIT_SIZE,
} from '@/lib/open-graph';
import { portraitForCard } from '@/lib/open-graph-portrait';
import { loadPage } from '@/lib/pages/load-page';
import { HOME_SLUG } from '@/lib/pages/page-address';
import { findPortrait } from '@/lib/pages/portrait';
import { readMediaFile } from '@/lib/repositories/media';
import { getSiteSettings } from '@/lib/repositories/site-settings';

export const alt = 'mkelley33 — full-stack AI forward deployed engineer';
export const contentType = 'image/png';
export const size = OPEN_GRAPH_IMAGE_SIZE;

/** The dark theme's own: `--text`, `--accent`, `--text-muted` and `--border`. */
const TEXT = '#d7e2e9';
const PHOSPHOR = '#46e08a';
const MUTED = '#7d93a5';
const EDGE = '#223140';

/** Between the text and the portrait. */
const GAP = 64;

/**
 * The owner's portrait, ready to draw, or `null` when the home Page shows
 * none — the owner may take it off, and the picture is then words alone.
 * It is the home Page's because that is where the site shows a face. A
 * portrait the Page does show and storage cannot hand over is not caught
 * (docs/adr/0001): it fails the build that draws this picture.
 */
const loadPortrait = async (): Promise<null | string> => {
  const portrait = findPortrait(await loadPage(HOME_SLUG));
  return portrait === null ? null : portraitForCard(await readMediaFile(portrait));
};

/**
 * The picture a shared link to any page but a post shows: who the site is,
 * in its own terminal look, with the owner's portrait beside the words.
 *
 * It sits beside the site's layout, not above it, for two reasons: its
 * address is then resolved against the layout's `metadataBase` instead of
 * whatever the host says the site is called, and a page here that declares
 * Open Graph data of its own — the home page — still gets it.
 *
 * Satori draws it, and Satori refuses a `div` with more than one child that
 * is not a flex box: keep each line of text one string. The portrait is an
 * `img` because that is the one way Satori draws a picture.
 */
export default async function Image() {
  const [mono, { name, tagline }, portrait] = await Promise.all([
    readFile(join(process.cwd(), 'src/assets/fonts/JetBrainsMono-Bold.ttf')),
    getSiteSettings(),
    loadPortrait(),
  ]);
  return new ImageResponse(
    <div
      style={{
        alignItems: 'center',
        backgroundColor: OPEN_GRAPH_BACKGROUND,
        color: TEXT,
        display: 'flex',
        fontFamily: 'JetBrains Mono',
        gap: GAP,
        height: '100%',
        padding: OPEN_GRAPH_PADDING,
        width: '100%',
      }}
    >
      <div style={{ display: 'flex', flex: 1, flexDirection: 'column' }}>
        <div style={{ color: PHOSPHOR, fontSize: 36 }}>$ whoami</div>
        <div style={{ fontSize: 72, fontWeight: 700, marginTop: 24 }}>{name}</div>
        {/* Balanced, so a tagline that wraps beside the portrait does not
            leave one word alone on its second line. */}
        <div style={{ color: PHOSPHOR, fontSize: 38, marginTop: 16, textWrap: 'balance' }}>
          {tagline}
        </div>
        <div style={{ color: MUTED, fontSize: 28, marginTop: 48 }}>mkelley33.com</div>
      </div>
      {portrait === null ? null : (
        // Round, with the edge the site gives its own round portrait. The
        // name is in the words beside it, so it says nothing of its own.
        <img
          alt=""
          height={OPEN_GRAPH_PORTRAIT_SIZE}
          src={portrait}
          style={{ border: `3px solid ${EDGE}`, borderRadius: '50%' }}
          width={OPEN_GRAPH_PORTRAIT_SIZE}
        />
      )}
    </div>,
    {
      ...size,
      fonts: [{ data: mono, name: 'JetBrains Mono', style: 'normal', weight: 700 }],
    }
  );
}
