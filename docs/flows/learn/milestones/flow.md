# Milestones & Portfolio: flow

## Page order

1. The learner opens `/learn/milestones`. The **Milestones** tab opens first.
   - Branch: no subject chosen. "Choose a master subject first from the Learn page." is shown.
   - Branch: no milestones. "No milestones yet" and the empty-state actions are shown.
2. The learner adds a milestone by hand ("Add milestone") or asks for suggestions ("Suggest with AI").
3. For suggestions: the learner types a topic or skill, optionally picks a skill tree, and taps **Suggest milestones**. The panel shows "Writing your milestones…".
   - Branch: the learner ticks at least one suggestion and saves. With none ticked: "Tick at least one milestone to save."
4. The learner works on the **Next up** milestone, adds evidence, and marks it achieved ("Mark achieved").
5. The achieved milestone appears in the **Portfolio** tab, in date order, where it can be copied, downloaded, or printed ("Save as PDF").

## Page: Milestones & Portfolio (`/learn/milestones`)

### Identity

- Route: `/learn/milestones`
- Source: `webui/src/app/(authenticated)/learn/milestones/page.tsx` (server component) renders `features/learning/milestones/components/MilestonesPage.tsx` (client).
- Route group `(authenticated)` is removed from the URL.

### Purpose

Define observable level-ups for a skill, attach evidence, and keep a portfolio of what the learner can show.

### Layout regions

1. Page header: the title, the one-line description, and the progress bar.
2. Tabs: **Milestones (N)** and **Portfolio (N)**.
3. Milestones tab: the actions row, the suggestion panel (when open), the ladder of milestone cards.
4. Portfolio tab: the printable list of achieved milestones.
5. Dialog: the add or edit milestone form.

### On-screen text

Header (from `MilestonesPage.tsx` and `page.tsx`):

- Title: "Milestones & Portfolio"
- Description: "Prove you are levelling up. Set things you can be seen to do, work on the next one, and keep the evidence as your portfolio."
- Progress bar label: "Milestones achieved"
- Tabs: "Milestones (N)"; "Portfolio (N)" where N is the achieved count.

Empty and setup:

- No subject: "Choose a master subject first from the Learn page."
- Heading "Choose a subject to start your ladder"; button "Add a subject" (subject setup).
- Empty ladder: heading "No milestones yet"; text "Suggest a ladder with AI, or add one yourself, such as “Can draw a head in proportion from three angles”."
- Example ladder and empty-state actions: "Suggest with AI" and "Add milestone".

Milestone card:

- Status labels: "Not started", "Working on it", "Achieved".
- "Next up" label on the next milestone.
- Verification labels: "Self-check", "Coach sign-off", "Test or quiz", "Portfolio piece".
- Actions: "Mark achieved" (button and confirm), "Edit milestone" and "Delete milestone" (aria or confirm labels).
- Delete confirm: "Delete milestone".

Add and edit dialog (`MilestoneFormDialog.tsx`):

- Dialog title: "Add milestone" or "Edit milestone".
- Labels: "Title"; "Skill"; "What you can do" (placeholder "Can …"); "Verified by"; "Link to a skill tree"; "Skill tree (optional)"; "Tree skill (optional)".
- Skill tree options: "Not linked" and "Whole tree".
- Save: "Save milestone"; pending "Saving…".
- Tick warning: "Tick at least one milestone to save."

Evidence (`EvidenceSection.tsx`):

- Heading area with "Add evidence" button; empty text "No evidence yet. Add a note, a link to a photo, video or piece of work, or a short reflection."
- Kinds: "Note", "Link", "Reflection".
- Fields: "Label (optional)"; "How did you show it? (optional)" (the reflection prompt); reflection placeholder "What changed, what was hard, what you would do next."
- Image note: "Images are not supported yet. Add a link to the photo or video instead."
- Confirm: "Remove this evidence?" with "Remove".
- Done: "Evidence added."
- Mark achieved with no evidence: "You have not attached any evidence yet. You can still mark it achieved and add evidence later."
- Reflection saved on achievement: "Saved as a reflection in your portfolio."

Suggest panel (`SuggestPanel.tsx`):

- Fields: "Topic or skill"; "Or a skill tree".
- Buttons: "Suggest with AI"; "Hide suggestions"; "Suggest again (replaces the list below)".
- Busy: "Writing your milestones…".
- Intro: "Describe a level-up you can show, not just tick." and "Get an ordered ladder of 4 to 8 level-ups to edit. Nothing is saved until you accept."
- Label: "AI-generated · check before you accept"; "Why here: " before each suggestion's reason.
- Physical subject: "This subject is physical. The ladder will start with safe basics. You can check each step yourself, for example by filming."
- Knowledge subject: no safety note.
- Self-check note: "No coach is needed: film yourself or compare with an instructional video first."

Portfolio (`PortfolioView.tsx`):

- Empty: "Your portfolio is empty"; text "Mark a milestone as achieved and attach evidence. It will appear here, in date order, ready to copy or print."
- Print and save: "Save as PDF" (browser print).

Errors:

- "Milestones could not be loaded."
- "Could not reach the server. Check your connection and try again."
- "Could not reach the server. Your topic is kept; try again."
- "The linked skill tree or skill no longer exists."
- "Try again" (retry button).

### States

- **Empty:** "No milestones yet" with the suggest and add actions; "Your portfolio is empty" on the Portfolio tab.
- **Loading:** "Loading…"; "Writing your milestones…" while suggesting.
- **Error:** the messages above; the typed topic is kept.
- **Success:** the ladder and the portfolio, with the progress bar.

### Actions

- **Add milestone:** opens the dialog; **Save milestone** adds it.
- **Edit milestone:** opens the same dialog filled in.
- **Delete milestone:** asks "Delete milestone" before removing.
- **Move up or down:** reorders the ladder (the move actions exist in the action list).
- **Mark achieved:** sets the status to achieved, with the date; may add a reflection.
- **Add evidence:** adds a note, link, or reflection; **Remove** asks "Remove this evidence?" first.
- **Suggest with AI / Suggest again:** runs the AI step; nothing is saved.
- **Accept (tick and save):** adds the ticked suggestions to the ladder.
- **Save as PDF:** uses the browser print dialog for the portfolio.
- **Copy, Download:** produce the portfolio as Markdown in the browser.

### Data on this page

See [data.md](data.md).
