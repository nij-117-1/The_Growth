# Key Points: flow

## The steps, in order

1. The person opens Key Points from the Learn category, or with `/learn/key-points`. The empty state is shown with three example topics. (Page spec 1.)
2. The person enters a topic, chooses the level and the style (or keeps the defaults), and chooses "Show main points". Or they tap an example topic first. (Page spec 1.)
3. The first pass returns a summary and the list of main points. The list is saved in this browser. (Page spec 1.)
4. For each point the person can:
   - a. tap "Explain" to open it and load its detail, or
   - b. tap "I get this" to tick it (no model call), or
   - c. tap "Explain next" or "Go to it" to open the first unticked point.
5. When every point is ticked, "You have the whole map" appears. The person can change the topic or press "Regenerate" for another angle.

Branches:

- If a map with explanations or ticks exists and the person submits a new topic or settings, the app asks first: 'Replace the points for "{topic}"? Its explanations and ticks will be lost.' Cancelling keeps the map.
- If the first pass fails, the error shows under the form and the last map stays.
- If an explanation fails, the message shows under that point with "Try again"; the other points are not changed.
- If the person opens a point while another point is being explained, both run; each result is merged on its own.

---

## Page spec 1: Key Points page

**Identity**

- Route: `/learn/key-points`.
- Source: `webui/src/app/(authenticated)/learn/key-points/page.tsx` (server component). It renders `KeyPointsRoute`, which wraps `KeyPointsPage` from `webui/src/features/learning/key-points/components/KeyPointsPage.tsx` (client component) in `ToolSessions`.
- Real URL: `/learn/key-points`.

**Purpose:** show the main points of a topic, then explain only the ones the person wants.

**Layout regions**

1. Header: the title, the description, and the draft status control ("Draft options", with reset and clear).
2. Form (the left column on desktop): Topic, Expertise Level, Explanation Style, the "Show main points" button, the AI note, and the example topics (only before the first map).
3. Result (the right column on desktop, or a separate view on phones): the toolbar, the summary, the progress card with the list, and the folded ticked group.
4. Empty state card (dashed border) when there is no map.

**On-screen text** (`KeyPointsPage.tsx` and `KeyPointsResult.tsx`)

- Page title: "Key Points". Browser title: "Key Points | Learning" (`key-points/page.tsx`).
- Description: "Grasp the core of a topic fast. Read the main points, explain only the ones you need, and tick off what you know."
- Busy line: "Mapping main points…".
- Topic field: label "Topic", placeholder "e.g. UI vs UX differences".
- "Expertise Level" select: choices Beginner, Intermediate, Expert. A custom value is allowed; its placeholder is "e.g. postgraduate".
- "Explanation Style" select: choices Random, Academic, Practical, With Examples, Conceptual. A custom value is allowed; its placeholder is "e.g. history-first".
- Submit: "Show main points". While running: "Mapping…".
- AI note (under the button): "AI-generated. Your topic and settings are sent to an AI model."
- Example topics (only before the first map): "Or start with one of these" then the buttons "UI vs UX differences", "Photosynthesis basics", "How vaccines work".
- Empty state: title "No main points yet". Text "Enter a topic and choose Show main points. You get a short summary and a list you can work through one point at a time."
- Result:
  - Toolbar: "Copy", "Download", "Regenerate", with the label "Result actions" for screen readers (`ResultActions.tsx`).
  - Summary card titled "Summary".
  - Progress card: heading "Main points", a count on the right, a bar labelled "Points understood".
  - "Next up" row, with "Go to it" (when the point is open) or "Explain next".
  - Point rows: the number and the concept name; the button "I get this" (toggles; pressed state); the button "Explain" (or "Hide" when open). Screen-reader label: "Explain {concept}" or "Hide {concept}".
  - Point detail (when open): while loading "Explaining {concept}…"; on error the message and "Try again"; when empty "No details yet."; with detail: the explanation and the "Practical example" card.
  - Ticked group: a disclosure "Understood ({n})".
  - Completed card: "You have the whole map" and "Every point is ticked. To go further, change the topic in the form, or use Regenerate for a different angle on the same topic."
  - Footer note in the result: "AI-generated, so check anything important. Explain sends that point to the model."
- Errors: "Could not reach the server. Please try again." (network), or the server's own message (for example "Topic is required", "Required" under the fields). When no map came back: "No main points came back. Use Regenerate to try again."

**States**

- Empty: the dashed empty card and the example topics.
- Loading: the busy line "Mapping main points…" and the button "Mapping…". The form is disabled.
- Loading one point: "Explaining {concept}…" inside that point.
- Error: the red line under the form (first pass) or under the point (detail). The map is kept.
- Success: the result, with the toolbar and the list.

**Actions**

- "Show main points": builds a new map and replaces the last one (after the replace question when there is progress). Undo: none; the old map is gone.
- "Explain" on a point: loads its detail once and keeps it. Undo: "Hide" closes the panel (the detail stays).
- "Try again" on a point: loads the detail again.
- "I get this": toggles the tick. Undo: tap again.
- "Explain next" / "Go to it": opens the first unticked point and moves to it.
- "Regenerate": builds a new map with the same form values (the same replace question applies).
- "Copy": copies the map as Markdown, including any opened details. "Download": downloads the same text (the file is named by the shared toolbar).
- Example topic buttons: fill the topic only; nothing is sent until "Show main points".
- "Reset to defaults" / "Clear saved draft" (draft status): reset the form, or clear it. The draft status text shows where it is kept.

**Data on this page:** see `data.md`.

---

## Keyboard and screen reader notes

- "Go to it" opens the point and moves focus to it (`KeyPointsResult.tsx`).
- The detail loading line uses `role="status"`; its error uses `role="alert"`.
- The expand buttons set `aria-expanded` and `aria-controls`.
