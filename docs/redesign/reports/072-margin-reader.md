# 072 Margin Reader (/learn/reader and /learn/reader/[id])

Status: partly done. The code changes are in and type-check, but the Playwright run was not clean (see Not verified).

## Goal
A person keeps a library of PDFs for their active subject, opens one, reads it, marks it up, and asks questions about it. Success means: they can get back to what they were reading in one tap, and they can tell what each tool does without guessing.

## Is it achieving it
Partly. Library, reader, marks and Ask all work. But the library subtitle promises "pick up where you left off" and did not show where that was. The tool buttons are icons with only a tooltip, so a phone user cannot tell pen from note. The empty library had no real example.

## What was wrong
- No resume point: the last document you read was one card among many, with its progress hidden in a small bar.
- Empty library: generic copy, no example of what to add or do first.
- Tools: Read, Pen, Eraser, Note had icons and tooltips only; the active tool did not say what a tap would do.
- Marks panel empty state said what to do, but without an example sentence to try.

## What changed
- Library: "Continue reading" card at the top for the most recently opened document (title, page, percent read, marks count, Continue button). The card has the same star and more-actions buttons as the grid, so rename, delete and star still work on it. Search and Starred show a flat list, as before.
- Library empty state: one added sentence with a real example (a paper for this week: select, highlight, comment). The original text is kept.
- Reader: a short line above the tool bar states what the active tool does (for example "Tap the page where you want a note."). It is in a live region.
- Marks panel empty state: example sentence added.
- New pure helpers in `features/reader/lib/continue.ts` (readPercent, pickContinue) with `continue.test.ts` (5 tests, pass).
- Two "Adopted design" comments: above LibraryView and ReaderView.
- Specs (learn-reader.spec.ts, learn-reader-id.spec.ts): the subject helper now uses exact button names, and returns early when the subject is already active (it clicked "Open dashboard" and sometimes stayed on /learn).
- Unchanged: props, saved data, sharing, PDF handling, AI calls, [id] page logic.

## Verified
- `npx tsc --noEmit -p .` from webui: 0 errors.
- Other reader unit tests: agent, ask, export, geometry, subject-scope pass. store.test.ts cannot load `server-only` under plain jiti (known, from the brief).
- Screenshots (QA account qa072, two generated sample PDFs with an outline, one opened so the card shows): library at 1366 and 390, light and dark; reader at 1366 and 390, light and dark. No sideways overflow, no console errors.
- Touch targets on the new card: star and more buttons are 44px; the Continue control is 44px high.

## Not verified
- Playwright: 12 tests in the two specs. Runs passed 6, 9, 5 and 5 of the tests on different attempts, and each run failed different tests. The failures were timeouts, a sign-in redirect to /login, and net::ERR_ABORTED on a dev server that was under load (load average near 20 from parallel agents). None of them is in the new code paths, but I did not get a clean run, so the specs are not confirmed passing.
- Empty library screen after the change: not screenshotted (qa072 has documents now). The text is covered by the spec's first-run test only if that test runs on an empty account.
- Filled marks, highlight, pen, eraser and note interactions: not exercised in a browser. The tool hint and the tool logic are untouched, but I did not click through them.
- Screen reader and keyboard walk-through: not done. The card uses focus-within for the ring, and the title link is the one link, but this was not tested with assistive tech.
- Phone reader top bar: the title still truncates ("Sample Study Pa…") because five icon buttons take the width. I did not change it.

## Shared requests
- Master subject picker (features/master-subject, shared): on a fresh load, the "Open dashboard" button sometimes does not navigate. I worked around it in the spec only. A fix belongs in the picker, not here.

## Open decisions for the owner
- The Continue button uses the default primary variant: white text on the brand green. That is the same contrast question as the 001 report (`--primary`). I did not change it.

## Ideas not built (for later)
- Margin review: one list of every highlight and comment across the library, each linking back to its page. It needs a new route and data reads across documents, so it did not fit this run.
- Resume card could show the last highlight's text under the title, so the card says what you were thinking, not only where you stopped. It needs the last mark text in the document index, which is a data change.
