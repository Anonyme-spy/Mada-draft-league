# Public Repository Cleanup & SheetJS Upgrade — Design

## Intent

Upgrade the vulnerable SheetJS dependency and reduce GitHub-only clutter, while keeping existing local files and unrelated uncommitted work untouched. Publish only the scoped dependency and cleanup changes to `origin/preview`.

## Selected approach

Use the official SheetJS Community Edition `xlsx-0.20.3` tarball from `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz` and update `package.json` plus `package-lock.json`. Remove all tracked agent-tool folders (`.agent/`, `.agents/`, `.gemini/`, `.opencode/`) and the generated `.impeccable/hook.cache.json` from Git, while preserving their local copies and adding ignore rules so they do not return in later commits. This is the user's selected **leanest** public-repo cleanup scope.

## Alternatives considered

- Remove only generated cache files: preserves duplicate agent bundles in the public repo.
- Keep `.opencode` and remove only `.agent`/`.gemini`: smaller cleanup, but leaves tool-specific material and a 2.4 MB skill bundle public.
- **Selected:** remove all agent-only tool assets from GitHub; keep local assets on this machine. This makes the public repo focused on the app but removes these repo-provided agent instructions/commands for future clones.

## Scope and constraints

- Do not delete local files; untrack them and ignore their paths.
- Preserve all unrelated dirty files and do not stage them.
- Do not change application behavior beyond the SheetJS package upgrade.
- Test the existing XLSX parsing path, run `npm run typecheck`, `npm test`, `npm run build`, and verify `npm audit` no longer reports `xlsx` advisories.
- Commit only the dependency manifest/lockfile, `.gitignore`, and tracked agent-tool/cache removals; push that scoped commit to `origin/preview` only after reviewing the staged diff and confirming the remote branch can fast-forward.

## Risks

- Fresh clones will no longer contain the repo's agent-specific instructions, skills, hooks, or command. Existing local copies are preserved on this machine.
- The patched package is distributed as an official CDN tarball rather than the npm registry package; the lockfile must pin its URL and integrity.
- If `origin/preview` has advanced, stop rather than force-push or overwrite remote work.
