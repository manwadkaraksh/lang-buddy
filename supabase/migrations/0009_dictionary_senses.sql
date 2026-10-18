-- Dictionary entries get the richer shape the Dictionary screen shows: several numbered meanings,
-- each with a context hint and its own example, a small grid of forms, and a couple of tags.

alter table public.dictionary_entries
  -- short labels such as irregular, separable, reflexive
  add column tags text[] not null default '{}',
  -- [{ "meaning", "hint", "german", "english", "focus" }], most common first
  add column senses jsonb not null default '[]'::jsonb,
  -- [{ "label", "value" }], for example Present / bleibt, Perfect / ist geblieben, Plural / Bücher
  add column inflections jsonb not null default '[]'::jsonb;

-- Entries cached before this migration have no senses. Clearing the "fully searched" mark makes the
-- next Dictionary search of each word refresh it once, and after that it is free again for everyone.
update public.dictionary_forms set fully_searched = false;
