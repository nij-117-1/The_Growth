# Resources: flow

## The steps, in order

1. The person opens Resource Suggestor from the Learn category. The form and the empty result area show. (Page spec 1.)
2. The person fills in "What you already know" and "What you want to learn", optionally a format and preferences, and chooses a search mode tab. (Page spec 2.)
3. The person presses the button for the chosen mode. The list, the path summary and the next steps appear. (Page spec 3.)
4. The person saves or marks resources done, or refines the list with one more constraint. (Page spec 4.)
5. The person can reopen an earlier run from History. (Page spec 5.)

Branches:

- If a required field is empty, the message under the field appears and nothing is sent. "Background subject is required" and "Target topic is required".
- If web search finds no usable results, the list is AI-only and the note shows.
- If the request fails, the message shows and the inputs stay in the form.
- If the server cannot be reached, the suggestor shows the failure line and keeps the inputs.

---

## Page spec 1: Resource Suggestor

**Identity**

- Route: `/learn/resource-suggestor`.
- Source: `webui/src/app/(authenticated)/learn/resource-suggestor/page.tsx`, `components/pages/ResourceSuggestorPage.tsx`.

**Layout regions**

1. Page title and the mode tabs.
2. The form (left, or above on a narrow screen).
3. The result area (right, or below), with the empty message until a run is made.
4. The history panel.

**On-screen text** (`ResourceSuggestorPage.tsx`)

- Page title: "Resource Suggestor".
- Empty result area: title "Your reading path appears here".
- Examples: a fill note "Fills the fields. Nothing is sent until you press the button." and example fills such as "Machine Learning and Deep Learning" with "Python programming and basic statistics".

---

## Page spec 2: The form and the mode tabs

**On-screen text**

- Mode tabs (`SEARCH_MODES`):
  - "Web search": hint "Searches the web and only lists links it found."
  - "AI only": hint "The AI answers from its own knowledge. Nothing is searched, and links are not checked."
- Field "What you want to learn" (target topic): placeholder "e.g. Machine Learning and Deep Learning".
- Field "What you already know" (background subject): placeholder "e.g. Python programming and basic statistics".
- Field "Preferred Format": the format choices "Any format (mix)", "Video tutorials", "Books", "Online courses", "Hands-on projects", "Articles & docs".
- Field "Additional Preferences": placeholder "e.g. I prefer video tutorials and hands-on projects. I can dedicate 10 hours per week." The hint line reads "Optional — learning style, time, format, difficulty, constraints".
- Required-field messages: "Background subject is required"; "Target topic is required".
- Mode note under the button (web): "Sends searches built from your topic and level to a web search engine, then your background, topic, format and preferences to the AI model for your account. Failed runs keep your inputs."
- Mode note under the button (AI only): "Sends your background, target topic, format and preferences to the AI model for your account. Nothing is searched. Failed runs keep your inputs."
- Button, web mode: "Search & Suggest". Button, AI mode: "Suggest Resources".
- Busy text, web mode: "Searching the web…" and "Searching the web, then the AI picks from the results. This can take a minute. Your inputs stay here."
- Busy text, AI mode: "Asking the model…" and "The AI is writing your list from its own knowledge. This can take a minute. Your inputs stay here."

**Actions**

- Pick a mode tab: changes the mode; the next run uses it.
- Press the button: runs the suggestor for the chosen mode.
- An example fill: fills the fields only.

---

## Page spec 3: The result

**On-screen text** (`ResourceSuggestorResult.tsx`)

- Summary heading: "Learning Path Summary".
- Next steps heading: "Next Steps".
- Each resource card:
  - Labels: "Start here" (the first resource not yet done), "Why this one", "Before you start", "How to get it".
  - Badge "From web search" when the link came from a search result.
  - Badge "Unchecked link" when the link was not checked (AI only runs).
  - Link text "(opens in a new tab)"; for a search link "(opens a web search in a new tab)".
- Save control: "Save" or "Saved" (pressed state).
- Done control: "Mark done" or "Done".
- Fallback note (web mode, when no usable results): "Web search returned no usable results, so these are AI suggestions. They were not checked against the web."

**Actions**

- Open a resource link: opens in a new tab.
- "Save" / "Saved": toggles the resource's saved flag; the history entry is updated.
- "Mark done" / "Done": toggles the resource's done flag; the history entry is updated.

---

## Page spec 4: Refine this list

**On-screen text**

- Group label "Refine this list".
- Hint: "Runs the suggestor again with that one change added. Each run is added to History."
- Buttons: "More videos", "More free", "Shorter path".
- Constraints sent (from `refinements.ts`):
  - More videos: prefer video resources (YouTube or video courses) for at least half of the list.
  - More free: use only resources that are free to access, and say so in access information.
  - Shorter path: the constraint text in `refinements.ts` (the wording was not read in full).

**Actions**

- A refine button: runs the same form with one extra constraint. The result replaces the list on the page, and the run is added to History.

---

## Page spec 5: History

**On-screen text** (`SuggestHistoryPanel.tsx`)

- The list of the last 10 runs, newest first. Each entry shows its subject and its date.
- Heading and clear control labels were not read in full.

**Actions**

- Open an entry: fills the form from the entry and shows its result. It does not run again.
- Clear: removes the browser's history. Nothing on the server is removed, because nothing is kept there.

---

## Keyboard and screen reader notes

- The mode choices are buttons with a pressed state (`aria-pressed`).
- The refine controls are a labelled group ("Refine this list").
- Required-field messages appear under their fields.
- Busy and failure text appear as status or alert lines.
