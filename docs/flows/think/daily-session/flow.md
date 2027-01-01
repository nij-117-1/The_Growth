# Daily session: flow

## Order of pages

1. `/think/session`: the only page. It shows the steps for today, the current step, the 14-day record, and the check-in card.

Branches:

- The practice log cannot be read: the alert "Your practice history could not be loaded, so finished steps may not be marked." shows, with "Try again". The steps still show, but the history and the check-in card are hidden.
- Nothing is due: the review step reads "Nothing is due." and is marked clear (not to do).
- The due counts cannot be read: the review step reads "The due count could not be loaded.".
- All steps done: the "All done for today." panel shows, with "Come back tomorrow, or keep exploring Think.".
- A new person with an empty log: the line "New here? Press Start. There is nothing to set up and you cannot get it wrong." shows above the steps.

---

## Page: Daily brain session

**Identity**

- Route: `/think/session`.
- Source: `webui/src/app/(authenticated)/think/session/page.tsx`, with `webui/src/features/gym/daily-session/components/DailySession.tsx`.
- Route group: `(authenticated)` is removed. The URL is `/think/session`.
- Server component (the page, and the loading screen).

**Purpose**

- Show the three things to do today, in order, and where to do each. Show the person's recent days of practice.

**Layout regions**

1. Header: the title and the time left line.
2. Alert (when the history cannot be read).
3. Main column: the steps as a numbered trail, with the current step opened up.
4. Side column (wide screens): the 14-day record and the check-in card.

**On-screen text**

Source: `webui/src/features/gym/daily-session/components/DailySession.tsx` and `webui/src/features/gym/daily-session/lib/view.ts` unless noted.

- Page title (metadata, `webui/src/app/(authenticated)/think/session/page.tsx`): "Daily brain session | Mind Gym".
- Heading: "Daily brain session".
- Time line: "About {n} minutes left today." or "That is today's session.", followed by " Missed a day? Just carry on.".
- Alert (history unreadable): "Your practice history could not be loaded, so finished steps may not be marked." with the link "Try again".
- Done panel: "All done for today." and "Come back tomorrow, or keep exploring Think." (the last words are a link to `/think`: "keep exploring Think").
- New-person line: "New here? Press Start. There is nothing to set up and you cannot get it wrong."
- Steps (in order):
  - "Review what is due". Detail: "Nothing is due.", "{n} item due." or "{n} items due.", or "The due count could not be loaded.". "About" text when the two counts are both above zero: "{n} items in revision sets, {n} in memory questions.", otherwise "Recall what you saved earlier, just before you would forget it.".
  - "One memory exercise". Detail: "{exercise title}. About 5 minutes.", "Done. You recalled {c} of {t} today.", or "Done today.". About text: the exercise's blurb.
  - "One thinking drill". Detail: "Daily Mix. About 5 minutes.", "Done. {c} of {t} thinking answers right today.", or "Done today.". About text: "A short set across all four skills. Finish the whole set to tick this off.".
- Current step card: "Up next"; button "Start: {choice title}"; disclosure "Pick a different one".
- Non-current steps: a row with the title and detail, and an arrow.
- History card: heading "Last 14 days". Text: "Your practice days will fill in here." or "You practised on {n} of them.". Legend: "Some practice" and "Memory and thinking". Each day has a tooltip with the full date and its level: "no practice", "some practice", or "memory exercise and thinking set", and "(today)" for today.
- Check-in card: heading "Are you improving?". Text: "A 5-minute check-in gives you a number to compare. Once a month is enough." (when due); "You did a check-in today." (same day); or "Your last check-in was {n} day(s) ago.". Link: "Take the brain check-in" (when due) or "See your check-ins".

**States**

- Empty (new person, nothing done): the new-person line, the three steps to do, and the record with "Your practice days will fill in here.".
- Loading: the loading screen, "Loading today's session..." with grey blocks, until the page is ready.
- Error (history unreadable): the alert with "Try again". The history and check-in cards are hidden.
- Error (due counts unreadable): the review step says the count could not be loaded. Everything else works.
- Success (all done): the "All done for today." panel. The steps show as done.

**Actions**

- "Start: {title}": opens the app for the current step.
- "Pick a different one": opens the list of other ways to do the same step. Each is a link.
- Any other step row: opens that step's app.
- "Keep exploring Think": opens `/think`.
- "Try again" (history alert): reloads this page.
- "Take the brain check-in" / "See your check-ins": opens `/personal/brain-check-in`.
- Nothing on this page confirms, changes, or deletes anything.

**Data on this page**

- The practice log (read), and the due counts (read). See `data.md`.
