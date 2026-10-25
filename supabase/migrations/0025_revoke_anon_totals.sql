-- The three "totals across all learners" functions (claude_spend, speech_seconds_since, audio_characters_since) return one number each, never
-- rows, and are meant for signed-in learners only. Supabase grants execute on new functions to the signed-out role (anon) by default, and
-- "revoke ... from public" does not remove that grant, so a signed-out visitor could still read the totals. This removes it.
revoke execute on function public.claude_spend(timestamptz, timestamptz) from anon;
revoke execute on function public.speech_seconds_since(timestamptz) from anon;
revoke execute on function public.audio_characters_since(timestamptz) from anon;
