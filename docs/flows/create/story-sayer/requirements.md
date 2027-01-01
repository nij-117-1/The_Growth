# Story Sayer: requirements

Status key: **Built** (the code does it), **Partial** (some of it is done), **Not built** (asked for but missing), **Unknown** (could not be confirmed by reading the code).

## Functional

- **STORY-SAYER-FR-01: Start a story from a topic.** Status: Built.
  - Acceptance: with an active subject, entering a topic of 2 to 160 characters, a style, and optional notes, then "Tell me the story", creates a story with one chapter and opens it. Without an active subject, the start form is replaced by a link to choose a subject.
  - Source: `webui/src/features/learning/story-sayer/components/StartStoryForm.tsx`; `webui/src/features/learning/story-sayer/actions/threads.ts` (`startThreadAction`); `webui/src/features/learning/story-sayer/types/index.ts`.

- **STORY-SAYER-FR-02: Four story styles.** Status: Built.
  - Acceptance: the style choice offers exactly "Detective mystery", "Adventure quest", "Everyday workplace" and "Science fiction".
  - Source: `webui/src/features/learning/story-sayer/types/index.ts` (`STORY_STYLES`).

- **STORY-SAYER-FR-03: Continue with a new topic or a subtopic.** Status: Built.
  - Acceptance: "Continue the story" adds a chapter, attached as the next topic or as a subtopic of a chosen chapter; the new chapter is in order, at the end of the story.
  - Source: `webui/src/features/learning/story-sayer/components/ThreadView.tsx`; `webui/src/features/learning/story-sayer/actions/threads.ts` (`addChapterAction`).

- **STORY-SAYER-FR-04: Limit of 12 chapters.** Status: Built.
  - Acceptance: at 12 chapters, the add form is replaced by "This story is full. Start a new one for more topics."; the server refuses a thirteenth chapter with "A story holds 12 chapters. Start a new story to continue.".
  - Source: `webui/src/features/learning/story-sayer/types/index.ts` (`MAX_CHAPTERS`); `webui/src/features/learning/story-sayer/actions/threads.ts`.

- **STORY-SAYER-FR-05: Limit of 100 stories.** Status: Built.
  - Acceptance: when a person has 100 stories, starting another is refused with "You have 100 stories. Delete one to start another.".
  - Source: `webui/src/features/learning/story-sayer/lib/store.ts` (`insertThread`); `webui/src/features/learning/story-sayer/types/index.ts` (`MAX_THREADS`).

- **STORY-SAYER-FR-06: Facts are never rewritten by later chapters.** Status: Built.
  - Acceptance: adding a chapter leaves earlier chapters' facts, quotes and entities unchanged; the crux sheet says "New chapters add to this list and never rewrite it.".
  - Source: `webui/src/features/learning/story-sayer/lib/ledger.ts` (`sealFacts`, `cast`); `webui/src/features/learning/story-sayer/actions/threads.ts` (only the new chapter is appended).

- **STORY-SAYER-FR-07: Terms keep their persona.** Status: Built.
  - Acceptance: a term that already appears in the story keeps the persona name it got first; a draft that reuses a term gets only the new terms added.
  - Source: `webui/src/features/learning/story-sayer/lib/ledger.ts` (`newEntities`, `cast`).

- **STORY-SAYER-FR-08: Links must join known terms.** Status: Built.
  - Acceptance: a link whose end is not a known term is refused by the draft check (the model is asked to try again); links kept in the story always have both ends as known terms.
  - Source: `webui/src/features/learning/story-sayer/lib/ledger.ts` (`draftProblems`, `sealLinks`).

- **STORY-SAYER-FR-09: Later chapters join the story.** Status: Built.
  - Acceptance: from chapter 2, a draft is refused unless one link joins a new term to an earlier one, and unless the narrative names an earlier persona.
  - Source: `webui/src/features/learning/story-sayer/lib/ledger.ts` (`draftProblems`).

- **STORY-SAYER-FR-10: Fact quote check.** Status: Built.
  - Acceptance: each fact shows whether its quote is in the story; facts whose quote is not found are flagged "not clearly told in the story" on the crux sheet. The check shows that the sentence is in the story, not that the fact is true.
  - Source: `webui/src/features/learning/story-sayer/lib/ledger.ts` (`quoteInStory`); `webui/src/features/learning/story-sayer/components/Panels.tsx`.

- **STORY-SAYER-FR-11: Rewrite only the newest chapter.** Status: Built.
  - Acceptance: "Rewrite it" replaces the newest chapter with the person's correction; earlier chapters are unchanged. A story changed in another tab refuses the write.
  - Source: `webui/src/features/learning/story-sayer/actions/threads.ts` (`rewriteLastChapterAction`).

- **STORY-SAYER-FR-12: Remove only the newest chapter.** Status: Built.
  - Acceptance: "Remove it" asks for confirmation; it removes the newest chapter only; it is not offered when only one chapter exists.
  - Source: `webui/src/features/learning/story-sayer/components/ThreadView.tsx`; `webui/src/features/learning/story-sayer/actions/threads.ts` (`removeLastChapterAction`).

- **STORY-SAYER-FR-13: Story tabs.** Status: Built.
  - Acceptance: the story page has four tabs labelled "Story", "Crux sheet", "Connections" and "Recall"; a link with `?tab=recall` opens the Recall tab; an unknown tab value opens the Story tab.
  - Source: `webui/src/features/learning/story-sayer/lib/threads.ts` (`THREAD_TABS`, `parseThreadTab`); `webui/src/features/learning/story-sayer/components/ThreadView.tsx`.

- **STORY-SAYER-FR-14: Connections view with a term filter.** Status: Built.
  - Acceptance: the Connections tab lists the links; choosing a term shows only its links; "No connections to show." appears when none.
  - Source: `webui/src/features/learning/story-sayer/components/Panels.tsx` (`DotsPanel`).

- **STORY-SAYER-FR-15: Recall with questions and grades.** Status: Built.
  - Acceptance: the Recall tab lists the chapter questions and one "Connect the dots" question per link, with answers hidden until opened; four grade buttons "Again", "Hard", "Good" and "Easy" set the next review date, and show the next interval for each grade.
  - Source: `webui/src/features/learning/story-sayer/components/Panels.tsx` (`RecallPanel`); `webui/src/features/learning/story-sayer/actions/threads.ts` (`gradeThreadAction`).

- **STORY-SAYER-FR-16: Due stories first.** Status: Built.
  - Acceptance: stories whose review date has come show a "Review due" badge and a "Recall now" link, and appear in the "Due for review" panel (up to three, most overdue first).
  - Source: `webui/src/features/learning/story-sayer/lib/threads.ts` (`dueThreads`); `webui/src/app/(authenticated)/create/story-sayer/page.tsx`.

- **STORY-SAYER-FR-17: Stories belong to one master subject.** Status: Built.
  - Acceptance: stories of another subject are not listed, and cannot be opened or changed by id.
  - Source: `webui/src/features/learning/story-sayer/lib/threads.ts` (`visibleThreads`, `applyThreadChange`).

- **STORY-SAYER-FR-18: Delete a story with confirmation.** Status: Built.
  - Acceptance: "Delete story" asks "Delete the story “<title>”?" with the text "All its chapters and review history are deleted. This cannot be undone."; confirming removes the story and returns to the list.
  - Source: `webui/src/features/learning/story-sayer/components/ThreadView.tsx`; `webui/src/features/learning/story-sayer/actions/threads.ts` (`deleteThreadAction`).

- **STORY-SAYER-FR-19: Copy or download as Markdown.** Status: Built.
  - Acceptance: the story page's toolbar copies the story or downloads it as Markdown, with the cast, and per chapter its title, bridge, narrative, key facts and connections.
  - Source: `webui/src/features/learning/story-sayer/lib/ledger.ts` (`threadMarkdown`); `webui/src/features/learning/explainer/components/ResultActions.tsx`.

- **STORY-SAYER-FR-20: Sign-in required.** Status: Built.
  - Acceptance: both pages send a signed-out person to `/login`.
  - Source: `webui/src/features/learning/story-sayer/actions/threads.ts` (`session`); `webui/src/features/identity/lib/auth-guard.ts`.

- **STORY-SAYER-FR-21: Review export excludes questions and dates.** Status: Partial.
  - Acceptance: the Markdown export omits the recall questions and the review dates. Whether that is wanted is not stated in the code.
  - Source: `webui/src/features/learning/story-sayer/lib/ledger.ts` (`threadMarkdown`).

## Non-functional

- **STORY-SAYER-NFR-01: AI labels and disclosure.** Status: Built.
  - Acceptance: the story header says "AI-generated story. Check facts against a trusted source."; each form says what is sent to the model.
  - Source: `webui/src/features/learning/story-sayer/components/ThreadView.tsx`; `webui/src/features/learning/story-sayer/components/AiNote.tsx`.

- **STORY-SAYER-NFR-02: Concurrent changes are refused.** Status: Built.
  - Acceptance: a chapter written against an older story is not added; the person sees "This story changed in another tab. Reload the page and try again.".
  - Source: `webui/src/features/learning/story-sayer/actions/threads.ts` (`CHANGED`).

- **STORY-SAYER-NFR-03: Keep input on failure.** Status: Built.
  - Acceptance: failed start, add, rewrite, or grade keeps the typed text; the message shows in the alert line.
  - Source: `webui/src/features/learning/story-sayer/components/ThreadView.tsx`; `webui/src/features/learning/story-sayer/components/StartStoryForm.tsx`.

- **STORY-SAYER-NFR-04: Touch size.** Status: Built.
  - Acceptance: the chapter buttons, tabs and grade buttons are at least 44 px tall on phones.
  - Source: `webui/src/features/learning/story-sayer/components/ThreadView.tsx`; `webui/src/features/learning/story-sayer/components/Panels.tsx`.

- **STORY-SAYER-NFR-05: Prose length.** Status: Partial.
  - Acceptance: the AI is asked for 180 to 350 words per chapter; the code does not count or enforce the length.
  - Source: `webui/src/features/learning/story-sayer/lib/generate.ts` (`INSTRUCTIONS`).

- **STORY-SAYER-NFR-06: Retention.** Status: Unknown.
  - Acceptance: stories are kept until deleted; no retention period is set in code. Whether a period is wanted is not stated.
  - Source: `webui/src/features/learning/story-sayer/lib/store.ts`.

- **STORY-SAYER-NFR-07: Language.** Status: Unknown.
  - Acceptance: all on-screen text is English; no translation layer was found in the files read. The language the AI writes the story in was not checked.
  - Source: `webui/src/features/learning/story-sayer/components/ThreadView.tsx`.
