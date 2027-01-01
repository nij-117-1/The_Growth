# Requirements: shared gym exercise engine

Each requirement has an ID (`GYMX-FR-NN` for functional, `GYMX-NF-NN` for non-functional), a status, a one-line acceptance check, and its source. Status meanings:

- **Built**: the code does this, and the source was read.
- **Partial**: the code does part of it, or the rule is only stated in a comment.
- **Not built**: asked for in the catalogue or brief, and not in the code. None found for this engine.
- **Unknown**: the code exists but was not read in enough detail to confirm.

Acceptance checks were made by reading the code. No page was run in a browser, and no model call was made.

## Functional requirements

- **GYMX-FR-01** (Built): Every exercise id in the registry opens its own screen at `/gym/x/<id>`, and an unknown id shows the not-found page.
  - Acceptance: open `/gym/x/think-argument` and see "Argument Checker"; open `/gym/x/no-such-id` and get not-found.
  - Source: `webui/src/app/(authenticated)/gym/x/[id]/page.tsx`, `webui/src/features/gym/catalog.ts`.

- **GYMX-FR-02** (Built): Each exercise has a title, a one-line blurb, a minutes estimate, an input type, and at least one starter task, so it works with no AI.
  - Acceptance: every entry in the registry has those fields, and "Another task" steps through the starters.
  - Source: `webui/src/features/gym/types.ts`, the four exercise lists named in [README.md](README.md).

- **GYMX-FR-03** (Partial): Each exercise has at least five starter tasks. The rule is written in a comment. The code has no check for it. The lists read have five or more items each.
  - Acceptance: a test that counts starters for every registry entry would pass. No such test was found.
  - Source: `webui/src/features/gym/types.ts` (comment on `starters`).

- **GYMX-FR-04** (Built): "Save only" stores the attempt and makes no model call.
  - Acceptance: with the network blocked from the model, Save only still saves and shows "Saved.".
  - Source: `webui/src/features/gym/actions.ts` (`saveAttemptAction`).

- **GYMX-FR-05** (Built): "Get AI feedback" sends the task, field and attempt to the model, and stores the returned feedback with the attempt.
  - Acceptance: after a successful call, the feedback card shows "AI feedback" with "(can be wrong)" and the attempt list shows the feedback.
  - Source: `webui/src/features/gym/actions.ts` (`coachAction`), `webui/src/features/gym/components/ExerciseRunner.tsx`.

- **GYMX-FR-06** (Built): When the model call fails, nothing is saved, the typed text stays in the box, and the message is shown in an alert.
  - Acceptance: make the model call fail; the attempt box still holds the text and an alert appears.
  - Source: `webui/src/features/gym/actions.ts`, `webui/src/features/ai/lib/structured.ts`, `webui/src/features/gym/components/ExerciseRunner.tsx`.

- **GYMX-FR-07** (Built): A photo is used only by exercises whose input is `photo` or `either`; it is sent only when feedback is requested; it is not stored.
  - Acceptance: a text-only exercise ignores a posted photo; a saved attempt from a photo has the response `(photo)` and no image data.
  - Source: `webui/src/features/gym/actions.ts` (`coachAction`, `persist`).

- **GYMX-FR-08** (Built): A photo must be JPEG, PNG or WebP and at most 5 MB, checked in the browser and again on the server.
  - Acceptance: a GIF or a 6 MB JPEG is refused with a message and not sent.
  - Source: `webui/src/features/practice/visual-feedback/lib/image-check.ts`, `webui/src/features/gym/components/ExerciseRunner.tsx`, `webui/src/features/gym/actions.ts`.

- **GYMX-FR-09** (Built): The owner of every saved attempt comes from the signed-in session. The browser cannot choose another owner.
  - Acceptance: the save and delete actions read the owner from `validateIdentity()` only.
  - Source: `webui/src/features/gym/actions.ts`.

- **GYMX-FR-10** (Built): The AI instructions for an exercise are taken on the server from the exercise id. The browser sends only the id and the person's text.
  - Acceptance: the browser payload has no instructions field; the server looks them up with `findExercise`.
  - Source: `webui/src/features/gym/actions.ts`, `webui/src/features/gym/types.ts`.

- **GYMX-FR-11** (Built): A save for an unknown exercise id fails with "Unknown exercise.".
  - Acceptance: a save with `exerciseId` set to an unknown value returns that message.
  - Source: `webui/src/features/gym/actions.ts` (`persist`).

- **GYMX-FR-12** (Built): Editing and re-saving an attempt keeps its id and first-save time, and updates its last-save time.
  - Acceptance: save, change text, save again; the id and createdAt are the same, and updatedAt is later.
  - Source: `webui/src/features/gym/actions.ts` (`persist`).

- **GYMX-FR-13** (Built): Each attempt adds one activity entry on its first save. Re-saving does not count it again. Deleting the attempt removes the entry.
  - Acceptance: save twice; the activity log has one entry for the attempt; delete; the entry is gone.
  - Source: `webui/src/features/gym/actions.ts` (`persist`, `deleteAttemptAction`).

- **GYMX-FR-14** (Built): The exercise screen lists up to 20 saved attempts for the current exercise, with Delete on each.
  - Acceptance: with 25 attempts on one exercise, the list shows 20.
  - Source: `webui/src/features/gym/actions.ts` (`listAttemptsAction`), `webui/src/features/gym/components/AttemptHistory.tsx`.

- **GYMX-FR-15** (Built): Deleting an attempt needs two taps. The second tap's label names the day.
  - Acceptance: the first tap shows "Tap again to delete {day}"; nothing is deleted until the second tap.
  - Source: `webui/src/features/gym/components/AttemptHistory.tsx`.

- **GYMX-FR-16** (Built): "Clear attempt" empties the typed text only after a second tap, and does not delete saved attempts.
  - Acceptance: first tap shows "Tap again to clear"; second tap empties the box; the past-attempts list is unchanged.
  - Source: `webui/src/features/gym/components/ExerciseRunner.tsx`.

- **GYMX-FR-17** (Built): When the task changes and typed text exists, the text is kept and a note says it was written for the previous task.
  - Acceptance: type, press "Another task"; the text stays, and "This attempt was written for the previous task. Send it only if it fits this one." appears.
  - Source: `webui/src/features/gym/components/ExerciseRunner.tsx`.

- **GYMX-FR-18** (Built): When the last feedback for the same task has a next step, the screen shows it as "Last time on this task, try:".
  - Acceptance: save feedback on a task; return to the same task; the focus note shows its next step.
  - Source: `webui/src/features/gym/lib/progress.ts` (`focusForTask`), `webui/src/features/gym/components/ExerciseRunner.tsx`.

- **GYMX-FR-19** (Built): Private exercises say so before anything is sent, and put "Save only" first.
  - Acceptance: open an exercise with `private` set; the text "This can be personal." appears and "Save only" has the primary style.
  - Source: `webui/src/features/gym/components/ExerciseRunner.tsx`, `webui/src/features/gym/feel/exercises.ts`, `webui/src/features/gym/create/exercises.ts`.

- **GYMX-FR-20** (Built): Typed text that matches a danger pattern shows a help note with emergency guidance.
  - Acceptance: type a sentence that matches a pattern; the help note appears with "You matter, and you don't have to handle this alone.".
  - Source: `webui/src/features/gym/feel/lib/safety.ts`, `webui/src/features/gym/feel/components/SafetyNote.tsx`.

- **GYMX-FR-21** (Unknown): The list of danger patterns is complete enough for the feel and create exercises. The patterns were not read, so their coverage is not confirmed.
  - Acceptance: a reviewer lists the patterns and checks them against a set of examples.
  - Source: `webui/src/features/gym/feel/lib/safety.ts`.

- **GYMX-FR-22** (Built): The cooking exercise shows the food-safety rules and a link to the recipe finder. It states that the AI cannot taste food or judge it from a photo.
  - Acceptance: open `/gym/x/studio-making-cooking`; the sentence "The AI cannot taste your food…" and the "Find a recipe" link appear.
  - Source: `webui/src/features/gym/components/ExerciseRunner.tsx`.

- **GYMX-FR-23** (Built): The home-care exercise tells the AI to give no how-to for gas, mains electricity, structural damage or major leaks, and to say to call a professional.
  - Acceptance: the coaching text in the source contains that instruction. The AI's actual output was not run.
  - Source: `webui/src/features/gym/studio/exercises.ts` (`making`, `home`).

- **GYMX-FR-24** (Built): Today picks an exercise using the person's goals, minutes, field and history, and shows the reason in "Picked for".
  - Acceptance: change the goals and save; the pick and the summary text change.
  - Source: `webui/src/app/(authenticated)/gym/page.tsx`, `webui/src/features/gym/journey/lib/pick.ts`, `webui/src/features/gym/journey/components/GoalFinder.tsx`.

- **GYMX-FR-25** (Built): Today's status line counts the days in the current week with an attempt or a practice-log entry.
  - Acceptance: one attempt today gives "You practised on 1 day this week.".
  - Source: `webui/src/app/(authenticated)/gym/page.tsx`, `webui/src/features/gym/journey/lib/progress.ts` (`daysPractised`).

- **GYMX-FR-26** (Built): My progress compares the last four weeks with the four before, using session results from other features. Exercise attempts from this engine are not counted there.
  - Acceptance: with session results only, the cards appear; with only exercise attempts, the empty state appears.
  - Source: `webui/src/app/(authenticated)/gym/progress/page.tsx`, `webui/src/features/gym/progress/lib/results.ts`.

- **GYMX-FR-27** (Built): "Delete progress history" removes all session results after two taps.
  - Acceptance: press once; "Tap again to delete all progress history" appears; press again; the cards are gone.
  - Source: `webui/src/features/gym/progress/components/ConfirmButton.tsx`, `webui/src/features/gym/progress/actions.ts`.

- **GYMX-FR-28** (Built): My work lists every saved attempt by area, with a filter, and links each one back to its exercise.
  - Acceptance: filter "Think" shows only think attempts; "Practise this again" opens the exercise.
  - Source: `webui/src/features/gym/journey/components/Portfolio.tsx`, `webui/src/app/(authenticated)/gym/work/page.tsx`.

- **GYMX-FR-29** (Built): "Delete everything" on My work is disabled until the person types DELETE.
  - Acceptance: with any other text the button stays disabled; with DELETE (any case) it is enabled.
  - Source: `webui/src/features/gym/journey/components/Portfolio.tsx`, `webui/src/features/gym/journey/actions.ts` (`deleteAllAttemptsAction`).

- **GYMX-FR-30** (Built): "Delete everything" removes attempts, emotion check-ins, Feel records kept with them, and the Think trainer record. It does not remove session results.
  - Acceptance: after the action, My work is empty, the check-in list is empty, and My progress still shows session results.
  - Source: `webui/src/features/gym/journey/actions.ts` (`deleteAllAttemptsAction`), `webui/src/features/gym/think/lib/store.ts` (`clearProgress`).

- **GYMX-FR-31** (Built): My work can download the list as a Markdown file built in the browser.
  - Acceptance: press the download control; a Markdown file with the list is saved. Button text not read.
  - Source: `webui/src/features/gym/journey/components/Portfolio.tsx`, `webui/src/features/gym/journey/lib/export.ts`.

- **GYMX-FR-32** (Built): A back link on each exercise goes to its studio page (for studio exercises) or its area page (for the others).
  - Acceptance: open a studio exercise; the "← Drawing and art" link (or the studio's name) goes to its studio page.
  - Source: `webui/src/features/gym/studio/exercises.ts` (`withBack`), `webui/src/features/gym/components/ExerciseRunner.tsx`.

## Non-functional requirements

- **GYMX-NF-01** (Built): On phones, buttons and links are at least 44 px tall. From the small breakpoint up, links are at least 24 px.
  - Acceptance: inspect the page at a phone width; the action buttons and back link are 44 px tall. Not run in a browser.
  - Source: `webui/src/features/gym/components/ExerciseRunner.tsx`, `webui/src/features/gym/progress/components/ConfirmButton.tsx`, `webui/src/app/(authenticated)/gym/page.tsx`.

- **GYMX-NF-02** (Built): On tablets and landscape phones, text boxes and inputs use 16 px text and at least 44 px height, so the phone browser does not zoom on focus.
  - Acceptance: focus the attempt box at a tablet width; the text is 16 px.
  - Source: `webui/src/app/(authenticated)/gym/layout.tsx`.

- **GYMX-NF-03** (Built): Errors use the alert role. Busy and saved messages use the status role.
  - Acceptance: an error announces as an alert; "Saving…" announces as a status.
  - Source: `webui/src/features/gym/components/ExerciseRunner.tsx`, `webui/src/app/(authenticated)/gym/progress/page.tsx`, `webui/src/app/(authenticated)/gym/work/page.tsx`.

- **GYMX-NF-04** (Built): Spinners and progress bars respect reduced-motion settings.
  - Acceptance: with reduced motion on, the spinner does not turn and the bars do not animate.
  - Source: `webui/src/features/gym/components/ExerciseRunner.tsx`, `webui/src/app/(authenticated)/gym/progress/page.tsx`.

- **GYMX-NF-05** (Built): On-screen text is written in English directly in the source files. No translation layer was read for this engine.
  - Acceptance: the strings quoted in [flow.md](flow.md) are in English in the cited files.
  - Source: the files named in [flow.md](flow.md).

- **GYMX-NF-06** (Built): Saved attempts are capped at 500 per person; session results are capped at 3000; the past-attempts list shows up to 20 per exercise.
  - Acceptance: write 501 attempts; the oldest is dropped on the next save.
  - Source: `webui/src/features/gym/lib/attempts.ts`, `webui/src/features/gym/progress/lib/results.ts`, `webui/src/features/gym/actions.ts`.

- **GYMX-NF-07** (Built): Photos are not stored. Typed drafts stay in the browser until saved.
  - Acceptance: after a photo save, no image data is in the saved record; the draft keys exist only in local storage.
  - Source: `webui/src/features/gym/actions.ts`, `webui/src/features/gym/components/useStoredText.ts`.

- **GYMX-NF-08** (Unknown): Writes to the per-person JSON files are made safe against concurrent writes with a file lock and an atomic write. The shared store's locking was not read for this engine.
  - Acceptance: two simultaneous saves by one person keep both attempts. Not tested.
  - Source: `webui/src/features/user-data/lib/user-data-store.ts`.

- **GYMX-NF-09** (Unknown): Page load time with a large attempt list. Every Today, My work and exercise page reads the full attempt list on the server. No measurement was made.
  - Acceptance: load a list of 500 attempts and measure the page. Not run.
  - Source: `webui/src/features/gym/lib/store.ts`, `webui/src/app/(authenticated)/gym/page.tsx`.

## Not built

None. The catalogue does not ask for any exercise-engine feature that the code lacks. The question of whether attempts should count on My progress is in the Open questions of [README.md](README.md), not here.
