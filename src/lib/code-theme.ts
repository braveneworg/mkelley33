/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ThemeRegistration } from 'shiki';

/**
 * The parts of a program the site colours apart. Each is a custom property,
 * `--code-<role>`, given a value for the light and the dark theme in
 * `src/app/(site)/globals.css` — `src/code-palette.spec.ts` holds every one
 * of them to a readable contrast on both.
 */
export const CODE_ROLES = [
  'fg',
  'comment',
  'punctuation',
  'keyword',
  'string',
  'function',
  'type',
  'constant',
  'property',
  'added',
  'removed',
] as const;

export type CodeRole = (typeof CODE_ROLES)[number];

const ink = (role: CodeRole): string => `var(--code-${role})`;

/**
 * The site's own syntax theme. It names roles instead of colours, so one
 * rendering of a block serves both themes and the palette lives with the
 * rest of the design tokens. The scopes are TextMate's: a longer one wins
 * over a shorter one it extends, which is how `support.type.property-name`
 * is a property while `support.type` is a type.
 */
export const CODE_THEME: ThemeRegistration = {
  name: 'site',
  bg: 'transparent',
  fg: ink('fg'),
  settings: [
    {
      scope: ['comment', 'punctuation.definition.comment', 'markup.quote'],
      settings: { fontStyle: 'italic', foreground: ink('comment') },
    },
    {
      scope: ['punctuation', 'meta.brace', 'keyword.operator', 'meta.diff.header'],
      settings: { foreground: ink('punctuation') },
    },
    {
      scope: [
        'keyword',
        'storage',
        'keyword.operator.new',
        'keyword.operator.expression',
        'keyword.operator.logical.python',
        'keyword.operator.word',
        'entity.name.tag',
        'punctuation.definition.heading',
        'punctuation.definition.list.begin',
      ],
      settings: { foreground: ink('keyword') },
    },
    {
      scope: ['markup.heading', 'entity.name.section'],
      settings: { fontStyle: 'bold', foreground: ink('keyword') },
    },
    {
      scope: [
        'string',
        'punctuation.definition.string',
        'markup.inline.raw',
        'markup.fenced_code',
        'markup.raw',
      ],
      settings: { foreground: ink('string') },
    },
    {
      // A bare word after a command is most of a shell line: left as text.
      scope: ['string.unquoted.argument'],
      settings: { foreground: ink('fg') },
    },
    {
      scope: [
        'entity.name.function',
        'support.function',
        'entity.name.command',
        'markup.underline.link',
        'string.other.link',
        'meta.diff.range',
      ],
      settings: { foreground: ink('function') },
    },
    {
      scope: [
        'entity.name.type',
        'entity.name.class',
        'entity.name.namespace',
        'entity.other.inherited-class',
        'support.type',
        'support.class',
      ],
      settings: { foreground: ink('type') },
    },
    {
      scope: [
        'constant',
        'support.constant',
        'variable.language',
        'string.regexp',
        'keyword.other.unit',
      ],
      settings: { foreground: ink('constant') },
    },
    {
      scope: [
        'entity.other.attribute-name',
        'support.type.property-name',
        'meta.object-literal.key',
        'variable.object.property',
        'variable.other.normal.shell',
        'punctuation.definition.variable.shell',
        'variable.css',
      ],
      settings: { foreground: ink('property') },
    },
    { scope: ['markup.bold'], settings: { fontStyle: 'bold' } },
    { scope: ['markup.italic'], settings: { fontStyle: 'italic' } },
    {
      scope: ['markup.inserted', 'punctuation.definition.inserted'],
      settings: { foreground: ink('added') },
    },
    {
      scope: ['markup.deleted', 'punctuation.definition.deleted', 'invalid'],
      settings: { foreground: ink('removed') },
    },
  ],
  type: 'dark',
};
