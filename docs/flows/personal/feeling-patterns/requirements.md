# Feeling patterns: requirements

## Functional

- **PATTERNS-FR-01 (Built).** The page opens with one lead line: the strongest skill (at least 3 tries and at least one "better"), else progress toward patterns, else a ready message.
  - Acceptance: with one skill tried 4 times and better 3 times, the lead reads "Your strongest help so far: …, better 3 of 4 times.". With 4 check-ins and no skill that qualifies, it reads "Patterns start at 10 check-ins. You have 4. 6 more to go.".
  - Source: `webui/src/features/gym/feel/lib/patterns-view.ts` (leadFor); `Patterns.tsx` (LeadLine).
- **PATTERNS-FR-02 (Built).** Each skill shows how many times it was tried and how many times it helped, ranked by the share that helped, then by how often it was tried.
  - Acceptance: two skills with different better counts are listed with the higher share first.
  - Source: `calm.ts` (whatHelps).
- **PATTERNS-FR-03 (Built).** Patterns are shown only when there are at least 10 check-ins. Below that, a progress bar shows the count.
  - Acceptance: with 9 check-ins, the text "Check in 1 more time to see them." appears. With 10, the patterns card shows counts.
  - Source: `calm.ts` (PATTERN_MINIMUM, patterns); `Patterns.tsx`.
- **PATTERNS-FR-04 (Built).** The patterns card shows the three most common feelings, the three most common needs, the most common family and its most common weekday (when it appears more than once), and the average strength over the last four weeks against the four weeks before.
  - Acceptance: with 10 check-ins, the card lists the feelings and needs with their counts, and the strength line reads "Average strength, last 4 weeks: {x} of 5 (the 4 weeks before: {y})." when both windows have check-ins.
  - Source: `calm.ts` (patterns); `patterns-view.ts` (strengthChange); `Patterns.tsx`.
- **PATTERNS-FR-05 (Built).** A weekly note can be written and saved. The ten newest notes are listed, each with a two-tap delete.
  - Acceptance: save "I go quiet when I am worried." The note appears at the top with today's date. Delete it with two taps; it disappears and "Deleted." shows.
  - Source: `Patterns.tsx`; `actions/inner.ts` (saveNoteAction, deleteInnerAction).
- **PATTERNS-FR-06 (Built).** A monthly self-rating of five statements on a five-step scale. Saving again in the same month replaces the rating, and the first rating is shown alongside the latest.
  - Acceptance: answer all five and save. The summary lists the five statements with their labels. Save again the same month; only the new rating is kept.
  - Source: `Patterns.tsx`; `actions/inner.ts` (saveRatingAction); `calm.ts` (RATING_ITEMS, RATING_LABELS).
- **PATTERNS-FR-07 (Built).** The rating cannot be saved until all five statements are answered.
  - Acceptance: answer four. "Save rating" is disabled and "Answer all five to save." shows.
  - Source: `Patterns.tsx`.
- **PATTERNS-FR-08 (Built).** All calm moments, all ratings, and single notes can be deleted, each with two taps that name the object.
  - Acceptance: press "Delete" under "Monthly self-rating" once. The label reads "Tap again to delete all ratings". Press again; the ratings are removed.
  - Source: `Patterns.tsx` (Remove); `actions/inner.ts` (deleteInnerAction).
- **PATTERNS-FR-09 (Built).** Each skill with ratings shows the usual strength before and after it.
  - Acceptance: with moments that have both strengths for "Slow breathing", the line "Strength usually goes from {a} to {b}." appears under it.
  - Source: `calm.ts` (whatHelps); `Patterns.tsx`.
- **PATTERNS-FR-10 (Built).** A safety note appears when a note suggests danger.
  - Acceptance: type a phrase from `safety.ts` into the note. The safety note appears above Save.
  - Source: `Patterns.tsx`; `lib/safety.ts`.
- **PATTERNS-FR-11 (Built).** The page makes no AI model call.
  - Acceptance: loading, saving, and deleting make no request to an AI service.
  - Source: `webui/src/features/gym/feel/lib/calm.ts` (file comment: counted on the server, no AI); `Patterns.tsx` (file comment).

## Non-functional

- **PATTERNS-NF-01 Accessibility (Built).** Bars have labels and value text; rating answers are radio controls; the status line is a status region; errors are alerts.
  - Source: `Patterns.tsx` (Meter, status, error).
- **PATTERNS-NF-02 Reduced motion (Built).** The bar animation and the disclosure arrow are switched off when reduced motion is set.
  - Source: `Patterns.tsx` (motion-safe and motion-reduce classes).
- **PATTERNS-NF-03 Privacy (Built).** Notes and ratings are saved to the person's account and are labelled as not sent to any AI.
  - Source: `Patterns.tsx` (footer line).
