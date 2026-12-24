# Notes for Claude

This repo is public. Never commit keys, tokens, project references, email addresses or personal details.

## 1. What the app is for
- Pasko (formerly TEF B2 Coach): a mobile-first PWA to prepare the TEF IRN at level B2 (residence and nationality files).
- Original practice only. Never copy CCI or TEF audio, texts or questions; official resources are only linked
  (README « Important distinction »).
- UI and exercises in French; explanations may be in English (`content/english/`).

## 2. Map
- Root, plain JS loaded by `index.html` (no bundler, no framework):
  - `app.js`: navigation, screens, `BUILD` and the update bar. `data.js`: base data and learner state.
  - `study.js`: flashcards, vocabulary, grammar pages. `exam.js`: examen blanc and mini-exams.
  - `topic.js`: lesson pages, notebook, answer checking, `ruleMatch`, `lessonLines()`. `daily.js`: leçon du jour, parcours, review picks.
  - `generators.js`: automatic drills. `conjugate.js`: conjugation engine. `bank.js`, `errcount.js`: practice bank and error counts.
  - `errmap.js`: Carte de mes erreurs (ranking of the most-missed fiche lines, pure and usable from Node; the card in « Mes erreurs »).
  - `jourj.js`: Jour J, the last 14 days before the exam (`plan` and `label` are pure; the card is in `daily.js`).
  - `dictee.js`: Dictée flash (sentence picker, word diff, the drill); its record is `S.dictee`, never `S.items`.
  - `support.js`: the contact address and the error reports (`tef_flags`). `bienvenue.html`, `welcome.html`, `site/`: the landing pages, outside the offline cache.
  - `connected.js`: Supabase sign-in and sync, calls to `api/`. `aibank.js`: AI question bank (IndexedDB + Supabase).
  - `translate.js`: word translation pane. `sw.js`: service worker (offline cache). `styles.css`, `manifest.webmanifest`, icons.
- `content/`: reading, listening, vocab, grammar cards, prompts; `grammar-plus-*` (lessons) and `grammar-more-*` (bank);
  `lessons/gNN.js` (one lesson per file, g29–g43); `english/en-N.js`; `fiches/fiches-N.js`; `usage.js`; `notebook-baseline.js`.
- `api/`: Vercel serverless functions (see section 6). `api/_lib.js` holds the shared helpers, `api/_limits.js` the input size caps, `api/_quota.js` the access gate and the monthly quota.
- `qa/`: `content-qa.txt`, `static-qa.txt`, `ui-qa.txt` (Playwright, phone-size). `QA.md`: release gates.
- `tests/`: `node --test` unit tests (`*.test.cjs`).
- `android/`: a WebView wrapper app; `MainActivity.java` loads the Pages URL with `v=<build>`.
- `supabase/migrations/`: SQL for the shared Supabase project (see section 7).
- `supabase/backup/`: `backup.sql` and `restore.sql` for this app's tables only (README « Backup and restore »); a new table goes in both.
- `.github/workflows/`: `ci.yml` (syntax and files), `pages.yml` (GitHub Pages), `android-apk.yml`.

## 3. Adding or changing a lesson
- Follow README « 43 lessons », « Lessons and the notebook », « English explanations », « Notebook versions ».
- A new `content/lessons/gNN.js` must be listed in all four: `index.html` (script tag with `?v=<build>`), `sw.js` (`ASSETS`),
  `qa/static-qa.txt` (`required` and `ASSETS`), `BANK_FILES` in `qa/content-qa.txt`.
- It needs its English entry in `content/english/en-N.js` (same line order as the lesson) and its fiche in
  `content/fiches/fiches-N.js`; content QA fails without them.
- Its `order` must be unique and come after the lessons its exercises rely on.
- Notebook comparison: line keys come from `lessonLines()` in `topic.js`; copies are compared line by line, and pages copied
  before build 19 against `content/notebook-baseline.js`. Changing a line's text marks it as new for every learner, so do not
  reword lines or table rows lightly. Never edit `notebook-baseline.js`.
- When a French rule, tip or summary line moves, change the English array the same way.
- Exceptions in tables go at the end of the last cell as `(mais …)`, nowhere else.

## 4. Releasing
- One build number, raised by one per release, in all of these (static QA checks they match):
  - `index.html`: visible `v2.6 • build N` and every `?v=N` on scripts and styles;
  - `app.js`: `const BUILD=N` (the update bar offers a reload when the live `index.html` has a higher build);
  - `sw.js`: `CACHE='tef-b2-coach-vN'` (a new cache name makes phones fetch the new files);
  - `android/.../MainActivity.java`: `v=N` in `APP_URL`.
- A change to any cached file is not seen by installed apps until the build is raised.
- Pull request and commit titles start with `Build N:` (see `git log`).

## 5. Commands
- `npm test`: unit tests (conjugation, error counts, translation word picking, variety).
- `npm run qa`: `qa:content`, `qa:static`, `qa:ui` (UI needs Playwright and a browser).
- Serve locally: `python -m http.server 8000`, then open `http://localhost:8000`.
- Node 22 or later (`package.json` engines).

## 6. AI
- All AI calls go through `api/`; the browser never holds a key. Keys live only in the Vercel environment (`.env.example` lists the names).
- Endpoints: `config` (is the AI on, public Supabase settings), `tutor` (chat coach), `analyze-writing`, `analyze-speech`,
  `analyze-notes` (handwritten notes, image or text), `generate-exercises` (10 new exercises, mix mode),
  `translate` (word pane, Haiku), `realtime-token` (short-lived OpenAI voice session).
- Every AI-written answer key or correction gets a second checking pass: `verify` in `generate-exercises.js`,
  `qaJSON` / `qaText` in `_lib.js` for the analyses and the tutor. Keep it; never return unverified keys.
- Model names: `claudeModels()` and the OpenAI defaults in `api/_lib.js`; `translate.js` and `realtime-token.js` set their own.
  Env vars (`ANTHROPIC_MODEL`, …) override. Use only current model ids.
- Every endpoint that calls a model first checks the signed-in user with `verifyUser` (`config` needs no sign-in), then
  calls `consumeQuota(user, kind)` from `api/_quota.js` after its size checks and before the first paid call. A new paid
  route gets its `kind` and its cap in `CAPS` there, and a line in the `ROUTES` list of `tests/quota.test.cjs`.
- Access fails closed: an empty `ALLOWED_EMAILS` refuses everyone unless `OPEN_ACCESS=true`. Never add a key that can
  write to the shared database: usage is counted through the `tef_ai_consume` function with the learner's own session.
- Errors leave a route through `fail(res, e, route)`; it logs the route and the status only, never a body or a learner's text.

## 7. Shared database and login
- The Supabase project and its login are shared with two other apps.
- Touch only this app's tables: `learner_state`, `study_events`, `tef_ai_questions`, `tef_flags`, `tef_ai_usage` (written only by the functions `tef_ai_consume` and `tef_ai_add_tokens`). Keep row level security (own rows only).
- Never reset, repair or squash migrations; add a new numbered file in `supabase/migrations/` and let the owner run it.
- Never change project-wide Auth settings (providers, redirect URLs, email templates, rate limits).
- Sign out with `signOut({scope:'local'})`: the default global scope signs the user out of the other apps too.

## 8. Definition of done
- `npm test` and `npm run qa` pass (say in the PR what could not run).
- Works offline (new files added to `sw.js`) and on a phone-size screen (no sideways scroll, header clear).
- French typography kept: « » with spaces inside, ’ apostrophes, accents (capitals too), a space before ; : ! ? as in the existing content.
- A new feature gets its README section, titled with its build number.
- The build number is raised (section 4) when shipped files change.
