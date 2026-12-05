/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node

import { readFileSync } from 'node:fs';
import path from 'node:path';

import { CODE_ROLES } from '@/lib/code-theme';

/**
 * The colours code is shown in live in the stylesheet, where no type or
 * component spec can see them. This reads them back and holds each one to
 * WCAG AA for text (4.5:1) against the surface a code block sits on, in
 * both themes — a colour that looks fine on one is easily too faint on the
 * other.
 */
const MIN_CONTRAST = 4.5;

const stylesheet = readFileSync(path.join(process.cwd(), 'src/app/(site)/globals.css'), 'utf8');

/** The custom properties declared in the first rule with this selector. */
const declarationsOf = (selector: ':root' | '.dark'): Map<string, string> => {
  const start = stylesheet.indexOf(`\n${selector} {`);
  const block = stylesheet.slice(start, stylesheet.indexOf('}', start));
  return new Map(
    [...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()])
  );
};

/** A property's colour, following each `var()` to the token it borrows. */
const resolve = (declarations: Map<string, string>, name: string): string => {
  const value = declarations.get(name) ?? '';
  const borrowed = /^var\((--[\w-]+)\)$/.exec(value);
  return borrowed ? resolve(declarations, borrowed[1]) : value;
};

const channel = (hex: string, at: number): number => {
  const value = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
  return value <= 0.039_28 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

/** WCAG relative luminance of a `#rrggbb` colour. */
const luminance = (hex: string): number =>
  0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);

const contrast = (one: string, other: string): number => {
  const [lighter, darker] = [luminance(one), luminance(other)].toSorted((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
};

/**
 * The dark theme is a class on the root element, so it starts from every
 * light value and replaces the ones it declares again.
 */
const LIGHT = declarationsOf(':root');
const DARK = new Map([...LIGHT, ...declarationsOf('.dark')]);

describe.each([
  ['light', LIGHT],
  ['dark', DARK],
] as const)('the code palette on the %s theme', (_theme, declarations) => {
  const surface = resolve(declarations, '--surface');

  it.each(CODE_ROLES)('gives %s a colour', (role) => {
    expect(resolve(declarations, `--code-${role}`)).toMatch(/^#[0-9a-f]{6}$/);
  });

  it.each(CODE_ROLES)('keeps %s readable on a code block', (role) => {
    expect(contrast(resolve(declarations, `--code-${role}`), surface)).toBeGreaterThanOrEqual(
      MIN_CONTRAST
    );
  });
});
