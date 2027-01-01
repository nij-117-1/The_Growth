# Cross-Examine: requirements

Status meanings: Built (the code does it), Partial (part is done), Not built (asked for but absent), Unknown (checked by reading only, not run).

## Functional

- **XEXAM-FR-01** (Built): The learner can start a Find the liar case at a chosen setting and level.
  - Acceptance: choose Office and Medium; press "New case"; three witnesses and evidence appear.
  - Source: `actions/index.ts` (`newInterviewAction`), `lib/model.ts` (`writeCase`), `components/FindLiar.tsx`, `components/shared.tsx`.

- **XEXAM-FR-02** (Built): A case is kept only if a second reader reaches the same answer key.
  - Acceptance: no case is shown unless the solver's answer matches the key; with no passing draft, the message "No case passed the fairness check. Try again." shows.
  - Source: `lib/model.ts` (`writeCase`, `solverAgrees` in `lib/case.ts`).

- **XEXAM-FR-03** (Built): The learner can question each witness, with six questions in total.
  - Acceptance: ask a question; the counter goes from "Questions left: 6 of 6" down; at zero the counter reads "No questions left. Make your accusation above."
  - Source: `components/FindLiar.tsx`, `actions/index.ts` (`askWitnessAction`), `types/index.ts` (`MAX_QUESTIONS`).

- **XEXAM-FR-04** (Built): The learner can accuse a liar, with a sentence, evidence, and a level of sureness.
  - Acceptance: fill the tray; "Accuse" opens the file and shows one of four outcome headings.
  - Source: `actions/index.ts` (`accuseAction`), `lib/case.ts` (`mark`), `components/FindLiar.tsx`.

- **XEXAM-FR-05** (Built): The reveal shows what happened, the lie, the honest mistake, and the question that would crack it.
  - Acceptance: after an accusation, the four labelled lines show.
  - Source: `components/FindLiar.tsx`.

- **XEXAM-FR-06** (Built): A wrong accusation made with "Sure" is flagged.
  - Acceptance: accuse wrongly with "Sure"; "You were sure. That is the costliest kind of error." shows.
  - Source: `components/FindLiar.tsx`.

- **XEXAM-FR-07** (Built): Be the liar asks the learner to write a cover story and answers six questions from an interrogator.
  - Acceptance: press "New case", write a story, press "Start questioning"; a question labelled "Question 1 of 6" appears; after six answers the judge runs.
  - Source: `actions/liar.ts`, `components/BeLiar.tsx`, `lib/model.ts` (`nextQuestion`).

- **XEXAM-FR-08** (Built): Each answer has a 90-second countdown, and a timed-out answer is sent as typed.
  - Acceptance: the countdown starts for each question; at zero, the typed answer is sent.
  - Source: `components/BeLiar.tsx` (`Countdown`, `ANSWER_SECONDS`).

- **XEXAM-FR-09** (Built): The judge gives one of three verdicts: caught, not believed, or believed.
  - Acceptance: after six answers the verdict heading shows "Caught.", "Not believed. You dodged too many questions.", or "Believed. Your story held.".
  - Source: `lib/liar.ts` (`judge`), `components/BeLiar.tsx` (`HEADLINES`).

- **XEXAM-FR-10** (Built): The learner can switch between the two modes.
  - Acceptance: press "Be the liar" in the mode choice; the Be the liar view shows.
  - Source: `components/CrossExaminePage.tsx`.

- **XEXAM-FR-11** (Built): A new case that would drop an unfinished case needs a second tap.
  - Acceptance: "New case" on an unfinished case shows "Tap again to drop this case" before it acts.
  - Source: `components/shared.tsx`.

- **XEXAM-FR-12** (Built): Sealed case data cannot be opened if it was changed or came from elsewhere.
  - Acceptance: an altered sealed value gives "This case can no longer be opened. Start a new one."
  - Source: `actions/index.ts` (`open`), `actions/liar.ts` (`open`).

- **XEXAM-FR-13** (Partial): A game survives a reload.
  - Acceptance: start a case, reload; the case returns. Not run in a browser; the mechanism is the saved game hook.
  - Source: `usePersistedState` with keys `practice.cross-examine.game.v1` and `practice.cross-examine.liar.v1`.

- **XEXAM-FR-14** (Built): The verdict and the accusation are labelled as AI-made, and the learner is told what is sent.
  - Acceptance: the Be the liar intro says "An AI judges this and can be wrong. What you type is sent to the model, so invent your details."
  - Source: `components/BeLiar.tsx`.

## Non-functional

- **XEXAM-NFR-01** (Built, code only): The answer key and the private accounts are encrypted before they are sent to the browser.
  - Acceptance: the sealed value is produced by `encryptSecret` and opened only on the server.
  - Source: `actions/index.ts`, `actions/liar.ts`, `webui/src/features/ai/lib/crypto.ts`. The key value comes from the environment variable `AI_ENCRYPTION_KEY` (not recorded here).

- **XEXAM-NFR-02** (Built, code only): Input limits on the learner's text.
  - Acceptance: questions up to 300 characters; stories up to 800; answers up to 400.
  - Source: `types/index.ts` (`MAX_QUESTION_CHARS`, `MAX_STORY_CHARS`, `MAX_REPLY_CHARS`).

- **XEXAM-NFR-03** (Built, code only): Model calls are made only on the server.
  - Acceptance: the model functions run in the server actions.
  - Source: `actions/index.ts`, `actions/liar.ts`.

- **XEXAM-NFR-04** (Unknown): The sign-in check for every action. Only `accuseAction` calls `validateIdentity()` directly.
  - Acceptance: a written rule that all actions need the sign-in check; confirm the layout covers the others.
  - Source: `actions/index.ts`, `actions/liar.ts`.

- **XEXAM-NFR-05** (Unknown): Retention of finished cases and sealed games. No rule was found.
  - Acceptance: a written rule exists.
  - Source: `lib/score.ts`.

- **XEXAM-NFR-06** (Unknown): Language. The interface is English only.
  - Acceptance: not tested.
  - Source: `components/*.tsx`.
