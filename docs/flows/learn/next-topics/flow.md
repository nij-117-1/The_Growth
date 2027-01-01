# Next Topics: flow

## Page order

1. The learner opens `/learn/topic-suggestions`. The page shows the two tabs; the "What next?" tab opens first.
2. **What next?**
   - The learner fills "What do you want to get better at?" (required) and, optionally, the "More options" fields, then taps **Suggest topics**.
   - The box shows "Finding topics. Your entries are with the AI model, so this can take a moment."
   - The suggestions appear for review. The learner taps **Add … to my list** on each one to keep it, or dismisses them.
   - The saved list shows the kept topics; the learner ticks them off, searches, edits the reason, or removes them.
3. **Break down a topic** (`?tool=subtopics`)
   - The learner fills the subject and level, and taps **Suggest subtopics**. The box shows "Finding subtopics…".
   - The learner ticks subtopics and taps **Add to my topic list**.
4. `/learn/topic-suggestions/new` sends the learner to step 1 (redirect).
5. A hand-off link from another tool opens this page with the form filled, for example `?tool=subtopics&topic=X`.

## Page: Next Topics (`/learn/topic-suggestions`)

### Identity

- Route: `/learn/topic-suggestions`
- Source: `webui/src/app/(authenticated)/learn/topic-suggestions/page.tsx` (server component), which renders `features/learning/topic-suggestions/components/TopicsHubPage.tsx` (client tabs).
- Route group `(authenticated)` is removed from the URL.

### Purpose

Decide what to study next: keep a short list of topics, and break one topic into ordered pieces.

### Layout regions

1. Page title "Next Topics" and the tab bar.
2. Tab 1, **What next?**: the form (or the review of suggestions), then the saved list with the search box and the "Up next" card.
3. Tab 2, **Break down a topic**: the breakdown form and the results.

### On-screen text

- Title: "Next Topics"
- Page description (metadata): "Decide what to study next: saved topic suggestions, and subtopics from what you have learned."
- Tab 1 label: "What next?". Tab description: "Keep a short list of topics to study. Study the next one, break it down, or tick it off."
- Tab 2 label: "Break down a topic". Tab description: "Turn one topic, or what you have finished in your roadmaps, into ordered pieces to study."

Generator (tab 1):

- Field label: "What do you want to get better at?" Placeholder: "e.g. Cybersecurity"
- Group: "More options (sharper suggestions)"
  - "Specific interest (optional)" — placeholder "e.g. Web application security"
  - "What you already know (optional)" — placeholder "e.g. Flask routing and SQL basics"
  - "Level" — the levels "Beginner", "Intermediate", "Advanced"
  - "Anything else? (optional)" — placeholder "e.g. Focus on hands-on prevention techniques"
- Submit: "Suggest topics". Pending: "Finding topics…"
- Loading box: "Finding topics. Your entries are with the AI model, so this can take a moment."
- Review: dismiss button aria label "Dismiss suggestions"; add buttons aria label "Add {topic name} to my list".

Saved list (tab 1):

- Search: aria label "Search topics" (placeholder "Search topics").
- Row controls: aria labels "Mark topic {name} done", "Edit reason for {name}", "Remove topic {name}"; the reason field aria label "Reason for {name}" (placeholder "Why this topic?").
- Group control: aria label "Topics done".
- Dialog: "Remove this topic?"; "Clear done topics?"

Break down (tab 2):

- Level label: "Level".
- Reset: "Reset form and results?" (confirm) or "Reset".
- Loading: "Finding subtopics…".
- Submit: "Suggest subtopics".
- Add: "Add to my topic list" (pending "Adding…").

### States

- **Empty list:** the saved list is empty; the generator shows its form.
- **Loading:** "Finding topics. Your entries are with the AI model, so this can take a moment." or "Finding subtopics…". The form stays visible.
- **Error:** the message from the action is shown in the form area. The form values are kept. The message "Check the form and try again." is returned when the form or the shown list is not valid.
- **Success:** suggestions for review, or the subtopic results with the add button.

### Actions

- **Suggest topics:** runs the AI step. Undo: dismiss the suggestions; nothing was saved.
- **Add {topic} to my list:** keeps one suggestion on the saved list. Names already on the list are skipped.
- **Dismiss suggestions:** clears the review without saving.
- **Mark done (tick):** marks the topic done. The control group is labelled "Topics done" (aria label); its filtering behaviour was not read.
- **Edit reason:** edits the reason text (up to 500 characters).
- **Remove topic:** asks "Remove this topic?" before removing.
- **Clear done topics:** asks "Clear done topics?" before clearing all ticked topics.
- **Suggest subtopics:** runs the breakdown.
- **Add to my topic list (subtopics):** keeps the ticked subtopics on the saved list.
- **Reset:** asks "Reset form and results?" first; clears the breakdown form.

### Data on this page

See [data.md](data.md).
