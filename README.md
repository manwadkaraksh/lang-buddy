# Lang Buddy

A web app for English speakers learning German from A1: a structured course, an AI tutor, and a personal vocabulary and notes system. See [PRD.md](PRD.md) for the full product spec.

**Status:** Milestone 1 (foundations): magic-link auth, onboarding, profile, app shell.

## Stack

Next.js (App Router) · React · TypeScript (strict) · Tailwind + shadcn/ui · Supabase (Postgres, Auth, RLS) · Vitest

## Run locally

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the values (never commit this file).
3. Apply `supabase/migrations/0001_profiles.sql` (Supabase dashboard → SQL Editor → paste → Run).
4. In Supabase → Authentication → URL Configuration, set Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/confirm` to Redirect URLs.
5. `npm run dev`

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest |

CI (GitHub Actions) runs lint, type-check and tests on every push.

## Auth notes

- Sign-in uses an email magic link (no passwords). Supabase's built-in email sender is rate-limited and for development only: **configure a custom SMTP provider (for example Resend) before real users arrive.**
- Links work in the browser that requested them. To make them work across devices, change the Supabase "Magic Link" email template link to
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`.
