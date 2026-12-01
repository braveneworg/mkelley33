/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import Image from 'next/image';

import { BlockSection } from '@/components/blocks/block-section';
import { BlockText } from '@/components/blocks/block-text';
import type { Media, TerminalBlock } from '@/payload-types';

/** The round portrait at its largest, which is the size its file is asked for. */
const PORTRAIT_SIZE = 120;
/**
 * A phone shows it at 96 pixels. The text beside it has little room on a
 * screen that narrow, and the smaller picture hands it 24 pixels more.
 */
const PORTRAIT_SIZES = 'size-24 sm:size-30';
/** What an upload without recorded dimensions is laid out as. */
const FALLBACK_WIDTH = 640;
const FALLBACK_HEIGHT = 480;

/**
 * A round portrait sits inside the text, not beside it: it floats at the
 * top left and hands the text a circle to follow, so the lines shorten
 * beside it and lengthen again as they pass under it.
 *
 * The circle is the picture's own edge (`border-box`), pushed out by
 * `shape-margin` for air. A shape is cut off at the float's margin box, so
 * each margin has to be at least as wide as the shape's — a narrower one
 * flattens the curve on that side.
 */
const WRAPPED_PORTRAIT =
  'float-left mr-5 mb-5 [shape-margin:1.25rem] [shape-outside:circle(50%)_border-box]';

const Picture = ({
  media: { alt, height, url, width },
  round,
}: {
  media: Media;
  round: boolean;
}) => {
  if (!url) {
    return null;
  }
  return round ? (
    <Image
      alt={alt}
      className={`border-edge rounded-full border object-cover ${PORTRAIT_SIZES} ${WRAPPED_PORTRAIT}`}
      height={PORTRAIT_SIZE}
      src={url}
      width={PORTRAIT_SIZE}
    />
  ) : (
    <div className="shrink-0">
      <Image
        alt={alt}
        className="border-edge h-auto max-w-xs rounded border"
        height={height ?? FALLBACK_HEIGHT}
        src={url}
        width={width ?? FALLBACK_WIDTH}
      />
    </div>
  );
};

/** A picture as uploaded keeps a column of its own: above the text on a phone, beside it from `sm`. */
const BESIDE = 'flex flex-col gap-8 sm:flex-row sm:items-start';
/** A round portrait floats in the text; `flow-root` keeps a short text from letting it hang out below. */
const WRAPPED = 'flow-root';

/**
 * Free text the owner writes, with an optional picture: a round portrait
 * the text curves around, or a picture as uploaded beside it.
 */
export const Terminal = ({
  block: { body, command, picture, pictureStyle },
}: {
  block: TerminalBlock;
}) => {
  const round = pictureStyle === 'roundPortrait';
  return (
    <BlockSection command={command}>
      <div className={round ? WRAPPED : BESIDE}>
        {/* An id rather than a document means the upload could not be resolved. */}
        {typeof picture === 'object' && picture !== null ? (
          <Picture media={picture} round={round} />
        ) : null}
        <BlockText data={body} />
      </div>
    </BlockSection>
  );
};
