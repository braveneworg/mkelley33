# A picture drawn on request is not checked by a build

**Symptom:** on 2026-12-09 the owner asked for Open Graph data on the site
and its posts. Both pictures already existed, and every page already named
one in its `og:image` tag. The site's picture answered 200. Every post's
answered 500, with Next's static error page as its body:

```text
GET /blog/<slug>/opengraph-image-fx5gi7  →  500, text/html
```

It had done so since the day it was written (`199bb3b`, 2026-07-26). The
gate, the build and the E2E suite had been green throughout, and a post
shared anywhere in those four months showed no picture.

**Root cause:** one line of the post's picture.

```tsx
<div style={{ color: '#46e08a', fontSize: 32 }}>$ cat ./blog/{slug}.mdx</div>
```

Satori, which draws an `ImageResponse`, refuses a `div` with more than one
child unless it is a flex box. Text broken by a `{value}` is three children
— the words before, the value, the words after — so it threw:

```text
Expected <div> to have explicit "display: flex", "display: contents", or
"display: none" if it has more than one child node.
```

The site's picture has one string on every line, which is the only reason
it worked.

Nothing could see it, for three reasons that each looked like cover:

- **A build draws only what it can prerender.** The site's picture takes no
  parameter, so the build drew it. A post's takes a slug, so nothing
  draws it until a scraper asks.
- **No spec drew either picture.** A component spec renders React, and
  React is content with three children.
- **The tag was right.** The page carried an `og:image` with a well-formed
  address. Reading the tags says a picture is named, not that one is there.

**Rule:**

- One line of text in an `ImageResponse` is one string: ``{`a ${b} c`}``,
  never `a {b} c`. A `div` that really has several children is
  `display: 'flex'`.
- Each `opengraph-image.tsx` has a spec beside it that draws it and reads
  the PNG's header. Under Vitest that needs
  `vi.mock('next/og', () => import('next/dist/compiled/@vercel/og/index.node.js'))`:
  `next/og` is a wrapper that imports that renderer when first used, and
  Vitest's VM cannot follow the import.
- A tag that names an address is checked by fetching the address.
  `e2e/open-graph.spec.ts` reads `og:image` from a built page, asks the
  server for it, and wants a PNG of the stated size.
- After a deploy that touches a picture, fetch it from the live site —
  `curl -o /dev/null -w '%{http_code} %{content_type}'` on the address in
  the post's `og:image` — and then look at it.

**Also found on the way:**

- A page-level `openGraph` replaces the layout's object wholesale, as a
  page-level `alternates` does (see
  [relative-canonical-resolves-index-on-root](relative-canonical-resolves-index-on-root.md)).
  Every such object is built in `src/lib/open-graph.ts` so that none of
  them drops the site's name.
- A picture file above the layout that sets `metadataBase` does not get it.
  Next gives it the host's idea of the site's address instead — on Vercel
  the production domain, which happened to match, and anywhere else
  `http://localhost:3000`. The site's picture now sits beside the layout.

**History:** 2026-12-09. Found by fetching the address in a live post's
`og:image` before writing any code, and reproduced by the E2E harness,
whose server log named Satori's error.
