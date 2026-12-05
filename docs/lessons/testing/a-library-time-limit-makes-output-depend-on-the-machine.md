# A library's time limit makes its output depend on the machine

**Symptom:** on 2026-12-05 `main` went red minutes after code blocks for
posts (PR #74) was merged. `src/lib/highlight.spec.ts` failed on "formats js
as its own language": a line of JavaScript came out with one colour where
it should have had several. The same spec had passed on both of the PR's
own CI runs and every local run. The deploy did not run.

**Root cause:** Shiki stops tokenizing a line once it has spent 500 ms on
it (`tokenizeTimeLimit`), shows the rest of the line as plain text, and
reports nothing. The failing test was the first in its file to run, so it
was the first line that process highlighted, and on the runner that took
over a second. Everything before the limit was coloured; everything after
was not.

It was not only a flaky test. A page rendered by a cold server would have
been built the same way and kept, half coloured, until its next rebuild.

**Rule:**

- `highlightCode` sets `tokenizeTimeLimit: 0`. The code in a post is the
  owner's, so there is no hostile line to defend against. A line that
  never finished would hold its page up, which is noticed; a line cut
  short ships uncoloured, which is not.
- When output passes through a library, look for limits that are measured
  in time — a timeout, a budget, a deadline — before calling it
  deterministic. Its output then depends on how fast the machine was, and
  the slowest machine is the CI runner on its first call.
- Test a time limit by moving the clock, not by being slow. The spec stubs
  `Date.now` so every reading is a second after the last; with the limit in
  place that fails every time, on any machine.
- A spec that is green on a PR is not proven stable. When a test fails on
  `main` and passed on the PR with the same code, look for what the first
  call in a cold process does differently before rerunning.

**History:** 2026-12-05, PR #74. Found from the failed run's log: the
failing test was the first of 25 in its file and took 1,113 ms.
