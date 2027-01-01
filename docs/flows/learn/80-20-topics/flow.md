# 80/20 Topics: flow

## Page order

1. The learner opens `/learn/pareto-topics`. If they have lists, the cards show. If not, the empty state shows "No topic lists yet" with "Create your first list".
2. The learner taps **New topic list** (or the empty-state button), or arrives from a hand-off with `?field=` filled.
3. The learner fills **Field or subject**, **Level to achieve**, **Your goal**, and optionally **Instructions (optional)**, then taps **Generate topics**.
   - The box shows "Generating topics. This can take a minute. Your fields are kept."
   - Branch: the server cannot be reached: "Could not reach the server. Try again."
   - Branch: no topics come back: "No topics returned", with "Make the field more specific, then try again."
4. The list is saved and the browser opens the list detail at `/learn/pareto-topics/<id>`.
5. On the detail, the learner ticks the topics they will learn, reads the coach note, copies or downloads the kept topics, edits the details, finds more topics, or deletes the list.

## Page: 80/20 Topics (`/learn/pareto-topics`)

### Identity

- Route: `/learn/pareto-topics`
- Source: `webui/src/app/(authenticated)/learn/pareto-topics/page.tsx` (server component) renders `components/ParetoListsView.tsx` (client).

### Purpose

Show every saved topic list for the current subject, with its progress, and start a new one.

### Layout regions

1. Page header (icon, title, one-line description).
2. New topic list button (header).
3. List cards, or the empty state.

### On-screen text

- Title: "80/20 Topics"
- Description (page header): "Entering a new field? Find the few topics that cover most of the real work."
- Metadata description: "Find the handful of topics that cover most of the day-to-day work in a field, with key ideas and what can wait."
- Button: "New topic list"
- Empty state: title "No topic lists yet"; button "Create your first list".
- No subject: "Choose a master subject to see its topic lists." with "Go to Learning".
- Card button aria label: "Open {field}".
- Empty-state example text on the list page: "Try Data analysis with the goal “Get a first job as an analyst”" (the source text in `ParetoListsView.tsx`).

### States

- **Empty:** "No topic lists yet" with "Create your first list".
- **Loading:** the page loads on the server; the list shows the saved lists at first paint.
- **Error:** shown by the list view's state message.
- **Success:** cards with progress.

### Actions

- **New topic list:** opens `/learn/pareto-topics/new`.
- **Open {field}:** opens the list detail.

## Page: New topic list (`/learn/pareto-topics/new`)

### Identity

- Route: `/learn/pareto-topics/new` (accepts `?field=`)
- Source: `webui/src/app/(authenticated)/learn/pareto-topics/new/page.tsx` (server component) renders `components/ParetoNewView.tsx` (client).

### Purpose

Name a field and a goal, and get the core topics of that field.

### Layout regions

1. Page header: title and description.
2. "Your field" section: the field, the level, the goal, the instructions.
3. Worked examples ("Examples" with "Try an example").
4. Generate row: the button and the data note.

### On-screen text

- Title: "New topic list"
- Description: "Name a field and what you want from it. The list is saved when the topics come back."
- Section heading "Your field" with the description "New to it, or short on time? Start with the parts used most."
- Labels: "Field or subject", "Level to achieve" (input placeholder "Choose a preset or type your own"; presets "beginner", "intermediate", "advanced"), "Your goal", "Instructions (optional)".
- Examples: heading "Examples"; button "Try an example"; the three examples: "Data analysis" with goal "Get a first job as an analyst"; "Home electrics" with goal "Do simple jobs safely"; "Spanish for travel" with goal "Manage a week abroad".
- Goal default: "Do the core work".
- Reset: aria label "Reset form".
- Submit: "Generate topics". Pending: "Generating topics…"
- Busy box: "Generating topics. This can take a minute. Your fields are kept."
- Data note: "The field, goal, level and instructions are sent to the AI model in your settings to make the topics."
- Result note: "You get a short list of core topics. Each has why it matters, key ideas, a rough share of the work, and the areas that can wait."
- Errors: "Could not reach the server. Try again."

### States

- **Empty:** the form with the three examples.
- **Loading:** "Generating topics. This can take a minute. Your fields are kept." The fields stay visible.
- **Error:** the message; the fields are kept (the draft is in the browser).
- **Success:** the list is saved and the browser opens the list detail.

### Actions

- **Generate topics:** creates and saves the list.
- **Try an example:** fills the field and goal from an example. Does not generate.
- **Reset form:** clears the form to the defaults.

## Page: One list (`/learn/pareto-topics/[id]`)

### Identity

- Route: `/learn/pareto-topics/[id]`
- Source: `webui/src/app/(authenticated)/learn/pareto-topics/[id]/page.tsx` (server component) renders `components/ParetoListDetail.tsx` (client).

### Purpose

Tick the topics to learn, see how much of the work they cover, and keep or export the list.

### Layout regions

1. Title (the field name) and the coverage bar.
2. Topic cards (one per topic), each with the Keep control and the details.
3. Skip-for-now list and coach note.
4. Actions: Find more topics, Edit details, Copy as Markdown, Download, Delete.

### On-screen text

- Not found: heading "List not found"; text "It may have been deleted."; button "All topic lists".
- Coverage hint: "Tick the topics you will learn to see how much of the work they cover".
- AI label: "AI-generated · check before you keep".
- Topic control aria label: "Keep {topic title}" (a checkbox; ticked means kept).
- Study daily: aria label "Study daily: {first kept topic}".
- Coach note: "Copy coach note" button.
- Find more: "Find more topics". Pending: "Finding more topics. This can take a minute." or "Finding topics…".
- Find more result: "No new topics this time. Try again, or make the field more specific."
- No topics: heading "No topics returned"; text "Make the field more specific, then try again."
- Edit details: heading "Edit details"; labels "Field or subject", "Your goal", "Level to achieve", "Instructions (optional)"; confirm "Find new topics with these details?".
- Saved messages: "Details saved." and "Details saved. Unticked topics were replaced."
- Tick error: "Could not save that tick. It has been undone."
- Copy: "Copied to clipboard." (shared copy message), "Could not copy. Select the text and copy it manually."
- Kept export: "Copy as Markdown" button; "Download" button; "Kept topics copied as Markdown."; "Could not copy. Use Download instead."
- Delete: aria label "Delete {field}"; dialog title "Delete this topic list?"; success "Topic list deleted."
- Connection error: "Could not reach the server. Try again."

### States

- **Not found:** "List not found" with "All topic lists".
- **Loading:** "Finding topics…" while finding more.
- **Error:** the messages above; the ticked state is undone when a tick fails.
- **Success:** cards with the coverage bar; the saved messages.

### Actions

- **Keep {topic} (tick):** toggles the topic's kept state, saved at once. Undone if the save fails.
- **Find more topics:** asks the AI model for more topics with the same form. Kept topics stay.
- **Edit details:** changes the form; confirm "Find new topics with these details?" before generating.
- **Copy coach note / Copy as Markdown / Download:** export. Nothing is sent.
- **Study daily:** opens the daily topic for the first kept topic.
- **Delete:** asks "Delete this topic list?" first; the list is removed.

### Data on this page

See [data.md](data.md).
