# Story Sayer: architecture

Story Sayer writes stories with an AI model, then keeps the facts in code. The model writes the prose and proposes the facts, the cast, and the links. Code decides what is kept, checks that the new chapter joins the story it was written for, and controls the review schedule.

## The parts

- **List page** (`webui/src/app/(authenticated)/create/story-sayer/page.tsx`): a server page. Reads the stories of the active subject, works out which are due, and renders the start form (or the link to choose a subject), the due panel, and the story cards.
- **Story page** (`webui/src/app/(authenticated)/create/story-sayer/[id]/page.tsx`): a server page. Reads one story (or shows not-found), the current time, and the tab from the address, and renders the story view.
- **Start form** (`webui/src/features/learning/story-sayer/components/StartStoryForm.tsx`): client. Topic, style, optional notes, and the start button.
- **Story view** (`webui/src/features/learning/story-sayer/components/ThreadView.tsx`): client. Header, the four tabs, the add-topic form, the chapter list, and the delete confirmation.
- **Panels** (`webui/src/features/learning/story-sayer/components/Panels.tsx`): client. The crux sheet, the connections view, and the recall view with the grade buttons.
- **AI note** (`webui/src/features/learning/story-sayer/components/AiNote.tsx`): the fixed note that the text is AI-generated and what is sent.
- **Story actions** (`webui/src/features/learning/story-sayer/actions/threads.ts`): server actions for start, add chapter, rewrite the latest chapter, remove the latest chapter, grade, and delete. Each checks the sign-in and reads the active subject; start refuses when no subject is active.
- **Model writer** (`webui/src/features/learning/story-sayer/lib/generate.ts`): server-only. Builds the instructions and the input sections, makes the structured AI call (up to three attempts), checks the draft, and returns a chapter.
- **Ledger rules** (`webui/src/features/learning/story-sayer/lib/ledger.ts`): pure rules that keep the facts. Checks the draft's links and persona names, decides which cast entries are new, sets each fact's "in the story" flag, and writes the Markdown export.
- **Thread rules** (`webui/src/features/learning/story-sayer/lib/threads.ts`): pure rules. Filters stories to the active subject, sorts the due ones, reads the tab from the address, and applies one change to one story.
- **Story store** (`webui/src/features/learning/story-sayer/lib/store.ts`): server-only. Reads and writes the person's file of stories, under a lock for each write.
- **Story types** (`webui/src/features/learning/story-sayer/types/index.ts`): the data shapes and limits (12 chapters, 100 stories, 160 characters per topic, 6000 for notes, 600 for a correction).
- **Shared review scheduler** (`webui/src/features/learning/memory-revision/lib/scheduler.ts`): the rule that sets the next review date from the grade. Also used by Spaced Revision.
- **Shared result actions** (`webui/src/features/learning/explainer/components/ResultActions.tsx`): copy and download-as-Markdown toolbar.

## Server and browser split

- **Server:** the stories, the rules that keep facts, the AI call, the review schedule, and the subject check. Every change is a locked read and write of the person's file, so two tabs cannot corrupt a story.
- **Browser:** the forms, the tab choice, the chapter list, and the grade buttons. Each action returns the updated story, which replaces the one on screen.

Why it matters: the facts and the "in the story" checks are made on the server. The browser cannot change them.

## How a chapter is made

The writer sends the model: the style, the chapter number, the cast so far (name, persona, meaning), the facts already established, the connections so far, the previous chapter's title and narrative, the parent chapter (for a subtopic), the topic, the person's notes, and any correction. The model must return:

- a plan, a story title, a chapter title, and a one-sentence bridge;
- the narrative (prose, no headings);
- 2 to 8 facts, each with one sentence copied from the narrative;
- the key terms (entities), each with a persona (a short name that must appear in the narrative);
- 2 to 6 links between terms, each with a relation and a reason;
- 1 to 6 questions with answers;
- up to 4 next topics.

Before the chapter is kept, the draft is checked in code:

- Every link must name a known term (an earlier one or one in this chapter).
- From chapter 2 on, at least one link must join a new term to an earlier one.
- From chapter 2 on, the narrative must bring back at least one earlier persona by name.

A failed check makes the model try again (up to three attempts). If all three fail, the person sees "The chapter could not be written." with the reason.

After the draft passes:

- Facts are kept as the model wrote them. Each fact's "in the story" flag is set in code: true only if its quote (at least 8 characters, end punctuation removed) appears in the narrative.
- Only terms that are new to the story are added to the cast. A term keeps the persona it got first.
- A link is kept only when both ends are known terms; the ends are renamed to the story's own spelling.

Earlier chapters are never changed by a later chapter. The only change allowed to a chapter is "Rewrite it", which replaces the newest chapter only.

## Request paths

```
Start a story
  → start form (browser) → startThreadAction (server) → validates sign-in and subject
  → model writer → AI structured call (up to 3 tries) → checks the draft
  → keeps the first chapter → saves a new story (locked write) → opens the story page
Continue the story (add a chapter)
  → story view → addChapterAction → reads the story → model writer with the prior chapters
  → checks the draft → saves only if the story's last chapter is still the one it was written against
  → updates the story page
Rewrite the latest chapter
  → rewriteLastChapterAction → model writer with the correction → saves only the newest chapter
Grade the recall
  → Recall panel → gradeThreadAction → review schedule from the shared scheduler → saves the new due date
Delete the story
  → confirmation → deleteThreadAction → removes the story under the lock → list page
```

## Connections to other apps

- **Spaced Revision** (`/remember/spaced-revision`): shares the review scheduler rules. Whether Spaced Revision lists Story Sayer stories was not checked.
- **Master subject** (chosen on `/learn`): decides which stories a person sees, and is sent to the AI model as context.
- **Create category** (`/create`): the home of this app in the navigation.

## AI and external calls

**What runs on the server**

- One structured AI call per chapter (start, add, or rewrite). Temperature 0.7. Up to three attempts when the draft fails the checks.
- The call's instructions ask for accuracy, no change to earlier facts, and no restated facts. The instructions also ask for prose of 180 to 350 words; the code does not count words.

**What user data is sent**

- The topic, the style, the person's notes (up to 6000 characters), the story's title, cast, facts, connections, and the previous chapter's text, the parent chapter text if any, and the correction (up to 600 characters).
- The master subject's details are added to the model request by the shared learning runner, so the goals, limits, and injuries in the subject profile reach the model.

**What comes back**

- The structured chapter described above. Stored only after the checks pass.

**What the person sees on failure**

- "The chapter could not be written." and the reason, with the story unchanged.
- If the story changed in another tab during the call: "This story changed in another tab. Reload the page and try again."
- If no model profile is set: "Add a model profile in Settings > AI, or ask an admin to configure a shared key."

**Labels**

- The header says "AI-generated story. Check facts against a trusted source."
- The AI note under each form says the topic, notes, this story and the master subject are sent to the model, and asks the person to check facts against a trusted source.

`eu-compliance-review` applies: the notes and the story text are personal content stored per person and sent to the AI model, and the app has an export and a delete.
