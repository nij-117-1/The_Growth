# 034 Sounds and Script

Route: /linguistic/sounds. Tabs: Letters, Easy to confuse, Practise.

Goal: a beginner learns to recognise a new script's letters by sight and sound, and tells look-alikes apart, in short rounds. Yes, partly: the content was right, but the page was a reference chart with a drill in another tab, no progress, and nothing to do after a round. It did not say what to do next.

## What was wrong
- The AI "Add examples and tips" button was the strongest button on the page, above the content.
- Learning a group and checking it meant switching tabs and picking groups by hand.
- No group showed whether it was learned, and no progress was visible.
- A finished round offered only "Again" or "Change groups"; the letters missed were not offered for practice.
- The loading label said only "Writing…".

## What changed
- Next-group card above the chart (fixed scripts): the group's letters with readings, a "X of Y groups learned" bar, and one primary button, "Check these N letters". When all are learned, it offers a mixed round.
- Each group on Letters shows "Learned" (or last score) and its own "Check these N letters" button.
- A round result lists the letters missed, with readings, and offers: practise the missed letters, check the next group, again, or change groups.
- Progress is saved per language pair and script, in localStorage key `linguistic.sounds.progress.v1`. A round of 80% or more marks a group learned, and it stays learned. Only full rounds count; a retry of missed letters does not change progress.
- The AI button is secondary (outline) once a script is shown. Its loading label names the step.
- On phones the next-group card and the AI card stack, and their buttons are full width.
- Kept: listening, save word, mistake recording, Pairs view, AI chart for other scripts (no progress there). Nothing removed.
- Adopted-design comment added above `SoundsPage`.

Files: components/SoundsPage.tsx, components/Chart.tsx, components/Drill.tsx, lib/progress.ts and lib/progress.test.ts (new), and test_setup/e2e/specs/linguistic-sounds.spec.ts.

## Verified
- Unit tests (node:test): progress.test.ts 4 of 4, drill.test.ts 4 of 4, rounds.test.ts 19 of 19.
- TypeScript: no errors in linguistic/sounds. Three errors remain in linguistic/everyday/lib/progress.test.ts (another agent's folder).
- Playwright linguistic-sounds spec on QA: 8 of 8 passed. Two existing selectors were made exact: "Letters" (now matches the new check buttons) and "Next" (matches the Next.js dev-tools button).
- Full round on QA at 1366 and 390 (light), and 390 (dark): 4 of 5 right, result screen, group marked Learned, progress 0 to 1, no sideways scrolling, no console errors.
- Looked at: fresh page, result, Letters with Learned badge, Practise setup and Easy to confuse at phone dark.
- QA data: added language-profiles.json for qa034 (English to Japanese, same as qa032). Fake data in the QA folder only.

## Not verified
- AI success and error states with real output. QA model calls hang at "Writing…" for over two minutes; an error message appeared once, late, and was readable. Real AI output was not seen.
- Non-Latin scripts beyond kana and Hangul/Cyrillic, and the AI chart ("Build my chart").
- Desktop dark full round (dark was checked at phone width only).
- Tablet width, keyboard walk-through, screen reader, and contrast (not measured; see open decision).
- Chart and Practise with a second pair or a mixed round.

## Shared requests
None.

## Open decisions for the owner
- Progress lives in the browser (localStorage), not on the server, like the saved AI notes already do. It does not follow the user to another device. Moving it to a server store, scoped to the user and language pair, is a larger change; I did not make it.
- The 80% pass mark per round is my choice. Adjust `PASS_SHARE` in lib/progress.ts if you want another.
- White text on the brand green (primary buttons) is not measured for contrast; see 001-foundation.
