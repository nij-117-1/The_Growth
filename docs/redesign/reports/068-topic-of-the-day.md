# 068 Topic of the Day

Status: partial. The Today list, the area list, and the area page changed and were checked. The topic page and the new-topic form were reviewed and are unchanged. Real AI generation was not tested (dummy keys in QA).

## Goal
A learner gets one focused topic a day inside each broader area, does its small task, and comes back. The page should show what to study today in one glance, and show over time whether they are keeping up.

## Is it achieving it
Partly. Today's list and the done box worked, and the empty and error states were clear. But the checkbox on the list named a topic without its task, so the learner had to open the topic to see what "done" meant. Nothing showed progress across days. On phones, the Today card had a large empty gap between the title and the checkbox. The area page showed "Done" only as small grey text, and it listed topics in arbitrary order.

## What changed
- Today list: each row shows the topic's task under its title (two lines max), so the done box has a clear meaning. The row is rebuilt as a plain column on phones and a row on desktop, which removes the gap.
- Last seven days strip: seven day circles (filled when a topic that day is done) with weekday labels, plus a line such as "2 days in a row · 3 of 7 days studied". It has text labels and screen reader text, not colour alone.
- Streak rule: if today is not studied yet, the run from yesterday still counts, so an unfinished day does not reset it.
- Area page: topics newest first. A "Done" mark with a check icon for finished topics (not for today's, which already has "Studied today"). The focus line is hidden when it repeats the title.
- New pure module `lib/progress.ts` with `progress.test.ts` (node:test): date shifting across month and year ends, studied days, streak, window, ordering, labels.
- "Adopted design" comment added at the top of `TopicOfTheDayList.tsx`.
- No feature removed. Props and stored data formats are unchanged; no new fields are written.

## What I verified
- `progress.test.ts` passes (plain node:test via jiti).
- `npx tsc --noEmit -p .` in webui: zero errors in the whole project at the time of the check.
- Screenshots (QA account qa068, seeded master subject "Science" and a fake library with 4 topics) at 1366 and 390, light and dark for the list, light for the area page: no sideways scrolling, no console errors from this app.
- Ticking and unticking "Mark done" on the list saves to the server and updates the progress line (checked against the stored file).
- The error state for "Get today's topic" with no model profile shows the server's plain message in red with role alert.

## What I did not verify
- Topic page (`[id]/[topicId]`) and the new-topic form: reviewed in code and by screenshot only, not changed.
- Dark mode of the area page and the topic pages on phone.
- Keyboard walk-through and a screen reader pass.
- Reduced motion (the only animation is the progress bar width, which already respects motion-reduce).
- Real AI output and "Get another topic" success state (no model in QA).
- Existing specs: the three no-subject spec files are unchanged. A first full run had 8 of 15 failing, all on "No master subject chosen" text. A single failing test passed when rerun alone, so the failures look like the shared dev server's state (another app's build error overlay). A clean full rerun is in the final message.

## Shared requests
- Checkbox (`components/ui/checkbox`): in dark mode the unchecked box is barely visible against the card. Used by the done box here and probably elsewhere. Owner or the shared-components owner should check contrast of the border.
- Dev overlay: another app (`learn/trends`, `TrendsPage.tsx`) has a missing module `../../lib/recent-topics`, which shows a build error overlay on other pages in QA. I hid it in my own screenshots only.

## Open decisions for the owner
- The strip counts a day as studied when a topic dated that day is marked done. Topics made on one day and marked done the next day would count on the day they were made. Keep as is, or count by the done date?
- The "Done" mark on area cards could be a bigger control, or could offer "Undo" on the list. Not built.
