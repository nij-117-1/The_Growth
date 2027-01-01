# Job board: flow

## Pages and order

1. **Job board** at `/work/career`. The only page in this app.

Order a person follows:

1. Open `/work/career`. The page shows the "Next step" card first, on every width.
2. Read the Next step. Press its one button, or open "All N things left to do" for the full list.
3. Add a job with the "Job title" box, or tap an example job on an empty board.
4. For each job, add skills, set each skill's status, and (for Can show) write the proof.
5. Optionally paste a job advert under "Get skills from a job advert" to add skills.
6. Add applications with the "Add an application" form. Move their stage as they progress. Add follow-up dates and, after a real interview, notes.
7. Use the practise links: Mock interview, Talking about pay, Record work you can show.

Branches:

- **Board cannot be read**: the page shows an error block and no forms. See the page spec below.
- **No job yet**: the jobs area shows an empty state with three example jobs to tap.
- **No skill yet on a job**: the card shows "No skills yet. Paste the advert, or add them one at a time."
- **Next step is empty**: the card shows "Your board has nothing left on it. Send an application." with "Add an application".
- **Save fails**: the typed text stays, and the error line appears under the form.

## Page spec: Job-ready board (`/work/career`)

### Identity

- Route: `/work/career`.
- Source: `webui/src/app/(authenticated)/work/career/page.tsx` (server component). Shell: `webui/src/features/career/components/CareerShell.tsx`.
- Route group: `(authenticated)` is removed from the real URL, so the address is `/work/career`.
- Components: the page is a server component. `Targets`, `Applications`, `useSave` and the two-tap button are client components.
- Metadata title: "Job-ready board".

### Purpose

Show what is left before the person applies for the jobs they chose, and let them track each application.

### Layout regions

1. Header: the title and an intro line.
2. Tab bar: "Job-ready board", "My CV", "Choose a skill".
3. Next step card (full width, first on every screen size).
4. Left column (wider on desktop): the jobs section, the applications section, and a privacy note.
5. Right column (narrower on desktop, below the left column on phones): "Practise" links and "Away from the screen" advice.

### On-screen text

Header (`CareerShell` fed by `page.tsx`):

- Title: "Job-ready board"
- Intro: "What is left before you apply, with a way to practise each part."

Next step card (`page.tsx`):

- Heading: "Next step"
- Empty-board line: "Your board has nothing left on it. Send an application." with the button "Add an application".
- Folded list summary: "All {n} things left to do" followed by " for {role}" when a first job exists. Shown only when more than one item is left.

Next step text, by state (`features/career/lib/job-board.ts`, `nextStep`):

- No job: "Name the job you want." with the button "Add a job".
- Job with no skills: "Add the skills the job asks for." with "Add a skill".
- Open skills: "{open} of {total} skills you cannot show yet. Start with {first skill}." with "Open {tool title}".
- CV not filled in: "Fill in your CV." with "Open my CV".
- No saved interview: "Finish one mock interview and save it to a profile." with "Start a mock interview".

Jobs section (`Targets.tsx`):

- Heading: "Jobs I am getting ready for"
- Empty: title "No job on your board yet". Text: "Name one job you want. Tap an example to fill in the box, then add it, and you can change it later." Example buttons: "Office assistant", "Care assistant", "Shop assistant".
- Add form: label "Job title", placeholder "For example: Office assistant", button "Add job" (while saving, disabled).
- Added message: "Added {job}. Next, add the skills its advert asks for."
- Per job: a heading with the job title, a count "{shown} of {total} skills you can show", and a line "No skills yet. Paste the advert, or add them one at a time." when empty.
- Skill row: the skill name, a status menu labelled "Where you are with {skill}" with the options "Can show", "Learning" and "Missing", a remove button labelled "Remove {skill}".
- Proof box (only when Can show): label "Proof for {skill}", placeholder "How can you show it? For example: a sample, a reference".
- Not Can show: link "Practise with {tool title}".
- Add a skill: box labelled "Add a skill", placeholder "Add a skill", button "Add".
- Advert helper (folded): summary "Get skills from a job advert". Box labelled "Job advert". Note "The advert is sent to the AI model shown after you run it, and is not saved. AI can miss or invent things, so check the list." Button "Find the skills" (while running "Working").
- Result line: "Skills read by AI model: {model}. Check them before you rely on them."
- Delete job: two-tap button "Delete this job"; the armed text is "Tap again to delete “{job}” and its skills".

Applications section (`Applications.tsx`):

- Heading: "Applications"
- Stage counts: labelled "Applications by stage": Saved, Applied, Interview, Offer, Closed with a number each.
- Follow-up line: "{n} ready for a follow-up message."
- Empty: title "No application sent yet". Text: "Add a job you have seen, for example: Shop assistant at Greenfield Ltd, saved this week. Its stage then moves from Saved to Applied, Interview or Offer."
- Application summary: "{job} at {company}", then the stage, " · follow up {date}" when set, and " (due)" when due.
- Form fields: "Job", "Company", "Status", "Applied on", "Follow up on".
- Folded notes: summary "After a real interview", open by default when the stage is Interview. Fields: "Questions you remember", "What went well", "What was hard".
- Buttons: "Save" (while saving "Saving"), "Cancel" (for a new application), "Delete" (two-tap, armed text "Tap again to delete {job} at {company}"), "Mock interview from these notes" (shown when questions or hard notes exist), "Add an application".
- Saved line: "Saved."
- Add form folded at the bottom when the list has items.

Right column (`page.tsx`):

- "Practise" heading with links "Mock interview", "Talking about pay", "Record work you can show".
- "Away from the screen" heading: "Ask one person who does this job for 15 minutes. Ask what a good beginner can do on day one." and "An honest employer does not ask you to pay to get a job."

Footer note in the left column: "Shared across all your skills on purpose: one job search can need skills from more than one. Only your account can see it."

### States

- **Loading**: "Loading your job board" with two placeholder blocks (from `loading.tsx`).
- **Empty board**: the jobs area shows the example buttons as described above. The Next step reads "Name the job you want.".
- **Error (board cannot be read)**: the page shows the error block with the text "Your board could not be loaded. Nothing was changed. Reload the page." No forms are drawn. The server logs the error.
- **Error (a save fails)**: the error line under the form is the message from the server: "That could not be saved. What you typed is still here, so try again." (from `actions.ts`). Typed text is kept.
- **Error (no connection to the server)**: "Could not reach the server. Nothing was changed. Try again." (from `useSave.ts`).
- **Success**: a job add shows "Added {job}. Next, add the skills its advert asks for."; a saved application shows "Saved."; the Next step and counts update on the next page render.

### Actions

- "Add a job": saves a new job with no skills. Not destructive. No confirm.
- "Add" (skill) and the status menu: save the whole job's skill list. Changing status is immediate; removing a skill is immediate (the trash button, no confirm).
- Proof box: saved when the box loses focus, and only if the text changed.
- "Find the skills": sends the advert to the model and adds the found skills to the job. Nothing is stored except the skills.
- "Delete this job": two taps. The first tap arms the button and names the job; the second deletes the job and all its skills. It can not be undone.
- "Save" (application): saves the application. Moving to Applied, Interview or Offer writes an activity entry; moving back to Saved removes it.
- "Delete" (application): two taps, then removes the application and its activity entry.
- "Mock interview from these notes": opens `/work/interview?application={id}`.
- Next step button: a link to the place named in the card (an anchor on this page or another route).

### Data on this page

See [data.md](data.md) for the jobs, skills, applications, CV part and the activity entries.
