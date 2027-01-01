# Practice Log: flow

## Pages in order

1. **Log tab**: the form, then the saved sessions.
2. **Timer tab**: run a timer; save its minutes to the form.
3. **Insights tab**: weekly minutes, target, streaks, and the last eight weeks.

Branches:

- Log → Save session → the list updates, the week strip updates, "Saved …" appears.
- Log → pick a saved session → Edit session → Save changes → the list updates.
- Log → AI debrief on a session → the debrief card appears (or Redo debrief).
- Log → Delete (two taps) → the session is removed.
- Timer → Save as session → the Log tab opens with Minutes filled and a banner → finish the form → Save session.
- Insights with no target → "Set hours per week in your subject profile".
- No master subject → the choose-subject message; forms and buttons do not save.

---

## Page 1: Log

### Identity

- Route: `/organise/practice-log`.
- Source: `webui/src/app/(authenticated)/organise/practice-log/page.tsx`. Components: `PracticeLogPage.tsx`, `SessionForm.tsx`, `SessionList.tsx`.
- Server component shell; the tabs are client components.
- Browser title: "Practice Log & Timer | Practice". Page heading: "Practice Log & Timer".

### Purpose

Record what you practised and how it went, and see the sessions you have saved.

### Layout regions

1. Heading and the one-line description.
2. Week strip (always visible, above the tabs).
3. Tab bar: Log, Timer, Insights.
4. Form: "Log a session".
5. Saved sessions list.

### On-screen text (form)

- Heading: "Log a session" (or "Edit session" when editing).
- Field "Minutes", placeholder "e.g. 45"; quick buttons labelled "15 minutes", "30 minutes", "45 minutes", "60 minutes", "90 minutes".
- Field "Focus (optional)", placeholder "What you worked on", max 200 characters.
- Field "Effort (RPE): N of 10", hint "1 is very easy, 10 is the hardest you can do."
- Legend "How did it feel?" with the five choices: Poor, Meh, OK, Good, Great.
- Field "Next time, work on (optional)", hint "One thing. It is shown to you when you log the next session.", placeholder "e.g. keep my hands up after the kick".
- Details section with: "Date", "Type" (Drill, Sparring / free work, Study, Review), "Skill" (hint "Add a sub-skill if you like, e.g. “Thai boxing: clinch”."), "Notes" (placeholder "What went well, what felt off, anything to remember", max 1000 characters).
- Button: "Save session", or "Save changes" when editing; "Saving…" while pending.
- Banner: "Minutes filled in from the timer. Add how it went, then save." (after the timer).
- Save status: "Saved N min. This week: N of N min." (with a target) or "Saved N min. This week: N min." or "Session saved."

On-screen text (list):
- Heading: "Saved sessions".
- Empty: "No sessions yet"; "Save your first session, or run the timer and save its minutes. Saved sessions appear here, newest first."; an example marked "Example, not saved" (45 min · Thai boxing: clinch).
- Each card: "Next time:" note; "Debrief" with the "AI-generated" badge; "Keep"; "Adjust next time"; the note "Not professional or medical advice. To check your form, film yourself and compare it with an instructional video."
- Buttons: "Edit" (aria "Edit session <label>"); "AI debrief" / "Redo debrief"; "Delete" / "Tap again to delete".
- Errors: "Could not load your practice log.", "Could not save the session.", "Could not delete the session.", "Could not make the debrief.", "Choose a master subject first from the Learn page.", and validation messages such as "Minutes must be a whole number from 1 to 600.", "Effort must be from 1 to 10.", "Feel must be from 1 to 5.", "Choose a session type.", "Name the skill you practised.", "The date cannot be in the future.", "Choose a valid date."

### States

- **Empty**: "No sessions yet" with the example card.
- **Loading**: the page loads on the server; no spinner text is used here.
- **Error**: the alert line at the top of the page with the message; the form keeps your text.
- **Saving**: "Saving…" on the button.
- **Success**: the saved line under the form; the list and the week strip update.

### Actions

- Save session / Save changes: saves (no confirm).
- Edit: loads the session into the form.
- AI debrief / Redo debrief: asks the model for a debrief (no confirm; the result appears on the card).
- Delete: first tap shows "Tap again to delete"; second tap deletes.

---

## Page 2: Timer

### On-screen text

- Timer section label: "Timer". The large time display with "Total left" and "Round N of N" (when more than one round).
- Buttons: "Start" (or "Resume"), "Pause", "Reset".
- Finished: "Timer finished."
- "Save as session" (enabled once a little time has passed).
- Note: "Saves N min to the log form. You can change it before saving."
- Presets (legend "Presets"): for example "5 min", "10 min", "20 min", "30 min", "45 min", "3 × 3 min, 60 s rest", "5 × 3 min, 60 s rest", "8 × 2 min, 30 s rest".
- "Custom rounds and rest" (collapsible): fields "Rounds", "Round (min)", "Rest (sec)". Note: "One round with no rest is a plain countdown. Settings lock while the timer is in use; press Reset to change them."
- Cues (legend "Cues"). Note: "The screen always shows the phase and round, and a screen reader hears each change. While the timer runs, the screen is kept awake where the browser allows it."

### Actions

- Start / Resume / Pause / Reset: timer controls; no save.
- Save as session: moves the minutes to the Log tab. Nothing is saved until Save session on the form.

---

## Page 3: Insights

### On-screen text

- Empty: "Nothing to show yet".
- Overload note (when it applies): "A gentle heads-up." and the note text.
- Cards: "This week" (minutes and sessions), "Weekly target" ("Not set" or a percentage; the sub text "of N min (hours per week in your subject profile)" or "Set hours per week in your subject profile"), "Current streak" ("Days in a row with a session"), "Longest streak".
- Target bar: an accessible progress bar labelled "This week against your weekly target".
- Chart: heading "Minutes per week (last 8 weeks)"; bars have labels "Week of <date>: N minutes, N sessions"; note "Weeks start on Monday. The last bar is this week so far."
- Table: caption "Sessions and average effort per week"; headings "Week of", "Minutes", "Sessions", "Avg effort".

### Actions

- None on this tab. It is read only.

---

## Data on these pages

See [data.md](data.md).
