# src/app/ — UI: components, forms, styling

Read with [`src/AGENTS.md`](../AGENTS.md). Components live in
`src/components/` (not `src/app/components/`); this guide covers both the
route tree here and the components they render.

Everything above "Not here yet" describes the codebase as it stands and is
binding. Everything below it applies only once the thing it names exists.

## Components

- Function components only — never class components. Keep them small; split
  large files. Destructure props with explicit types.
- State: React built-ins (`useState` / `useReducer` / `useContext`). Reach for
  an external store only when architectural complexity justifies it — there is
  none today and none is installed.
- React 19 concurrency where it improves UX: `useTransition` for non-urgent
  updates (in use in two components), `useDeferredValue` for expensive derived
  renders, `useId` for hydration-safe IDs.
- Wrap risky subtrees in error boundaries; handle async failures gracefully.
- Never ship `console.log` — `no-console` allows only `warn`, `error`, and
  `info`, which is what the codebase uses (17 `error`, 2 `warn`, 1 `info`).
  There is no logger module; do not reference one.
- Never use `alert` / `prompt` — use the dialog primitive in
  `src/components/ui/dialog.tsx`.
- Prefer `globalThis` over bare `window` for client globals so a module stays
  importable during SSR. Eight components currently touch `window.` directly
  inside effects and event handlers, which is safe because those never run on
  the server — the rule matters for module-scope access.

## Pages and Blocks

- Almost every page is a Page from the database (see `CONTEXT.md`):
  `(site)/page.tsx` renders the home Page and `(site)/[slug]/page.tsx` any
  other, both through `PageView` in `src/components/blocks/`. The routes
  that stay in code — a post, the newsletter pages, the feed, the Resume,
  the preview — have files of their own and win over `[slug]`. Adding one
  means adding its name to `RESERVED_PAGE_SLUGS`;
  `src/lib/pages/reserved-names.spec.ts` fails until you do.
- A kind of Block is two halves that must agree: its definition in
  `src/collections/page-blocks/` (listed in `PAGE_BLOCKS`) and its component
  in `src/components/blocks/` (a case in `render-blocks.tsx`). The type-check
  fails when one exists without the other. After changing a definition, run
  `pnpm generate:types` and `pnpm generate:importmap`, add the kind to the
  Seed's schema in `src/lib/seed/page-seed.ts`, and give it a case in
  `src/lib/seed/capture-pages.ts`, which does not type-check without one.
- Every Block renders inside `BlockSection`, and every link the owner can
  point at a Page goes through `resolveLink`, so a link to an unpublished
  Page is hidden the same way everywhere.
- Text the owner writes into a Block is rendered by `BlockText`, never by
  Payload's `RichText` directly: it gives headings, lists and links the
  site's look, keeps the Page to one main heading, and sends a link to a
  Page through `resolveLink` like every other.
- A line of the CV is rich text too, of a narrower kind: `cvTextField` in
  `src/collections/page-blocks/cv-text.ts` gives the owner words and links
  and nothing else, and `CvText` shows it — `BlockText`, asked for an arrow
  after each link that leaves the site (`SiteAnchor`'s `arrow`). The arrow
  itself is `OutsideArrow`; the header menu and the footer, which build
  their own anchors, place it after every link that leaves too. The other
  Blocks' links do not show it: the owner asked for the CV, the menus and
  the footer (2026-11-25), and then for a post's body (2026-12-05):
  `PostBody` takes `linkConverters` from `block-text.tsx`, so a link in a
  post is resolved, opened and marked the way a link in a Block is. Where
  the arrow lands is the browser's doing; `e2e/post-links.spec.ts` keeps it
  beside the last word at a phone's widths. A link picked to a post leads
  to `/blog/<slug>` while the post is published, and is bare words
  otherwise; any other kind of record has no address. These fields were plain
  text before, and the live site's Pages and every kept version of them
  still store it: the field's read hook hands plain text over as rich text.
  Nothing migrates those records, so the hook stays.
- A post's excerpt is rich text as well, narrower than the post's own:
  `postExcerptField` in `src/collections/post-excerpt.ts` gives the owner
  bold, italic, code and links, and `PostList` shows it through `BlockText`.
  Where only words fit — the post's description for a search result or a
  shared link, and the feed — read it through `postDescription`
  (`src/lib/post-description.ts`), never the field itself. It was a plain
  text box until 2026-12-05 and the owner typed Markdown into it; the live
  site's posts still store that, and the field's read hook hands it over as
  the rich text the Markdown describes. Nothing migrates those records.
  Posts keep no versions, so the hook can go once every post has been saved.
- A post shows two dates, both typed by its author: `publishedAt`, and
  `lastUpdatedAt` when the author gave one. `PostDates` in
  `src/components/blog/` writes them for the list and for the post, and the
  post's structured data carries the same two. Never show a visitor the
  record's own `updatedAt` for a post: it moves on every save, typo fixes
  included.
- The privacy policy is a Page with two Blocks nobody can type into, the
  Cookie inventory and Manage preferences (`docs/adr/0002`). What they show
  comes from `src/lib/consent/`, so do not give either a field. The Page
  cannot be published without both — `keepPrivacyPageWhole` on the
  collection and the Seed's schema apply one rule, in
  `src/lib/pages/privacy-page.ts` — and its "last updated" date is its last
  publish, set by `PageView`. Its legal claims are pinned against the Seed
  in `src/lib/seed/privacy-claims.spec.tsx`: when the code's behaviour
  changes, change the Seed's text with it.

## Code in a post

- A code block in a post is a Block of the post's rich text
  (`src/collections/blocks/code-block.ts`), shown by `CodeSnippet` in
  `src/components/blog/`. The languages it can be in, and the name each is
  shown under, are one list: `src/lib/code-languages.ts`. Adding one means
  adding it there, running `pnpm generate:types`, and giving it a sample in
  `src/lib/highlight.spec.ts`, which fails until it has one.
- A code block's label in the editor — the box beside the word "Code",
  Payload's own `blockName` — is shown to the visitor in the block's caption,
  ahead of the language. It is usually the file the code is from. A block
  without one shows its language alone. It may break anywhere: a path has no
  place to break.
- Code is indented with spaces, two to an indent. The editor is set to
  write them (`admin.editorOptions` on the block's `code` field), because
  Payload's own setting writes tabs and draws each four columns wide, where
  a browser draws a tab as wide as the stylesheet says. Posts written
  before 2026-12-09 still store those tabs: the field's read hook hands the
  code over with spaces instead (`indentWithSpaces` in
  `src/lib/code-indentation.ts`), to the site and to the editor alike, and
  nothing migrates them. A diff is left as it is stored: its first column
  is its mark, not an indent. `e2e/admin.spec.ts` types into the real
  editor and `e2e/code-blocks.spec.ts` measures where each line starts —
  see `docs/lessons/payload/a-code-field-writes-tabs-unless-told-otherwise.md`.
- The colours are the site's, not a stock theme's. `src/lib/code-theme.ts`
  maps the grammar's scopes onto a few roles, and each role is a custom
  property, `--code-<role>`, set for both themes in `globals.css`. Change a
  colour there; `src/code-palette.spec.ts` refuses one under 4.5:1.
- The highlighter writes the markup, so the rules for it — the numbers, the
  margin they sit in — are plain CSS under `.shiki` in `globals.css`:
  markup the highlighter generates cannot carry utility classes.
- A block fills the post's column, which is wider than the measure (the
  owner's call, 2026-12-06), which is why `PostBody` holds each piece of
  prose to the measure instead of the whole post. The numbers are drawn
  from `data-line`; they are not text, so they are neither selected nor
  copied. Nothing here can be judged by a component spec — look at it in a
  browser, and keep `e2e/code-blocks.spec.ts` true.

## A shared link

- What a link to the site shows when it is shared — Open Graph — is two
  things. The words are metadata: the site layout declares
  `siteOpenGraph(...)` for every page, and a page with more to say declares
  its own — the home page for its address, a post through `postOpenGraph`.
  A page-level `openGraph` replaces the layout's wholesale, so never write
  one by hand: build it in `src/lib/open-graph.ts`, which is what keeps the
  site's name on all of them. A title and a description are not repeated
  there; Next copies the page's own in.
- The picture is an `opengraph-image.tsx`: one beside the site layout for
  every page, one beside the post route for a post. Next adds it to the
  metadata by itself. The site's sits under `(site)/`, not above it, so
  that its address comes from the layout's `metadataBase` and the home
  page's own `openGraph` keeps it.
- The site's picture shows the owner's portrait beside the words. It is
  not a file in the repo and not a setting: it is the picture of the home
  Page's first Terminal Block set to "Round portrait" (`findPortrait` in
  `src/lib/pages/portrait.ts`), read from storage by `readMediaFile` and
  cut to a square PNG by `portraitForCard`. A home Page that shows no
  portrait gets the picture of words alone. One it shows and storage
  cannot hand over is not caught — it fails the build, as any Owner
  content that cannot be read does. The build draws this picture. Whether
  saving the home Page redraws it before the next deploy has not been
  checked: after changing the portrait, fetch the picture and look.
- A post's picture is drawn when it is first asked for, never by a build, and
  Satori refuses a `div` with more than one child unless it is a flex box
  — `text {value} text` is three children. Every post's picture was an
  error page for that reason from the day it was written until 2026-12-09.
  Each picture has a spec beside it that draws it for real, and
  `e2e/open-graph.spec.ts` reads the tags of a built page and fetches the
  picture they name. After changing either, look at the picture. See
  `docs/lessons/react-nextjs/a-picture-drawn-on-request-is-not-checked-by-a-build.md`.

## The admin

- The admin is Payload's, with one screen of this repo's:
  `src/components/admin/` holds the sign-in screen (`login-view.tsx`, its
  form, and `login-challenge.tsx`, the Turnstile widget), registered as
  `admin.components.views.login` in `src/payload.config.ts`. It replaces
  Payload's because the token has to be a field of the sign-in form and
  Payload's form takes no extra field. The form is rebuilt from Payload's
  own parts; when upgrading Payload, compare it with
  `@payloadcms/next/dist/views/Login/`.
- The screen is not what protects the admin. `requireLoginChallenge` on the
  Users collection refuses any sign-in without a token Cloudflare accepts,
  before the password is looked at, whichever way the sign-in arrives. Do
  not move that check into the form, a route or a view.
- A component Payload renders is found through the import map. After adding
  or renaming one, run `pnpm generate:importmap` and commit the result;
  `src/payload-import-map.spec.ts` pins the entries a missing one of which
  blanks the admin.
- `@payloadcms/ui` is imported only under `src/components/admin/`, and is
  kept at the same version as `payload`. The admin has no Tailwind: the few
  rules its components need are in `src/app/(payload)/custom.scss`.

## Forms

- React Hook Form + Zod via `zodResolver` (both installed; used by the contact
  and newsletter forms). There is no shared field library — check
  `src/components/contact/` and `src/components/newsletter/` for the
  established pattern before building new inputs.

## Styling & accessibility

- Mobile-first; Tailwind v4 utilities only — no `@apply` (zero occurrences,
  keep it that way). Design tokens are CSS-first in
  `src/app/(site)/globals.css` under `@theme`.
- Inline styles are reserved for the two places Tailwind cannot reach: the
  `ImageResponse`/Satori OG images (`src/app/(site)/opengraph-image.tsx`,
  `src/app/(site)/blog/[slug]/opengraph-image.tsx`) and motion-value styles in
  `src/components/motion/magnetic.tsx`. Nowhere else.
- Class names are composed with template literals — see
  `src/components/ui/button-link.tsx` and `error-text.tsx`. There is no `cn()`
  helper, and `clsx`/`tailwind-merge` are not installed.
- UI primitives live in `src/components/ui/` (`button-link`, `dialog`,
  `error-text`), each with a spec beside it. shadcn/ui itself is **not**
  installed — there is no `components.json`, so there is no `shadcn add` to
  run. The pattern is shadcn's, applied by hand: `dialog.tsx` wraps
  `@radix-ui/react-dialog` (the only Radix package here) with module-level
  class constants, while `button-link` and `error-text` are plain components.
  Reuse an existing primitive before adding one; pull in the matching Radix
  package when a new primitive needs real interaction behavior.
- Fonts are Inter (`--font-sans`) and JetBrains Mono (`--font-mono`), loaded
  via `next/font/google` in the site layout.
- Icons: no icon library is installed, and the terminal aesthetic uses text
  glyphs — `aria-hidden`, with the meaning carried by adjacent text or the
  control's `aria-label`. The arrow after a link that leaves the site is such
  a glyph (`↗` in `site-link.tsx`, with the selector that keeps a phone from
  drawing it as an emoji). Exactly one component ships an inline `<svg>`:
  `src/components/consent/consent-cookie-trigger.tsx`, whose cookie is a
  deliberate exception (owner decision, 2026-08-02) because the caret glyph is
  reserved for the terminal branding and an emoji cookie cannot be tinted
  phosphor. It follows the same rules as the glyphs — `aria-hidden="true"`,
  `fill-current` under a `text-phosphor` parent, meaning on the button's
  `aria-label`. Everything else stays text; a second inline SVG needs its own
  owner decision, not this precedent. (The rule is about `<svg` in component
  markup. `src/app/icon.svg` and the `src/lib/icons/icon-svg.ts` generator
  that emits it are the site favicon, not UI, and are outside it.)
- Semantic HTML, ARIA, and keyboard navigation are required.

## Performance

- Code-split and lazy-load non-critical UI (`React.lazy` + `Suspense`,
  `next/dynamic`) with skeleton/Suspense fallbacks.
- Use `next/image` for images.
- Memoize (`memo` / `useCallback` / `useMemo`) only where profiling shows it
  helps — never by default.

## Not here yet

Aspirational — nothing in the tree can currently violate these.

- **Shared form fields.** `src/app/components/forms/fields/` does not exist.
  If a third form arrives, extract the shared field components there (or,
  matching current layout, `src/components/forms/fields/`) rather than
  copying markup a third time.
- **An external store.** Neither Zustand nor Redux Toolkit is installed.
- **TanStack Query as the client cache.** Used in one component only; see the
  "Not here yet" entry in [`src/AGENTS.md`](../AGENTS.md) before leaning on it
  as the answer to client caching.
- **`docs/lessons/react-nextjs/next-dynamic-loading-only-ssr.md`.** The
  category directory exists now (created 2026-08-01), but this particular
  lesson is still unwritten: `next/dynamic` with `ssr: false` skips server
  rendering in the App Router. Treat the caveat as true; write the lesson
  when it next bites.
