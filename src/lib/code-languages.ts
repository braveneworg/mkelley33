/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * The languages a code block in a post can be written in. Each value is
 * stored with the block and is the name the highlighter knows the grammar
 * by, so one cannot be renamed without rewriting the posts that hold it.
 */
export const CODE_LANGUAGES = [
  'ts',
  'tsx',
  'js',
  'jsx',
  'bash',
  'json',
  'css',
  'html',
  'md',
  'yaml',
  'sql',
  'graphql',
  'prisma',
  'python',
  'docker',
  'http',
  'diff',
  'text',
] as const;

export type CodeLanguage = (typeof CODE_LANGUAGES)[number];

/** What a block is shown as when its language is missing or unknown. */
const PLAIN_TEXT: CodeLanguage = 'text';

/**
 * The name a reader sees above a block, and the owner in the editor's list.
 * A Map read through {@link labelForLanguage} rather than a record indexed
 * by a stored value — see `labelForReason` for the same shape.
 */
const CODE_LANGUAGE_LABELS = new Map<CodeLanguage, string>([
  ['bash', 'Shell'],
  ['css', 'CSS'],
  ['diff', 'Diff'],
  ['docker', 'Dockerfile'],
  ['graphql', 'GraphQL'],
  ['html', 'HTML'],
  ['http', 'HTTP'],
  ['js', 'JavaScript'],
  ['json', 'JSON'],
  ['jsx', 'JSX'],
  ['md', 'Markdown'],
  ['prisma', 'Prisma'],
  ['python', 'Python'],
  ['sql', 'SQL'],
  ['text', 'Plain text'],
  ['ts', 'TypeScript'],
  ['tsx', 'TSX'],
  ['yaml', 'YAML'],
]);

const KNOWN_LANGUAGES = new Set<string>(CODE_LANGUAGES);

const isCodeLanguage = (language: string): language is CodeLanguage =>
  KNOWN_LANGUAGES.has(language);

/**
 * A stored language as one of {@link CODE_LANGUAGES}. A block whose language
 * is missing, or was written before a language was dropped, is plain text
 * rather than an error: the post still has to render.
 */
export const normalizeLanguage = (language: string): CodeLanguage =>
  isCodeLanguage(language) ? language : PLAIN_TEXT;

/** The name of a stored language, as a reader would say it. */
export const labelForLanguage = (language: string): string =>
  CODE_LANGUAGE_LABELS.get(normalizeLanguage(language)) ?? language;
