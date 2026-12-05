# Time the parts before naming the slow one

**Symptom:** on 2026-12-05 the gate failed eight runs, each time on two to
eight integration tests with `Error: Test timed out in 5000ms.` — the
Seed's fill, Capture, Site settings — and on different tests each time.
None had been touched; the change was to how a code block looks. The same
thing had cost three runs on 2026-11-25
([two suites at once](two-suites-at-once-time-each-other-out.md)).

**Root cause:** `reset()` in `src/test/payload-harness.ts`, which runs
before every test of every integration spec, dropped the database and built
every index again. Timed alone, on a quiet machine:

| Step                                | Time   |
| ----------------------------------- | ------ |
| drop the database                   | 1 ms   |
| build the 71 indexes again          | 700 ms |
| fill a database from the whole Seed | 200 ms |
| empty every collection instead      | 2 ms   |

So a test that "fills a database from the Seed" spent most of its time
getting ready to. Ten files doing that at once, each against a MongoDB of
its own, took a median of 2.8 seconds a test and as long as 12, and a few
went over the limit on every run. Why the test bodies stalled too, and not
only the reset in front of them, was not separated; the likeliest reason is
that each database was still busy creating and deleting index files.

With the reset emptying the collections instead:

|                          | Before | After  |
| ------------------------ | ------ | ------ |
| the 13 integration files | 198 s  | 20 s   |
| median test              | 2.8 s  | 0.08 s |
| slowest test             | 12 s   | 1.6 s  |
| tests timed out          | 4      | 0      |

Both on the default ten workers, minutes apart, on the same machine. The
second run had one file and seven tests more — the harness's own spec.

Five explanations were believed before that table was made, each with
something real behind it:

- **The load average.** It was 13 when one run started. The next failure
  came from a load of 2.8.
- **Another session.** One was running `vitest --changed` in its own
  worktree. It had finished before the next failure.
- **Memory.** The swap file was nearly full. The hook passed on four
  workers where it had failed on ten, and that was written down as the
  cause in a lesson. The next two gates failed on four workers.
- **The disk.** A backup and an index were both reading it hard. A push
  waited twenty minutes for them and failed anyway.
- **The fill.** Timing whole tests showed a median of 1.5 seconds on
  `origin/main` as on the branch, which ruled the change out and was taken
  to mean the fill is slow. The fill is 200 ms.

Each was a reason the machine was slow that day, and none was the reason
the suite had no room to be slowed. Fewer workers (`VITEST_MAX_WORKERS=2`)
got the work through and hid the question.

**Rule:**

- When the same few files time out run after run, time them before
  anything else: `pnpm exec vitest run <files> --reporter=verbose`, and
  read each test's duration against `testTimeout`. The duration includes
  the `beforeEach` in front of the test.
- Then time the parts. A throwaway spec that wraps each step —
  the reset, the arrange, the act — in `performance.now()` and prints the
  figures takes ten minutes and names the slow one. A test's total says
  that something is slow, not what.
- Look at what runs before every test first. A cost paid once per test is
  multiplied by every test in the file, and by every worker running one.
- A timeout that moves from test to test still means the machine is busy.
  Ask the next question as well: why a busy machine is enough to fail it.
- Do not write a cause down until a second run has agreed with it, and not
  on the strength of a workaround that passed once.
- Read the run that passed against the cause as well. If the thing blamed
  was there while it passed, it is not the cause.
- Fewer workers is a way to get a commit through, not a fix. The rule
  against raising `testTimeout` or rerunning until green stands.
- To wait for a process by name from a script, break the pattern so it
  cannot match the script itself: `pgrep -f "[v]itest.mjs run"`.

**History:** 2026-12-05, found while pushing code blocks for posts (PR
#74). Cost eight failed runs of three to four minutes each, and a lesson
that named the wrong cause twice before this one.

The same day a second session, making a post's excerpt rich text, failed
six gates the same way and drafted a third lesson that named the load: wait
until the load average is low, then run. The seventh gate passed and was
taken as proof. That session's own record of the run shows a load of 41 in
its last minute. The draft was deleted when this fix reached `main`; the
gate then passed in 27 seconds.
