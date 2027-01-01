# Riddles

## Summary

Riddles is the Riddle Generator at `/think/riddle`. The AI writes one riddle at a chosen level and theme. The person types an answer and gets feedback on each guess, with a short "thought redirection" note. Hints come one at a time on request. The person can open the solution, give up, or ask for an easier or harder riddle. Past riddles are kept in a list the person can reopen.

Terms used in this doc:

- **Riddle**: the text the AI writes, with its hidden solution and a "cognitive trigger" (the thinking twist the riddle uses). The screen calls the trigger "The mental hook".
- **Attempt**: one typed guess, checked by the AI.
- **Hint**: one extra nudge, asked for on request. Never the answer.
- **Gave up**: the solution was opened before the riddle was solved.
- **Riddle record**: the counts shown beside the page: "Played", "Solved", and "First try". Worked out from the history and the open riddle, not stored on their own.

## Where it is reached

- Navigation board: Think category, "Practise" group, `/think/riddle` (`webui/src/features/navigation/lib/app-categories.ts`, line 29).
- Think hub: "Riddle", in the "More practice tools" group (`webui/src/app/(authenticated)/think/page.tsx` list). See [Think Drills](../think-drills/README.md).
- Page metadata title: "Riddle Generator | Practice".
- URLs:
  - `/think/riddle`: the only page. It also accepts `?session=<id>` to open a named session. The id must be 1 to 64 letters, digits, underscores, or hyphens; other values are ignored.
- Redirect from an old address: `/practice/riddle/:path*` moves to `/think/riddle/:path*` (`webui/next.config.ts`, line 122, permanent).

## Sub-apps, tabs, and modes

This app has no tabs. Its parts on one screen are:

- **Start card** ("Think sideways"): shown before the first riddle. Holds the settings and a worked example.
- **Settings** (difficulty, theme, riddle type, thinking skill): shown on the start card, and in the "Change level or theme" disclosure once a riddle is open.
- **Example riddle** (warm-up): a fixed riddle with its answer in a disclosure. Labelled "example, not AI-written".
- **Open riddle**: the riddle text, the answer box, verdict, hints, solution, and next actions.
- **Riddle record**: the counts and the history list, on wide screens beside the riddle.
- **Sessions**: the session bar in the header. Each session keeps its own riddle and history (shared sessions feature).

## Access

- The authenticated area checks sign-in first.
- Every AI action uses the signed-in person's AI settings, through `getLlmForCurrentUser`, which calls `validateIdentity()` (`webui/src/features/ai/lib/llm.ts`).
- Saved sessions are read and written through session actions that call `validateIdentity()`.

## Exits and outcomes

- **Next riddle**: writes a new riddle at the same level. Archives the open riddle to the history first.
- **Try a harder one (next level)** or **Try an easier one (previous level)**: writes a new riddle one level up or down. Shown only after a first-try solve (harder) or a give-up (easier), and only when a next or previous level exists.
- **Open again / Continue this riddle**: brings a past riddle back as the open one. The open one moves to the history.
- **Clear history** (two taps): removes all past riddles from the list.
- **New riddle** (start card and settings): writes a riddle. Archives the open one first.

Outcome of a riddle: solved on the first try with no hints, solved later, solution revealed, or not solved. The record shows how many were played, solved, and solved on the first try.

## Open questions

- Phone and tablet layout was not run in a browser. Checked by reading only.
- The text of the error when the AI is not set up was not read. The page shows whatever message the action returns.
- Whether an AI reply that arrives after a new riddle is dropped was read in code (the riddle text is compared), not run.
- The riddle's solution is kept in plain text in the saved round and the history. See `architecture.md` and `data.md`. Whether that is intended was not checked with the owner of the feature.
- The history keeps at most 25 riddles (`HISTORY_LIMIT`). Whether a session keeps a different number was not checked.

## Index

- [Architecture](architecture.md): the parts, the server and browser split, the AI calls.
- [Flow](flow.md): the one page, its states, and its actions.
- [Design](design.md): layout, patterns, colour roles, exceptions.
- [Data](data.md): the riddle round, the history, and where they are stored.
- [Requirements](requirements.md): numbered requirements with status and source.
- Related: [Puzzles](../puzzles/README.md), [Think Drills](../think-drills/README.md), [Bias Trainer](../bias-trainer/README.md).
- Webui architecture: [webui architecture](../../../webui/architecture.md).
