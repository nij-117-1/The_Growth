# Sounds and Script

Catalogue name: **Sounds & Script**. On-screen heading: **Sounds and Script**. Catalogue purpose: "Learn the letters and sounds, and tell similar ones apart."

## Summary

A beginner's page for a new writing system. For the four scripts built into the app (Japanese hiragana and katakana, Korean basic Hangul letters, and the Russian alphabet), the letters come in small groups with a reading, and the learner can check themselves with quizzes. For any other target language, the app asks the model to build a chart of its writing system once and saves it. The page has three tabs:

- **Letters**: the groups of letters, each opens to its letters with readings, how to say them, an example word, and a "Check these {n} letters" button.
- **Easy to confuse**: pairs of letters that look or sound alike, with a tip on telling them apart.
- **Practise**: a ten-question drill ("See it, give the reading" or "Hear it, pick it"). Progress per group is kept and the next group is offered.

Terms used here:

- **Script**: a writing system (for example Hiragana). Some languages have two (Japanese).
- **Group**: a set of letters taught together (for example the first five hiragana).
- **Learned**: a group where a round scored at least 80 percent right (`PASS_SHARE`).
- **Reading**: the romanized sound of a letter, for example "ka".
- **Chart**: the AI-built version of the script for scripts the app has no fixed list for.

## Where it is reached

- Navigation board: Language → "Learn" → **Sounds & Script** (`webui/src/features/navigation/lib/app-categories.ts`, path `/linguistic/sounds`). The board label is "Sounds & Script"; the page heading is "Sounds and Script".
- URL: `/linguistic/sounds`. Page file: `webui/src/app/(authenticated)/linguistic/sounds/page.tsx`.
- Browser title: "Sounds and Script | Linguistic".
- Linked from: no other file in `webui/src` links to `/linguistic/sounds` (checked by search). The hub's cards do not list it.
- Redirects from old addresses: none found.

## Sub-apps, tabs, and modes

- **Letters** (tab): the groups and the letters. Shares the pair, the script choice and the AI notes with the other tabs.
- **Easy to confuse** (tab): confusable pairs. Shares the same chart.
- **Practise** (tab): the drill. Modes inside it:
  - **See it, give the reading** (default): shows a letter, the learner types or picks its reading.
  - **Hear it, pick it**: plays a sound and the learner picks the letter.
  - **Type the reading instead of picking** (checkbox, shown for scripts with fixed readings): the learner types the reading in the "Reading" box.
- **Script** (buttons, only when the language has two fixed scripts): Hiragana or Katakana for Japanese.
- **Next group card** (above the tabs): names the next group not learned, with "Check these {n} letters", or "Mixed round" when all are learned.

## Access

- The `(authenticated)` layout runs `requireAccountReady()` and `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`). Server actions and stores get the user from `getCurrentIdentity()` (`webui/src/features/ai/lib/llm.ts`), which calls `validateIdentity()`.
- Without a chosen pair: only the pair bar is shown ("Choose a language pair before using this tool.", "Choose a pair"); no chart or tabs.
- The saved AI notes and progress are kept in the browser (see `data.md`) and on the server (the notes only).

## Exits and outcomes

- **Save word** on an example word: adds it to My Words; "Saved" links to `/linguistic/words`.
- **Check these {n} letters** (Letters tab): opens the Practise tab with that group selected.
- **Check next: {group}** (end of a round): starts the next group.
- The page has no link to another app beyond My Words.

## Open questions

- **Name mismatch.** Catalogue and navigation say "Sounds & Script"; the heading says "Sounds and Script".
- **Letter mistakes go into My Words.** A wrong answer in the drill saves the letter as a mistake, and My Words then shows that letter as a word (`memory/store.ts` only excludes the `numbers` activity). Check whether letters should be saved as words.
- **Scripts covered.** Fixed lists exist for Japanese (hiragana, katakana), Korean (basic Hangul letters) and Russian only. Other languages get an AI chart. Not checked which scripts the chart handles well.
- **Pages not in the catalogue.** No link from this page to `/linguistic/culture`, `/linguistic/idioms`, `/linguistic/lesson`, `/linguistic/poet-engine`, `/linguistic/politeness`, `/linguistic/reply`, `/linguistic/rewriter`, `/linguistic/story`, `/linguistic/translator`, `/linguistic/word-family`. Not opened by this app.
- **Read only, not run.** The drill, the audio, and the layout at phone widths were not run. The tests in `sounds/lib/*.test.ts` were not run.

## Index

- `architecture.md`: parts, server and browser split, request path, AI calls.
- `flow.md`: the tabs, the drill, and each state.
- `design.md`: layout, patterns, colour roles, and exceptions.
- `data.md`: the stored chart or notes, progress, mistakes, and lifecycle.
- `requirements.md`: numbered requirements with status and source.
