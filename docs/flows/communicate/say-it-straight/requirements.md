# Say It Straight: requirements

## Functional requirements

- SAS-FR-01: The person can start a scenario from a form, with optional real situation text, role, difficulty, category, audience, channel and ideal length. Status: Built. Acceptance: submitting the form shows a scenario with a title and a prompt to the person. Source: `ClarityTrainerPage.tsx`, `actions/index.ts`.
- SAS-FR-02: The person can submit a reply and get a coach report with filler words, clarity, tone and length. Status: Built. Acceptance: submitting a non-empty reply adds one attempt with an evaluation. Source: `ClarityTrainerPage.tsx` (`handleEvaluate`), `actions/index.ts` (`evaluateResponseAction`).
- SAS-FR-03: The person can ask for a tightened version of the latest reply, on request only. Status: Built. Acceptance: the rewrite button stores the rewrite on the last attempt. Source: `ClarityTrainerPage.tsx` (`handleRequestRewrite`).
- SAS-FR-04: The person can ask for a gold-standard example, on request only, once per round. Status: Built. Acceptance: the example is stored on the round and is not requested again. Source: `ClarityTrainerPage.tsx` (`handleRequestGold`).
- SAS-FR-05: Filler words are marked in the person's text as they type, without a model call. Status: Partial. Acceptance: the marking is visible in the box. Source: design note in `ClarityTrainerPage.tsx` (line 2). Not confirmed in the files read; the component that does the marking was not read.
- SAS-FR-06: Starting a new scenario, or clearing progress, asks for confirmation first and names what will be lost. Status: Built. Acceptance: cancelling the confirm keeps the round and the progress. Source: `ClarityTrainerPage.tsx` (`confirmDiscard`, clear-progress handler).
- SAS-FR-07: Progress across scenarios survives "New scenario". Status: Built. Acceptance: after a new scenario, the progress list keeps its entries. Source: `ClarityTrainerPage.tsx` (HISTORY_KEY comment), `lib/progress.ts`.
- SAS-FR-08: Late replies for an old scenario are dropped, so they do not change the current round. Status: Built. Acceptance: a reply whose round id does not match the current round leaves the round unchanged. Source: `ClarityTrainerPage.tsx` (`onSuccess` handlers check `current.id !== roundId`).
- SAS-FR-09: Each finished evaluation writes one activity-log entry, with no text in the label. Status: Built. Acceptance: one entry, label "Clarity practice". Source: `actions/index.ts` (`evaluateResponseAction`).
- SAS-FR-10: The app tells the person that what they type is sent to the AI model. Status: Built. Acceptance: the note is visible under the form button. Source: `ClarityTrainerPage.tsx` (`FormActions` note).

## Non-functional requirements

- SAS-NF-01 (security): The evaluate action checks the person's identity on the server before it runs. Status: Built. Source: `actions/index.ts`. Open: the other three actions do not call `validateIdentity()` in their own body; the layout check was not confirmed for them.
- SAS-NF-02 (accessibility): Every control is reachable by keyboard and the "More options" summary has a visible focus ring. Status: Built. Source: `ClarityTrainerPage.tsx` (summary classes). Not tested with a screen reader.
- SAS-NF-03 (layout): Touch targets are at least 44 pixels on phones and tablets. Status: Built. Source: `communicate/layout.tsx` (`TOUCH_SIZES`) and summary classes. Not measured in a browser.
- SAS-NF-04 (retention): Progress is kept in the tool session until the person clears it or deletes the session. Status: Partial. Source: `ClarityTrainerPage.tsx`. No retention limit is set beyond the 30-entry cap in `lib/progress.ts`.
