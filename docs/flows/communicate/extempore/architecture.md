# Extempore: architecture

## Parts

- Route page: `webui/src/app/(authenticated)/communicate/extempore/page.tsx`. A server component. It checks identity, reads the person's stories, and renders the page header and the `Extempore` component.
- Page shell: the header uses `PageHeader` from `features/common/components/page-header`. The title is set with `SetPageTitle`.
- Tab shell: `webui/src/features/practice/extempore/components/Extempore.tsx`. Holds the two tabs, the chosen topic, the story list state, and the jump counter that restarts the topic step.
- Practise tab: `components/Practise.tsx` (steps and take flow), `components/TopicStep.tsx` (topic choice, and `storyTopic()` which turns a story into a topic), `components/SpeakStep.tsx` (recording), `components/TakeReview.tsx` (self-rating and AI comparison).
- My stories tab: `features/practice/story-bank/components/StoryBank.tsx`, with its schema in `features/practice/story-bank/lib/schema.ts` and its server actions in `features/practice/story-bank/actions.ts`.
- Server actions: `features/practice/extempore/actions.ts`. Three actions: log a finished take, get a new topic, and rate a take.
- Pure logic, each with a test file beside it where one exists: `lib/take.ts` (take shape, storage key names, conversion of older takes), `lib/rating.ts` (criteria, rating schema, comparison), `lib/topic.ts` (topic prompt and schema), `lib/progress.ts` (progress over takes).
- Shared library: `features/gym/studio/lib/takes.ts` keeps recordings in the browser (IndexedDB, database name `studio-takes`, separated by signed-in user).

## Server and browser split

- Browser: recording, playback, the timer and pauses, the transcript text, the self-rating, the tab switch, and the story editing form. Takes and their audio stay in the browser.
- Server: the identity check, the topic model call, the rating model call, the story store, and the activity-log write.

## Request path

```text
Page load → validateIdentity → readUserData("story-bank") → readStories → page renders Extempore with the stories
New topic → newTopicAction → validateIdentity → zod check (avoid list) → getLlmForCurrentUser → runStructured (topic) → result
Rate take → rateTakeAction → validateIdentity → zod check → getLlmForCurrentUser → runStructured (rating, reasoning first) → result
Take finished → logExtemporeAction → validateIdentity → check that the id is a UUID → logDone
Story saved → story-bank action → updateUserData("story-bank") → readStories
```

## Connections to other apps

- Reads and writes the story store (`story-bank`), which is the only data this app keeps on the server besides the activity log.
- Writes one activity-log entry per finished take, key prefix `practice:extempore:`, source "practice", area "craft", proof "session", label "Extempore take".
- The old Speech Rehearsal takes are converted on read (`fromLegacy` in `lib/take.ts`), so older recordings remain visible.
- Linked from the Say It Straight speaking timer and from the Career page.

## AI and external calls

- What runs on the server: the topic call and the rating call. Both use `getLlmForCurrentUser` and `runStructured` (the topic call at a higher temperature for variety, the rating call at a low temperature).
- What user data is sent to the model:
  - Topic call: the list of recently used topics (the "avoid" list, up to 10 entries, each up to 200 characters).
  - Rating call: the topic, the transcript (up to 8000 characters, typed or transcribed), the spoken seconds, the target seconds, the list of pauses of two seconds or more, and the filler words found in the transcript.
  - The self-rating is never sent, so the AI rates on its own.
- What comes back: a topic with an optional one-line angle, or a rating with reasons, four scores from 1 to 5, the strongest point, and one next step.
- On failure: the topic and rating failures return the messages listed in `flow.md` (the error messages under the page spec). The transcript is kept on the take.
- Personal data: yes. Transcripts and stories can contain personal details. "eu-compliance-review applies" because the person's speech text and stories are sent to a model.
