# 064 Key Points (/learn/key-points)

Status: done. Adopted design (see the comment at the top of `KeyPointsPage.tsx`).

## Goal
A learner gets the core of a topic fast: a summary and one line per main point. They open only the points they need explained, and tick off what they already know, so they can see what is left. Works on desktop (1366 and up) and phone (390).

## Is it achieving it: Partly
- Seen in QA (filled result, both widths): the map and the tick work, and the explanations load on demand.
- The ticks were small text-style buttons, so they did not read as a checklist.
- Understood and not-yet-understood points were mixed in one list. Nothing said what to do next.
- "x of y understood" was a small grey label, with no bar.
- After everything was ticked, the page had no end state.
- The empty state said "Fill in the form", with no example to start from. On phones the empty result column is hidden, so the empty state was not shown there at all.
- The tick's `aria-label` said "I get this: <concept>" while the visible text changed to "Understood". The accessible name did not contain the visible label.

## What changed
- Progress bar and count on "Main points", with a "Next up" block that names the next point not yet ticked. Its button opens that point (or, if it is already open, scrolls to it and says "Go to it").
- Points still to learn come first. Ticked points fold into a collapsed "Understood (n)" group at the bottom. Each point keeps its original number.
- The tick is one button with a fixed label "I get this" and `aria-pressed`. The concept name is in visually hidden text. Its check icon turns green when ticked.
- Each point is a card with the text on top and a footer row: "I get this" on the left, "Explain" on the right. Both are 44px on phones.
- Completion message when every point is ticked ("You have the whole map"), with the next step (change the topic, or Regenerate). Next-up is hidden then.
- Empty state: three example topics below the form that fill the topic field in one tap. They do not start a model call. They sit in the form, not the result column, so they show on phones.
- Explain: "No details yet." is hidden when an error is shown, so only the specific error and "Try again" appear. Each explanation is labelled "AI-generated explanation."
- Pure logic added in `lib/roadmap.ts` (`roadmapProgress`, `splitByUnderstood`), with tests in `lib/roadmap.test.ts`.
- `test_setup/e2e/specs/learn-key-points.spec.ts`: empty-state text updated to the new wording, plus one test for the example chips.

Kept as it was: the two-pass flow (summary first, detail on request), the form and its fields, saved sessions and drafts, the confirm before replacing a map that has ticks, the Copy, Download and Regenerate actions, the AI notes ("Your topic and settings are sent to an AI model", "Explain sends that point to the model"), and the stored data format (`understood` is still a per-point flag). No feature was removed.

## What I verified (QA server, account qa064)
- `node --test` through jiti: `lib/roadmap.test.ts`, 10 of 10 pass.
- `npx tsc --noEmit -p .` from `webui/`: exit 0, no errors anywhere.
- Real flow against a QA-only model endpoint (see Notes): new session, example chip, Show main points, tick two points (2 of 5, Next up moves to point 3), Explain next (detail shows), tick the rest (5 of 5, completion shown, Next up hidden). Passed in light and dark, at 1366 and 390. No sideways scroll, no console errors.
- Error states: with the endpoint stopped, Show main points shows the form error and keeps the topic. Explain shows the message with "Try again"; after the endpoint returns, Try again shows the explanation.
- `learn-key-points.spec.ts` on the QA server: 7 of 7 pass (the spec signs in as its own account, e2e171, not qa064).
- Screenshots read at both widths, light and dark, empty, filled, mid-run and completed. Phone and desktop were fixed after the first pass: the "Explain next" label, and the empty-state chips moved into the form.

## What I did not verify
- Real model output and its quality (the QA endpoint returns fixed text).
- Keyboard-only walk through the whole page and screen reader announcements. I checked the code for labels, focus ring and `aria-pressed`, not by running a screen reader.
- Contrast of the progress track and muted text in each theme beyond a visual check.
- Lint (not asked for).

## Shared requests
- `ExplainerPageShell`: on phones the `result` slot is hidden until there is a result (`max-lg:hidden` when not on the result page). Any empty state placed only in `result` is never seen on phones. I worked round it by putting the starting examples in the form. Consider rendering the empty state for the form page as well.
- `FormActions` / the page: an empty `role="alert"` element is in the DOM after an error. I did not trace whether it is from this page or from the framework. Not changed.

## Notes
- The QA account's AI profiles for qa064 now point at a QA-only mock on `127.0.0.1:8664` (`/tmp/opencode/qa/work/qa064/mock.py`). This only changes QA data. Other accounts are not touched. The mock is stopped when I finish.
- The QA sign-in for qa064 expired once during the run. I deleted only my own saved login and signed in again.
- My QA sessions for qa064 now contain several "New session" entries from test runs.

## Open decisions for the owner
- Explain still makes one model call per point, on request. Keep it, or pre-generate the first point to cut waiting?
- Whether the example topics should start a map in one tap (today they only fill the form, so the learner still presses Show main points).
