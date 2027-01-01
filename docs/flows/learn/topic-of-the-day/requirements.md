# Topic of the Day: requirements

Status meanings: Built (the code does it and the read confirmed it), Partial (part of it is in the code), Not built (asked for but absent), Unknown (could not be confirmed by reading).

## Functional requirements

- TOTD-FR-01: The person can add a broader area by name. Status: Built. Acceptance: "Save broader topic" with a name adds the area; an empty name shows an error. Source: `components/TopicOfTheDayList.tsx`, `actions.ts` (`addBroadTopicAction`), `lib/library.ts` (`addBroadTopic`).
- TOTD-FR-02: The person can rename or delete an area. Status: Built. Acceptance: "Broader topic renamed." appears; the delete dialog asks "Delete this broader topic?". Source: `renameBroadTopicAction`, `deleteBroadTopicAction`.
- TOTD-FR-03: The person can get one topic for today inside an area. Status: Built. Acceptance: "Get today's topic" shows "Choosing…" and then the topic. Source: `TodayPanel.tsx`, `generateTopicOfTheDayAction`, `lib/schema.ts`.
- TOTD-FR-04: Each topic has a title, why it matters, key ideas, an explanation, a worked example, a question to think about and a task for today. Status: Built. Acceptance: the topic page shows "Why it matters", "Key ideas", "Explained", "Worked example", "Think about" and "Try it today". Source: `components/TopicDetail.tsx`, `types.ts` (`TopicOfTheDay`).
- TOTD-FR-05: The person can choose a focus, a level, context and instructions for the topic. Status: Built. Acceptance: the form shows "Focus (optional)", "Level", "Context (optional)" and "User instructions (optional)"; each has its limit. Source: `components/TopicOfTheDayForm.tsx`, `options.ts` (`TOPIC_OF_THE_DAY_LIMITS`).
- TOTD-FR-06: Inputs over their limits are refused before any model call. Status: Built. Acceptance: a focus over 200 characters shows "Focus must be 200 characters or fewer." Source: `lib/validate.ts`, `actions.ts`.
- TOTD-FR-07: The person can mark today's topic done, and undo it on the same day. Status: Built. Acceptance: "Mark done for today" becomes "Done for today"; tapping again removes it. Source: `components/DoneCheckbox.tsx`, `setTopicDoneAction`, `lib/library.ts` (`setTopicDone`).
- TOTD-FR-08: The person can edit the focus of a topic without changing its content. Status: Built. Acceptance: "Focus updated." appears and the title, sections and example are unchanged. Source: `updateTopicFocusAction`, `lib/library.ts` (`setTopicFocus`).
- TOTD-FR-09: The person can delete one topic or several, after a confirmation. Status: Built. Acceptance: "Delete this topic?" and "Delete the selected topics?" appear before deletion. Source: `TopicDetail.tsx`, `BroadTopicView.tsx`, `deleteTopicsAction`.
- TOTD-FR-10: The today panel shows the last seven days and a streak. Status: Built. Acceptance: the "Last seven days" strip shows studied days and the "{n} of 7 days studied" line. Source: `TodayPanel.tsx`, `lib/progress.ts` (`studyProgress`).
- TOTD-FR-11: Completed topics can be hidden or shown in the panel. Status: Built. Acceptance: "Hide completed" and "View completed ({n})" switch the list. Source: `TodayPanel.tsx`.
- TOTD-FR-12: The model writes a teacher persona for each area, and topics are written in that persona. Status: Built. Acceptance: an area that was made has a persona and system prompt saved with it. Source: `lib/persona.ts` (`generateBroadPersona`), `actions.ts`.
- TOTD-FR-13: A new day brings a new topic, because earlier titles are sent so the model avoids them. Status: Partial. Acceptance: the last 40 titles are sent in the request. Source: `actions.ts` (`COVERED_LIMIT`). The model's compliance was not tested.
- TOTD-FR-14: A slow topic request can be stopped, and the person is told it may still save. Status: Built. Acceptance: the "Stopped waiting…" message appears. Source: `hooks/useCancellableAction.ts`, `lib/abort.ts`, `TopicOfTheDayForm.tsx`.
- TOTD-FR-15: The draft of the topic form is kept in the browser until it is saved or reset. Status: Built. Acceptance: a reload keeps the typed focus. Source: `hooks/useLocalDraft.ts`, `options.ts` (`TOPIC_OF_THE_DAY_FORM_KEY`). Not run in a browser.
- TOTD-FR-16: Topics and areas from another master subject are not shown or changed. Status: Built. Acceptance: switching the subject hides the other subject's areas; a save does not remove them. Source: `lib/library.ts` (`scopeLibrary`, `keepOutOfScope`), `lib/scope.test.ts`.
- TOTD-FR-17: Today's topic can be made into a Maps & Skills map ("Map this"). Status: Built. Acceptance: "Map this" opens a new map with the topic. Source: `MapThisButton` as used in Maps & Skills. The button's placement on this page was not read.
- TOTD-FR-18: A topic's task is added to the shared task lists. Status: Partial. Acceptance: the task appears in the list it is written to. Source: `lib/general-tasks.ts`, `lib/learning-list.ts`. The screens that show those lists were not traced.

## Non-functional requirements

- TOTD-NF-01 (security): every action checks identity on the server, and the library is read and written for that person only. Status: Built. Acceptance: another person's library is not reachable by id. Source: `actions.ts` (`getCurrentIdentity`), `lib/store.ts`.
- TOTD-NF-02 (privacy): the app says what goes to the model on the form. Status: Partial. Acceptance: the form's note says what is sent. Source: the form's introduction describes the choice only; the note about data sent was not found in the read strings. Open question.
- TOTD-NF-03 (AI transparency): topics are labelled as AI-made. Status: Partial. Acceptance: each topic page shows that it was written by the AI. Source: the topic page's read strings do not carry an AI label. Open question.
- TOTD-NF-04 (reliability): the model call is made outside the library lock, so a slow call does not block other saves. Status: Built. Acceptance: a second save completes while a topic is being made. Source: `actions.ts` comment on `addBroadTopicAction`. Not load-tested.
- TOTD-NF-05 (errors): actions return `{ ok, data }` or `{ ok: false, error }`; a missing subject or area is named in the message. Status: Built. Acceptance: "Choose a master subject on the Learn page." and "Broader topic not found" show. Source: `actions.ts` (`failure`), the component strings.
- TOTD-NF-06 (accessibility): the last-seven-days list is labelled; the done control has a pressed state. Status: Partial. Acceptance: a screen reader announces the done state. Source: `TodayPanel.tsx`, `DoneCheckbox.tsx`. Not run with a screen reader.
- TOTD-NF-07 (retention): topics are kept until the person deletes them or deletes their area. Status: Built. Acceptance: no code path removes topics without an action. Source: `lib/library.ts`.

## Open questions

- TOTD-Q-01: Can a second topic be made in one area on the same day? The code sets a "today's topic" per area; the rule for a second request was not traced.
- TOTD-Q-02: Should topics show an AI label on the page, and should the form say what is sent to the model?
- TOTD-Q-03: Which screens read the shared task lists that a topic writes to?
