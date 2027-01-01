# The Edge: requirements

Status key: Built, Partial, Not built, Unknown. Checks were done by reading the code.

## Functional

1. **THE-EDGE-FR-01** (Built): A line can be added with a skill name, up to 12 lines.
   - Check: a name of 80 characters saves; the 13th line is refused.
   - Source: `webui/src/features/gym/edge/components/Edge.tsx` (form); `actions.ts` (`addLineAction`); `lib/ladder.ts` (`LIMITS`).

2. **THE-EDGE-FR-02** (Built): Each bar has a call made before the task is shown, and the clock starts after the task.
   - Check: "Make your call first. The task appears after it, and the clock starts then." is shown; the task appears only after Yes, I will or Probably not.
   - Source: `Edge.tsx`; `actions.ts` (`startBarAction`).

3. **THE-EDGE-FR-03** (Built): The task is written for the bar's level and differs from the five most recent tasks.
   - Check: the task request includes the level and earlier tasks; the instruction says "Make it concrete and different from the earlier tasks."
   - Source: `actions.ts` (`startBarAction`).

4. **THE-EDGE-FR-04** (Built): The server keeps the clock, with a five-second grace.
   - Check: a send after the time plus five seconds marks the time check as not met.
   - Source: `lib/ladder.ts` (`scoreChecks`, `GRACE_SECONDS`); `actions.ts` (`submitBarAction`).

5. **THE-EDGE-FR-05** (Built): A bar is cleared only when every check is met.
   - Check: a result with one rule not met shows "Level N not cleared yet" and the line does not move.
   - Source: `lib/ladder.ts` (`closeBar`).

6. **THE-EDGE-FR-06** (Built): The line moves up only after a cleared bar, never above level 10.
   - Check: after clearing level 3, the next bar is level 4; at level 10 the heading reads "Top of the ladder: level 10 again".
   - Source: `lib/ladder.ts` (`closeBar`, `nextLevel`); `Edge.tsx`.

7. **THE-EDGE-FR-07** (Built): A failed judge call does not make the answer late.
   - Check: the send time is set on the first send; a retry judges the same answer with the same time.
   - Source: `lib/ladder.ts` (comment on `submittedAt`); `actions.ts`.

8. **THE-EDGE-FR-08** (Built): Your calls are scored: "probably not" and cleared anyway, "yes" and missed.
   - Check: after one "Probably not" that was cleared, the calls panel reads "You said “probably not” 1 time and cleared 1 of those."
   - Source: `lib/ladder.ts` (`calls`); `Edge.tsx`.

9. **THE-EDGE-FR-09** (Built): A single broken rule can be drilled on a new version; nothing is saved.
   - Check: "Check this part" shows "That part holds now. " or "Not yet. " and the history is unchanged.
   - Source: `actions.ts` (`drillAction`); `Edge.tsx`.

10. **THE-EDGE-FR-10** (Built): Stopping a bar counts as a miss, after two taps.
    - Check: one tap shows "Tap again: this counts as a miss"; the second closes the bar with a "gave-up" check not met.
    - Source: `Edge.tsx`; `actions.ts` (`giveUpAction`).

11. **THE-EDGE-FR-11** (Built): A line can be removed with its history, after two taps.
    - Check: the confirm reads "Tap again to remove “<name>” and its history".
    - Source: `Edge.tsx`; `actions.ts` (`removeLineAction`).

12. **THE-EDGE-FR-12** (Built, with a gap): The Edge is not linked from the menu.
    - Check: no navigation entry for `/gym/edge` in the registry; the catalogue says "Not yet linked from the menu".
    - Source: `docs/APP_CATALOGUE.md`; `webui/src/features/navigation/lib/app-categories.ts` (no entry).
    - Note: this is a status, not a requirement to build. Whether it must be linked is not stated by the catalogue.

13. **THE-EDGE-FR-13** (Unknown): Layout works on phones.
    - Check: the line switcher, the call buttons, and the attempt at 390 px with no horizontal scroll.
    - Source: class names only; not run.

## Non-functional

- **Privacy and AI transparency**: tasks and answers are sent to the model. The page says so in its description and in the attempt and drill notes. Built. Source: `Edge.tsx`.
- **Accessibility**: the clock has a label; checks have text as well as icons; the calls panel is a labelled section. Built. Source: `Edge.tsx`.
- **Accuracy**: AI judgments "can be wrong", as the page says. Built (disclosed). Source: `Edge.tsx`.
- **Retention**: history is capped at 100 results per line. Built. Source: `lib/ladder.ts` (`LIMITS.history`).
- **Language**: English text. Built.
