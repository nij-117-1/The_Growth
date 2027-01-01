# Memory Palace: requirements

Status key: Built, Partial, Not built, Unknown. Checks were done by reading the code.

## Functional

1. **MEMORY-PALACE-FR-01** (Built): A palace is saved with a name and 3 to 20 places.
   - Check: saving a name with two places shows an error; with three places it shows "Saved <name>.".
   - Source: `webui/src/features/gym/memory/lib/palace.ts` (`MIN_PLACES`, `MAX_PLACES`, `palaceProblem`); `actions.ts` (`savePalaceAction`).

2. **MEMORY-PALACE-FR-02** (Built): Up to 20 palaces can be kept; a 21st is refused.
   - Check: with 20 palaces, "New palace" is disabled and the error "You can keep up to 20 palaces. Delete one first." appears on save.
   - Source: `palace.ts` (`MAX_PALACES`); `actions.ts`; `PalaceGym.tsx`.

3. **MEMORY-PALACE-FR-03** (Built): The walk shows one stop at a time, with the item to picture.
   - Check: the counter reads "Stop 1 of 3 in <name>" and the text "Imagine a giant <item> right here. Make it move, make a noise, get in your way." shows.
   - Source: `components/PalaceWalk.tsx`.

4. **MEMORY-PALACE-FR-04** (Built): Recall is checked in order, with case and spacing ignored.
   - Check: typing the stops in the right order gives "N of N in the right place".
   - Source: `lib/score.ts` (`scoreInOrder`, `normalize`).

5. **MEMORY-PALACE-FR-05** (Built): Each walk result is kept on its palace and shown in the list.
   - Check: after a walk, the palace row shows "Last walk: X of Y in the right place".
   - Source: `actions.ts` (`recordPalaceResultAction`); `palace.ts` (`lastLine`).

6. **MEMORY-PALACE-FR-06** (Built): The last walk is dropped when the stops change, and kept when only the name changes.
   - Check: edit a palace's name: the last walk line stays; edit a stop: it reads "Not walked yet".
   - Source: `actions.ts` (`savePalaceAction`, `sameRoute`).

7. **MEMORY-PALACE-FR-07** (Built): Delete needs a second tap.
   - Check: one tap shows "Tap again to delete <name>"; the second tap shows "Deleted <name>.".
   - Source: `PalaceGym.tsx`; `actions.ts` (`deletePalaceAction`).

8. **MEMORY-PALACE-FR-08** (Built): A walk's round is saved to the practice log, and the level moves with the drills.
   - Check: after Check my answer, the result shows "Saved to this palace's history." and the level line on the list updates on reload.
   - Source: `PalaceWalk.tsx`; `actions.ts` (`recordRoundAction`).

9. **MEMORY-PALACE-FR-09** (Built): The walk size is 2 plus the level, and never more than the palace's stops.
   - Check: a palace with 3 stops at level 5 walks 3 items ("Train · 3 items").
   - Source: `lib/levels.ts` (`sizeFor`); `PalaceGym.tsx`.

10. **MEMORY-PALACE-FR-10** (Unknown): Layout is correct at phone width.
    - Check: the palace list and the walk at 390 px with no horizontal scroll.
    - Source: class names only; not run.

## Non-functional

- **Accessibility**: the stop progress bar has a value text; focus moves to the result heading; marks use words. Built. Source: `PalaceWalk.tsx`.
- **Language**: English text. Built. Source: component strings.
- **Privacy**: no model is called and no palace leaves the server. Built. Source: `actions.ts`, no AI import in the palace files.
- **Retention**: palaces stay until deleted; no automatic cleanup. Built. Source: `lib/store.ts`.
