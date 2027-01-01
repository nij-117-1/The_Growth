# Extempore: flow

## Pages in order

1. Open the page (route `/communicate/extempore`). The Practise tab is shown first.
2. Practise tab: choose a topic, speak, review the take, self-rate, and compare with the AI rating.
   - Branch: topic from the AI (a new topic from the model).
   - Branch: own topic (typed by the person).
   - Branch: topic from a saved story (sent from "My stories").
3. Take review: the recording, the transcript, the self-rating, and the AI rating side by side or in sequence.
4. My stories tab: list of saved stories, add or change a story, delete a story, and "Practise" on a story, which returns to step 2 with that story as the topic.

## Page spec: Extempore (route `/communicate/extempore`)

### Identity

- Route: `/communicate/extempore`.
- Source: `webui/src/app/(authenticated)/communicate/extempore/page.tsx` (server component, `export default async function Page`), and `webui/src/features/practice/extempore/components/Extempore.tsx` (client component, marked `"use client"`).
- Route group: `(authenticated)`, not part of the URL.

### Purpose

Help the person practise speaking on a topic for a minute or two, hear themselves back, and compare their self-rating with an AI rating.

### Layout regions

1. Page header: the icon, the title "Extempore", and the header text.
2. Tab bar: "Practise" and "My stories", with a count beside "My stories".
3. Tab panel: the active tab's content.

### On-screen text

Page (`page.tsx`):

- Page title: "Extempore"
- Header description: "Get a topic, speak for a minute or two, hear yourself back, rate yourself, then compare with an AI rating."
- Metadata description: "Speak on a topic you choose or one the AI gives you. Listen back, rate yourself, then compare with an AI rating."

Tab bar (`Extempore.tsx`):

- Tab group label (screen reader): "Extempore sections"
- Tabs: "Practise", "My stories"
- Count beside "My stories": the number of saved stories.

Rating criteria (`features/practice/extempore/lib/rating.ts`), used in the self-rating and the comparison:

- "Clear point": "Could a listener say your main point in one sentence?"
- "Organised": "Did it have a start, a middle and an end?"
- "Confident delivery": "Steady pace, few fillers, no long freezes."
- "Time": "How close was it to the time you set?"

Story form (`features/practice/story-bank/components/StoryBank.tsx`), four parts, each with a hint and an example:

- "Scene": hint "Where and when.", example "Monday, 8am, the shop's card machine stops."
- "Problem": hint "What went wrong, or what you wanted.", example "Twenty people were waiting and nobody carried cash."
- "Turn": hint "What changed.", example "A regular offered to keep a list so people could pay later."
- "Point": hint "Why you are telling this.", example "People help more than we expect when we ask."

Story title validation (`features/practice/story-bank/lib/schema.ts`): "Give the story a short name."

Error messages from the actions (shown in the error area):

- Topic: "A topic is not available right now. Try again, or write your own."
- Rating: "The AI rating could not be made. Try again."
- Story limit (a thrown error in `upsertStory`, `lib/schema.ts`; how it is shown was not read): "You can keep up to 100 stories. Delete one first."

The full on-screen text of the Practise steps (`TopicStep`, `SpeakStep`, `TakeReview`) was not read; see open questions.

States:

- Empty stories: the "My stories" tab shows the story form with the examples above. The empty state text of the list was not read.
- Loading: the topic and rating requests show a pending state from the shared request hook. The exact wording in the Practise steps was not read.
- Error: topic and rating errors show the messages above, and the take is kept.
- Success: the AI rating contains per-criterion reasons and scores, the strongest point, and one next step (from the schema). How the take review displays them was not read (`TakeReview.tsx`).

Actions:

- Choose a topic (AI, own, or story): sets the topic and moves to speaking.
- Finish a take: logs it once in the activity log.
- Rate the take (AI): asks for a rating. The self-rating is not sent.
- "Practise" on a story (My stories): sets that story as the topic and switches to the Practise tab.
- Delete a story: removes it; if it was the topic being practised, the topic is cleared.

Data on this page: see [data.md](data.md).

## Open questions

- The topic step, the speaking step, and the take review buttons and messages were not read in full.
- The story list's empty-state text was not read.
