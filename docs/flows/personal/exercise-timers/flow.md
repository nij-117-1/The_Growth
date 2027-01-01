# Exercise timers: flow

## Pages and order

1. **Open the timer** at `/personal/body/timer`, optionally with `?preset=<routine id>`. Source: `webui/src/app/(authenticated)/personal/body/timer/page.tsx`, rendering `webui/src/features/body/components/IntervalTimer.tsx`.
   - If the routine id is known, that routine is selected. Otherwise the first routine ("Stretch, about 5 minutes") is selected.
2. **Choose a routine** from the picker (left on desktop, above the timer on phones). The picker is locked while the timer runs.
3. **Start** the timer. The round and the move show; a tone sounds at each change; the screen stays on where the browser allows.
4. **Pause** or **Resume** at any time. **Reset** returns to the start (and allows a different routine).
5. **Finish:** when the last round ends, "Done. Well done." appears. The save step appears.
   - Also, when paused for at least 60 seconds, the save step appears.
6. **Save {n} min to my log:** saves the minutes. A success line appears, and an "Open Body" link is offered.

## Page spec: exercise-timers

### Identity

- **Route:** `/personal/body/timer`
- **Source:** `webui/src/app/(authenticated)/personal/body/timer/page.tsx` (server page) and `webui/src/features/body/components/IntervalTimer.tsx` (client component).
- **Route groups and folders:** `(authenticated)`, `personal`, `body`. None are in the URL.
- **Page title:** "Exercise Timers | Body" (the page's metadata). The on-screen heading is "Timers".

### Purpose

Guide the person through a short exercise routine with timed work and rest, and let them save the minutes.

### Layout regions

1. Header: heading "Timers" and "Back to Body".
2. Left column on desktop (right column above on phones, picker first): the routine picker.
3. Timer panel: status line, next move, large clock, round dots, round and total time, controls, save step, safety note, moves disclosure.

### On-screen text

**Header**

- Heading: "Timers"
- Button: "Back to Body"

**Routine picker**

- Label: "Choose a routine"
- Routine buttons, in order:
  1. "Stretch, about 5 minutes"
  2. "Stretch, about 10 minutes"
  3. "Stretch, about 15 minutes"
  4. "Strength circuit, 2 rounds"
  5. "Walk and run, beginner"
  6. "Rounds, 3 × 2 minutes"
- Each button's summary line (shown from the large breakpoint up): "{rounds} rounds · about {minutes} min".
- Note while running: "Reset the timer to choose another routine."

**Timer panel**

- Status line (live): "Done. Well done." when finished; "Rest" during a rest; otherwise the current move.
- "Next: {move}" when another move follows.
- Clock: minutes and seconds.
- Round dots (only up to 12 rounds), read by assistive tech as decorative.
- Line: "Round {n} of {total} · {m:ss} left".
- Controls: "Start" (or "Resume" after a pause; "Pause" while running); "Reset"; a sound switch labelled "Turn sound off" or "Turn sound on".
- Note while running: "The screen stays on while this runs, where your browser allows."
- Save step (when finished, or paused after at least a minute): button "Save {n} min to my log", "Saving…" while saving, or "Saved" after success. After success: link "Open Body".
- Save messages: "Added to your movement and today's body log." or the error text from the server (for example "You cannot log a day that has not happened yet.").
- Connection error: "Could not reach the server. Please try again."
- Routine note: the routine's own note (for example "Ease into each stretch until it feels mildly tight, never painful. Breathe and do not bounce." for stretches), followed by "Stop for chest pain, faintness or sharp pain."
- Moves disclosure: summary "Moves in this routine ({n})". Inside, a numbered list; the current move is marked "now".

**Source of these strings:** `IntervalTimer.tsx`; the routine names and notes in `presets.ts`; the round summary in `timer-view.ts`; the loading and error text from `body/loading.tsx` ("Loading your Body page…") and `body/error.tsx`.

### States

- **Empty / idle:** the first routine (or the one in the address) shows its first move, the full clock, and "Start". The moves list is closed.
- **Running:** the clock counts down; the status line names the move or "Rest"; "Pause" is shown.
- **Paused:** "Resume" is shown. The save step appears once paused for a minute.
- **Finished:** "Done. Well done."; all round dots filled; "Reset" and the save step.
- **Loading:** "Loading your Body page…" from the Body folder. The timer needs no stored data to start.
- **Error:** a save failure shows the server's message (or "Could not reach the server. Please try again."). The minutes stay on screen so the person can try again.
- **Success:** "Added to your movement and today's body log." and "Saved" on the button, plus "Open Body".

### Actions

- **Routine buttons:** choose a routine and reset the timer. Disabled while running.
- **Start / Pause / Resume:** start, pause, or continue the timer. No confirm.
- **Reset:** returns the timer to its start and clears the save message. No confirm, and nothing is saved.
- **Sound switch:** turns the tones on or off.
- **Save {n} min to my log:** saves once. After success the button shows "Saved" and cannot be pressed again on this screen.
- **Open Body:** goes to `/personal/body`.
- **Back to Body:** goes to `/personal/body`.

### Data on this page

See `data.md`.
