# Memory Drills: architecture

## Parts

- **Pages** (`webui/src/app/(authenticated)/remember/memory/`):
  - `page.tsx` is the hub. It reads the practice log and computes each drill's standing.
  - `[exercise]/page.tsx` is the drill page for `words`, `numbers`, `names`, and `list`. Any other value returns "not found". `palace` is not in this list, so the static palace route handles it.
  - `palace/page.tsx` is the Memory Palace (documented in its own folder).
  - `loading.tsx`, `error.tsx`, `palace/loading.tsx`: loading and error screens.
- **Components** (`webui/src/features/gym/memory/components/`):
  - `MemoryHub.tsx`: the "Next up" card and the list of drill cards.
  - `DrillTrainer.tsx`: the drill itself (start screen, study, recall, check).
  - `shared.tsx`: the study clock, the result panel, the recent-rounds bars, and the round-saving hook.
  - `PalaceGym.tsx` and `PalaceWalk.tsx`: the palace list and the walk (see Memory Palace).
  - `Face.tsx`: draws a simple face with one feature. No images.
  - `UseOnYourOwn.tsx`: adds your own item to the Question Bank.
- **Server actions** (`webui/src/features/gym/memory/actions.ts`):
  - `recordRoundAction`: saves one round to the practice log and to the progress list.
  - `savePalaceAction`, `recordPalaceResultAction`, `deletePalaceAction`: palace save, last walk, and delete.
- **Pure rules** (`webui/src/features/gym/memory/lib/`):
  - `exercises.ts`: the five activities, titles, tips, and worked examples.
  - `levels.ts`: level rule (`nextLevel`), the size of each drill at each level (`sizeFor`), and `standings`, which replays the log.
  - `generate.ts`: builds word lists, digit strings, and people from a seeded random source. No model.
  - `score.ts`: marks recall. Case, spacing, and punctuation are ignored.
  - `next.ts`: picks the suggested drill and the recent rounds.
  - `palace.ts`: palace rules (minimum 3 and maximum 20 places, name length limit 60).
  - `store.ts`: reads and writes saved palaces.

## Server and browser split

- The server decides the level, the size of the round, and the list of suggested drills. The browser shows them.
- The browser creates the study material from the seed the server sends, scores the typed answer when you press Check, and shows the result.
- Saving is a server call made after the check. If it fails, the result stays on screen with "This result could not be saved." and a retry button.

## Request path

```text
Check my answer (DrillTrainer)
  → score.ts marks the typed text against the material
  → useRounds / save (shared.tsx) calls recordRoundAction(activity, correct, total, ms)
  → validateIdentity()
  → logPractice: adds { kind: "memory", activity, correct, total, ms } to the practice log
  → recordSession: adds a result and a log entry to the progress list
  → revalidatePath("/remember/memory")
  → the result panel shows "Saved to your progress." and the new level
```

```text
Hub page load (page.tsx)
  → validateIdentity()
  → readPracticeLog(username)
  → standings(log) for each drill
  → MemoryHub shows "Next up" and the cards
```

## Connections to other apps

- The practice log (`gym.practice`) is shared with the Gym's other exercises. Its entries include kind `memory`.
- The progress list (`gym.results`) feeds the progress page.
- The "Now use it on something of yours" box calls the Question Bank's add action (`addMemoryQuestionAction`), so the item appears in [Spaced Revision](../spaced-revision/README.md) and the [Memory Quiz](../memory-quiz/README.md).
- The Memory Palace shares the level for its own walk size.

## AI and external calls

- None. Drill material and scoring are generated and checked by code. No model is called and no data leaves the server.
- Your typed answers and the item you save under "Now use it on something of yours" are stored in your own files. Nothing is sent to a third party.
- eu-compliance-review does not apply to the drills themselves, because there is no model call. It applies to the Question Bank when that item is saved, if the item holds personal data (the page asks you not to put passwords or card numbers there).
