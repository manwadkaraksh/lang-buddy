# Lang Buddy

A web app for English speakers learning German from A1: a structured course, an AI tutor, and a personal vocabulary and notes system. See [PRD.md](PRD.md) for the full product spec.

**Status:** Milestone 1 (foundations): magic-link auth, onboarding, profile, app shell.

## Stack

Next.js (App Router) · React · TypeScript (strict) · Tailwind + shadcn/ui · Supabase (Postgres, Auth, RLS) · Vitest

## Run locally

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the values (never commit this file).
3. Apply the files in `supabase/migrations/` in order (Supabase dashboard → SQL Editor → paste → Run).
4. In Supabase → Authentication → URL Configuration, set Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/confirm` to Redirect URLs.
5. `npm run dev`

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run lint` | ESLint with jsx-a11y accessibility rules; fails on any warning |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run test:e2e` | Playwright smoke tests plus axe accessibility checks (first time: `npx playwright install chromium`) |

CI (GitHub Actions) runs lint, type-check and unit tests, plus Playwright and axe checks in a separate job, on every push and pull request. The e2e job uses placeholder Supabase values and only covers signed-out pages; signed-in flows need a test Supabase project and are not covered yet.

## Auth notes

- Sign-in uses an emailed code typed into the sign-in screen (the email also carries a link, as a fallback) or Google (shown when `GOOGLE_SIGN_IN=true`); there are no passwords. The code length in `lib/auth/errors.ts` (`CODE_LENGTH`) must match Supabase's Email OTP Length setting. Supabase's built-in email sender is rate-limited and for development only: **configure a custom SMTP provider (for example Resend) before real users arrive.**
- Branded email: paste `supabase/templates/magic-link.html` into Supabase → Authentication → Emails → Magic Link. It uses `token_hash`, so links also work across devices. Without it, links only work in the browser that requested them.
- Expired or already-used links land on `/login?error=link_expired` with a message and the form to request a new one.
- "Try the demo account" appears **only in local development** (`npm run dev`). It signs in with `DEMO_USER_EMAIL` / `DEMO_USER_PASSWORD` (server-only env vars in `.env.local`). Create that user in Supabase (Authentication → Users, auto-confirmed); without it the link shows a friendly "not set up yet" message. On a deployed site the link is not shown, so those two variables are not needed there.
