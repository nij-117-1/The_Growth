# Brain check-in: requirements

Status key: Built (in code and reachable), Partial, Not built, Unknown.

## Functional

**BRAIN-CHECK-IN-FR-01: Four parts in fixed order.** Status: Built.
- Acceptance: a run shows "Part 1 of 4: Word recall", "Part 2 of 4: Digit span", "Part 3 of 4: Matching speed", "Part 4 of 4: Reasoning", in that order.
- Source: `features/gym/check/components/CheckIn.tsx`; `MemoryParts.tsx`; `SpeedPart.tsx`; `ReasoningPart.tsx`.

**BRAIN-CHECK-IN-FR-02: Any part can be skipped; a skipped part is not compared.** Status: Built.
- Acceptance: "Skip this part" on part 1 stores `words` as empty; the results show "Skipped".
- Source: `CheckIn.tsx` (`next`); `Results.tsx` (`describeScore`).

**BRAIN-CHECK-IN-FR-03: Stopping early saves nothing.** Status: Built.
- Acceptance: the first press shows "Stop check-in" becoming "Tap again to stop. Nothing is saved."; the second press ends the run with no new result.
- Source: `CheckIn.tsx`.

**BRAIN-CHECK-IN-FR-04: Run saved once, with a repeat-safe id.** Status: Built.
- Acceptance: saving the same run id twice adds one result.
- Source: `features/gym/check/lib/store.ts` (`addCheck`); `actions.ts`.

**BRAIN-CHECK-IN-FR-05: Server checks the values.** Status: Built.
- Acceptance: a correct count above the total, or a span above 12, is refused with "ok: false" and nothing is written.
- Source: `features/gym/check/actions.ts` (schema).

**BRAIN-CHECK-IN-FR-06: Latest scores with comparison and trend.** Status: Built.
- Acceptance: with two or more results, each box shows "Since first" and "Since previous"; with one result it shows "Nothing to compare yet."
- Source: `features/gym/check/lib/check.ts` (`compare`, `trendOf`); `Results.tsx`.

**BRAIN-CHECK-IN-FR-07: Suggested next check-in after 30 days.** Status: Built.
- Acceptance: the text "Suggested next check-in: from {date}. You do not need to do it sooner." shows a date 30 days after the last run.
- Source: `check.ts` (`suggestedNext`, `REPEAT_DAYS`).

**BRAIN-CHECK-IN-FR-08: Delete history with confirmation.** Status: Built.
- Acceptance: "Delete history" opens a dialog naming the count; "Keep it" cancels; confirming empties the history.
- Source: `Results.tsx`; `actions.ts` (`deleteCheckHistoryAction`).

**BRAIN-CHECK-IN-FR-09: Activity entry for each saved run.** Status: Built.
- Acceptance: after a save, the activity log has one entry labelled "Brain check-in" in the Mind area.
- Source: `actions.ts` (`recordSession`); `features/gym/progress/lib/store.ts`.

**BRAIN-CHECK-IN-FR-10: Old addresses redirect.** Status: Built.
- Acceptance: `/gym/check` and `/test-yourself/brain-check-in` lead to `/personal/brain-check-in`.
- Source: `webui/next.config.*` (redirects).

**BRAIN-CHECK-IN-FR-11: Not a medical test, said on the page.** Status: Built.
- Acceptance: the results and example both state "This is not IQ, and not a medical or diagnostic test."
- Source: `Results.tsx`; `CheckIn.tsx`.

## Non-functional

- **Privacy**: results are private to the signed-in account; nothing is sent to a model or outside service. Source: `actions.ts`, `store.ts`.
- **Retention**: 500 results kept; practice log 5,000 lines. Source: `check.ts` (`HISTORY_LIMIT`); `practice/lib/log.ts` (`LOG_LIMIT`).
- **Touch**: key buttons are 44px tall on phones. Source: `CheckIn.tsx`; `SpeedPart.tsx`.
- **Accessibility**: timer has `role="timer"`; results have a hidden text version of the trend bars. Source: `SpeedPart.tsx`; `Results.tsx`.
- **Timed parts**: the speed part needs sight and key presses; the page says so and offers a skip. Source: `SpeedPart.tsx`.

## Open questions

- Not checked at run time: whether the flashing timings (2 s words, 1 s digits) are accessible to every user. The page offers a skip.
- "Your scores are one baseline for you across all your skills" is a statement on the page; the code does not split results by skill. Consistent with the code; confirm intent.
