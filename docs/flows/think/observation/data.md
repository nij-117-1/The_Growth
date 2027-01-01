# Observation Trainer: data

## Stored records

The app stores its own work in two places. Both are described below.

1. **Saved session for this tool** (the shared session file). The page is wrapped in the shared session component with tool id `practice.observation-trainer`. While a session is open, the form values and the last result are saved into that session. The session list file is one JSON file per user and tool, `sessions-practice.observation-trainer.json`, in the per-user data folder under `DATA_DIR`. Owner key: the signed-in user's name, set by the session code from `validateIdentity()`. Written on each change (debounced). Source: `webui/src/features/sessions/lib/session-repo.ts`, `webui/src/features/learning/explainer/hooks/usePersistedForm.ts`.
2. **Browser storage** (this device only). When no session is open, the same form and result are kept in the browser's local storage under the versioned key `practice.observation-trainer.form.v1` (the form key in `ObservationTrainerPage.tsx`). Owner key: none; it belongs to the browser.

The picture is not stored on the server. The uploaded or searched picture is kept in the browser only for the round. The coach chat (including its picture as a data URL) is kept in page memory only (`coachSession`). It is not written to either store.

## Fields

### Form values (`TrainFormValues`, `webui/src/features/practice/observation-trainer/types/index.ts`)

- **training_scenario**: text, required, 1 to 500 characters after trimming. The training scenario, for example "Everyday awareness". Set by the person (from the common list or typed). Error text: "Training scenario is required".
- **user_observations**: text, 0 to 5000 characters. The learner's notes, one per line. Required in score mode (the page checks it). Set by the person.
- **context_category**: text, 0 to 200 characters, default empty. Kind of image, for example "portrait". Optional. Set by the person.
- **training_focus**: text, 0 to 200 characters, default empty. What to look for, for example "lighting". Optional. Set by the person, or by the "Focus next round on this" button.
- **reveal_hidden**: true or false, default true. Whether to show the missed details ("Show me the details I missed"). Set by the person.
- **look_seconds**: whole number, 0 to 300, default 0. The timed look length. The page offers 0 (Keep visible), 15, 30, 60. Set by the person.

### Result (`TrainResponse`)

- **image_analysis**: object. Holds the full description of the picture (`ground_truth_description`, text), `key_elements` (list of text), and `subtle_details` (list of text). Set by the model.
- **evaluation**: object. Holds `accuracy_assessment` (text), `scenario_relevance` (text), `rating` (one of Beginner, Intermediate, Advanced, Expert), `score` (whole number 1 to 10), `strengths` (list), `areas_for_improvement` (list), `scenario_feedback` (text), `feedback` (text). Set by the model.
- **hidden_details**: object or null. Present when the reveal was asked for. Holds `missed_items` (list), `potential_score` (whole number 1 to 10, the score if the missed details had been noticed), `skill_gap` (text), `training_tip` (text), `practice_exercise` (text), `encouragement` (text). Set by the model.
- **missed_items** (each item): `detail` (text), `category` (text, for example "People"), `significance` (text), `scenario_priority` (one of high, medium, low). Set by the model.
- **training_scenario**: text. The scenario the round used. Set by the app.
- **status**: text, default "success". Set by the app.
- **history**: list of whole numbers (scores), oldest first, up to 10 items. Added in the browser. Set by the app.
- **missed_rounds**: list of lists of text. For each recent round, the categories of missed details. Up to 10 rounds. Added in the browser. Set by the app.
- **second_look**: map from the index of a missed item (as text) to `seen` or `not_seen`. Set by the person (the second-look buttons).

### Coach session (held in memory only)

- **ground_truth**: `detailed_description` (text), `key_elements` (list), `subtle_details` (list). Set by the model, once per chat.
- **scenario**, **focus**, **context**: text, copied from the form when the chat starts.
- **imageSrc**: the picture as a data URL, kept in memory.
- **messages**: each message has `role` (user or coach) and `text` (1 to 5000 characters). Set by the person and the model. Only the last 40 messages are sent on a score or reply.

## Example

Example (made-up values, not real data):

```
training_scenario:  "Everyday awareness"
user_observations:  "Whole scene: a busy bakery counter at noon.\nPeople: one customer, coat buttoned.\nWords and signs: \"Fresh bread\" in capitals."
context_category:   "shop front"
training_focus:     ""
reveal_hidden:      true
look_seconds:       30
evaluation.score:   6
evaluation.rating:  "Intermediate"
history:            [4, 6]
missed_rounds:      [["light and colour"], ["light and colour", "positions"]]
second_look:        { "0": "seen", "1": "not_seen" }
```

## Lifecycle

- **Created**: the form is created when the page first loads (defaults listed above). A result is created when a score succeeds.
- **Changed**: each change to the form is saved (debounced). A re-score of the same picture replaces the last history entry; a new picture adds one. Second-look marks change when the person taps a button.
- **Deleted**: "Clear" in the draft bar (after a second tap) resets the form and the result. Deleting a session from the session list removes that session's saved data (shared session component). "End chat" removes the coach chat (memory only).
- **Exported**: `ObservationTrainerResult.tsx` builds the report as Markdown text that starts with "# Observation report: {score}/10 ({rating})". The control that copies it was not found in a read of the result file; see Open questions in `README.md`.
- **Old records**: history keeps the last 10 rounds; older rounds drop off. No separate retention period was found in this app.

## Links to other apps' data

- None. The app does not read other apps' records. The shared session list is a common component, not another app's data.

## Sent outside the app

- The picture, notes, scenario, focus, and kind of image go to the AI model (see `architecture.md`).
- The search text goes to the image index (`api.openverse.org`). No user identity is sent in that request.
