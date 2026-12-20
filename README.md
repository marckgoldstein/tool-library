# Tool Library

Repository for the distributed co-operative tool library website.

An invite-only, trust-based web app for lending tools and gear within a group: list items, request dates, owner approves, hand off, return, owner confirms. No money changes hands. This repo is the v0.1 friends-and-family pilot.

- **Requirements:** PRD v1.0 (signed off Nov 25, 2026) — stories S1–S24, decisions D1–D37.
- **Status:** All 24 v1 stories are built and on `main` (M1–M6). Not deployed: hosting (T1) isn't chosen yet, so email and photo storage still run on local stand-ins.

## Stack

| Part | Choice | Decision |
| --- | --- | --- |
| App | Next.js 16 (App Router), React 19, TypeScript | D25 |
| Database | PostgreSQL 16 via Drizzle ORM; SQL migrations in `drizzle/` | D36 (replaces Prisma in D25) |
| Sign-in | Auth.js v5 email magic link, database sessions, invite-only | D27, D7 |
| Email | `dev` transport writes to `email_log` and `/dev/mailbox`; Resend later | T5 |
| Photos | `local` driver under `.data/uploads`, resized and EXIF-stripped with sharp; Cloudflare R2 later | D32 |
| Tests | Vitest (rules and services against real Postgres), Playwright (desktop and mobile) | D35 |

## Run it locally

Requires Node 22+ and PostgreSQL 16.

```bash
cp .env.example .env            # then set AUTH_SECRET (openssl rand -base64 32)
createuser -P toollib           # password: toollib (or change DATABASE_URL)
createdb -O toollib toollib_dev
createdb -O toollib toollib_test
npm install
npm run db:migrate
npm run db:seed                 # pilot group, admin, members, categories, sample loans
npm run dev
```

Sign in as `olivia@example.test`, `ben@example.test`, `oscar@example.test`, or `admin@example.test`. No email is sent in development: open **http://localhost:3000/dev/mailbox** and click the link.

## Test

```bash
npm test          # unit and service tests (uses toollib_test, resets it)
npm run test:e2e  # browser tests: builds, starts on :3100, seeds toollib_test
npm run lint && npm run typecheck
```

CI runs all of these on every push and pull request (`.github/workflows/ci.yml`).

## Layout

```
src/
  app/                 pages and route handlers: sign-in, join, invite, profile, members, items,
                       threads, loans, admin, notices, dev mailbox
  auth.ts              Auth.js config: magic link, invite-only, rate limit
  db/                  schema.ts (all 17 tables), migrate, seed
  content/             canned message tree, categories, excluded items, notices
  server/loans/        rules.ts (pure) and service.ts (the only code that changes loan status)
  server/invitations/  suggest, approve, join (S1–S3)
  server/profiles/     contact details and profiles (S4, S5)
  server/members/      member admin (S6, second admin)
  server/items/        listings and search (S7–S9)
  server/threads/      canned-message threads and contact sharing (S10, S11)
  server/account/      account deletion (S21)
  server/email/        transport and notification emails
  server/storage/      photo processing and storage
drizzle/               SQL migrations (committed)
tests/unit/            Vitest
tests/e2e/             Playwright
tests/perf/            search timing check (T23)
```

## What's built

- **M1 Foundation:** schema and seed (T3, T10), loan service with every PRD section 5 transition and audit event (S22), magic-link sign-in (T4), local email and mailbox (T5), photo processing and local storage (T6), canned message catalog (T11).
- **M2 Join and profiles:** suggest someone, admin approves or declines, join from a single-use 7-day invite link (D37) with the required notices checkbox (S1–S3, T8); private contact details and profiles (S4, S5); remove a member and add a second admin (S6, T9).
- **M3 Listings and search:** list, edit, pause and delist items with photos and the exclusion list; keyword and category search within the group (S7–S9).
- **M4 Threads:** canned-message threads and contact sharing with a confirm step (S10, S11).
- **M5 Loan loop:** request, withdraw, approve or decline, pickup gate, picked up, returned, confirm the outcome, overdue badge, and a Loans page (S12–S20).
- **M6 Admin and account:** account deletion (S21), admin close for removed members (S23), admin take-down (S24), group-scoped photo and loan access, request rate limit (T14).

## Before launch

- Choose hosting (T1), then wire Resend email (T5), R2 photo storage (T6) and deploy (T7).
- Add a Content-Security-Policy header (left out of the T14 security pass).
- Legal review of the notices and disclaimer, a test backup restore, and the OWASP Top 10 review.
