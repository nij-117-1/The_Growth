# Next Topics: requirements

Status key: Built, Partial, Not built, Unknown. Source paths are under `webui/src/`.

## Functional requirements

- **NEXTTOPICS-FR-01 (Built):** The learner can ask for two or three new topics, each with a reason.
  - Acceptance: with the model working, "Suggest topics" shows suggestions with reasons.
  - Source: `features/learning/topic-suggestions/actions.ts` (`suggestTopicsAction`), `schema.ts`.
- **NEXTTOPICS-FR-02 (Built):** Suggestions are not saved until the learner presses **Add … to my list**.
  - Acceptance: after generating, the saved list is unchanged until Add is pressed.
  - Source: `components/GenerateTopicsView.tsx`, `actions.ts` (`keepTopicsAction`).
- **NEXTTOPICS-FR-03 (Built):** Topics already on the saved list are not suggested again.
  - Acceptance: a topic already on the list does not appear in a new suggestion batch.
  - Source: `actions.ts` (filter by saved names).
- **NEXTTOPICS-FR-04 (Built):** The saved list can be ticked, searched, its reason edited, and topics removed.
  - Acceptance: "Mark topic {name} done", "Edit reason for {name}", and "Remove topic {name}" each work; removal asks "Remove this topic?" first.
  - Source: `components/TopicSuggestionsList.tsx`.
- **NEXTTOPICS-FR-05 (Built):** Done topics can be cleared after a confirm.
  - Acceptance: "Clear done topics?" must be confirmed before done topics are removed.
  - Source: `components/TopicSuggestionsList.tsx`.
- **NEXTTOPICS-FR-06 (Built):** "Break down a topic" suggests ordered subtopics from the subject and level, using finished roadmap items.
  - Acceptance: with a subject and level, "Suggest subtopics" shows a list; "Add to my topic list" keeps the ticked ones.
  - Source: `features/learning/subtopic-lister/actions.ts`, `components/SubtopicLister.tsx`.
- **NEXTTOPICS-FR-07 (Built):** `/learn/topic-suggestions/new` redirects to the list page.
  - Acceptance: opening the address lands on `/learn/topic-suggestions`.
  - Source: `app/(authenticated)/learn/topic-suggestions/new/page.tsx`.
- **NEXTTOPICS-FR-08 (Built):** The old address `/learning/next-topic-suggestor` redirects to `/learn/topic-suggestions`.
  - Acceptance: the redirect is listed in the navigation registry.
  - Source: `features/navigation/lib/app-categories.ts`.
- **NEXTTOPICS-FR-09 (Built):** Hand-off links fill another tool's form without generating or saving anything.
  - Acceptance: following `?tool=subtopics&topic=X` fills the breakdown field only.
  - Source: `components/TopicHandoffs.tsx`, `lib/handoffs.ts`.
- **NEXTTOPICS-FR-10 (Partial):** Hand-off targets for the 80/20 and Topic of the Day tools.
  - Acceptance: the links are built; the target apps' reception of the parameters was not checked here.
  - Source: `lib/handoffs.ts`.

## Non-functional requirements

- **NEXTTOPICS-NFR-01 (Built):** The user must be signed in; the list is stored per user.
  - Acceptance: actions read the signed-in identity on the server.
  - Source: `actions.ts`, `lib/store.ts`.
- **NEXTTOPICS-NFR-02 (Built):** The previous suggestions sent to the model are cut to the last 2,000 characters; on-screen names are at most 300 characters each and at most 20.
  - Acceptance: the limits are in `options.ts` and `actions.ts`.
- **NEXTTOPICS-NFR-03 (Unknown):** Retention of the saved list and the reasons written by the model.
  - Acceptance: a written retention rule exists. Not found in the code read.
- **NEXTTOPICS-NFR-04 (Unknown):** Phone layout and keyboard use in a real browser.
  - Acceptance: a manual test. Not run.
