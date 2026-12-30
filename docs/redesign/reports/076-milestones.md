# 076 Milestones & Portfolio (/learn/milestones)

Goal: a learner sees proof that they are levelling up. They pick a subject, set observable steps, work on the next one, attach evidence, and keep a portfolio. Verdict on today's page: Partly. The ladder, evidence and portfolio work, but a learner with no subject hit a dead end ("Pick or create one on the Learn page"), and the next step was only a badge.

## What was wrong
- No subject: the page said "Choose a master subject first" with a link to Learn. Nothing on the page could start the fix.
- The empty state showed no example, so a new learner could not picture a milestone.
- "Next up" was a small badge on one card. The next action was buried in the list.

## What changed
- No subject: the empty state now has an "Add a subject" button. It opens the shared subject form and selects the new subject. A "Setting … as your subject" status covers the gap before the ladder appears. "Go to Learning" stays as a second action.
- A fixed example ladder ("What a ladder looks like", figure drawing, three steps with evidence) sits beside the empty state. It is static text and is never saved (new file `components/ExampleLadder.tsx`).
- "Next up" panel at the top of the ladder: the next milestone, its criterion, and one action. Not started: "Start working on it" (saves as working). In progress: "Go to it: add evidence, then mark it achieved", a link to that card, where the existing confirm and reflection stay.
- Each ladder item has an id and scroll margin, so the link lands under the sticky header.
- Kept as they were: the ladder, card actions, evidence, the AI suggest panel (with its "sent to the model" note), portfolio, print, copy and download, undo, and all save behaviour.
- Spec `test_setup/e2e/specs/learn-milestones.spec.ts`: setup uses the new "Add a subject" path. Test 5 gets a 180s limit, since it makes four saves on a loaded server.

## Verified
- Type check: `npx tsc --noEmit -p .` from webui has no errors in milestones. Three errors remain in `features/gym/memory/actions.test.ts`, another agent's file.
- Screenshots (qa076), no sideways overflow, no console errors: no subject (phone, desktop), filled ladder with four milestones (desktop, phone; light and dark).
- Browser checks: subject added from the empty state (about 10 s to save and about 4 s more before the ladder appears on the dev server); Start in the Next-up panel changes the saved status and the panel updates in about 2 s; the "Go to it" link points to `#milestone-<id>`; the AI suggest error shows the plain message from the server ("Add a model profile in Settings > AI…").
- `learn-milestones.spec.ts`: 5 of 5 passed on the final run (`E2E_BASE_URL=http://127.0.0.1:8120`, workers 1). Earlier runs failed on sign-in redirects and save timing under load (load average about 20); those were environment, not page errors.

## Not verified
- Screen reader walk-through, keyboard-only pass over the new panel, and focus order after "Add a subject" closes.
- Real AI suggestions (QA model keys are dummy; only the error state was seen).
- Long data: more than about ten milestones, and the print view.
- Contrast of the new "Next up" label was not measured. It uses the muted text token.
- Reduced-motion: the only animation is the existing spinner, which already respects motion-reduce.

## Git state
- The webui edits are already in commit ced4ce1 ("fgr", 08:52), made by another process in this shared tree. I ran no commit. The spec file is still an unstaged change.

## QA data changed
- qa076: milestones seeded with four items (one achieved, one working, two not started), and the subject file reset to its original content after each test.
- e2e175: a subject "E2E Sample Subject Milestones" was added and is active; milestones are empty. The spec reuses this account.

## Shared requests
- `features/common/components/states.tsx`: `EmptyState` renders its title as a `<p>`, so screen-reader users cannot jump to it as a heading. Request: an optional `titleAs` prop (default `p`), so pages can use `h2` where it fits. Not required for this page.

## Open decisions for the owner
- Next-up for an in-progress milestone uses a jump link, not an inline "Mark achieved". An inline button would need the confirm and reflection box lifted out of `MilestoneCard`. Say if you want that.
- The shared subject form (used by this page now) has "Also create a coach for this subject" ticked by default. That is outside this app and unchanged, but a new subject from this page also creates a coach agent. Confirm the default is intended.
