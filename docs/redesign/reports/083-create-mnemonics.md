# 083 Create mnemonics (/remember/memory-helper)

Status: done, with the gaps listed below.

## Goal
Paste a list the person must remember, get one memory hook per item and a 3-step review plan, then save the set and test yourself on it later. Used by learners on desktop, often a quick paste before an exam or on a phone between tasks.

## Verdict on today's page
Partly. The form and the result were clear on desktop. Gaps: the empty state only described examples in a sentence (no way to act on them), and on a phone the empty state is on the result page, which is hidden until a result exists, so a first-time phone user saw only a form. Hooks were open by default, so there was no labelled way to test recall. A finished plan gave no next step.

## What changed
- Two example buttons ("The 8 planets", "Spanish ser, estar, ir") under the form, shown until a result exists, on both widths. One tap fills both fields and runs it.
- Typed text is protected: if the box holds the person's own text, an example first asks "Replace your text…?" with "Replace and create" and "Keep my text".
- The empty state (result side, desktop) is plain text with the same heading.
- "Collapse all / Expand all" became "Test myself" (a toggle, aria-pressed), with a line saying what is shown or hidden. Same behaviour: it hides or shows the hook cards.
- Plan progress uses a pure helper (`lib/progress.ts`), which ignores out-of-range or repeated step indexes.
- When every step is done: a status line "All reviews done." with "Test yourself on this set" when the set is saved, otherwise "Save the set to test yourself on it later."
- `// Adopted design` comment on `MemoryHelperPage`.
- Spec: added waits for hydration before typing (two tests were typing before the form was interactive and failed), and one new test for the two-tap guard.

## Files
- webui/src/features/learning/memory-helper/components/pages/MemoryHelperPage.tsx
- webui/src/features/learning/memory-helper/components/results/MemoryProcessResult.tsx
- webui/src/features/learning/memory-helper/lib/examples.ts (new)
- webui/src/features/learning/memory-helper/lib/progress.ts (new)
- webui/src/features/learning/memory-helper/lib/progress.test.ts (new, 4 tests)
- test_setup/e2e/specs/remember-memory-helper.spec.ts

Stored data format is unchanged: the saved draft, the saved set and the completed steps are read and written as before. The examples are not saved.

## Verified
- `node:test` for progress.ts: 4 of 4 pass. plan.test.ts still passes (5 of 5).
- Type check: no errors in memory-helper. Errors remain in gym/memory/actions.test.ts and memory-questions (other agents' work).
- Playwright, remember-memory-helper.spec.ts on QA: 7 of 7 pass.
- Screenshots at 1366 and 390, light and dark, empty and filled (fake result seeded in qa083's localStorage): no sideways overflow, no console errors.
- Examples button height on a phone: 44px.
- Behaviour script on qa083: finished plan shows the status line; Test myself hides the hooks and sets aria-pressed; the guard asks, keeps text on "Keep my text", and on "Replace and create" runs the example, which reaches the error state (the QA server has no model key), with the example text kept in the form.

## Not verified
- A successful model run (QA has no model; the filled state is seeded fake data, not AI output).
- The "Test yourself on this set" link to a saved set (needs a saved set; not exercised).
- Test myself has no spec coverage (it needs a stored result).
- Keyboard walk-through and screen reader. Contrast not measured.
- Dense phone rows: the two example buttons wrap; checked at 390 only.

## Shared requests
None.

## Open decisions for the owner
- Examples run at once when the box is empty or holds the default text. Say if you want them to fill the form only, with no run.
- The white-on-green contrast question from 001-foundation still applies to the primary buttons on this page; not changed.
