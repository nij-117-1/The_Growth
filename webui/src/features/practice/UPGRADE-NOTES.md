# Practice area upgrade notes (December 2026)

## Across the area
- The session list of each tool now shows what the tool is for. The text comes from the page's `metadata.description`.
- The tool directory (`features/pages/data/pages.ts`) uses the same wording.
- Chat transcripts scroll inside their own box, show a new reply from its first line, and use compact text.
- The custom-value select field has linked errors and hints and a named custom input.
- The "Ctrl+Enter" hint shows only on forms with a multi-line field.

## Per tool
- **Practice landing page:** compact picker with goal search, group filters and "Pick up again". Four goal-named groups (the sidebar follows).
- **MCQs:** AI recheck only after answering, shuffled options, retry missed questions.
- **Theoretical:** marking criteria are behind a hint. A model answer sits beside Grade.
- **Expert Answer:** question first, sectioned answer, follow-up questions.
- **Solve an MCQ:** pasting a whole question fills the fields. A screenshot alone is enough.
- **Performance Grader:** only question and answer are required. Adds a stronger answer and the last score.
- **Interview:** profiles optional, question and answer on one screen, job description input, save report to history.
- **Say It Straight:** rehearse a real situation, "Point came first / late" verdict, try again.
- **Joke Coach:** seven tabs became Work on a joke, Practice and Saved.
- **Debate:** the AI argues back. The verdict gives next steps and keeps a record.
- **Executive EQ:** separate setup and meeting views. The coach sees the meeting context.
- **Negotiation:** private briefs are no longer shared between sides. Walk-away point, replay, debrief cards.
- **Confidence Builder:** current task first, safer rating and date inputs, success feedback.
- **Battleground:** mission briefing, stronger-move suggestion, after-battle review.
- **Foresight:** one-field setup, hidden trade-offs stay hidden, "Practise this next".
- **Guess Game:** yes/no questions, warmth rating, answer hiding.
- **Puzzle and Riddle:** shorter form, solution only after solving or giving up, reopen past items.
- **Observation Trainer:** image beside notes, random scene, timed look, score trend.
- **Virtual Simulator:** expert debrief, "Show solution", output keeps its layout.
- **Practice Log:** "Next time, work on" carries into the next session. Timer survives tab switches.
- **Visual Feedback:** rubric choice, "Since last time" comparison, fixes shown first.

## Removed
- Interview: manual question rewording, progress "Undo", `QuestionStage`, `ProgressStage`, `useSyncedDraft`.
- Joke Coach: the five old mode screens. Earlier Evaluate, Rewrite, Classify and Crowd results are no longer shown. The stored data is untouched.
- Debate: the "Notes on the last AI turn" panel.

## Open items
- `testing-portal/components/pages/TestingPortalPage.tsx` is no longer imported.
- Opening a tool still lands on the session list first. Opening the last session directly would save a click.
- `MarkdownContent` cards have no compact size.
- Foresight progress is kept per session, not per account.
