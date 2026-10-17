-- Milestone 2 (8.5): lets the Dictionary know a spelling has been searched for every meaning.
--
-- A word first cached from a chat tap holds only the meaning that fit the sentence
-- (essen the verb, but not Essen the noun). A dictionary search is answered from the
-- cache only when every row for the spelling is marked, so no meaning is hidden.
alter table public.dictionary_forms
  add column fully_searched boolean not null default false;
