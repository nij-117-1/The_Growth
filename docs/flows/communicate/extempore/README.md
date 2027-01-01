# Extempore

## Summary

Extempore is a speaking practice tool. The person gets a topic (from the AI, from their own choice, or from a saved story), speaks for a minute or two, hears the recording back, rates themselves on four criteria, and then compares their rating with an AI rating of the same take. The person can also keep a "My stories" list of true stories they want to tell well, and practise telling one of them.

The page title is "Extempore". The page header text is "Get a topic, speak for a minute or two, hear yourself back, rate yourself, then compare with an AI rating."

## Where it is reached

- Navigation board: category Communicate, section "Start here", as "Extempore". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- URL: `/communicate/extempore`. Page file: `webui/src/app/(authenticated)/communicate/extempore/page.tsx`.
- Old addresses: `/practice/extempore` and everything under it go to `/communicate/extempore` (`webui/next.config.ts`). The old `/practice/speech-rehearsal` and `/practice/story-bank` pages redirect to `/communicate/extempore` (`webui/src/app/(authenticated)/practice/speech-rehearsal/page.tsx`, `.../practice/story-bank/page.tsx`).
- Also reached from the Career board: the "Public speaking" topic links here (`webui/src/features/career/lib/board.ts`).

## Sub-apps, tabs, and modes

- Practise (tab, default): topic choice, speaking, the take review with self-rating and AI rating. Shares the parent's data and design. Its parts are in `features/practice/extempore/components/` (`Practise.tsx`, `TopicStep.tsx`, `SpeakStep.tsx`, `TakeReview.tsx`).
- My stories (tab): a list of saved stories with a form to add or change one. A story can be sent to Practise as the topic. Shares the parent's data and design. Component: `features/practice/story-bank/components/StoryBank.tsx`.
- The tab count: the "My stories" tab shows how many stories are saved.
- Both tabs stay mounted, so a take that is being recorded is not lost when the person switches tabs (comment in `Extempore.tsx`).

## Access

- The page checks identity on the server with `validateIdentity()` and reads the person's stories on the server (`page.tsx`).
- Each server action calls `validateIdentity()` first. Topic and rating actions, and the take log action, take the owner from there (`features/practice/extempore/actions.ts`).
- Takes (recordings) are kept only in this browser and are tied to the signed-in user.

## Exits and outcomes

- Sending a story to Practise changes the topic, starts a new take, and moves to the Practise tab.
- Deleting the story being practised clears the topic and returns the person to the topic step.
- A finished take is logged once in the activity log with only a random take id (`logExtemporeAction`).
- AI rating failures return a plain message: "The AI rating could not be made. Try again." Topic failures return "A topic is not available right now. Try again, or write your own."

## Open questions

- The speaking step, the topic step, and the take review were not read in full. Their on-screen text is not listed in `flow.md` except where read.
- The microphone and recording behaviour was not run in a browser; it is described from the shared take library only.
- Phone layout was not run.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the AI calls.
- [flow.md](flow.md): the two tabs, their steps, and their on-screen text.
- [design.md](design.md): layout, patterns, and interaction rules.
- [data.md](data.md): the stored records and their fields.
- [requirements.md](requirements.md): the requirements and their status.

Related apps: [Say It Straight](../say-it-straight/README.md) (its speaking timer links to this app).

Shared architecture: [../../../webui/architecture.md](../../../webui/architecture.md).
