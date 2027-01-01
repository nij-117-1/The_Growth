# Weekly Review: flow

## Pages and order

1. **Open the page** at `/personal/review` (or with `?week=last` or `?week=this`). Source: `webui/src/app/(authenticated)/personal/review/page.tsx`, rendering `WeeklyReviewForm.tsx`, `WeekRecapPanel.tsx`, and `PastReviews.tsx`.
   - While loading: the skeleton shows.
   - If saved reviews cannot be read: the error screen shows, and nothing is written.
2. **Choose the week** with "This week" or "Last week" (buttons under the header).
3. **Check last week's change** (only when the previous week has a review with a change chosen): mark Done, Partly, or Not yet.
4. **Start from your week** (when the recap has facts): tap a fact to add it to "What went well?".
5. **Answer the three questions**: "What went well?", "What got in the way?", and "One change for next week".
6. **Save review.** The toast confirms. The recap and the earlier-weeks list refresh. Text stays on screen.
7. **Earlier weeks** (right column, below the recap): open a week to read it, or delete it with two taps.

## Page spec: weekly-review

### Identity

- **Route:** `/personal/review`
- **Source:** `webui/src/app/(authenticated)/personal/review/page.tsx` (server page), with client components `WeeklyReviewForm.tsx` and `PastReviews.tsx`.
- **Route groups and folders:** `(authenticated)` and `personal`. Not in the URL.
- **Page title:** "Weekly Review | My Growth" (metadata). Heading on screen: "Weekly Review".
- **Page description (metadata):** "Look back at your week and pick one change for the next."

### Purpose

Help the person look back at a week, see what happened, and choose one change for the next week.

### Layout regions

1. Header with icon, title, description, and "My Growth" button.
2. Week choice (two buttons).
3. Left column (wider): the review form.
4. Right column: "What happened this week" recap, then "Earlier weeks".

### On-screen text

**Header**

- Title: "Weekly Review"
- Description: "Week of {day month year}. Private to your account, shared across all your skills, and not sent to any AI model."
- Button: "My Growth"

**Week choice**

- Group label (screen reader): "Week to review"
- Buttons: "This week {date}" and "Last week {date}". The open one is marked as the current page.

**Last week's change (when a previous review has a change)**

- Legend: "Did you do last week's change?"
- Line: "Week of {day month year}, you chose: “{change}”"
- Choices: "Done", "Partly", "Not yet"

**"Start from your week" (when there are facts)**

- Heading: "Start from your week"
- Help line: "Tap a fact to add it to “What went well?”, then edit it as you like."
- Fact buttons (examples of the wording):
  - "Finished {n} session(s) on My Path on {n} day(s)."
  - "Practised in Mind Gym on {n} day(s)."
  - "Reached a milestone: {title}."
  - "Finished: {title}."
- Button labels (screen reader): "Add to what went well: {fact}", or "Already added to what went well: {fact}" once added (the button is then disabled).

**Questions**

- "What went well?" with the placeholder "e.g. I practised speaking three times"
- "What got in the way?" with the placeholder "e.g. Late meetings pushed study to midnight"
- "One change for next week" with the placeholder "e.g. Study for 20 minutes before work"

**Save line**

- Button: "Save review" (new), "Update review" (saved), or "Saving…" while saving.
- Status: "Unsaved changes." (changed since last save), "Saved." (saved and unchanged), or "Not saved yet." (never saved).
- Toast: "Weekly review saved."
- Toast (length): "That would go over the length limit. Shorten what you wrote first."
- Error line: "Answer at least one question.", "Only this week and last week can be edited. Reload the page.", "Could not save. Your text is still here, so try again.", or "Could not reach the server. Your text is still here, so try again."

**"What happened this week" panel**

- Heading: "What happened this week"
- "My Path" (link): "Sessions finished this week: {n} (on {d} day(s))." and, when there is an active path, "Checkpoints ticked so far: {done} of {total} for “{goal}”."
- "Mind Gym" (link): "Days practised: {n} of 7"
- "Milestones achieved" (link): a list, or "None this week."
- "Goals and promises completed" (link): a list, or "None this week."
- Any failed source: "Could not load".

**"Earlier weeks" section**

- Heading: "Earlier weeks"
- Count: "Reviewed {n} of the last 8 weeks"
- Empty list: "Your earlier reviews will appear here once you save one." and an example card titled "Example, not your data" with the labels "Went well", "Got in the way", "Change" and the example answers.
- Each week: summary "Week of {day month year}"; inside, the labels "Went well", "Got in the way", "Change", and "Last week's change" (with "Done", "Partly", or "Not yet"). Labels appear only when the answer is filled in.
- Delete: "Delete"; armed as "Tap again to delete week of {day month year}".

**Source of these strings:** `page.tsx`, `WeeklyReviewForm.tsx`, `WeekRecapPanel.tsx`, `PastReviews.tsx`, `loading.tsx` ("Loading your weekly review…"), `error.tsx` ("Your weekly reviews could not be read." and "Nothing was changed. Try again in a moment.", with the default button "Try again"), and `reviews.ts` (the choice labels).

### States

- **Empty (no review for the week):** the form is blank with the "Save review" button and "Not saved yet.".
- **Loading:** "Loading your weekly review…" with skeletons. Nothing is written.
- **Error (saved reviews cannot be read):** the error screen. It says nothing was changed. The form is not shown, so a damaged file is not overwritten.
- **Error (save):** the error line under the form. The text stays on screen.
- **Success:** the toast "Weekly review saved.", the status "Saved.", and the recap and earlier list refresh.

### Actions

- **This week / Last week:** opens that week. No save; unsaved text for the current week is lost when the person changes the week (the form is keyed by week).
- **Change-check choices:** mark last week's change. Saved with the review.
- **Fact buttons:** add a fact line to "What went well?" (no duplicates; not when the text would go over the limit).
- **Save review / Update review:** saves the week. Not confirmed.
- **My Growth:** goes to `/growth`.
- **Delete (two taps) on an earlier review:** removes that week's review.

### Data on this page

See `data.md`.
