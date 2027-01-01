# Memory Palace: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/remember/memory/palace/page.tsx`): loads your palaces and your palace level, then renders the palace screen. `loading.tsx` shows "Loading your palaces…".
- **Components** (`webui/src/features/gym/memory/components/`):
  - `PalaceGym.tsx`: the header (level and walk size), the technique box, the palace list, and the form.
  - `PalaceWalk.tsx`: the walk. It shows one stop at a time, then the recall fields, then the result.
  - `PalaceGym.tsx` also has `RouteStops`, which shows the numbered stops of a palace as chips.
- **Server actions** (`webui/src/features/gym/memory/actions.ts`): `savePalaceAction` (create or rename or change stops), `recordPalaceResultAction` (keep the last walk), `deletePalaceAction` (delete). The walk's round itself is saved with `recordRoundAction`, the same action used by the drills.
- **Pure rules** (`webui/src/features/gym/memory/lib/palace.ts`): limits (3 to 20 places, 20 palaces, 60 characters for a name or a place), the palace problem check, the route hint, the last-walk line ("Last walk: X of Y in the right place" or "Not walked yet"), route comparison (`sameRoute`), and `normalizePalaces`, which cleans stored data.
- **Storage** (`lib/store.ts`): reads and writes the per-user palace list through the user data store.
- **Shared drill pieces**: the level rule and walk size (`levels.ts`), the in-order scorer (`score.ts`), and the round-saving hook and result panel (`shared.tsx`).

## Server and browser split

- The server checks the name and places again, enforces the limits, keeps the palace list, and writes the result. The browser checks for empty fields to show a message early, but the server decides.
- The browser keeps the typed answers while the walk is in progress. The last walk is saved only when you check.
- A palace id is generated on the server. The browser only sends the id it was given.

## Request path

```text
Save palace (PalaceGym form)
  → savePalaceAction({ id, name, places })   [server action]
  → validateIdentity()
  → zod check, palaceProblem(name, places)
  → updatePalaces(username, change)          [lib/store.ts → user data store]
  → revalidatePath("/remember/memory/palace")
  → list shows "Saved <name>."
```

```text
Check my answer (PalaceWalk)
  → scoreInOrder(items, fields)              [score.ts]
  → recordPalaceResultAction(id, correct, total)  → keeps the last walk on the palace
  → recordRoundAction("palace", correct, total, ms)  → practice log and progress list
  → result panel shows marks and "Saved to this palace's history."
```

## Connections to other apps

- The palace level is computed from the same practice log as Memory Drills (`standings`). A walk adds a `palace` entry to that log, so the level moves with the drills.
- The progress list and the practice log are the same stores used by Memory Drills.

## AI and external calls

- None. The palace, the walk, and the scoring are code only. No model is called.
- Your place names and items stay in your own user data file.
- eu-compliance-review does not apply, since no personal data goes to a third party.
