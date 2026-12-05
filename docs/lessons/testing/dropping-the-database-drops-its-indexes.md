# Dropping the database drops its indexes

**Symptom:** the first integration spec for Pages (2026-11-23) asserted that
a second Page at a taken address is refused. It failed: the second create
succeeded, although the `slug` field is `unique: true`.

**Root cause:** `reset()` in `src/test/payload-harness.ts` emptied the
database between tests with `dropDatabase()`. That removes every index too.
Mongoose builds indexes once, when Payload boots, so from the first reset on
no `unique: true` field was enforced for the rest of the file. Every earlier
spec had passed only because none of them tested a duplicate after a reset.

The first fix put the indexes back after every drop. That was correct and
slow: building all 71 took three quarters of a second before every test —
see
[time the parts before naming the slow one](time-the-parts-before-naming-the-slow-one.md).

**Rule:**

- A harness resets by emptying the collections (`deleteMany`), never by
  dropping the database. The indexes stay where Payload put them and
  nothing has to be rebuilt.
- The harness waits for the indexes once, when it boots. Mongoose builds
  them in the background after Payload has connected, so a test that ran
  first would meet a database with none.
- `src/test/payload-harness.int.spec.ts` holds both: every index is there
  when the harness hands the database over, and every one is still there
  after a reset.
- When a spec about a database constraint passes or fails unexpectedly,
  check that the constraint exists in the test database before reading the
  application code.

**History:** 2026-11-23, PR 3. The failing spec was written before the
collection, which is the only reason the gap showed. 2026-12-05: the reset
changed from drop-and-rebuild to emptying.
