# A suite that times out with nothing beside it has no headroom

**Symptom:** on 2026-12-05 the gate failed six runs out of seven and the
pre-commit hook twice, each time on two to eight integration tests with
`Error: Test timed out in 5000ms.` — the Seed's fill, Capture, Site
settings — and on different tests each time. None had been touched; the
change was to how a code block looks. The failing files passed when run
alone.

**Root cause:** the tests that fill a database from the Seed are slow
enough that they have little room under the five-second limit. Run two
files at a time on a quiet machine, the 134 tests in
`fill-seed.int.spec.ts` and `capture-seed.int.spec.ts` took a median of
1.5 seconds each; one in ten took over 2.3, and the slowest 3.3. On
`origin/main` in a worktree of its own the figures were the same (1.5,
2.3, 3.2), so the change under test was not the cause.

A test that needs 3.3 seconds with one neighbour needs more than 5 with
nine. The suite starts Vitest on three quarters of the cores, and every
integration spec boots Payload against an in-memory MongoDB of its own —
ten at once on this machine — so a few of these go over whenever anything
else wants the machine too. That day a great deal did:

- the swap file was nearly full (12 GB of 13.3 GB, later 15 of 16), after
  twelve days without a restart;
- Time Machine ran its hourly backup and Spotlight indexed behind it,
  both reading the disk hard, in an hour when two `node_modules` trees
  had been installed;
- a photo-analysis daemon took three cores for a quarter of an hour.

None of those was the cause by itself, and for most of the day each was
blamed in turn. Memory was written down as the cause in a first version of
this lesson: the hook passed on four workers where it had failed twice on
ten, in the same wall time (199 seconds against 188), and that looked
like proof. The next two gates failed on four workers too, one of them
from a quiet machine. One passing run is not a diagnosis; timing the tests
was, and it took two minutes.

Four wrong turns came before that, each with something real behind it,
which is what made them convincing:

- **The load average.** It was 13 when one run started. Waiting for it to
  fall was the fix for
  [two suites at once](two-suites-at-once-time-each-other-out.md), so it
  was tried again here. The hook then failed from a load of 2.8.
- **Another session.** One was running `vitest --changed` in its own
  worktree, exactly as that lesson describes. It had finished before the
  next failure.
- **A waiter that waited for itself.** A background loop held the gate back
  until `pgrep -f "vitest.mjs run"` found nothing. The loop's own command
  line contains that text, so it matched itself and would never have
  ended.
- **Racing it.** A push was started the moment the E2E suite finished, at
  a load of 8.6, and failed.

**Rule:**

- When the same few files time out run after run, time them before
  anything else: `pnpm exec vitest run <files> --reporter=verbose`, and
  read each test's duration against `testTimeout`. Then do the same on
  `origin/main`. A test that takes half its limit alone will not survive
  company.
- A timeout that moves from test to test is the machine, and the machine
  has more than one way to be short. Look at all of them before rerunning:
  `uptime` and `ps -Ao pcpu,etime,command -r | head` for the processor,
  `sysctl -n vm.swapusage` for memory, `tmutil status` for a backup. The
  load average alone says little: a backup that is reading the disk hardly
  moves it.
- Wait for a backup or an index to finish rather than race it, and leave a
  minute after any heavy run of your own — the E2E suite, an install —
  before starting the next.
- When the machine cannot be made quiet, run the same suite on fewer
  workers: `VITEST_MAX_WORKERS=2` in front of `git commit`, `git push` or
  `pnpm run gate`. Vitest reads the variable ahead of `maxWorkers` in the
  config. Every test still runs under the same five-second limit, so
  nothing is weakened. Four was not few enough; two is the number the
  timings above were taken at.
- This is not the forbidden retry. The rule against raising `testTimeout`
  or rerunning until green stands; fewer workers changes what the machine
  is asked to carry at once, not what a test is allowed.
- Say what was found to the owner. Whether these tests get a longer limit,
  fewer workers by default, or one shared fill between them is theirs to
  decide, and so is restarting a machine that is short of memory.
- Do not write the cause down until a second run has agreed with it.
- To wait for a process by name from a script, break the pattern so it
  cannot match the script itself: `pgrep -f "[v]itest.mjs run"`.

**History:** 2026-12-05, code blocks in posts. Cost eight failed runs of
three to four minutes each, and one lesson written too early.
