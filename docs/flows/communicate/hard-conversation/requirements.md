# Hard conversation: requirements

## Functional requirements

- HTK-FR-01: The person can write a plan in five steps and save it. Status: Built. Acceptance: saving with the "About" text shows "Plan saved." and the plan appears in "Your plans". Source: `features/people/components/HardTalk.tsx`, `features/people/actions.ts` (`savePlanAction`).
- HTK-FR-02: "About" is required before a plan can be saved. Status: Built. Acceptance: "Save plan" is disabled while "About" is empty. Source: `HardTalk.tsx` (`disabled={pending || !form.about.trim()}`), `lib/model.ts` (`about: text(600).min(1)`).
- HTK-FR-03: The person can edit a saved plan, and cancel the edit. Status: Built. Acceptance: "Edit" loads the plan into the form; "Cancel edit" clears it. Source: `HardTalk.tsx`.
- HTK-FR-04: The person can record that they had the talk, with an optional private note. Status: Built. Acceptance: "I had the talk" sets the done day; "Save note" updates the note. Source: `actions.ts` (`finishPlanAction`).
- HTK-FR-05: "Not yet" moves the follow-up two days later. Status: Built. Acceptance: the follow-up day is today plus two. Source: `actions.ts` (`postponePlanAction`).
- HTK-FR-06: Plans are deleted only after a two-tap confirm. Status: Built. Acceptance: one tap shows the confirm; the plan is removed only on the second tap. Source: `HardTalk.tsx` (`TwoTapDelete`), `components/TwoTapDelete.tsx`. The confirm wording was not read.
- HTK-FR-07: A plan whose follow-up day has come is shown as due and asks "How did it go?". Status: Built. Acceptance: a due plan is open by default and shows "How did it go?". Source: `HardTalk.tsx`, `lib/model.ts` (`isDue`).
- HTK-FR-08: The page shows how many plans are waiting and how many are done. Status: Built. Acceptance: the count line reads "N open · N had the talk" and the waiting prompt appears when plans are due. Source: `HardTalk.tsx`, `lib/hard-talk-view.ts` (`planCounts`).
- HTK-FR-09: The person can rehearse a plan in Everyday Conversations. Status: Built. Acceptance: "Rehearse" opens `/communicate/everyday-talk?plan=<id>`. Source: `HardTalk.tsx`. The receiving app's use of the id was not checked here.
- HTK-FR-10: The person can print a plan. Status: Built. Acceptance: "Print" opens the print dialog with the details open. Source: `HardTalk.tsx`.
- HTK-FR-11: An example can fill the empty form, and nothing is saved until the person presses Save. Status: Built. Acceptance: "Fill the form with an example" changes the form, and the list is unchanged. Source: `HardTalk.tsx`, `lib/hard-talk-view.ts` (`examplePlan`).
- HTK-FR-12: The page gives a safety line for people who are afraid of the other person or have been hurt. Status: Built. Acceptance: the safety line is visible at all times. Source: `HardTalk.tsx`. The text is shown as a plain paragraph; it does not link anywhere.
- HTK-FR-13: Danger words in the plan show a safety note. Status: Partial. Acceptance: a plan with a danger word shows the note. Source: `HardTalk.tsx` (`suggestsDanger`, `SafetyNote`). The word list and the note text were not read.

## Non-functional requirements

- HTK-NF-01 (security): Every plan action checks identity on the server first. Status: Built. Source: `features/people/actions.ts` (`run`).
- HTK-NF-02 (privacy): The activity-log label is fixed, so no plan text reaches the log. Status: Built. Source: `features/people/actions.ts` (`logged`, label "Had a hard conversation").
- HTK-NF-03 (retention): Plans are kept on the account until deleted, up to 50 plans. Status: Built. Source: `features/people/lib/store.ts` (`MAX_ITEMS`). Retention period not set in the code.
- HTK-NF-04 (accessibility): Text areas use 16 pixel text on phones to avoid zoom on focus, and controls are at least 44 pixels tall. Status: Built. Source: `HardTalk.tsx` (`className="text-base"`, `h-11`), `communicate/layout.tsx`. Not measured in a browser.
- HTK-NF-05 (AI transparency): The page states that the rehearsal replies are AI-generated and that only rehearsal sends text to a model. Status: Built. Source: `HardTalk.tsx` (note under the form).
