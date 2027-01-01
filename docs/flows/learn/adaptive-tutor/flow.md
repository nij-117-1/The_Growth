# Adaptive Tutor: flow

## The steps, in order

1. The person opens Adaptive Tutor from the Learn category, or with `/learn/adaptive-tutor`. The Adaptive Tutor tab opens. (Page spec 1.)
2. The person writes a question, and may fill the level, the learning style, the reason for learning, the previous lesson, and the teaching persona. Or they tap one example question. (Page spec 1.)
3. "Explain it to me" sends the form. The lesson appears as version 1. (Page spec 1.)
4. Under the lesson, the person either:
   - a. answers the tutor's question and checks it ("Check my answer"), or
   - b. taps "Explain simpler", "Give an example" or "Go deeper", which sends a reply without typing, or
   - c. taps "I get it" to mark the lesson understood (no model call), or
   - d. taps "Regenerate" to ask the same question again as a new version.
5. The person moves between versions, deletes one, or resets the whole history. (Page spec 1.)
6. The person may open the Prompt Templates tab to save, edit, duplicate or delete a teaching persona. (Page spec 2.)

Branches:

- If the question is empty or too short, the form shows the field message and does not send.
- If the form fails on the server, the error shows under the form and the values stay.
- If a reply is empty, "Check my answer" is disabled.
- If the person opens `?topic=...`, the question box is filled and the session list is skipped. Nothing is sent.
- If the person taps "Stop waiting", the page stops waiting. The server may still finish; a notice says so, and no new lesson is shown.

---

## Page spec 1: Adaptive Tutor tab

**Identity**

- Route: `/learn/adaptive-tutor` (the first tab, with no `?tool=`).
- Source: `webui/src/app/(authenticated)/learn/adaptive-tutor/page.tsx` (server) renders `AdaptiveTutorPage` from `webui/src/features/learning/tutor/components/pages/AdaptiveTutorPage.tsx` (client). The lesson view is `components/pages/TutorPage.tsx`.
- Real URL: `/learn/adaptive-tutor`.

**Purpose:** explain one question at the person's level, then check understanding with one question back.

**Layout regions**

1. Header: the heading, the description, and the draft status control ("Draft options" with reset and clear).
2. Form (left on desktop; the page's form panel): four sections and an optional group.
3. Result (right on desktop, or a separate view on phones): the version bar, then the lesson card. Or the empty state.
4. On phones, a button returns from the result to the form.

**On-screen text** (`TutorPage.tsx` unless noted)

- Tab labels (`AdaptiveTutorPage.tsx`): "Adaptive Tutor", "Prompt Templates".
- Page title: "Adaptive Tutor". Browser title: "Adaptive Tutor | Learning" (`adaptive-tutor/page.tsx`).
- Description: "Stuck on something? Get it explained at your level, then answer one question to check you understood."
- Phone return button: "Ask a new question".
- Busy text: "Preparing your lesson…". Stop: "Stop waiting". Notice after stopping: "Stopped waiting. The server may still finish, and nothing new is shown." (`ExplainerPageShell.tsx`).
- Section "Your question":
  - Textarea label: "What do you want to understand?"; placeholder "e.g. Why does ice float on water?".
- Section "About you":
  - Field "Your level"; placeholder "e.g. 10 year old, High School, Expert".
  - Select "Learning style" with the choices Random, Analogical, First Principles, Storytelling, Step By Step, Visual, Example Driven, and "Other / Custom" (placeholder "Describe your preferred learning style…").
- "More options" group (`OptionalFields.tsx`, collapsed by default):
  - "Why you are learning it"; placeholder "e.g. preparing for an exam".
  - "Previous lesson (optional)"; placeholder "e.g. states of matter"; hint "Left empty, your last question is used."
  - Persona dropdown: placeholder "Choose a persona" (or "Loading templates…"); groups "Built-in" (Socratic tutor, Plain language, Exam coach) and "Saved templates".
  - "How the tutor should teach"; placeholder "How should the tutor behave and teach?"; hint "Pick a persona above, then edit it freely."
- Notice: "Your question and settings are sent to the AI model."
- Submit: "Explain it to me".
- Validation messages (`types/index.ts`): "Your question is required", "Student level is required", "Learning scenario is required", "System prompt is too short".
- Default values on a fresh form: the question "Why does water boil at 100°C?", the level "High School", the reason "preparing for an exam", the learning style Random, and the first built-in persona text.

Result (`TutorResponseHistory.tsx`, `TutorResult.tsx`):

- Version bar: label "Responses"; "Version {n} of {total}"; buttons "Previous response version" and "Next response version"; "Delete version {n}" (tooltip "Delete this version"); "Reset response history" (tooltip same).
- Delete dialog (browser confirm): "Delete version {n} of {total}? This cannot be undone."
- Reset dialog (browser confirm): "Reset all {n} saved responses? This clears your version history and cannot be undone."
- Lesson card:
  - Heading: the question.
  - "You replied: {reply}" (after a reply).
  - Explanation text (from the model).
  - "Memory hook" box (when there is one).
  - "Your turn" box: the tutor's question, a textarea with label "Your answer to the tutor" and placeholder "Type your answer, or ask a follow-up…" (2000 characters max), buttons "Check my answer", "Explain simpler", "Give an example", "Go deeper".
  - "I get it" button, with the line "Marks this lesson as understood. Nothing is sent to the model."
  - After marking: "Understood. Saved with your responses." and, on desktop only, "Ask a new question".
  - Footer: "AI-generated. Your question, persona, settings, and replies are sent to the AI model. Check important facts against your course material."
- Reply messages: "Write your answer first", "Keep your reply under 2000 characters" (from `TutorFollowUpSchema`).

Empty state (no lesson yet):

- Title: "No lesson yet".
- Text: "Ask one question. You get an explanation at your level, a memory hook, and one question to answer back."
- Example buttons (group "Example questions"): "Why does water boil at 100°C?", "Why does ice float on water?", "What is inflation?". Each only fills the question box.

Error: "The lesson could not be generated. Please try again." when no better message is available. The form values are kept.

**States**

- Empty: "No lesson yet" with the three examples.
- Loading: "Preparing your lesson…" on the button and in the busy line. "Stop waiting" is offered.
- Error: the message under the form (`FormActions`). The question and settings stay.
- Success: the new version is shown; the version bar counts it. Actions: "Check my answer", the three quick replies, "I get it", and the result toolbar (`aria-label` "Result actions") with "Copy" (then "Copied"), "Download" and "Regenerate". If the clipboard is blocked the text "Could not copy. Use Download instead." shows (`ResultActions.tsx`).

**Actions**

- "Explain it to me": sends the form and creates a version. Undo: delete the version (with confirmation).
- "Check my answer" and the quick replies: send the reply with the lesson it continues, and create a version. Undo: delete the version.
- "I get it": marks the shown version understood, locally. Undo: none in the UI.
- "Regenerate" (shared result actions): asks the same question again, as a new version. The previous reply, if any, is sent again.
- Version arrows and "Delete version": move between versions and remove one (confirmed).
- "Reset response history": clears all versions and the saved result (confirmed).
- Example buttons: fill the question box only.

**Data on this page:** see `data.md`.

---

## Page spec 2: Prompt Templates tab

**Identity**

- Route: `/learn/adaptive-tutor?tool=prompts`.
- Source: `webui/src/features/learning/tutor/components/pages/PromptManagerPage.tsx` (client), rendered by `AdaptiveTutorPage.tsx`. Actions: `webui/src/features/learning/tutor/actions/prompts.ts`.
- Real URL: `/learn/adaptive-tutor?tool=prompts`.

**Purpose:** keep teaching personas that the Adaptive Tutor can use, shared with every user of the app.

**Layout regions**

1. Header: the heading and the sharing note.
2. Phone only: a two-button switch, "Saved ({n})" and "Edit template" or "New template".
3. Editor card: name, teaching text, save button, "Start from an example" (when empty).
4. List card: "Saved Templates" with the rows.

**On-screen text** (`PromptManagerPage.tsx`)

- Heading: "Prompt Templates".
- Description: "Save the teaching styles you like and reuse them in the Adaptive Tutor. Templates are shared with everyone who uses this app."
- Editor heading: `Editing "{name}"` or "New template".
- "Name" field: placeholder "e.g. socratic_tutor"; hint "Letters, numbers, dashes, dots and underscores. No spaces.". Invalid name: "Use only letters, numbers, dashes, dots, and underscores" (from the schema).
- "How the tutor should teach" field: placeholder "e.g. You are a patient tutor who…".
- Empty name or content messages: "Prompt name is required", "Prompt content is required".
- Start examples: "Start from an example", then the three starters "Socratic tutor" (`socratic_tutor`), "Plain language" (`plain_language`), "Exam coach" (`exam_coach`).
- Buttons: "Create template" (new), "Save changes" (edit), "Rename and save" (when the name changed). While saving: "Saving…".
- Success messages (straight quotes in the code): `Saved "{name}". Pick it under More options in the tutor.`, `Duplicated "{name}" as "{copy}".`, `Deleted "{name}".`
- Replace confirmation: 'A template named "{target}" already exists. Replace it?'
- Delete confirmation: 'Delete template "{name}"? Templates are shared, so it is removed for everyone.'
- Discard confirmation: "Discard your unsaved changes?"
- List: heading "Saved Templates"; empty: "No saved templates yet. Start from an example, or write your own."; loading: "Loading templates…"; load failure: "The templates could not be loaded." with "Retry".
- Row buttons: "Edit {name}", "Duplicate {name}", "Delete {name}" (visible text "Edit", "Duplicate", "Delete"; the text hides on the smallest screens).

**States**

- Empty: "No saved templates yet…" with the examples.
- Loading: "Loading templates…".
- Error: "The templates could not be loaded." with "Retry"; save and delete errors show under the editor in a red box.
- Success: the green message line, and the list refreshes.

**Actions**

- "Create template" / "Save changes" / "Rename and save": saves. A name that already exists asks to replace it. Undo: none; the previous content is gone after a replace.
- "Edit": loads the template into the editor. If the editor has unsaved changes, the discard question appears first.
- "Duplicate": copies it as "{name}-copy" (then "-copy-2", "-copy-3" and so on).
- "Delete": removes it for everyone after the confirmation. No undo.
- Starter buttons: fill the editor with a built-in example. Nothing is saved until "Create template".

**Data on this page:** see `data.md`.

---

## Keyboard and screen reader notes

- The shared form hint (`FormActions.tsx`) describes Ctrl or Cmd with Enter to run a form. The reply box also sends on Ctrl or Cmd with Enter (`TutorResult.tsx`).
- Errors use `role="alert"`; status messages use `role="status"`.
- The reply box has the label "Your answer to the tutor". The version arrows have labels.
