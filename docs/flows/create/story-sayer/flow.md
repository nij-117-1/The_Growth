# Story Sayer: flow

## Steps

1. **Open the list.** The person opens `/create/story-sayer`. If stories are due, the "Due for review" panel is at the top. The person's stories follow, earliest review first.
2. **Start a story.** With no stories, the start form is at the top. The person enters a topic, picks a style, optionally adds notes, and taps "Tell me the story". The app opens the new story.
3. **Read the story.** The story page opens on the Story tab. The person reads the chapters, then looks at the crux sheet or the connections if they want the facts or links.
4. **Extend or fix.** The person adds a topic or subtopic, rewrites the newest chapter with a correction, or removes the newest chapter.
5. **Recall.** The person opens the Recall tab (or "Recall now"), retells the story from memory, opens each question, and grades the recall. The grade sets the next review date.
6. **Delete.** The person can delete the whole story, after confirming.

**Branches**

- No active master subject → the list shows the link "Choose a master subject" (to `/learn`) instead of the start form.
- Story due → a "Review due" badge, the "Recall now" button, and the story at the top of the due panel.
- Story full (12 chapters) → "This story is full. Start a new one for more topics." replaces the add form.
- Only one chapter → "Remove it" is not shown.
- The story was changed in another tab → the action fails with a message and the person reloads.
- Unknown story id, or a story of another subject → the not-found page.
- Unknown tab value in the address → the Story tab opens.

## Page: Story Sayer (list)

**Identity**

- Route: `/create/story-sayer`.
- Source: `webui/src/app/(authenticated)/create/story-sayer/page.tsx` (server page), with `webui/src/features/learning/story-sayer/components/StartStoryForm.tsx` (client).
- Route group `(authenticated)` removed from the URL.
- Metadata title: "Story Sayer | Learning". (The app's code is in the learning folder.)

**Purpose**

Show what is due, show the person's stories, and start a new one.

**Layout regions**

1. Header: the title and description.
2. Start form (only when there are no stories). Otherwise a disclosure at the bottom.
3. "Due for review" panel (only when something is due).
4. "Your stories" list, or the empty state.
5. "Start a new story" disclosure (only when stories exist).

**On-screen text**

Source: `webui/src/app/(authenticated)/create/story-sayer/page.tsx`; `webui/src/features/learning/story-sayer/components/StartStoryForm.tsx`; `webui/src/features/learning/story-sayer/components/AiNote.tsx`.

- Header title: "Story Sayer".
- Header description: "Learn a topic as a story, then keep adding topics to it. The facts and how they connect sit beside the story, so you can check and recall them."
- No subject: "Choose a master subject" (link to `/learn`) followed by " to start a story.".
- Due panel:
  - Heading: "Due for review".
  - Each due story (up to three): its title and a "Recall now" button.
- Stories:
  - Heading: "Your stories".
  - Empty state: title "No stories yet"; text "Start with FastAPI, then add Dependency Injection, Pydantic validation and async database sessions.".
  - Each story card: title; a "Review due" badge when due; a line "N chapter" or "N chapters" followed by " · " and either "Recall it today" (when due) or "Next review in <interval>"; then the topics joined with " → ".
- "Start a new story" disclosure summary (when stories exist).
- Start form:
  - Heading: "Start a story".
  - Label "Topic"; the field starts with "FastAPI".
  - Label "Story style"; choices "Detective mystery", "Adventure quest", "Everyday workplace", "Science fiction".
  - Line "Try:" with example buttons "FastAPI", "Dependency Injection", "Pydantic validation", "Async database sessions". The pressed one is marked.
  - Disclosure "Add your own notes (optional)"; the textarea placeholder "Paste notes or docs. The facts in the story will come from them.".
  - Button "Tell me the story"; while writing: "Writing chapter 1…" (also announced as "Writing chapter 1").
  - AI note: "AI-generated. Your topic, notes, this story and your master subject are sent to your AI model. Check facts against a trusted source."

**States**

- **Empty:** the start form and the "No stories yet" box.
- **Loading (start):** the button shows "Writing chapter 1…" and the form fields are disabled.
- **Error (start):** the message appears under the form; input is kept. Messages: "Could not reach the server. Your input is kept, so try again." (network), or the server's message, such as "Choose a master subject first from the Learn page." or "You have 100 stories. Delete one to start another.".
- **Success (start):** the app opens the new story page.

**Actions**

- "Recall now" (due panel): opens the story on the Recall tab.
- Story card: opens the story.
- Example chip: sets the topic. No save.
- "Tell me the story": starts a story. Needs a topic of at least 2 characters.
- "Start a new story" disclosure: shows the form.

## Page: one story

**Identity**

- Route: `/create/story-sayer/<id>`, with an optional `?tab=` set to `story`, `crux`, `dots`, or `recall`.
- Source: `webui/src/app/(authenticated)/create/story-sayer/[id]/page.tsx` (server page), with `webui/src/features/learning/story-sayer/components/ThreadView.tsx` (client), and `webui/src/features/learning/story-sayer/components/Panels.tsx` (client).
- Route group `(authenticated)` removed from the URL.
- Metadata title: "Story Sayer | Learning".

**Purpose**

Read, extend, check, and recall one story.

**Layout regions**

1. Header: the story title, the style and chapter count, the AI note, the review state, and the copy/download toolbar.
2. Tabs: Story, Crux sheet, Connections, Recall (in the main column on desktop; below the side column on phones).
3. Side column: the "Add to this story" form, the chapter list, and the delete button. Shown beside the tabs on desktop.
4. On phones, a sticky "Add a topic" button appears on the Story tab.

**On-screen text**

Source: `webui/src/features/learning/story-sayer/components/ThreadView.tsx`, `webui/src/features/learning/story-sayer/components/Panels.tsx`, and `webui/src/features/learning/story-sayer/components/AiNote.tsx`.

- Header:
  - Title: the story's title.
  - Line: "<style> · N of 12 chapters".
  - Line: "AI-generated story. Check facts against a trusted source.".
  - When due: a "Review due" badge and the button "Recall now".
  - When not due: "Next review in <interval>".
- Tabs: "Story", "Crux sheet", "Connections", "Recall".
- Story tab:
  - Each chapter: "Chapter N · <topic>", the chapter title, the bridge line, the narrative, and "The crux (N facts)" (a disclosure listing the facts).
  - "Go deeper:" followed by the suggested next topics as buttons (not shown when the story is full).
  - Correction box label: "Is the latest chapter wrong or unclear?"; placeholder "Say what to fix (optional)".
  - Buttons "Rewrite it" and, with more than one chapter, "Remove it".
  - Remove confirmation: title "Remove chapter “<title>”?"; text "Its facts and connections are removed too. Earlier chapters stay as they are."; buttons "Cancel" and "Remove".
- Side column:
  - Heading "Add to this story". Label "Topic or subtopic"; placeholder "e.g. Dependency Injection".
  - Label "Attach as"; choices "Next topic", and "Subtopic of N. <topic>" for each chapter.
  - Disclosure "Add notes (optional)".
  - Button "Continue the story".
  - Full story: "This story is full. Start a new one for more topics.".
  - Chapter list (the "Chapters" navigation): one button per chapter, "N. <topic>", with a sub-topic arrow icon (labelled "Subtopic") for subtopics.
  - Delete button "Delete story" (after confirmation: title "Delete the story “<title>”?"; text "All its chapters and review history are deleted. This cannot be undone."; buttons "Cancel" and "Delete story").
- Sticky mobile button: "Add a topic".
- Crux sheet tab:
  - Text: "The plain facts, without the story. New chapters add to this list and never rewrite it."
  - Each chapter: "N. <topic>" heading and its facts. A fact with no quote in the story is flagged "not clearly told in the story".
  - Heading "Cast: who stands for what". Each term shows "<persona> = <name>" and its meaning.
- Connections tab:
  - Group label "Show connections of one term"; one toggle button per term.
  - Empty: "No connections to show.".
  - Each link: "<from> → <relation> → <to>", a badge "Joins chapters" (when the two ends first appear in different chapters) or "Chapter N", and the reason.
- Recall tab:
  - Text: "First retell the story in your head. Then answer each question before you open it."
  - Each question is a disclosure; its answer is shown when opened. Connection questions read "Connect the dots: <from> <relation> …?".
  - Heading "How well did you remember it?".
  - When due: "This story is due for review."; otherwise "Next review in <interval>. Practising early only moves it if you choose Again.".
  - Grade buttons: "Again", "Hard", "Good", "Easy", each with the next interval shown (when the grade would change it).
- Notices (status line): "New chapter added.", "Review saved.", "Practice recorded. The review date did not change.".
- Working lines: "Weaving “<topic>” into the story…", "Rewriting the latest chapter…", "Removing the chapter…", "Saving your review…", "Deleting…".

**States**

- **Empty:** not applicable (a story always has at least one chapter). Each tab shows its own empty text when nothing is there.
- **Loading:** a status line with a spinner and the working text above. The buttons are disabled.
- **Error:** a red alert line with the message. The input (topic, notes, correction) is kept. Messages:
  - "This story changed in another tab. Reload the page and try again."
  - "That story no longer exists."
  - "This is the only chapter. Delete the story instead."
  - "A story holds 12 chapters. Start a new story to continue."
  - "Choose Again, Hard, Good or Easy."
  - "Could not reach the server. Your input is kept, so try again."
- **Success:** the new chapter opens on the Story tab and scrolls to the chapter. The review grade updates the header's next-review line.

**Actions**

- Tabs: change the view; no save.
- "Continue the story": adds a chapter (next topic, or subtopic of the chosen chapter). Needs a topic of at least 2 characters; the notes are optional.
- "Go deeper" button: fills the topic box and chooses the parent chapter; the box is focused. Does not save.
- "Rewrite it": replaces the newest chapter, with the correction text if any. No confirmation; the earlier chapter is untouched.
- "Remove it" (confirmed): removes the newest chapter. Not undoable.
- "Again", "Hard", "Good", "Easy": record the recall and set the next review date.
- "Delete story" (confirmed): removes the story. Not undoable.
- Chapter list buttons: switch to the Story tab and scroll to the chapter.

**Data on this page**

See [data.md](data.md).

## Open questions

- The exact wording of the export toolbar's buttons comes from the shared result actions, not from this page; not copied here.
- The interval shown for each grade comes from the shared scheduler's preview; the person sees it before choosing.
- Phone layout (sticky button, tab bar) was read from class names. Not run in a browser.
