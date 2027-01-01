# Language Quiz

## Summary

Language Quiz is the multiple-choice test in the Language group. The page is at `/linguistic/language-tester`, and its browser title and heading are "Multiple-Choice Test". The learner picks a CEFR level, a situation, a number of questions (1 to 10), and optional details about themselves. An AI model writes a test for their saved language pair. The learner answers each question, checks the answers, and reads an explanation for every question.

Terms used in these docs:

- **CEFR level**: the Common European Framework of Reference scale, from A1 (beginner) to C2 (proficient). The app offers A1, A2, B1, B2, C1 and C2.
- **Language pair**: the learner's native language and target language. They are chosen on the Linguistic hub and read from the saved profile on the server, never from the browser.
- **Draft**: the form values and the current test, kept in browser storage so a refresh restores them.
- **Learner memory**: the app's per-person record of mistakes. Mistakes from this test are written there.
- **My Words**: the saved word list. Each wrong answer's correct option is added to it, with the source "mistake".
- **Past scores**: the last 10 test scores, kept in this browser only.

## Where it is reached

- Navigation board: category **Language**, section **Check**, item **Language Quiz**. Source: `webui/src/features/navigation/lib/app-categories.ts` (line 58).
- Catalogue entry: **Language Quiz**, `/linguistic/language-tester`. Source: `docs/APP_CATALOGUE.md`.
- URLs:
  - `/linguistic/language-tester`: this app.
  - `/linguistic/language-tester/roleplay`: redirects to `/linguistic/roleplay`. See "Sub-apps" below.
  - `/linguistic/language-tester/fib` and `/linguistic/language-tester/challenge`: separate apps, described in one line each below.
- Redirects from old addresses: `/linguistic/language-tester/roleplay` goes to `/linguistic/roleplay`. The code comment says the old Roleplay Coach was merged into Roleplay Chat and that old links land on the merged tool.

## Sub-apps, tabs, and modes

- **Multiple-choice test** (this app, `/linguistic/language-tester`). It uses its own draft and score history in this browser. It writes learner memory and My Words, which the other language tools share. It uses the same form and page shell as the two sibling testers.
- **Fill in the blank** (`/linguistic/language-tester/fib`): a sentence with one missing word, graded with feedback. It uses the same shared layout. See `../fill-in-the-blank/README.md`.
- **Translation challenge** (`/linguistic/language-tester/challenge`): translate a line and get the attempt corrected. It uses the same shared layout. See `../translation-challenge/README.md`.
- **Roleplay redirect** (`/linguistic/language-tester/roleplay`): a redirect only. It does not render a page. The coached roleplay is the merged tool at `/linguistic/roleplay`, which is not documented here.
- **Modes inside this page**:
  - New test: "Start test", the example buttons, "Regenerate", and "Try {level} next".
  - Retry: "Retry missed (n)", which keeps the correct answers and clears the wrong ones.
  - Start over: clears every answer on the same questions.

## Access

- Sign-in: the page sits in the authenticated route group. The layout imports `requireAccountReady` and `validateIdentity` from `webui/src/features/identity/lib/auth-guard` and calls `validateIdentity()` (`webui/src/app/(authenticated)/layout.tsx`, lines 15 and 34).
- Server check for the test: the generate action reads the learner's chosen language pair for the current user. If no pair is chosen it fails with "Choose a language pair on the Linguistic page before using this tool." Source: `webui/src/features/linguistic/language-profiles/lib/profiles-store.ts` (line 38).
- Memory and My Words are written on the server for the current user only. The browser sends no user id.

## Exits and outcomes

- A test on screen, with its answers saved in the draft.
- After "Check answers": a score ("Score: X / Y"), a next-step suggestion, and an entry in Past scores. Each wrong answer is added to learner memory and My Words, if the test's target language matches the saved pair.
- Copy or Download: the test and its answer key as Markdown. Nothing is stored on the server for this.
- Links out: "Change" opens `/linguistic/language-profiles`. "Choose a pair" opens `/linguistic`. Both come from the language pair bar.

## Open questions

- Layout at a 1366 by 768 window, a 1920 monitor, and phone widths was not run. These docs come from code reading. Contrast and dark mode were not checked in a browser.
- The catalogue purpose says this tool generates "fill-in-the-blank, translation challenges, and coached roleplays". The code on this page generates only multiple-choice questions. The other two live on their own routes, and roleplay is a redirect. The catalogue was not edited.
- Name mismatch: the catalogue and navigation call it "Language Quiz". The page heading and browser title say "Multiple-Choice Test".
- `webui/src/features/navigation/lib/page-descriptions.ts` has entries for `/linguistic/language-tester/fib` and `/linguistic/language-tester/challenge`. A search for `/linguistic/language-tester` found no entry for this root route, so it may have no search description.
- The generation prompt asks for explanations in the native language and for target-language proficiency, but it does not say which language the question text and options must be written in. Check with a real run.
- The quiz shows the privacy note "Your language pair and these settings are sent to the AI model." The learner's goal from the profile is also sent (see `architecture.md`). Whether the note should name it is for the `eu-compliance-review` skill to decide.
- Reset to defaults clears the current test as well as the form (`resetDraft` sets the result to null), and it has no confirm. Confirm that this is intended.
- "Regenerate" and "Try {level} next" replace the current test with no confirm. Confirm that this is intended.
- Whether My Words removes or reviews the words this quiz adds was not checked. Only the shared words code that adds them was read. See `../my-words/README.md` for that app.
- The fill-in-the-blank and translation-challenge docs were not present when this folder was written. The links to them may not resolve until those docs exist.
- The adopted-design comment at the top of `LanguageTesterPage.tsx` is dated 2026-12-30 and credits design-lab. Its date and credit were not verified.

## Index

- `architecture.md`: the parts of the page and the server actions, the server and browser split, the request path, and the AI call.
- `flow.md`: the pages in order, with every state and action, and the page spec for the roleplay redirect.
- `design.md`: layout on desktop and phone, colour roles, interaction rules, and the exceptions to `webui/AGENTS.md`.
- `data.md`: the draft, Past scores, learner memory, and My Words records, with fields, lifecycle, and an example.
- `requirements.md`: the numbered requirements with status, acceptance check, and source.
