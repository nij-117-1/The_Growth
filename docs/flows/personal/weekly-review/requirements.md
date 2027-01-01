# Weekly Review: requirements

## Functional

- **REVIEW-FR-01 (Built).** The page opens this week, or last week on a Monday. "This week" and "Last week" buttons switch between them.
  - Acceptance: on a Monday with no query, the page shows the previous week's date in the header. With `?week=this`, it shows this week's Monday.
  - Source: `webui/src/app/(authenticated)/personal/review/page.tsx` (choice and default); `page.tsx` (nav buttons).
- **REVIEW-FR-02 (Built).** A review can be saved only for this week or last week. Other weeks are refused.
  - Acceptance: a save for a week two weeks back is refused with "Only this week and last week can be edited. Reload the page.".
  - Source: `webui/src/features/growth/actions.ts` (saveWeeklyReviewAction).
- **REVIEW-FR-03 (Built).** A review needs at least one of the three answers. The text limit is 2000 characters per answer.
  - Acceptance: save with all three empty; the reply is "Answer at least one question.". Over-limit text is refused.
  - Source: `actions.ts` (saveSchema); `lib/reviews.ts` (REVIEW_TEXT_MAX).
- **REVIEW-FR-04 (Built).** Last week's change is shown, with a Done, Partly, or Not yet answer to record.
  - Acceptance: with a review for last week that names a change, the legend "Did you do last week's change?" shows the change and the three choices.
  - Source: `page.tsx` (previousReview, lastChange); `WeeklyReviewForm.tsx`.
- **REVIEW-FR-05 (Built).** Facts from the week can be added to "What went well?" with one tap, without duplicates and not past the length limit.
  - Acceptance: tap a fact. Its text is added on a new line, and its button reads "Already added to what went well: …" and is disabled.
  - Source: `webui/src/features/growth/lib/highlights.ts` (weekHighlights, appendLine); `WeeklyReviewForm.tsx`.
- **REVIEW-FR-06 (Built).** The recap shows, read-only, the week's sessions on My Path, days practised in Mind Gym, milestones achieved, and promises completed. A failed source shows "Could not load".
  - Acceptance: with a completed promise dated in the week, "Goals and promises completed" lists it. With a source failing, that section shows "Could not load".
  - Source: `webui/src/features/growth/lib/recap.ts` (loadWeekRecap); `WeekRecapPanel.tsx`.
- **REVIEW-FR-07 (Built).** Earlier reviews are listed, excluding the week on screen, with a count of reviewed weeks out of the last eight.
  - Acceptance: with reviews for three of the last eight weeks, the line reads "Reviewed 3 of the last 8 weeks".
  - Source: `page.tsx` (reviewedWeeksCount); `PastReviews.tsx`.
- **REVIEW-FR-08 (Built).** An earlier review can be deleted with two taps that name the week.
  - Acceptance: press "Delete"; the label reads "Tap again to delete week of {date}". Press again; the review is removed.
  - Source: `PastReviews.tsx`; `actions.ts` (deleteWeeklyReviewAction).
- **REVIEW-FR-09 (Built).** A damaged saved file stops the page at an error screen, so an empty form cannot overwrite it.
  - Acceptance: with a damaged review file, the page shows "Your weekly reviews could not be read." and "Nothing was changed. Try again in a moment." with "Try again".
  - Source: `webui/src/app/(authenticated)/personal/review/error.tsx`; `webui/src/features/growth/lib/data.ts` (loadReviews); `webui/src/features/user-data/lib/user-data-store.ts` (damaged file throws).
- **REVIEW-FR-10 (Built).** The save status shows whether changes are unsaved, saved, or not saved yet.
  - Acceptance: type in a field; "Unsaved changes." shows. Save; "Saved." shows.
  - Source: `WeeklyReviewForm.tsx`.
- **REVIEW-FR-11 (Built).** A review due on Friday to Sunday (this week), or on Monday (last week, then this week), is shown as due on Today.
  - Acceptance: with no review for the current week on a Saturday, Today's "Weekly review" item reads "Due now.".
  - Source: `webui/src/features/growth/lib/reviews.ts` (isReviewDue); `webui/src/features/today/lib/today.ts`.
- **REVIEW-FR-12 (Built).** The page makes no AI model call.
  - Acceptance: loading, saving, and deleting make no request to an AI service.
  - Source: `webui/src/features/growth/actions.ts`; the page's visible line "not sent to any AI model".

## Non-functional

- **REVIEW-NF-01 Accessibility (Built).** The week choice is a labelled navigation group with the current page marked; the status line is a status region; the error is an alert region; fact buttons have labels.
  - Source: `page.tsx`; `WeeklyReviewForm.tsx`.
- **REVIEW-NF-02 Retention (Built).** The list keeps 260 reviews.
  - Source: `lib/reviews.ts` (REVIEW_LIMIT).
- **REVIEW-NF-03 Privacy (Built).** The review is private to the account and is labelled as not sent to any AI model.
  - Source: `page.tsx` (description).
