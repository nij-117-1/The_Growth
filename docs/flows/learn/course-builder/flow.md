# Course Builder: flow

## The steps, in order

1. The person opens Course Builder from the Learn category, or with `/learn/course-builder`. The empty state shows a sample outline. (Page spec 1.)
2. The person fills the topic, the level and the style (or keeps the defaults), and chooses "Create Outline & Chapter 1". (Page spec 1.)
3. The outline appears with every chapter pending, and chapter 1 is written and shown. (Page spec 1.)
4. For the next chapter the person either:
   - a. types a note in "What do you expect in the next chapter?" (optional) and chooses "Write chapter {n}", or
   - b. chooses "Skip this chapter" to leave the chapter for later.
5. The person may open the outline to edit it: rename, move up or down, remove or add a chapter, or "Read now" for a skipped one. Read chapters cannot be changed. (Page spec 1.)
6. The person may export the outline and the chapters read so far as Markdown. (Page spec 1.)
7. When every chapter is read or skipped, the "Up next" card says so. When the outline ends, "You have reached the last chapter of this outline." appears.

Branches:

- If a course exists with read chapters and the person starts a new course, the app asks first: "Start a new course? This replaces the outline and the {n} chapter(s) you have read."
- If the outline call fails, the error shows beside the form and the last course stays.
- If a chapter call fails, the error shows in the chapter area. The outline and the other chapters stay.
- If the person adds a chapter that already exists (same title, any case), "That chapter is already in the outline." appears and nothing is added.
- If the outline has one chapter left, it cannot be removed. Read chapters cannot be removed or moved.

---

## Page spec 1: Course Builder page

**Identity**

- Route: `/learn/course-builder` (with an optional `?session=<id>`).
- Source: `webui/src/app/(authenticated)/learn/course-builder/page.tsx` (server component) renders `CourseBuilderRoute`, which wraps `CourseBuilderPage` from `webui/src/features/learning/course-builder/components/CourseBuilderPage.tsx` (client component) in `ToolSessions`.
- Real URL: `/learn/course-builder`.

**Purpose:** teach a topic one chapter at a time, with an outline the person can shape.

**Layout regions**

1. Header: the title, the description, and the draft status control.
2. Form (left on desktop): Topic, Expertise Level, Explanation Style, the submit button, and the AI note.
3. Result (right on desktop, or a separate view on phones): the "Up next" card (sticky on desktop; a bottom bar on phones), the outline card, the chapter list.
4. Empty state (no course yet) with a sample outline.

**On-screen text** (`CourseBuilderPage.tsx`, `CourseResult.tsx`)

- Page title: "Course Builder". Browser title: "Course Builder | Learning" (`course-builder/page.tsx`).
- Description: "Learn a topic properly, one short chapter at a time. Shape the outline, then say what you want each chapter to cover."
- Busy lines: "Planning chapters…" (outline) and "Writing chapter…" (chapter).
- Topic field: label "Topic", placeholder "e.g. FastAPI Architecture".
- "Expertise Level": choices Beginner, Intermediate, Expert; a custom value is allowed with the placeholder "e.g. postgraduate".
- "Explanation Style": choices Random, Academic, Practical, With Examples (the shared `explanationStyleOptions` list); hint "Random picks a style for you. Choose Other / Custom to type your own."; a custom value is allowed with the placeholder "e.g. history-first".
- Submit: "Create Outline & Chapter 1" (when there is no course) or "Start new course" (when there is one). While running: "Planning…".
- AI note: "AI-written. Your topic, level, style and chapter requests are sent to an AI model."
- Replace confirmation (browser confirm): "Start a new course? This replaces the outline and the {n} chapter(s) you have read." (the word "chapter" becomes "chapters" when the count is not 1).
- Empty state: title "No course yet". Text "Fill in the form to get the outline and the first chapter. You can then edit the outline and ask for each chapter in turn." Sample: "Example outline for “Git rebasing”, shown only as a sample:" with the three items "What a commit history is", "Why rebase instead of merge", "Interactive rebase in practice".

"Up next" card (`CourseResult.tsx`):

- Label: "Up next · chapter {n} of {total}", then the chapter title.
- Note disclosure: "Add a note for this chapter (optional)" when empty, or "Your note for this chapter" when filled. Inside: the label "What do you expect in the next chapter?" with "(optional)", a text box with the placeholder "e.g. Show a small code example and compare it with the previous chapter", and a counter "{n}/1000".
- Button: "Write chapter {n}" (while running: "Writing chapter…").
- Button: "Skip" and "this chapter" (the words "this chapter" are hidden on phones).
- Hint under the buttons: "Sent to an AI model: topic, level, style, the outline and your note." (while writing: "Writing chapter {n}. Your note and the outline are sent to an AI model.").
- When nothing is pending: "Every chapter is read or skipped. Read a skipped chapter from the outline whenever you like." or "You have reached the last chapter of this outline.".

Outline card:

- Heading "Outline", with the count of skipped chapters (", {n} skipped").
- Toggle: "Show outline and export" or "Hide outline" (`aria-expanded`).
- "Edit chapters" or "Done editing".
- Entries: the chapter number and title; "next" marks the next chapter; "skipped" marks a skipped one. A read chapter is locked (no editing tools).
- Edit tools per unread entry (icon buttons with these labels): "Rename chapter {n}", "Move chapter {n} up", "Move chapter {n} down", "Remove chapter {n}".
- In rename mode: the field label "Title for chapter {n}", "Save" and "Cancel" (Escape cancels).
- Remove confirmation (browser confirm): `Remove chapter {n}, "{title}", from the outline? It has not been written, so no chapter text is lost.`
- "Read now" on a skipped chapter.
- Add a chapter: field label "Title of a chapter to add", placeholder "Add your own chapter", button "Add". Duplicate warning: "That chapter is already in the outline."
- "Before you start" box (when there are prerequisites): the list of prerequisites.
- Export row: "Export the outline and the chapters read so far", buttons "Copy Markdown" (then "Copied"), "Download .md". The screen-reader status: "Markdown copied to the clipboard".

Chapter list:

- Each chapter is a disclosure with the summary "Chapter {n}: {title}". The open one is the last read chapter.
- Inside: "You asked for: {note}" (when there was a note), the explanation (Markdown), "Key terms" with the term chips, and the "Analogy" callout.
- A skipped chapter in the list reads "Chapter {n}: {title} (skipped). Read it from the outline whenever you want."

Errors: "Could not reach the server. Please try again." (network). The server messages from the schemas: "Topic is required", "The outline came back empty. Please try again.".

**States**

- Empty: "No course yet" and the sample outline.
- Loading: "Planning chapters…" (the outline) or "Writing chapter…" (a chapter). The form and the controls are disabled.
- Error: a red alert beside the form for the outline, or in the result for a chapter. The course stays.
- Success: the outline, the "Up next" card, and the chapters read so far.

**Actions**

- "Create Outline & Chapter 1": builds the outline and writes chapter 1. Undo: none. The old course is replaced after the confirm.
- "Start new course": the same as above, for a course that exists.
- "Write chapter {n}": writes the next pending chapter with the note. The note is cleared after it is used. Undo: none.
- "Skip this chapter": marks the next chapter skipped. Undo: "Read now" on the skipped chapter.
- "Read now": writes a skipped chapter. The note draft is kept for the next chapter.
- Rename, move, remove, add: edit the outline only. Removal asks first. Undo: none.
- "Copy Markdown" and "Download .md": export the outline and the read chapters.
- "Reset to defaults" and "Clear saved draft" (draft status): reset or clear the form and the course.

**Data on this page:** see `data.md`.

---

## Keyboard and screen reader notes

- The "Up next" card is a labelled region. After a chapter is written, the focus moves to its heading.
- Errors use `role="alert"`; the copy status uses `role="status"`.
- The Escape key cancels a rename.
