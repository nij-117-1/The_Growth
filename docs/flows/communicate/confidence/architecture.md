# Confidence Builder: architecture

## Parts

- Home page route: `webui/src/app/(authenticated)/communicate/confidence-builder/page.tsx`. Renders the home component.
- Home component: `webui/src/features/practice/confidence-builder/components/ConfidenceBuilderPage.tsx`. Loads the sets, shows the next-step card, the round card, the saved message, the tabs, and the set cards.
- New-set route: `.../confidence-builder/new/page.tsx` renders `components/ConfidenceCreatePage.tsx` (the form).
- Set route: `.../confidence-builder/[id]/page.tsx` reads the id from the address and renders `components/ConfidenceSetPage.tsx`.
- Round card: `components/ActiveRound.tsx` (exports the round card, the numbered steps and the success sign). Not read in full.
- History: `components/HistoryPanel.tsx`. Not read in full.
- Two-tap button: `components/TwoTapButton.tsx`, used for "Get different tasks".
- Choice dropdown: `components/ChoiceSelect.tsx`, used for focus and comfort.
- Hooks: `hooks/useConfidenceLog.ts` (the client view of the log and its actions; not read in full).
- Server actions: `features/practice/confidence-builder/actions.ts`. Create, regenerate, list, get, delete a set; load, start, rate, mark done, save, plan, edit note, delete entry, and drop the round.
- Choices: `options.ts` (focus areas, comfort levels, ratings, and the random focus choice).
- Types: `types.ts` (form, task, round, entry, log, set).
- Storage: `lib/store.ts` (server only), with two namespaces: the log and the sets.
- Log rules: `lib/log.ts` (start, rate, mark done, finish, plan, edit, remove, drop, and the trend by focus). Has a test file.
- Input rules: `lib/validate.ts` (length limits, rating and day checks). Has a test file.
- Shape rules: `lib/normalise.ts` (turns stored or model data into the app types). Has a test file.
- Next-step rule: `lib/next-step.ts` (which task to offer next, from the sets and the history). Has a test file.
- Model instructions and schema: `lib/schema.ts` (server only). It holds the coach instructions and the zod schema for the tasks and the coach note.

## Server and browser split

- Browser: the forms, the dropdowns, the round card, the ratings, the history view, the draft of the create form (kept in the browser's local storage), and the two-tap buttons.
- Server: the identity check, the reading and writing of the sets and the log, the model call that writes tasks, and the activity-log entry.

## Request path

```text
Create tasks → createConfidenceSetAction → getCurrentIdentity → pick focus if "Surprise me" → generateTasks (model, light tier, forced tool call) → zod check → changeSets → returns the set → browser opens /communicate/confidence-builder/<id>
Regenerate tasks → regenerateConfidenceSetAction → getCurrentIdentity → read recent titles from the log → generateTasks (avoid list) → changeSets → returns the set
Start this task → startConfidenceRoundAction → getCurrentIdentity → changeLog (only if no round is open) → returns the log
Rate → rateConfidenceRoundAction → getCurrentIdentity → changeLog (first rating is "before", second is "after") → returns the log
Save round → saveConfidenceRoundAction → getCurrentIdentity → changeLog (finish) → activity log entry → returns the log
```

## Connections to other apps

- Writes activity-log entries with the key prefix `practice:confidence:`, source "practice", area "people", proof "self", label "Real-life confidence task". The entry is removed when its history entry is deleted.
- Stores its own data under `confidence-builder.log` and `confidence-builder.sets`. No other app's data is read.
- Links to the create page with the focus and comfort in the address (`?focus=...&comfort=...`) when ratings rise.

## AI and external calls

- What runs on the server: the task model call (light tier), with a forced tool call named `return_confidence_tasks`, and a temperature of 0.6.
- What user data is sent to the model: the focus area text, the upcoming situation (or the word "None"), the comfort level, the limits or preferences (or "None"), and a list of task titles already shown or finished (up to 15 finished titles), so the model does not repeat them.
- What comes back: three to five tasks, each with a title, a reason, two to four steps, and one sign of success that does not depend on other people; and one coach note.
- On failure: the server returns a plain error message. The create page keeps the form values in its draft. The set page keeps the tasks unchanged when regeneration fails. The messages are listed in `flow.md`.
- The model writes plain text without Markdown (from the instructions in `lib/schema.ts`).
- Personal data: yes. The situation and limits can describe real people and places. "eu-compliance-review applies" because personal text is sent to a model.
