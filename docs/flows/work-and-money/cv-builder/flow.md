# CV Builder: flow

## Pages and order

1. **My CV** at `/work/career/cv`. The only page in this app.

Order a person follows:

1. Open the page. The "Before you apply" list shows what is missing.
2. Fill in "About you": name, email or phone, and two or three lines about you.
3. Fill in "Work and study": work, volunteering and care, and education and training.
4. Tick the work lines to show under "Work you can show" (or add work in Get known if the list is empty).
5. Press "Save". Check the preview on the right (or below it on a phone).
6. Press "Copy" or "Download". Paste the text where you apply.

Branches:

- **Blank CV**: the preview shows a labelled example that cannot be copied or downloaded. Copy and Download are disabled.
- **Nothing to tick**: the "Work you can show" area shows an empty state with a link to Get known.
- **Unsaved changes**: the page says "Unsaved changes. Save to keep them." and the browser asks before the tab closes.
- **CV cannot be read**: an alert replaces the builder.
- **Save fails**: the typed text stays; the error line shows under the form.

## Page spec: My CV (`/work/career/cv`)

### Identity

- Route: `/work/career/cv`.
- Source: `webui/src/app/(authenticated)/work/career/cv/page.tsx` (server component). Client builder: `webui/src/features/career/components/CvBuilder.tsx`.
- Route group `(authenticated)` is removed from the address.
- Metadata title: "My CV".

### Purpose

Help the person write a short CV from their own facts, check it, and copy or download it.

### Layout regions

1. Header: title "My CV" and the intro "Built from your own facts."
2. Tab bar (shared with the job board).
3. Left column: "Before you apply" card, then the form (About you, Work and study, Work you can show, and the save row).
4. Right column (beside the form on desktop, below it on phones): the preview, the Copy and Download buttons, the plain text folder, and a note.
5. Footnote under the builder: about the shared CV and where its work lines come from.

### On-screen text

Header:

- Title: "My CV"
- Intro: "Built from your own facts."

Before you apply card:

- Heading: "Before you apply"
- When nothing is missing: "Nothing is missing. Copy or download the CV from the preview."
- When items are missing: "One thing is left:" (one item) or "{n} things are left:" (more).
- Items (from `cv-view.ts`, `cvChecklist`): "Add your name"; "Add an email or phone number so an employer can reply"; "Write two or three lines about you"; "Add one line of work, volunteering or training"; "Mark at least one skill as “Can show” on the job board"; "Record some work in Get known, so you can tick it here"; "Tick at least one piece of work you can show".

Form:

- Legend "About you": label "Name" (placeholder "For example: Alex Example"); label "Email or phone" (placeholder "For example: alex@example.com"); label "Two or three lines about you" (placeholder "What you do, what you want next. For example: Stock assistant who likes keeping things tidy.").
- Legend "Work and study": label "Work, volunteering and care" (placeholder "One line each: role, place, dates, what you did."); label "Education and training" (placeholder "One line each. For example: Food hygiene level 2, 2023.").
- Legend "Work you can show". Empty: title "No work recorded yet"; text "Add a course, a job or something you did in Get known. Milestones you have achieved show here too."; "For example: “Course: First aid (2024)”."; button "Add work in Get known". With items: "Tick what goes on this CV. {ticked} of {total} ticked."
- Save row: button "Save" (while saving "Saving…"); "Unsaved changes. Save to keep them." when changed; link "Go to the preview".
- Status line: "Saved." after a successful save.

Preview:

- Heading "Preview". When blank, a badge "Example, not your CV".
- Article label "Example CV" (blank) or "Your CV".
- Name placeholder "Your name" when empty.
- Section headings: "Skills", "Experience", "Work I can show", "Education and training".
- Buttons "Copy" and "Download" (disabled while blank).
- Blank hint: "Type your name or a line about you to copy or download."
- Copy messages: "Copied. Paste it where you apply, then check the layout there." or "Could not copy. Select the text in the plain text box instead."
- Folded: "Plain text for pasting into a form". Blank text: "Nothing to show yet."
- Footnote: "Built only from what you typed, the skills you marked “Can show” and the work you ticked. No AI. Check the usual CV style where you apply."

Page footnote (`page.tsx`): "Shared across all your skills on purpose: it is one CV for one job search. Work lines come from Get known (all skills) and achieved milestones (the skill you are on now). Only your account can see it."

### States

- **Loading**: "Loading your job board" (the shared loading block in `loading.tsx`).
- **Blank**: the preview shows the example (name "Alex Example", a sample summary, one sample work line, a sample education line and two sample skills) with the badge "Example, not your CV". The example is never saved and never copied.
- **No work yet**: the empty state described above.
- **Error (CV cannot be read)**: the alert "Your CV could not be loaded. Nothing was changed. Reload the page." The form is not drawn.
- **Error (save fails)**: the message from the server, for example "That could not be saved. What you typed is still here, so try again." Typed text is kept.
- **Success**: "Saved." beside the Save button; the checklist updates on the next page load.

### Actions

- "Save": saves the whole CV (all fields and the list of ticked work). Not destructive; it replaces the previous CV.
- Tick box on a work line: changes the ticked list; saved only with "Save".
- "Copy": copies the plain text. No server call.
- "Download": saves `cv.md` to the device. No server call.
- "Add work in Get known": link to `/path/known`.
- Checklist links: move focus to the named field (`#cv-name`, `#cv-contact`, `#cv-summary`, `#cv-experience`, `#cv-work`), or open `/work/career` or `/path/known`.
- "Go to the preview": an anchor to `#cv-preview`.

### Data on this page

See [data.md](data.md) for the CV part. Work lines come from Get known and milestones; their fields are described in the Get known and milestones docs.
