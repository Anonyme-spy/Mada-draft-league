# Ponytail Audit Remediation — Changelog

Date: 2026-12-28  
Branch: `preview`  
Plan: [2026-12-28-ponytail-audit-fixes.md](superpowers/plans/2026-12-28-ponytail-audit-fixes.md)  
Audit: [HANDOFF-PONYTAIL-AUDIT.md](HANDOFF-PONYTAIL-AUDIT.md)

## Summary

Implemented the audit's prediction and kickoff integrity fixes, DraftBot webhook hardening, Google Sheets failure handling, coach-link transaction cleanup, transaction proposal caching, and two build-warning fixes. Existing unrelated working-tree changes were preserved; no files were staged or committed.

## Changes

- **Prediction and kickoff integrity (`app/pronostics/actions.ts`, `app/admin/actions.ts`):** Server actions now use `getEffectiveLeagueData()` where an admin result override must affect whether a match is played. Added tests for predictions on overridden matches and kickoffs on finished matches.
- **League data failure behavior (`lib/league/data.ts`):** A live Sheets failure is thrown through the permanent cache instead of caching the pre-season fixture. Production serves in-memory last-good data when available and otherwise fails; the fixture fallback remains outside the cache for non-production use. Added cold-start, recovery, fixture-fallback, and last-good-data tests.
- **DraftBot webhook (`app/api/revalidate/route.ts`, `lib/webhook/draftbot.ts`):** Shared the constant-time `safeEqual` helper. Existing route hardening checks secret and timestamp freshness before reading the body, accepts malformed or empty but validly signed payloads with `200` and optional metadata, and schedules refresh via `after()`. Route tests cover these behaviors and preserve Bearer auth.
- **Google Sheets logo fetch (`lib/sheet/google-api.ts`):** A failed Setup logo request now logs and throws rather than accepting a partial snapshot. Added a non-2xx regression test.
- **Coach-link repository (`lib/coach-links/repository.ts`):** Unified reject and revoke transactions through `transitionCoachLinkToRejected()` and replaced `any` row types with typed query results. Added repository tests.
- **Transaction proposals (`lib/league/transactions-repo.ts`):** Cached proposal listings indefinitely with the `proposals` tag and invalidated the cache after successful creation or review. Added repository tests.
- **Build polish (`app/layout.tsx`, `lib/sheet/xlsx-fixture.ts`):** Set `metadataBase` for share metadata and marked the dynamic fixture file read with Turbopack's ignore comment to remove the project-wide tracing warning.
- **Test script:** Confirmed `scripts/test-revalidate.sh --draftbot` signs and sends the DraftBot request; no additional change was needed in this pass.

## Verification

- `npm run typecheck` — **PASS**
- `npm test` — **PASS** (22 test files, 151 tests)
- `npm run build` — **PASS** (Next.js 16.5.3; no build warnings reported)

## Remaining follow-ups

- `xlsx` remains at **0.18.5**; the planned upgrade to SheetJS's patched 0.20.3 tarball was not completed in this pass, so its reported dependency advisories remain to be addressed.
- Agent skill directories were not removed or consolidated. Their tool-specific configs are distinct; review the duplicate skill copies separately before any cleanup.
- Live signed DraftBot delivery was not tested. `DRAFTBOT_WEBHOOK_SECRET` remains for the user to configure when preparing production; do not treat webhook delivery as production-verified until then.
