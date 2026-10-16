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
| `npm test` | Vitest |

CI (GitHub Actions) runs lint, type-check and tests on every push.

## Auth notes

- Sign-in uses an email magic link (no passwords). Supabase's built-in email sender is rate-limited and for development only: **configure a custom SMTP provider (for example Resend) before real users arrive.**
- Branded email: paste `supabase/templates/magic-link.html` into Supabase → Authentication → Emails → Magic Link. It uses `token_hash`, so links also work across devices. Without it, links only work in the browser that requested them.
- Expired or already-used links land on `/login?error=link_expired` with a message and the form to request a new one.
- "Try the demo account" signs in with `DEMO_USER_EMAIL` / `DEMO_USER_PASSWORD` (server-only env vars). Create that user and seed its data before launch (Milestone 6); until then the link shows a friendly "not set up yet" message.
