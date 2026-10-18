-- Milestone 2 (8.7, part 2): the tutor can suggest a note under a reply (PRD 6.1).
-- The suggestion is stored on the reply, so the "Save this note?" card is still there after a reload.
-- It goes away with the message (30-day retention); a note the learner saved lives on in `notes`.

alter table public.chat_messages
  -- { "kind": "existing", "noteId", "title", "rule" } or { "kind": "draft", "title", "rule", "topic", "examples" }
  add column suggested_note jsonb,
  -- null = still waiting for the learner's answer
  add column suggestion_state text check (suggestion_state in ('saved', 'dismissed'));
