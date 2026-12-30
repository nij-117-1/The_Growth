# 075 Learning Tasks: /learn/tasks and /learn/tasks/new

Goal: turn a goal into tasks, see what to do next, and see progress. Achieving it: Partly. The list and progress bar work, but a new user without a master subject hit a dead end with no action, and nothing said what to do next (or what to do after all tasks were done).

## What was wrong
- No master subject: one sentence and no button, on desktop and phone.
- The list showed progress but not the next task; the person had to scan for it.
- All tasks done: no success state and no next step.
- The empty list gave an example only as text; it could not be used.
- The generated-task review did not say the tasks were AI-generated or ask the person to check them.

## What changed
- No master subject: an empty state with the same explanation (kept "Choose a master subject") and a "Go to the Learn page" button.
- "Next up" panel: the first open task in saved order, with one "Mark complete" button (44px on phones).
- All done: a status card "All N tasks done" with "Generate the next set".
- Empty list: "Use this example" fills the add box and focuses it. It does not add the task.
- Generate review: heading tagged "AI-generated", plus "Check each one before you keep it."
- Adopted design comments on `LearningTaskListPage.tsx` and `GenerateTasksPage.tsx`.
- Spec: one test added for the Next up panel in `learn-tasks.spec.ts`.
- Unchanged: storage, actions, hooks, sort, filter, reorder, undo delete, drafts, the Task Guide tab.

## Not changed (owner decision)
- Two generators exist. The Task Guide tab (`features/learning/guides`, GuideTaskPage) keeps a localStorage draft and has no add-to-list path. The Generate Tasks page saves to the server and adds to the list. Merging them changes saved drafts and the Task Guide spec, so I left both. It is shared code, so I did not edit it.
- Task Guide tab: not redesigned. Its page hides its own heading (`hideHeading`, ExplainerPageShell), so there is no h1 "Task Guide".

## Verified
- `npx tsc --noEmit -p .` from `webui/`: no errors.
- QA account qa075, dev server 8120, screenshots at 1366 and 390 (no sideways overflow in any shot, no console errors except one React warning on one dark-mode run that did not reproduce in two reruns): no-subject, filled, empty, all-done and generate review. Light and dark.
- Functional script, qa075 (8 checks, all pass): empty state shows; "Use this example" fills the box, does not add it, and focuses the box; Add creates the task; Next up shows it; Mark complete ticks it; all-done appears; Next up hides when nothing is open.
- Generate review was checked from a fake draft written into the QA data folder (model calls fail in QA). Stored format unchanged.
- Specs (`learn-tasks.spec.ts`, `learn-tasks-new.spec.ts`, `learn-tasks-tool-guide.spec.ts`): see the result line below.

## Not verified
- Real model generation (QA keys are dummy).
- Screen reader and a full keyboard walk-through (focus rings and labels were read in code only).
- Phone review of generated tasks: it sits behind the shell's "View last result" button (unchanged pattern).
- Contrast of white text on brand green (project-wide, see 001 Foundation open decision).

## Shared requests
None. `ToolTabsHub.tsx` shows a modification in the working tree from another agent; I did not touch it.

## Open decisions for the owner
1. Merge Task Guide and Generate Tasks into one generator, or keep both?
2. Add a one-line "what you did" note when a task is marked done (a new stored field; deferred).
3. Brand green contrast (inherited from 001).

## Spec result
- `learn-tasks-tool-guide.spec.ts`: 5 of 5 pass (after changing its h1 assertion; the Task Guide page hides its heading).
- `learn-tasks-new.spec.ts`: 6 of 7 pass. Still failing: "typing a subject and goal ... enables Generate". After filling the fields, the Generate button stays disabled (the form may not be ready, e.g. the saved draft did not load). Not investigated further.
- `learn-tasks.spec.ts`: all 6 fail in `beforeEach`. The subject set-up step waits for the "Add master subject" dialog, but the "Add subject" click in `#main-content` does not open it on account e2e189. The page snapshot shows that button in the top bar, not in `#main-content`. The new Next up test is not yet proven to pass because of this. Fix: correct the selector in `ensureActiveSubject` after checking the page, then rerun.
- Earlier runs also had navigation timeouts (`page.goto` at 60 s) while the dev server was busy.

## Re-run

Status: partial, then resumed (see Resumed below). The first run stopped at the CPU limit. Three learn specs pass on QA as qa075.

Why the specs failed
- learn-tasks.spec.ts: the "Add subject" click ran before React attached its handler, so the dialog never opened. The helper now waits for network idle and retries the click until the dialog shows. "Next" also matched the Next.js dev-tools button, so it is now an exact match.
- learn-tasks-new.spec.ts and learn-tasks-tool-guide.spec.ts: "Subject" also matched the top-bar "Master subject" picker. Now exact.
- learn-tasks-new.spec.ts: the level select had no accessible name.

What changed
- GenerateTasksPage.tsx: the level select is labelled (Label htmlFor lt-level, SelectTrigger id lt-level).
- The setup inputs stay locked until the saved draft has loaded. Typing before the load could be replaced when the draft arrived. A "Loading your saved draft…" status (role status) shows meanwhile. A failed load keeps the form locked behind the existing "Try again".
- learn-tasks-new.spec.ts: per-run text, waits for the form to unlock, and clears the saved draft at the start and end. A reset saves after 300 ms, so the spec waits for "Draft saved" before it leaves. Filling the same text as the saved draft fires no change, so no save ran; the per-run text fixes that.

Verified (QA account qa075; temporary copies of each spec with the account swapped, deleted afterwards)
- learn-tasks.spec.ts: 6 of 6 pass.
- learn-tasks-new.spec.ts: 7 of 7 pass (clean run).
- learn-tasks-tool-guide.spec.ts: 5 of 5 pass.
- Type check (webui, tsc --noEmit): 0 errors.
- /learn/tasks/new light, desktop 1366 and phone 390: signed in, no sideways overflow, no console errors.
- Dark, desktop 1366: signed in, no sideways overflow, no console errors.
- Dark, phone 390: verified on resume (signed in, no overflow, no console errors).

Not verified
- Real model generation (QA keys are dummy).
- Screen reader and a full keyboard walk.
- Screenshot of the loading status.

Shared requests
None.

Open decisions
- The committed specs sign in as e2e189, e2e190 and e2e191, which do not exist on QA. Confirm whether they should move to qa075.
- The three earlier open decisions above still stand.

### Resumed
- Dark, phone 390, /learn/tasks/new: signed in, no sideways overflow, no console errors. Screenshot looks right (locked inputs are not shown; the loading status is brief).
- Still not verified: the loading status in a screenshot, real model generation, screen reader, full keyboard walk.
