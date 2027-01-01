# Brain check-in: flow

## Steps

1. The person opens `/personal/brain-check-in`.
2. The page shows the heading and either the first-run example (no history) or the last result and the start button.
3. The person presses **Start a new check-in** (or **Start your first check-in**). A new run id is made and part 1 starts.
4. Part 1 (word recall): the person presses **Show the words**, watches the words, types what they remember and presses **I am done**. (Or skips.)
5. Part 2 (digit span): **Start**, then digits appear one at a time. The person types them and presses **Next**. Span grows after a correct answer and the part ends after two misses or at 12 digits. (Or skips.)
6. Part 3 (matching speed): an untimed practice (**Practise (not scored)**), then **Start the timed run** for 60 seconds. (Or skips.)
7. Part 4 (reasoning): **Start**, then six puzzles, each with one tap to choose. (Or skips.)
8. After part 4 the run is saved automatically.
   - Branch: every part skipped → "All parts were skipped, so nothing was saved."
   - Branch: save fails → error with **Try saving again**.
   - Branch: save works → "Check-in saved. Your results are below."
9. The results show the latest scores, comparisons and trend bars. The history can be opened and cleared.

Stopping early: **Stop check-in** first shows "Tap again to stop. Nothing is saved." and a second tap leaves the run without saving.

## Page 1: Brain check-in (`/personal/brain-check-in`)

**Identity**
- Route: `/personal/brain-check-in`. Source: `app/(authenticated)/personal/brain-check-in/page.tsx`; screen `features/gym/check/components/CheckIn.tsx`.
- Route group `(authenticated)` is removed from the URL. Server page with a client screen.

**Purpose**
- Let a person run the four-part check-in and see their own results over time.

**Layout regions**
1. Page header with the brain icon, title and description.
2. Status area: a saved message, a save error, or the start section.
3. Results (latest scores, history) and "How the check-in works" panel.

**On-screen text**
- Title: "Brain check-in". Description: "About 5 minutes. Your own baseline, to compare before and after." (`CheckIn.tsx`).
- Start section (with history): "Start a new check-in", and "About 5 minutes. Last check-in {date}. Suggested next from {date}."
- First run (no history): heading "No baseline yet"; button "Start your first check-in"; text "Your scores are compared only with your own earlier check-ins, so the first one is your starting point."
- Example box, `aria-label` "Example results, made-up numbers": rows "Word recall" "7 of 12", "Digit span" "6 digits", "Matching speed" "42 correct, 88% accuracy", "Reasoning" "4 of 6". Note: "Example with made-up numbers, not your data. It is not IQ, and not a medical or diagnostic test."
- Saved message: "Check-in saved. Your results are below." and "Suggested next check-in: from {date}. You do not need to do it sooner."
- Saving: "Saving your check-in…".
- All skipped: "All parts were skipped, so nothing was saved."
- Save failed: "Your check-in could not be saved. Your scores are kept on this page." Button "Try saving again".
- "How the check-in works" (collapsed). Rules (exact text): "Four parts: word recall, digit span, matching speed and reasoning." · "Repeat about once a month, at a similar time of day, when rested." · "Use the same device, somewhere quiet, without notes or help." · "Each time the items are new and the difficulty is the same." · "Parts with timed display can be skipped. Stopping early saves nothing." · "Your scores are one baseline for you across all your skills. They are not split by skill, so you can compare them over time."

Part 1 (`MemoryParts.tsx`):
- Heading "Part 1 of 4: Word recall".
- Intro: "You will see 12 words, one at a time, 2 seconds each. Then type as many as you remember, in any order. Do not write them down."
- Skip note: "If timed display does not work for you, skip this part. A skipped part is not compared."
- Buttons: "Show the words", "Skip this part".
- Typing label: "Type every word you remember, separated by spaces or new lines. Take your time." Button "I am done".

Part 2 (`MemoryParts.tsx`):
- Heading "Part 2 of 4: Digit span".
- Intro: "Digits appear one at a time. Type them back in the same order. It starts with 3 digits and gets longer. It ends after 2 misses."
- Buttons: "Start", "Skip this part".
- Typing label: "Type the {n} digits in order, then press Enter." Button "Next".

Part 3 (`SpeedPart.tsx`):
- Heading "Part 3 of 4: Matching speed".
- Intro: "A key pairs nine symbols with the numbers 1 to 9. For each symbol shown, press its number (keyboard or on-screen). Practise first with no time limit, then you have 60 seconds. Be quick and accurate."
- Ready text: "Practice done. Next is the timed run: 60 seconds. The key changes, and it starts as soon as you press the button."
- Note: "This part needs sight and quick key presses. If that does not suit you, skip it. A skipped part is not compared."
- Buttons: "Practise (not scored)", "Start the timed run", "Skip this part".
- While running: "Practice {n} of 8, no time limit", or "{n} seconds left" (timer). Answer group label "Answer with a number". Practice feedback "Right." or "Not quite. It is {n}." Button "Skip the practice".

Part 4 (`ReasoningPart.tsx`):
- Heading "Part 4 of 4: Reasoning".
- Intro: "{6} short puzzles, with no time limit. Pick one answer for each. If unsure, make your best guess."
- Buttons: "Start", "Skip this part".
- Progress line: "Puzzle {n} of 6".

Results (`Results.tsx`):
- Heading "Latest scores, {date}". Metric titles with units: "Word recall (words remembered)", "Digit span (digits in order)", "Matching speed (correct in 60 seconds)", "Reasoning (items right)".
- Comparison line: "Since first: {n}. Since previous: {n}." or "Nothing to compare yet." ("no change" when zero).
- Trend caption: "Last {n} check-ins".
- Disclaimer: "These are your own scores on these four tasks. This is not IQ, and not a medical or diagnostic test. Small changes are normal noise, and first repeats often improve just from familiarity. If you are worried about changes in your memory, see a doctor."
- History summary: "History ({count})". Delete button "Delete history". Dialog title "Delete your Brain check-in history?", text "This removes all {count}. It cannot be undone.", buttons "Keep it" and "Delete history".

**States**
- Empty: the example with made-up numbers, with the start button.
- Loading while saving: "Saving your check-in…" (a loading panel).
- Error: the save-failed panel. The scores stay on the page so the retry does not lose them.
- Success: the saved message with the next suggested date.

**Actions**
- Start a new check-in → begins part 1 (no confirmation; nothing is saved until the end).
- Skip this part → moves on; the skipped part is stored as empty and not compared.
- Stop check-in → two taps; nothing is saved.
- Delete history → confirmed in a dialog; cannot be undone.

**Data on this page**: see [data.md](data.md).

## Branches summary

- No history → first-run example.
- Every part skipped → nothing saved, message shown.
- Save failure → scores kept; retry reuses the same run id.
- Repeat of a saved run id → nothing added (no duplicate).
