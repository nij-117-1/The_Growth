# Translation Challenge

**Slug:** `translation-challenge` · **Category:** Language · **Route:** `/linguistic/language-tester/challenge`

## Summary

The Translation Challenge gives the learner one short, real-life line to work with, at their CEFR level (the Common European Framework of Reference scale from A1, beginner, to C2, proficient). The learner writes an answer in their own words and presses **Check my answer**. The AI model then grades the answer with one of three verdicts, gives corrections and one tip. The learner can also open a model answer and a cultural tip.

Some checks that are not "correct" are saved as a mistake in the learner's memory and added to My Words, so the word can come back for review later. Which checks are saved depends on the direction and the verdict (see [data.md](data.md)). The challenge itself is not saved on the server. Only the current set and its progress stay in the browser.

Catalogue purpose (`docs/APP_CATALOGUE.md`): "Translate a real-life line and get it corrected."

## Where it is reached

- **Navigation board:** Language category, "Check" section, item "Translation Challenge". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- **Search text:** "Translate a real-life line and get it corrected." with the keywords "translation test language practice". Source: `webui/src/features/navigation/lib/page-descriptions.ts`.
- **Linguistic hub card:** title "Translation Challenge", description "Translate a real-life line and get your answer corrected.". Source: `webui/src/features/linguistic/lib/language-tester-tools.ts`.
- **URL:** `/linguistic/language-tester/challenge`. The route file is `webui/src/app/(authenticated)/linguistic/language-tester/challenge/page.tsx`. The folder `(authenticated)` is not part of the URL.
- **Browser title:** "Translation Challenge | Linguistic" (route metadata).
- **Redirects from old addresses:** none. `webui/next.config.ts` has a `redirects()` function, but it does not mention this route.

## Sub-apps, tabs, and modes

The page has one direction setting that changes what the challenge asks. It is not a separate page. All modes share this app's draft, data, and design.

- **Random:** the server picks one of the three directions below for each new challenge. It is the default.
- **Translate into target language** (`translate_to_target`): the source line is in the learner's native language, and the learner writes it in the language they are learning.
- **Translate into native language** (`translate_to_native`): the source line is in the language being learned, and the learner writes it in their native language.
- **Explain the meaning and nuance** (`explain_meaning`): the source is a phrase in the language being learned, and the learner explains its meaning in their native language.

Two related apps are not documented here:

- The multiple-choice test at `/linguistic/language-tester`. See `../language-quiz/README.md`.
- The fill-in-the-blank test at `/linguistic/language-tester/fib`. See `../fill-in-the-blank/README.md`.

## Access

- **Signed-in only.** The page is in the `(authenticated)` route group. Every server action reads the signed-in account through `getCurrentIdentity()` (`webui/src/features/ai/lib/llm.ts`), which calls `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`).
- **A language pair must be chosen first.** Both server actions read the saved pair with `getChosenLanguagePairForCurrentUser()`. If none is chosen, the server throws "Choose a language pair on the Linguistic page before using this tool.". The page also disables **New challenge** until a pair is chosen, and the language pair bar at the top of the tool shows "Choose a pair" with a link to `/linguistic`.
- **Whose data:** the saved memory and My Words belong to the signed-in account. The draft (form and current challenge) is kept in the browser's local storage, so it belongs to that browser on that device, not to the account.

## Exits and outcomes

- **Next challenge** (after a correct answer) or **New challenge** / **Regenerate** (header): makes a new challenge with the same settings. It replaces the current challenge, attempt, and feedback.
- **Check again:** grades the current text again. It is enabled only when the text has changed since the last check.
- **Show model answer / Hide model answer:** shows or hides the reference answer. The cultural tip appears once the learner has checked or revealed.
- **Copy** and **Download:** copy or download the challenge as Markdown text, with the attempt, feedback, reference answer, vocabulary, and cultural tip.
- **Reset to defaults** and **Clear saved draft:** see [flow.md](flow.md) and [data.md](data.md).
- **Outcome saved:** some checks that are not "correct" save a mistake to learner memory and, if the word is new for that language, to My Words. See [data.md](data.md).

## Index

- [architecture.md](architecture.md): the parts of the app, the server and browser split, and the AI calls.
- [flow.md](flow.md): the steps the learner takes and the page specification.
- [design.md](design.md): the layout, patterns, colour roles, and interaction rules, including exceptions to the project UI rules.
- [data.md](data.md): every stored record, its fields, and its lifecycle.
- [requirements.md](requirements.md): the numbered requirements with status, acceptance check, and source.

## Open questions

Checked by reading the code only. Nothing was run in a browser or against a real model.

- **Layout and look not run:** phone and desktop layout, the switch between form and result on phones, contrast, dark mode, and keyboard order were not checked on screen. The `lg` split (form and result side by side from 1024px) is from the class names in `ExplainerPageShell.tsx`.
- **Download format:** the file extension and MIME type that **Download** uses were not read in `ResultActions.tsx`. The Markdown content comes from `challengeMarkdown` in `webui/src/features/linguistic/language-tester/lib/export.ts`.
- **Model failure text:** the message shown when the model fails comes from the error string in `webui/src/features/ai/lib/structured.ts`. Only one of its messages was read: "The AI request failed. Check your model in Settings > AI, then try again.".
- **Trust in the check request:** `challengeCheckAction` takes `source_text` and `correct_reference` from the browser. The server does not compare them with the challenge it generated, so a client could grade against another reference. Confirm this is intended.
- **Stale pair on check:** when the learner's pair has changed, the result shows a warning, but **Check my answer** still runs. The server then uses the current pair's languages and level, not the pair the challenge was made for. Confirm this is intended.
- **No confirm for replacing work:** **New challenge** and **Regenerate** replace the current challenge and attempt with no confirm or undo. **Reset to defaults** is one tap, because this page does not set the `confirmReset` option of `DraftStatus`. The project UI rules ask for a confirm or undo for these. No reason is given in the code.
- **Full word list:** My Words holds up to 2000 words. When it is full, saving a mistake fails. `remember()` in `webui/src/features/linguistic/language-tester/lib/remember.ts` ignores the result, so the learner is not told.
- **Vocabulary count:** the prompt asks for up to 6 highlighted words. The schema in `webui/src/features/linguistic/language-tester/lib/signatures.ts` accepts up to 12.
- **Stop waiting on check:** only the challenge request has **Stop waiting**. Checking an answer cannot be stopped from the page.
- **Example line:** the example in the empty state is a fixed English sentence in `TranslationChallengePage.tsx`. It is not generated.
- **Ctrl/⌘ + Enter hint:** the shortcut that runs a check works in the answer box. The visible hint for it is only in the settings form, not in the answer card.
- **Mistake count:** each save of the same correction adds to its `count`, including repeat checks of the same attempt. There is no limit per attempt text.
- **Retention:** no cleanup was found for the browser draft, for the mistakes list (kept to 200 entries), or for My Words (kept to 2000 words). No written retention policy was found.
