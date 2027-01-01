# Everyday Phrases: architecture

See `README.md`. Platform context: `../../../webui/architecture.md`.

## Parts

- **Page (server)**: `webui/src/app/(authenticated)/linguistic/everyday/page.tsx`. Reads the `place` query value and the practised places (from learner memory), and renders the client view. Errors from the profile read are ignored on a first visit.
- **Place view and list (client)**: `features/linguistic/everyday/components/EverydayPage.tsx` (the two-column layout and the empty state), `PlaceList.tsx` (the twelve places, the progress line, the "Snap something here" link), and `PlaceDetail.tsx` (loads the set for the open place and shows it).
- **Set sections (client)**: `LineSection.tsx` (one titled list of lines, with optional collapsible sections and the "You can say" answers).
- **Self-check (client)**: `SelfCheck.tsx` (the six-question quiz; marks each answer in the browser and saves wrong answers and the finished practice).
- **Server action**: `features/linguistic/everyday/actions/situation.ts` (`situationAction`). Returns `{ ok, data }` or `{ ok: false, error }`.
- **Pure rules**: `lib/situation.ts` (the set's schema and the model instructions), `lib/quiz.ts` (builds the six questions and the wrong choices), `lib/progress.ts` (counts practised places and the next stop).
- **Shared**: `features/linguistic/shared/run.ts` (model call), `shared/cache.ts` (keeps the set per user), `shared/places.ts` (the twelve places), `features/linguistic/memory/actions.ts` (records mistakes and practice), `features/linguistic/words/components/SaveWordButton.tsx` (save a line to My Words), and `features/voice/components/ListenButton.tsx` (read a line aloud).

## Server and browser split, and why it matters

- The model call and the saved set are on the server. The browser receives the set and builds the quiz itself; marking happens in the browser and is not sent to the model.
- The practised list comes from the server with the page, so the list stays right after a reload.
- Wrong quiz answers are saved as mistakes on the server as they happen; the finished practice is saved once at the end.

## Request path

```
Page (server) → practised places (learner memory) → EverydayPage (browser)
Open a place → PlaceDetail loads once → situationAction { placeId, fresh: false }
               → pair (server) → cachedContent "linguistic-situations"
               → saved? return it; else runEngine → model tool "prepare_place" → save → return
Check yourself → buildQuiz (browser) → answers marked in browser
               → wrong answer → recordMistakeAction (activity "situation")
               → last question → recordPracticeAction (activity "situation", topic = place id)
               → router.refresh → practised list updates
Make a fresh set → situationAction { fresh: true } → new model call with a random seed; saved copy replaced
```

## AI and external calls

- **Set** (`prepare_place`): sends the target and native language, level, goal (from the saved pair), the place title and its "can do" line, and, for a fresh set only, a random seed. Returns six to twelve words, five to ten phrases, three to six replies (each may have an answer to say back), two to five signs and one manners tip. Temperature is 0.6. Saved per user in `linguistic-situations`.
- **Failure**: the place view shows the readable error in an alert box with "Try again" (shown when no set is loaded). Other server errors show "Something went wrong. Please try again." The browser's failure text is "Could not reach the server. Please try again."
- **Labelling**: the place header says the content is AI-generated and that the place, pair, level and goal are sent to an AI model.
- **eu-compliance-review applies**: the pair and the place go to the model; the set and mistakes are stored.

## Connections to other apps

- Reads the practice list that Daily Language Lesson writes (but only counts activity `situation`; see README Open questions).
- Writes to My Words (saved lines, and the lines of missed quiz items as mistakes).
- Links to Snap (`../snap/`) and Language Roleplay (catalogue app, documented elsewhere).
