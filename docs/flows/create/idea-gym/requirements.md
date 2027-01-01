# Idea Gym: requirements

Status key: **Built** (the code does it), **Partial** (some of it is done), **Not built** (asked for but missing), **Unknown** (could not be confirmed by reading the code).

## Functional

- **IDEA-GYM-FR-01: Open question per round.** Status: Built.
  - Acceptance: the question box starts with a starter question; the person can edit it freely; "Another question" moves to the next starter.
  - Source: `webui/src/features/gym/create/components/IdeaGym.tsx`; `webui/src/features/gym/create/exercises.ts` (starters).

- **IDEA-GYM-FR-02: New question from AI.** Status: Built.
  - Acceptance: "New question with AI" replaces the question with one AI-written question, marks it "Written by AI. Edit it if you like.", and "Put my last question back" restores the previous one. On failure, the current question is kept and a retry is offered.
  - Source: `webui/src/features/gym/create/actions.ts` (`newQuestionAction`); `webui/src/features/gym/create/components/IdeaGym.tsx`.

- **IDEA-GYM-FR-03: Optional timer.** Status: Built.
  - Acceptance: the timer choices are "1 min", "3 min", "5 min" and "No timer", with 3 minutes as the default. With a timer, the list shows a countdown and "Time is up. Add more if you like, or pick your best." at zero.
  - Source: `webui/src/features/gym/create/lib/ideas.ts` (`TIMER_MINUTES`); `webui/src/features/gym/create/components/IdeaGym.tsx`.

- **IDEA-GYM-FR-04: List ideas.** Status: Built.
  - Acceptance: pressing Enter or "Add" adds an idea at the top; blank and repeated ideas (ignoring case) are not added; the count updates; up to 100 ideas and 200 characters each.
  - Source: `webui/src/features/gym/create/lib/ideas.ts` (`addIdea`, `MAX_IDEAS`, `MAX_IDEA_LENGTH`).

- **IDEA-GYM-FR-05: Remove an idea with undo.** Status: Built.
  - Acceptance: each idea has a remove button named for the idea; after removal, "Removed “…”." and "Undo" appear, and Undo restores it.
  - Source: `webui/src/features/gym/create/components/IdeaGym.tsx`.

- **IDEA-GYM-FR-06: Pick the best and improve it.** Status: Built.
  - Acceptance: "Pick my best" needs at least one idea; on the pick step, one idea must be chosen before saving; "Make it better (optional)" accepts up to 8000 characters.
  - Source: `webui/src/features/gym/create/components/IdeaGym.tsx`.

- **IDEA-GYM-FR-07: Save a round without AI.** Status: Built.
  - Acceptance: "Save only" stores the round as one saved work record with the text "Best idea: …", "All ideas (N):" and the list; "Saved to your work." shows; no AI call is made.
  - Source: `webui/src/features/gym/create/components/SavePanel.tsx`; `webui/src/features/gym/actions.ts` (`saveAttemptAction`); `webui/src/features/gym/create/lib/ideas.ts` (`formatRound`).

- **IDEA-GYM-FR-08: Save a round with AI feedback.** Status: Built.
  - Acceptance: "Get AI feedback" stores the round with four feedback parts ("What worked", "Improve", "Try next", "Example"), labelled "AI feedback" and "can be wrong". On failure nothing is saved and the text is kept.
  - Source: `webui/src/features/gym/actions.ts` (`coachAction`); `webui/src/features/gym/create/components/SavePanel.tsx`.

- **IDEA-GYM-FR-09: Re-saving updates the same record.** Status: Built.
  - Acceptance: saving again after a change updates the same saved round (same id), and does not create a copy.
  - Source: `webui/src/features/gym/create/components/useSaveAttempt.ts`; `webui/src/features/gym/actions.ts` (`persist`).

- **IDEA-GYM-FR-10: Past rounds panel.** Status: Built.
  - Acceptance: the last five saved rounds show with question, idea count, best idea, and date; "Use this question again" fills the question box only; an empty history offers "Use an example question".
  - Source: `webui/src/features/gym/create/lib/history.ts` (`summarizeRounds`); `webui/src/features/gym/create/components/RoundHistory.tsx`.

- **IDEA-GYM-FR-11: History failure does not block play.** Status: Built.
  - Acceptance: if the saved rounds cannot be read, the panel says "Could not load your past rounds. You can still start a new round." and the round works.
  - Source: `webui/src/app/(authenticated)/create/idea-gym/page.tsx`; `webui/src/features/gym/create/components/RoundHistory.tsx`.

- **IDEA-GYM-FR-12: Add the chosen idea to the Try list.** Status: Built.
  - Acceptance: "Add to Try it this week" adds the chosen idea to the Creative Exercises list and shows "Added to Try it this week".
  - Source: `webui/src/features/gym/create/actions.ts` (`addTryAction`); `webui/src/features/gym/create/components/IdeaGym.tsx`.

- **IDEA-GYM-FR-13: Progress record on save.** Status: Built.
  - Acceptance: a successful save from this screen records one progress result for Idea Gym with the idea count and the "different kinds" count (0 when blank).
  - Source: `webui/src/features/gym/create/actions.ts` (`noteCreateSaveAction`).

- **IDEA-GYM-FR-14: Start a new round safely.** Status: Built.
  - Acceptance: on an unsaved round, the first tap on "Start a new round" asks "Tap again to clear this round"; a saved round clears at once; the next round starts on the next starter question.
  - Source: `webui/src/features/gym/create/components/IdeaGym.tsx`.

- **IDEA-GYM-FR-15: Sign-in required.** Status: Built.
  - Acceptance: opening `/create/idea-gym` while signed out sends the person to `/login`.
  - Source: `webui/src/app/(authenticated)/create/idea-gym/page.tsx`; `webui/src/features/identity/lib/auth-guard.ts`.

- **IDEA-GYM-FR-16: Draft survives reloads.** Status: Built.
  - Acceptance: the round in progress (question, timer, ideas, chosen idea, improved text) is still there after a page reload in the same browser.
  - Source: `webui/src/features/gym/components/useStoredText.ts`; `webui/src/features/gym/create/lib/ideas.ts` (`parseRound`).

- **IDEA-GYM-FR-17: Timer keeps running across reloads.** Status: Partial.
  - Acceptance: the end time is stored, so a reload shows the time still left. The countdown display starts only after the first render in the browser, so the very first frame may show no timer. Not measured.
  - Source: `webui/src/features/gym/create/components/IdeaGym.tsx` (`now` state and the `endsAt` check).

## Non-functional

- **IDEA-GYM-NFR-01: Accessibility.** Status: Built.
  - Acceptance: the timer has a label and the timer role; errors use the alert role; the remove buttons are named; the reduced-motion setting stops the save spinner.
  - Source: `webui/src/features/gym/create/components/IdeaGym.tsx`; `webui/src/features/gym/create/components/SavePanel.tsx`.

- **IDEA-GYM-NFR-02: AI disclosure.** Status: Built.
  - Acceptance: the screen says which text goes to the model ("“New question with AI” sends your current question to your AI model." and "“Get AI feedback” sends your task and ideas to your AI model.") and labels AI output.
  - Source: `webui/src/features/gym/create/components/IdeaGym.tsx`; `webui/src/features/gym/create/components/SavePanel.tsx`.

- **IDEA-GYM-NFR-03: Keep input on failure.** Status: Built.
  - Acceptance: a failed question, save or add keeps the person's text on screen.
  - Source: `webui/src/features/gym/create/components/IdeaGym.tsx`; `webui/src/features/gym/create/components/useSaveAttempt.ts`.

- **IDEA-GYM-NFR-04: Retention.** Status: Partial.
  - Acceptance: saved rounds are kept with the shared attempt cap of 500 across all exercises; the draft in the browser has no limit of its own and is cleared only by "Start a new round". No retention period is set for the person's stored text.
  - Source: `webui/src/features/gym/lib/attempts.ts` (`LIMITS.attempts`); `webui/src/features/gym/create/lib/store.ts`.

- **IDEA-GYM-NFR-05: Language.** Status: Unknown.
  - Acceptance: all on-screen text is English; no translation layer was found in the files read.
  - Source: `webui/src/features/gym/create/components/IdeaGym.tsx`.
