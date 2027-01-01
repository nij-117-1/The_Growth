# Rhythm trainer: flow

## Steps

1. **Open the tool.** Route `/create/studio/rhythm-trainer`, with an optional `?level=`. The server page reads the level and the person's results. See Page 1.
   - Easy opens with its pattern shown. Medium and Hard open with the pattern hidden.
2. **Choose a level and speed (optional).** "Level" offers Easy, Medium, and Hard. "Speed" offers Slow (70), Medium (90), and Fast (115). Changing either one clears the last result. Level also picks a new pattern from that level. Both are disabled while a listen or tap is running.
3. **Listen (optional).** Press "Listen". The app plays four count-in clicks, then the pattern as tones, then four soft beat clicks. Nothing is scored or saved.
4. **Tap it back.** Press "Tap it back".
   1. Four count-in clicks play. The status reads "4 clicks, then your turn."
   2. The tap pad is enabled and takes focus. The pad reads "Tap here (0)".
   3. Press the pad, or press Space or Enter while it has focus, once per clap. Each tap adds one to the count. Taps during the count-in are ignored.
   4. At the end of the bar, the try is scored. The score line, the grid, and the missed claps appear.
   5. Branch: no tap at all. The score is shown as zero, but nothing is saved.
   6. Branch: at least one tap. The try is saved once, with the score out of 100.
5. **Read the result.** The big score, "out of 100", the sentence "N hit, N missed, N extra", and "Missed: …" (if any) appear. The grid shows each sixteenth: a check for on time, an arrow for early or late, a cross for missed, and a plus for extra taps. If the average offset is 40 milliseconds or more, the sentence says "You tend to be late" or "You tend to be early". A key line explains the marks.
6. **Next action.**
   - "Tap it back again" runs the same pattern again.
   - "New rhythm" moves to the next pattern at this level, and clears the result.
   - "Move up to Medium" or "Move up to Hard" appears only after a score of 85 or more. It moves to that level with a new pattern.
   - "Stop" ends a listen or a tap early. A stopped try is not scored.
7. **Read the recent scores.** The recent-scores card shows the last seven scores at this level as bars, oldest first, with a trend sentence for this week and the week before.

## Page 1: Rhythm trainer

**Identity**

- **Route**: `/create/studio/rhythm-trainer`, with optional `?level=`.
- **Source files**: `webui/src/app/(authenticated)/create/studio/rhythm-trainer/page.tsx` (server component). The trainer is `webui/src/features/gym/studio/components/RhythmTrainer.tsx` (client component).
- **Route group folder**: `(authenticated)`, not part of the URL.
- **Page title**: "Rhythm trainer | Studio".

**Purpose**

- Train the ear and the hands to keep a steady rhythm, by listening and tapping back one bar at a time.

**Layout regions**

1. Back link: "← Music".
2. Heading and blurb.
3. Step strip: three steps, with the active one highlighted.
4. Choices row: Level and Speed.
5. Rhythm card:
   - The 16-slot grid (the pattern, or the marks after a try), or the hidden-pattern message.
   - The status line, the score (after a try), and the missed claps.
   - The "Show pattern" or "Hide pattern" toggle.
   - The action buttons.
   - The tap pad.
   - Two small notes.
6. Error message, when one applies.
7. Recent-scores card: trend sentence and bars, or the empty example, and the failure message.

**On-screen text**

- Header (`page.tsx`): "Rhythm trainer"; blurb "Listen, then tap it back. Your scores are saved."; back "← Music".
- Step strip (label "How a round works"): "1. Listen", "2. Tap it back", "3. See your score".
- Choices:
  - "Level": "Easy", "Medium", "Hard".
  - "Speed": "Slow", "Medium", "Fast".
- Grid: under the first slot of each beat is its beat number (1 to 4); other slots show a dot. After a try, a clap shows ✓ (on time), ← (early), → (late), or ✕ (missed), and an extra tap shows "+" or "+N" under its slot.
- When the pattern is shown and no try has been scored: "Claps on: " followed by the pattern in words, from `describePattern`. For the pattern at slots 0, 2, 4, 8, and 12, the words are "1, and of 1, 2, 3, 4".
- Hidden pattern message: "The pattern is hidden. Listen, then tap what you heard. It appears after your try."
- Key to the grid (after a try, label "Key to the grid"): "on time", "early", "late", "missed", "extra tap".
- Status line:
  - "Listen: 4 clicks, then the rhythm." (while listening)
  - "4 clicks, then your turn." (while the try is running)
  - After a try: "N out of 100. N hit, N missed, N extra." and, when the average offset is 40 milliseconds or more, " You tend to be late (about N ms)." or " You tend to be early (about N ms)."
- Score: the number (large), "out of 100", and "Missed: " followed by the missed claps and a full stop.
- Buttons:
  - "Show pattern" or "Hide pattern" (toggle).
  - "Stop" (while busy).
  - "Listen".
  - "Tap it back", or "Tap it back again" after a try.
  - "New rhythm".
  - "Move up to Medium" or "Move up to Hard" (when suggested).
- Tap pad: "Tap pad" (when not tapping), and "Tap here (N)" during the try.
- Hint under the pad: "Press “Tap it back”, wait for 4 clicks, then tap the pad, or press Space."
- After a try: "Wireless headphones add delay, which can make you look late."
- Recent scores:
  - Empty title "Your first try sets the starting point"; example "Example: if 3 of 4 claps land on time, the score is 75."
  - Trend: "Last 7 days: N%." with " The 7 days before: N%." when there is older data; or "Nothing yet this week. The week before: N%."; or "Your earlier results could not be loaded."
  - Bar list label: "Last N scores at Level, oldest first".
- Errors: "This browser cannot play sound." and "Your last result was not saved. You can keep practising."

**States**

- **Empty**: no saved tries at this level and no trend. The recent-scores card shows its example. The drill works at once.
- **Loading**: no separate loading screen. The server reads the history before the page draws.
- **Error (history)**: "Your earlier results could not be loaded." The drill still works.
- **Error (audio)**: "This browser cannot play sound." Nothing plays.
- **Error (save)**: "Your last result was not saved. You can keep practising." The score stays on screen.
- **In progress**: the step strip marks the active step; the status line says what is happening; the pad shows the count of taps.
- **Success**: the score, the marks on the grid, the key, and the next actions.

**Actions**

- **Level**: changes the level and picks a new pattern. Disabled while busy. Clears the result. Nothing saved.
- **Speed**: changes the tempo and clears the result. Disabled while busy. Nothing saved.
- **Show pattern / Hide pattern**: toggles the pattern. Disabled while busy. Nothing saved.
- **Listen**: plays the count-in and the pattern. Nothing saved.
- **Tap it back**: plays the count-in and records one try. Saves one result if there was at least one tap. Not confirmed; the save adds a result and removes nothing.
- **Tap pad** (or Space or Enter while it has focus): records one tap. Nothing saved by itself.
- **Stop**: ends a listen or a try. A stopped try is not saved.
- **New rhythm**: moves to the next pattern at this level and clears the result. Nothing saved.
- **Move up to …**: moves to the next level and picks its first pattern. Nothing saved.
- **← Music**: leaves the tool. Nothing saved by leaving.

**Data on this page**

- Each scored try writes one practice-log entry and one activity-log entry. See `data.md`.
