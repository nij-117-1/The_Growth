# 107 Notes (/personal/notes)

Goal: a person writes something down in a few taps, finds it again later, and sees their notes straight away. Desktop and phone both.

Verdict on today's page: mostly achieves it on desktop (clear empty state, capture and new note beside the list). Partly on phone: the start screen was in a fixed-height box, so it clipped its own templates, and the note list sat below the fold.

## What was wrong
- Phone, no notes: the welcome panel had a fixed height with an inner scroll box. The "Idea" template was cut off, and the note list and search were pushed below it.
- Template cards only described the template; they did not show what a note looks like.
- Desktop template cards: text sat at different heights (a button centres its content).
- Filled state: saved notes live in the "Brain Dump" folder, which was collapsed on every visit, so a returning user saw one folder row and no notes.

## What changed
- `components/NotesApp.tsx`: the start screen (no note open, no notes) sizes to its content on phones; the outer box keeps its fixed height everywhere else. On the first visit, up to five top-level folders open by default. `refreshAll` now returns the tree it fetched. The "Adopted design" comment is on `NotesApp`.
- `components/EmptyState.tsx`: no clipping on phones (padding 16px, 24px from sm); each template card shows an "Example:" line; cards are top-aligned. The "Adopted design" comment is above the component.
- `lib/templates.ts`: new `example` field per template (a real filled-in line).
- `lib/templates.test.ts` (new): node:test checks that each template has name, hint and example, that ids are unique, and that bodies are non-empty. Run with `node -e "require('jiti')(process.cwd())('./src/features/notes/lib/templates.test.ts')"`: 2 pass.
- `test_setup/e2e/specs/personal-notes.spec.ts`: the first-run test also checks that "Example:" is visible.
- Nothing removed. Stored data and actions are unchanged.

## Verified
- Screenshots at 1366 and 390, light and dark, empty and filled (qa107 with three fake notes): no sideways overflow, no console errors. Read the images: phone start screen shows all three templates, then the sidebar; desktop cards align.
- `tsc --noEmit`: no errors in features/notes or personal/notes.
- Playwright `personal-notes.spec.ts` (E2E_BASE_URL on 8120): one full run gave 4 passed, 2 failed. One failure was the known sign-in flake (stuck at /login). The other was "Loading notes…" still showing while the dev server was rendering, so it timed out. Targeted reruns: quick capture and new note both passed; first-run passed (after the new assertion, on retry).

## Not verified
- A filled phone view with a note open (the open-note layout code path is unchanged, but not looked at).
- Dark mode with filled notes (empty dark mode checked).
- Keyboard walk-through, screen reader, reduced-motion check.
- Clicking a template to open a new note from it (not exercised).
- One clean full spec run: the QA server was slow under load from other agents.

## Shared requests
None.

## Open decisions for the owner
- Quick capture saves into the "Brain Dump" folder (`BRAIN_DUMP_FOLDER`, by design). It reads oddly for new users. Renaming the folder would move existing data, so I left it.
- Opening up to five top-level folders on first visit is a guess at the right default. The rule is in `NotesApp.tsx`, easy to drop.
