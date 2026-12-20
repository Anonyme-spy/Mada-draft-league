# Vercel & Neon Preview Setup — Changelog

Date: 2026-12-20

## Summary

Set up a dedicated Neon preview branch and Vercel Preview environment so preview deployments never share data or auth with production.

## Neon

- Created branch `preview` (`br-fancy-math-bhed6851`, compute `ep-noisy-butterfly-bhs8r4nj`) from `production`.
- Updated `.neon` to point at `preview`.
- Added trusted domains on `preview`:
  - `https://mdg-draft-league-git-preview-anonyme-spys-projects.vercel.app`
  - `http://localhost:3000`
- Registered Discord OAuth on `preview` (client ID `1584209751384784968`), matching `production`.
- `production` keeps its own compute `ep-billowing-moon-bhfvn8ar` and custom domain `https://mdg-draft-league.anonymespy.tech`.

## Vercel

- Installed Vercel CLI 69.6.0, installed the Vercel OpenCode plugin, linked local repo to `anonyme-spys-projects/mdg-draft-league`.
- Updated branch-scoped (`preview` git branch) environment variables to the preview Neon branch:
  - `DATABASE_URL`, `DATABASE_URL_UNPOOLED`
  - `NEON_BRANCH`, `NEON_BRANCH_ID`
  - `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`
- Added Preview variables:
  - `ADMIN_EMAILS` = the three organizer emails
  - `REVALIDATE_SECRET` (generated, 32+ bytes)
- Removed `.env*` from `.gitignore` (it hid `.env.example`); kept `.env`, `.env.local`, `.env.*.local`, `.vercel`.

## Verification (preview branch alias)

Base URL: `https://mdg-draft-league-git-preview-anonyme-spys-projects.vercel.app`

- `/connexion` → 200
- `/admin` → 307 (redirects to `/connexion`)
- `/api/me` → 200 `{"isAdmin":false}`
- `POST /api/revalidate` without secret → 401
- Discord sign-in → preview `neonauth` init (`ep-noisy-butterfly-bhs8r4nj`) → Discord authorize page 200 with `redirect_uri=https://ep-noisy-butterfly-bhs8r4nj.neonauth.c-10.eu-central-1.aws.neon.tech/neondb/auth/callback/discord`, no invalid-redirect error.

## Commits

- `f7d2619` — chore: phase 2 implementation (fix test)
- `357a812` — chore: ignore .vercel directory

## Follow-ups

- Delete the stale generic "Preview" env vars (they still point at production and are shadowed by the branch-scoped ones). Only other preview branches would use them.
- Authenticate the Vercel MCP server in OpenCode via `/mcps` → `vercel`.
- Finish the manual Discord login test on the preview URL.
