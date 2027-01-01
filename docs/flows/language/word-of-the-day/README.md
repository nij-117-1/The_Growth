# Word of the Day

Catalogue purpose: "Discover a rich word from a target language with pronunciation, morphology, and history." On-screen heading: **Word of the Day**.

## Summary

Each day the app gives the learner one word in their target language, chosen for the day and for the options they picked. The result shows the word, its reading, how to say it, its meaning, an example sentence with a translation, and collapsed sections on when to use it, how it is built, its history and related words. The learner can save it to My Words, then write one sentence with it and get AI feedback. A strip shows the last seven days, and earlier words can be reopened.

Terms used here:

- **Word of the day**: the word kept for one date and one set of options. The same options on the same day give the same word.
- **Style**: the register of the word (Basic, Academic, Poetic, Slang, or Random).
- **Theme**: the subject the word is chosen from (a preset, Random, or a custom value).
- **Special request**: free text the learner adds (up to 1000 characters).
- **Past words**: earlier words, kept per user, shown newest first.
- **Now you use it**: the sentence box under the result, checked by the model.

## Where it is reached

- Navigation board: Language → "Learn" → **Word of the Day** (`webui/src/features/navigation/lib/app-categories.ts`, path `/linguistic/word-of-the-day`).
- URL: `/linguistic/word-of-the-day`. Page file: `webui/src/app/(authenticated)/linguistic/word-of-the-day/page.tsx`.
- Browser title: "Word of the Day | Linguistic".
- Linked from: My Words (empty state: "Get today's word", `webui/src/features/linguistic/words/components/MyWordsPage.tsx`) and the tool directory entry (`webui/src/features/linguistic/lib/word-of-the-day-tools.ts`).
- Redirects from old addresses: none found.

## Sub-apps, tabs, and modes

- **Choose a style or theme (optional)**: a closed disclosure holding the style, theme and special-request fields. It opens on its own when a value is not the default.
- **Now you use it** (PracticeBox): the sentence practice under the result. Not a separate app.
- **Past words** (disclosure) and **Last 7 days** (strip): views of earlier words. Opening an earlier word shows it as the result.

## Access

- The `(authenticated)` layout runs `requireAccountReady()` and `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`). Server actions and stores get the user from `getCurrentIdentity()` (`webui/src/features/ai/lib/llm.ts`), which calls `validateIdentity()`.
- Without a chosen pair: "Show today's word" is disabled and the pair bar asks for one.
- Earlier words are read on the server for the signed-in user; a damaged store still shows today's word.

## Exits and outcomes

- **Save word** (on the result): adds the word to My Words; "Saved" links to `/linguistic/words`.
- **Open** (past words): shows that earlier word.
- **Press “Show today's word” for a current one** (when the shown word is older or in another language): asks for today's word.
- **Copy and download** (result actions, from the shared result component): export the word as text.
- The page links to My Words only through Save word.

## Open questions

- **Form defaults.** The form's starting values are Japanese and English (`DEFAULTS` in `WordOfTheDayPage.tsx`), but the server always uses the saved pair. Check that the defaults are never shown to the learner.
- **Theme list.** The theme choices are fixed presets plus Random and a custom value. Not checked whether the custom value is saved.
- **Pages not in the catalogue.** This page does not link to `/linguistic/culture`, `/linguistic/idioms`, `/linguistic/lesson`, `/linguistic/poet-engine`, `/linguistic/politeness`, `/linguistic/reply`, `/linguistic/rewriter`, `/linguistic/story`, `/linguistic/translator`, `/linguistic/word-family`.
- **Read only, not run.** The date handling for time zones and the "Show today's word" behaviour across days were not run. Checked by reading only.

## Index

- `architecture.md`: parts, server and browser split, request path, AI calls.
- `flow.md`: the form, the result, the practice, the history, and each state.
- `design.md`: layout, patterns, colour roles, and exceptions.
- `data.md`: the daily store, the form, practice, and lifecycle.
- `requirements.md`: numbered requirements with status and source.
