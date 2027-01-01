# Choose a skill: flow

## Pages and order

1. **Choose a skill** at `/work/career/choose`. The only page in this app.

Order a person follows:

1. Open the page. The right side says "Tick what you enjoy and these change to match", with an example.
2. Tick one or more interests under "What do you like working with?".
3. Pick the weekly hours ("About 3" or "5 or more").
4. Optionally tick "I can spend a little on materials".
5. Read the three ideas. Each shows a one-week trial and the reasons.
6. Press "Not this one" on any idea to set it aside. Press "Show the {n} set aside again" to bring them back.
7. Open "Check demand and pay where you live" and follow an official source.
8. Press "Start over" to clear every answer.

Branches:

- **No interest ticked**: the ideas still show (three), and the example sentence appears.
- **Fewer than three ideas left**: the status line says how many are left, for example "{n} ideas left for these answers."
- **No ideas left**: the status line says "No more ideas for these answers." and the list is empty.
- **Nothing to clear**: "Start over" is disabled.

## Page spec: Choose a skill (`/work/career/choose`)

### Identity

- Route: `/work/career/choose`.
- Source: `webui/src/app/(authenticated)/work/career/choose/page.tsx` (server component). Client component: `webui/src/features/career/components/Chooser.tsx`.
- Route group `(authenticated)` is removed from the address.
- Metadata title: "Choose a skill".

### Purpose

Help a person pick one thing to try for a week, with reasons, and point to official sources for pay and demand.

### Layout regions

1. Header: title and intro.
2. Tab bar (shared with the job board).
3. Left (on desktop) or top (on phones) card: "Your answers".
4. Right (on desktop) or below (on phones): "Three to try", with the status line and the ideas.
5. Full-width folded card at the bottom: "Check demand and pay where you live".

### On-screen text

Header (`page.tsx`):

- Title: "Choose a skill"
- Intro: "Not sure what to learn? Try one thing for a week before you commit. Nothing is saved."

"Your answers" card:

- Heading: "Your answers"
- Question legend: "What do you like working with?"
- Interests (checkboxes): "Computers", "People", "Words and ideas", "Making or fixing things".
- Label: "Hours you have each week", options "About 3" and "5 or more".
- Checkbox: "I can spend a little on materials".
- Button: "Start over".

"Three to try" area:

- Heading: "Three to try"
- Status line: "No more ideas for these answers." (none left), "{n} ideas left for these answers." (fewer than three), or "Three ideas for these answers." (three).
- Empty-interest hint: "Tick what you enjoy and these change to match. For example, ticking Computers with about 3 hours puts {first idea name} first, with the trial: {trial}". The name and trial come from the rules (`pickIdeas(["computers"], 3, false)`).
- Each idea: the name as a heading; button "Not this one" (label "Not this one: {name}"); "One-week trial:" followed by the trial text; a list labelled "Why this one" with reason chips.
- Reason chips, from `reasonsFor`: "You picked {interest}"; "Fits your {hours} hours a week" or "Needs about {n} hours a week"; "Some materials, which you said are fine" or "Some materials" or "No materials needed".
- Button "Show the {n} set aside again" (shown only after a "Not this one").

Folded card "Check demand and pay where you live":

- Summary text: "Check demand and pay where you live" with "Show" or "Hide".
- Text: "These ideas make no claim about either. These sites cover the US and UK; look for your country's official careers service."
- Links: "O*NET OnLine (US)", "Occupational Outlook Handbook (US)", "National Careers Service (UK)".
- Text: "Then ask one person who does the work for 15 minutes of their time."
- Link: "Open the job board".

Idea names and trials are in `webui/src/features/career/lib/chooser.ts`. Example: "Spreadsheets and data" with the trial "Turn a messy list into a clean table with totals and one chart." Other ideas include "Web pages", "Computer support", "Customer service", "Selling", "Teaching or tutoring", "Writing for businesses", "Translating", "Organising and admin", "Cooking", "Sewing and repair" and "Gardening and grounds work".

### States

- **Loading**: the shared loading block from `loading.tsx` ("Loading your job board").
- **Start (no answers)**: three ideas with the ranking for "no interest, about 3 hours, no materials". The dashed hint shows the example sentence.
- **Error**: none in the page. The page has no server data to fail on, apart from the sign-in check.
- **Success**: the ideas update as the answers change. There is no save step.

### Actions

- Interest checkboxes, the hours select and the materials checkbox: change the ideas at once. No confirm, no save.
- "Not this one": sets the idea aside for this visit. Not destructive; reversed by "Show the {n} set aside again" or "Start over".
- "Show the {n} set aside again": clears the set-aside list.
- "Start over": clears all answers, the hours go back to "About 3", and the set-aside list is emptied. Disabled when already at the start.
- External links: open in a new tab.
- "Open the job board": link to `/work/career`.

### Data on this page

None. See [data.md](data.md).
