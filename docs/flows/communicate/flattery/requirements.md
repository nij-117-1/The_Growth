# Flattery Trainer: requirements

Status meanings: **Built** (the code does it), **Partial** (the code does part of it), **Not built** (asked for but missing), **Unknown** (the code exists but was not run or fully traced here).

## Functional requirements

- **flattery-FR-01**: The person can choose who they are talking to (five options) and how the other person takes praise (three options), or leave the defaults.
  - Status: Built.
  - Acceptance: the defaults are "Teammate" and "Medium: a bit modest"; pressing "Start the conversation" with no other change starts a moment.
  - Source: `webui/src/features/practice/flattery-trainer/components/SetupCard.tsx`; `lib/schemas.ts` (`PEOPLE`, `DIFFICULTIES`).

- **flattery-FR-02**: The person can describe a real moment (up to 800 characters), and the invented moment builds on it.
  - Status: Built.
  - Acceptance: with text in "A real moment (optional)", the moment's situation reflects it; with the box empty, the model invents one.
  - Source: `actions/index.ts` (`startScenarioAction`, "Not given: invent one"); `lib/prompts.ts`.

- **flattery-FR-03**: The other person replies in character, with a private thought, a feeling, and a spoken reply of one to three sentences.
  - Status: Built.
  - Acceptance: after a line, the chat gains the reply; the reply's feeling is stored with it and the thought is kept for the report.
  - Source: `actions/index.ts` (`replyAction`); `lib/schemas.ts` (`replySchema`); `lib/prompts.ts` (`REPLY_INSTRUCTIONS`).

- **flattery-FR-04**: A conversation is limited to six lines from the person. The line box is hidden after the sixth line.
  - Status: Built.
  - Acceptance: after six lines, the line box is not shown; "Finish and get coaching" is the filled button.
  - Source: `components/FlatteryTrainerPage.tsx` (`MAX_TURNS`, `open`).

- **flattery-FR-05**: A line longer than 600 characters is refused with "Keep it under 600 characters.".
  - Status: Built.
  - Acceptance: paste 601 characters; the message appears and the line is not sent.
  - Source: `lib/schemas.ts` (`replyRequestSchema`).

- **flattery-FR-06**: A coaching report needs at least one line from the person; with none, "Finish and get coaching" is disabled and the hint "Send a line first, then finish for coaching." is shown.
  - Status: Built.
  - Acceptance: open a moment, press nothing; the button is disabled and the hint shows.
  - Source: `components/FlatteryTrainerPage.tsx` (`disabled={turns === 0 || busy}`); `lib/schemas.ts` (`reportRequestSchema`).

- **flattery-FR-07**: The coaching report shows the overall score (the average of four parts), the four parts, what worked, what fell flat, the weakest line, a stronger line, the focus for the retry, and how the other person felt.
  - Status: Built.
  - Acceptance: a report shows "Specific", "Believable", "Fits the moment", "About them", "What worked", "What fell flat", "A stronger line", "On your retry: ", and "{name} felt: …".
  - Source: `components/ReportCard.tsx`; `lib/score.ts` (`overallScore`).

- **flattery-FR-08**: After a retry, the report shows the change from the previous try.
  - Status: Built.
  - Acceptance: a second report shows "+N from your last try (x)" or "same" and the per-part change in brackets.
  - Source: `components/ReportCard.tsx`; `lib/score.ts` (`scoreChange`).

- **flattery-FR-09**: "Try again with this line" starts a new conversation on the same moment with the stronger line in the box.
  - Status: Built.
  - Acceptance: after a report, press "Try again with this line"; the new conversation has no lines and the box holds the stronger line (trimmed to 600 characters).
  - Source: `components/FlatteryTrainerPage.tsx` (`retry`); `lib/retry.ts` (`suggestedLine`).

- **flattery-FR-10**: "Start the moment fresh" starts a new conversation on the same moment with an empty box.
  - Status: Built.
  - Acceptance: the conversation is empty and the box is empty.
  - Source: `components/FlatteryTrainerPage.tsx` (`retry`); `components/ReportCard.tsx`.

- **flattery-FR-11**: "New moment" asks for a second press before it discards the moment and conversation.
  - Status: Built.
  - Acceptance: the first press shows "Tap again to discard this one"; the second press returns to the setup view.
  - Source: `components/FlatteryTrainerPage.tsx` (`TwoTapButton`, `leave`).

- **flattery-FR-12**: A late reply or report is not shown in a newer conversation.
  - Status: Built.
  - Acceptance: start a retry while a reply is pending; the late reply does not appear in the new conversation.
  - Source: `components/FlatteryTrainerPage.tsx` (`attemptId`, `update`); `actions/index.ts` (the schema drops `attemptId`).
  - Note: read in code only, not run.

- **flattery-FR-13**: Each coaching report writes one activity record, and the record holds no conversation text.
  - Status: Built.
  - Acceptance: one record per report, with a key that is a hash of the conversation.
  - Source: `actions/index.ts` (`reportAction`, `logDone`).

- **flattery-FR-14**: The conversation survives a page reload.
  - Status: Unknown.
  - Acceptance: reach the conversation view, reload; the moment, the lines and the draft are still there.
  - Source: `components/FlatteryTrainerPage.tsx` (`usePersistedState`, key `practice.flattery-trainer.session.v1`); `webui/src/features/sessions/components/tool-sessions.tsx`. Read in code only.

- **flattery-FR-15**: Every model call checks the person's identity first, and the learner's master subject is left out of the prompts.
  - Status: Built.
  - Acceptance: with no signed-in session, each action redirects to sign-in; the model receives no master subject.
  - Source: `actions/index.ts` (`validateIdentity`, `masterSubject: null` in `ask`).

## Non-functional requirements

- **flattery-NFR-01 (accessibility)**: The send button has the accessible name "Send"; the line box has the name "Your line"; focus moves to the report after coaching and to the line box after a retry; the private thoughts are in a disclosure.
  - Status: Partial (read from code; not tested with assistive tools).
  - Source: `components/FlatteryTrainerPage.tsx`; `components/ReportCard.tsx`.

- **flattery-NFR-02 (language)**: All on-screen text is English.
  - Status: Built.
  - Source: `webui/src/features/practice/flattery-trainer/` string literals.

- **flattery-NFR-03 (retention)**: The working conversation is kept until "New moment" discards it. The only permanent record is the activity record, which holds no text.
  - Status: Built.
  - Source: `components/FlatteryTrainerPage.tsx` (`leave`); `actions/index.ts` (`logDone`).

- **flattery-NFR-04 (privacy of AI use)**: The setup card and the chat say that what is typed is sent to the AI model. The report says its scores are guesses.
  - Status: Built.
  - Source: `components/SetupCard.tsx`; `components/ReportCard.tsx`.

- **flattery-NFR-05 (performance)**: Not measured. Each call shows a waiting message.
  - Status: Unknown.
  - Source: `components/FlatteryTrainerPage.tsx` (`LoadingState`).
