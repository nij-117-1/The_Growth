# 045 Language Profiles (/linguistic/language-profiles)

Status: done. Desktop and phone checked; screen-reader and keyboard walk-through not done.

## Goal
A learner sets the native and target language once, sees which pair every language tool is using right now, and switches or adds a pair in one or two taps.

## Achieving it?
Partly. Switching, adding, editing and undo-delete worked. But before a pair was chosen the page showed no sign that nothing was in use. Level and goal, which the tools use, were not shown. On phones, a row had no visible action (no hover there), so the switch was easy to miss.

## Ideas considered
- Sharp: a "Your tools use" summary at the top, with the pair, level and goal. Chosen.
- New way: merge this page into the hub. Rejected: the hub already has its own setup, and this would be a bigger change than the run allows.
- Moonshot: a "tools preview" showing each tool's pair and level. Not built; too large for this run.

## What changed
- New `components/CurrentPairSummary.tsx`: "Your tools use" with the pair, level and goal. Before a pair is chosen it says "No pair chosen yet" and points at the next step. A link leads to the Linguistic tools, and to set the level when none is set.
- Each row shows its level and goal (wrapped to two lines, not cut). Inactive rows show a "Use this pair" label. Active rows keep "Active".
- "Your pairs" heading above the list.
- Editor: a live line "Your tools will use X → Y" once both languages are chosen (not a live region, so screen readers are not flooded).
- New `lib/present.ts` (pair and level text) with `lib/present.test.ts` (5 tests, node:test, passing).
- Spec `test_setup/e2e/specs/linguistic-language-profiles.spec.ts`: one new assertion on the summary; the status assertion is scoped by text (see below).
- Unchanged: save, switch, delete and undo behaviour; props; stored data format; `profiles.ts` exports (other apps import them).
- Level and goal are still set on the Linguistic hub. Not moved here, to avoid duplicating that form.
- `// Adopted design` comment added at the top of `LanguageProfilesManager.tsx`.

## Verified
- Light and dark, 1366 and 390 wide, on qa045 with a filled state (chosen pair, level, goal, two pairs) and an empty state: no sideways scroll, no page errors.
- Looked at the screenshots: summary, rows, editor preview, phone sticky button.
- `tsc --noEmit`: no errors at all in the project.
- `present.test.ts`: 5 of 5 pass.
- Playwright spec on the QA server: 6 of 6 pass.

## Not verified
- Keyboard walk-through and focus order; screen reader output.
- Contrast of the summary's dashed "not chosen" box (muted background) and the "Use this pair" label: not measured.
- Phone touch targets: the row button is 72px tall; the edit button is 44px on phones. Not measured in a device test.
- Level and goal editing on the hub: not changed, not re-checked.

## Notes (not this app)
- The Linguistic hub (`/linguistic`, app 046) logged a React duplicate-key warning on one load in dev. It did not reproduce on a second load, and this page logs none. The source is not identified.
- In dev, Next's indicator is also a `role="status"` region, so bare `getByRole("status")` in specs can match two elements.

## Shared requests
None. Overlap to know about: the hub components (`HubNextSteps.tsx`, `PhoneToolList.tsx`, `lib/hub-progress.ts`) live in this feature folder and were already being edited by the hub's owner (046) when I looked. I did not touch them.

## Open decisions for the owner
- Should level and goal be edited on this page as well as on the hub? Left on the hub for now.
- The "No pair chosen yet" box uses the muted token, which looks warm in light mode. A plainer border-only box is an option.
