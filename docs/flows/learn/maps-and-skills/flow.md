# Maps & Skills: flow

## The steps, in order

1. The person opens Maps & Skills from the Learn category, or with `/learn/knowledge-map`. The Knowledge Maps tab opens. (Page spec 1.)
2. The person starts a map: types a subject and chooses "New map", or taps an example. A new map opens at once. (Page spec 1.)
3. On the map, the person writes points, or uses the tools on a point. (Page spec 2.)
   - a. Selects a point and opens the panel. Uses the Tutor tab to ask, the Subpoints tab to break it down or to add from their own text, My notes to write in their own words, and Manage to move, merge, group or delete it.
   - b. Switches between the map view and the outline view.
4. The person may switch to the Skill Trees tab (`?tool=skills`) and create a tree from a topic, where they are now, where they want to be and their limits. (Page spec 3.)
5. The person opens a skill tree to see its levels, tick off root skills, log progress and copy the checklist. (Page spec 4.)

Branches:

- If the map has moved on in another tab when a save is made, the "changed in another window or tab" notice shows. The person either applies their changes to the latest version or loads the latest and drops theirs.
- If a save fails, the notice "Your latest changes are not saved." shows with "Try saving again" and "Drop these changes".
- If a point is added past the limit of 200 points, the message "A map can hold 200 points. Only {n} more fit." shows and nothing is added.
- If the person tries to create a map when the limit of 100 maps is reached, the create action refuses (the limit is in `types/index.ts`; the message was not read).

---

## Page spec 1: Maps & Skills hub, Knowledge Maps tab

**Identity**

- Route: `/learn/knowledge-map` (no `?tool=`).
- Source: `webui/src/app/(authenticated)/learn/knowledge-map/page.tsx` (server) renders `MapsHubPage` from `webui/src/features/learning/knowledge-map/components/MapsHubPage.tsx` (client), which renders `KnowledgeMapListPage`.
- Real URL: `/learn/knowledge-map`.

**Purpose:** show the maps with their progress, and start a new map from a subject or from study material.

**Layout regions**

1. Titled tab header: the title "Maps & Skills", the active tab's description on the left and the tab switch on the right.
2. "When to use a map" disclosure.
3. "Your first map" example panel (shown when there are no maps).
4. The "New map" form and the filter box.
5. The map cards (two columns from `sm`), or the "No map matches." message.
6. The import area ("Start a map from your study").
7. The delete confirmation dialog.

**On-screen text** (`MapsHubPage.tsx`, `KnowledgeMapListPage.tsx`)

- Page title: "Maps & Skills". Browser title: "Maps & Skills | Learning" (`knowledge-map/page.tsx`).
- Tab labels: "Knowledge Maps", "Skill Trees".
- Knowledge Maps description: "See what you already know about a topic, and where it runs out. Write it in your own words and the map grows from it."
- Skill Trees description: "Break a domain into a level-by-level progression of root skills."
- "When to use a map" (disclosure heading). Items: "Tutor helps you understand one thing now." (the word Tutor links to the Tutor), "How to Be 1% tells you what to practise in a field." (link), "Topic of the Day gives you one small idea and task each day." (link), "A knowledge map connects them: how the pieces fit, what is in your own head, and where the gaps are."
- "Your first map" (heading), "Here is how one takes shape, using photosynthesis as the example." Three steps: "Name it." (One subject, such as the one above.), "Write what you know." (Add branches in your own words. Dashed branches are still to explore.), "Ask about the gaps." (Select points and ask the tutor about them together.)
- "Or start with one of these:" and the example buttons "Photosynthesis", "How the internet works", "Personal finance".
- New map form: the field placeholder "For example: Photosynthesis"; the button "New map" (while creating: "Creating…").
- Subject error: "Give the map a subject."; network error: "Could not reach the server. Your subject is still here."
- Filter: label "Filter your maps", placeholder "Filter your maps…".
- No match: "No map matches."
- Map card: the subject (truncated), the progress line (for example "{n} points, all yours", or "{n} points: {n} yours, {n} to explore", or "1 point"), and a bar labelled "{n}% of points are yours". Delete button label "Delete {subject}".
- Delete dialog: "Map deleted." on success; "Could not delete “{subject}”." on failure. Dialog text: "The map, every point in it, and its chats are removed. This cannot be undone." Action "Delete map".
- Import area: "Start a map from your study" (dialog title), with a filter "Filter by title…" (`ImportDialog.tsx`).

**States**

- Empty: "Your first map" example panel, and the example buttons.
- Loading: the route's `loading.tsx` file (text not read).
- Error: the subject error or the delete error line.
- Success: the card appears at the top of the list.

**Actions**

- "New map": creates a map with the subject and opens it (`/learn/knowledge-map/[id]`). Undo: delete the map.
- Example buttons: fill the subject only.
- A map card: opens the map.
- Card delete: opens the delete dialog. "Delete map": removes the map, its points and its chats for good. No undo.
- "Start a map from your study": opens the import dialog, which lists study material to start a map from.

**Data on this page:** see `data.md`.

---

## Page spec 1b: Skill Trees tab

**Identity**

- Route: `/learn/knowledge-map?tool=skills`.
- Source: `MapsHubPage.tsx` renders `SkillTreeListPage` from `webui/src/features/learning/skill-architect/components/SkillTreeListPage.tsx`.
- Real URL: `/learn/knowledge-map?tool=skills`.

**On-screen text** (`SkillTreeListPage.tsx`)

- Button: "+ New skill tree" (the link goes to `/learn/skill-architect/new`).
- Empty state: title "No skill trees yet"; text "Create your first skill tree for any topic, such as Docker, React, or Public Speaking, to see the level-by-level breakdown."
- Card (`SkillTreeCard.tsx`): the topic as the heading; a progress bar labelled "Progress on {topic}"; the link to `/learn/skill-architect/{id}`; the delete button "Delete skill tree {topic}".
- Delete dialog: "Delete this skill tree?", then "Cancel" and "Delete" (while running: "Deleting…").

**Actions**

- "+ New skill tree": opens the create page.
- Card: opens the tree.
- Card delete: confirm first; the tree and its progress are removed. No undo.

---

## Page spec 2: Knowledge map editor

**Identity**

- Route: `/learn/knowledge-map/[id]`.
- Source: `webui/src/app/(authenticated)/learn/knowledge-map/[id]/page.tsx` (server) renders `KnowledgeMapEditor` from `webui/src/features/learning/knowledge-map/components/KnowledgeMapEditor.tsx` (client).
- Real URL: `/learn/knowledge-map/[id]`. Not found: `notFound()` when the map is not in the person's active subject.

**Purpose:** grow and organise one map: write what you know, ask the tutor, break points down, and keep what is yours apart from suggestions.

**Layout regions**

1. Header: the subject (rename on the title), the save status, and the "More map actions" button (opens the "Map actions" sheet with rename, copy, download, expand and delete).
2. Toolbar: the find box ("Find a point…"), the view switch (map and outline), expand all, collapse all, tidy, "Overview", and the focus trail ("Showing only:").
3. Main area: the canvas (map view) or the outline (outline view), with the point-type key ("Point types").
4. Side panel: the selected point's four tabs, or a sheet on phones.
5. Selection panel: when several points are selected.
6. Notices: the conflict notice, the failed-save notice, and the undo line.

**On-screen text** (`KnowledgeMapEditor.tsx`, `KnowledgeNodePanel.tsx`, `OutlineView.tsx`, and the node tabs)

Header and toolbar:

- Save status: "Saving…", "Unsaved changes", or "Saved".
- "More map actions" (button label); sheet title "Map actions"; sheet text "Rename, copy, download, expand or delete this map".
- Find box: label "Find a point by title or notes", placeholder "Find a point…", the results list "Matching points".
- View switch (group label "View"): "map" and "outline" (shown capitalised).
- "Collapse all branches" / "Expand all branches" (icon buttons, with titles "Collapse all" and "Expand all").
- Tidy: title "Put every point back in its automatic place".
- "Overview" button; icon label "Map overview".
- Multi-select hint (title): "Select several points to ask about them or group them (or Shift-click)".
- Focus trail: "Showing only:" with the branch's title.
- Point types (label "Point types") and the side panel buttons "Show the side panel" and "Hide the side panel".
- Outline view: the list labelled "Map outline"; the crux mark "Crux"; the untested mark ", not yet explored".
- Back button (outline): "Back to the outline".

Conflict and save notices:

- Title: "This map was changed in another window or tab."
- Text: "Your recent edits were not saved, and nothing was overwritten. Apply them to the latest version, or load the latest version and drop them."
- Buttons: "Apply my changes to the latest", "Load the latest and drop mine".
- Failed save: "Your latest changes are not saved." then the error, and the buttons "Try saving again" and "Drop these changes".

Editor messages (toasts, `useMapEditor.ts`):

- "Too late to undo. The change is already saved."
- "Keep it under 120 characters." (the subject), "Keep it under 200 characters." (a title).
- "That point no longer exists."
- "Those points are already there."
- "A map can hold 200 points. Only {n} more fit."
- "A map can hold 30 groups."
- "The two points' notes are too long to merge. Shorten one first."

Point panel (`KnowledgeNodePanel.tsx`):

- Path label "Path to this point"; rename button "Rename this point"; crux button "Crux: the rest depends on this"; close "Close panel".
- Badge "Crux"; note "Not yet explored: add a note to make it yours".
- Tab labels: "Tutor", "Subpoints", "My notes", "Manage" (the list is labelled "Point panel sections").

Tutor tab (`TutorChat.tsx`):

- Log label "Tutor chat"; loading "Loading the chat…"; thinking "Thinking…"; failure "Try loading again".
- Composer label "Ask or tell the tutor"; placeholder "Ask, or say what to add…" (one point) or "Ask about the selected points…" (several). Enter sends; Shift+Enter starts a new line.
- Empty hint: "Tap a button above, or type anything: “what is this?”, “give me 3 subtopics and add them”, “what should I build?”."
- Message actions: "Add to notes", "Keep as a note point".
- Proposals: heading "Add to the map"; per item "Add" (or "Added" when already there; label "Add {title}" or "{title} is on the map"); "Add all {n}".
- Where new points go: "New points go under" (a choice of points).
- Footer: "{n} message(s) in this chat" and "Reset chat".

Subpoints tab (`BranchesTab.tsx`):

- Full-map notice: "This map is full. Delete or merge some points to add more."
- "Add your own subpoint" (heading), placeholder "Branch title…", button "Add".
- "Branches ({n})" (heading) with the list of children.
- Disclosure "Break this down into subpoints", with the line "Knowledge only: each subpoint explains one part of this point. Nothing is added until you pick it."
- Legend "Break it into" with the choices "Subpoints", "Prerequisites", "Counterexamples", "Trade-offs", "Applications".
- Field "Your own query (optional)", placeholder "For example: the parts I need for an exam, or how it works step by step".
- Option "Go two levels deep".
- Button "Break down" (or "Break down again"). Busy: "Breaking this point down…".
- Suggestions: "Tick the subpoints to keep. Each one is added as a branch you can read, edit or delete."; each shows "Breaks down into:"; the button "Add {n} selected"; "Only {n} more points fit. Untick some."; "Dismiss".
- Write-your-own form: label "What do you already know about this?", hint "What you know is saved as your notes, and branches are added from it. Ctrl or Cmd + Enter sends.", placeholder "For example: it is how a function gets its input and returns output…", button "Save and add branches". Busy: "Adding branches from your text…". If nothing is new: "You already have all of these."

My notes tab (`NotesTab.tsx`):

- Notes field label "Notes for {title}"; hint "Markdown works. {n} of 20000 characters."; buttons "Save notes" and "Cancel".
- Empty notes: "Nothing written yet. Explaining it in your own words is how you find the gaps."
- Reference text: a section with a remove button (the reference text is the AI or imported text, not the notes).

Manage tab (`ActionsTab.tsx`):

- "Type and group": "Type (sets the colour)" (choices by point type: Subtopic, Prerequisite, Explanation, Example, Note, Application, Trade-off, Counterexample); "Group" with "No group".
- "Make sense of it": "Summarise this branch" or "Summarise again"; "Show only this branch".
- "Reorganise": "Move under" (with "Choose a point…" or "No other place", button "Move"); "Merge into" (button "Merge"); "Merging joins the notes and branches into the other point. You can undo either for a few seconds."
- "Bring in and take out": "Import here", "Copy branch" (toast "Branch copied as Markdown."), "Download".
- "Study “{title}” elsewhere" with the links "Tutor", "Be 1% in it", "Daily topics", "Quiz".
- "Prune {n} untouched AI suggestion(s)" (shown when there are some).
- "Delete this branch".
- Import dialog title: "Import under “{title}”"; success "Imported as a new branch."

Outline and view buttons are listed above.

**States**

- Empty map: the map has its origin point only. The subpoints tab shows "Add your own subpoint".
- Loading: "Loading the chat…" (tutor) and "Working" lines on each action; the route's `loading.tsx` file (text not read).
- Error: the notice under each tab (for example "Write what you know about this point first."), the failed-save notice, or the conflict notice.
- Success: the new points appear; the tutor's reply appears in the log.

**Actions**

- "Summarise this branch": writes a summary of the branch, shown under "Make sense of it". "Summarise again" replaces it with a new one.
- "Show only this branch": filters the map to this branch; "Back to the outline" in outline view.
- "Add" on a proposal, or "Add all {n}": adds the points to the map at once. Undo: delete the added points. Moves and merges have a short undo window.
- "Prune": removes untouched AI suggestions (undo: the short undo window).
- "Delete this branch": removes the point and its branch (undo for a few seconds).
- "Reset chat": clears the chat with this point (confirm is not in the read code).
- "Save notes": saves the notes. "Cancel": drops the change.

**Data on this page:** see `data.md`.

---

## Page spec 3: New skill tree

**Identity**

- Route: `/learn/skill-architect/new`.
- Source: `webui/src/app/(authenticated)/learn/skill-architect/new/page.tsx` renders `SkillTreeCreatePage` from `webui/src/features/learning/skill-architect/components/SkillTreeCreatePage.tsx`.
- Page title: "Create Skill Tree". Heading: "New skill tree".

**On-screen text**

- Section "Topic": label "What do you want to get good at?", placeholder "e.g. Docker, React, Machine Learning, Public Speaking…".
- Section "Where you are and where you want to be":
  - "Where you are now", placeholder "Describe your current level…".
  - "Where you want to be", placeholder "e.g. Competent Professional, Industry Expert, Master".
  - "Limits on your learning", placeholder "For example: 5 hours a week, no paid courses".
- Button "Generate Skill Tree".
- Busy text: "Writing the levels, root skills and proof for each level. This can take a minute. Your answers stay in the form."
- Saving text: "Saving your skill tree. Your answers stay in the form until it is saved."
- Retry button after a failed save (shown when a save is pending).
- Side panel "About skill trees" with four points: "Levels in order, from where you are to where you want to be.", "Root skills in each level that you can tick off.", "A proof of mastery for each level, so you know when you are ready to move on.", "Next steps that update when you log your progress."
- "Try an example": "Fills in the topic. You can still change it."
- Link back to the hub: to `/learn/knowledge-map?tool=skills`.

**Actions**

- "Generate Skill Tree": creates the tree (one model call), then saves it and opens `/learn/skill-architect/{id}`. The answers stay in the form on failure.
- "Try an example": fills the topic only.

---

## Page spec 4: Skill tree detail

**Identity**

- Route: `/learn/skill-architect/[id]`.
- Source: `webui/src/app/(authenticated)/learn/skill-architect/[id]/page.tsx` renders `SkillTreeDetailPage` from `webui/src/features/learning/skill-architect/components/SkillTreeDetailPage.tsx`.
- Page title: the topic (`SetPageTitle`).

**On-screen text** (`SkillTreeDetailPage.tsx`, `SkillProgressPanel.tsx`, `SkillArchitectResult.tsx`)

- Heading: the topic. Badges: "Updated {date}", and the done count "{done}/{total} done".
- Buttons: "Copy checklist" (toast "Checklist copied as Markdown.", or "Could not copy. Your browser blocked the clipboard."), and the regenerate dialog.
- "Delete skill tree" (button); the text "Removes the tree, its levels, and your progress on it. This cannot be undone."; dialog "Delete this skill tree?" with "Cancel" and "Delete".
- Progress panel: "Overall progress" (bar label); "Prove this level by:" (proof of mastery); "Latest progress read" (callout); "Next steps" (callout); "Root skills by level".
- The generated tree's own sections (core philosophy, critical bottleneck, strategic navigation) are rendered by `results/SkillArchitectResult.tsx`. Their on-screen headings were not read, so they are not listed here.

**Actions**

- Tick a root skill: marks it done. The next skill can be marked done from "Next up" in one tap (as the file's design note says).
- Log progress: text field, at least 3 and up to 1000 characters (`PROGRESS_NOTE_MIN`, `PROGRESS_NOTE_MAX`); the model updates the summary, the completed skills and the next steps.
- Regenerate: replaces the levels after a confirmation (`RegenerateTreeDialog.tsx`).
- "Copy checklist": copies the tree as Markdown.
- "Delete skill tree": removes the tree after confirmation. No undo.

---

## Keyboard and screen reader notes

- The point panel tabs form a tab list labelled "Point panel sections".
- The tutor log is a focusable `role="log"` region labelled "Tutor chat".
- Errors use `role="alert"`; status lines use `role="status"`.
- The map cards' progress bar is a labelled image ("{n}% of points are yours").
