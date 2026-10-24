-- A finer topic list: the grammar topics an A1 learner meets, two everyday-language topics and the Phrases catch-all.
-- The checks from 0017 are replaced by name.

alter table public.notes drop constraint notes_topic_check;
alter table public.quiz_attempts drop constraint quiz_attempts_topic_check;
alter table public.chat_topic_events drop constraint chat_topic_events_topic_check;

alter table public.notes
  add constraint notes_topic_check check (topic in (
    'Articles', 'Pronouns', 'Cases', 'Prepositions', 'Verbs', 'Modal verbs', 'Separable verbs', 'Perfekt', 'Word order',
    'Questions', 'Adjectives', 'Plurals', 'Numbers & time', 'Greetings & wishes', 'Phrases', 'Pronunciation', 'Other'));
alter table public.quiz_attempts
  add constraint quiz_attempts_topic_check check (topic in (
    'Articles', 'Pronouns', 'Cases', 'Prepositions', 'Verbs', 'Modal verbs', 'Separable verbs', 'Perfekt', 'Word order',
    'Questions', 'Adjectives', 'Plurals', 'Numbers & time', 'Greetings & wishes', 'Phrases', 'Pronunciation', 'Other'));
alter table public.chat_topic_events
  add constraint chat_topic_events_topic_check check (topic in (
    'Articles', 'Pronouns', 'Cases', 'Prepositions', 'Verbs', 'Modal verbs', 'Separable verbs', 'Perfekt', 'Word order',
    'Questions', 'Adjectives', 'Plurals', 'Numbers & time', 'Greetings & wishes', 'Phrases', 'Pronunciation', 'Other'));
