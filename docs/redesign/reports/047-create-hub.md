# 047 Creative Exercises hub (/create)

Status: done.

## Goal
Help a person pick one creative exercise, then take one small idea into real life and say what happened. Success is one tap to start an exercise and a visible next step for ideas that are still waiting.

## What was wrong
- Six equal cards and nothing to tell the person where to begin.
- "Try it this week", the only place that shows progress, sat at the bottom of the page with no state. Waiting and finished ideas were mixed in one list.
- The empty state was one line of text ("Nothing yet.") with no way to act on it.
- Adding an idea gave no confirmation. The box cleared silently.
- "My progress" was a loose text link at the bottom of the page.

## What changed
- Header uses the shared `PageHeader` (palette icon, same as the Create category). "My progress" is a button in the header; full width on phones.
- Desktop (xl and up): exercises on the left, "Try it this week" panel on the right. Below xl and on phones: exercises first, then the list.
- A banner appears when ideas are waiting for a result. It links to the list.
- The try list shows ideas waiting for a result first, each with a status label ("Waiting for a result" or "Done"). Done ideas sit in a native `<details>` that closes while any are waiting.
- Empty state: shared `EmptyState` with three example ideas. Tapping one fills the box.
- Add: visible label, placeholder example, status message on success ("Added. Try it in real life, then tell us what happened."), and an alert that keeps the text on failure.
- Stored data, server actions and limits are unchanged. Existing stored tries show without migration.
- `lib/tries.ts`: new pure helpers `splitTries` and `EXAMPLE_TRIES`.

## Verified
- `node:test` for `lib/tries.test.ts`: 7 pass, including the new split and example cases.
- `npx tsc --noEmit -p .` from `webui/`: no errors (whole project, not only this folder).
- Screenshots (qa047, after the change): 1366 and 390, light and dark, empty and filled. No sideways scrolling. Filled states had 2 to 12 ideas with fake data, and the list stayed readable.
- Manual flow on qa047 at both widths: add, empty-box Add disabled, report, Done group open and closed, delete with two taps, example chip fill. No console errors after the report fix (see below).
- Playwright `create.spec.ts` against the QA server: 7 of 7 pass (spec account e2e059, as the spec already used).

## Bugs found and fixed while testing
- Saving a report moved the idea to Done and unmounted its form, which then set state. The form now sets state only on failure.
- The spec clicked a chip and Delete before the page had settled. It now waits for the network to be idle first.

## Not verified
- Screen reader and keyboard walk-through (focus rings and labels are in the code, not tested with assistive tech).
- Touch-target measurements on a real phone (the 44px rule comes from the shared Button and Input, and was not measured in the browser).
- Long idea text at 390px beyond the screenshots.
- Real model use: this page calls no model.
- Tablet widths between 768 and 1279 were not screenshotted (the layout stacks below xl).

## Kept on purpose
- Exercise links to `/gym/x/...` are unchanged; those pages belong to task 048.
- The sidebar (AreaShell) is shared and unchanged.

## Shared requests
None.

## Open decisions for the owner
- On phones the exercise list comes first, so the try list is far down when there are no waiting ideas. The banner covers the case where something is waiting. Say if you would rather put the try list first on phones.
- The Done group is closed while ideas are waiting. Say if you want it open by default.
- QA note: the qa047 session expired during the run; sign-in was repeated. The e2e spec signs in as e2e059, so a session flake there can look like a page failure. The earlier run failed at sign-in for that reason.
