# Pause and Reframe: flow

## Order of use

1. The person opens `/personal/feel/pause`.
2. Before starting, they choose a length and, optionally, how strong the feeling is now.
3. They press "Start breathing". The phase and the timer update as they breathe.
4. They press "Stop" to end early, or wait for the time to finish.
5. When the time is up, they may say how strong the feeling is now (optional), and choose "Better", "Same" or "Worse".
6. The result is saved and named in the "Saved to your record" line.
7. They choose the next step: breathe again, see it another way, or see what has helped.

### Branches

- **Stop pressed mid-pause**: the timer resets to zero and the pause is not saved. The length and strength choices return.
- **Breathe again**: the strength just given becomes the starting strength for the next pause. Choices for after the pause are cleared.
- **Save fails**: the answers stay on screen, an alert shows, and "Try saving again" repeats the same save.
- **No strength given**: the pause still saves. The summary leaves out the strength part.

## Page spec: Pause and Reframe

### Identity

- Route: `/personal/feel/pause`
- Source: `webui/src/app/(authenticated)/personal/feel/pause/page.tsx`
- Route group: `(authenticated)`. Real URL without it: `/personal/feel/pause`.
- Component type: server page. Client part: `Breathing`. `PauseRecord` is server-rendered.
- Browser title: "Pause and Reframe | Feeling Exercises".

### Purpose

Give the person a short breathing pause, then a chance to save how it went and look at the moment again.

### Layout regions

1. Back link "← Feel".
2. Title block: heading and one line of guidance.
3. Breathing section: length and strength choices (before the start), the circle with the phase word, the progress or the result text, the start/stop buttons, and the after-pause questions.
4. Help panel and practice line.
5. "Your pauses" card.

The server page wraps the breathing section and the record in one narrow column (`max-w-xl`).

### On-screen text

Sources: `webui/src/features/gym/feel/components/Breathing.tsx` (main text); `.../PauseRecord.tsx` (record); `.../BackToFeel` is not used here; `.../SafetyNote.tsx` (help and practice); `.../lib/pause.ts` (summary); `webui/src/features/gym/feel/types.ts` (strength words); `.../lib/calm.ts` (change words).

- Browser title: "Pause and Reframe | Feeling Exercises"
- Back link: "← Feel"
- Heading: "Pause and Reframe"
- Guidance: "Breathe first. Then look at the moment again."
- Length legend: "How long". Choices: "1 min", "2 min".
- Strength legend before: "How strong is the feeling right now? (optional)". Choices: "Very mild", "Mild", "Medium", "Strong", "Very strong".
- Phase words: "Ready", "Breathe in", "Breathe out", "Done".
- Timer line when running: "N seconds of this breath · M seconds left in the pause".
- Timer line before start: "In for 4, out for 6. Stop any time, or breathe at your own pace."
- Finished line: "You breathed for N minute(s). Notice what has changed." (uses "minute" or "minutes").
- Buttons: "Start breathing", "Stop", "Skip to reframing".
- Progress bar label: "Time in this pause".
- Strength legend after: "How strong is it now? (optional)".
- Change legend: "How do you feel now?" Choices: "Better", "Same", "Worse".
- While saving: "Saving…"
- Save error: "Could not save. Your answers are kept. Try again." Button: "Try saving again".
- Saved line: "Saved to your record: " followed by the summary, then "."
- Next-step text: "Next, look at the moment again, or see what has helped you before."
- Next-step buttons: "Breathe again", "See it another way", "See what helps me".
- Help panel: "I need help now".
- Practice line: "This is practice, not therapy. If anyone is in danger, contact local emergency services or a trusted person. "
- Record heading: "Your pauses".
- Record empty: "Nothing saved yet. Each pause you finish is kept here, with how strong the feeling was before and after. For example: “Strong to Mild, better.”"
- Record count: "N saved. You felt better after M of them."
- Record entry: date, then the summary (for example "Strong to Mild, better").

### States

- **Empty (no pauses yet)**: the record says "Nothing saved yet…" with the example.
- **Loading**: the page waits for the record before it is sent. No separate loading state in the code.
- **Error while reading the record**: not confirmed. No error file for this route was found under `personal/feel/pause`.
- **Saving**: the change buttons are disabled; "Saving…" shows.
- **Save failed**: the alert and "Try saving again" appear. The chosen change stays selected.
- **Saved**: the saved line and the next-step choices appear.

### Actions

- **Minute chips**: choose 1 or 2 minutes. Changing resets the timer.
- **Strength chips (before)**: optional. Stored only if chosen.
- **Start breathing / Stop**: start or end the timer. Stopping does not save.
- **Change chips (Better, Same, Worse)**: save the pause with the chosen change. Saves once; the chips are disabled while saving.
- **Try saving again**: repeats the same save.
- **Breathe again**: starts a new pause, with the last "after" strength as the new "before".
- **See it another way**, **Skip to reframing**: links to `/gym/x/feel-reframe`. No save.
- **See what helps me**: link to `/personal/feel/patterns`. No save.

Undo: none. A saved pause is not removed from this page.

### Data on this page

See `data.md`: the calm-moment record and the "Your pauses" summary.
