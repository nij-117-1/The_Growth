# Project Recommender: flow

## Pages and order

1. **Project Recommender** at `/work/projects`, with three tabs: **My Projects** (default), **Generate**, **Blueprint**. The tab is chosen by `?tool=`.

Order a person follows:

1. Open `/work/projects`. The progress summary shows how many projects are done, and the next one to pick up.
2. To get ideas: open **Generate**, type a topic (or tap an example), choose a size, difficulty and number, press "Generate projects".
3. Read the ideas. Press "Save project" on each one to keep it, "Save all" to keep them all, "Not for me" to reject one with a reason, or "Generate more" / "Regenerate" for new ones.
4. Open **My Projects** to see the saved list. Search, sort, filter by status, open a card, set the status, edit the fields, add comments.
5. For one detailed spec: open **Blueprint**, fill in the topic, focus and target, press "Generate Blueprint", and save it if it helps.

Branches:

- **No active master subject**: saving a project fails with "Choose a master subject first from the Learn page."; the list shows nothing for the subject.
- **Unsaved ideas and a new list**: a dialog asks before the unsaved ideas are replaced.
- **Saved title already in the list**: the save skips it and says so.
- **Delete**: the project goes at once, with an undo notice for a few seconds.
- **No projects match the search or the filter**: a message explains it.

## Page spec: Project Recommender (`/work/projects`)

### Identity

- Route: `/work/projects` (plus `?tool=generate` and `?tool=blueprint`).
- Source: `webui/src/app/(authenticated)/work/projects/page.tsx` (server component). Tabs: `webui/src/features/learning/projects/components/pages/ProjectsHubPage.tsx`.
- Route group `(authenticated)` is removed from the address.
- Metadata title: "Project Recommender | Work". Metadata description: "Hands-on project ideas matched to your topic, scope, and difficulty level."

### Purpose

Help the person choose, make and track hands-on projects, from ideas generated for a topic, from a detailed spec, or from their own list.

### Layout regions

1. Header: icon, the title "Project Recommender" and the description.
2. Progress summary (My Projects, when there are saved projects).
3. Tab bar: "My Projects (n)", "Generate", "Blueprint".
4. Active tab content.

### On-screen text

Header:

- Title: "Project Recommender"
- Description: "Hands-on project ideas matched to your topic, scope, and difficulty level."

Progress summary (My Projects):

- "{done} of {total} done"; "{inProgress} in progress · {notStarted} not started"; a bar labelled "Projects done".
- "Keep going: {title}" (an in-progress project) or "Next up: {title}".
- "Everything here is done. Generate a new idea to start again."

My Projects tab:

- Intro: "Pick something to build and track it to done. Need ideas? Use Generate for a few to choose from, or Blueprint for one detailed spec."
- View choice: "One at a time" and "List" (labelled "View").
- Search (labelled "Search saved projects", placeholder "Search projects, notes, concepts").
- "Status" select: "All", "Not started", "In progress", "Done".
- "Sort by" select: "Newest first", "Oldest first", "Title A to Z", "Shortest first".
- No projects: title "No saved projects yet". Text: 'Generate a project and press "Save project". For example, "Build a CLI expense tracker in Python" will appear here, where you can edit it and add notes.' Button "Generate a project".
- No matches: `No projects match "{search}"`, with " with this status" when filtered, then ". Try another word." Or, for a status with none: "No projects have this status. Choose All to see every project."
- Card view controls: "Previous", "Next", "Project navigation", "Go to project number".
- List view: a list labelled "Saved projects" and page buttons labelled "Project pages".
- Detail sheet: the title, "No comments yet" in the description, a box "Last comment" with "No comments yet. Add one below.", and the full card.
- Undo notice: 'Deleted "{title}".' with the button "Undo".

Saved project card (`SavedProjectCard.tsx`):

- Status label "Status" (select with "Not started", "In progress", "Done").
- "Done {date}" when done.
- Buttons "Edit" and "Delete". Delete is two taps: the armed text is "Tap again to delete" with the hint 'Tap again to delete "{title}". You can undo it for a few seconds after.'
- Edit form: "Title", "Description", "Estimated hours" (placeholder "e.g. 12 (leave empty for none)"), "Key concepts", "Prerequisites", "Deliverables", "Stretch goals" (each with placeholder "One item per line"). Buttons "Save changes" and "Cancel". Error: "Estimated hours must be a whole number of 1 or more."
- Lists shown in the card: "Key concepts", "Prerequisites", "Deliverables", "Stretch goals".
- Comments section labelled "Comments on {title}".

Generate tab (`ProjectGeneratorPanel.tsx`):

- Intro: "Describe what you want to build. Ideas stay here until you press Save. Saved projects appear under My Projects."
- Form section "The project" with the description "What to build and how big it should be."
- Fields: "Topic / Technology" (placeholder "e.g. Python web scraping"); "Project Size" (options: Small (1-2 days), Medium (1 week), Large (2-4 weeks), and a random choice); "Difficulty Level" (Beginner, Intermediate, Advanced); "Number of Projects" (1 to 10, shown as "{n} project" or "{n} projects").
- Folded "Custom instructions (optional)" with the hint "Extra rules for the model. Up to 1000 characters." and the placeholder 'e.g. "Use only the standard library" or "Focus on testing and CI"'.
- Privacy note: "Sent to the AI model: your topic and options, your custom instructions, the titles of the ideas on screen, and your "Not for me" reasons. Saved projects are not sent."
- Button: "Generate projects", or "Start a new list" when ideas exist. While running: "Finding projects…".
- Link (on phones): "See the ideas below".
- Loading: "Finding projects that fit your topic. This can take a minute." (first run) or "Finding new projects that avoid the ones on screen." (more ideas).
- Empty: title "No ideas yet". Text: "Type a topic in the form, or tap one below, then press Generate. Pick what you like and save it. Saved ideas stay under My Projects." Example buttons: "Python web scraping", "React habit tracker", "SQL sales dashboard".
- Notices: "Saved {n} project(s)." (and "{k} idea(s) already in your list was/were skipped." when some were already saved), or "Those ideas are already in your saved list.", with the link "View in My Projects".
- Ideas (`ProjectRecommenderResult.tsx`): "Save project" (or "Saved", label "{title} is saved"); "Copy brief" (or "Copied"); "Not for me: {title}"; the reason prompt "Why is this not for you? The next ideas will avoid it." with the reasons "Too easy", "Too hard", "Not what I want", "I already know this" and "Cancel". Sections "Key concepts", "Stretch goals" (in an accordion), plus the advice text. Navigation labelled "Project navigation" with "Previous" and "Next", carousel label "Generated projects".
- Batch buttons: "Generate more"; "Save all ({n})" or "All saved".
- Dialog "Replace unsaved ideas?": "{n} idea(s) is/are not saved yet. Starting a new list removes it/them. Save any you want to keep first." Buttons "Keep them" and "Replace them".
- Errors: the error line shows the message from the server.

Blueprint tab (`ProjectBlueprintPage.tsx`):

- Page description: "One detailed spec for one skill: the problem, what to build, stretch goals and how to prove it works. Want several ideas to choose from? Use the Generate tab."
- Fields: "Master Topic" (placeholder "e.g. Full-stack web development"); "Subtopic Focus" (placeholder "e.g. Realtime dashboards"); "Target Mastery" (placeholder "e.g. Expert-level troubleshooting"); "Preferred Industry (optional)" (placeholder "e.g. Healthcare").
- Button "Generate Blueprint".
- Empty: title "No blueprint yet". Text: 'Try "Full-stack web development", focus "Realtime dashboards", mastery "Can debug it in production".'
- Validation: "Master topic is required", "Subtopic focus is required", "Target mastery is required".
- Result: "Save to My Projects" (then "Saved to My Projects", or "Saving…").

### States

- **Loading**: "Finding projects that fit your topic. This can take a minute." (Generate). "Saving…" on a save. The blueprint has its own loading block while it runs.
- **Empty**: "No saved projects yet" (My Projects); "No ideas yet" (Generate); "No blueprint yet" (Blueprint).
- **Error**: an alert under the tab content, with the server message (for example "Could not generate projects. Please try again."). The typed form is kept.
- **Success**: "Saved {n} project(s)." on a save; the list and the progress update at once.

### Actions

- "Generate projects" / "Start a new list": generates ideas. "Start a new list" asks first if unsaved ideas would be removed.
- "Generate more": adds a batch, avoiding the titles on screen.
- "Regenerate": replaces the newest batch, avoiding the titles on screen.
- "Save project" / "Save all": saves one or all unsaved ideas. Titles already saved are skipped.
- "Not for me" (and a reason): removes the idea from the screen and sends the reason on the next request.
- "Copy brief": copies the brief text to the clipboard.
- In My Projects: search, sort and status filter; "Previous" / "Next" and the "Go to project number" box; "Edit" then "Save changes" or "Cancel"; status change (immediate); "Delete" (two taps) then "Undo" within about 8 seconds; adding a comment, and deleting a comment.
- Blueprint: "Generate Blueprint"; "Save to My Projects" (once; then "Saved to My Projects").

### Data on this page

See [data.md](data.md) for the saved list, the browser-kept ideas and form, and the fields of each.
