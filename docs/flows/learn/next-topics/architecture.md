# Next Topics: architecture

## The parts

- **Page** (`webui/src/app/(authenticated)/learn/topic-suggestions/page.tsx`, server component): reads the identity, the master subject, the saved list, and the roadmaps; renders the tabs.
- **Redirect page** (`.../learn/topic-suggestions/new/page.tsx`): redirects to the list page.
- **Tabs shell** (`webui/src/features/learning/topic-suggestions/components/TopicsHubPage.tsx`, using the shared `ToolTabsHub`): the two tabs, "What next?" and "Break down a topic".
- **Generator** (`components/GenerateTopicsView.tsx`): the form, the optional fields, the loading box, and the suggestion review with **Add** buttons.
- **Saved list** (`components/TopicSuggestionsList.tsx`): search, ticks, the reason editor, remove, and clear done topics.
- **Up next card** (`components/UpNextCard.tsx`): shows the first topic not yet ticked.
- **Hand-offs** (`components/TopicHandoffs.tsx`, `lib/handoffs.ts`): links to other tools with their form filled.
- **Subtopic tool** (`webui/src/features/learning/subtopic-lister/components/SubtopicLister.tsx`, with `actions.ts`, `lib/`, `options.ts`): the breakdown form, the results, and the "Add to my topic list" action.
- **Server actions** (`topic-suggestions/actions.ts`): `loadTopicsAction`, `suggestTopicsAction`, `keepTopicsAction`, and the list changes. **Subtopic actions** (`subtopic-lister/actions.ts`): `listLearnedAction` and `suggestSubtopicsAction`.
- **Store** (`topic-suggestions/lib/store.ts`): reads and writes the saved list in the learner's data folder.
- **Pure logic** (`topic-suggestions/lib/`): input checks (`input.ts`), text and list normalising (`normalize.ts`, `text.ts`), the prompt input and the topic helpers (`topics.ts`), the hand-off links (`handoffs.ts`), and the schema and model instructions (`schema.ts`).
- **Shared drafts** (`topic-suggestions/hooks/useLocalDraft.ts`): keeps the generator's form in the browser.

## Server and browser split

- The browser shows the forms, the review, and the list. It sends the form values and the names of topics on screen.
- The server reads the saved list and the roadmaps, builds the prompt, calls the AI model, and writes the list.
- Why it matters: the saved list is the learner's data and is written only by the server; the AI key stays on the server.

## Request path

```
Generate (browser)
  → suggestTopicsAction (server action) with form values and shown topics
    → check the form (Check the form and try again.)
    → read the saved list and the history (last HISTORY_LIMIT characters)
    → runStructured (signed-in user's light AI model, tool suggest_topics)
    → drop topics already on the saved list
    → return 2 to 3 suggestions to the browser (not saved yet)
  → Add to my list (browser) → keepTopicsAction → append to the saved list

Break down (browser)
  → suggestSubtopicsAction with form values and shown subtopics
    → listLearnedAction (finished roadmap items for the subject)
    → runStructured (signed-in user's light AI model, tool suggest_subtopics)
    → return subtopics (Add to my topic list → keepTopicsAction)
```

## Connections to other apps

- **Study Plan** (`learn/roadmap`): the finished roadmap items are read for the breakdown. See [Study Plan](../study-plan/README.md).
- **80/20 Topics** and **Topic of the Day**: hand-off links only, which fill a form in those apps. See [80/20 Topics](../80-20-topics/README.md) and Topic of the Day (its folder is not written yet).
- **Master subject** (`features/master-subject`): the list, the roadmaps, and new topics are tied to the current subject.

## AI and external calls

- **Suggest topics (signed-in user's AI model, light tier)**: sent: the broader topic, the specific interest, what the learner already knows, the previous suggestions (the saved list and the topics on screen, cut to the last 2,000 characters), the custom input, the level, and a random seed. Returned: 2 to 3 topics, each with a reason. Failure: the error message from the AI step is returned to the page (or "Request failed." when the error has no message); the form values are kept.
- **Breakdown (signed-in user's AI model, light tier)**: sent: the subject, the level, the finished roadmap items (or "None" when there are none), the subtopics already suggested, the instructions, and a random seed. Returned: ordered subtopics. Failure: the same error handling.
- The loading text: "Finding topics. Your entries are with the AI model, so this can take a moment."
- **eu-compliance-review applies**: the learner's background and interests are sent to the AI model.
