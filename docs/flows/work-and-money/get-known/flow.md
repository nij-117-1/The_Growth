# Get known: flow

## Pages and order

1. **Get known** at `/path/known`. The only page in this app. Its three states depend on whether the person has a career path.

Order a person follows:

1. Open `/path/known`. With no path, read "First, set where you want to go", then "Make my path" (or look at the sample page).
2. With a path, read the path line. Open "Before you share" once.
3. Add work: press "Add your work", or "I did this" on the next step or a ladder idea. The dialog opens with the type, title and date filled in for a ladder idea.
4. Fill in the dialog and press "Save". The entry appears in "My work" and the status line says it is on the one page.
5. Open "Your one page" and read it. Under "Edit my profile, choose work, or draft with AI", add a name and "About me" and press "Save for next time". Tick the work to include.
6. Optional: press "Draft a short bio" or "Draft a post". Check every fact, edit, then "Copy draft" or "Use as About me".
7. Copy or download the one page, and read it once before sending it anywhere.

Branches:

- **No path**: the "First, set where you want to go" panel and the sample page. No list is shown.
- **Path, but no entries**: "Nothing here yet. Small things count." with two examples.
- **Path, all ideas done**: "You have done every idea on the list. Do one again, a little bigger."
- **Date in the future**: the save is refused: "Add work after it has happened. That date is in the future."
- **Entry no longer exists** (for example deleted in another tab): "That entry was not found. It may have been deleted."
- **Too many ticks for AI**: the AI buttons are disabled with "Tick 20 or fewer to use the AI."
- **Read failure on load**: "Your work could not be loaded. It has not been deleted. Reload to try again."

## Page spec: Get known (`/path/known`)

### Identity

- Route: `/path/known`.
- Source: `webui/src/app/(authenticated)/path/known/page.tsx` (server component). Client: `webui/src/features/path/known/components/KnownApp.tsx`.
- Route group `(authenticated)` is removed from the address.
- Metadata title: "Get known | My Path". Metadata description: "Keep a list of your real work, find a next step, and make a one-page profile."
- The page is rendered on each request (dynamic).

### Purpose

Turn real, everyday public work into a list, a next step and a one-page profile, without publishing anything for the person.

### Layout regions

1. Header: the title and the intro.
2. Path line: "Your path:" with the goal and "Change".
3. Folded safety panel: "Before you share: protect yourself and others".
4. Two columns on wide screens (one on phones, left column first):
   - Left: "My work", "Your next step", "All ideas, from small to big", and the link to milestones.
   - Right: "Your one page" with the preview, and the folded editor.
5. The dialog, when open.

With no path, the header is followed by the "First, set where you want to go" panel and the sample page.

### On-screen text

Header:

- Title: "Get known"
- Intro: "Write down your real work, pick a next step, and make a one-page profile. Nothing is published for you."

Path line: "Your path:" then the goal, then "Change" (link to `/path/map`).

Safety panel: "Before you share: protect yourself and others". Contents: the online-safety note "Be careful what you put online. Leave out your home address, phone number, date of birth, school and daily routine. If you are under 18, ask a parent or trusted adult before you share anything.", then the pack's warning, the pack's safety line, and "Good work shared honestly helps people find you. It cannot promise that you become well known."

No path:

- Heading: "First, set where you want to go"
- Text: "Your list is kept for one path, for example “become a great teacher”. Make your path, then come back to add your first talk, project or competition."
- Buttons: "Make my path" (to `/path/map`), "See my skill portfolio" (to `/learn/milestones`).
- Sample: heading "This is what you will end up with"; text "An example made up for this page. It is not anyone’s real work. Yours is built from the work you add."; region "Example profile".

My work:

- Heading "My work" with the count in brackets. Button "Add your work".
- Empty: "Nothing here yet. Small things count." with "For example: “Explained fractions at the parents’ evening” or “Ran 800 m at the club open day”."
- Each entry: the title; the type label and the date (for example "Talk or presentation · {date}"); the note; "Open link" (new tab, with the screen-reader text "for {title} (new tab)"); "Edit" (label "Edit {title}"); "Delete" (label "Delete {title}"). On the first tap the button reads "Tap again to delete “{title}”" and turns red; the second tap deletes.
- Delete failure: "Could not delete. Try again."
- Delete success status: "Deleted “{title}”."

Your next step:

- Heading "Your next step".
- "Step {n} · {reach}" (reach is one of People you know, Local, Regional, National), the idea title, the "how" text, and "I did this".
- When all are done: "You have done every idea on the list. Do one again, a little bigger."

All ideas, from small to big (folded, with the count):

- Intro: "Start near the top. Skip any that do not fit you. When you have done one, add it."
- Each idea: "Step {n} · {reach}"; "✓ Done" when an entry already uses it; "Try this next" for the next step; the title; the "how" text; the button "I did this" or "Add again" (label "{action}: {title}").

Link line: "Proof of skills goes in your milestones and portfolio." (link to `/learn/milestones`).

Your one page (`ProfilePanel.tsx`):

- Heading "Your one page". Count line "{chosen} of {total} pieces of work included".
- Buttons "Copy profile" and "Download".
- Empty: "Add at least one piece of work, then it appears here." with "Add your work".
- Note: "Read it once before you send it. You decide where it goes."
- Preview region "Profile preview", with the Markdown shown.
- Copy or download confirm: "Profile copied." or "Profile downloaded." Copy failure: "Could not copy. Select the text and copy it yourself, or use Download."

Editor (folded, "Edit my profile, choose work, or draft with AI"):

- "About you": "Name to show (optional, a first name is enough)"; "About me (optional)" with placeholder "What you care about and what you are learning, in two or three sentences."; button "Save for next time" (while saving "Saving…"). Success "Name and About me saved." Failure "Could not save. Your text is still here, so try again."
- "Choose your work ({chosen} of {total})": a tick per entry, with the entry title and date. Empty: "Add at least one piece of work, then you can choose what goes on the page."
- "Help me write it (optional AI)": "Sends your field and the kind, date, title and “your part” text of the ticked work to the AI. Your name, links and goal are not added, so check those texts for private details first."; buttons "Draft a short bio" and the second draft button for a post; "Tick some work first." and "Tick {20} or fewer to use the AI." when they apply; "Writing a draft…" while busy, "Draft ready." after.
- The draft box: label "AI-made bio" or "AI-made post", with "Check every fact and change anything that is wrong."; "Copy draft"; success "About me now has the draft."

Dialog ("Add your work" / "Edit your work"):

- Description: "Only you can see this. Leave out other people’s private details."
- Fields: "What did you do?" (example placeholder "Talk about healthy lunches at my school"); "Type" (the six types: Talk or presentation, Article or paper, Competition, Project, Award, Volunteering); the date field; "Link (optional)"; "What was your part? (optional)".
- Buttons "Cancel" and "Save" (while saving "Saving…").
- Failure: "Could not save. Check your connection and try again."

### States

- **Loading**: the page is drawn on the server; the AI draft shows "Writing a draft…".
- **Empty, no path**: the "First, set where you want to go" panel and the sample.
- **Empty, no entries**: "Nothing here yet. Small things count."; the preview says to add work.
- **Error, load**: "Your work could not be loaded. It has not been deleted. Reload to try again."
- **Error, save or delete**: the message from the server, shown in the list area; the dialog keeps the typed values.
- **Error, AI draft**: the message from the server or "The AI could not be reached…"; typed text is kept.
- **Success**: the status line names what was saved or deleted, and the list, the next step and the preview update at once.

### Actions

- "Add your work" / "I did this" / "Add again": opens the dialog (with the idea's type and title filled in for an idea). Not destructive.
- "Save" in the dialog: saves the entry. Not destructive.
- "Edit": opens the dialog with the entry's values.
- "Delete" (two taps): deletes the entry. Names the entry in the armed text.
- "Save for next time": saves the name and "About me".
- Tick boxes: choose which entries appear on the one page. Not saved; they reset on reload.
- "Draft a short bio" / "Draft a post": asks the model for a draft.
- "Copy profile", "Download", "Copy draft", "Use as About me": local only.

### Data on this page

See [data.md](data.md). Entries and the one-page profile are saved; the ticks, the AI draft and the folded state are not.
