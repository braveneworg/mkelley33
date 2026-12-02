# A global checks `filterOptions` with the saver's access, never overridden

**Symptom:** the Resume gained a second slot in Site settings (2026-12-01),
a Word file beside the PDF. Both are uploads in one collection, so each slot
was given `filterOptions: { mimeType: { equals: … } }` to take one kind
only. Every integration spec that fills a database then failed, 152 of them,
with

```text
ValidationError: The following field is invalid: Resume (PDF)
```

on the Seed's own PDF, in the PDF slot.

**Root cause:** `filterOptions` is two things. In the admin it narrows the
picker. On a save, Payload's default validator for an upload or
relationship field also looks the chosen record up through the filter, and
does that lookup with `overrideAccess: overrideAccess ?? false`
(`payload/dist/fields/validations.js`, `validateFilterOptions`). A
collection's update operation hands `overrideAccess` down to field
validation. A global's does not (`payload/dist/globals/operations/update.js`
builds `beforeChangeArgs` without it), so for a global the lookup always
runs with the access of whoever is saving.

The Seed saves through the Local API with no signed-in user. The Resume's
collection lets a visitor read only the uploads the **published** settings
point at, so the upload about to be published is invisible to its own
validation, and the save is refused. The owner, signed in to the admin,
would never have seen it: only the Seed, CI and the E2E harness would.

**Rule:**

- On a global, do not rely on `filterOptions` to enforce anything when the
  related collection's `read` is narrower than "everyone". Keep it for the
  picker and give the field a validator of its own that reads with
  `overrideAccess: true` — `src/globals/validate-resume-file.ts`.
- That validator replaces the default one, so it also owns what the default
  did: an empty value, a value that names nothing. See
  [a-custom-validate-replaces-required](a-custom-validate-replaces-required.md).
- A rule on an upload or relationship field gets an integration spec for
  both directions, against real Payload and without a user: the right kind
  is accepted, the wrong kind is refused. A spec that only checks the
  refusal passes when everything is refused.
- When upgrading Payload, check whether a global's update passes
  `overrideAccess` to `beforeChange`. If it does, the validator can go and
  `filterOptions` can do both jobs.

**History:** 2026-12-01, the Resume's Word file. Found on the first run of
the integration specs after the field was added, before anything was
committed.
