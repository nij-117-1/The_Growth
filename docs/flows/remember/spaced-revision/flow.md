# Spaced Revision: flow

## Pages in order

1. **Today**: `/remember/memory-revision`. Lists what is due. Primary action is Start review, Start quiz, Create mnemonics, or nothing due.
2. **Saved sets**: `/remember/memory-revision/sets`. Every set, due first.
3. **One set**: `/remember/memory-revision/[id]`. Recall, grade, edit, delete.

Branches:

- From Today, **Start review** opens the first item in the due queue → page 3.
- From Today, **Start quiz** → `/remember/memory-quiz` (another app).
- From Saved sets, a card → page 3.
- From page 3, after a grade:
  - more sets due → **Next set** → page 3 for the next id;
  - nothing else due → **All saved sets** → page 2.
- Unknown id on page 3 → "Set not found" → **All saved sets** → page 2.

---

## Page 1: Today

### Identity

- Route: `/remember/memory-revision`.
- Source: `webui/src/app/(authenticated)/remember/memory-revision/page.tsx`.
- Route group `(authenticated)` removed: `/remember/memory-revision`.
- Server component. Renders `TodayView` (client-side display).

### Purpose

Show how much is due today and give one clear next step.

### Layout regions

1. Page heading and short description.
2. Memory tab bar (from the shared layout).
3. Today card: headline, detail line, and the action buttons.
4. Saved sets due list (with "And N more" after the first few).
5. Quiz questions due list (with "And N more topics" after the first few).

### On-screen text

Page (`memory-revision/page.tsx`):
- Heading: "Spaced Revision"
- Description: "Test yourself on saved sets and quiz questions just before you would forget them."
- Browser title: "Today | Memory"

Today card (`learning/memory/components/TodayView.tsx`):
- Headline when work is due: "N due today" (N is the total of sets and questions due).
- Headline when nothing is due and nothing exists: "Nothing to remember yet".
- Headline when caught up: "You’re caught up".
- Detail when work is due: "N saved set(s), N quiz question(s)." (singular "set" and "question" when the count is 1).
- Detail when nothing exists: "Make mnemonics from facts such as “The 8 planets in order”, or add quiz questions."
- Detail when caught up: "Next review in …" (a short gap, for example "3 days"), or "Nothing is scheduled."
- Action buttons:
  - "Start review" (first due set).
  - "Start quiz" (when questions are due, primary or secondary).
  - "Create mnemonics" and "Add questions" (when nothing exists).
  - "Practise early" (caught up, questions exist) or "Create mnemonics" (caught up, no questions).
- Empty lists:
  - "No saved sets due."
  - "No quiz questions due."
- Badge on a set: "New".

### States

- **Empty (nothing at all)**: headline "Nothing to remember yet", action "Create mnemonics".
- **Loading**: `loading.tsx` shows skeleton blocks and the text "Loading your memory items" (screen reader only).
- **Error**: `error.tsx` shows "Could not load your memory items", "Your saved data has not changed. Please try again.", and "Try again". Input is not kept (nothing was typed here).
- **Success (due work)**: the card shows the count and the primary action.

### Actions

- Start review: link to the first due set. No confirm.
- Start quiz: link to `/remember/memory-quiz`. No confirm.
- Create mnemonics / Add questions / Practise early: links. No confirm.

### Data on this page

See [data.md](data.md). It reads saved sets and the question bank.

---

## Page 2: Saved sets

### Identity

- Route: `/remember/memory-revision/sets`.
- Source: `webui/src/app/(authenticated)/remember/memory-revision/sets/page.tsx`.
- Server component.

### Purpose

List every saved set, with due ones first, so you can open one to review.

### Layout regions

1. Heading, description, and "Create a set" button (top right on wide screens).
2. Due banner ("Due today (N)" with its Start review link, when anything is due).
3. Count line.
4. Grid of set cards (two columns on medium screens and up).

### On-screen text

- Heading: "Spaced Revision".
- Description: "Test yourself on your saved mnemonic sets just before you would forget them."
- Button: "Create a set".
- Count line: "N saved · N due for revision".
- Card badges: "Due", or the short date of the next review.
- Card detail: the technique, then "N hooks", then "reviewed N×" or "not reviewed yet".
- Empty state title: "No saved sets yet". Text: Try “The 8 planets in order”. Create the mnemonic, then choose “Save for revision” to keep it here for review. Button: "Create mnemonics".
- Browser title: "Saved sets | Memory".

### States

- **Empty**: the "No saved sets yet" state above.
- **Loading**: shared loading screen (see page 1).
- **Error**: shared error screen (see page 1).
- **Success**: the cards, due first (the most overdue first), then the rest by next review date.

### Actions

- Each card: opens page 3. No confirm.
- Create a set / Create mnemonics: goes to `/remember/memory-helper`.

### Data on this page

See [data.md](data.md): title, due date, technique, hook count, times reviewed.

---

## Page 3: One set

### Identity

- Route: `/remember/memory-revision/[id]`.
- Source: `webui/src/app/(authenticated)/remember/memory-revision/[id]/page.tsx`.
- Server component for the lookup. The review screen, `RevisionDetail`, is a client component.

### Purpose

Recall one saved set, check it, grade it, and keep or edit its contents.

### Layout regions

1. Page title (the set's title) and "Spaced Revision" eyebrow label.
2. Status line: "Due for revision now" or "Next revision <date>", and "Remembered X of Y reviews" or "Not reviewed yet".
3. Edit panel (opened from "Edit set"): title field and memory hooks.
4. Recall area: a text box to type what you remember, then a button to check or show.
5. "What you are remembering" panel: the concepts and hooks, with the missed-items tick boxes.
6. Grade area: "How well did you remember it?" and four buttons.
7. Retention plan: steps with "Mark as done".
8. Delete area at the bottom, apart from the routine actions.

### On-screen text

- Eyebrow: "Spaced Revision".
- Status: "Due for revision now", "Next revision <date>", "Remembered N of N reviews", "Not reviewed yet".
- Edit: heading "Edit set", "Title" (field label), "Memory hooks" (legend), field labels "Hook N concept" and "Hook N text", remove label "Remove hook N", button "Save changes" (or "Saving…").
- Recall: label "Write what you remember (N items). Optional."; placeholder "Say it, or write the items from memory"; buttons "Show facts and hooks" and "Check and show facts and hooks".
- Heading: "What you are remembering".
- Missed items: legend "Missed any? Tick them (optional)"; status "Adding missed items…".
- Grade: "How well did you remember it?", hint "Keys 1 to 4 also work." (hidden on phones). Buttons: "Again", "Hard", "Good", "Easy".
- Grade aria text: "<label>, keeps the review date" when early, or "<label>, next review in <gap>".
- After a grade: "Recorded. Next revision in <gap>." Early note: "Early review. The schedule is unchanged."
- Next text: "N still due today." or "Nothing else is due now."; buttons "Next set" or "All saved sets".
- Retention plan heading: "Retention plan". Step action: "Mark as done".
- Delete: "Delete set". Confirm: "Tap again to delete “<title>”".
- Messages: "Changes saved."; "Your grade is saved, but the missed items were not added to the question bank." followed by the reason.
- Not found: "Set not found", "It may have been deleted.", button "All saved sets".
- Browser title: "Memory Revision | Learning" (the set title is shown on the page).

### States

- **Empty (no set)**: "Set not found" panel.
- **Loading**: `[id]/loading.tsx` skeleton.
- **Error**: shared error screen. Typed text is kept in the browser until a reload.
- **Success**: after a grade, the result line appears and the next action is offered.
- **Save error while grading**: "Could not save your review. Please try again." The grade is not shown as recorded.
- **Save error for progress**: "Could not save your progress. Please try again."
- **Save error for edit**: "Could not save your changes. Please try again."
- **Delete error**: "Could not delete this set." or "This set was already removed."

### Actions

- Show or check the recall text: shows the hooks. Nothing is saved.
- Tick missed items, then grade: missed items are added to the Question Bank. Failure keeps the grade.
- Again, Hard, Good, Easy: saves a grade and moves the set's next review (see [data.md](data.md)). No confirm. Keys 1 to 4 work.
- Mark as done on a retention step (a checkbox): saves the list of done steps. Unticking the box removes the step from that list.
- Edit set → Save changes: saves title and hooks. Review fields are not changed.
- Delete set: two taps. The first tap changes the label to "Tap again to delete “<title>”". The second tap deletes the set.

### Data on this page

See [data.md](data.md).
