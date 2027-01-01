# Sentence Patterns

Catalogue name: **Sentence Patterns**. On-screen title: **Pattern Drill**. Catalogue purpose: "Swap words in one sentence pattern until it comes easily."

## Summary

The learner gets one useful sentence pattern (for example a blank pattern such as ___ please, where the blank is three underscores) at their level, with three example sentences, and then a drill of six cues. Each cue is a sentence in the native language and a word to put into the pattern's blank. The learner types the whole sentence in the target language. Code checks the answer against the accepted versions; if it does not match, the learner can ask the model to check their version.

Terms used here:

- **Pattern**: a sentence with a blank, shown as `___`, that the learner fills with different words.
- **Cue**: the sentence in the native language that the learner must say in the target language.
- **Accepted answers**: the correct ways to write the whole sentence, with the most usual first.
- **AI check**: a second call to the model that judges the learner's own version. Only when asked.

## Where it is reached

- Navigation board: Language → "Learn" → **Sentence Patterns** (`webui/src/features/navigation/lib/app-categories.ts`, path `/linguistic/patterns`).
- URL: `/linguistic/patterns`. Page file: `webui/src/app/(authenticated)/linguistic/patterns/page.tsx`.
- Browser title: "Pattern Drill | Linguistic". On-screen heading: "Pattern Drill".
- Linked from: no file in `webui/src` links to `/linguistic/patterns` (checked by search). The starter pack list (`webui/src/features/skill-workspace/lib/starter-packs.ts`) does not include it.
- Redirects from old addresses: none found.

## Sub-apps, tabs, and modes

- **Drill** (inside the page): six cues, one at a time. Not a separate app.
- **Another pattern** / **Next pattern**: asks the model for a different pattern. It is not a separate mode.
- **Drill again**: restarts the same six cues for the same pattern.
- **Starter topics** (five one-tap buttons) fill the topic box and start at once.

## Access

- The `(authenticated)` layout runs `requireAccountReady()` and `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`). Server actions and stores get the user from `getCurrentIdentity()` (`webui/src/features/ai/lib/llm.ts`), which calls `validateIdentity()`.
- Without a chosen pair: the pair bar asks for one and the buttons are disabled ("Show pattern" is disabled, starter buttons are disabled).
- Server actions read the pair from the saved state; a request without a pair fails with the pair message.

## Exits and outcomes

- **Give me a different pattern** (after a pattern is shown): asks for a new pattern (a fresh model call).
- **Another pattern** (the back label on small screens): returns to the form.
- **Finish** (on the last cue) → "Drill finished: {right} of {total} right." and **Next pattern** / **Drill again**.
- A missed sentence is saved as a mistake. The mistake also adds the accepted sentence to My Words for review (`features/linguistic/memory/store.ts`, `recordMistake`). See `data.md`.
- The page links nowhere else.

## Open questions

- **Name mismatch.** Catalogue and navigation say "Sentence Patterns"; the heading says "Pattern Drill".
- **Reveal saves a mistake.** "Show answer" records the miss with whatever was typed, which may be empty. Check whether an empty answer should be saved.
- **Pages not in the catalogue.** This page does not link to `/linguistic/culture`, `/linguistic/idioms`, `/linguistic/lesson`, `/linguistic/poet-engine`, `/linguistic/politeness`, `/linguistic/reply`, `/linguistic/rewriter`, `/linguistic/story`, `/linguistic/translator`, `/linguistic/word-family`.
- **Read only, not run.** The drill's matching rules are tested in `lib/answer.test.ts`, which was not run. Phone layout was not run.

## Index

- `architecture.md`: parts, server and browser split, request path, AI calls.
- `flow.md`: the form, the pattern, the drill, and each state.
- `design.md`: layout, patterns, colour roles, and exceptions.
- `data.md`: stored pattern, form, mistakes, practice, and lifecycle.
- `requirements.md`: numbered requirements with status and source.
