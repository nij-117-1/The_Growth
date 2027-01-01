# Extempore: requirements

## Functional requirements

- EXT-FR-01: The person can get a new impromptu topic from the AI, avoiding recent topics. Status: Built. Acceptance: the topic action returns one topic that is not in the avoid list. Source: `features/practice/extempore/actions.ts` (`newTopicAction`).
- EXT-FR-02: The person can type their own topic. Status: Built. Acceptance: a topic with source "own" is created. Source: `features/practice/extempore/lib/take.ts` (`Topic`, source `own`).
- EXT-FR-03: The person can practise a saved story as the topic. Status: Built. Acceptance: "Practise" on a story sets the topic and opens the Practise tab. Source: `components/Extempore.tsx` (`onPractise`).
- EXT-FR-04: Deleting the story being practised clears the topic and returns to the topic step. Status: Built. Acceptance: the topic is cleared when its story is removed from the list. Source: `components/Extempore.tsx` (`changeStories`).
- EXT-FR-05: The person can rate a take on four criteria, and the AI rating is requested separately. Status: Partial. Acceptance: the self-rating is not sent to the model. Source: `actions.ts` (`rateRequest` has no self field). The self-rating UI (`components/TakeReview.tsx`) was not read in full, so the order of steps is unconfirmed.
- EXT-FR-06: The AI rating gives a reason before each score, on a 1 to 5 scale. Status: Built. Acceptance: each score is after its reasoning field in the schema. Source: `lib/rating.ts` (`extemporeRatingSchema`, `RATING_ORDER`).
- EXT-FR-07: Each finished take is logged once, without audio or text. Status: Built. Acceptance: one activity-log entry with the take id. Source: `actions.ts` (`logExtemporeAction`).
- EXT-FR-08: Takes stay in the browser and are not sent to the server as audio. Status: Built. Acceptance: no audio is sent in any action. Source: `lib/take.ts` header, `features/gym/studio/lib/takes.ts`.
- EXT-FR-09: Older Speech Rehearsal takes and stories remain reachable from this app. Status: Built. Acceptance: old Speech Rehearsal and Story Bank addresses redirect here. Source: `webui/src/app/(authenticated)/practice/speech-rehearsal/page.tsx`, `.../practice/story-bank/page.tsx`, `lib/take.ts` (`fromLegacy`).
- EXT-FR-10: The person can add, change and delete up to 100 stories, with a short name required. Status: Built. Acceptance: saving a story without a title shows "Give the story a short name."; the 101st story is refused. Source: `features/practice/story-bank/lib/schema.ts`, `actions.ts`.
- EXT-FR-11: A shape suggestion for a story changes only the four parts, never the title or history. Status: Partial. Acceptance: the title and `told` list are unchanged after a suggestion is applied. Source: `features/practice/story-bank/lib/schema.ts` (`applyShape`). The action that calls it was not read.
- EXT-FR-12: Switching tabs does not lose a take being recorded. Status: Built. Acceptance: both tab panels stay mounted. Source: `components/Extempore.tsx` comment and `hidden` attribute.

## Non-functional requirements

- EXT-NF-01 (security): Every action checks identity on the server with `validateIdentity()` before it runs. Status: Built. Source: `actions.ts` and `page.tsx`.
- EXT-NF-02 (privacy): The self-rating and the audio are not sent to the model; the transcript and the topic are. Status: Built. Source: `actions.ts` (`rateRequest`). The privacy note shown to the person was not read.
- EXT-NF-03 (accessibility): Tabs use the ARIA tab pattern, and touch targets are at least 44 pixels on phones and tablets. Status: Built. Source: `components/Extempore.tsx`, `communicate/layout.tsx`. Not tested with a screen reader or a browser.
- EXT-NF-04 (limits): The transcript sent to the model is at most 8000 characters; the topic list sent to the model is at most 10 items. Status: Built. Source: `actions.ts` (`MAX_TRANSCRIPT_CHARS`, `topicRequest`).
