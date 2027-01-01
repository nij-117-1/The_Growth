# Joke Coach: requirements

Status meanings: **Built** (the code does it), **Partial** (the code does part of it), **Not built** (asked for but missing), **Unknown** (the code exists but was not run or fully traced here).

## Functional requirements

- **joke-coach-FR-01**: The person can have a new joke written from a topic, a style and an audience (each may be "random" or custom text).
  - Status: Built.
  - Acceptance: press "Write me a joke" with every choice on random; a joke text appears in the box and the AI notice "The joke it writes is AI-generated. Read it and edit it before you use it as yours." is shown.
  - Source: `webui/src/features/practice/joke-coach/components/modes/WorkshopMode.tsx`; `actions/index.ts` (`generateJokeAction`).

- **joke-coach-FR-02**: The person can get a review of a joke: a score out of 10, what to fix, what to keep, a stronger version, and a predicted room reaction.
  - Status: Built.
  - Acceptance: a joke of at least one character gives a result with "Your version", "Stronger version", "Fix first", "Keep", and "Likely reaction: …".
  - Source: `actions/index.ts` (`reviewJokeAction`); `components/ReviewResult.tsx`; `lib/review.ts`.

- **joke-coach-FR-03**: An empty joke box is refused with "Type or paste your joke first"; a joke over 5000 characters is refused with "Keep it under 5000 characters".
  - Status: Built.
  - Acceptance: submit an empty box and see the first message; paste 5001 characters and see the second.
  - Source: `webui/src/features/practice/joke-coach/types/index.ts` (`WorkshopFormSchema`).

- **joke-coach-FR-04**: Each review adds one step to a score trail for the joke (up to 8 steps), and a review of unchanged text replaces the last step.
  - Status: Built.
  - Acceptance: review, edit, review again: the result shows "Score by version" with two values. Review the same text twice: still one new step.
  - Source: `lib/trail.ts` (`nextTrail`, `MAX_TRAIL`); `components/ReviewResult.tsx`.

- **joke-coach-FR-05**: "Use this version" puts the stronger version into the box for the next review, and "Undo: bring back my text" restores the text that the last replacement (an example, a written joke, or "Use this version") removed.
  - Status: Built.
  - Acceptance: press "Use this version" and the box shows the stronger version; "Undo: bring back my text" then restores the earlier text.
  - Source: `components/modes/WorkshopMode.tsx` (`putInBox`, `replaced`).

- **joke-coach-FR-06**: A review for an older version of the joke is labelled as such after the joke changes.
  - Status: Built.
  - Acceptance: change the joke after a review; the notice "You changed the joke. This review is for the earlier version." appears.
  - Source: `components/ReviewResult.tsx` (`outdated`).

- **joke-coach-FR-07**: The person can save a joke (their own version, a stronger version, or a written joke) to the Saved tab, but only with an active master subject.
  - Status: Built (own and rewrite); Unknown (written joke, see FR-12).
  - Acceptance: with an active subject, "Save my version" shows "Saved"; without one, the message "Choose a master subject first from the Learn page to save jokes." is shown.
  - Source: `components/SaveJokeButton.tsx`; `actions/saved.ts` (`saveJokeAction`).

- **joke-coach-FR-08**: The Saved tab lists the person's saved jokes for the active master subject, newest first, with Copy and Delete.
  - Status: Built.
  - Acceptance: save two jokes; the list shows the later one first; copying shows "Copied".
  - Source: `components/SavedJokes.tsx`; `lib/saved-db.ts` (`listSavedJokes`).

- **joke-coach-FR-09**: Deleting a saved joke needs two presses ("Delete", then "Confirm delete"), and the button names the joke.
  - Status: Built.
  - Acceptance: the first press changes the button to "Confirm delete" and shows "Cancel"; only the second press removes the joke.
  - Source: `components/SavedJokes.tsx`; `lib/saved-db.ts` (`deleteSavedJoke`).

- **joke-coach-FR-10**: The person can send a joke from one tab to another: "Practice telling it" (from a review or a saved joke) and "Work on it" (from a saved joke).
  - Status: Built.
  - Acceptance: press "Practice telling it" on a review; the Practice tab opens with the joke in the practice box.
  - Source: `components/pages/JokeCoachPage.tsx` (`sendTo`, `incomingFor`).

- **joke-coach-FR-11**: A practice session needs a goal (1 to 500 characters); each drill has a prompt and success criteria; each attempt gets a score from 0 to 10 with strengths, gaps, feedback and a next focus.
  - Status: Built.
  - Acceptance: an empty goal shows "What do you want to achieve?"; an attempt returns a score and the four feedback parts.
  - Source: `types/index.ts` (`PracticeCoachFormSchema`); `actions/index.ts` (`practiceCoachAction`, `evaluatePracticeAttemptAction`); `lib/schemas.ts`.

- **joke-coach-FR-12**: "Next drill" builds the next exercise on the last attempt's gaps and next focus.
  - Status: Built.
  - Acceptance: after one attempt, "Next drill" sends the last drill, attempt and feedback to the model (the request has `follow_up`).
  - Source: `actions/index.ts` (`followUp` section); `components/modes/PracticeMode.tsx`.

- **joke-coach-FR-13**: A new practice session, when one exists, asks first.
  - Status: Built.
  - Acceptance: with a session open, "Start a new session" shows the choice "Keep current session" and does not reset until confirmed.
  - Source: `components/modes/PracticeMode.tsx`.

- **joke-coach-FR-14**: A review can be downloaded as a Markdown file and copied as text.
  - Status: Built.
  - Acceptance: the result toolbar has "Download" and "Regenerate", and "Copied to clipboard" appears after a copy.
  - Source: `components/ReviewResult.tsx`; `webui/src/features/learning/explainer/components/ResultActions.tsx`; `lib/review.ts` (`reviewMarkdown`).

- **joke-coach-FR-15**: A practice attempt writes one daily activity record, with no text in its key.
  - Status: Built.
  - Acceptance: the key has the form `practice:joke:` followed by a 16-character hash. Two calls with the same input produce the same key, so the activity log counts them once. Different attempts produce different keys.
  - Source: `webui/src/features/practice/communication/log.ts`; `actions/index.ts` (`evaluatePracticeAttemptAction`).

- **joke-coach-FR-16**: A person can stop waiting for a slow call, and the draft is kept.
  - Status: Built.
  - Acceptance: while a review runs, "Stop waiting" is shown; stopping keeps the joke text.
  - Source: `components/ModeLayout.tsx`; `components/modes/WorkshopMode.tsx` (`tool.cancel`).

- **joke-coach-FR-17**: A saved joke is stored for its owner and active master subject only.
  - Status: Built (code); Unknown (not run with two accounts).
  - Acceptance: with two accounts, each sees only its own saved jokes for its own active subject.
  - Source: `lib/saved-db.ts` (`listSavedJokes`, `deleteSavedJoke`); `webui/src/features/master-subject/lib/scope.ts` (`inMasterSubjectScope`).

- **joke-coach-FR-18**: "Write me a joke" output can be saved as a joke written by AI (source "generate").
  - Status: Unknown.
  - Acceptance: a saved joke with source "generate" appears under "Written by AI" in the Saved tab.
  - Source: `types/index.ts` (`SaveJokeInputSchema`, source enum); `components/SavedJokes.tsx` (label). No button in the files read saves this source.

## Non-functional requirements

- **joke-coach-NFR-01 (accessibility)**: Tabs are at least 44px high on phones; live regions announce writing and review progress; delete controls name the joke.
  - Status: Partial (read from code; not tested with assistive tools or at phone widths).
  - Source: `components/pages/JokeCoachPage.tsx` (`min-h-11`); `components/modes/WorkshopMode.tsx` (`announce`).

- **joke-coach-NFR-02 (motion)**: The smooth scroll to a result is turned off when reduced motion is requested; the spinner is motion-safe.
  - Status: Built.
  - Source: `components/ModeLayout.tsx` (`reduceMotion`); `components/modes/WorkshopMode.tsx` (`motion-safe:animate-spin`).

- **joke-coach-NFR-03 (language)**: All on-screen text is English.
  - Status: Built.
  - Source: `webui/src/features/practice/joke-coach/` string literals.

- **joke-coach-NFR-04 (retention)**: Saved jokes are kept until deleted. Working states are kept in the session until a new review, drill or session replaces them. Activity records are kept as part of the activity log.
  - Status: Built.
  - Source: `lib/saved-db.ts`; `components/modes/PracticeMode.tsx`.

- **joke-coach-NFR-05 (privacy)**: All saved jokes are in one shared file, with an owner on each record. The owner filter is applied on every read and delete. The AI calls send the joke text to the model, and the screens say so.
  - Status: Partial (owner filter in code; the shared file and the model calls need the privacy review named in `webui/AGENTS.md`).
  - Source: `lib/saved-db.ts`; `components/AiNotice.tsx`; `components/modes/WorkshopMode.tsx`.
