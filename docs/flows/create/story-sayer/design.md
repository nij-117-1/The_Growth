# Story Sayer: design

The files `webui/src/app/(authenticated)/create/story-sayer/page.tsx` and `webui/src/features/learning/story-sayer/components/ThreadView.tsx` are marked as an adopted design (design-lab, 2026-12-30). The differences from the project UI rules are listed at the end.

## Layout

**List page, desktop and phone**

- One column in a capped width of 56 rem (`max-w-4xl`). Header, then the due panel, then the story cards in two columns from `sm` (one column on phones), then the start disclosure.
- The start form is at the top only when there are no stories. Once stories exist, it folds into "Start a new story".

**Story page, desktop (from `lg`, about 64 rem)**

- Two columns. The side column (20 rem, sticky, scrolls on its own when tall) holds the add form, the chapter list, and the delete button. The main column holds the tabs and the story.
- The header sits across the top, with the copy/download toolbar on the right.

**Story page, tablet (`md` to `lg`)**

- One column. The tabs come first and the side column (add form, chapter list, delete) sits below them. The tab bar is not sticky at this width.

**Story page, phone (below `md`)**

- One column. The chapter list is a horizontally scrolling row of buttons at the top. The tab bar is a sticky strip below the app bar. The add form comes after the tabs. A sticky "Add a topic" button sits above the bottom edge on the Story tab.

## Patterns

- **Card:** story cards on the list (whole-card link, title, badge, chapter count, review line, and topic path); the chapter articles on the Story tab; the add form; the start form.
- **Tabs:** four tabs (Story, Crux sheet, Connections, Recall).
- **Disclosure:** "The crux (N facts)" on each chapter; the example questions in Recall; "Add notes (optional)" in the add form; "Add your own notes (optional)" in the start form; "Start a new story" on the list.
- **Chips:** "Try:" example topics on the start form; "Go deeper" suggestions on each chapter.
- **Confirmation dialog:** for "Remove it" and "Delete story" (AlertDialog with Cancel and a named action).
- **List:** the chapter list (numbered buttons) and the facts and cast lists.
- **Toggle chips:** the term filter on the Connections tab (one term at a time).
- **Grade row:** four equal buttons for the recall grades, each showing the next interval.
- **Dialog:** the delete and remove confirmations only.

## Colour roles

- **Primary action:** "Tell me the story", "Continue the story", "Recall now" (outlined on the header), the selected tab.
- **Primary tint:** the due panel (border and background at low strength); "Joins chapters" badge is filled primary.
- **Warning:** "not clearly told in the story" uses the muted icon and text, not a warning colour.
- **Destructive:** the error lines and the delete button text; the confirmation action is filled destructive.
- **Muted text:** the chapter line, the AI notes, the bridge line (in a primary left border), and the interval lines.
- **Card surface:** chapter articles, the story cards, the add form.

## Type and spacing

- Story title: large bold heading (larger from `sm`).
- Chapter title: large semibold.
- Chapter label: small, medium weight, muted.
- The narrative uses the prose layout of the shared Markdown view.
- Spacing: 6 units between chapters; 4 units between the add-form parts; 3 units between cards.

## Interaction rules

- **Destructive action:** "Remove it" and "Delete story" open a confirmation that names the object (the chapter or the story title) and says what is lost. Nothing is removed on the first tap.
- **Undo:** none for removal. The confirmation text says "This cannot be undone" for the story.
- **Keep input:** the topic, notes, and correction stay on screen when an action fails.
- **Progressive disclosure:** notes, the crux of each chapter, and the answers are folded away until opened.
- **Keyboard:** tabs, chapter buttons, and the grade buttons are reachable by keyboard with visible focus. The Connections filter uses "pressed" state.
- **Screen readers:** the status line (role status) carries notices and the working text; the error line (role alert) carries failures. The Cast and Crux headings are real headings.
- **Reduced motion:** the spinner stops when reduced motion is set; the scroll to a new chapter is a plain jump after a short wait.
- **AI labels:** "AI-generated story" in the header, and the AI note under each form.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

The list page's comment names these differences, on purpose:

- **The page opens on what is due and on the person's own stories.** The start form folds away once there are stories.
- **Each story card shows its review state**, so the next step is one tap away on a phone too.

The story page's comment names these:

- **The review state and a "Recall now" action sit in the header.** A link can open the Recall tab directly.
- **The add-topic form stays in the side column on desktop.**

Other points:

- The story page has several actions on the Story tab (rewrite, remove, add, and delete). Each is a separate control; the rules' "one primary action per view" is met by the "Continue the story" button being the only filled one in the add form.
- The Story tab's sticky "Add a topic" button is a second filled button on phones. The file does not explain that choice.
