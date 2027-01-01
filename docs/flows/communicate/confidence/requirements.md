# Confidence Builder: requirements

## Functional requirements

- CON-FR-01: The person can make a task set for an area, with a comfort level and optional details. Status: Built. Acceptance: "Create tasks" saves a set of three to five tasks and opens it. Source: `components/ConfidenceCreatePage.tsx`, `actions.ts` (`createConfidenceSetAction`).
- CON-FR-02: "Surprise me" picks one preset area when the set is created, and the chosen area is saved with the set. Status: Built. Acceptance: the saved form has a preset area, not "random". Source: `actions.ts` (`createConfidenceSetAction`), `options.ts` (`pickRandomFocus`).
- CON-FR-03: An area is required before tasks can be created. Status: Built. Acceptance: with no area, the page shows "Pick an area above, or type your own." Source: `ConfidenceCreatePage.tsx` (`generate`).
- CON-FR-04: A set is saved only when the tasks come back. Status: Built. Acceptance: a failed model call leaves no set. Source: `actions.ts` (`createConfidenceSetAction`, the set is stored after `generateTasks`).
- CON-FR-05: The person can ask for different tasks for a set, and the model is told the titles already shown and recently finished. Status: Built. Acceptance: the regenerated tasks do not repeat the shown titles. Source: `actions.ts` (`regenerateConfidenceSetAction`). Whether the model always avoids repeats is not tested.
- CON-FR-06: Only one round can be open at a time. Status: Built. Acceptance: starting a second round while one is open leaves the first unchanged. Source: `actions.ts` (`startConfidenceRoundAction`, `prev.active ? prev : ...`).
- CON-FR-07: The person rates confidence before and after each task, from 1 to 5. Status: Built. Acceptance: the first rating is "before" and the second is "after". Source: `actions.ts` (`rateConfidenceRoundAction`), `options.ts` (`ratingOptions`).
- CON-FR-08: A finished round is saved to the history, with an optional note, and written once to the activity log. Status: Built. Acceptance: one history entry and one activity-log entry appear. Source: `actions.ts` (`saveConfidenceRoundAction`).
- CON-FR-09: A history entry can be deleted, and its activity-log entry is removed with it. Status: Built. Acceptance: deleting the entry removes both. Source: `actions.ts` (`deleteConfidenceEntryAction`).
- CON-FR-10: A comfort level step-up is suggested when ratings in an area rise over at least three finished tasks with an average gain of at least one. Status: Built. Acceptance: the step-up offer appears on the set page only when both conditions are met. Source: `ConfidenceSetPage.tsx` (`STEP_UP_MIN_TASKS`, `STEP_UP_MIN_GAIN`).
- CON-FR-11: The next task offered comes from the sets and the history. Status: Built. Acceptance: the next-step card shows a task that has not been tried. Source: `ConfidenceBuilderPage.tsx` (`nextStep`), `lib/next-step.ts`. The exact ordering rule was not read.
- CON-FR-12: The person can drop a round in progress. Status: Built. Acceptance: dropping the round clears the open round and keeps the history. Source: `actions.ts` (`dropConfidenceRoundAction`).
- CON-FR-13: The person can plan a day to try a round. Status: Built. Acceptance: the planned day is stored on the open round. Source: `actions.ts` (`planConfidenceRoundAction`). The UI for this was not read.
- CON-FR-14: The create form keeps the person's answers in this browser if the request fails. Status: Built. Acceptance: after an error, the typed values remain. Source: `ConfidenceCreatePage.tsx` (draft in local storage).

## Non-functional requirements

- CON-NF-01 (security): Every action reads the person's identity on the server first. Status: Built. Source: `actions.ts` (`getCurrentIdentity`).
- CON-NF-02 (privacy): The activity-log label is fixed, so the task title and the situation are not sent to the log. Status: Built. Source: `actions.ts` (`saveConfidenceRoundAction`, label comment).
- CON-NF-03 (AI transparency): The create page tells the person that their answers go to an AI model and to check the tasks; the set page calls the tasks AI-generated suggestions. Status: Built. Source: `ConfidenceCreatePage.tsx`, `ConfidenceSetPage.tsx`.
- CON-NF-04 (accessibility): Icon-only and link controls have labels, errors use the alert role, and progress uses the status role. Status: Built. Source: `ConfidenceBuilderPage.tsx`, `ConfidenceSetPage.tsx`, `ConfidenceCreatePage.tsx`. Not tested with a screen reader.
- CON-NF-05 (layout): The submit button on the create page stays in view on phones, and touch targets are at least 44 pixels. Status: Built. Source: `ConfidenceCreatePage.tsx` (`max-lg:sticky`), `ConfidenceBuilderPage.tsx` (`h-11`). Not measured in a browser.
- CON-NF-06 (retention): Sets and history are kept until the person deletes them; no limit on count is set in the files read. Status: Unknown. Source: `lib/store.ts`.
