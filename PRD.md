# PRD: Lang Buddy

Product requirements for the first version of a German learning web app. This file is written for Claude Code to build from. Read it fully before writing any code.

## How to work on this project (instructions for Claude Code)

- The owner is an experienced frontend developer (6+ years of React and web work) returning after a two-year break, and this is also a portfolio project. Skip frontend basics. Do explain backend, database, auth, AI API and audio concepts briefly the first time they appear, and explain the reasons behind architecture choices so the owner can discuss them in interviews.
- Build in the milestones listed under "Milestones". Finish one milestone, show how to try it, and stop for review before starting the next one.
- Before each milestone, write a short plan (files you will create, packages you will add) and wait for approval.
- Keep secrets out of the code. All keys live in `.env.local`, which is never committed. Never print a key.
- All calls to Claude, Azure and the Supabase secret key happen on the server (Next.js route handlers or server actions), never in the browser.
- Use the current official docs and SDKs for each service. For the Claude API, use the official `@anthropic-ai/sdk` package and check the current API docs (or the claude-api skill) rather than memory.
- Commit to git after each working step with a clear message.
- Prefer simple, readable code over clever code. Keep files small.
- Write tests for the logic that matters most: the quiz selection logic, the lesson converter and the lesson schema validation. Add Playwright smoke tests for sign-in, a lesson and a quiz.
- Treat this as portfolio-quality work: GitHub Actions CI (lint, type-check, tests) on every push, accessible components, good Lighthouse scores, and a clear README.

## 1. Product summary

**Name:** Lang Buddy. Use `lang-buddy` for the repository, package name and project folder.

A web app for English speakers learning German, starting at level A1. It combines a structured A1 course with an AI tutor and a personal vocabulary and notes system. Its edge over Duolingo and similar apps: learners bring sentences from their own class or life, get level-appropriate explanations, collect words with one tap, and get quizzes built from their own mistakes.

**First version scope:** English to German, level A1, web app that works on phone and desktop.

**Later (not in this version):** more native languages, more target languages, A2 and B1 courses, a placement test, graded writing, fully generated course paths, native phone apps.

## 2. Target user

- An adult English speaker learning German, often alongside a real class or for a move to Germany.
- Uses the app 10 to 30 minutes a day, often on a phone.
- Wants to understand why, not just memorise.

## 3. Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js (App Router), React, TypeScript (strict mode) |
| Styling | Tailwind CSS, shadcn/ui components |
| Database, auth, storage | Supabase (Postgres, Supabase Auth, Supabase Storage, Row Level Security) |
| AI | Claude API via `@anthropic-ai/sdk` |
| Audio | Azure AI Speech: neural text-to-speech (de-DE voices) and pronunciation assessment (de-DE), via the Speech SDK for JavaScript |
| Spaced repetition | `ts-fsrs` |
| Validation | `zod` |
| Markdown rendering | `react-markdown` |
| Tests | Vitest for logic; Playwright for one or two end-to-end smoke tests |
| Hosting | Vercel |

Use the latest stable versions at the time of setup.

## 4. Architecture

- The browser only talks to our Next.js server and to Supabase (with the publishable key, protected by Row Level Security).
- The Next.js server holds the secret keys and calls Claude, Azure and Supabase (secret key only where needed, for example seeding).
- Exception: for pronunciation practice, the server issues a short-lived Azure Speech token (from a `/api/speech/token` route), and the browser streams microphone audio directly to Azure using that token. The Azure key never reaches the browser.
- Generated audio clips are saved in Supabase Storage and reused. Each German sentence is synthesised once.
- Dictionary lookups are cached in the database. Each word is looked up once for all users.

## 5. Environment variables

Put these in `.env.local` (and later in Vercel project settings). Create `.env.example` with the names and no values.

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
ANTHROPIC_API_KEY=
AZURE_SPEECH_KEY=
AZURE_SPEECH_REGION=
```

If the Supabase project shows the older key names instead (anon key and service_role key), use those values in the same two variables.

## 6. AI usage (Claude)

Put all Claude calls in one module, `lib/ai/`, with one function per job, so models or providers can change in one place.

| Job | Model | Output |
| --- | --- | --- |
| Tutor chat | `claude-opus-5-5` | Streaming text, plus optional `suggest_note` tool calls |
| Word lookup (Word Collector and dictionary) | `claude-haiku-5-5` | Structured output (JSON schema) |
| Quiz question writing | `claude-haiku-5-5` | Structured output (JSON schema) |
| Translator | `claude-haiku-5-5` | Structured output: translation, word-by-word breakdown, grammar point |
| Lesson converter (quiz parsing, build-time only) | `claude-haiku-5-5` | Structured output |

Rules:

- Every system prompt includes the learner's level (A1 for now) and tells Claude to keep explanations at that level, in simple English, and to always give nouns with article and plural (for example *der Tisch, die Tische*).
- Use structured outputs (a JSON schema in `output_config.format`) for anything the app saves or renders as data. Validate the result with zod as well.
- Do not use forced tool choice (`tool_choice` of type `any` or `tool`); it is not supported on these models. Use `auto` and describe in the system prompt when to call the tool.
- Stream tutor replies to the UI.
- Log token usage per call to the console in development, so costs can be measured.
- Handle errors kindly in the UI ("The tutor is busy, try again"), and handle a `refusal` stop reason.

### 6.1 The `suggest_note` tool

During tutor chat, Claude can call `suggest_note` when it explains a rule worth keeping.

- Before each tutor call, the server runs a Postgres full-text search over system notes using the learner's message, and includes the top 5 matches (id, title, one-line rule) in the system prompt.
- Tool input: either `{ "existingNoteId": "..." }` to point to a system note, or `{ "title", "rule", "examples": [...], "topic" }` to draft a new personal note.
- The UI shows a "Save this note?" card under the reply. Nothing is saved until the learner taps Save. Saving a system note creates a bookmark in `saved_notes`; saving a draft creates a personal note with `source = 'chat'`.

## 7. Data model

All user-owned tables have `user_id` referencing `auth.users`, Row Level Security enabled, and policies so users can only read and write their own rows. Content tables (`modules`, `lessons`, `lesson_items`, system rows in `notes`, `dictionary_entries`) are readable by any signed-in user and writable only with the secret key.

| Table | Purpose | Key columns |
| --- | --- | --- |
| `profiles` | One per learner | `id` (= auth user id), `display_name`, `native_language` ('en'), `target_language` ('de'), `level` ('A1'), `daily_goal_minutes`, `created_at` |
| `modules` | Course modules | `id`, `language`, `level`, `number`, `title`, `summary` |
| `lessons` | Lessons | `id` (e.g. `a1-m01-l01`), `module_id`, `number`, `title`, `goal`, `blocks` (jsonb), `updated_at` |
| `lesson_items` | Vocabulary and key sentences per lesson | `id`, `lesson_id`, `german`, `article`, `plural`, `english`, `example`, `audio_path` |
| `lesson_progress` | Progress per learner per lesson | `user_id`, `lesson_id`, `current_block`, `quiz_score`, `completed_at` |
| `words` | The learner's Wortschatz | `id`, `user_id`, `german`, `lemma`, `article`, `plural`, `part_of_speech`, `english`, `example`, `source` ('chat', 'lesson', 'dictionary', 'translator'), `created_at` |
| `reviews` | FSRS schedule per saved word | `word_id`, `user_id`, FSRS card fields (`due`, `stability`, `difficulty`, `reps`, `lapses`, `state`, `last_review`) |
| `notes` | System and personal notes | `id`, `owner_id` (null = system note), `title`, `rule`, `body` (markdown), `examples` (jsonb), `exceptions`, `topic`, `level`, `tags` (text[]), `source` ('system', 'chat', 'lesson', 'manual'), `lesson_id`, `search` (tsvector), `created_at` |
| `saved_notes` | Bookmarks of system notes | `user_id`, `note_id`, `created_at` |
| `quiz_attempts` | Every quiz answer | `id`, `user_id`, `word_id` or `note_id` or `lesson_id`, `question_type`, `correct`, `answered_at` |
| `speaking_attempts` | Every pronunciation try | `id`, `user_id`, `reference_text`, `accuracy`, `fluency`, `completeness`, `pron_score`, `flagged_words` (jsonb), `created_at` |
| `dictionary_entries` | Cached lookups shared by all users | `lemma`, `article`, `plural`, `part_of_speech`, `english`, `forms` (jsonb), `example`, `source` |
| `chat_messages` | Tutor chat history | `id`, `user_id`, `conversation_id`, `role`, `content`, `created_at` |

Use Supabase migrations (SQL files under `supabase/migrations/`) for every schema change.

## 8. Features and acceptance criteria

### 8.1 Account and profile
- Sign up and log in with an email magic link (no passwords) using Supabase Auth. Supabase's built-in email sender is fine for development; note in the README that a custom SMTP service (for example Resend) must be configured before real users arrive.
- First-time onboarding asks for name and daily goal; level is A1 in this version.
- **Done when:** a new user can sign up, log out, log in again and see their name.

### 8.2 Tutor chat
- A chat screen where the learner can ask anything or paste a sentence from class.
- When a sentence is pasted, the tutor gives a translation, a word-by-word breakdown and names the grammar point, all at A1 level.
- Replies stream in. History is saved and shown when the learner returns.
- Every German word in a reply is tappable (see 8.3).
- **Done when:** pasting "Ich gebe dem Mann das Buch." returns a translation, a breakdown that names the dative and the accusative, and articles for each noun.

### 8.3 One-Click Word Collector
- Tapping or selecting a German word anywhere (chat, lessons, notes, translator) opens a small card: base form, article, plural, part of speech, English meaning, an example sentence, and a play button.
- Lookups use the word plus its sentence for context. Check `dictionary_entries` first; call Claude only on a miss, then cache the result.
- A "Save to Wortschatz" button saves it and creates its FSRS review card.
- **Done when:** tapping "Büchern" in a sentence shows *das Buch, die Bücher*, and saving it makes it appear in the Wortschatz.

### 8.4 Wortschatz (vocabulary log)
- A list of saved words with search, filter by source and by article, and sort by date or by "needs practice".
- Each row shows article (colour-coded: der blue, die red, das green), plural, meaning and a play button.
- **Done when:** saved words appear here and can be deleted.

### 8.5 Dictionary
- A search box. Results show article, plural, forms, meaning, a level-appropriate note and an example, with play and save buttons.
- Data comes from the `dictionary_entries` cache, filled by Claude lookups. (Later: import Wiktionary data from kaikki.org; attribute Wiktionary, CC BY-SA.)
- **Done when:** searching "Zeitung" shows *die Zeitung, die Zeitungen*.

### 8.6 Translator
- A text box (up to about 500 characters) with a direction switch (English to German, German to English).
- Returns the translation, a word-by-word breakdown and the grammar point. Every German word is tappable.
- **Done when:** both directions work and words can be saved from the result.

### 8.7 Notes (Grammar Guide and My notes)
- A Notes screen with two tabs: Grammar Guide (system notes) and My notes (personal notes and bookmarked system notes), plus search and topic filters (Articles, Cases, Verbs, Word order, Plurals, Pronunciation, Other).
- A note card shows the rule in one line, the body, examples with play buttons, exceptions, and buttons: Save (for system notes), Edit and Delete (for personal notes), Quiz me.
- Learners can create a personal note by hand.
- Chat suggestions work as described in 6.1.
- System notes are seeded from files in `content/notes/` (one JSON or Markdown file per note), written from the course's Watch out lists and rule boxes. Rules must be honest: say "almost always" where there are exceptions, and list the exceptions.
- **Done when:** a learner can browse system notes, bookmark one, accept a chat suggestion, and write their own note.

### 8.8 Adaptive Quiz Generator
- One button: "Quiz me". It builds a 10-question quiz from the learner's words and notes.
- Selection: first words that are due in FSRS, then words with the most wrong answers, then the most recently saved, up to 10. This logic is plain TypeScript, not AI, and has unit tests.
- Question types: multiple choice meaning, choose the article (der/die/das), fill in the blank, type the plural. Claude writes the question text and wrong options; the app knows the right answers.
- After each answer: instant feedback with a short explanation. Each answer is saved in `quiz_attempts` and updates the FSRS card.
- **Done when:** a learner with at least 10 saved words can finish a quiz, and words answered wrong come back sooner.

### 8.9 A1 course (lessons)
- Source content: the German A1 Course Path doc, 9 modules and 70 lessons, exported as one Markdown file per module into `content/source/de-a1/module-01.md` to `module-09.md`.
- Each lesson in the source has: a heading "Lesson N: Title", a line with the playlist position and a Goal, a Scene (dialogue table), a language explanation section (text, tables and bold rule paragraphs), More examples, Watch out, Fun fact, Quiz (8 questions), Answers and explanations, How did you do?, and a Real-world task.
- **Converter script** (`scripts/convert-lessons.ts`): splits each module file by lesson and section headings, turns each section into a block, and uses Claude (structured output) only to turn each quiz and its answers into question objects. Output: one JSON file per lesson in `content/lessons/de-a1/`.
- **Lesson schema** (zod) with block types: `header`, `scene` (lines with speaker, German, English), `explanation` (markdown), `table` (title, columns, rows), `examples` (German, English), `watch_out` (items, each optionally linked to a note id), `fun_fact`, `quiz` (questions with kind, prompt, options, answer, explanation), `result` (score bands and messages), `task`. The converter fails with a clear message if a lesson doesn't match.
- **Seed script** (`scripts/seed.ts`): upserts modules, lessons, lesson items and system notes into Supabase using the secret key. Safe to run again.
- **Course map screen:** modules as chapters, lessons as a path with a progress ring each, and "Continue where you left off".
- **Lesson player screen:** one block per step with Back and Continue, a progress bar, and a drawer listing all lessons so learners can jump anywhere. One React component per block type, chosen by a `LessonPlayer` component.
- Scene lines and examples have play buttons. Every German word is tappable (8.3).
- The quiz block is interactive: one question at a time, instant feedback with the explanation, score saved in `lesson_progress`.
- **Done when:** all 70 lessons convert and validate, and a learner can complete Lesson 1 of Module 1 end to end with progress saved.

### 8.10 Audio: listening
- A play button on words, example sentences, scene lines and note examples.
- Audio is generated with Azure neural text-to-speech (de-DE voices), saved to Supabase Storage on first play, and reused afterwards. The cache key is the text plus the voice name, so the same sentence in two voices is stored twice.
- **One voice per character.** The course has a recurring cast, and each character always speaks with the same voice. Keep the mapping in one config file, `lib/audio/voices.ts`, so it is easy to change after listening in Azure's Voice Gallery. Starting picks (chosen by gender only, to be checked by ear):

  | Speaker | Who they are | Voice |
  | --- | --- | --- |
  | Narrator (words, examples, notes, anything without a speaker) | The app's own voice | `de-DE-KatjaNeural` |
  | Maya | The learner, new in Berlin | `de-DE-LouisaNeural` |
  | Jonas | Her flatmate from Hamburg, very casual | `de-DE-KillianNeural` |
  | Frau Schulz | Retired neighbour, polite and formal | `de-DE-ElkeNeural` |
  | Herr Öztürk | Runs the corner shop, warm and chatty | `de-DE-ConradNeural` |
  | Lena | Maya's colleague from Munich | `de-DE-AmalaNeural` |

- Scene lines carry a `speaker` field from the lesson data; the player looks up the voice from that name. A speaker not in the list (a waiter, a ticket officer) gets a fallback voice by gender if the lesson data gives one, otherwise `de-DE-BerndNeural` for unknown speakers, and the converter logs every unmapped speaker name so new characters can be added to the config.
- Show the speaker's name and a small avatar or initial next to each scene line, so learners connect the voice to the person.
- **Done when:** pressing play twice on the same sentence only calls Azure once, and a scene between Maya and Jonas plays in two different voices.

### 8.11 Audio: speaking practice
- On scene lines and examples, a microphone button: the learner reads the sentence aloud.
- Uses Azure pronunciation assessment (locale `de-DE`, scripted mode with the sentence as reference text, hundred-mark grading, word granularity).
- Shows the overall score, accuracy, fluency and completeness, and highlights words flagged as mispronounced or omitted. Saves to `speaking_attempts`.
- Note: prosody scores and named phonemes are available only for en-US, so do not show them for German.
- **Done when:** reading a sentence returns scores and highlights a deliberately skipped word.

### 8.12 Progress
- A progress screen: lessons completed per module, words saved (total and this week), quiz accuracy by topic, average pronunciation score over time, and a daily streak.
- **Done when:** the numbers match the learner's activity.

## 9. Screens and navigation

Bottom navigation on phones, sidebar on desktop: **Today** (the home screen: the next lesson to continue, words due for review, one speaking exercise, and the streak; this is what makes the app more than a chat box, so it opens first), **Learn** (course map), **Chat**, **Wortschatz**, **Notes**, **Practice** (quiz, speaking), and a top-bar search that opens the dictionary. The translator is reachable from the Chat screen and the dictionary search.

Design: clean and calm, mobile first, large tap targets, light and dark mode. Use shadcn/ui components.

## 10. Non-functional requirements

- **Security:** Row Level Security on every table; secret keys only on the server; rate-limit AI routes per user (for example 30 tutor messages per hour) to protect costs.
- **Performance:** cache dictionary lookups and audio; stream chat.
- **Accessibility:** keyboard usable, labelled buttons, good contrast.
- **Cost logging:** log Claude token usage and Azure characters per request in development.

## 11. Milestones

1. **Foundations:** create the Next.js project (starting from Supabase's official template, `npx create-next-app -e with-supabase`, is fine), Tailwind, shadcn/ui, Supabase client setup, auth screens, profile, layout and navigation, first Supabase migration, deploy to Vercel.
2. **Chat, Word Collector, Wortschatz, dictionary, translator, My notes:** sections 8.2 to 8.7 (personal notes and chat suggestions; the Grammar Guide content comes in milestone 4).
3. **Quizzes and progress:** sections 8.8 and 8.12.
4. **Course and Grammar Guide:** section 8.9 (converter, schema, seed, course map, lesson player; start with Module 1, then the rest) and the system notes in 8.7.
5. **Audio:** sections 8.10 and 8.11.

Stop for review after each milestone.

## 12. Portfolio deliverables

- **README:** what the app does, a screenshot or short GIF, a live demo link with a demo account, an architecture diagram, the tech stack, key decisions and trade-offs (for example why FSRS, how audio and lookups are cached, how AI costs are capped), and how to run it locally.
- **docs/decisions/:** short decision records (one Markdown file per significant choice) written as choices are made.
- **CI badge** and test commands in the README.
- **Demo mode:** a seeded demo account with saved words, notes and progress, so a reviewer sees a lived-in app without signing up.

## 13. Out of scope for this version

Payments, social login (Sign in with Google and others, planned before launch), other languages, A2 and above, placement test, graded writing, generated course paths, native mobile apps, social features, admin dashboard (content is edited as files and re-seeded).

## 14. Open questions for the owner

- Final voice for each character (starting picks are in 8.10; listen in Azure's Voice Gallery and swap any you don't like).
