# 004 Riddles (/think/riddle)

## Goal
Practise lateral thinking: get a riddle quickly, work at it, learn the twist, do another.

## What was wrong
The goal was only partly met.
- The page opened on a session table. Reaching a first riddle took "New session", then a form, then "New riddle".
- The empty state had no example to try.
- "Give up" was one tap and could not be undone.
- Progress was hidden in a collapsed history list.

## What changed
- Opens straight on the last session. Sessions (new, rename, duplicate, delete, switch) are in the switcher in the header.
- Start card: difficulty chips, theme with four suggestions, "Give me a riddle", and a hand-written warm-up riddle labelled as not AI.
- Open riddle: larger text, Enter checks (Shift+Enter for a new line), guess and hint count, two-tap "Give up", and a note on what is sent to the model.
- Record beside the riddle (below it on phone): played, solved, first try, plus past riddles. Counts are for the current session only.
- "Change level or theme" under the riddle replaces the separate form page.
- Next-riddle errors show beside the button. A model call now blocks session switching so its result is not lost.
- `?session=` opens that session.

## Removed or merged
- The session list as the landing screen (merged into the switcher).
- The two-column form and result layout, and its phone "form page / result page" steps.
- The "N of M solved" count in the history title (the stats show it).

## Verified
- Screenshots at 1366 and 390: start in light; open and solved riddle in light and dark. No sideways overflow or console errors.
- Clicked through on a 390 touch screen: check-answer error keeps the input, two-tap give up, next-riddle error, reopening a past riddle, clearing the draft keeps history, level and theme survive a reload, arrow keys move between levels, new session.
- No control under 44px on the start and open-riddle views.
- `riddleStats`, options and schema tests pass; type check and lint clean for riddle files; the updated spec passes (4 tests).

## Not verified
- Real AI output (QA keys are dummies): success states used seeded data.
- "Stop waiting" was seen but not clicked.
- Screen reader, contrast measurement, a real phone, and dark mode on the start screen.

## Shared requests
None required. Optional: the "Listen" button in `MarkdownContent` adds a full row under each short feedback and hint; a compact variant would help.

## Open decision
Idea not built: a lateral-thinking mode where the player asks yes/no questions before guessing. It needs a new model call.
