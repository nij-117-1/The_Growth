# Memory Drills: requirements

Status key: Built, Partial, Not built, Unknown. Checks were done by reading the code.

## Functional

1. **MEMORY-DRILLS-FR-01** (Built): The hub suggests one drill to start next.
   - Check: with no rounds, "Next up" offers Words; after a round on Words, it offers Numbers.
   - Source: `webui/src/features/gym/memory/components/MemoryHub.tsx`; `lib/next.ts`.

2. **MEMORY-DRILLS-FR-02** (Built): Each drill shows its level and last result.
   - Check: after a round of 8 of 10, the card shows "Level N · last round 8 of 10".
   - Source: `lib/levels.ts` (`describeStanding`).

3. **MEMORY-DRILLS-FR-03** (Built): Level rises after 80% or more, falls below 50%, and is capped between 1 and 10.
   - Check: a round of 9 of 10 at level 1 gives level 2.
   - Source: `lib/levels.ts` (`nextLevel`, `MAX_LEVEL`).

4. **MEMORY-DRILLS-FR-04** (Built): The size of a round grows with the level.
   - Check: at level 1 Words shows 6 words; at level 10 it shows 24.
   - Source: `lib/levels.ts` (`sizeFor`).

5. **MEMORY-DRILLS-FR-05** (Built): Recall is marked with case, spacing, and punctuation ignored. Words are marked in any order; Numbers digits, Names, and Shopping list are marked in order.
   - Check: "Apple" matches "apple" on Words; the Shopping list marks a correct item in the wrong position as missed.
   - Source: `lib/score.ts` (`scoreAnyOrder`, `scoreInOrder`, `scoreDigits`); `components/DrillTrainer.tsx` (the choice of scorer per drill).

6. **MEMORY-DRILLS-FR-06** (Built): A finished round is saved to the practice log and the progress list.
   - Check: after Check my answer, the status reads "Saved to your progress." and the hub shows the new last round.
   - Source: `webui/src/features/gym/memory/actions.ts` (`recordRoundAction`).

7. **MEMORY-DRILLS-FR-07** (Built): A failed save keeps the result on screen and offers a retry.
   - Check: with the save call failing, "This result could not be saved." and "Try saving again" show.
   - Source: `components/shared.tsx`.

8. **MEMORY-DRILLS-FR-08** (Built): "Now use it on something of yours" saves an item to spaced review.
   - Check: after a save, "Saved. It will come back for review." shows and the item is in the Question Bank.
   - Source: `components/UseOnYourOwn.tsx`.

9. **MEMORY-DRILLS-FR-09** (Built): The drill page returns "not found" for names other than the four drills.
   - Check: `/remember/memory/unknown` shows not found.
   - Source: `app/(authenticated)/remember/memory/[exercise]/page.tsx` (`isDrillActivity`, `notFound`).

10. **MEMORY-DRILLS-FR-10** (Unknown): Layout is correct at phone width.
    - Check: open a drill at 390 px; no horizontal scroll.
    - Source: class names only; not run.

## Non-functional

- **Accessibility**: focus moves to the round heading on each phase; marks carry words, not only colour; status lines use `role="status"`. Built. Source: `shared.tsx`, `DrillTrainer.tsx`.
- **Language**: English text. Built. Source: component strings.
- **Retention**: the practice log keeps the latest 5000 entries. Built. Source: `gym/practice/lib/log.ts` (`LOG_LIMIT`).
- **Privacy**: no model is called; no round data leaves the server. Built. Source: `actions.ts`, `lib/generate.ts`.
- **Performance**: levels are recomputed from the whole log on each load. Unknown at large log sizes. Source: `levels.ts`.
