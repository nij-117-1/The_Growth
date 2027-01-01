# Debate: requirements

## Functional requirements

- DEB-FR-01: The person can set a topic, the opponent's archetype, speech style, intensity, influences and side, and start a debate. Status: Built. Acceptance: starting creates two personas and opens the Argue step. Source: `components/pages/DebatePage.tsx` (`start`), `actions/index.ts` (`createPersonaAction`), `types/index.ts` (`PersonaFormSchema`).
- DEB-FR-02: A topic is required, with a message if it is empty. Status: Built. Acceptance: an empty topic shows "Type a topic, or press Surprise me." Source: `types/index.ts`.
- DEB-FR-03: "Surprise me" picks a preset topic without a model call. Status: Built. Acceptance: the topic is filled from a preset. Source: `components/fields/DebateTopicField.tsx`.
- DEB-FR-04: The person can argue a side, or both sides, with typed statements or AI-written statements. Status: Built. Acceptance: the statement list shows each statement's side and origin (typed or AI). Source: `types/index.ts` (`userSides`, `DebateStatementSchema`), `lib/turn.ts`.
- DEB-FR-05: Each typed statement can receive a coach note with a 1 to 5 rating. Status: Built. Acceptance: a coach note with strength, weakness and suggestion is attached to the statement. Source: `actions/index.ts` (`coachDebateStatementAction`), `lib/coach.ts`, `types/index.ts` (`CoachNotesSchema`).
- DEB-FR-06: The opponent replies turn by turn, and its argument is shown in the chat while its notes are kept apart. Status: Built. Acceptance: `spoken_argument` is the only text in the chat. Source: `types/index.ts` (`DebateTurnResponseSchema`), `lib/turn.ts` (`runDebateTurn`).
- DEB-FR-07: The judge gives two scores from 0 to 10, a winner, the strongest and weakest argument, and the reasons. Status: Built. Acceptance: the verdict has all fields of `JudgeResponseSchema`. Source: `types/index.ts`, `lib/generate.ts`.
- DEB-FR-08: A judged debate is kept in the record, and replacing or clearing a debate archives its verdict first. Status: Built. Acceptance: the record lists the verdict after a new debate starts. Source: `components/pages/DebatePage.tsx` (`archiveVerdict`), `lib/record.ts` (`getDebateRecord`).
- DEB-FR-09: The record lists up to 10 judged debates across the person's debate sessions. Status: Built. Acceptance: the list has at most 10 entries. Source: `lib/record.ts` (`MAX_LISTED`).
- DEB-FR-10: The person can keep several named debate sessions. Status: Built. Acceptance: each session has its own state. Source: `webui/src/app/(authenticated)/communicate/debate/page.tsx` (`ToolSessions`), `features/sessions/components/tool-sessions.tsx`.
- DEB-FR-11: Debates without a verdict do not appear in the record. Status: Built. Acceptance: a session with no verdict adds no record entry. Source: `lib/record.ts` (`current.data.verdict` check).
- DEB-FR-12: Each topic idea and topic improvement comes from the model on request. Status: Partial. Acceptance: ideas have at least three items. Source: `types/index.ts` (`TopicSuggestionsResponseSchema`), `lib/topics.ts`. The buttons that call these were not read.

## Non-functional requirements

- DEB-NF-01 (security): The record action validates identity on the server before it reads any session. Status: Built. Source: `actions/index.ts` (`validateIdentity`), `lib/record.ts`. Other actions were not read for their identity checks; status for them is Unknown.
- DEB-NF-02 (AI transparency): Statements are marked typed or AI-generated, and the coach and judge results are AI output. Status: Built. Source: `types/index.ts` (`source`).
- DEB-NF-03 (data limits): The history sent to the model and the coach context are capped (10 earlier statements for coaching, 4000 characters each). Status: Built. Source: `types/index.ts` (`CoachRequestSchema`).
- DEB-NF-04 (retention): Past verdicts are kept up to 50 entries per session. Status: Built. Source: `components/pages/DebatePage.tsx` (`slice(0, 50)`).
- DEB-NF-05 (layout): Touch targets are at least 44 pixels on phones and tablets through the shared communication layout. Status: Built. Source: `communicate/layout.tsx`. Not measured in a browser.
