# 118 Body and recovery (/path/recovery)

Status: done for the design and checks below. Specific open items are listed at the end.

## Goal
Help a person say how they slept and feel in about 20 seconds, and get a plain answer for how hard to make today. Show the pattern over the last week and the weeks before.

## Does today's page achieve it? Partly
- The advice only appears after a save, so a new person sees "No advice yet" with nothing to act on.
- The whole form (about 9 fields, 8 of them on the first screen) sits above the history. On a phone, Save is about 1,300px down.
- Empty states are bare: seven "Not logged" rows and "No entries yet", with no example.
- After a save, the result (a line under the form) can sit out of view on a phone, and it has no next step.

## What changed (all in the app's own folder)
- Quick check first: sleep, energy, soreness, stress and "any pain?". Training minutes, how hard it felt and the note sit in a collapsed "Training, effort and note (optional)" section. It opens by itself when the saved entry already uses it. Nothing is removed.
- Live preview: today's advice updates as you type. It is labelled "Preview from your answers. Not saved yet." It only uses answers that pass validation, and it switches back to the saved entry when the form reloads.
- Save result: shows the advice title and its one-line text, plus an "Open Today" link (to /path).
- Empty states: "No advice yet" and the history's empty state show a worked example ("7.5 hours of sleep and energy 4 out of 5 gives A normal day. Nothing is saved until you tap Save."). The example is checked by a test against the real rules.
- Form state: the form now keeps its typed values in one state object, and reports each change up. Stored data format is unchanged (same DayLog fields).
- Adopted design comment added above RecoveryApp (design-lab, 2026-12-30).

## What I verified
- Screenshots at 1366 and 390, light and dark, before and after, with fake answers filled in. No sideways overflow and no console errors at either width.
- Scripted flow (qa118, both widths): preview appears while typing and is labelled not saved; the optional section opens and takes values; Save shows the advice and "Open Today"; after reload the saved values, advice and open optional section are back.
- Two-tap delete of one entry and two-tap delete all, both return the empty state with the example (scripted, both pass).
- Pure tests: recovery-preview.test.ts (new, 4 tests) and the existing recovery.test.ts and recovery-rules.test.ts (23 tests). All 27 pass with node:test via jiti.
- TypeScript: `npx tsc --noEmit -p .` reports no errors at all.
- Existing spec path-recovery.spec.ts, updated: the "No entries yet" check now matches the title, and status lookups are scoped to div[role=status] (the Next dev indicator also has role=status). Result: 6 of 6 pass, but only with one retry. Without retries, 1 to 3 tests fail per run, from sign-in and save waits timing out. The QA server was slow during these runs (save actions 1.5 to 15 s, with other agents' compiles running). Each failing test passes when run alone, and the scripted checks above pass.

## What I did not verify
- Screen reader and full keyboard walk-through. The focus ring is kept, and the optional section is a native details element.
- Long filled data (two years of entries, the "Show older entries" button) and the weekly load jump warning.
- Care messages for pain and low energy on several days (logic is unchanged; not rendered).
- Contrast of the new muted text was not measured.

## Shared requests
None.

## Open decisions for the owner
- "Any pain?" pre-selects "No" for a new entry, so an unanswered question is saved as "no pain". The stored format is a plain boolean. Changing that means an optional field, which is a data-format decision.
- The spec's flakiness is caused by the shared QA dev server's speed. Raising its save and sign-in timeouts would make it steadier, but that is a change to the test setup, so I left it.
- "Open Today" goes to /path, which is the My Path Today page. If you want a different next step after saving (for example Sleep or Stress), tell me.
