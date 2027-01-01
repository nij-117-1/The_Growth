# How to Be 1%: flow

## The steps, in order

1. The person opens How to Be 1% from the Learn category. The start page shows the form and, when paths exist, the saved list. (Page spec 1.)
2. The person answers four questions (goal, starting point and time, limits) and chooses "Start coaching". A path opens at `?session=<id>`, and the coach's first reply reflects the answers. (Page spec 2.)
3. The person talks with the coach until it says a plan can be built, then chooses "Build my plan". (Page spec 3.)
4. The person reads the plan in the Plan view, asks the coach for changes, and accepts the proposed sections they want. (Page spec 4.)
5. Each day the person opens the path, reads "Today's practice", does the daily action, and taps "I did it today". (Page spec 5.)

Branches:

- If the form has a missing or invalid answer, the fields show their messages and nothing is sent.
- If the server cannot be reached while saving answers, the notice "Could not reach the server. Your answers are kept; try again." shows and the form keeps the answers.
- If a path is missing or belongs to someone else, the notice "This path was not found. It may have been deleted, or it belongs to another account." shows.
- If the person edits answers after a plan exists, the notice offers "Rewrite plan for new answers".

---

## Page spec 1: Start page

**Identity**

- Route: `/learn/how-to-be-1-percent` (no `session` value).
- Source: `webui/src/app/(authenticated)/learn/how-to-be-1-percent/page.tsx`, `webui/src/features/learning/one-percent/components/OnePercentPage.tsx`.

**Purpose:** start a path, or open a saved one.

**Layout regions**

1. Shared page header (`PageHeader`) with the title and the introduction.
2. Two columns from `lg`: the guide or saved paths on one side, the start form on the other. Below `lg` the guide or list comes after the form when there are no paths.
3. The start form.

**On-screen text** (`OnePercentPage.tsx`, `PathGuide.tsx`)

- Title: "How to Be 1%".
- Introduction: "Practise the way the best in your field do. A coach turns what they do into a 4-week plan and one 20 to 30 minute action for today, and you change it as you go."
- Guide heading: "How a path works". Four steps:
  - "Answer four questions": "Your goal, where you are now, the hours you can give, and anything to work around."
  - "Talk with the coach": "It asks a few follow-up questions about your field and your week."
  - "Get your plan": "A 4-week plan, the few skills that matter most, and five questions to check where you are."
  - "Do one action a day": "A 20 to 30 minute action for today. Tick it off, and change the plan as you learn."
- Guide example: "Example from a pub" (an example path shown in the guide).
- Without a master subject: "Choose a master subject first from the Learn page. Your paths are saved under it."

**Actions**

- "Start coaching": submits the form and opens the new path.

**States**

- Loading: the `Suspense` fallback is empty.
- Error: the message under the form.

---

## Page spec 2: Start form

**On-screen text** (`StartForm.tsx`)

- Section "Your goal", description "What you want to get good at, and what success looks like."
  - Label "What do you want to become great at?", placeholder "e.g. Thai boxing, or Machine Learning".
  - Label "What does “great” look like to you?" with "(optional)", placeholder "e.g. Compete in an amateur fight within a year."
- Section "Your starting point and time".
  - Label "Where are you now?" with the level choices (`LEVELS`): "Beginner", "Intermediate", "Advanced", "Not sure".
  - Legend "Hours a week you can give" with the choices "2 to 3 hours", "5 hours", "10 or more hours" (`hoursLabel`).
- Section "Limits".
  - Label "Anything to work around?" with "(optional)" (the constraints field), placeholder "e.g. A knee injury, shift work, no gym nearby."
- Submit button: "Start coaching". Secondary cancel (shown when editing): a ghost button.
- Errors: "Tell the coach the field you want to master" (field under 2 characters); "Keep the field under 200 characters"; "Keep the goal under 500 characters"; "Choose your current level"; "Choose how many hours a week you can give"; "Keep this under 500 characters".
- Network error: "Could not reach the server. Your answers are kept; try again."

**Actions**

- Submit: creates the path; the coach's first reply is written into it.
- Cancel (when editing answers): closes the form and keeps the path.

---

## Page spec 3: Workspace, Coach view

**Identity**

- Route: `/learn/how-to-be-1-percent?session=<id>`, view Coach (`view=chat`).
- Source: `OnePercentWorkspace.tsx`, `CoachChat.tsx`.

**On-screen text**

- Header and navigation: "Back to paths" (with an arrow), "Edit answers".
- Group label "Choose what to show" with the buttons "Coach" and "Plan" (or "Plan (not yet)").
- Journey strip: group label "Your progress on this path", with "Next: " and the next step's name.
- Chat: log labelled "Conversation with the coach"; composer labelled "Message the coach", placeholder "Reply, or ask anything about this field…", button "Send message". Hint: "Enter sends. Shift + Enter adds a new line."
- When the coach thinks a plan can be built: "The coach thinks you are ready for a plan." and the button "Build my plan" (while building: "Building your plan").
- Saving messages: the status line "Stopped waiting. The server may still finish. Reload this path to see what was saved." appears when a request times out.

**Actions**

- Send a message: the coach replies in the log.
- "Build my plan": builds the plan and moves to the Plan view.

---

## Page spec 4: Workspace, Plan view

**On-screen text** (`PlanPanel.tsx`, `SectionDiff.tsx`)

- Empty plan: heading "No plan yet"; the plan is built from the Coach view.
- Plan note: "AI-generated plan. Check advice that affects your health or money."
- Section titles (`PLAN_SECTIONS`):
  - "What the top 1% do here"
  - "The few skills that matter most"
  - "Where you are: five questions to check"
  - "Your 4-week plan"
  - "Your daily action (20 to 30 minutes)"
  - "Common traps and what to stop doing"
  - "How you will know you are progressing"
- Source labels on each version: "Created by the coach", "Edited by you", "Changed by the coach", "Restored".
- Revision box: placeholder "e.g. Make week 1 lighter, I have exams that week.", button "Ask the coach" (while working: "Asking the coach"; "The coach is working on your change…"; "Rewriting your plan…").
- Proposal: heading "The coach proposes changes", note "The coach proposes changes. Nothing changes until you accept them." The sections are labelled "Before" and "After"; "Added:" and "Removed:" mark the diff; "No changes yet." when empty.
- Pending proposal: "Your changes" and "Finish the current step or review the proposal above first."
- Version list: "Current" marks the plan in use.
- Notice after a save: "Answers saved." or "Answers saved. Your plan has not changed yet."; "Plan saved".

**Actions**

- "Ask the coach": requests a revision. Nothing is saved until the person accepts.
- Accept a section: replaces that section in the plan and adds a version.
- Edit a section: changes the text; a save adds a version with source "edited by you".
- Restore a version: makes an older version current and adds it as a new version.
- "Copy" and "Download" (the plan as Markdown): listed in the README; the button text was not read.

---

## Page spec 5: Today's practice

**On-screen text** (`TodayCard.tsx`)

- Heading "Today's practice".
- Summary line: "{week} of the last 7 days · {n} in total"; when done, "Done for today." is added before it.
- Seven day marks for the last week, each shaded when practised; today is outlined.
- Button when not done: "I did it today". When done: "Done (tap to undo)".
- Saving: a spinner on the button.

**Actions**

- Tap the button: marks or unmarks today. The date is the person's own local date.

---

## Page spec 6: Delete a path

- Delete button: "Delete" with the dialog text; in progress "Deleting…".
- Failure: "Could not reach the server. Nothing was deleted."
- Effect: the chat, the plan history and the practice days are removed. No undo.

---

## Keyboard and screen reader notes

- The view switch is a group labelled "Choose what to show" with `aria-pressed` on each button.
- The chat is a labelled log region; the composer is labelled.
- Status and error notices use `role="status"` and `role="alert"`.
- The check-in button is `aria-pressed` with its label describing the day.
