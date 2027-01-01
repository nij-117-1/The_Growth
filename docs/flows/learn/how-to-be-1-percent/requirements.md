# How to Be 1%: requirements

Status meanings: Built (the code does it and the read confirmed it), Partial (part of it is in the code), Not built (asked for but absent), Unknown (could not be confirmed by reading).

## Functional requirements

- HTPB1-FR-01: The person can start a path from a field, a level, a weekly time and optional goal and constraints. Status: Built. Acceptance: "Start coaching" with a valid form opens `?session=<id>`; a field under 2 characters shows "Tell the coach the field you want to master". Source: `one-percent/components/StartForm.tsx`, `one-percent/actions/one-percent.ts` (`startOnePercentAction`), `one-percent/types/index.ts` (`CoachFormSchema`).
- HTPB1-FR-02: The coach reflects the answers in its first reply and asks at most one follow-up question at a time. Status: Partial. Acceptance: the first message in a new path reflects the answers. Source: `one-percent/lib/prompts.ts` (`COACH_INSTRUCTIONS`). The prompt sets the rule; the replies were not tested.
- HTPB1-FR-03: The person can talk with the coach, and the chat is kept on the path. Status: Built. Acceptance: a message appears in the log and is still there after a reload. Source: `one-percent/components/CoachChat.tsx`, `sendOnePercentMessageAction`.
- HTPB1-FR-04: The person can build a 4-week plan with seven sections. Status: Built. Acceptance: "Build my plan" shows "Building your plan" and then the seven sections in the Plan view. Source: `buildOnePercentPlanAction`, `PLAN_INSTRUCTIONS`, `PLAN_SECTIONS`.
- HTPB1-FR-05: The coach says when a plan can be built, and does not write the plan in the chat. Status: Built. Acceptance: "The coach thinks you are ready for a plan." shows and the plan text is not in the chat. Source: `COACH_INSTRUCTIONS`, `coachSuggestsPlan`.
- HTPB1-FR-06: The person can edit a section of the plan, and each save adds a version. Status: Built. Acceptance: an edit adds a version with source "edited". Source: `saveOnePercentPlanAction`, `one-percent/lib/versions.ts`.
- HTPB1-FR-07: The person can ask the coach to change the plan, and nothing changes until a section is accepted. Status: Built. Acceptance: "The coach proposes changes. Nothing changes until you accept them." shows, and the plan is unchanged until accept. Source: `proposeOnePercentRevisionAction`, `PlanPanel.tsx`, `SectionDiff.tsx`.
- HTPB1-FR-08: The person can restore an earlier plan version, and the restore is a new version. Status: Built. Acceptance: a restored version shows "Restored" and the older versions remain. Source: `restoreOnePercentVersionAction`.
- HTPB1-FR-09: Up to 20 plan versions are kept. Status: Built. Acceptance: saving a twenty-first version drops the oldest. Source: `one-percent/types/index.ts` (`MAX_VERSIONS`), `lib/versions.ts`.
- HTPB1-FR-10: The person can edit the answers after a path starts, and rewrite the plan for them. Status: Built. Acceptance: "Edit answers" opens the form, and "Rewrite plan for new answers" appears after an edit. Source: `updateOnePercentFormAction`, `OnePercentWorkspace.tsx`.
- HTPB1-FR-11: The person can mark today's practice done or undone, with one tap. Status: Built. Acceptance: "I did it today" becomes "Done (tap to undo)" and the day mark fills. Source: `setOnePercentPracticeAction`, `TodayCard.tsx`, `lib/practice.ts`.
- HTPB1-FR-12: Practice days are kept for up to 400 days. Status: Built. Acceptance: the 401st oldest day is dropped. Source: `MAX_PRACTICE_DAYS`, `lib/practice.ts`.
- HTPB1-FR-13: The person can delete a path after a confirmation, with its chat, plan history and practice days. Status: Built. Acceptance: the dialog says the path is removed; a failure shows "Could not reach the server. Nothing was deleted." Source: `deleteOnePercentSessionAction`, `OnePercentPage.tsx`.
- HTPB1-FR-14: Paths are listed for the active master subject only. Status: Built. Acceptance: switching the subject changes the list; another person's path returns not found. Source: `one-percent/lib/store.ts`, `lib/subject-scope.test.ts`, `OnePercentPage.tsx` (`key={initial.activeSubjectId}`).
- HTPB1-FR-15: A plan can be copied or downloaded. Status: Unknown. Acceptance: the copy and download controls exist and produce Markdown. Source: the README names them; the control text was not read.
- HTPB1-FR-16: A path's plan can be sent to Maps & Skills as a map. Status: Built. Acceptance: "Map this" opens the map editor with the path as the source. Source: `MapThisButton` in `PlanPanel.tsx` and `OnePercentWorkspace.tsx`.

## Non-functional requirements

- HTPB1-NF-01 (security): every path action checks identity on the server and never accepts an owner from the browser. Status: Built. Acceptance: a path id from another person returns not found. Source: `one-percent/actions/one-percent.ts` (`ownerOf`, `readScoped`), `lib/store.ts`.
- HTPB1-NF-02 (reliability): writes are locked per file, so two saves cannot interleave. Status: Built. Acceptance: two saves in quick succession keep both changes or one is refused. Source: `lib/store.ts`, `store.test.ts`. Not load-tested.
- HTPB1-NF-03 (honesty): the coach does not promise results, ranks or times, and does not invent facts, names or links. Status: Partial. Acceptance: a reply that promises a rank is a defect. Source: `lib/prompts.ts` (`COACH_INSTRUCTIONS`). The rule is a prompt instruction; output was not tested.
- HTPB1-NF-04 (AI transparency): the plan is labelled as AI-generated, with a health and money warning. Status: Built. Acceptance: "AI-generated plan. Check advice that affects your health or money." shows on the plan. Source: `PlanPanel.tsx`.
- HTPB1-NF-05 (privacy): the app says what goes to the model. Status: Partial. Acceptance: a note on the start form says which answers are sent. Source: none found in the read strings; the form has no such note. Open question.
- HTPB1-NF-06 (errors): actions return `{ ok, data }` or `{ ok: false, error }`, so production hides no error text. Status: Built. Acceptance: a failed call shows the message, not a stack. Source: `one-percent/types/index.ts` (`ActionResult`), `actions/one-percent.ts` (`attempt`).
- HTPB1-NF-07 (accessibility): the view switch is a labelled group with pressed state; the chat is a labelled log; status and error lines use live regions. Status: Built. Acceptance: the screen reader announces "Choose what to show" and "Conversation with the coach". Source: `OnePercentWorkspace.tsx`, `CoachChat.tsx`. Not run with a screen reader.
- HTPB1-NF-08 (retention): paths are kept until the person deletes them, subject to the version and practice-day limits. Status: Built. Acceptance: no code path removes a path without an action. Source: `lib/store.ts`.

## Open questions

- HTPB1-Q-01: Should the start form say which answers are sent to the AI model, as other apps do? The read found no such note.
- HTPB1-Q-02: The exact payload of each model call was not traced beyond the instruction texts.
- HTPB1-Q-03: The saved-paths list and the journey strip were read only from strings and the README.
