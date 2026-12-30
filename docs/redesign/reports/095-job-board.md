# 095 Job board (/work/career)

Goal: a person getting ready for a job sees what stands between them and applying, takes one clear next step, and can see their applications move forward. Used on desktop and phone.

Is it achieving it: Partly. The list of what is left was in a side panel, so on phones the next step came after the whole board. Empty states were one line of text with no example. Nothing showed progress: how many skills a job needs you can show, or how far applications have got.

## What changed
- "Next step" card first on both widths: one sentence and one button that goes to the place that fixes it (add a job, add a skill, practise a skill with the tool that fits it, fill in the CV, start a mock interview). The full checklist sits under it in a collapsed `<details>` with a chevron.
- Applications show a count for each stage (Saved, Applied, Interview, Offer, Closed).
- Empty job list: real example jobs to tap (Office assistant, Care assistant, Shop assistant). A tap only fills the job title box; nothing is saved until Add job.
- Empty applications: an example line and the "Add an application" button inside the empty state.
- Each job shows "N of M skills you can show". Adding a job shows "Added X. Next, add the skills its advert asks for."
- Loading state names the step ("Loading your job board"), using the shared `LoadingState`.
- Error state uses the shared `ErrorState` (same words as before).
- Fixed: typing in a job's "Add a skill" box was lost when the board refreshed after another save. The job card now keeps its state and only takes the saved skill list from the server.
- New pure logic in `features/career/lib/job-board.ts` (next step, stage counts, skill progress, example jobs), with `job-board.test.ts` (9 tests).
- The checklist heading "Left to do" is now "All N things left to do for <job>" inside the next-step card.
- Adopted-design comment added to `page.tsx`. Tabs, the CV page, Choose a skill, and the rest of the career feature are unchanged.

## Verified
- `npx tsc --noEmit -p .` from `webui/`: exit 0, no errors anywhere in the project at the time of the run.
- `job-board.test.ts`: 9 pass. `career-pages.test.ts`: 8 pass. Other career tests pass, except `career-store.test.ts`, which fails with `Cannot find module 'server-only'` (the known issue from the brief).
- Screenshots of qa095 at 1366 and 390, light and dark: empty board, and a filled board (a job with two skills, one shown; two applications at Applied and Interview). No sideways overflow, no console errors.
- Playwright `work-career.spec.ts` on qa095 with `--workers=1`: 6 of 6 pass (one new test added for the next-step link).
- Advert error path on the phone width: the model call fails with the dummy key; the page shows a plain message and keeps the pasted advert.

## Not verified
- The "no next step" (all done) state on screen. Covered by a unit test only.
- Example-job tap on an empty board in the browser. Seen on screen; the tap itself was not clicked.
- A successful "Find the skills" result (no model in QA). The success label was not seen.
- Keyboard walk-through, screen reader, and contrast (not measured).
- Phone layout at 390 with the Next.js dev badge overlapping the lower-left corner: that is the dev tool, not the page.

## Changes to tests
- `test_setup/e2e/specs/work-career.spec.ts`: signs in as `qa095` (was `e2e350`), checks the "Next step" heading instead of "Left to do", adds a check for the stage list and for the next-step link.

## Shared requests
None. `CareerShell` (shared with the CV and Choose pages) was not changed.

## Open decisions for the owner
- The three example jobs are generic entry-level roles. Say if you want a different set.
- The "Next step" card picks the first missing item in a fixed order (job, skills, CV, interview). If you want a different order, that is one function to change.
