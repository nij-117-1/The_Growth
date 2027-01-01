# Bounce back: flow

## Pages and order

1. **Open the page** at `/personal/feel/bounce-back`. Source: `webui/src/app/(authenticated)/personal/feel/bounce-back/page.tsx`, rendering `webui/src/features/gym/feel/components/BounceBack.tsx`.
   - While loading: the page shows the loading placeholder.
   - **No entries yet:** the "To try" list shows the example, and there is no next step.
   - **Entries exist:** the next step shows at the top, the form is below it, and the two lists sit beside the form.
2. **Fill in the four questions.** Required: "What happened?" and "One small thing to try next". Optional: "What was mine?" and "What was not mine?".
   - Save stays disabled until both required answers have text. The line under the button then names what is missing.
3. **Save and try it.** The entry is saved at the top of "To try". If it is the only open entry, it becomes the next step.
4. **I tried it** (on the next step or on any open entry in the list): the optional "How did it go?" box is sent with the try. The entry moves to "What I came back from".
5. **Delete** (two taps, on the next step or on any entry): removes the entry.

## Page spec: bounce-back

### Identity

- **Route:** `/personal/feel/bounce-back`
- **Source:** `webui/src/app/(authenticated)/personal/feel/bounce-back/page.tsx` (server page) and `webui/src/features/gym/feel/components/BounceBack.tsx` (client component).
- **Route group:** `(authenticated)`, not in the URL.
- **Page title:** "Bounce back | Feeling Exercises".

### Purpose

Help the person turn a bad moment into one small step, and keep track of the steps they have tried.

### Layout regions

1. Back link and help list (shared).
2. Header: title, one-line intro, and progress line.
3. Next-step card (only when there is an open entry).
4. Left column: the form.
5. Right column, labelled "Your entries": "To try" list, then "What I came back from" list.

### On-screen text

**Back link and help (shared)**

- "← Feel"
- "I need help now"

**Header**

- Title: "Bounce back"
- Intro: "When something went wrong. Four questions, about 5 minutes."
- Progress (only when there is at least one entry): "{tried} of {total} small steps tried."

**Next-step card (when an open entry exists)**

- Heading: "Your next step"
- The small step, shown large.
- Disclosure summary: "What happened, and the sorting". Inside: "What happened?" with the answer; "What was mine?" and "What was not mine?" when filled in.
- Try form (see below).
- Delete (see below).

**Try form (on any open entry)**

- Label: "How did it go?" with "(optional)" after it.
- Button: "I tried it". It is the primary style on the next step and outline style on the others.

**Delete button (on any entry)**

- Normal label: "Delete"
- After the first tap: "Tap again to delete this entry"

**Form (left column)**

Each question has a label, a hint, and a placeholder example. The placeholder is the example text.

1. Label "What happened?". Hint "Just the facts, as a camera would see them.". Example "e.g. Missed the bus and arrived late to the team lunch."
2. Label "What was mine?". Hint "Something I did or could do differently. Optional.". Example "e.g. I left at 8:40, not 8:30."
3. Label "What was not mine?". Hint "Luck, timing, other people. Optional.". Example "e.g. The bus route changed without notice."
4. Label "One small thing to try next". Hint "Small enough to do this week.". Example "e.g. Set two alarms tonight."

- Save button: "Save and try it", or "Please wait…" while saving.
- Missing line (only when something required is empty): "To save, add what happened and one small thing to try next." The words change to match what is missing.
- Status line after a success: "Saved. Come back when you have tried your small step.", "You tried. That counts, however it went.", or "Deleted."
- Error line: "Something went wrong. Your words are kept. Try again." (network or unexpected failure). Server messages can also appear: "Fill in the needed answers first.", "Keep it under 1000 characters.", "That entry no longer exists.", "Could not save. Your answers are kept. Try again.", "Could not delete. Try again."
- Practice line: "This is practice, not therapy. If anyone is in danger, contact local emergency services or a trusted person. Saved to your account and not sent to any AI."

**"To try" list (right column)**

- Heading: "To try"
- Empty example: "Nothing waiting. For example: “Failed the driving test. Next: book one lesson on roundabouts.”"
- When the next step is shown and no other entries wait: "Nothing else waiting."

**"What I came back from" list (right column)**

- Heading: "What I came back from"
- Empty text: "Entries you have tried move here, to read on a bad day."
- Each entry's summary is the first 80 characters of "What happened?".
- Inside an entry: "What was mine?", "What was not mine?", "One small thing to try next" (when filled), and after a try "How it went".

**Safety note (when any text suggests danger)**

- Heading: "You matter, and you don't have to handle this alone."
- Text and help list as in the shared safety note (see `webui/src/features/gym/feel/components/SafetyNote.tsx`).

**Source of these strings:** `BounceBack.tsx`; the messages in `webui/src/features/gym/feel/actions/inner.ts`; the missing-answer wording in `bounce-back-view.ts`; the loading text in `loading.tsx`.

### States

- **Empty (no entries):** the "To try" list shows the worked example. "What I came back from" shows its empty text. No next step card.
- **Loading:** "Loading your bounce-backs…" with a skeleton block. The input stays on the page once it loads.
- **Error:** an inline alert with the message (see Error line above). The typed words are kept on the form, and the try text is kept per entry.
- **Success:** the status line shows the success message. Next actions: the entry appears in the list, the next step updates, and the form clears after a save.

### Actions

- **Save and try it:** saves a new entry at the top. Not confirmed; the entry is kept and can be deleted.
- **I tried it:** records the try and the optional text. Not confirmed; cannot be undone from this screen (there is no "untry").
- **Delete (two taps):** removes the entry. The first tap changes the label to "Tap again to delete this entry"; the second tap deletes. The button is disabled while a save is running.
- **← Feel:** navigates to `/personal/feel`.
- **I need help now:** opens the helpline list.

### Data on this page

See `data.md`. The page reads the person's reflections once on load and writes on each save, try, and delete.
