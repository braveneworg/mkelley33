# A code field writes tabs, and draws them wider than the site does

**Symptom:** on 2026-12-09 the owner showed a code block on a post in which
two lines stood one indent to the left of the line above them. In the
admin's editor the same three lines stood level, and the owner had typed
spaces to make them so. Two published posts turned out to hold tabs in
their code as well.

**Root cause:** two settings that nobody had put side by side.

- Payload's editor for a `code` field is Monaco, set to
  `insertSpaces: false, tabSize: 4`
  (`@payloadcms/ui/dist/elements/CodeEditor/constants.js`). It does not only
  write a tab when Tab is pressed: every time Enter is pressed it rewrites
  the new line's indent in its own terms, so under a line four spaces in,
  the next line starts with one tab. Four spaces and one tab look the same
  in the editor.
- The site drew a tab two columns wide (`tab-size: 2` in `globals.css`).

So a tab was four columns to the person writing and two to the person
reading. Code blocks shipped on 2026-12-05 with the site's half of that
chosen and the editor's half never looked at: the field was
`{ name: 'code', type: 'code' }`, and what an editor writes was taken to be
what was typed into it.

No spec could see it. The specs gave `highlightCode` a string; none asked
what string the editor produces.

**Rule:**

- A field edited through somebody else's editor stores what that editor
  writes, which is not always what was typed. Before shipping one, read the
  editor's defaults in `node_modules` and type into it: a few lines, Enter
  between them, then look at the stored value with its white space made
  visible.
- White space is content wherever it is drawn. When two places draw the
  same stored text — the admin and the site — check that they agree on how
  wide a tab is, or store none.
- `CodeBlock` sets the editor to spaces, two to an indent
  (`admin.editorOptions`), and `e2e/admin.spec.ts` types a line into the
  real editor to prove the setting arrived. Keep that spec: the options
  pass through Payload's wrapper, which an upgrade can change.
- The posts that already hold tabs are not rewritten. The field's read hook
  hands their code over with spaces (`src/lib/code-indentation.ts` says what
  a tab stood for), the same way the excerpt and the CV's lines read what
  was stored before they changed
  (`src/collections/post-excerpt.ts`).
- When a fault is reported with a screenshot of unpublished work, do not
  copy that work into a spec. The repository is public; write the same
  shape with other words.

**History:** 2026-12-09. Found by the owner on a draft, four days after
code blocks shipped. Confirmed by running Monaco's own
`normalizeIndentation` on four spaces, which returned one tab, and by
reading the published posts' markup, which held tabs in two of them.
