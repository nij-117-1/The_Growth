# Promises I made: requirements

Status key: Built (in code and reachable), Partial, Not built, Unknown.

## Functional

**PROMISES-FR-01: Add a promise.** Status: Built.
- Acceptance: typing text and pressing "Add" adds a promise in the Open section with "Made {date}."; the status line shows "Added.".
- Source: `features/people/components/Promises.tsx`; `features/people/actions.ts` (`addPromiseAction`).

**PROMISES-FR-02: Text limit 200 characters; empty text refused.** Status: Built.
- Acceptance: the field stops at 200 characters; "Add" is disabled while the field is blank.
- Source: `Promises.tsx` (`maxLength`, `disabled`); `lib/model.ts` (`promiseInput`).

**PROMISES-FR-03: Weekly check after seven days.** Status: Built.
- Acceptance: an open promise whose checked day is seven or more days before today appears under "Time to check" with "Did you keep it?".
- Source: `lib/model.ts` (`needsCheck`); `components/promise-sections.ts`.

**PROMISES-FR-04: Mark kept, still working on it, not kept, or reopen.** Status: Built.
- Acceptance: each choice changes the section and shows its status line ("Marked as kept.", "Will check again in a week.", "Noted.", "Reopened.").
- Source: `Promises.tsx`; `actions.ts` (`checkPromiseAction`).

**PROMISES-FR-05: Kept promises add an Activity log entry; other changes remove it.** Status: Built.
- Acceptance: after "Kept it", the Activity log has "Kept a promise" (People area); after "Reopen", "Could not keep it" or "Delete", that entry is gone.
- Source: `actions.ts` (`logged`, `removeActivity`).

**PROMISES-FR-06: Delete needs two taps.** Status: Built.
- Acceptance: "Delete" changes to "Tap again to delete"; only the second tap removes the promise.
- Source: `features/people/components/TwoTapDelete.tsx`.

**PROMISES-FR-07: Counts only, no score or streak.** Status: Built.
- Acceptance: the count line reads like "1 to check · 2 open · 1 kept" and no score or streak is shown.
- Source: `promise-sections.ts` (`promiseSummary`); the page description.

**PROMISES-FR-08: "Not kept" offers a practice link.** Status: Built.
- Acceptance: under a "Not kept" promise the text "It happens. Telling the person early and plainly helps." and the link "Practise an apology" to `/personal/feel` are shown.
- Source: `Promises.tsx`.

**PROMISES-FR-09: Empty state with tappable examples.** Status: Built.
- Acceptance: with no promises, the three examples fill the field when tapped and focus moves to it.
- Source: `Promises.tsx` (`EXAMPLES`, `fillExample`).

**PROMISES-FR-10: Old addresses redirect.** Status: Built.
- Acceptance: `/people/promises` and `/organise/promises` lead to `/personal/promises`.
- Source: `webui/next.config.*` (redirects).

**PROMISES-FR-11: The list keeps at most 50 promises.** Status: Built.
- Acceptance: a save beyond 50 drops the oldest; the newest stay.
- Source: `features/people/lib/store.ts` (`MAX_ITEMS`, `listStore.update`).

## Non-functional

- **Privacy**: promises are private to the signed-in account; no model or outside call. Source: `actions.ts` (`validateIdentity`).
- **Touch**: buttons and field are 44px on phones; the field is 16px to avoid zoom. Source: `Promises.tsx`.
- **Accessibility**: status line is `aria-live="polite"`; errors use `ErrorState` with `role="alert"`; delete has a hidden label. Source: `Promises.tsx`; `features/common/components/states.tsx`; `TwoTapDelete.tsx`.

## Open questions

- Editing the text of a promise is not in the code read. Confirm whether that is intended.
- Kept promises stay on the page indefinitely; archiving was not found.
- The seven-day interval is fixed in code (`needsCheck`); no setting was found.
