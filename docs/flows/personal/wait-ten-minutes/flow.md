# Wait ten minutes: flow

## Pages and order

1. **Open the screen** at `/personal/feel/wait`. Route: `/personal/feel/wait`. Source: `webui/src/app/(authenticated)/personal/feel/wait/page.tsx`, rendering `webui/src/features/gym/feel/components/WaitTen.tsx`. The page is a server page that renders a client screen.
   - **If there is no parked record** (the normal start): the screen is in the **write** phase.
   - **If a parked record exists in this tab** (after a reload, for example): the screen opens in the **waiting** phase or the **done** phase, depending on the clock.
2. **Write** the words (optional) and, optionally, pick a strength from 1 to 5. Press **Park it for 10 minutes**. The screen moves to **waiting**.
3. **Waiting:** the clock counts down from 10:00. The person may start the two-minute step timer, or press **Stop waiting and edit**.
   - **Stop waiting and edit:** the words go back into the box and the screen returns to **write**. Nothing is saved.
4. **Done** (the clock reaches zero):
   - Optionally rate how strong the urge is now (1 to 5). This appears only while no choice has been made.
   - Choose one of the three choices.
     - **Do it calmly:** the save runs (moment if both strengths are set, otherwise drill). The message shows the "said" line for this choice.
     - **Change it:** the words return to the box, the record is cleared, and the screen returns to **write** with a notice. A drill record is saved.
     - **Let it go:** the save runs as for "Do it calmly". The message shows the "said" line for this choice.
5. **Start a new wait:** after a choice, this clears the record and returns to **write**.

## Page spec: wait-ten-minutes

### Identity

- **Route:** `/personal/feel/wait`
- **Source:** `webui/src/app/(authenticated)/personal/feel/wait/page.tsx` (server page) and `webui/src/features/gym/feel/components/WaitTen.tsx` (client component, marked as a client component).
- **Route group:** `(authenticated)`, which is not in the URL.
- **Page title:** "Wait ten minutes | Feeling Exercises" (the page's metadata).

### Purpose

Give the person a fixed ten-minute pause before they act on a strong urge, and a clear set of choices afterwards.

### Layout regions

1. Back link and help list (shared).
2. Page header with title and description.
3. Left panel, labelled "Your words" (for screen readers).
4. Right panel, labelled "Clock and choices".
5. Practice line at the bottom.

### On-screen text

**Back link and help (shared)**

- "← Feel"
- "I need help now" (closed help list; the help list itself is in `SafetyNote.tsx`)

**Page header**

- Title: "Wait ten minutes"
- Description: "For an angry reply or an urge. Park it, wait, then decide."

**Left panel, write state**

- Label: "What do you want to say or do?" with "(optional)" after it
- Placeholder: "For example: “I will tell him he never listens, and I am done with him.”"
- Note under the box: "Kept only in this browser tab until you choose. Not saved to your account and not sent to any model."
- Strength legend: "How strong is the urge now?" with "(optional: 1 mild, 5 very strong)"
- Button: "Park it for 10 minutes"

**Left panel, waiting and done states**

- Heading line: "You parked"
- When the words are empty: "Nothing was written. You can still wait, or let it go."
- When a strength was set: "Strength before waiting: {n} of 5."
- Button while waiting: "Stop waiting and edit"

**Right panel, write state**

- Heading: "How it works"
- Numbered steps:
  1. "Park the words. They stay on this screen for ten minutes."
  2. "Use the two-minute steps while you wait, if they help."
  3. "Then choose: do it calmly, change it, or let it go."

**Right panel, waiting state**

- "Time left" (label beside the clock)
- Progress bar label: "Time left", with the value text "{m:ss} left"
- "The words cool while the bar fills. Nothing is sent."
- Two-minute step block (shared): title "Cool down before you act", steps "Do not send, say or decide anything yet.", "Step away if you can. Drop your shoulders and breathe out slowly.", "After two minutes, ask: what do I want to be true tomorrow?"; button "Start 2-minute timer" (or "Stop timer" while running); "Time is up." when the two minutes end.

**Right panel, done state**

- When no choice has been made: legend "How strong is it now?" with "(optional: 1 mild, 5 very strong)"
- When a choice has been made: "How strong it was now: {n} of 5." or "How strong it was now: not rated."
- Legend: "Ten minutes are up. What now?"
- Choice chips: "Do it calmly", "Change it", "Let it go"
- Message line after a choice:
  - "Read it once more, then go ahead in your own words." (Do it calmly)
  - "Edit what you parked, then park it again if you still want to wait." (Change it)
  - "Let it go. That was a choice, not a loss." (Let it go)
- Button after a choice: "Start a new wait"

**Safety note (shown when the words suggest danger)**

- Heading: "You matter, and you don't have to handle this alone."
- Text: "If you or someone else may be in danger, call your local emergency number now, or contact a person you trust. These lines are there to talk:"

**Practice line (bottom)**

- "This is practice, not therapy. If anyone is in danger, contact local emergency services or a trusted person."

**Source of these strings:** `WaitTen.tsx` (all the above except the help list and the practice line), `TwoMinutes.tsx` (two-minute block), `SafetyNote.tsx` (safety note and practice line).

### States

- **Empty (write state):** the box is empty and the clock is not running. The right panel shows "How it works". No example is shown in the list; the placeholder is the example.
- **Loading:** this folder has no `loading.tsx`. The page needs no server data. The clock shows the full ten minutes until the first tick after the page loads.
- **Error:** a failed save of a choice is not shown. The person sees only the "said" line for their choice. Input is kept on screen because the choice is recorded in the browser first.
- **Success (done state):** the chosen "said" line shows in the message line, and the page offers "Start a new wait".

### Actions

- **Park it for 10 minutes:** stores the words and strength in the tab and starts the clock. No confirm and no undo, but "Stop waiting and edit" returns the words.
- **Stop waiting and edit:** returns the words to the box and clears the record. No server call.
- **Start 2-minute timer / Stop timer:** starts or stops a local two-minute timer. No server call.
- **Strength chips (before and after):** stores the value in the tab. No server call while waiting. After the choice, the "after" chips are hidden.
- **Choice chips:** save a moment or a drill on the server (see `architecture.md`). Change it clears the record and restores the words.
- **Start a new wait:** clears the record. No confirm. The words are not kept.
- **← Feel:** navigates to `/personal/feel`.
- **I need help now:** opens the helpline list. No server call.

### Data on this page

See `data.md`. The page reads and writes the browser record, and writes a moment or an activity entry on a choice.
