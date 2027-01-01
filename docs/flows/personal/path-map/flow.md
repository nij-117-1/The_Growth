# Path map: flow

## Steps

1. **Open `/path/map`.** If there is no active path, the setup form is shown. If there is one, the path view is shown.
2. **Set up a path** (setup form): choose a field type, write the goal and field, optionally the country, hours and a note. Then either **Draft my path with AI** or **Use a starter template (no AI)**.
3. **Review the draft.** For an AI draft, the banner asks the person to confirm it: **This looks right** or **Change it**.
4. **Work the path**: read "Your next step", tick the checkpoint or move to the next stage, or open any stage and tick its checkpoints.
5. **Manage**: edit stages, edit the goal and details, draft again with AI, switch to another path, add a new path, or delete this path.

### Branches

- No active path: `/path/map` shows the setup form with "Cancel" hidden.
- A second path: `/path/map/new` shows the setup form with "Cancel" (back to `/path/map`).
- Ten paths already: the server refuses the new path with the message in `flow.md` below.
- Missing goal or field: the form shows "Add your goal and your field first." and marks the empty fields.
- AI draft returns "cannot help": the message is shown and no path is created.
- Search gives nothing: the path is created with no sources and a warning toast.
- Path has no stages: the view shows "This path has no stages. Press Edit stages to add the first one, for example “Learn the basics”."
- Stage has no checkpoints: the next step card asks for one.

## Page: Path map (`/path/map`)

### Identity

- Route: `/path/map`
- Source: `webui/src/app/(authenticated)/path/map/page.tsx` (server, `force-dynamic`, `maxDuration` 300 seconds). Client components: `MapView.tsx` or `SetupForm.tsx`.
- Route group `(authenticated)` is not in the URL.

### Purpose

Show the person's active path as stages to work through, or help them create one.

### Layout regions

1. Page header (shared `PageHeader`; the icon is a map).
2. Path switcher (when there are two or more paths): one button per path, the active one pressed.
3. "AI-made draft" banner (when the active path is an unconfirmed AI draft).
4. Error and working lines.
5. Main column: path title and details, "Edit stages" button, the next step card, the stage list (or the stage editor).
6. Side column (wide screens): "See what to do today", "Your other goals", "Sources", "Manage this path".

### On-screen text (path view, `MapView.tsx`)

Header (`webui/src/app/(authenticated)/path/map/page.tsx`):

- Title: "Path map"
- Description with a path: "Your stages from today to the top. Tick what you have done, one step at a time."
- Description with no path: "Tell us where you want to go. You get the stages to get there, and you can change every one."

Switcher: group "Your paths". Buttons show the goal. "New path" links to `/path/map/new`.

AI banner:

- "AI-made draft. Check it before you rely on it."
- "It can be wrong or out of date. Confirm requirements, dates and age limits with the official body, and change anything that does not fit you."
- Buttons: "This looks right" and "Change it".

Main column:

- Path details line: field, country and "{n} hours a week" joined with " · ".
- Button: "Edit stages".
- Stage heading: "Stage {n}: {title}" with badges "You are here" and "Done" when finished.
- Stage progress: "{n} of {total} ticked", or "No checkpoints".
- Stage button for other stages: "I am at this stage now".
- Empty path: "This path has no stages. Press Edit stages to add the first one, for example “Learn the basics”."

Next step card (`NextStep.tsx`):

- Heading: "Your next step". Stage line: "Stage {n}: {title}", or "No stage yet".
- Progress: "{n} of {total} checkpoints ticked", or "No checkpoints yet".
- Open checkpoint: its text, with button "Mark this done".
- Stage has no checkpoints: "This stage has no checkpoints yet. Add one so there is something to tick." with "Edit stages".
- All ticked, with a next stage: "Everything in this stage is ticked." with button "Move to: {next stage title}".
- All ticked, last stage: "Every checkpoint on this path is ticked. Add more stages if the path goes on."

Side column:

- "See what to do today" (link to `/path`, shown when the path is not a draft).
- "Your other goals": each other path's stage and next checkpoint, which can be ticked from here ("No stages yet" when empty).
- "Sources": "No web sources are saved for this path." or the list of source titles as links opening in a new tab. Note: "Rules differ by country and change. Confirm requirements with the official body." plus the field's safety note, and the money note when the goal is about money.
- "Manage this path": "Edit goal and details" (form: "Save details"), "Draft again with AI" (note and button "Draft again"), and "Delete this path".

Delete (`TwoTapButton`): "Delete this path". Second tap confirm text: "Tap again to delete “{goal}” with its results, achievements, saved feedback and coach access". Success toast "Path deleted.".

Redraft note: "This replaces all stages. Ticks stay only where a checkpoint has the same wording. Your goal, field, country, hours and this note go to the AI model; goal, field and country also go to a web search." Working line: "Searching the web and drafting your stages. This can take a minute or two." Success toasts "New draft ready." and, when no search results, the warning text below.

Toast "Details saved." after saving details.

### On-screen text (`/path/map/new` and setup, `SetupForm.tsx`)

Header: title "New path", description "Your other paths stay as they are." (`path/map/new/page.tsx`). On `/path/map` with no path, the header is "Path map" with the setup description.

Form:

- Example group label: "Not sure what to write? Start from an example". Example buttons show the goal of the chosen field type (for example "Become a heart surgeon").
- Field type legend: "What kind of field is it?". Options: "Medicine and health care", "Sport and fitness", "Any other field".
- "Your goal" (placeholder "For example: {example for the field type}").
- "Your field" (placeholder "For example: Nursing, Football, Cooking").
- "Country (optional)" (placeholder "Rules differ by country").
- "Hours a week you can give (optional)".
- "Where are you now? (optional)" (placeholder "For example: I am 16, I like biology, and I have not chosen a course yet.").
- Consent note: "Draft with AI sends your answers to the AI model, and your goal, field and country to a web search. Leave out names and private details." followed by the field type's safety note.
- Buttons: "Draft my path with AI", "Use a starter template (no AI)", "Cancel" (only on `/path/map/new`).
- Working line: "Searching the web and drafting your stages. This can take a minute or two." (AI) or "Creating your path." (template).
- Field error: "Fill in this answer." Form error: "Add your goal and your field first."; "Could not reach the server. Your answers are still here. Try again."
- Warning toast (no search results): "Web search was unavailable, so this draft has no sources. Check every step with the official body."

Field safety notes (`webui/src/features/path/types.ts`):

- Medicine and health care: "For study and practice only. It is not medical advice and must never be used to decide about a real patient."
- Sport and fitness: "This does not replace a doctor. Stop if something hurts, and get pain or injuries checked."
- Any other field: "AI can be wrong. Check important facts with someone who works in the field."

### Edit stages mode (`StageEditor.tsx`)

- Legend (screen-reader only): "Edit stages". Per stage: "Stage {n}", move up and down ("Move {name} up", "Move {name} down"), remove ("Remove {name}"; second tap "Tap again to remove “{name}”").
- Labels: "Name of stage {n}", "About {name}", "Checkpoint {n} of {name}".
- Buttons: "Add checkpoint", "Add stage", "Save changes" (or "Saving…"), "Cancel".
- Errors: "Every stage needs a name." and "Give this stage a name." Server message: "Every stage needs a name, and every checkpoint needs some text."

### Server messages (`webui/src/features/path/map/actions.ts`)

- "You can keep 10 paths. Delete one you no longer need first."
- "This path no longer exists. Reload the page."
- "Something went wrong. Try again."
- "Could not reach the server. Nothing was changed. Try again." (client)
- "Write your goal.", "Write your field.", "Check your answers." (form checks)

### States

- **Setup (no path)**: the setup form, with the examples and the two create buttons.
- **Working (AI draft)**: the working line, form disabled. The form can take a minute or two.
- **Error (create)**: the message is shown above the buttons; the answers stay.
- **Error (change)**: the message is shown in the path view; the change is not saved.
- **Success**: the path view, with the next step card.
- **Draft**: the banner until the person confirms or changes it.

### Actions

- **Draft my path with AI**: creates a path from an AI draft (network and model use; see `architecture.md`). No confirm.
- **Use a starter template (no AI)**: creates a path from a template. No confirm.
- **This looks right**: confirms an AI draft (the banner goes).
- **Change it**: opens the stage editor.
- **Mark this done** / tick a checkbox: marks a checkpoint done. Can be undone by unticking.
- **Move to: {stage}** / **I am at this stage now**: sets the stage the person is on.
- **Edit stages / Save changes**: saves the stage list. Ticks are kept by the stored copy.
- **Edit goal and details / Save details**: saves goal, field, type, country and hours.
- **Draft again** (two-tap): replaces all stages with a new AI draft. Ticks stay only for the same wording.
- **Delete this path** (two-tap): removes the path and its related data. The confirm text names the goal and lists the related data.
- **Switch path** (path button): makes another path the active one.
- **New path**: opens `/path/map/new`.

### Data on this page

See [data.md](data.md) for the path, stage and checkpoint fields.
