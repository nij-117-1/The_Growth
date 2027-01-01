# Overheard

## Summary

Overheard is a listening practice page in the Language area. The app makes a short spoken scene in the learner's target language, such as an announcement at a station or a short exchange with shop staff. The learner listens first, then chooses what they should do. Words and translation are hidden until they answer.

Key terms used in these docs:

- **Language pair**: the native language and target language the learner chose for the Language area. The app reads it from the saved profile, never from the browser.
- **Place**: one of twelve everyday settings (for example "Bus and train"). The learner picks one, or "Any place".
- **Engine**: the shared server-side wrapper that calls the AI model for every Language tool (`webui/src/features/linguistic/shared/run.ts`).
- **Learner memory**: the per-user record of what the learner practised and what they got wrong. Stored per user in the app data folder.
- **My Words**: the per-user list of saved words, used later for review.

The page is one screen. The form (language pair, place, start button) sits beside the result on a desktop. On a phone it is two pages: the form, then the result.

## Where it is reached

- **Route**: `/linguistic/overheard`. The page file is `webui/src/app/(authenticated)/linguistic/overheard/page.tsx`. The route group `(authenticated)` does not appear in the URL.
- **Navigation board**: the Language category in `webui/src/features/navigation/lib/app-categories.ts` (line 56) lists it under the heading "Practise", next to "Numbers by Ear" and "Language Roleplay".
- **Search keywords**: `webui/src/features/navigation/lib/page-descriptions.ts` (line 81) maps the route to the description and the search words "listening comprehension station airport".
- **Linguistic hub**: the hub at `/linguistic` shows a card for it in the "Daily life" section. The card is registered in `webui/src/features/linguistic/lib/engine-tools.ts` (line 28) and placed in `webui/src/features/linguistic/lib/linguistic-sections.ts` (line 18).
- **Redirects from old addresses**: none found in the search of `webui/` source and config files. The search was not exhaustive (see Open questions).

## Sub-apps, tabs, and modes

- **None.** The place choice is a setting on the form, not a separate app. "Any place" and a named place use the same page and the same stored data.
- Shares the parent Language area's layout, language pair bar, and AI assistant panel. It does not have its own data beyond the records described in `data.md`.

## Access

- The page sits in the `(authenticated)` route group, so it is meant for signed-in users. The group's own layout was not read (see Open questions).
- The Language area's layout (`webui/src/app/(authenticated)/linguistic/layout.tsx`) loads the learner's saved language pair on the server for every page in the area.
- The generate action does not call `validateIdentity()`. It reads the pair through `getEnginePair()`, and the memory and My Words writes read the user through `getCurrentIdentity()` (see Open questions).

## Exits and outcomes

- **Hear another**: starts a new scene with the same place setting and pair. Shown after an answer, both at the end of the result and on the form. Its label on the form becomes "Hear another" once a result exists (otherwise "Start listening").
- **Change place**: on phones, returns from the result page to the form. Inputs are kept.
- **View last result**: on phones, opens the saved result from the form page.
- **Choose a pair**: when no language pair is chosen, links to `/linguistic`.
- **Saved** (after Save word): links to `/linguistic/words`, the My Words page.
- **Outcomes**: one answer per question. Each answer adds a practice record. A wrong answer also adds a learner-memory mistake and a My Words entry (see `data.md`).

## Open questions

- **Login gate not read**: the `(authenticated)` route group's layout was not opened, so the sign-in check is inferred from the group name.
- **Owner check differs from the project rule**: `webui/AGENTS.md` says the owner comes from `validateIdentity()` in each server action. The generate action does not call it. The memory and My Words writes use `getCurrentIdentity()`. Not checked whether that enforces the same check.
- **Draft storage scope**: the page is not wrapped in `ToolSessions`, and the Language layout does not supply one (checked). So the form and last result are saved in this browser's local storage. Not checked whether the per-subject key rule applies on this route (`useSubjectStorageKey` was not read).
- **Answers repeat after a refresh**: the saved result is restored, but the chosen answer is not. Answering again after a reload was read to record the practice and mistake again. Not run in a browser.
- **Answer and words kept in browser storage before answering**: the saved result includes the correct option (`answer`), the options, and the scene lines. The words are hidden on screen until the answer, but they are in local storage. Not checked in browser developer tools.
- **Answer checked in the browser**: the right answer is compared in the browser against the saved result. The server does not re-check an answer.
- **Activity log storage not read**: `recordPractice` calls `logDone` with label "Overheard". The log's storage and how it de-duplicates per day were not read (`webui/src/features/practice/communication/log`).
- **Two separate writes**: a wrong answer writes learner memory and My Words in two separate steps. A failure between them was not checked.
- **Scene length is only described**: the model is asked for "2 to 4 lines", but the schema enforces only at least one line.
- **Model and retry settings**: `runStructured` makes up to two attempts (from its own doc comment). The model name comes from `getLlmForCurrentUser`, which was not read.
- **Text-to-speech route not read**: when the learner's server voice is on, the spoken text goes to `/api/voice/speak`. What that route does with the text was not read.
- **Not run**: the app was not started. Layout at phone and desktop widths, dark mode, contrast, keyboard flow, and the three tests beside the lib files (`schema.test.ts`, `choice.test.ts`, `tally.test.ts`) were not run.
- **Redirects not exhaustively checked**: the search of `webui/` covered `.ts`, `.tsx`, `.js`, `.mjs` and `.json` files, but the output was cut off at 40 matches.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, the request path, connections, and AI calls.
- [flow.md](flow.md): the steps a learner takes, and the page specification with exact on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules, and exceptions to `webui/AGENTS.md`.
- [data.md](data.md): every stored record, its fields, and its lifecycle.
- [requirements.md](requirements.md): numbered requirements with status, acceptance checks, and sources.

Related: the platform architecture is in [../../../webui/architecture.md](../../../webui/architecture.md). The My Words data this app adds to is in [../my-words/README.md](../my-words/README.md). The activity log is in [../../organise/practice-log/README.md](../../organise/practice-log/README.md).
