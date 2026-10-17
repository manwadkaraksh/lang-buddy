# Decision log

A running log of what was built and why, written after each commit. Each entry lists the files that were created, changed or deleted, the decisions behind them, and how those decisions serve the app's goal: helping an English speaker learn A1 German with an AI tutor, a personal vocabulary and notes system, and quizzes built from their own mistakes, at a cost that stays sustainable.

How this file is used:

1. Before each commit, the plan and the explanation are shown and approved.
2. The work is committed.
3. An entry is added here (with the commit hash) and committed as a small documentation commit.

Milestone 1 (foundations: auth, profile, app shell, tests) was built before this log existed, so it has no entry. See `git log` for that history.

---

## 8.2 Tutor chat

**Commit:** `55e73c9` · 2026-10-17

### Files
**Created**
- `supabase/migrations/0003_chat_messages.sql`: `chat_messages` table, row-level security, indexes and a nightly cleanup job.
- `lib/logger.ts`: server logger (development token usage; never keys, emails or full messages).
- `lib/ai/chat-config.ts`: every chat limit in one place.
- `lib/ai/chat-errors.ts`: error kinds, learner-facing copy and the stream event types.
- `lib/ai/client.ts`: the shared Anthropic client.
- `lib/ai/models.ts`: model IDs for each Claude job.
- `lib/ai/prompts.ts`: tutor system prompt, off-topic marker and fixed decline text.
- `lib/ai/off-topic-gate.ts`: stops a declined reply from reaching the learner.
- `lib/ai/history.ts`: chooses which past messages go to Claude.
- `lib/ai/rate-limit.ts`: hourly limit check.
- `lib/ai/tutor.ts`: streams the tutor reply.
- `app/api/chat/route.ts`: the chat endpoint.
- `app/(app)/ask/actions.ts`: `clearChatHistory`.
- `components/ChatView.tsx`, `components/ChatMessage.tsx`, `hooks/use-chat-stream.ts`: the chat screen.
- `tests/chat-history.test.ts`: history selection, off-topic gate, rate limit, prompt checks.

**Modified:** `app/(app)/ask/page.tsx` (stub replaced by the real screen), `package.json` and `package-lock.json` (`@anthropic-ai/sdk`, `react-markdown`).

**Deleted:** none.

### Decisions and why
- **Claude sees only the last 10 messages (5 exchanges).** Every turn resends history, and Opus is the most expensive model in the app. A1 questions are mostly self-contained, so a short window is enough. Goal served: a tutor that stays affordable.
- **Messages are capped at 600 characters, replies at 2000 tokens, and 30 messages per hour per learner.** A hard ceiling on the cost of any one turn and any one learner (PRD section 10). The hourly count comes from `chat_messages`, so no extra service is needed.
- **History is built on the server from the database, not sent by the browser.** A browser could otherwise invent assistant turns to steer the tutor. It also keeps the request small.
- **Strictly German-learning scope, with three layers:** a scope rule in the system prompt, a fixed decline message detected by an `[OFF_TOPIC]` marker, and prompt rules against instruction-hijacking. Declined turns are flagged and left out of later history, so they cost nothing afterwards. A separate classifier call before every message was rejected: more latency and cost for a problem the other layers mostly cover. German culture questions are allowed only when they lead to usable phrases. Goal served: the chat stays a language tool, not a free general assistant.
- **The decline text is fixed and shown by the server, not written by Claude.** Consistent copy, and nothing Claude says off-topic reaches the learner.
- **Opus 5.5 with low effort and `fallbacks: "default"`.** Opus 5.5 always thinks, so effort is the lever for speed and cost. The fallback retries on a substitute model if a safety classifier wrongly declines, inside the same call.
- **No `tool_choice` and no `suggest_note` tool yet.** Forced tool use is unsupported on these models, and notes do not exist until 8.7.
- **Streaming uses the Anthropic SDK and one JSON event per line.** The Vercel AI SDK was not added: one less dependency, and the Claude call stays in `lib/ai/` as the PRD requires.
- **On any failure the learner's message is removed from history and put back in the input.** Retrying leaves no duplicates, and nothing typed is lost. Errors use kind, specific copy ("The tutor is busy, try again").
- **One continuous conversation, with "New chat" and "Clear history".** Simple and predictable. Clear history asks for confirmation because it deletes everything, the one case the PRD allows a confirmation.
- **Chat messages are deleted after 30 days (`pg_cron`).** Resuming a recent chat is the only real use of stored history, and anything worth keeping becomes a note or a word. Whether 30 days is too long is an open question (see "Process decisions").
- **The message list is a `role="log"` region with `aria-busy` while streaming.** Screen readers hear the finished reply instead of every fragment.

### Known gaps
- No Playwright test for Ask (it needs a signed-in session).
- The Ask screen was not exercised against the real model in this step.

---

## 8.3 One-Click Word Collector

**Commit:** `5dd11b4` · 2026-10-17

### Files
**Created**
- `supabase/migrations/0004_words.sql`: `dictionary_entries`, `dictionary_forms`, `words`, `reviews`, all with row-level security.
- `lib/supabase/admin.ts`: secret-key client, marked `server-only`.
- `lib/ai/lookup-schema.ts`, `lib/ai/lookup-word.ts`: the Haiku lookup and its structured-output schema.
- `lib/words/config.ts`, `types.ts`, `dictionary.ts`, `resolve-lookup.ts`, `tokenize.ts`, `de-tags.ts`, `new-review-card.ts`, `saved-forms.ts`: lookup limits, shared types, dictionary access, cache-first logic, word splitting, tag handling, the FSRS card and saved-word spellings.
- `app/api/words/lookup/route.ts`: the lookup endpoint.
- `app/(app)/words/actions.ts`: `saveWord` and `deleteWord`.
- `components/TappableText.tsx`, `WordCard.tsx`, `WordCardHost.tsx`, `ArticlePill.tsx`, `SavedWordsProvider.tsx`, `AppToaster.tsx`, `hooks/use-media-query.ts`: the tappable words, the card, the sheet and popover, toasts and the saved marks.
- `tests/words.test.ts`: 18 tests covering tokenizing, tags, schema, cache resolution and the FSRS card.

**Modified**
- `app/(app)/layout.tsx`: mounts the saved-words provider, word card host and toaster.
- `components/ChatMessage.tsx`: German in tutor replies becomes tappable.
- `lib/ai/prompts.ts`: the tutor wraps German in `<de>` tags.
- `app/api/chat/route.ts`: the error log now includes Anthropic's error message. This exposed a real problem, an API key not scoped to a workspace, which looked like a bug in our code.
- `PRD.md`: synced with 8.2 and 8.3 (limits, scope guard, tables, tap-target exception, open question on retention) and with the chat weak-spot signal (6.2).
- `package.json`, `package-lock.json`: `ts-fsrs`, `vaul`, `sonner`, `@radix-ui/react-popover`, `server-only`.

**Deleted:** none.

Edited but not in git (ignored by `.gitignore`): `CLAUDE.md` and `.claude/skills/lang-buddy-ui/SKILL.md` (tap-target exception for words in running text).

### Decisions and why
- **Cache first, Claude only on a miss, and the answer is cached for everyone.** `dictionary_forms` maps any spelling (*Büchern*, *Bücher*) to its entry, so each word costs one Haiku call across all learners. Goal served: instant cards and near-zero cost per word.
- **Several cached matches (for example *essen* the verb and *Essen* the noun) go to Claude with the sentence.** Better to spend one call than show the wrong sense. Words Claude says are not German are never cached, so junk cannot pollute the shared dictionary.
- **Only new Claude lookups count towards 60 per hour.** The count uses a `looked_up_by` column on `dictionary_entries`, so no extra table is needed, and cache hits stay free.
- **The shared dictionary is written only with the secret key, in a `server-only` module.** Learners can read it but never alter what other learners see; the build fails if the key client is imported into browser code.
- **Saving copies the entry into `words`, and the server reads the entry itself.** The browser sends only an entry ID and the tapped spelling, so it cannot fake a word's content. A saved word stays stable if the shared entry is later corrected.
- **One row per learner, lemma and part of speech.** Saving twice is harmless. If the review card cannot be created, the word is removed again, because a word with no card would never be reviewed.
- **Undo instead of a confirmation, with a six-second toast.** Matches the PRD's interaction rule and keeps saving to one tap.
- **Bottom sheet on phones (`vaul`), popover on desktop (Radix Popover), both focus-trapped.** Phone-first, with swipe down to close; focus returns to the tapped word. The underlying text stays visible.
- **The tutor marks German with `<de>` tags.** A reply mixes English and German and the app cannot reliably tell them apart; tagging is cheap and invisible to the learner. Untagged German and older messages stay plain text, which degrades safely.
- **Inline words are exempt from the 44px tap target.** A 44px box inside a paragraph would break the line spacing, so words get a taller hit area, a dotted underline and the focus ring. The exception is written into the PRD, `CLAUDE.md` and the UI skill.
- **Saved words get a bookmark, a solid underline and a hidden "(saved)" label.** Not colour alone, so it works for colour-blind and screen-reader users.
- **Tapping only; selecting a phrase comes later.** Single-word taps cover the main need and keep this step small.
- **Play button shown disabled until Milestone 5.** The layout is final and nothing pretends to work.
- **Word length limit raised from 40 to 80 characters.** German compounds are long. The same constant now guards saving.
- **Haiku with low effort and structured output validated by zod.** A dictionary entry is a small, well-defined task, so the cheapest model is enough.
- **No Playwright test for the word card.** Like Ask, it needs a signed-in session. Unit tests cover the logic; the sheet, popover and focus return have not been run in a browser yet.

### Known gaps
- Not yet run against the real Claude API (the key was not workspace-scoped when tested).
- The Wortschatz list is 8.4; until then a saved word is visible in the `words` table and as the "Saved" mark.

---

## Process decisions (no code commit)

- **Chat questions count as a weak-spot signal (PRD 6.2), built in Milestone 3.** A topic becomes a signal after questions on 3 separate days within 14 days, stored as topic-only rows (`chat_topic_events`, no message text) and weighted lower than quiz mistakes. Because the signal lives in its own table, chat text can be deleted quickly without losing it. Deferred to Milestone 3 because it needs the topic list and the weak-topic ranking built there.
- **Chat retention is an open question.** The code keeps 30 days. With weak-spot signals stored separately, 7 days is probably enough. Listed in PRD section 14.
- **PRD and code stay in sync.** Any decision or behaviour change updates `PRD.md` in the same step.
- **Approval before every commit, and an entry here after it.** Explain the files and decisions, wait for approval, commit, then log. Recorded in the PRD ("How to work") and `CLAUDE.md`.
