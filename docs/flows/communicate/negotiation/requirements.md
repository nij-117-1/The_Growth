# Negotiation: requirements

## Functional requirements

- NEG-FR-01: The person can start a negotiation with settings that default to "Random", or with chosen settings and a description. Status: Built. Acceptance: starting with all defaults creates a brief with an opening message. Source: `components/pages/NegotiationPage.tsx` (`DEFAULTS`, `generate`), `types/index.ts` (`ScenarioFormSchema`).
- NEG-FR-02: A domain and an opponent style are required, and each is limited to 100 characters. Status: Built. Acceptance: an empty domain shows "Pick or type a negotiation domain". Source: `types/index.ts`.
- NEG-FR-03: The person's description is limited to 1000 characters. Status: Built. Acceptance: a longer description shows "Keep your description under 1000 characters". Source: `types/index.ts`.
- NEG-FR-04: The opponent replies to each message, and its internal position is kept but not shown as speech. Status: Built. Acceptance: the chat shows only `opponent_reply`. Source: `types/index.ts` (`TurnResponseSchema`), `components/pages/NegotiationPage.tsx` (`turn.onSuccess`), `lib/opponent.ts`.
- NEG-FR-05: The coach reviews a draft the person has not sent, and the opponent never reads it. Status: Built. Acceptance: the review is stored with the draft it was written for, and the draft is not in the opponent's history. Source: `types/index.ts` (`ReviewRequestSchema`, comment), `actions/index.ts` (`reviewDraftAction`).
- NEG-FR-06: The person can finish the talk with a final outcome, and receive a session report with an overall score and six category scores. Status: Built. Acceptance: the report has an overall score from 0 to 100 and six category scores from 0 to 10. Source: `types/index.ts` (`EvaluateSessionResponseSchema`), `actions/index.ts` (`evaluateSessionAction`).
- NEG-FR-07: Finished negotiations are listed with the average score, newest first, up to 30. Status: Built. Acceptance: finishing the same negotiation twice keeps one entry. Source: `lib/progress.ts` (`recordSession`, `averageScore`).
- NEG-FR-08: The person can choose to keep the scores on their account, and the outcome text is never copied. Status: Built. Acceptance: with the save on, the account list gets the entry without `outcome`. Source: `components/pages/NegotiationPage.tsx` (`toItem`, `useAccountHistory`), `features/people/components/SaveToggle.tsx`.
- NEG-FR-09: Clearing the progress list asks for confirmation and names how many items will be removed. Status: Built. Acceptance: the confirm text matches the count. Source: `components/pages/NegotiationPage.tsx` (clear-progress message).
- NEG-FR-10: The person can get a score trend across scored sessions. Status: Partial. Acceptance: with two scored sessions, the first and latest category values are shown. Source: `features/people/lib/model.ts` (`categoryTrends`). The UI that shows it was not read.
- NEG-FR-11: The set-up offers worked examples that fill the description box. Status: Built. Acceptance: choosing "Chores at home" fills the description with its text. Source: `components/pages/NegotiationPage.tsx` (`EXAMPLES`).
- NEG-FR-12: The empty result shows the three steps (brief, talk, debrief) without a model call. Status: Built. Acceptance: no request runs on first view. Source: comment in `NegotiationPage.tsx` (line 96). The component that draws it was not read.

## Non-functional requirements

- NEG-NF-01 (security): Model calls run on the server, and the opponent module imports `server-only`. Status: Built. Source: `lib/opponent.ts`, `actions/index.ts`.
- NEG-NF-02 (identity): Each action checks the person's identity on the server. Status: Unknown. Source: `actions/index.ts` was not checked for `validateIdentity()` in its body.
- NEG-NF-03 (privacy): The outcome text and the chat are kept on this device and in the session only, not on the account. Status: Built. Source: `NegotiationPage.tsx` (`toItem`), `types/index.ts`.
- NEG-NF-04 (AI transparency): The report and coach review are labelled as AI output in their areas. Status: Partial. Source: the labels were not read.
- NEG-NF-05 (layout): Controls are at least 44 pixels tall on phones and tablets. Status: Built. Source: `communicate/layout.tsx`. Not measured in a browser.
