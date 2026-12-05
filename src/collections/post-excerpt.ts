/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import {
  BoldFeature,
  convertMarkdownToLexical,
  editorConfigFactory,
  InlineCodeFeature,
  InlineToolbarFeature,
  ItalicFeature,
  lexicalEditor,
  LinkFeature,
  ParagraphFeature,
} from '@payloadcms/richtext-lexical';

import type { FieldHook, RichTextField } from 'payload';

/**
 * The editor for a post's excerpt: words that can be bold, italic or code,
 * and links. An excerpt sits under the post's title in a list and is read
 * out as one line elsewhere (`postDescription`), so it has no headings,
 * lists, pictures or code blocks — those belong to the post. A link points
 * at an address or at a Page, the one kind of record `BlockText` can follow.
 */
const excerptEditor = lexicalEditor({
  features: [
    ParagraphFeature(),
    BoldFeature(),
    ItalicFeature(),
    InlineCodeFeature(),
    LinkFeature({ enabledCollections: ['pages'] }),
    InlineToolbarFeature(),
  ],
});

/**
 * The excerpt was a plain text box until 2026-12-05, and the live site's
 * posts still store what was typed into it. The owner typed Markdown there
 * (`**bold**`, `` `code` ``), on lines wrapped by hand, so that is how the
 * stored words are read: as the Markdown this editor has a button for, an
 * empty line starting a new paragraph. Nothing rewrites those records. A
 * read hands them over as rich text, so the site shows it and the editor
 * opens it, and a post is stored as rich text the next time it is saved.
 * Posts keep no versions, so this can go once every post has been saved.
 */
const readTypedTextAsRichText: FieldHook = ({ field, value }) => {
  if (typeof value !== 'string') {
    return value;
  }
  return value.trim() === ''
    ? null
    : convertMarkdownToLexical({
        // The hook is on the excerpt alone, so the field is this rich text one.
        editorConfig: editorConfigFactory.fromField({ field: field as RichTextField }),
        markdown: value,
      });
};

/** A post's excerpt. The site shows it through `PostList`. */
export const postExcerptField: RichTextField = {
  name: 'excerpt',
  type: 'richText',
  editor: excerptEditor,
  hooks: { afterRead: [readTypedTextAsRichText] },
};
