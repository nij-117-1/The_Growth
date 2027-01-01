# Maths track: flow

## Order of pages

1. `/think/maths`: the only page. It shows one of three views:
   - **Start page** (no round open, no summary): the next-step card, the paused round (when there is one), and the ten topic cards.
   - **Question view** (a round is open): one question at a time.
   - **Summary view** (a round has just ended): the score, the level moves, the misses, and the next actions.

Branches:

- Before the first check: the start card says "Where should you start?" and "Find my starting point".
- After the check: the start card says "Next: {topic}" and "Start".
- A paused round: the start page shows "You have a round waiting", with "Resume" and "Discard it".
- Starting another round while one is paused replaces the paused round.
- The save fails: the summary shows "This round could not be saved. Your answers are still here." and "Try saving again".
- A round with no counted answers (for example, all practice): the summary says "Done. That round was practice." and nothing is saved.

---

## Page: Maths

**Identity**

- Route: `/think/maths`.
- Source: `webui/src/app/(authenticated)/think/maths/page.tsx`, with `webui/src/features/gym/maths/components/MathsTrack.tsx`.
- Route group: `(authenticated)` is removed. The URL is `/think/maths`.
- Server component for the route (`force-dynamic`). `MathsTrack` is a client component.

**Purpose**

- Teach and check maths topic by topic, with typed answers and worked steps, and bring back missed kinds later.

**Layout regions**

1. Back link "← Think", the title "Maths", and the intro line (start page only).
2. Main area: the start page, the question card, or the summary.
3. On wide screens, the start page has two columns: the topics on the left and the next-step card on the right.

**On-screen text**

Source: `webui/src/features/gym/maths/components/` files as noted.

- Back link: "← Think" (`MathsTrack.tsx`).
- Title: "Maths" (`MathsTrack.tsx`).
- Intro (start page only): "One topic at a time. Type your answer. Paper is allowed, and there is no timer."

Start page (`TrackHome.tsx`):

- Paused round: heading "You have a round waiting". Text: "Question {n} of {total}. Starting another round replaces it.". Buttons: "Resume", "Discard it".
- Next-step card:
  - Heading, before the check: "Where should you start?". After the check: "Next: {topic title}".
  - Text, before the check: "10 questions, about 3 minutes. Guessing wrong is fine.". After the check: "6 questions at level {n}.".
  - Button: "Find my starting point" (before the check) or "Start".
  - Button (when something is due): "Try missed ones again ({n} due)".
  - Text (when more are due than one round holds): "{n} at a time.".
- Links: "My progress" (to `/gym/progress`). Button after the check: "Redo the starting check".
- Topics section:
  - Heading: "Topics".
  - Line: "{n} of 10 tried · {n} at the top level" when something was tried; otherwise "Pick any one, or take the starting check.".
  - Each topic card: the title, the blurb, and "Level {n} of 3" or "Not tried yet". When the topic is one answer from the next level: " · one more right to level up".

Question card (`QuestionCard.tsx`):

- Progress line: "Question {n} of {queue length} · {topic title} · level {level}", with " · a similar one" on a repeat question.
- Prompt: the question text. A small list chart appears under it for reading-data questions.
- Answer box: label (hidden) "Your answer {unit}". Placeholder: "Answer ({unit})" or "Your answer".
- Check button: "Check".
- Error (for an answer that is not a number): "Type a number, such as 12, 0.5 or 3/4." is shown under the box, and the box is marked invalid.
- Hint button: "Show me the first step".
- Hint box: "First step:" followed by the first step, then "With a hint, a right answer is practice and does not move your level.".
- Verdict box:
  - "Right." or "Not quite. The answer is {answer}.".
  - Numbered steps for the question.
- Next button: "Next question", or "Finish" on the last question.
- Under the card: "Pause, finish later" and "Stop without saving".

Summary (`RoundSummary.tsx`):

- Heading: "Done: {right} of {total} right." or "Done. That round was practice.".
- Status line: "Saving your answers…", then "Saved.", and " {n} right with a hint, not counted." when hints were used.
- Failure alert: "This round could not be saved. Your answers are still here." Button: "Try saving again".
- Level moves, per topic: "Starts at level {n}" (after the check), "Up to level {n}", "Back to level {n} for now", or "Level {n} of 3".
- "Worth another look" heading. Text: "These come back for review." (after the check) or "The kinds you missed come back for review.". Each miss is a disclosure: the prompt, "You typed {answer}.", the answer "The answer is {answer}.", and the steps.
- Buttons:
  - "{6} more on this topic" (after a topic round) or "Practise {topic title in lower case}" (otherwise).
  - "Switch to {topic title in lower case}" (when the suggestion differs).
  - "All topics".

**States**

- Empty (new person): the start card says "Where should you start?", the ten topics say "Not tried yet", and the intro line is shown.
- Loading (saving the round): the summary shows "Saving your answers…" and its buttons are disabled.
- Error (check, not a number): the typed answer is kept, the check does not run, and the message "Type a number, such as 12, 0.5 or 3/4." shows.
- Error (save): the failure alert and "Try saving again". The round's answers stay on the summary.
- Success: the summary with "Saved.", the level moves, and the next actions.

**Actions**

- "Find my starting point" / "Start": starts the check or a round on the suggested topic.
- Topic card: starts a round on that topic.
- "Try missed ones again ({n} due)": starts a review round.
- "Resume": reopens the paused round.
- "Discard it": drops the paused round from the tab.
- "Redo the starting check": starts the check again.
- "Check": checks the typed answer. Ignored when the box is empty.
- "Show me the first step": shows the first step and marks the question as hinted.
- "Next question" / "Finish": moves on. "Finish" saves the round.
- "Pause, finish later": keeps the round in the tab and goes to the start page.
- "Stop without saving": drops the round. The answers are not saved.
- "Try saving again": saves the same round again.
- "All topics": returns to the start page.

Suggestion rule (the next-step card): the first topic at level 1 in teaching order, otherwise the first topic below level 3, otherwise the first topic.

**Data on this page**

- The maths record (read at page load), the due kinds, the open round in the tab, and the log entries. See `data.md`.
