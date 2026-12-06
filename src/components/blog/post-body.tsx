/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { RichText } from '@payloadcms/richtext-lexical/react';

import { linkConverters } from '@/components/blocks/block-text';
import { CodeSnippet } from '@/components/blog/code-snippet';
import type { CodeBlockFields, Post } from '@/payload-types';

import type { DefaultNodeTypes, SerializedBlockNode } from '@payloadcms/richtext-lexical';
import type { JSXConvertersFunction } from '@payloadcms/richtext-lexical/react';

type PostNodeTypes = DefaultNodeTypes | SerializedBlockNode<CodeBlockFields>;

const converters: JSXConvertersFunction<PostNodeTypes> = ({ defaultConverters }) => ({
  ...defaultConverters,
  // Every link that leaves the site opens a new tab and says so with an arrow.
  ...linkConverters(true),
  blocks: {
    code: ({ node }) => (
      <CodeSnippet
        code={String(node.fields.code ?? '')}
        language={String(node.fields.language ?? 'text')}
        name={node.fields.blockName}
      />
    ),
  },
});

/**
 * The words of a post. The measure — the width a line of prose is held to —
 * is on each piece of the text rather than on the whole: a code block is a
 * `figure`, and it fills the post's column instead (see `CodeSnippet`).
 *
 * A link's words may break anywhere: they are often the address itself,
 * which has no place to break and would push the page sideways on a phone.
 */
export const PostBody = ({ body }: { body: Post['body'] }) => (
  <div className="prose-terminal [&_a]:text-phosphor [&_h2]:text-phosphor mt-8 leading-relaxed [&_a]:wrap-anywhere [&_a]:underline [&_a]:underline-offset-4 [&_code]:font-mono [&_code]:text-sm [&_h2]:mt-10 [&_h2]:font-mono [&_h2]:text-lg [&_h2]:font-bold [&_h3]:mt-8 [&_h3]:font-mono [&_h3]:font-bold [&_li]:my-1 [&_p]:my-4 [&_ul]:list-disc [&_ul]:pl-6 [&>:not(figure)]:max-w-2xl">
    <RichText converters={converters} data={body} disableContainer />
  </div>
);
