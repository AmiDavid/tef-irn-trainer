-- Backup of this app's three tables into three CSV files in the current folder. It only reads.
-- How to run it: README, « Backup and restore ». The files hold learners' data: never put them in this public repo.
\set ON_ERROR_STOP on
-- Windows consoles start in another alphabet: the files are always UTF-8.
\encoding UTF8
begin transaction isolation level repeatable read, read only;
\copy (select user_id, state, updated_at from public.learner_state order by user_id) to 'pasko-learner_state.csv' with (format csv, header)
\copy (select id, user_id, kind, payload, created_at from public.study_events order by id) to 'pasko-study_events.csv' with (format csv, header)
\copy (select id, user_id, topic_id, also, sig, q, created_at from public.tef_ai_questions order by id) to 'pasko-tef_ai_questions.csv' with (format csv, header)
commit;
