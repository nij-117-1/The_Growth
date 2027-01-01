# Trends & Latest News: flow

## Page order

1. The learner opens `/learn/trends`. The empty state shows "No news yet" (or the result, if a saved result exists).
2. The learner types a topic, or taps a chip, and picks a time window.
3. The learner taps **Find latest news**. The busy box shows "Searching the news… this can take a moment."
4. The result appears: summary, stories, and actions.
   - Branch: no stories found. A note explains that none were found; the wider-window button is offered.
   - Branch: AI summary failed. The headlines are shown with a note.
   - Branch: the AI picked no items. All headlines are shown with a note.
5. The learner may open a story, regenerate, download, copy, or search a wider window.
6. The learner may open a past search from the history list, or clear the history.

## Page: Trends & Latest News (`/learn/trends`)

### Identity

- Route: `/learn/trends`
- Source: `webui/src/app/(authenticated)/learn/trends/page.tsx` (server component), which renders `webui/src/features/learning/trends/components/pages/TrendsPage.tsx` (client component).
- Route group: `(authenticated)` is removed from the URL.

### Purpose

Search recent news on one topic in one time window, and read a short brief with links.

### Layout regions

1. Page title and description (shell header).
2. Draft status (save state, reset, clear draft).
3. Form column: topic field, chips, time window buttons, latest-only checkbox, submit row.
4. Result column: the result, or the empty state.
5. History list (past searches).

### On-screen text

Header and form (from `TrendsPage.tsx`):

- Title: "Trends & Latest News"
- Description: "Catch up on what changed in your field in a couple of minutes: a short brief, with a link to every story behind it."
- Busy box: "Searching the news… this can take a moment."
- Field label: "Topic". Hint: "The subject you want the latest news on". Placeholder: "e.g. Artificial intelligence"
- Chip group label: "Recent topics" (when there is history) or "Try a topic" (when there is none)
- Time window label: "Time window". Options, from `types.ts` `TIME_WINDOWS`: "Past day" (24 hours), "Past week" (7 days), "Past month" (30 days), "Past year" (12 months).
- Checkbox: "Latest news only". Help text: "Adds “latest news” to the search and lists the newest stories first. Off: search the topic word for word."
- Submit button: "Find latest news". Pending: "Searching the news…"
- Form note (generated from the values): "Sends the search query (…) and the time window (…) to the news search. The headlines and snippets it finds are then sent to the AI model for your account to summarise. Nothing else is sent."

Empty state (from `TrendsPage.tsx`):

- Title: "No news yet"
- Body: "Pick a topic and a time window. You get a short brief of what changed, the stories behind it, and a line on why each one matters."
- Button: "Try “Artificial intelligence” for the past week"

Result (from `TrendsResult.tsx`):

- Heading: the topic. Line: window label, story count ("story" or "stories"), and "Searched" with the date.
- Query line: "Search query:" followed by the query text.
- Note box (role "note"): the note text, such as "No news found for … Try a longer time window or a broader topic."
- Wider window button: "Search the …" (no stories) or "Too few stories? Search the …" (fewer than 3 stories).
- Summary heading: "Summary". Caption: "AI-written from the headlines and snippets below. Open the links to check any claim."
- Stories heading: "Latest stories". Each story: "Why it matters: " followed by the model's line.
- Date when unknown: "Date unknown".

Shared result buttons (from `ResultActions.tsx`): "Copy", "Download", "Regenerate"; copied message "Copied to clipboard"; failure "Could not copy. Use Download instead."

Error messages: shown through the form's error area (`FormActions`). Validation: "Enter a topic (at least 2 characters)" and "Keep the topic under 200 characters".

### States

- **Empty:** "No news yet" with the example button.
- **Loading:** the busy box "Searching the news… this can take a moment." The inputs are disabled. The form stays visible.
- **Error:** the message from the server, shown by the form. The typed input is kept (the form is persisted in the browser).
- **Success:** the result, with Copy, Download, Regenerate (when there are stories), and the wider-window button when fewer than 3 stories.

### Actions

- **Find latest news** (submit): runs the search. Confirm: none. Undo: none; the search can be run again.
- **Chip (topic)**: fills the topic field. Does not search.
- **Time window button**: sets the window. Does not search.
- **Latest news only checkbox**: changes the query and the sort. Does not search.
- **Try “Artificial intelligence” for the past week**: sets the window to week, fills the topic, and searches.
- **Search the … / Too few stories? Search the …**: sets the wider window and searches.
- **Regenerate**: runs the same search again.
- **Open a story**: opens the link in a new tab.
- **Open a history entry**: restores its form and result.
- **Clear history**: first tap shows "Tap again to clear all"; second tap clears. (Shared control, `ResultHistory.tsx`.)

### Data on this page

See [data.md](data.md).
