# Executive EQ Simulator: data

The app keeps four kinds of stored data. Where each one lives depends on whether the page is inside the session wrapper (`ToolSessions`). It is, so the working state is kept in the account's server session, and the browser's local storage is used only if the server cannot be reached.

## 1. Saved setup form values

- **Name**: setup form values.
- **Storage**: the form hook (`usePersistedForm`) with storage key `practice.executive-eq.form.v2`. Inside `ToolSessions` the value is kept in the account's server session. Otherwise, in the browser.
- **Owner key**: the signed-in account, through the server session (never from the browser's request).
- **Write frequency**: on every change of a form field.

Fields:

- **user_role**: text. Meaning: the role the person plays. Required: no (default "random"). Allowed: "random", a preset role, or custom text up to 150 characters, trimmed. Set by: the person.
- **narrative_arc**: text. Meaning: the goal the person needs to reach in the meeting. Required: no (default "random"). Allowed: "random", a preset goal, or custom text up to 150 characters. Set by: the person.
- **learning_focus**: text. Meaning: the skill the person practises. Required: no (default "random"). Allowed: "random", a preset focus (for example "Diplomatic refusal"), or custom text up to 150 characters. Set by: the person.
- **difficulty_level**: text. Meaning: how hard the NPC is. Required: no (default "random"). Allowed: "random", "Rising Star", "Seasoned Exec", "Ruthless Board", "Crisis Mode", or custom text up to 150 characters. Set by: the person.
- **industry_context**: text. Meaning: the sector of the scene. Required: no (default "random"). Allowed: "random", a preset sector, or custom text up to 150 characters. Set by: the person.

Example (made-up values, labelled "Example"):

```text
Example
user_role: "Team captain"
narrative_arc: "Give hard feedback to someone you lead"
learning_focus: "clear kind feedback"
difficulty_level: "Seasoned Exec"
industry_context: "random"
```

## 2. The active meeting (session)

- **Name**: the active simulation.
- **Storage**: `practice.executive-eq.session.v2` in the account's server session (browser fallback as above).
- **Owner key**: the signed-in account.
- **Write frequency**: on start, on every reply, on every coach review, and on every draft change.

Fields:

- **scenario**: the scenario record (see below). Meaning: the meeting the person is in. Required: yes while a meeting exists. Set by: the model and the app (the id).
- **narrativeArc**: text. Meaning: the goal used for the NPC turns. Set by: the model, or the person's choice.
- **chatHistory**: list of `{ role, content }`, where role is "user" (the person) or "npc". Meaning: the dialogue sent back to the model. Set by: the person's replies and the model's NPC lines.
- **log**: list of messages shown in the transcript. Meaning: the conversation only, no coaching. Set by: the same events as chatHistory.
- **grades**: list of coach reviews (the full review object). Meaning: one entry per coach review in this meeting, used for the grade chips. Set by: the model.
- **coach**: the latest coach review, or null. Fields: `response` (the reply judged, text) and `evaluation` (the review). Meaning: the review shown beside the chat. Set by: the model.
- **draft**: text. Meaning: the reply being written, kept across reloads. Required: no (empty string). Set by: the person.
- **scenarioContext**: text. Meaning: the scene as it now stands (the NPC's latest scene text). Set by: the model.
- **npcLastStatement**: text. Meaning: the NPC's last line, used for the coach and the hint. Set by: the model.

## 3. The scenario record

- **Name**: the scenario, stored inside the meeting.
- **Fields**:
  - **id**: text (unique id, made by the server for each new meeting). Used as the seed for the model and to drop late replies from an older meeting.
  - **scenario_title**: text. Meaning: the title of the meeting, shown in the header.
  - **setting_description**: text. Meaning: where the meeting is and what is happening.
  - **npc_profile**: a map of text values. Keys read by the app: `name`, `title`, `personality`, `hidden_motive`, `tell`. Meaning: the NPC. The hidden motive is shown only in the closed spoiler disclosure.
  - **initial_stakes**: text. Meaning: what is at stake (shown under "Scene and stakes").
  - **opening_hook**: text. Meaning: the NPC's first line.
  - **user_role**, **narrative_arc**, **learning_focus**, **difficulty_level**: text. Meaning: the settings the scenario was built on (chosen or chosen by the model).
  - **status**: text, default "success".
- **Set by**: the model (all fields except `id`), the app (`id`, and the user's chosen settings override the model's where the person chose a value).

## 4. Coach progress history (browser or session)

- **Name**: coach grades across all meetings.
- **Storage**: `practice.executive-eq.progress.v1`, in the same session or browser storage as above.
- **Owner key**: the signed-in account (session).
- **Write frequency**: once per coach review.
- **Cap**: the last 50 entries are kept (`MAX_PROGRESS`).

Fields:

- **at**: text (ISO time the review was received). Meaning: when. Required: yes. Set by: the app.
- **grade**: one of "A", "B", "C", "D", "F". Meaning: the strategic grade of the reply. Set by: the model.
- **status**: one of "Increased", "Maintained", "Diminished", "Completely Lost". Meaning: how the reply changed the person's status in the meeting. Set by: the model.

## 5. Account copy of the grades (optional)

- **Name**: account history for this app.
- **Storage**: user data namespace `people.history.executive-eq`, in the user's own data folder (layout `<USER_DATA_DIR>/<username>/<namespace>.json`).
- **Owner key**: the signed-in username, from `validateIdentity()`.
- **Write frequency**: when the toggle changes, and once per coach review while the toggle is on.
- **Cap**: 50 items (`MAX_ITEMS`).
- **Shape**: `on` (boolean, the person chose to keep it) and `items` (list).

Each item:

- **id**: text, up to 64 characters. Set by: the app (the `at` time).
- **at**: text, up to 40 characters.
- **grade**: "A" to "F".
- **status**: one of the four status values.

The conversation is never stored on the account. Only scores, levels and times.

## 6. Daily activity record

- **Name**: activity-log entry for practice.
- **Key**: `practice:executive-eq:<day>`. The key is the same for a whole day, so the record counts once per day however many reviews there are.
- **Fields**: source "practice", area "people", proof "session", label "Leadership conversation practice", day, and time.
- **Written by**: the coach action, on every successful review. The record holds no text from the person.

## Lifecycle

- **Created**: the form values on the first change. A meeting on each successful start. A grade on each successful coach review. An account copy only when the toggle is on. An activity record on the first coach review each day.
- **Changed**: the meeting on every reply, draft change and review. The grade list only grows, until it is trimmed to 50 or cleared.
- **Deleted**:
  - The meeting is deleted on "Discard this simulation" (set to null). A new meeting replaces it.
  - The progress history is deleted with "Clear history" (browser or session copy). The account copy is deleted too, when the toggle is on.
  - Turning the toggle off asks first, then deletes the account copy. The device keeps its own list.
- **Exported**: "Copy transcript" copies the conversation text to the clipboard. Nothing is written to a file.
- **Old records**: the form and meeting keys carry version 2 (`form.v2`, `session.v2`). The code says older saved forms and meetings are ignored, not migrated. Whether the old v1 values are deleted was not checked. The progress key is still version 1 (`progress.v1`), so it was not reset by that change.

## Links to other apps' data

- The Hard conversation plans and Negotiation history are separate records. This app reads only its own keys.
