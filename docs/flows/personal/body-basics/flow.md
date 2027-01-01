# Body Basics: flow

## Order of use

1. The person opens `/personal/body`.
2. They read the "For today" step and, if they want, press "Start".
3. They log what they did today: water, food habits, movement, and, once a month or so, the five-minute check.
4. They can open Sleep to log last night, or the timers.
5. They can delete the check, or all Body data (two taps).

### Branches

- **Readiness is "rest"**: the "For today" step is "Rest today".
- **No check yet**: the step is to do the start check.
- **Readiness is "easy"**: the step is a gentle stretch.
- **Fewer than two strength days this week and no strength in the last day**: the step is a short strength session.
- **Weekly minutes below the goal**: the step is a brisk walk, with the minutes logged.
- **Otherwise**: a ten-minute stretch.
- **Age group changed**: the weekly minutes goal (150 or 420 a week) and the movement advice line change. The sleep card does not use the age group.
- **Glass count**: cannot go below zero or above 30.
- **Future date**: a night, a check or a movement for a day after today is refused with a message.

## Page spec: Body Basics

### Identity

- Route: `/personal/body`
- Source: `webui/src/app/(authenticated)/personal/body/page.tsx`
- Route group: `(authenticated)`. Real URL without it: `/personal/body`.
- Component type: server page. Client part: `BodyHome`, `DeviceDaySync`, `TwoTap`.
- Browser title: "Body".

### Purpose

Give one small step for today, and let the person log their basic daily areas and a monthly check without a medical focus.

### Layout regions

1. Header: title, one line, and the age group select.
2. "For today" card: a title, a reason, a "Start" button, and a safety note.
3. "Today so far" links: four small cards (Sleep, Water, Food habits, Movement).
4. Seven-day strip.
5. Two-column grid (wide screens): Sleep card, Water and food card, Movement card, 5 minute check card.
6. "Daily care and your data" card.

On phones the grid becomes one column in the same order.

### On-screen text

Sources: `webui/src/features/body/components/BodyHome.tsx` (page text); `.../lib/body.ts` (step titles and reasons); `webui/src/features/body/types.ts` (plate habits, check items, move kinds); `webui/src/app/(authenticated)/personal/body/error.tsx` and `loading.tsx`.

- Browser title: "Body"
- Heading: "Body". Line: "Sleep, movement and food, one small step at a time."
- Age select label: "Age group". Options: "18 or over", "13 to 17".
- "For today" card heading: "For today". Step titles (from `nextAction`): "Rest today", "Do the 5 minute start check", "A gentle 5 minute stretch", "A short strength session", "A brisk walk", "Stretch for 10 minutes". Reasons: "Your check-in says to hold back.", "It shows where you are, so you can start at the right step.", "A lighter day still counts.", "Two days a week is the usual advice.", "N active minutes logged in the last 7 days.", "Your movement for the week is done."
- "Start" button.
- Safety note: "A simple guide, not a medical check. Stop if you feel chest pain, faintness or sharp pain. With a health condition or after a long break, ask a doctor first."
- Today links: "Sleep" (value "Not logged" or "N hours"), "Water" (value "N glass" or "N glasses"), "Food habits" (value "N of 4"), "Movement" (value "N min").
- Week strip heading: "Your last 7 days". Explanation: "Each dot is one area: sleep, water, food, movement. A filled dot means logged; an open dot means not logged yet. Missed days are shown plainly, with no penalty."
- Sleep card: heading "Sleep". Text "Last night: N hours." or "Last night is not logged yet." Example (when empty): "For example: in bed at 23:00 and up at 07:00 is 8 hours." Button: "Sleep trend and bedtime" or "Log last night".
- Water card: heading "Water and food". Buttons "Remove one glass" and "Add one glass" (icon buttons with these labels). Count: "N glass" or "N glasses". Advice: "UK advice is about 6 to 8 glasses of fluid a day, more in heat or when active."
- Plate habits (buttons, pressed when ticked): "Vegetables or fruit at two meals", "A wholegrain or high-fibre starch", "Beans, fish, eggs, meat or another protein food", "Water or a low-sugar drink with meals".
- Food link: "Food diary (calories are optional)".
- Movement card: heading "Movement, last 7 days". Line: "N of about M minutes, and strength on K day(s)." Example (when zero): "For example: a 20 minute walk counts, and so do 15 minutes of stretching." Advice: "WHO: at least 150 moderate minutes a week and strength work on 2 days. Any amount counts." (adult) or "WHO: about 60 active minutes a day, with muscle and bone strengthening on 3 days." (teen).
- Movement form labels: "What" with kinds "Walk", "Run, ride, swim or games", "Strength", "Stretching". "Minutes". For strength also "Exercise", "Sets", "Reps". Button "Add". Note: "The minutes also go into today's body log."
- Links: "Timers". Details summary: "Recent entries". Delete entry label: "Delete entry of {date}".
- Check card: heading "5 minute check". Not done: "Six easy tests to see where you are today. Skip any you like. It is not a score of you." Done: "Last done {date}. Repeat about once a month and compare with yourself only." Buttons: "Start the check" or "Do the check again". Form: "Warm up with a minute of easy movement. Stop at pain, dizziness or breathlessness that worries you." Button "Save the check". Delete button text "Delete this check", confirm "Tap again to delete the check of {date}".
- Daily care card: heading "Daily care and your data". Buttons "Reminders", "How you feel today". Delete text "Delete Body data", confirm "Tap again to delete all sleep, water, movement and checks". Note: "Saved on this app's server under your account. Body entries are not sent to an AI on their own. The AI session steps in My Path do get a pace (rest, easy or normal) worked out partly from your sleep and check-ins, so a short night can make them lighter. People who run the server may be able to access its files."
- Error block (from `error.tsx`): "Your Body data could not be loaded. Nothing was lost or changed." Button "Try again".
- Loading line (from `loading.tsx`): "Loading your Body page…"

### States

- **Empty (nothing logged yet)**: each card shows its example line, for example the sleep example, the movement example, and the check's "Six easy tests…" line.
- **Loading**: "Loading your Body page…" (route loading file).
- **Error while loading**: the error block with "Try again". The data is not replaced by an empty page.
- **Saving**: controls are disabled while a change is sent (`pending`). No separate "Saving" text on this page.
- **Save error**: a red alert shows the server's message, such as "That could not be saved. Please try again." or "Could not reach the server. Please try again." The previous values stay on screen.
- **Success**: the returned document replaces the shown one. The day's figures update at once.

### Actions

- **Age group select**: saves the age setting.
- **Start** (on "For today"): goes to the suggested place. No save.
- **Remove one glass / Add one glass**: saves a change of one glass for today.
- **Plate habit buttons**: toggle one habit for today.
- **Add** (movement): saves one movement session for today, with minutes, and for strength the exercise name, sets and reps if given. The form clears its minutes on success.
- **Delete entry of {date}** (recent movement): removes that session and takes its minutes back from today's log if it was counted.
- **Start the check / Do the check again**: opens the six-item form. **Save the check**: saves the results given; at least one item must be filled in ("Fill in at least one test."). Empty items are left out.
- **Delete this check**: two taps. The first tap changes the button to the confirm text; the second deletes the latest check.
- **Delete Body data**: two taps. Empties the whole Body document and removes the activity entries for sleep, movement and checks.
- **Reminders**, **How you feel today**: links. No save.

Undo: none for the two-tap deletes, and none for entry deletes. The page says nothing about recovering them.

### Data on this page

See `data.md`: the Body document and the recovery-log copies.
