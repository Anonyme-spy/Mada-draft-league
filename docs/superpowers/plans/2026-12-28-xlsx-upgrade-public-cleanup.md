# SheetJS Upgrade & Public Repo Cleanup Implementation Plan

> **For agentic workers:** Use this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the vulnerable XLSX parser and remove agent-only assets from the public GitHub repo without deleting local copies or including unrelated working-tree changes.

**Architecture:** Pin the official SheetJS Community Edition 0.20.3 CDN tarball in the npm manifest/lockfile. In an isolated worktree based on `preview`, untrack agent-tool directories and generated cache files, ignore those paths locally, validate the exact staged scope, commit, and push only to `origin/preview` if it remains a fast-forward.

**Tech Stack:** npm, SheetJS `xlsx` 0.20.3, Git worktrees, GitHub remote `origin`.

**Spec:** `docs/superpowers/specs/2026-12-28-public-repo-cleanup-design.md`

## Global Constraints

- Target remote branch: `origin/preview`; never force-push.
- Main checkout has unrelated uncommitted changes; preserve it and do not stage or commit from it.
- Do not delete local files. Untrack `.agent/`, `.agents/`, `.gemini/`, `.opencode/`, and `.impeccable/hook.cache.json`; add matching ignore rules.
- Only commit `package.json`, `package-lock.json`, `.gitignore`, and deletions under those exact agent/cache paths.
- Use SheetJS's official tarball URL: `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`.
- Do not modify application source code or production/Vercel configuration.

## Review Focus

- **Dependency pin:** lockfile must resolve to official `xlsx-0.20.3` tarball with integrity, and no xlsx advisory remains in `npm audit`.
- **App behavior:** the existing `.xlsx` fixture parser and public sheet export still work with 0.20.3; run `tests/parser.test.ts` and `tests/google-api.test.ts`.
- **Local assets:** all four agent directories and cache files still exist in the original checkout after push; this is verified by comparing original-checkout files before/after.
- **Staged scope:** no unrelated code, docs, or generated files appear in the commit.
- **Remote safety:** push only if `origin/preview` can fast-forward; stop if it advanced or diverged.

---

### Task 1: Create an isolated worktree from the current `preview` commit

**Files:** None.

- [ ] Record original checkout status and verify `HEAD`/`origin/preview` base. Do not alter the original checkout.
- [ ] Create a native OpenCode worktree from current `HEAD` on a new temporary branch. Use that worktree for all implementation and Git operations.
- [ ] Verify the worktree starts at the same `HEAD` as the original checkout and run `npm test` baseline. If the branch base differs or the baseline fails, stop and report before editing.

### Task 2: Upgrade SheetJS to official 0.20.3

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Verify: `tests/parser.test.ts`, `tests/google-api.test.ts`

- [ ] Run `npm install --save https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz` in the worktree.
- [ ] Verify `node -p "require('./node_modules/xlsx/package.json').version"` prints `0.20.3` and the lockfile resolves `xlsx` to the official CDN tarball.
- [ ] Run `npx vitest run tests/parser.test.ts tests/google-api.test.ts`, then `npm run typecheck`, `npm test`, `npm run build`, and `npm audit --json`. Require all tests/build/typecheck to pass and no `xlsx` advisory in the audit result.

### Task 3: Remove agent-only assets from GitHub without deleting local files

**Files:**
- Modify: `.gitignore`
- Untrack: `.agent/`, `.agents/`, `.gemini/`, `.opencode/`, `.impeccable/hook.cache.json`

- [ ] Add these directory rules to `.gitignore`: `.agent/`, `.agents/`, `.gemini/`, `.opencode/`, `.impeccable/`.
- [ ] Run `git rm --cached -r -- .agent .agents .gemini .opencode .impeccable/hook.cache.json` in the worktree. Do not use filesystem deletion commands.
- [ ] Verify local paths still exist in the worktree and `git status --ignored --short` shows them ignored, while `git ls-files` no longer lists those paths.

### Task 4: Review, commit, and push only the requested public-repo changes

**Files:**
- Commit only: `.gitignore`, `package.json`, `package-lock.json`, deletions under the specified agent/cache paths.

- [ ] Run `git diff --cached --check` and inspect the complete staged diff. Confirm no other paths are staged.
- [ ] Run final `npm run typecheck && npm test && npm run build`; confirm all pass. Check `npm audit --json` has no `xlsx` vulnerability.
- [ ] Commit with message `chore: upgrade xlsx and prune agent assets`.
- [ ] Fetch `origin/preview`; confirm the new commit is a fast-forward from the remote branch. If remote advanced unexpectedly, stop and report instead of force pushing or overwriting.
- [ ] Push the commit to `origin/preview` and verify `git ls-remote origin refs/heads/preview` equals the pushed commit hash.
- [ ] Verify original checkout's `git status --short` and local agent/cache files remain unchanged.
