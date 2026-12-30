# 014 Simulator (/think/simulator)

Status: done, with small changes. Design-lab / inventor run, 2026-12-30.

## Goal
Practise a real job in a simulated environment: get a task, act on it, see what happens, and get judged on what you did. Users are learners who come back to resume sessions, and who need to know what the page does and what data goes to the AI model.

## Is it achieving it
Partly. Sessions, the goal check, hints, debrief, and resume all work. Three gaps showed up in review:
- A user with no master subject (qa014 on first load) saw a red error ("Choose a master subject before you use the simulator") next to a vague "could not be loaded" line, with no next step. The "Create your own" button was still offered, and it would fail.
- Each simulator card showed only a session count, so progress across sessions was not visible.
- On phones, the Delete control on each simulator card was shorter than the 44px touch target.

## What changed
- No-subject state: a guided "Add a subject first" card replaces the error. Create-your-own is hidden there. The library and resume list are hidden too, since they would be empty. Detection uses a shared constant (`NO_SUBJECT_MESSAGE` in `types/index.ts`) that `caller.ts` also returns, so the text cannot drift.
- Simulator cards show tasks passed across their sessions, e.g. "3 sessions · 2 tasks passed".
- Delete on simulator cards is 44px tall on phones.
- Adopted-design comment at the top of `SimulatorPage.tsx`.
- `page.tsx` passes `needsSubject` to the page.
- Spec `think-simulator.spec.ts`: the Next button selector is now exact. The dev-tools logo also matches "Next", which broke the subject setup step.

No data format changed. Nothing was removed. Built-in simulators, sessions, hints, debrief, and delete are unchanged.

## What I verified
- Screenshots at 1366 and 390 wide, light and dark, for: no subject, filled library (2 sessions, subject set), and an open session. No sideways overflow, no console errors.
- Error state: a real Start call with the QA dummy keys shows the plain "No AI profile is set up…" message in a role="alert" box, with the input and list kept.
- Type check: no errors in the simulator or think/simulator folders.
- Spec `think-simulator.spec.ts` against 127.0.0.1:8120: 5 of 5 pass on the second run. The first run had one failure in the shared subject-setup step on `/learn` (account e2e332, not the simulator). It did not reproduce.
- QA data for qa014 is fake: a subject "Emergency care", one custom simulator, and two sessions. It was written to /tmp/opencode/qa/data only.

## What I did not verify
- Contrast was not measured with a tool. Colours use theme tokens.
- Keyboard-only walk-through and reduced-motion behaviour were not run by hand.
- The success path with a real model reply (goal met, debrief, next task) was not run. The QA keys cannot call a model. Its layout is from code reading and the seeded data.
- The no-subject state is shown only from a screenshot. I moved my own subject file aside to get it and restored it. The spec has no check for it, because the spec account always has a subject.
- No unit test was added. The only pure change is a string constant.

## Shared requests
None.

## Open decisions for the owner
- Should the no-subject card link straight to the subject picker or the Learn page? It currently points to the header's "Add subject" button.
- The session page still uses a Task/Terminal toggle on phones. I kept it, since it works at 390 wide.
