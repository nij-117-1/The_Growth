# Promises I made: flow

## Steps

1. The person opens `/personal/promises`. The list loads with today's date.
2. If there are no promises, the empty state shows three example promises to tap.
3. The person types a promise in **New promise** and presses **Add**, or taps an example to fill the box and then presses **Add**.
   - Branch: empty text → **Add** is disabled.
   - Branch: save fails → the error under the form; the text stays.
4. The new promise appears in **Open** with "Made {date}.".
5. After seven days a promise moves to **Time to check** and asks "Did you keep it?".
6. For each promise, the person chooses:
   - **Kept it** → moves to **Kept** and adds an Activity log entry.
   - **Still working on it** (or **Reopen** when it is not kept or kept) → back to **Open** and the seven-day clock starts again.
   - **Could not keep it** → moves to **Not kept**, with a note and a link to practise an apology.
   - **Delete** → **Tap again to delete** → removes it.
7. The count line above the sections shows counts, for example "1 to check · 2 open · 1 kept".

## Page 1: Promises I made (`/personal/promises`)

**Identity**
- Route: `/personal/promises`. Source: `webui/src/app/(authenticated)/personal/promises/page.tsx`; screen `features/people/components/Promises.tsx`.
- Route group removed from the URL. Server page with a client screen.

**Purpose**
- Write the small promises you made, and check them once a week.

**Layout regions**
1. Header: icon, title and description.
2. Add form: "New promise" field and **Add** button.
3. Status line (saving, or a short confirmation), and any error.
4. Count line and the four sections (or the empty state).

**On-screen text**

Header:
- Title "Promises I made". Description "Trust grows when people do what they said. Write only what you want to. Look back once a week."

Add form:
- Label "New promise"; placeholder "Call Gran on Sunday"; button "Add"; while saving "Saving…".

Status lines: "Added.", "Marked as kept.", "Will check again in a week.", "Reopened.", "Noted.", "Deleted.".

Errors: "Check what you typed and try again." (validation) · "Could not save. Your text is kept. Try again." (server) · "Could not save. Try again." (browser).

Empty state (`Promises.tsx`):
- Title "No promises yet". Text "Write one small thing you will do. Tap an example to fill it in, then Add."
- Example buttons: "Call Gran on Sunday", "Send Sam the notes by Friday", "Water the plants while away".

Sections (`Promises.tsx`, order as listed):
- **Time to check** (heading count in brackets). Hint: "Checked once a week. Did you keep these?"
- **Open**. Hint: "Still ahead of you."
- **Not kept**. Hint: "It happens. Telling the person early helps."
- **Kept**. Hint: "Done."

Each promise shows:
- The text.
- For Time to check: "Did you keep it?".
- "Made {date}." followed by "Time for the weekly check." (due), "Open." (open), "Not kept." (missed) or "Kept." (kept).
- For Not kept: "It happens. Telling the person early and plainly helps." and the link "Practise an apology" (to `/personal/feel`).
- Buttons: "Kept it" (not shown for kept items); "Still working on it" (due and open) or "Reopen" (not kept and kept); "Could not keep it" (due and open only); "Delete" → "Tap again to delete" (with a screen-reader label "promise: {text}").

**States**
- Empty: the empty state above, with the three examples.
- Loading: the route's loading state, "Loading your promises…".
- Saving: "Saving…" next to the form.
- Error: an alert with the message; the list is not changed.
- Success: the status line; the list updates.

**Actions**
- **Add** → adds a promise (not confirmed; easy to delete).
- **Kept it** → marks kept (reversible with Reopen).
- **Still working on it** → restarts the seven-day clock (reversible).
- **Could not keep it** → marks not kept (reversible with Reopen).
- **Delete** → two taps; removes the promise and its Activity entry.

**Data on this page**: see [data.md](data.md).

## Branches summary

- Empty text → Add disabled.
- No promises → examples shown.
- Kept → Activity entry added; any other change → Activity entry removed.
- Seven days since last check and still open → moves to Time to check.
