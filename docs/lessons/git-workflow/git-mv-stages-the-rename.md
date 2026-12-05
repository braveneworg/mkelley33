# `git mv` stages the rename, and the next commit takes it

**Symptom:** on 2026-12-05 three commits were planned for one branch: the
CI actions, the Vitest config, and one spec. `vitest.config.ts` had been
renamed with `git mv` while the work was being done. The first commit was
made with `git add <the CI files>` and came out holding the rename as well,
under a `ci:` subject that said nothing about it. The second commit then
failed with "No staged changes to commit".

**Root cause:** two things, one hiding the other.

- `git mv` writes the rename to the index at once. `git add <paths>` adds to
  the index and removes nothing from it, so a commit made after a
  path-limited `git add` still carries whatever was staged before.
- The second `git add` listed the old file name beside the new one. Git
  refuses the whole command when one pathspec matches nothing, so none of
  the other files were staged either. The command ended in `2>/dev/null`,
  which threw the refusal away.

**Rule:**

- Before each commit of a series, read `git diff --cached --stat`. It is the
  commit; the `git add` line is only what was asked for.
- When the work is going to be split into several commits, rename with
  plain `mv` and stage both sides when that commit's turn comes, or run
  `git reset -q` before the first `git add` so the index starts empty.
- Never hide the output of `git add`. It prints nothing when it works.
- Found before a push, the repair is `git reset --soft HEAD~<n>`, then
  `git reset -q`, and the commits again — every hook runs, nothing is
  bypassed.

**Also:** the repair went wrong once more, the other way round. With the
rename left unstaged, the first commit's hook failed: pre-commit runs the
specs against the working tree, and `src/license-header.spec.ts` lists
files with `git ls-files`, so it went looking for a file the index still
named and the disk no longer held. The script making the commits carried
on past that failure, and the next commit swept up what the first had left
staged.

- A rename is committed first in its series, whole. Until it is, the index
  and the working tree disagree about which files exist, and the hook reads
  both.
- A series of commits stops at the first one that fails. Chain them with
  `&&`, or check each exit status before the next `git add`.

**History:** 2026-12-05, the CI-warnings branch. Caught from the commit
log, both times, before anything was pushed.
