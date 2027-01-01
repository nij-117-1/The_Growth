# Visual Feedback: requirements

Status key: **Built** (the code does it), **Partial** (some of it is done), **Not built** (asked for but missing), **Unknown** (could not be confirmed by reading the code).

## Functional

- **VISUAL-FEEDBACK-FR-01: One photo, one critique.** Status: Built.
  - Acceptance: "Get feedback" with a photo and a skill name returns one critique with observations, a rating for each criterion of the chosen kind, strengths, two fixes, a drill, and a note of what a photo cannot show.
  - Source: `webui/src/features/practice/visual-feedback/actions.ts` (`generateFeedbackAction`); `webui/src/features/practice/visual-feedback/lib/schema.ts`; `webui/src/features/practice/visual-feedback/lib/normalize.ts` (`entryFromModel`).

- **VISUAL-FEEDBACK-FR-02: Three kinds of photo.** Status: Built.
  - Acceptance: the kind of photo offers "Drawing or art", "Stance or posture" and "Other work", each with its own criteria listed in the "Rated on" line.
  - Source: `webui/src/features/practice/visual-feedback/lib/rubrics.ts` (`RUBRIC_CHOICES`); `webui/src/features/practice/visual-feedback/components/VisualFeedbackPage.tsx`.

- **VISUAL-FEEDBACK-FR-03: Photo type and size checks.** Status: Built.
  - Acceptance: a file that is not JPEG, PNG or WEBP, is empty, is over 5 MB, or whose first bytes do not match its claimed type, is refused before the AI call.
  - Source: `webui/src/features/practice/visual-feedback/lib/image-check.ts` (`checkImageMeta`, `checkImageBytes`); `webui/src/features/practice/visual-feedback/actions.ts`.

- **VISUAL-FEEDBACK-FR-04: The photo is not stored.** Status: Built.
  - Acceptance: after a critique, no photo is kept; only the text, and a thumbnail if the person ticked "Keep a tiny thumbnail".
  - Source: `webui/src/features/practice/visual-feedback/actions.ts` (header comment; no write of the photo); `webui/src/features/practice/visual-feedback/lib/store.ts`.

- **VISUAL-FEEDBACK-FR-05: Optional thumbnail.** Status: Built.
  - Acceptance: with the tick, a small JPEG (at most 9000 characters as text) is saved with the critique and shown in its header; without it, nothing is saved.
  - Source: `webui/src/features/practice/visual-feedback/lib/thumbnail.ts`; `webui/src/features/practice/visual-feedback/lib/normalize.ts`; `webui/src/features/practice/visual-feedback/lib/validate.ts` (`isSafeThumbnail`).

- **VISUAL-FEEDBACK-FR-06: Save per subject.** Status: Built.
  - Acceptance: with an active subject, the critique is saved and appears in the history of that subject only; without one, the result says "Not saved: choose a master subject on the Learn page to keep critiques and compare sessions.".
  - Source: `webui/src/features/practice/visual-feedback/actions.ts`; `webui/src/features/practice/visual-feedback/lib/store.ts`.

- **VISUAL-FEEDBACK-FR-07: Cap of 200 per subject.** Status: Built.
  - Acceptance: a 201st critique for one subject drops the oldest of that subject; other subjects are unchanged.
  - Source: `webui/src/features/practice/visual-feedback/lib/store.ts` (`addEntry`); `webui/src/features/practice/visual-feedback/types.ts` (`MAX_ENTRIES`).

- **VISUAL-FEEDBACK-FR-08: Retake checks last time's fixes.** Status: Built.
  - Acceptance: when a skill name (letters and spacing ignored) and kind match an earlier critique, the hint "You have done this before: the new critique checks last time's fixes." shows, the earlier fixes are listed, and the new critique includes "since last" text on whether each fix shows.
  - Source: `webui/src/features/practice/visual-feedback/lib/stats.ts` (`previousAttempt`); `webui/src/features/practice/visual-feedback/actions.ts`; `webui/src/features/practice/visual-feedback/lib/prompt.ts`.

- **VISUAL-FEEDBACK-FR-09: Practise-again cards.** Status: Built.
  - Acceptance: each skill shows its latest average ("N.N/5" or "Not rated") and a change line ("first attempt", "up N.N since last time", "down N.N since last time", "same as last time"); "Retake" fills the skill and kind.
  - Source: `webui/src/features/practice/visual-feedback/components/SkillLoop.tsx`; `webui/src/features/practice/visual-feedback/lib/loop.ts`.

- **VISUAL-FEEDBACK-FR-10: Ratings over time.** Status: Built.
  - Acceptance: "Ratings over time" shows the ratings for one skill, oldest to newest, with the note "Oldest to newest, 1 to 5. AI ratings from photos vary, so read the direction, not single points."; a skill picker shows when there is more than one skill.
  - Source: `webui/src/features/practice/visual-feedback/components/TrendPanel.tsx`; `webui/src/features/practice/visual-feedback/lib/stats.ts`.

- **VISUAL-FEEDBACK-FR-11: History with delete.** Status: Built.
  - Acceptance: "Past critiques (N)" lists saved critiques, newest first; each opens; delete takes two taps ("Tap again to delete") and removes it.
  - Source: `webui/src/features/practice/visual-feedback/components/FeedbackHistory.tsx`; `webui/src/features/practice/visual-feedback/actions.ts` (`deleteFeedbackAction`).

- **VISUAL-FEEDBACK-FR-12: Regenerate the newest critique.** Status: Built.
  - Acceptance: the result of the latest run has a regenerate action that repeats the same request; older critiques opened later do not offer it.
  - Source: `webui/src/features/practice/visual-feedback/components/VisualFeedbackPage.tsx` (`onRegenerate` when `fresh`).

- **VISUAL-FEEDBACK-FR-13: Copy or download.** Status: Built.
  - Acceptance: the result's toolbar copies the critique as text or downloads it as Markdown.
  - Source: `webui/src/features/practice/visual-feedback/components/FeedbackResult.tsx`; `webui/src/features/practice/visual-feedback/lib/to-markdown.ts`.

- **VISUAL-FEEDBACK-FR-14: Next step after a saved critique.** Status: Built.
  - Acceptance: a saved critique shows "Your next step" with "Do the drill: <drill>" and the instruction to retake the photo under the same name; an unsaved one does not show it.
  - Source: `webui/src/features/practice/visual-feedback/components/FeedbackResult.tsx`.

- **VISUAL-FEEDBACK-FR-15: Stance safety limits.** Status: Built.
  - Acceptance: for "Stance or posture", the screen and the critique say a photo cannot judge movement or power, that it is not a medical check, and (in the limits) to stop if it hurts; the AI is told not to claim safety or to suggest partner work.
  - Source: `webui/src/features/practice/visual-feedback/lib/rubrics.ts` (`limits`); `webui/src/features/practice/visual-feedback/lib/prompt.ts` (`PHYSICAL_RULES`).

- **VISUAL-FEEDBACK-FR-16: Sign-in required.** Status: Built.
  - Acceptance: opening `/create/visual-feedback` while signed out sends the person to `/login`; the server actions check the sign-in too.
  - Source: `webui/src/app/(authenticated)/create/visual-feedback/page.tsx`; `webui/src/features/practice/visual-feedback/actions.ts`.

- **VISUAL-FEEDBACK-FR-17: Empty-rating check.** Status: Built.
  - Acceptance: a critique with no rated criterion is refused with "The model did not rate any criteria. Try again, or use a clearer photo.".
  - Source: `webui/src/features/practice/visual-feedback/actions.ts`.

- **VISUAL-FEEDBACK-FR-18: Delete errors are shown.** Status: Built.
  - Acceptance: a failed delete shows its message as an alert in the history.
  - Source: `webui/src/features/practice/visual-feedback/components/FeedbackHistory.tsx` (`error`); `webui/src/features/practice/visual-feedback/components/VisualFeedbackPage.tsx` (`historyError`).

## Non-functional

- **VISUAL-FEEDBACK-NFR-01: AI labels and disclosure.** Status: Built.
  - Acceptance: the result shows "AI-generated feedback", the footer says it is an opinion from one photo, and the note under "Get feedback" says what goes to the model.
  - Source: `webui/src/features/practice/visual-feedback/components/FeedbackResult.tsx`; `webui/src/features/practice/visual-feedback/components/VisualFeedbackPage.tsx`.

- **VISUAL-FEEDBACK-NFR-02: Keep input on failure.** Status: Built.
  - Acceptance: a failed request keeps the photo, skill name and question on screen; only success clears the photo and question.
  - Source: `webui/src/features/practice/visual-feedback/components/VisualFeedbackPage.tsx` (`onSuccess`).

- **VISUAL-FEEDBACK-NFR-03: Accessibility.** Status: Built.
  - Acceptance: the kind-of-photo control and the history controls are labelled and keyboard-reachable; the busy line has the status role; errors have the alert role; the thumbnail has alt text ("Small thumbnail of the photo you kept").
  - Source: `webui/src/features/practice/visual-feedback/components/VisualFeedbackPage.tsx`; `webui/src/features/practice/visual-feedback/components/FeedbackResult.tsx`; `webui/src/features/practice/visual-feedback/components/FeedbackHistory.tsx`.

- **VISUAL-FEEDBACK-NFR-04: Personal content retention.** Status: Partial.
  - Acceptance: critiques are kept until deleted or until the 200-per-subject cap drops them; no retention period is set. The photo is not kept. The AI provider's own retention of a sent photo is outside this code and was not checked.
  - Source: `webui/src/features/practice/visual-feedback/lib/store.ts`; `webui/src/features/practice/visual-feedback/actions.ts`.

- **VISUAL-FEEDBACK-NFR-05: Language.** Status: Unknown.
  - Acceptance: all on-screen text is English; no translation layer was found in the files read. The language the AI writes in was not checked.
  - Source: `webui/src/features/practice/visual-feedback/components/VisualFeedbackPage.tsx`.
