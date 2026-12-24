# Pasko — v2

> Independent practice tool, not affiliated with or endorsed by CCI Paris Île-de-France / Le français des affaires, the organiser of the TEF IRN. TEF and TEF IRN are exams of the CCI Paris Île-de-France.

Pasko (formerly TEF B2 Coach) is a mobile-first PWA for personal TEF IRN preparation. The initial learner profile is seeded from the 30 Sep 2026 diagnostic.

## What's in v2 (build 11)

- **Examen blanc** in the published TEF IRN format: compréhension écrite (20 q, 30 min), compréhension orale (20 q, 20 min, each audio once, no going back), expression écrite (A 10 min / 40 words, B 20 min / 100 words), expression orale (2 × 5 min). Also a 15-minute mini-exam and single-section runs. Results per skill, review of every mistake, history table.
- **Content bank** (`content/`): 50 reading and 51 listening items tagged A2 → C1 with explanations (21 dialogues read with two voices), 271 vocabulary entries by TEF theme with gender/plural, feminine forms, verb group and auxiliary, 28 grammar cards in learning order with common mistakes and 4 drills each, 25 writing + 26 speaking prompts that follow the published task types (speaking B = « aider un(e) ami(e) à prendre une décision »), each speaking prompt with an examiner brief.
- **Levels that move**: dashboard estimates come from your recent answers (accuracy per CEFR level) and AI assessments, instead of the fixed diagnostic.
- **Spaced repetition** flashcards (1, 3, 7, 14, 30… days), theme filter, « genre & pluriel » mode.
- **Vocabulary browser**: whole-word search with exact matches first, filters by theme, nature and verb group.
- **Conjugation engine** (`conjugate.js`): all exam tenses for regular and ~100 irregular/derived verbs, with `npm test` (318 checks against hand-written tables).
- **AI backend**: Claude (default) or OpenAI for text; OpenAI only for the realtime voice examiner. The GitHub Pages app can use a Vercel backend (set its URL in the Tutor screen).
- Guest link: `?guest=Name` keeps a separate local history and never syncs.
- Daily tasks reset each day, weekly minutes/quests reset each week.

## Important distinction

The app does not redistribute CCI/TEF audio. The exam organiser’s own resources are linked separately. Internal audio exercises are original TEF-style practice.

## Daily lesson and practice bank (builds 16–17)

- **Leçon du jour** (home screen): one grammar topic per day in learning order — read the lesson, copy the
  « version cahier » (Seyès page, printable) into a notebook, basic questions (10/15/25 per day), then from day 2 a
  spaced review of earlier topics. Unfinished days carry over. Code: `daily.js`, `topic.js`.
- **Practice bank**: ≈40 checked exercises per topic (`content/grammar-plus-*.js` + `content/grammar-more-*.js`,
  levels 1–3, five types), validated by `npm run qa:content`.
- **Unlimited automatic drills** (`generators.js`) for mechanical topics — conjugation in every exam tense
  (from the tested conjugation engine), un/une, plurals, feminine adjectives, du/de la/des, au/à la/aux.
- **AI questions on demand**: `api/generate-exercises.js` writes 10 new exercises with Claude, a second pass verifies
  every answer key, and they are saved in the learner's state so they come back in reviews.
- **Answer checking** (`topic.js`): case, spacing, final punctuation, commas and ' vs ’ are ignored; accent-only slips
  count as « presque ». A gap's `hint` (base word / tense) is shown in brackets right after the gap.
- **« Signaler une erreur »** on every bank or AI question: the question never comes back, and the report is kept in
  `S.flags` (synced with the progress), keyed by the question's sentence, so it can be corrected in the content files.

## Lessons and the notebook (build 19)

- Each lesson (`content/grammar-plus-*.js`) has `rule`, a main `table`, optional extra titled `tables:[{title, head, rows}]`,
  `examples`, `tips`, `summary`; the card (`data.js` / `content/grammar.js`) has at least three `mistakes`. The notebook page
  (`#c/<id>`) shows all of it; `npm run qa:content` checks every table row and the mistakes.
- **What was added after a page was copied**: « J’ai tout recopié » stores the page's lines in `S.copied[id]` (synced). Later
  additions or corrections are highlighted on the notebook page and listed on the Today card until « C’est fait » is pressed.
  Pages copied before build 19 are compared with `content/notebook-baseline.js` (the lessons at build 17). The line keys come
  from `lessonLines()` in `topic.js` (between `lines:start` and `lines:end`).

## 43 lessons (builds 20–21)

- Lessons g29–g43 live one per file in `content/lessons/gNN.js`: the card (pushed into `grammar`), the lesson page
  (`grammarPlus`) with 12 practice items, and 28 bank items (`grammarMore`). They cover articles, questions, the imperative,
  pronominal verbs, prepositions of place, duration (depuis / il y a / pendant), adverbs in -ment, homophones,
  tonic / possessive / demonstrative pronouns, verb + à / de + infinitive, indefinites, time clauses, faire + infinitive,
  the passé simple (to recognise in texts) and nominalisation.
- A new lesson file must be listed in `index.html`, `sw.js`, `qa/static-qa.txt` and `BANK_FILES` in `qa/content-qa.txt`.
  Its `order` must be unique and come after the lessons its exercises rely on.
- **Mon parcours** shows, for each topic, how many of its checked questions have been seen and how many are waiting to be
  redone (`coverage()` in `daily.js`). Daily picks skip what was seen today, then take questions answered wrong
  first, then unseen ones, then the ones seen longest ago.

## English explanations (build 22)

- `content/english/en-N.js` fills `grammarEn[id] = {rule, tables, tips, summary}`: one plain-English explanation per French
  line, in the same order (tables in the order of `tablesOf()`: `table` first, then `tables`). `*…*` marks French words,
  shown upright and bright inside the English. `qa/content-qa.txt` fails if an array does not line up with the lesson.
- Lesson page: button **English** under « La règle » shows or hides every explanation (choice kept in `S.ruleEn`).
  Notebook page: the box **Anglais** (`S.copyEn`) shows the explanations and the example translations.
- English lines are not notebook lines: they never appear as « nouveautés » to copy.
- Every lesson has one (build 23); a new lesson needs its English entry too, or content QA fails.
- When a French rule, tip or summary line is added, moved or removed, change the English array the same way.

## Notebook versions: fiche, short, full (builds 24–25)

- The notebook page switches between « Fiche (1 page) » and « Complète » (`S.nbMode`, fiche by default).
- **Fiche**: a one-page summary written for looking things up when a question blocks: `content/fiches/fiches-N.js` fills
  `grammarFiche[id] = [{h, l: [lines], t: {head, rows}, tab: n}]`, `*…*` marks keywords (blue highlighter); `tab: n` shows the
  lesson's own table n (as in `tablesOf()`) exactly as in the lesson, so the tables to look things up in stay identical. Content QA keeps each
  fiche to one page, or a double page when it carries full lesson tables (≤ 64 lines), and fails if a lesson has none (all 43 since build 26). A lesson without a fiche would fall back to the **short** page: « À retenir », tables, examples
  and mistakes, with the detailed rules and tips folded (« à relire, pas à recopier ») and hidden when printing.
- A copy remembers its version (`S.copied[id].mode`: fiche, short or full; copies before build 24 count as full). Updates are
  computed only on the lines of that version (`notebookLines(id, mode)`), and while a copy has lines to add, the page opens
  on that version until the learner picks another one with the switch. « J’ai recopié cette page » records any lesson.

## Word translation (build 29)

- **Computer**: right-click a French word (or a selected phrase) → a small pane next to it: a **masculin / féminin** tag (for an
  adjective or participle, the gender of that form), the dictionary form with its article and the grammar,
  the English meaning *in that sentence*, a note when something is easy to miss, and 🔊. Shift + right-click keeps the
  browser's menu; English notes and fields keep it too. **Phone**: long-press a word (drag the handles for a phrase) → the
  same pane at the bottom of the screen.
- 🌐 adds up to two more languages (Hebrew, Arabic, Spanish…; `S.trLangs`, synced with the rest of the state). « ＋ Mes cartes »
  turns the word into a flashcard (`S.custom`, theme « Mots traduits ») with the sentence as its example.
- `translate.js` sends `{text, context, langs}` to `api/translate.js` (Claude Haiku, signed-in allowed accounts only) and keeps
  the last 300 answers in `localStorage` (`tef-tr-cache-v2`). Without the AI (signed out, offline) it falls back to the app's
  word list, else asks to sign in. Off during a timed examen blanc.

## 📖 Fiche next to every question (build 30)

- Each practice question has a **📖 Fiche** button: the subject's one-page summary opens in a side panel (a bottom sheet on
  phones) at the section that fits the question, so the learner looks up the rule, as in the paper notebook. After answering,
  **📖 Voir la règle dans la fiche** (or the open panel) highlights the line or table row and the words of the answer in it.
- `ruleMatch(tid, x)` in `topic.js`: the words the answer changes (weight 3; 1 for small words unless that is all there is),
  plus the cue and the explanation (1, or 0.75 when only the section title has them), against the fiche's lines and table rows,
  ignoring accents and final -s/-x/-e. A match needs 2 points; UI QA checks known questions and that ≥ 85 % of the bank match.
- The panel stays open from question to question (no highlight before answering); × or Esc closes it.
- « un ou une ? » questions (build 32) only look at the gender table: the row whose ending fits the noun (longest ending wins,
  the explanation breaks ties, e.g. -eur feeling vs person); if no ending fits, the panel says the noun is learnt with its article.
- Automatic exercises (build 32): `TEF_GEN.make` draws 3× more than needed and serves first those not generated in the last
  200 on this device (`localStorage` `tef-gen-recent-v1`); Genre adds possessive drills (« C’est ___ attestation » → mon).

## « Mais » column (build 31)

- In lesson and fiche tables, exceptions are written at the end of the last cell as `(mais …)`; `tableHTML` shows them in their
  own **Mais** column (only in tables that have exceptions). Line keys keep the original row text, so copies made before are
  not asked to recopy anything. Content QA rejects `(mais …)` anywhere else in a row.

## 🎯 Contrôle de fin de sujet (build 33)

- Each day now has a **Contrôle** step after « Questions de base »: 10 / 15 / 20 questions (with the daily size), every level,
  past mistakes first (up to 40 %), a quarter automatic drills when the topic has some, shuffled, **without the fiche**.
  **80 %** validates the subject: the step is ticked (and « Questions de base » too if it was not), and the day can complete.
  Below 80 %, the end screen lists « À revoir dans ta fiche » (one link per rule behind a mistake, opening the fiche at that line)
  and the subject comes back more often in Révision (+4 in `pickReview`) until it is passed.
- The lesson page has a **🎯 Contrôle** button for any subject, and shows the result (« ✓ Sujet validé au contrôle (18/20) »).
- State: `S.course.ctrl[id] = {tries, last, best, passed}`; the day keeps `ctrl` (passed) or `ctrlTry` (last failed attempt).

## Never out of questions (build 35)

- « S’entraîner » never stops: once every question of a topic was done today, the series goes round again
  (`TEF_DAILY.pickAgain`: today’s mistakes first, then the questions answered longest ago).
- AI batches are prepared in the background (`prefetchAI`) when a topic’s new questions run low and after each AI series,
  so « ✨ 10 nouvelles questions (IA) » usually starts at once instead of after ≈30 s. Used batches join `S.aiBank` as before.

## 🎲 Mélange de révision (build 36)

- On the Grammaire page and on Aujourd’hui: **25 questions on every subject studied so far** (finished in the course, answered
  at least once, or today’s), shuffled. A round-robin over the subjects (mistakes, unseen, then the oldest first), a few
  automatic drills, and about 30 % AI questions that **mix two subjects in one sentence**.
- `api/generate-exercises.js` mix mode: `{mix:true, topics:[…]}` → at least half the exercises test two subjects at once; each
  carries `topics` (main first). The client stores each one in the bank of its main subject with `x.also` = the others, so it
  also appears in that subject’s practice, with a chip naming both subjects. A batch is prepared in the background
  when a mélange starts; « ✨ 10 questions IA qui mêlent les sujets » on the end screen uses it.

## ✨ AI question bank (build 37)

- Every AI question is kept for good in the learner’s account: Supabase table `tef_ai_questions` (own rows only, RLS:
  select/insert where `auth.uid() = user_id`; `unique (user_id, sig)`; `q` jsonb under 6 kB), cached on the device in IndexedDB
  (`aibank.js`, `window.TEF_AIBANK`). The synced progress no longer carries them, so the bank can grow to thousands and works
  offline. Order inside a subject = row id, identical on every device (the answer history is keyed by position).
- `sig` = a hash of type + instruction + prompt + answer: the same question is never stored twice, even from two devices.
  A question is shown at once; if saving fails it stays pending on the device and is sent at the next sync, on `online`,
  or when the app comes back to the front (which also brings in questions made on the other device).
- The questions that lived in `S.aiBank` move to the bank in the same order (repeats included) the first time a signed-in
  build 37 starts; `S.aiBank` is then removed and `S.aiMigrated` set.
- Background queue (`TEF_TOPIC.queueAI(kind, n)`, kind = subject id or `'mix'`): one batch of 10 at a time, a pill with progress
  and ×, saved in localStorage so it resumes after a restart, capped at 40 batches. « ✨ Préparer 50 questions » on each lesson
  page and « ✨ Préparer 50 questions mélangées » on the mélange card; automatic top-up when a subject has fewer than 15 AI
  questions not yet answered (practice, lesson page, Aujourd’hui) or the mélange fewer than 10. « ✨ 10 nouvelles questions »
  plays unanswered ones first and only waits for the AI when none are ready.
- Variety: each batch leans on the next line of the subject’s fiche (`focus`, so every rule and table row gets its turn) and on
  the next everyday context (`theme`); the avoid list mixes the newest prompts with older ones picked at random.

### Backup and restore of this app’s tables

The database is shared, so these steps touch `learner_state`, `study_events` and `tef_ai_questions` only. Never use the
dashboard’s own restore for this app: it brings the whole project back in time, the other apps included.

You need `psql` (PostgreSQL’s command-line tool) and the **Session pooler** connection string, without the password (Supabase
dashboard → Connect). `psql` asks for the password; keep neither in this repo, which is public.

1. **Back up.** In a new folder outside this repo, named after the day:
   `psql "<connection string>" -f <repo>/supabase/backup/backup.sql`. It only reads. It writes three `pasko-….csv` files and
   prints one `COPY n` line for each: note the three counts. The files hold learners’ data: keep them private.
2. **Rehearse a restore.** In that same folder: `psql "<connection string>" -f <repo>/supabase/backup/restore.sql`. It does
   everything, prints a table of counts, then undoes it all. `in_backup` must equal the counts of step 1, `not_restored` must be 0;
   `no_account` counts rows whose account no longer exists (they are left out).
3. **Restore**: the same command with `-v commit=yes`. Missing rows come back with their ids, dates and order; nothing is
   deleted, and progress that is already there is kept.
4. **Put one account’s progress back** to the backup: add `-v replace_user=<user id>` (Supabase → Authentication → Users).
   The restored copy is dated now, so a phone takes it at its next sync; a phone used after that moment but before it syncs
   sends its own copy instead, so sync the phones first.

- If a table itself is gone, run its file from `supabase/migrations/` first (`004_tef_ai_questions.sql`, or that table’s
  part of `001_init.sql`, which stops if the other table is still there), then restore. `004` matches the live table (read on 23 Dec 2026), so on the live database it changes nothing
  (this closes point 2 of « Next production steps »).
- A restore needs the same accounts: in another Supabase project the user ids differ, and every row would be left out.
- Tested by `tests/restore.test.cjs` on a throwaway PostgreSQL: backup, loss of all three tables, rehearsal, restore, a damaged
  file, and other apps’ tables unchanged. It is skipped where PostgreSQL is not installed. Never tried on the live database.
- New tables of this app (`tef_…`) are not in the backup until they are added to both files and to the test.

## One verb table (build 38)

- « Présent des verbes irréguliers fréquents » (g11): the two tables (je / nous / ils, then tu / il / vous) are now one table
  in the usual order: je, tu, il / elle, nous, vous, ils / elles. « Autres verbes fréquents » keeps its three key forms.
- Tables with 6+ columns get the class `wide`: on a phone they scroll sideways with the first column (the verb) kept in view.

## Neutral first run (build 48)

- A browser with no saved state gets a short first run: first name, exam date, self-rated level (A2, B1, B2), minutes a day, then the mini-exam as an optional placement. Every answer is optional and « Passer » skips it. The greeting stays « Bonjour » until a first name is given, and the skill bars show « à évaluer » until there are results.
- Guests (`?guest=Name`) and anyone with saved state never see it.
- A device that already has saved state copies the seeded profile and its error list into that saved state once (`profile`, `seedErrors`), and from then on shows its own copy, which syncs with the rest of the state. The next build takes the seeded profile out of `data.js`.
- Helpers and tests: `TEF_PROFILE` in `data.js`, `tests/firstrun.test.cjs`, and the first-run checks at the top of `qa/ui-qa.txt`.

## The name Pasko (build 49)

- The app calls itself Pasko. The product name is a working name: it has not been checked in trademark registers or domain lists, so keep it easy to change.
- Descriptive mentions of the exam stay as they are (« TEF IRN B2 », « Mon tuteur TEF », « pas un score TEF officiel »), and the disclaimer above still applies: Pasko is not affiliated with the CCI Paris Île-de-France.
- The name appears in exactly four shown places; change them together: `index.html` (`<title>` and the header `.brand` span), `manifest.webmanifest` (`name`, `short_name`) and `android/app/src/main/AndroidManifest.xml` (`android:label`). Since build 57 also the two landing pages (`bienvenue.html`, `welcome.html`), the subject of the contact link in `support.js` and `connected.js`, and the picture `site/pasko-accueil.png`. Since build 57, file headers, workflow names, the APK file name and the docs say Pasko too.
- Nothing else is renamed: storage keys (`tef-b2-v1…`, `tef-aibank…`), the cache prefix `tef-b2-coach-vN`, the manifest `id`, `start_url` and `scope`, the repo and the Pages URL stay, so installed copies keep their progress.

## Monthly AI allowance (build 59)

Every AI route now passes one gate and one counter (`api/_quota.js`), so the app can later open to other learners
without open-ended cost. Nothing changes for the accounts in `ALLOWED_EMAILS` until `OPEN_ACCESS` is switched on.

- **Fail closed.** With an empty `ALLOWED_EMAILS` and `OPEN_ACCESS` off, every account is refused (before, an empty
  list let in every account of the shared login).
- **Three tiers.** *Owner*: an account in `ALLOWED_EMAILS`, no quota, as before. *Free*: any other signed-in account,
  only when `OPEN_ACCESS=true`: 5 AI calls a month in all, no live voice examiner. *Paid*: nobody yet (`isPaid()`
  returns false until checkout exists); its monthly caps are ready: 30 writing corrections, 15 oral analyses,
  10 notebook photos, 150 tutor messages, 60 exercise batches, 20 minutes of live voice, 1,000 translations.
  The numbers are one table, `CAPS`, at the top of `api/_quota.js`.
- **The counter** is the table `tef_ai_usage` (one row per learner, month and kind, with token sums), written only by
  two database functions (`supabase/migrations/002_tef_ai_usage.sql`). The API calls them with the learner's own
  session, so the server holds no key that can write to the shared database. The check and the count are one step:
  two requests sent together cannot both take the last call. A request is counted after its size checks and before
  the first paid call; a call that then fails at the AI provider stays counted. If the counter cannot be reached,
  a free or paid account is refused (503) and the owner is not affected.
- **Answers.** `402 payment_required` when the free allowance is used up, `429 quota_reached` at a paid cap; both
  carry `code` and `kind`. The app shows one card for each (« Essai gratuit de l’IA terminé », « Limite du mois
  atteinte »), stops its automatic question top-ups until the next month, and keeps the question queue to 10 batches
  for a free account (40 otherwise). Word translation falls back to the app's own list without a card.
- **Live voice.** The examiner's rules are written on the server. The app sends the scenario id and the task brief;
  the brief is cleaned, clipped to 3,000 characters and handed to the model as quoted material that cannot change the
  rules. A session counts 10 minutes when its token is issued, and the app ends it after 10 minutes. The server cannot
  cut a session that a modified client keeps open: OpenAI's own session limit is then the only stop.
- **Switching it on**, in this order: run `supabase/migrations/002_tef_ai_usage.sql` in the Supabase SQL editor, then
  set `OPEN_ACCESS=true` in Vercel and redeploy. To close again: remove `OPEN_ACCESS`.
- Tests: `tests/quota.test.cjs` (a fake counter; no paid call).

## 🧭 Carte de mes erreurs (build 53)

« Mes erreurs » opens with a card that ranks the 10 fiche lines the learner misses most, over every subject: the subject and its fiche section, the line, the miss rate, the misses out of the answers counted, and « Réviser ».

- **What counts.** Each answered question is linked to its fiche line by `ruleMatch` (`topic.js`), as on the contrôle end screen; usage lines and questions with no matching line stay out. A line shows from 3 answers, one of them wrong.
- **The log.** The course log (`S.course.qlog`) kept only the last result of each question. Since build 53 each entry also counts its answers (`a`) and its misses (`m`). An entry saved before has neither and counts as one answer, so an old saved state loads unchanged and the rates get truer with every answer. Nothing changes in the database.
- **Réviser** starts up to 10 questions on that line only: those last answered wrong, then the ones never seen, then the others. When the bank has fewer than 10 and the learner is signed in, new AI questions aimed at that line are asked for (`aiForLine`); they pass the same second check as every AI question, and only those that match the line join the series. Without a sign-in it makes no network call.
- Code: `errmap.js` (`rank`, `pick`, `counts`, `bump` are pure and also load from Node, for later screens), tests in `tests/errmap.test.cjs`, a browser check in `qa/ui-qa.txt`.

## ✍️ Dictée flash (build 51)

Pratique → Écoute → « Dictée de 5 phrases ». One sentence is read once by the browser's French voice (one replay is allowed, and counted), the learner types it, and a word-level diff marks each wrong, missing and extra word, with the right sentence below. A series is 5 sentences and takes 2 to 5 minutes. It works offline and makes no AI or network call.

- **Sentences** come only from the app's own listening transcripts (`content/listening.js`), cut into single sentences of 6 to 14 words. Sentences with digits, abbreviations, proper names, fillers (« euh ») or quotes are skipped: about 160 remain. The picker stays near the learner's level (the level chosen on the Écoute card, else the listening estimate, else B1), takes one sentence per transcript, and does not bring back a sentence done right in the last 7 days.
- **The diff** reuses `errcount.js` (`hunks`, and `words`, now exported): case, commas, apostrophe style and the final point are ignored; accents count.
- **Results** are kept in `S.dictee` (`done`, `n`, `ok`, `replays`, `series`), never in `S.items`, so a dictation does not move the level estimates. A saved state without `S.dictee` loads as before.
- **No French voice**: the drill says so plainly instead of staying silent.
- Code: `dictee.js` (picker and diff also load from Node), tests in `tests/dictee.test.cjs` and `tests/errcount.test.cjs`, a browser check in `qa/ui-qa.txt`.

## ⌨️ Clavier AZERTY and a verb line (build 57)

Two small study aids for the written part.

- **Clavier AZERTY**: under the writing box of the expression écrite practice (`writeTask` in `app.js`) and of the examen blanc (`exam.js`), a folded « Clavier AZERTY » opens a drawing of a French PC keyboard. It is our own drawing in HTML and CSS (`azertyHTML` in `app.js`, styles in `styles.css`), with no image. The keys that type an accent are gold: é (2), è (7), ç (9), à (0), ù, and ^ / ¨ before a vowel. Folded, it adds one 44 px line under the box.
- **Verb line**: under the table « Autres verbes fréquents » of the lesson on irregular present-tense verbs (g11, `content/grammar-plus-2.js`), one line says how to get *tu* and *il* from *je*: tu = je, il = je with -t in place of -s. It holds for 11 of the 14 rows; the line names the ones that break it (il met; ouvrir like parler), and the table already shows il connaît. A table can now carry a `note`, drawn under it by `tableHTML` in `topic.js`. The note is not a notebook line, so no learner's copied page is marked as changed; its English version is part of the table's English text in `content/english/en-1.js`.

## 🎯 Jour J (build 57)

Once the exam date is set (the same `S.examDate` as the plan view and the first run), the last 14 days change shape. The countdown line on the home screen opens a sheet that explains the routine, lists the mock days and lets the learner set, change or clear the date.

- **Taper, 14 to 2 days before**: 10 questions a day (the learner's own size comes back afterwards), « Révision » first, and an examen blanc 13, 10, 7 and 4 days before. A missed mock moves to the next day, never into the last 3 days. The step offers the mini-examen when the last full mock is under 3 days old.
- **Last 7 days**: no new subject. A subject already started can be finished; otherwise the day is « Révision des points faibles », the mock when due, and the flashcards. Such a day keeps the streak.
- **The eve**: a 15-minute warm-up (flashcards, 10 review questions), nothing new. **The day**: one calm card, no tasks. On both, the extra tasks, quests and weak points under the card are hidden.
- **After the date**: the countdown goes back to « Objectif : B2 au TEF IRN » and a banner asks for a new date or clears it. **No date**: nothing changes, apart from one prompt that « Plus tard » removes for good.
- **Progress is never lost**: the eve and the day do not touch the lesson record, and when the date moves, the unfinished or next subject is back the same day. Saved states without `S.jourJ` or `course.light` load as before.
- The advice is the app's own and says so; nothing is presented as coming from the exam's organisers. No paywall: `TEF_JOURJ.startMock` is the one place the routine starts a mock, where a gate can go later.
- Code: `jourj.js` (`plan` and `label` are pure and load from Node), the card in `daily.js`, tests in `tests/jourj.test.cjs`, a browser check in `qa/ui-qa.txt`.

## Landing page, contact and error reports (build 57)

- **Landing page**: `bienvenue.html` (French) and `welcome.html` (English twin, `hreflang` pairs), styled by `site/landing.css`. Static: no script, no outside font or request, light and dark by the device's setting. The app stays at its address; the button « Commencer gratuitement » opens `./`. The pages carry `noindex` and the price block is `hidden`: both wait for the owner's decision (remove the `robots` line to let search engines in). The phone picture is `site/pasko-accueil.png`, taken from the neutral first run at 390 px. The pages are not part of the offline cache.
- **Service worker**: a navigation to a page other than the app's home is no longer stored as `./index.html`, so opening the landing page cannot replace the cached app.
- **Contact**: one constant, `CONTACT` in `support.js`. While it is empty, every « Contact » link (the app footer, the account panel, the card after a report made signed out) stays hidden. To set it: fill the constant with a support mailbox of the product (never a personal address, the repo is public) and add the same `mailto:` link to both landing pages; static QA checks that they match.
- **Error reports**: « Signaler une erreur » still keeps the report in the learner's saved state (`S.flags`), so the question never comes back. For a signed-in learner it now also inserts one row into `tef_flags` (question key, lesson, question type, optional note of 500 characters, build), sent on « Envoyer », on the next question or on leaving the series. Learners can insert their own rows and read nothing; the owner reads the table in the Supabase dashboard. The table comes from `supabase/migrations/003_tef_flags.sql`, which the owner runs; until then the insert is refused, the card says « Signalement gardé sur cet appareil » and the report stays local. Signed out, guest or offline: nothing is sent.
- **Server errors**: every failed call of `api/` logs one line, `[api] <route> <status>`, through `json()` in `api/_lib.js`: no body, no key, no learner text. Read them in the Vercel logs.
- **Checks on pull requests**: `ci.yml` also runs on `pull_request`, with the same read-only permission.
- **Not in this build**: a visit counter. No analytics script is added before the owner chooses a tool.
- Code and tests: `support.js` (also loads from Node), `tests/support.test.cjs`, checks in `qa/static-qa.txt` and `qa/ui-qa.txt`.

## Running locally

Serve this folder over HTTP, e.g. `python -m http.server 8000`, then open `http://localhost:8000`.

```
npm test            # conjugation engine, word picking for the translation pane
npm run qa          # content, static and phone-size UI checks
```

## Turning on the AI (Vercel)

1. Import this repo in Vercel (no framework, no build). The `api/` folder becomes serverless functions.
2. Environment variables (see `.env.example`): `ANTHROPIC_API_KEY`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `APP_ORIGIN=https://amidavid.github.io`, and `ALLOWED_EMAILS` (your own address: with an empty list the AI refuses everyone). Add `OPENAI_API_KEY` only if you want the live voice examiner.
3. Run `supabase/migrations/001_init.sql` in the Supabase SQL editor; in Supabase Auth → URL configuration, add both `https://amidavid.github.io/tef-irn-trainer/` and your Vercel URL as redirect URLs.
4. The GitHub Pages app uses `https://tef-irn-trainer.vercel.app` automatically (it can be changed in Tuteur → « Serveur IA de l’app »). Sign in with ☁️ Sync and features marked **IA** work.

Current setup: Vercel project `tef-irn-trainer` (deployed from this public repo), Supabase project shared with Arabic Made Easy and Escapade (this app's tables: `learner_state`, `study_events`).

## AI tutor connection

The browser UI is ready to POST to a server endpoint configured in the Tutor screen. Expected request body:

```json
{
  "message": "user message",
  "profile": {},
  "errors": [],
  "vocab": [],
  "state": {}
}
```

Expected response:

```json
{ "reply": "Tutor response" }
```

Keep the OpenAI API key only on the server. A production backend should also persist learner state, perform full writing/scan analysis, and issue short-lived credentials for realtime voice.

## Next production steps

Done since the first version: the PWA is live on GitHub Pages with a Vercel API, progress syncs through Supabase,
`/api/tutor`, `/api/analyze-writing`, `/api/analyze-notes` (images too), `/api/analyze-speech` and the realtime voice token
exist, and the question bank has 43 lessons plus the AI bank. Signing out here uses `signOut({scope:'local'})`, so it does
not sign the user out of the other apps that share the login. What is left:

1. **README top**: « What's in v2 (build 11) » and « AI tutor connection » describe the first version; bring them up to date.
