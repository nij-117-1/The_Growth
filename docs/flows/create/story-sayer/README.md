# Story Sayer (`/create/story-sayer`)

## Summary

Story Sayer teaches a topic as a story. The person gives a topic (for example "FastAPI"), and the AI writes the first chapter of a story that explains it. Later topics, and subtopics of earlier chapters, continue the same story. Beside the story, the app keeps a **crux sheet** (the plain facts and the cast of characters), a **connections** view (how the terms link), and a **recall** view (questions to answer from memory, with a review schedule). Each story is kept for the active master subject (the subject the person is studying, chosen on the Learn page).

Terms used here:

- **Story (thread):** one growing story, with up to 12 chapters.
- **Chapter:** one part of the story, teaching one topic.
- **Crux:** the facts of a story, kept as plain statements. New chapters add facts and never rewrite old ones.
- **Cast (persona):** each real term is given a short character or object name in the story. A term keeps its persona once it has one.
- **Connection (link):** a short statement that joins two terms, for example "Depends on".
- **Recall:** answering questions from memory, then grading how well the person remembered the story. The grade sets the next review date.

## Where it is reached

- **Navigation board:** Create category, "Practise" group, item "Story Sayer" (`webui/src/features/navigation/lib/app-categories.ts`).
- **Every URL:**
  - `/create/story-sayer`: the list of stories and the start form. Page file: `webui/src/app/(authenticated)/create/story-sayer/page.tsx`.
  - `/create/story-sayer/<id>`: one story, with an optional `?tab=` set to `story`, `crux`, `dots`, or `recall`. Page file: `webui/src/app/(authenticated)/create/story-sayer/[id]/page.tsx`. An unknown or another subject's id shows the not-found page.
- **Redirects:** `/learning/story-sayer/:path*` moves to `/create/story-sayer/:path*` (`webui/next.config.ts`). The old address is also listed in the legacy-path map in `webui/src/features/navigation/lib/app-categories.ts`.
- **Deep link:** "Recall now" on the list and on a story opens `/create/story-sayer/<id>?tab=recall`.
- **Code location:** the app's code lives in `webui/src/features/learning/story-sayer/`, although the pages sit under Create. The feature's own README is at `webui/src/features/learning/story-sayer/README.md`.

## Sub-apps, tabs, and modes

Inside one story, there are four tabs:

- **Story:** the chapters in order, the correction box, and the "Rewrite it" and "Remove it" actions. Shows the tab label "Story".
- **Crux sheet:** the facts by chapter, and the cast. Tab label "Crux sheet".
- **Connections:** the links between terms, with a filter to show the connections of one term. Tab label "Connections".
- **Recall:** the questions, answers hidden until opened, and the grade buttons. Tab label "Recall".

The list page has no tabs. It has a "Due for review" panel, the "Your stories" list, and a "Start a new story" disclosure once stories exist.

## Access

- The pages call `validateIdentity()` and read the active master subject. Without an active subject, the list page shows "Choose a master subject" with a link to `/learn`, and the start form is not shown.
- Stories are filtered to the active subject. A story from another subject cannot be opened or changed, even with its id.
- The AI parts need the person's own AI model profile. Without one, the person sees "Add a model profile in Settings > AI, or ask an admin to configure a shared key."

## Exits and outcomes

- **Start a story:** creates the first chapter and opens the story.
- **Continue the story:** adds a chapter (next topic or subtopic of a chapter).
- **Rewrite the latest chapter:** replaces only the newest chapter, with the person's correction.
- **Remove the latest chapter:** removes the newest chapter (not the first).
- **Grade the recall:** sets the next review date. Grades are "Again", "Hard", "Good" and "Easy".
- **Delete the story:** removes the whole story and its review history. Asks for confirmation.
- **Export or copy:** the story page's toolbar (shared `ResultActions`) copies the story or downloads it as Markdown. The Markdown holds the cast, and for each chapter its title, bridge, narrative, key facts, and connections (see [data.md](data.md)).

## Open questions

- The pass/fail of a recall grade is not checked by the app. The grade is the person's own judgement.
- The chapter length requested from the AI (180 to 350 words) is in the instructions only; the code does not count words. Not confirmed in practice.
- The Markdown export does not include the questions or the review dates (checked in the export function; not a bug report, but worth knowing).
- Phone layout was read from class names, not rendered.

## Index

- [architecture.md](architecture.md): parts, the AI writer, the rules that protect the facts, and the request paths.
- [flow.md](flow.md): the list page, the story page, and its tabs.
- [design.md](design.md): layout, patterns, and the differences from the UI rules.
- [data.md](data.md): the stored story, its chapters and its review fields.
- [requirements.md](requirements.md): what the app must do, with status and checks.
