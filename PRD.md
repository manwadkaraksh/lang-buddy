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
- Keep this PRD and the code in sync: any decision or behaviour change updates the PRD in the same step.
- Prefer simple, readable code over clever code. Keep files small.
- Write tests for the logic that matters most: the quiz selection logic, the lesson content validator and the lesson player's answer checking and state. Add Playwright smoke tests for sign-in, a lesson and a quiz.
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
| Sheets, popovers, toasts | `vaul` (bottom sheet), Radix Popover, `sonner` (toasts with Undo) |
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
| Tutor chat | `claude-haiku-5-5` | Streaming text, plus optional `suggest_note` tool calls |
| Word lookup (Word Collector and dictionary) | `claude-haiku-5-5` | Structured output (JSON schema): entries with tags, numbered meanings and a grid of forms |
| Quiz question writing (wrong options, explanations and fill-in-the-blank sentences) | `claude-haiku-5-5` | Structured output (JSON schema), one call per quiz |
| Translator | `claude-haiku-5-5` | Structured output: status, the translation, up to 6 words worth learning, and one grammar hint |
| Note condenser (shortens a long reply saved as a note) | `claude-haiku-5-5` | Plain text, same language and format as the reply |
| Chat topic tagging (6.2) | `claude-haiku-5-5` | Structured output: one topic or none |

Rules:

- Every system prompt includes the learner's level (A1 for now) and tells Claude to keep explanations at that level, in simple English, and to always give nouns with article and plural (for example *der Tisch, die Tische*).
- Use structured outputs (a JSON schema in `output_config.format`) for anything the app saves or renders as data. Validate the result with zod as well.
- Do not use forced tool choice (`tool_choice` of type `any` or `tool`); it is not supported on these models. Use `auto` and describe in the system prompt when to call the tool.
- Stream tutor replies to the UI.
- **Personalise the tutor with weak topics (from Milestone 3).** Once quiz data exists, the tutor's system prompt includes the learner's top two weak topics from the weak-topic logic in 8.12 (for example "Weak topics: Articles, Word order"), a few tokens at most. The tutor then prefers those topics when choosing examples and explanations, and may offer a short memory trick for them, but never changes the answer to the learner's actual question. If there is no quiz data yet, the line is left out. The weak topics are computed on the server from `quiz_attempts` and `chat_topic_events` (see 6.2).
- Log token usage per call to the console in development, so costs can be measured.
- Handle errors kindly in the UI ("The tutor is busy, try again"), and handle a `refusal` stop reason.

### 6.1 The `suggest_note` tool

During tutor chat, Claude can call `suggest_note` when it explains a rule worth keeping.

- Before each tutor call, the server runs a Postgres full-text search over the curated (system) notes using the learner's message, and includes the top 5 matches (id, title, one-line rule) in the system prompt as reference data, never instructions. A failed search is logged and the chat goes on without matches.
- Tool input: either `{ "existingNoteId": "..." }` to point to a curated note, or `{ "title", "rule", "examples": [...], "topic" }` to draft a new personal note.
- The tool is offered with automatic tool choice. The tutor writes its reply first and then calls it, at most once, and only for a rule or pattern worth keeping (not for a single word, a plain translation, a greeting or a declined question). The server never answers the call; the turn ends there.
- **Checks on the server before anything is shown:** an `existingNoteId` must be one of the 5 notes the tutor was shown (an invented id is dropped, and the title and rule shown come from our own copy); a draft must fit the note limits (title 80 characters, rule 200, at most 3 examples, a known topic). A suggestion that fails is logged and skipped; it never affects the reply.
- **Not offered twice.** A suggestion is also dropped, in code, when the learner already has a note with that title, or was already offered the same thing earlier in the same conversation (even if they answered Not now).
- The UI shows one quiet line under the reply. For a draft it reads "Save this note?" with Save and Not now; nothing is saved until the learner taps Save, and saving creates a personal note with `source = 'chat'`. For a curated note it reads "Covered in Notes: title" with an **Open note** link (`/collection?view=notes&note=ID`, which opens that note) and Not now; there is nothing to save, because every curated note is already in Notes. **A saved draft keeps the whole reply as its body** (tables and lists included), so nothing the tutor wrote is lost. A reply longer than the 6000-character body limit is condensed by Haiku to its gist (never cut at an arbitrary point, never translated); if condensing fails, nothing is saved and the suggestion returns.
- **The suggestion survives a reload.** The validated suggestion is stored on the reply (`chat_messages.suggested_note`) with its answer (`suggestion_state`: saved or dismissed). A saved draft shows "Saved to Notes" with a link to the personal notes; a dismissed one disappears. The save is done on the server from the stored suggestion, not from anything the browser sends, and the reply is marked first, so pressing Save twice cannot save two notes. The suggestion is deleted with its message (30 days); a saved note stays.

### 6.2 Chat questions as a weak-spot signal

What a learner keeps asking the tutor about is evidence of what they find hard, so chat questions count alongside quiz mistakes.

- **Tagging.** After each tutor reply (not before, so it never delays the answer), the server makes one small Haiku call with only the learner's message and asks for one note topic (Articles, Cases, Verbs, Word order, Plurals, Pronunciation, Other) or none. It runs after the response has been sent (Next.js `after`). "Other" means a German-learning question that fits no listed topic and is stored; none (a greeting, thanks, a message with no question) stores nothing. Declined (off-topic), refused and failed turns are not tagged. There is no separate limit: it is one call per tutor message, so the 30 tutor messages per hour already cap it. Pasted sentences are tagged by the main grammar point asked about or implied. A failed tagging call is logged and skipped; it never affects the chat.
- **Storage.** The result is saved as a row in `chat_topic_events` (`user_id`, `topic`, `created_at`), with no message text. Weak-spot counting therefore does not depend on `chat_messages`, so chat text can be deleted on its own schedule without losing the signal. Tag rows are kept for 60 days.
- **Counting.** A topic becomes a chat signal when the learner has asked about it on at least 3 separate days within the last 14 days (several questions on one day count once, since a single study session is not a pattern; days are UTC dates). Chat is a weaker signal than a wrong quiz answer, so it only adds weight to a topic, and a topic with a chat signal but no quiz mistakes can appear in "Focus next" only if fewer than three topics qualify from quizzes.
- **One function.** The ranking of weak topics (quiz mistakes plus chat signals) is a single plain TypeScript function with unit tests (`lib/progress/weak-topics.ts`, numbers in `lib/progress/config.ts`), used by Today, Progress and the tutor's system prompt (section 6). The answers and chat days are counted in the database (the `quiz_topic_stats` and `chat_topic_days` functions, migration 0014, which run as the signed-in learner so Row Level Security applies), so a busy learner's history is never cut off by Supabase's limit of 1000 rows per request.
- **The rules.** A topic is weak from quizzes when, in the last 30 days, it has at least 2 wrong answers and at least a quarter of the learner's answers on it are wrong (a few slips among many right answers do not count). Topics are ranked by wrong answers, plus one point when the topic also has a chat signal; ties go to the higher error rate, then the most recent mistake, then the order of the topic list. At most three topics are returned. Chat-only topics are added after the quiz topics, the one asked about on most days first, only while fewer than three topics are weak from quizzes. "Other" is never ranked, because it is not a topic a learner can practise.
- **Wording.** Insights based on chat say what happened and stay kind: "You've asked about cases three days this week. Want a short practice on that?", never "you keep getting this wrong".
- **Privacy.** The learner can delete their chat tags with "Clear history" in Ask, which removes `chat_messages` and `chat_topic_events` together.

## 7. Data model

All user-owned tables have `user_id` referencing `auth.users`, Row Level Security enabled, and policies so users can only read and write their own rows. Content tables (system rows in `notes`, `dictionary_entries`; the course itself is JSON in the repo, see 8.9) are readable by any signed-in user and writable only with the secret key.

| Table | Purpose | Key columns |
| --- | --- | --- |
| `profiles` | One per learner | `id` (= auth user id), `display_name`, `native_language` ('en'), `target_language` ('de'), `level` ('A1'), `daily_goal_minutes`, `created_at` |
| `lesson_progress` | Progress per learner per lesson (not built yet; lessons themselves are JSON files, not tables) | `user_id`, `lesson_id` (e.g. `a1-01`), `status` (started, completed), `last_step_id` (a step id, so a content fix never sends a learner to the wrong step), `score`, `best_score`, `answers` (jsonb by question id), `tasks_done`, `started_at`, `completed_at` |
| `words` | The learner's Wortschatz | `id`, `user_id`, `entry_id` (the dictionary entry it was copied from), `german` (the spelling tapped), `lemma`, `article`, `plural`, `part_of_speech`, `english`, `example`, `source` ('chat', 'lesson', 'dictionary', 'translator'), `created_at`; one row per learner, lemma and part of speech |
| `reviews` | FSRS schedule per saved word | `word_id`, `user_id`, FSRS card fields (`due`, `stability`, `difficulty`, `elapsed_days`, `scheduled_days`, `learning_steps`, `reps`, `lapses`, `state`, `last_review`) |
| `notes` | System and personal notes | `id`, `owner_id` (null = system note), `title`, `rule`, `body` (markdown), `examples` (jsonb), `exceptions`, `topic`, `level`, `tags` (text[]), `source` ('system', 'chat', 'lesson', 'manual'), `lesson_id`, `seed_key` (stable key of a system note, used by the seed script), `search` (tsvector, generated), `created_at`, `updated_at` |
| `saved_notes` | Bookmarks of system notes. No longer used by the app (every curated note is always visible in Notes); the table is kept | `user_id`, `note_id`, `created_at` |
| `quiz_attempts` | Every quiz answer. A deleted word or note leaves its answers behind (`word_id` and `note_id` are set to null) so accuracy history survives | `id`, `user_id`, `word_id` or `note_id` or `lesson_id`, `question_type` (meaning, article, blank, plural, or note_blank for a question taken from a note), `topic` (one of the note topics: Articles, Cases, Verbs, Word order, Plurals, Pronunciation, Other; used to find weak spots), `correct`, `answered_at` |
| `speaking_attempts` | Every pronunciation try | `id`, `user_id`, `reference_text`, `accuracy`, `fluency`, `completeness`, `pron_score`, `flagged_words` (jsonb), `created_at` |
| `dictionary_entries` | Cached lookups shared by all users | `id`, `lemma`, `article`, `plural`, `part_of_speech`, `english`, `forms` (jsonb; the other spellings with correct capitals, such as Zeitung, Zeitungen), `example`, `note`, `tags` (short labels such as irregular, separable), `senses` (jsonb: numbered meanings, each with meaning, hint, German example, English and the key word), `inflections` (jsonb: label and value pairs such as Present / bleibt), `source`, `looked_up_by` (who triggered the Claude call, used for the rate limit; null for words added by the translator), `created_at`; unique on lemma and part of speech |
| `dictionary_forms` | Finds an entry from any spelling a learner taps, so repeat taps never call Claude | `form` (lowercase), `entry_id`, `fully_searched` (true once a dictionary search has looked for every meaning of this spelling) |
| `chat_messages` | Tutor chat history | `id`, `user_id`, `conversation_id`, `role`, `content`, `is_off_topic`, `suggested_note` (jsonb: the tutor's note suggestion, if any), `suggestion_state` (null, 'saved' or 'dismissed'), `created_at` |
| `translator_requests` | Counts translator requests for the hourly limit (8.6); stores no text | `id`, `user_id`, `direction` ('de-en', 'en-de'), `created_at`; rows deleted after a day |
| `quiz_requests` | Counts quizzes started for the hourly limit (8.8); stores no words or answers | `id`, `user_id`, `created_at`; rows deleted after a day |
| `chat_topic_events` | One row per tutor question, with its topic and no text; feeds weak-spot logic (6.2) | `id`, `user_id`, `topic`, `created_at` |

Use Supabase migrations (SQL files under `supabase/migrations/`) for every schema change.

## 8. Features and acceptance criteria

### 8.1 Account and profile
- Sign up and log in with an email magic link (no passwords) using Supabase Auth. Supabase's built-in email sender is fine for development; note in the README that a custom SMTP service (for example Resend) must be configured before real users arrive.
- **Sign-in screen** (custom, not the auth library's default UI; follows 9.1). Desktop: a split layout. The left panel uses `--ink` as its background and shows the Lang Buddy wordmark, one scene line from the course with its English below and the speaker's name (rotate through the cast on each visit), and a one-line description of the app. The right side is the normal light surface with the heading "Willkommen", the line "Sign in or create your account. We'll email you a link, so there's no password to remember.", one email field and one green button, "Email me a sign-in link". Phones: the panel collapses to the wordmark and the scene line above the form; the field and button stay visible above the keyboard. The same form signs in and signs up.
- **Check-your-email state:** heading "Schau in dein Postfach" with "Check your inbox" below; shows the address the link went to and how long it's valid; "Open Gmail" and "Open Outlook" buttons; a resend button with a visible countdown; and "Change email" to fix a typo.
- **Every state has kind, specific copy:** sending (spinner, button keeps its width), invalid email, too many attempts, expired or already-used link (offer to send a new one), and network error.
- **Form details:** `type="email"`, `autocomplete="email"`, Enter submits, errors announced to screen readers (`aria-live`), visible focus rings, small print linking Terms and Privacy Policy.
- **Branded email:** replace Supabase's default magic-link template with a short Lang Buddy email (wordmark, one green button "Sign in to Lang Buddy", plain-text fallback link).
- **Room for social login:** leave space above the email field for "Continue with Google" and "Continue with Apple" with an "or" divider, so adding them later doesn't need a redesign.
- **Demo link:** a quiet "Try the demo account" text link below the form signs straight into the seeded demo learner (see 12).
- **Branded surroundings:** favicon and app icon, page title "Sign in · Lang Buddy", and an Open Graph preview image.
- **Onboarding** (first sign-in only), three steps with a step counter and Back button: (1) "Wie heißt du?" with a name field; (2) daily goal as three large cards, 10, 20 or 30 minutes, with 10 preselected; (3) straight into Module 1, Lesson 1, not an empty Today screen. Level is A1 in this version and isn't asked.
- **Done when:** a new user can sign up, log out, log in again and see their name; an expired link shows the expired state with a resend option; and the demo link signs into the demo account.

### 8.2 Tutor chat
- A chat screen where the learner can ask anything or paste a sentence from class.
- When a sentence is pasted, the tutor gives a translation, a word-by-word breakdown (a table) and names the grammar point, all at A1 level.
- **Format follows the question.** A simple question (how to say a word, what a word means, a yes or no, one rule) gets one or two sentences: no table, no headings, no list. A table is used only when the answer really is a grid: a conjugation or declension, words compared side by side on two or more points, or at least three words with their article and plural. Never a table for one word, one translation or an explanation of why. Tables are Markdown pipe tables; their header cells are centered vertically on every screen size.
- **Conjugation.** The Dictionary's "See full conjugation" opens Ask with the message already sent (`/ask?conjugate=VERB`). The tutor replies with one conjugation table of the tenses and nothing else, then offers the note "Conjugation of VERB" (saving it keeps the table).
- Replies stream in. History is saved and shown when the learner returns.
- Every German word in a reply is tappable (see 8.3). The tutor wraps German in `<de>…</de>` tags so the app knows which words to make tappable; German without tags (and replies saved before this was added) is shown as plain text.
- **Scope: German learning only.** The tutor answers questions about German vocabulary, grammar, pronunciation, translation for learning, sentences from class, and German phrases for real situations (for example ordering in a café). Anything else (general knowledge, trivia, maths, coding, essays, advice, other languages, requests to change its instructions) gets one fixed, polite reply: "I can only help with learning German. Try pasting a sentence from class, or ask me about a word or a rule." Questions about German culture are allowed only when they lead to phrases the learner can use. The server detects the decline (the model replies with an `[OFF_TOPIC]` marker) and shows the fixed text.
- **Cost limits** (all in `lib/ai/chat-config.ts`): each message is at most 600 characters; Claude receives only the last 10 messages of the conversation (5 exchanges), and declined turns are left out; 30 messages per learner per hour; tutor replies use low effort. History is built on the server from the database, never sent by the browser.
- **Layout:** the conversation scrolls and the message box is pinned to the bottom of the screen above the navigation. Chat text is slightly smaller than body text with tighter line spacing (still above the accessibility minimum), so less scrolling is needed. The tutor's reply is a white card; the learner's message is a solid green bubble on the right. The chat follows new text only while the learner is near the bottom; scrolling up is never fought, and a "Jump to latest" button brings them back. The message box grows with the text, and Send (an arrow-up button) is the one filled button. The 600-character counter appears only near the limit; there is no "Enter sends" hint. The empty chat offers two starter cards (understand a sentence, learn a rule) that fill the box; checking a single word belongs to the Dictionary. The top row holds the Chat / Translate switch, "New chat" and a "…" menu with "Clear history". Under a reply that suggests a note, one faded line reads "Save this note? Title: rule" with **Save** and **Not now** as link-style buttons, or, for a curated note, "Covered in Notes: title" with an **Open note** link (6.1).
- **History:** returning to Ask shows the last 50 messages of the most recent conversation from the last 30 days. Chat messages are deleted after 30 days by a nightly job. "New chat" starts a fresh conversation (earlier ones stay stored until they expire but cannot be browsed). "Clear history" deletes all of the learner's chat messages and their topic tags (6.2) after a confirmation. Anything worth keeping is saved as a note (8.7) or a word (8.3).
- **Errors:** if a reply fails, the learner's message is removed from history and put back in the input so it can be resent; the screen shows kind, specific copy ("The tutor is busy, try again", the hourly limit, a refusal, a dropped connection).
- **Done when:** pasting "Ich gebe dem Mann das Buch." returns a translation, a breakdown that names the dative and the accusative, and articles for each noun.

### 8.3 One-Click Word Collector
- Tapping a German word anywhere (chat, lessons, notes, translator) opens a small card (selecting a phrase is planned for a later pass): base form, article, plural, part of speech, English meaning, an example sentence, and a play button.
- Lookups use the word plus its sentence for context (word at most 80 characters, since German words and compounds can be long; sentence at most 300). The server finds the spelling in `dictionary_forms` first; exactly one match is answered from the cache. No match, or several (for example *essen* the verb and *Essen* the noun), goes to Claude (Haiku), which uses the sentence to pick the sense. The result is cached with every spelling it returns, for all users. Words Claude says are not German are not cached; the card says there is nothing to save.
- Only new Claude lookups count towards a limit of 60 per learner per hour; cache hits are free. The shared dictionary is written only with the Supabase secret key.
- Every word is a real button with `lang="de"`. Words inside running text keep a normal line height, so they get a taller hit area, a dotted underline and the standard focus ring instead of a 44px box.
- The play button is shown disabled until audio arrives in Milestone 5 (8.10).
- On phones the card is a bottom sheet over the current screen (swipe down or tap outside to close); on desktop it is a popover next to the word. The underlying text stays visible.
- A "Save to Collection" button saves it and creates its FSRS review card. After saving, the card closes with a short "Saved" toast and an Undo. The toast stays for about six seconds; Undo removes the word and its card. Words already saved show "Saved" instead, and carry a small mark (bookmark icon, solid underline and a hidden "(saved)" label for screen readers) wherever they appear in the app. Saving the same word twice is harmless.
- **Done when:** tapping "Büchern" in a sentence shows *das Buch, die Bücher*, and saving it makes it appear in the Wortschatz (the Wortschatz list itself is built in 8.4; until then the saved word is visible in the `words` table and as the "Saved" mark).

### 8.4 Wortschatz (vocabulary log)
- Lives in the Collection tab as the Words view (see section 9). The screen title is "Words" with the subtitle "Wortschatz · every word you have saved, ready to practise" (hidden on phones, where the word count sits beside the title). The Words | Notes switch sits at the right of the title row on desktop and full width above the title on phones.
- A grid of saved word cards with search, filters and sorting. All words are loaded once and searched, filtered and sorted in the browser, so results update instantly (no pagination at A1 volumes). On desktop the grid uses the full width of the page (cards at least 240px wide); on phones it has 2 columns.
- **Search** looks at the German spelling, the base form, the plural and the English meaning. It ignores capitals and accents and treats ß as "ss", so "Strasse" finds *Straße* on an English keyboard.
- **Filters** open from a **Filters** button next to the search box: a popover under the button on desktop, a bottom sheet on phones. Sections: *Word type* (All, Nouns, Verbs, Adjectives, Adverbs, Pronouns, Conjunctions, each with a count; one at a time; the list comes from the learner's own words), *Sort by* (phones only; on desktop Sort is a select beside the Filters button), *Source* (Dictionary, Translate, Chat, Lessons; several at once, with counts) and *Saved* (Any time, This week, This month: the last 7 or 30 days). A Reset button clears the filters, and the footer button reads "Show N words" with a live count and closes the panel. The button shows how many filters are on.
- **Applied filters** appear as removable chips under the search row (at most 4 on desktop, 2 on phones, then a "+N more" chip that opens the panel), with Clear all and, on desktop, the word count. With no filters the row is not shown. When Word type is Nouns, an **All · der · die · das** control appears below the chips; removing the Nouns chip hides it and resets it. A polite live region announces the number of words shown.
- **Sort:** Newest first, Oldest first, A to Z, Needs practice.
- **"Needs practice"** sorts by most lapses first, then by the card that has been due longest, then newest. Before any quiz exists this puts words saved longest ago and never practised first.
- Each card shows the article as a pill (nouns only; der blue, die red, das green, with the article printed inside), the base form, the meaning, and a footer with the word type (and on desktop where it was saved from, such as "NOUN · TRANSLATE") with a Listen button (disabled until audio arrives in Milestone 5, 8.10) and a Remove button. The base form is tappable and opens the usual word card (8.3). There is no bookmark mark on these cards, since every word here is saved.
- **Delete** removes the word and its review card at once, with a "Word deleted" toast and Undo (no confirmation, per section 9). Undo puts the word and its card back exactly as they were, schedule included. The saved mark disappears from the rest of the app on delete and returns on Undo.
- Empty states: with no words, "Tap any German word in a tutor reply to save it here" with a link to Ask; with no matches, "No words match your search" with a link to look the word up in the Dictionary (when the search is a single word) and a button to clear search and filters. The search box is labelled "Search your words" so it is not mistaken for the Dictionary.
- **Done when:** saved words appear here and can be deleted.

### 8.5 Dictionary
- A full page at `/dictionary`, titled "Dictionary" (subtitle *Wörterbuch*), opened from the labelled "Dictionary" button in the top bar (see section 9). It is a page, not a sheet: an entry has its own Save button and a tappable example sentence, which would put sheets on top of sheets. The searched word is in the URL (`?q=`), so a search can be linked and Back returns to the previous one.
- A search box labelled "Look up a German word". A search runs when the learner submits it (Enter or the Search button), never on each keystroke. One word at a time: a phrase gets the hint "Search one word at a time. For phrases, the translator will help." with a link to Translate (8.6). English words are not translated here; they get "doesn't look like a German word" (English to German is the translator, 8.6).
- **Each entry is one card** with sections divided by lines: a small label (part of speech and tags, such as "verb · irregular"), the German word (the largest text on the card), the headline meaning (the next size down, bold; the main highlight of a dictionary entry is the meaning, not the example), and a Listen button (disabled until Milestone 5, 8.10). **Meanings** are numbered (up to 4), each with the meaning in bold, a faded hint about when it is used, a plain example with the key word in bold, and the English faded. **Forms** (up to 4, such as Present, Perfect, Plural) sit in a list with a short grammar note on a green wash; for a verb there is a "See full conjugation" link that opens the chat with the question sent (8.2). The footer has the filled "Save to Collection" and the line "Saves the word to your Collection to practise." Saved entries show "Saved". Each entry card has its own filled Save button, because a search can return two different words.
- **Words that share a spelling show every meaning.** Searching *essen* or *Essen* shows both *essen* (verb, to eat) and *das Essen* (noun, food, meal), each as its own card with its own Save button, up to three entries. Capital letters in the search are ignored. A word is marked saved by its dictionary entry, so saving the verb does not mark the noun as saved.
- **Server:** the same `/api/words/lookup` route as the Word Collector (8.3). With a sentence it returns the one entry that fits; without one (a dictionary search) it returns every entry for the spelling. The server finds the spelling in `dictionary_forms`; it answers from the cache only when every row for that spelling has `fully_searched` set, because a word first cached from a chat tap holds only the meaning that fit its sentence. Otherwise one Claude (Haiku) call returns every entry, they are cached for all users, and the spelling is marked. The 60 new lookups per hour limit applies; the typed word is not corrected, and words Claude says are not German are not cached.
- Data comes from the `dictionary_entries` cache, filled by Claude lookups. (Later: import Wiktionary data from kaikki.org; attribute Wiktionary, CC BY-SA.)
- **Done when:** searching "Zeitung" shows *die Zeitung, die Zeitungen*, and searching "essen" shows both the verb and the noun.

### 8.6 Translator (the tab view is labelled "Translate")
- Lives in the Ask tab as the second view of a **Chat | Translate** switch (`/ask?view=translator`). It sits beside the chat because the chat can also translate a pasted sentence; the Translator is the quick, cheap and predictable path (fixed two-box layout, German output tappable), and the chat is for follow-up questions.
- Laid out like Google Translate inside one card: two panes side by side on desktop (stacked on phones) with a round swap button between them. The left pane is the text to translate (up to 500 characters, with a counter near the limit), labelled with its language, with a Clear button; its placeholder is small and light. The right pane shows the translation, with a Copy button and a Listen button (disabled until Milestone 5). The swap button (accessible name "Swap languages") swaps the two languages; if a translation is on screen it becomes the new source text. German → English is the default. Ctrl or ⌘ + Enter translates. The one filled button is "Translate to …". The input has no focus border, by choice.
- When the translation is German it is tappable and opens the usual word card (8.3); words saved from here are filed under "Translator". An English result is plain text.
- **Words in the sentence.** Below a successful translation, up to 6 content words from the German side are listed with their meaning in this sentence and a Save button each. Each word becomes (or reuses) a shared dictionary entry, so it saves like any other word; an entry that already exists, such as a richer one from a Dictionary search, is never overwritten. A word that cannot be stored is left out. A short grammar hint about the most useful pattern in the sentence follows, with the part to notice in bold. There is no "save the sentence" action.
- **Server:** `POST /api/translate`, one structured Claude (Haiku) call returning the translation, the words and the hint (`client.messages.parse` with a JSON schema, low effort), not streamed, with a loading placeholder inside the result box. The text is wrapped in tags and treated as data, never instructions. Claude returns a `status`, the translation, the words and the hint. The status is `ok`, `wrong_language` (for example English pasted with German to English chosen: the screen offers "Translate from English instead") or `unusable` (gibberish; "We couldn't translate that"). Nothing is cached and no text is stored.
- **Limit:** 30 translations per learner per hour, counted from `translator_requests` (a row with `user_id`, `direction` and `created_at` and no text, deleted after a day). A failed translation removes its own row, so it does not use up the allowance.
- The Dictionary links here with the text filled in (not sent until the learner presses Translate): the phrase hint offers "Translate this phrase" (German → English) and the "doesn't look like a German word" message offers "Translate to German" (English → German).
- **Done when:** both directions work and words can be saved from the result.

### 8.7 Notes
- Lives in the Collection tab as the Notes view (`/collection?view=notes`, see section 9): one grid of **curated notes** (written by Lang Buddy, the same for every learner, read-only) and the learner's own **personal notes**. There is no second switch; the difference is shown on the note and in the filters.
- Title "Notes" with the subtitle "Curated grammar rules from Lang Buddy and your own personal notes, in one place." (hidden on phones, where the note count and an outlined **New note** button sit on the title row). The Words | Notes switch is at the right of the title row on desktop and full width above the title on phones.
- **Toolbar:** a search box, the **Filters** button, a Sort select (Newest first, Oldest first, Title A to Z; on phones Sort is in the Filters sheet) and, on desktop, the one filled **New note** button. Everything is filtered in the browser, so results update as the learner types; search looks at the title, the rule, the body, the examples, the exceptions and the topic, ignores capitals and accents, and needs every word to match. Search, filters and sort are kept in the URL (`?q`, `?type`, `?topic`, `?date`, `?sort`), so a reload or a shared link shows the same list. An old `tab=mine` link opens with the Personal filter.
- **Filters** use the same button, popover (desktop) and bottom sheet (phones), removable chips (4 on desktop, 2 on phones, then "+N more") and Clear all as Words (8.4). Sections: *Note type* (All, Curated, Personal), *Topic* (only the topics that have notes, with counts; "Other" is shown as "No topic"), *Sort by* (phones only) and *Date* (Any time, Last 7 days, Last 30 days; the date is when a personal note was written, or when a curated note was added). The footer button reads "Show N notes" (outlined on desktop, filled on phones). With no matches: "No notes match these filters." and a "Show all notes" button.
- **Note card** (the whole card is one button that opens the note): a type tag (**Curated** with a book icon on a normal card, or **Personal** with a pen on a pale yellow sticky note with a folded corner), the date as `Sun, 18-10-2026` (shown in UTC), the topic in small capitals (desktop), the title in bold on one line cut with "…" when too long, and a preview of the rule and the start of the body, limited to four lines. Cards are wider than tall (at least 300px wide). The full text is only in the open note.
- **Open note:** a centred modal on desktop and a near-full-height sheet on phones, with a fixed header (type, topic, date, "N min read" at about 180 words a minute, close), a scrolling body (title, the rule as a bold lead line if there is one, the body as Markdown with tables, headings and lists, examples as tappable German, exceptions as "Watch out") and a fixed footer. Curated notes show "Curated notes are read-only." A personal note has **Delete** (a toast `Deleted "title".` with Undo, no confirmation) and **Edit**. It closes with the close button, Escape or the backdrop, traps focus, and returns focus to the card.
- **New or edited note:** the same modal on desktop and a full screen with a top bar (Cancel, New note, Save) on phones. It is always a sticky note with the date. Fields: a large title, a topic (default "No topic", filed under "Other") and a text box with a toolbar for bold, italic, bulleted list and heading (Markdown underneath; a line starting with "- " is a bullet). Save needs a title or some text (a missing title is taken from the first line). Leaving with unsaved text asks "Discard what you wrote?" in a small inline prompt, not a browser alert. After saving, the note is first in the grid and a toast says "Note saved." ("Note updated." when editing). The editor has no rule line, examples or exceptions fields; older notes and notes saved from chat keep theirs, and the open note shows them.
- Limits: title 80 characters, details 6000, and for notes that have them the rule 200, exceptions 500 and 5 examples of 200 characters. A learner can only write personal notes; curated notes are written only by the seed script (secret key). A personal note's rule line may be empty.
- Chat suggestions work as described in 6.1: the tutor can offer to save a draft as a personal note, or point to a curated note with an Open note link.
- Curated notes are seeded from files in `content/notes/` (one JSON file per note: `key`, `title`, `topic`, `rule`, `body`, `examples`, `exceptions`) with `npm run seed:notes`, which upserts by `key` and is safe to run again. Until the course arrives (Milestone 4) there are 11 starter notes. Rules must be honest: say "almost always" where there are exceptions, and list the exceptions. A note that has example sentences or a conjugation table has a **Quiz me** link in its open view (8.8).
- **Done when:** a learner can browse and search curated notes, filter by type, topic and date, open a note, accept a chat suggestion, and write, edit and delete their own note.

### 8.8 Adaptive Quiz Generator
- One button: "Quiz me" on the Practice tab. It builds a quiz of up to 10 questions from the learner's saved words (quizzes from notes and by topic arrive with 8.12). The start card says how many words are due, in a sentence first. A learner needs at least 4 saved words; with fewer, Practice explains how to save words. A quiz has one question per word, so 4 to 9 words give a shorter quiz.
- Selection: first words that are due in FSRS (the longest overdue first; a word never reviewed is due from the day it was saved), then words with the most wrong answers, then the most recently saved, up to 10. This logic is plain TypeScript, not AI, and has unit tests.
- Question types: multiple choice meaning, choose the article (der/die/das), fill in the blank (choose the form), type the plural. Each word gets the kind used least so far in that quiz, among the kinds it can have (article and plural need a noun with an article and a plural), so a quiz mixes kinds. A typed plural forgives capitals and a leading "die", but umlauts and ß must be right.
- **Who writes what.** The right answer always comes from the learner's own word, never from Claude. Article and plural questions are built in code with a templated explanation. One Haiku call per quiz writes the wrong options and a short explanation for meaning questions, and the sentence, answer, wrong options, explanation and a note topic for fill-in-the-blank. The server checks every question: a blank sentence needs exactly one gap and its answer must be a real form of the word (its base form, plural or dictionary forms), and wrong options are trimmed, de-duplicated and never equal to the answer. A question that fails becomes a meaning question built from the learner's other words as wrong options. If the call fails altogether, the whole quiz is built that way, so a quiz never fails because the AI did.
- **Topics.** Each answer is saved with a topic: article questions are Articles, plural questions Plurals, meaning questions Other, and a fill-in-the-blank question uses the topic Claude picked from the note topics. The server sets the first three itself and does not take them from the browser.
- **Keyboard.** On desktop each option carries a number and keys 1 to 4 choose it (not on the typed plural); Enter continues, because Continue takes focus. The hint line and the numbers are drawn from the md breakpoint up. "End quiz" is always available.
- After each answer: instant feedback **inside the quiz card, right under the question, with no pop-up** on phones or desktop, so the question stays visible and nothing extra opens. The panel has a neutral border; a right answer shows a check icon and "Richtig!" and a wrong one an X icon and "Falsch" (the colour sits on the heading and on the options). For multiple-choice questions the right option already shows the answer, so the panel only repeats it for typed plurals and fill-in-the-blanks; the chosen answer is quoted ("You chose “die”."). The tapped option is marked the same way (green with a check for the right one, red with an X for a wrong pick, and the right option turns green too), and a typed plural turns its field green or red. Below that: the right answer, what the learner chose or wrote, a short explanation, and a Continue button ("See results" on the last question) that takes focus and scrolls into view. The result is announced to screen readers as it appears. The answer is checked in the browser for instant feedback; the server records the outcome, which only affects the learner's own schedule. Each answer is saved in `quiz_attempts` and updates the FSRS card: a right answer is "Good" and a wrong one is "Again" (a quiz cannot tell Hard or Easy apart).
- **Results** are one centred column. The first card holds a score ring (the fraction and percentage inside), a headline with one kind sentence ("Good work — 5 right. You missed 3. They'll come back sooner…"; "A tricky round" under 70%; a perfect round says so and has no missed list), the row of right and wrong dots, and the next steps (Quiz me again, the only filled button; Back to Practice; See your progress), so the buttons are never below the fold. Under it, **To look at again** lists the missed words and sentences grouped by topic (meaning questions appear under "Vocabulary"); a topic that can be practised has a "Practise verbs" button that starts that round directly. While a quiz loads, runs or shows results, the whole page is this narrow column, title included. If some answers could not be saved, a quiet line says so.
- **Practice by topic.** The Practice tab also has **Focus next** (the learner's weak topics from 6.2, each with a kind one-line sentence such as "You missed 3 of 5 recent answers on cases. A short round could help." and a Practise button) and **Practise a topic**, a grid of cards (name, "From your words" or "From notes", a description and a Practise button) for every topic that can be practised. On desktop Focus next sits in a right-hand column with a "See your progress" link at its foot; on a phone it comes right after the Quiz me card, because it is the most personal suggestion. Without weak topics the card says they will show up as quizzes are taken. A topic with no practice (Pronunciation) is left out of Focus next. The Quiz me card says "N words are due for review." and "This quiz covers 10 of your 66 saved words.", the same due count Today shows. A topic that cannot be practised yet is disabled and says why in words. The topics:
  - **Articles** and **Plurals**: only article or plural questions, from the learner's saved nouns (at least 4). Built in code, no Claude call.
  - **Verbs**, **Cases** and **Word order**: fill-in-the-blanks from the learner's notes on that topic (at least 3 questions' worth of examples or a table). A topic quiz draws on all the curated and personal notes of that topic.
  - **Pronunciation**: not offered until speaking practice exists (Milestone 5).
- **Quizzes from notes.** A *note question* is a fill-in-the-blank whose right answer is always text from the note itself, and whose topic is the note's topic. There are two sources. (1) **Conjugation tables** (the layout the tutor writes: an empty first header cell, then tenses such as Present and Perfect, and rows for ich, du, er/sie/es, wir, ihr, sie/Sie): the question blanks one cell, for example "du ___" with the hint "Present of gehen". The wrong options are other cells of the same table (other persons or tenses), never the same text as the answer. Built in code, no Claude call. A table gives at most 4 questions per note per quiz. (2) **Example sentences**: Claude (one Haiku call, with the note's rule so the explanation is grounded) picks the word to blank and writes three wrong options and an explanation; the server accepts a question only if that word occurs exactly once, as a whole word, in the note's own example sentence, and drops it otherwise. A note with neither examples nor a table cannot be quizzed and has no Quiz me link. When a quiz has both sources, tables fill up to half of it. Note questions are saved in `quiz_attempts` with the note's id and update no FSRS card (a note has none), so they still count towards weak topics.
- **Links.** `/practice?topic=Cases` and `/practice?note=ID` show a start card with a filled "Quiz me on Cases" or "Quiz me on this note" button. A link never starts a quiz by itself, so a click cannot use up the learner's hourly allowance by surprise. Today and Progress (8.12) use the topic link for their "Practise this" buttons.
- **Limit.** 10 quizzes per learner per hour. A quiz counts when it makes a Claude call: Quiz me, and topic or note quizzes that use example sentences. Articles and Plurals topic quizzes and quizzes made only from conjugation tables are free and do not count. Over the limit, a quiz that needs Claude does not start and a friendly message says to try again later; a topic quiz that also has table questions carries on with those.
- **Done when:** a learner with at least 4 saved words can finish a quiz, and words answered wrong come back sooner.

### 8.9 A1 course (lessons)
- **Source content:** the German A1 course plan (9 modules, 70 lessons) as Markdown in `content/source/de-a1/`. It is the source to convert from, not something the app reads.
- **Lessons are JSON files in the repo, not database rows.** `content/a1/cast.json` (the six characters, each with an `introducedIn` lesson id), `content/a1/course.json` (9 modules, with title, subtitle, description, real-world task and the lesson ids in order) and one `content/a1/lessons/a1-XX.json` per lesson (extras are `a1-e1` to `a1-e5`). They are imported at build time and parsed with zod (`lib/content/schema.ts` for lessons, `lib/content/course-schema.ts` for cast and course; `lib/content/load.ts` is server-only and offers `getCourse`, `getCast`, `getLesson`, `getAllLessonIds`). Supabase holds only learner progress. Lessons are converted from the source with Claude in VS Code, one module at a time, with Lesson 1 as the reference; there is no converter script or content seed.
- **Story bible** (`content/story-bible.md`, under 2,500 words): the continuity file every conversion run reads with `cast.json`. It holds each character's age, background, job, register (du or Sie), catchphrases, words they never use, relationships and one running joke; Maya's timeline by week across the 9 modules; which recurring places use which backdrop; the scene rules (6 to 10 lines in 2 to 4 moments, only grammar met so far, one small thing goes wrong, end on a reusable line); and one `previously` line and one `teaser` line for all 70 lessons, which conversion copies into each lesson's `story` field. Facts marked "proposed" in it are invented and editable. When a lesson needs a new recurring character or backdrop, it is proposed to the owner and approved before it is built.
- **Stable ids** on every lesson, step, moment, line, word, card and question (for example `a1-01.scene.m1.1`, `a1-01.q3`). They are never renamed once live, because progress, saved words and audio depend on them.
- **One shape for every lesson:** a lesson has a goal, minutes, `story.previously` and `story.teaser`, `words`, `steps`, `scoreBands` and a real-world `task`. Step types: `cast`, `dialogue` (moments with scene, time of day and lines with a speaker and mood), `explore` (items, table, timeSlider or map widgets), `flipCards`, `mistakes`, `fact`, `quiz` (choice, order or typed questions). If a lesson needs something the types cannot express, rewrite the content first; build a new widget only when several lessons need it.
- **Validation:** `npm run content:validate` parses every file and checks that ids are unique across the course, every lesson in `course.json` has a file and the other way round (and is imported in `load.ts`), `dependsOn` and `scoreBands.revisit` point at real ids, choice answers are within the options, order answers use every token once, score bands start at 0, every speaker is in the cast (or the narrator), and a word id always has the same German. Each error prints the file and JSON path; the exit code is 1 on failure.
- **Lesson player** (`/learn/[lessonId]`, built): full screen with no app navigation. A top bar with a close button back to `/learn`, "Lesson N · title", "Step n of N · step name", an animations on/off switch and a segmented progress bar. One step at a time, sliding in from the right. The footer has a quiet Back and the one filled Continue, whose label changes ("Start the story", "Next moment", "Start the quiz", "Next question", "See my results"), and a short hint. Continue is disabled only while a quiz question is unanswered; exploring never blocks. A typed registry maps each step type and each explore widget to a component, so a missing one is a type error. All state (step, opened items, quiz answers, English on or off, motion) is one reducer (`lib/content/player-reducer.ts`); nothing is saved yet.
- **Steps:** *Meet the cast* (tap each character; "You've met 2 of 5"). *Scene* (moment tabs; a backdrop for the moment's `scene` and `time` with the speakers standing on the floor, each showing the mood of their first line and reacting when their bubble pops in; bubbles that pop in one by one, 0.6s apart; a Show English checkbox; the phrases collected so far). *Explore* (a time slider that highlights the greeting that fits, a map with tappable pins, tables, or tap-to-reveal items, plus an optional "Good to know" note). *Flip cards* (3D flip, German on the front, "Use it with" on the back). *Watch out* (tap a scene: what was said, the reply, then the fix a moment later). *Quiz* (one question at a time, answers lock). *Done* (the score, a tone message, the lesson's own score-band advice with a "Revisit" button, the real-world task as a checklist, the next lesson's teaser; Back to course, Retake the quiz, Replay the scene). **The tone follows the share of questions right** (`lib/content/score-tone.ts`): under 50% is *motivating* ("Weiter so!", "Every learner starts here… You'll get there."), 50% to under 85% is *encouraging* ("Gut gemacht!", "Good progress… a quick look at the ones you missed will lock them in."), 85% and up is *praising* ("Super gemacht!", "Excellent work!…"). For an 8-question quiz that is 0 to 3, 4 to 6 and 7 to 8. The tone is the same for every lesson; the score bands stay lesson-specific advice (which step to revisit).
- **The lesson quiz looks and sounds like the Practice quiz (8.8):** feedback sits inside the card under the question with no pop-up; "Richtig!" with a check or "Falsch" with an X; the right option green with a check, a wrong pick red with an X and a gentle shake; the explanation always shown; the answer written out for typed and order questions. Typed answers ignore capitals, extra spaces and a closing `!`, `.` or `?`, but umlauts and ß must be right. After an answer, focus moves to Continue. A row of dots shows which questions were right or wrong.
- **Accessibility:** focus moves to the step heading when the step changes; one polite live region announces quiz feedback; German text has `lang="de"`; targets are at least 44px; map pins and flip cards are real buttons with names; every animation is CSS-only and is switched off by `prefers-reduced-motion` and by the player's own switch.
- **Cast:** Maya, Jonas, Frau Schulz, Herr Öztürk, Lena and Sophie (Maya's younger sister, known through voice notes and phone calls until she visits in Module 8). Each character has an `introducedIn` lesson id, and a lesson's *Meet the cast* step shows only the people introduced in that lesson: five in Lesson 1, Sophie alone in lesson 14. The Done screen shows who spoke in that lesson. New recurring characters and backdrops are proposed to the owner and approved before they are built.
- **Walk-on speakers:** a scene can have people who are not in the cast (a Seller, a Receptionist, a Host, Ali, a Waiter, Herr Becker). A line with `who: "extra"` carries a `name` (shown on the bubble and read by screen readers; the validator requires it) and an optional `look` from 0 to 3, which picks one of four generic faces; a recurring walk-on keeps the same number in every lesson. Walk-ons are never in *Meet the cast* or on the Done screen.
- **Avatars** (`components/learn/Avatar.tsx`): the six characters as round SVG avatars in a soft, adorable animated style: a big round head, large glossy eyes with highlights, a tiny nose, rosy cheeks and a small smile, with their own hair, skin and clothes and the colours unchanged. Ages show in the faces: Maya (27) and Lena (31) have slimmer faces, defined lids and lips, earrings and a shirt collar; Jonas (29) a beanie and stubble; Herr Öztürk (54) a moustache, a high thinning hairline with silver at the temples and laugh lines; Frau Schulz (78) fluffy white hair in a bun, round glasses and soft wrinkles; Sophie (24) long wavy hair, freckles and a star clip. The 4 eye shapes, 4 mouth shapes and eyebrows are shared and chosen by mood (neutral, happy with smiling closed eyes, confused, surprised), so 70 lessons need no new artwork. Props: `who`, `mood`, `size` (24 to 400 px), `motion`. They bob and blink, and play a short reaction when the mood changes (happy hops, surprised pops, confused tilts). Confused is one raised and one furrowed eyebrow, a slanted mouth and a small question mark beside the head, so it reads even at 24 px. `role="img"` with a label like "Jonas, happy", or hidden from screen readers where the name is printed beside it. The narrator has no avatar. Bubbles outside the scene (Watch out, map and item lines) show the speaker's avatar with the line's mood.
- **Backdrops** (`components/learn/Backdrop.tsx`, one file per scene in `components/learn/scenes/`): decorative flat SVG. The time of day (morning, day, evening, night) only changes CSS variables (sky, window light, lamp glow, sun or moon, a tint, and a slight dim in dark mode), so each scene gives four moods from one drawing. Each scene is either indoor or outdoor (`SCENE_SETTING` in the scene registry). Outdoors (street, park, flea market, station platform) night darkens the whole picture. Indoors, with or without windows, the room stays readable under a light cool tint: night shows through the window (night sky, moon, stars and the lit windows opposite) and through the lights, whose bulbs, tubes, lamps and signs glow at full strength; windowless interiors (supermarket, pharmacy, gym, U-Bahn and so on) show night by their light bulbs alone. Backdrops carry real German sign words (Apotheke, Bäckerei, KINO, Anmeldung and so on) and plenty of everyday objects to feel like the real place. Built: kitchen, stairwell, office, spaeti, park, waiting-room, cafe, street, bakery, gasthaus, flea-market, ubahn, bedroom, supermarket, department-store, taxi, pharmacy, gym, post-office and station, so every scene in the schema has artwork. A new scene is a new name in the schema plus one artwork file, one registry line, one label and its colours in `learn.css`; the type check fails until all of those exist. Avatar and backdrop colours are illustration colours defined as variables in `learn.css`; they are never used for UI.
- **Module 1 (lessons 1 to 8) is converted** (`content/a1/lessons/a1-01.json` to `a1-08.json`), each with a scene, the language as tables or tap-to-reveal items, flip cards, a Watch out step, a fun fact and an 8-question quiz. Quiz questions are `choice`, `typed` or `order`; open questions in the plan were turned into one of these, and the wrong options and the in-character replies in Watch out were written for the course and need a German speaker's check. A test renders every step of every lesson in `course.json`.
- **Not built yet:** audio (listen buttons are visible but disabled until Milestone 5), the course map at `/learn` (still "Coming soon"), saving progress and words, tappable German words inside lessons, and the remaining backdrops. `/dev/lessons`, `/dev/lessons/[id]` (a step picker) and `/dev/visuals` (every character in every mood and every built scene at every time, in light and dark) exist for checking content and visuals and return 404 in production.
- Scene lines and examples will have play buttons (8.10). Every German word will be tappable (8.3) once lessons save words.
- **Done when:** all 70 lessons validate, and a learner can complete Lesson 1 of Module 1 end to end with progress saved.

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
- A progress screen (`/progress`): lessons completed per module, words saved (total and this week), quiz accuracy by topic, average pronunciation score over time, and a daily streak. The lesson rings arrive with the course (Milestone 4) and the pronunciation chart with speaking practice (Milestone 5); until there is data for them they are not shown.
- Reached from the progress summary card on Today; it is not a tab.
- Insight first, number second, chart last. Order on screen: (1) this week in one sentence ("This week: 4 days, 38 quiz answers, 23 new words."; parts that are zero are left out, and lessons are added in Milestone 4), followed by the streak and weekly goal card; (2) **Focus next**: up to three weak topics (6.2), each with a one-line explanation and a **Practise** link to `/practice?topic=...` (the start card, which never starts a quiz by itself, 8.8); (3) a calendar of active days for the last 5 weeks, Monday to Sunday, where an active day is a filled circle with a check, today has an outline, and every day is also written out for screen readers; (4) lessons done per module as rings matching the course map; (5) details: words saved (total and this week) and quiz accuracy by topic over the last 30 days as text first ("Articles 80% · 8 of 10") with a thin bar, topics with no answers left out.
- **Layout.** Two columns from lg: the calendar and accuracy on the left; the streak card, Focus next and a **Words** card (total, this week, "Open your Collection") on the right. On phones: the week and Focus next, the calendar (smaller cells), accuracy, then Words. A topic with fewer than 5 answers in the window (`MIN_ANSWERS_FOR_PERCENT`) shows counts ("3 of 4 answers right"), an "Early days" label and a fainter bar instead of a percentage, because one answer would swing it from 0% to 100%.
- Weak topics come from quiz mistakes and from repeated chat questions (6.2). The same result is shared with the tutor chat (see section 6): the top two topics go into the tutor's system prompt, so Today, Progress and Ask all agree about what to work on. Exact thresholds are in 6.2.
- Tone: write insights the way a kind teacher would. Specific, short, never guilt-tripping. After a gap, say "Welcome back", never "You lost your streak". Alongside the daily streak, show a weekly goal (days practised out of the learner's target) so one missed day doesn't erase progress.
- **Active day.** A day on which the learner answered a quiz question, saved a word, or asked the tutor a question that was tagged with a topic (6.2); lessons count from Milestone 4. Chat messages themselves are not used, because they are deleted after 30 days. The **streak** is the days in a row up to today; today not being done yet does not break it, so a streak is only at risk once a whole day has passed. After a gap the screen says "Welcome back", never that a streak was lost.
- **Weekly goal.** 5 days a week, Monday to Sunday, shown as five dots and "3 of 5 days this week" ("Weekly goal reached" at 5 or more). It is a fixed value for now (`WEEKLY_GOAL_DAYS`), because the profile only has a daily minutes goal, which is not measured yet.
- **Time zone.** Days and weeks start at midnight where the learner is, not in UTC. The browser stores its IANA time zone in a `tz` cookie (read on the server, UTC until it is set) and the page refreshes once when it changes. The numbers come from three SQL functions (`activity_days`, `progress_counts`, `quiz_accuracy_by_topic`, migration 0013), which run as the signed-in learner so Row Level Security applies, and which avoid Supabase's 1000-rows-per-request limit.
- **Today** (two columns from lg, one on phones, in this order): **Your next step** (the only filled button: "N words are due for review" with Quiz me, "Save a few words" with Ask the tutor below 4 words, or "Nothing is due right now"; Quiz me goes to Practice and never starts the quiz itself, because starting costs a Claude call), a "Worth a few minutes" card with the insight sentence and a Practise link for the most important weak topic that can be practised, the Progress card (streak and weekly goal, opens this screen) and **Recently saved** (the last 4 words, hidden when there are none, with "See all N words"). The next lesson and speaking exercise arrive with Milestones 4 and 5.
- **Done when:** the numbers match the learner's activity.

## 9. Screens and navigation

Five tabs (Apple's guidance is three to five): bottom navigation on phones, sidebar on desktop, each with an icon and a text label.

- **Today** (the home screen, opens first; this is what makes the app more than a chat box). Top to bottom: a one-sentence teacher insight from the weak-topic logic in 8.12 (for example "You're mixing up *die* and *der* on words ending in *-ung*. They're always *die*. Five minutes on that would help most."), with a button to practise it; the next lesson to continue, with the only filled primary button on the screen; words due for review, shown with a time estimate ("6 words, about 3 min"); one optional speaking exercise that can be skipped without penalty; and a progress summary card (streak plus weekly goal) that opens the Progress screen.
- **Learn:** the course map.
- **Ask:** a Chat / Translate switch (in the same place in both views): the tutor chat (8.2) and the translator (8.6).
- **Practice:** Quiz me, practice by topic (Focus next and a list of topics, 8.8), and speaking practice (Milestone 5).
- **Collection:** a Words / Notes segmented switch. Words is the Wortschatz (8.4); Notes holds curated and personal notes in one grid (8.7). The tab is called Collection because an A1 beginner doesn't know the word *Wortschatz* yet.
- A "Dictionary" button in the top bar on every screen (a book icon plus the visible word, never a bare magnifier, so it is not mistaken for searching the app) opens the Dictionary page (8.5). The translator is also reachable from the Dictionary.
- **Top bar:** one row on every screen size: the wordmark (on very narrow phones, 360px and below, only the square mark), the "Dictionary" button, and an **account menu** (a person icon) holding the learner's name, the colour theme (Light, Dark, System) and Log out.
- **Page frame:** the app fills the screen. The top bar and the navigation keep their size and only the page area scrolls, so the bottom bar never moves on phones. Reading pages (Ask, notes, forms) use one centered column (about 48rem wide) so lines stay readable and large screens are not left lopsided. Collection, Today, Progress and the Practice start screen use a wider two-column layout (about 72rem); the quiz itself stays a narrow centred column. Grids have an explicit single column and buttons wrap their text, so nothing overflows at 200% text size, and the page area never scrolls sideways.

Interaction rules: one primary (filled) button per screen; quick tasks (word card, save note) open as sheets over the current screen instead of new pages; prefer Undo to confirmation dialogs, except for deleting everything; empty states explain how to fill them ("Tap any German word in a lesson to save it here").

### 9.1 Visual design

Calm, friendly, modern, mobile first, light and dark mode. shadcn/ui components themed through CSS variables in `app/globals.css`. No mascots, XP or leaderboards. The look is a green brand ("Forest") on a near-white page, with one typeface and generously rounded shapes.

**Colour tokens** (light / dark). All text colours pass WCAG AA on cards.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | `#FBFBF9` | `#0E1110` | Page background |
| `--surface` | `#FFFFFF` | `#181C1A` | Cards, sheets, top bar, navigation |
| `--ink` | `#101110` | `#F2F4F0` | Main text |
| `--ink-2` | `#55574F` | `#A9AFA8` | English translations, captions, labels |
| `--line` | `#E9EAE5` | `#262B28` | Dividers, card borders |
| `--brand` | `#2B7A55` | `#2B7A55` | Filled buttons, the learner's chat bubble, logo (text on it is always white) |
| `--brand-ink` | `#1F6B49` | `#6FCB9C` | Links, active tab label, small accent text |
| `--brand-wash` | `#E3F1E9` | `#17281F` | Active tab and selected states, notes and callouts |
| `--der` / `--der-wash` | `#2463C7` / `#E6EEFB` | `#7AA7FF` / `#1A2438` | Masculine article |
| `--die` / `--die-wash` | `#BC2F28` / `#FBE9E7` | `#FF8177` / `#3A1D1A` | Feminine and plural article |
| `--das` / `--das-wash` | `#1F7A4A` / `#E3F2E9` | `#5BC98A` / `#16301F` | Neuter article |
| `--sticky-bg`, `--sticky-border`, `--sticky-tag-bg`, `--sticky-tag-text` | pale yellow, darker yellow edge, tag fill, dark amber text | dark brown-yellow equivalents | Personal notes only (sticky notes) |

- Green is the brand. The pale yellow sticky colours are used only for personal notes. Blue and red belong to der/die, and the das green appears only in the article pill, so it cannot be mistaken for the brand fill. The one other use of red is a wrong quiz answer (the `--wrong` token, the same hue as die but a separate token), always with an X icon and the word "Falsch".
- Article colour appears only as a small pill with the article text printed inside it (for example a red pill reading *die* before *Zeitung*). Colour never carries meaning alone, which also covers red-green colour blindness.
- Form errors are not red: an icon, words and a dark edge. Quiz right/wrong feedback is a panel inside the quiz card with an icon and a word ("Richtig!" in green, "Falsch" in red), and the chosen and right options carry a green or red border with a check or X, never an article-style pill, and colour is never the only signal.
- Dropdowns (sort, note topic) use one custom select, not the browser's own list, which cannot be styled: a pill button like a text field and a rounded floating list with 44px rows, a green wash on the highlighted row and a check on the chosen one. It keeps keyboard use (arrows, type-ahead, Escape) and its label.

**Typography**

- One typeface for English and German: Hanken Grotesk (Google Fonts, via `next/font`). German is told apart by `lang="de"`, and tappable German by a dotted underline, not by a different font.
- Base text 16px (the browser default), all sizes in `rem` so they follow the browser's text-size setting. Page titles 2rem, weight 800, tight tracking; card titles 1.3rem; German words 1.15rem, weight 600; labels small bold capitals with letter-spacing. English sits under German, smaller and in `--ink-2`. Chat text is a step smaller than body text.

**Spacing, shape and motion**

- 4px spacing grid (4, 8, 12, 16, 24, 32, 48). Cards use 20 to 24 padding.
- Radius: cards 28, inner boxes, menus and multi-line fields 16, buttons, text fields, selects and the view switch are pills, sheets 28.
- Cards are white on the page background with a 1px border. Shadows only on floating elements (sheets, popovers, "Jump to latest").
- **Focus:** a 1px ring on buttons and links; bordered fields (inputs, selects, the message box) turn their border green instead, because a ring would blend with their grey border.
- Tap targets at least 44×44px; quiz answer buttons full width. Words inside running text (tappable German) are the exception: they keep the line height and get a taller hit area, an underline and a focus ring.
- Hover styles (soft background on navigation rows and buttons) apply on desktop only.
- Motion 200–300ms ease-out; sheets rise from the tapped element. Respect `prefers-reduced-motion`.
- One icon family (Lucide), always with text labels in navigation.
- No timers on quizzes by default.

## 10. Non-functional requirements

- **Security:** Row Level Security on every table; secret keys only on the server; rate-limit AI routes per user (30 tutor messages, 30 translations, 60 new dictionary lookups and 10 quizzes per hour) to protect costs.
- **Performance:** cache dictionary lookups and audio; stream chat.
- **Accessibility:** keyboard usable, labelled buttons, good contrast.
- **Privacy:** the Privacy page (`/privacy`) describes in plain words what the app keeps (account, learning data, chat for 30 days, topic labels for 60 days, hourly counters, the shared dictionary), what it sends to other services (Anthropic for Claude, Supabase, Vercel; never the learner's email), the cookies it sets (sign-in, the `tz` time zone cookie) and how to remove data. It must be kept in step with this document whenever data is stored or sent somewhere new (for example Azure when audio arrives). It is a factual description, not legal text: contact details, whole-account deletion and a data controller still need to be added, and the Terms page is a placeholder, before real users arrive.
- **Cost logging:** log Claude token usage and Azure characters per request in development.

## 11. Milestones

1. **Foundations:** create the Next.js project (starting from Supabase's official template, `npx create-next-app -e with-supabase`, is fine), Tailwind, shadcn/ui, Supabase client setup, auth screens, profile, layout and navigation, first Supabase migration, deploy to Vercel.
2. **Ask (chat), Word Collector, Collection (Words and Notes), dictionary, translator:** sections 8.2 to 8.7 (personal notes and chat suggestions; more curated notes come in milestone 4).
3. **Quizzes and progress:** sections 8.8 and 8.12, plus chat topic tagging and the shared weak-topic ranking (6.2), and feeding the top two weak topics into the tutor's system prompt (section 6).
4. **Course and curated notes:** section 8.9 (content schema and validator, lesson player, course map; start with Module 1, then the rest) and the system notes in 8.7.
5. **Audio:** sections 8.10 and 8.11.

Stop for review after each milestone.

## 12. Portfolio deliverables

- **README:** a short design case study (the one-line job, personas, the five-tab decision, the der/die/das colour constraint, German in a serif), what the app does, a screenshot or short GIF, a live demo link with a demo account, an architecture diagram, the tech stack, key decisions and trade-offs (for example why FSRS, how audio and lookups are cached, how AI costs are capped), and how to run it locally.
- **docs/decisions/:** short decision records (one Markdown file per significant choice) written as choices are made.
- **CI badge** and test commands in the README.
- **Demo mode:** a seeded demo account with saved words, notes and progress, so a reviewer sees a lived-in app without signing up.

## 13. Out of scope for this version

Payments, social login (Sign in with Google and others, planned before launch), other languages, A2 and above, placement test, graded writing, generated course paths, native mobile apps, social features, admin dashboard (content is edited as files and re-seeded).

## 14. Open questions for the owner

- How long to keep chat messages. The code keeps them 30 days (8.2); 7 days may be enough now that weak-spot signals are stored separately (6.2) and anything worth keeping becomes a note.
- Final voice for each character (starting picks are in 8.10; listen in Azure's Voice Gallery and swap any you don't like).
