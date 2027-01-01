# Adaptive Tutor: data

## Stored records

### 1. Lesson versions (in this browser)

- Name: `learning.tutor.responses.v1` (browser local storage).
- Owner key: none. The list belongs to the browser profile, not to a person's account.
- Write frequency: each new version, each "I get it", each delete, each reset.
- Limit: none found in the files read.
- Holds: a list of lesson versions, oldest first. The last one shown is the active one.
- Source: `webui/src/features/learning/tutor/hooks/useResponseVersions.ts`, `types/index.ts` (`TutorResponseListSchema`).

Fields of one version:

- `adapted_explanation`: text. The explanation the model wrote, in Markdown. Required (may be empty in theory). Set by the model.
- `concept_analogy`: text. The memory hook. Empty when the model had none. Set by the model.
- `tutor_feedback`: text. The one or two encouraging sentences that end with the question to answer. Set by the model.
- `source_query`: text, optional. The question this version answers. Set by the app when the version is made. Older versions do not have it.
- `source_last_topic`: text, optional. The previous lesson sent with the question. Set by the app.
- `source_follow_up`: an object, optional. Present only on a reply or a quick reply. Holds:
  - `previous_explanation`: text, up to 20000 characters. The explanation the reply continues. Set by the app.
  - `tutor_question`: text, up to 8000 characters. The question the reply answers. Set by the app.
  - `reply`: text, 1 to 2000 characters. What the person typed or the quick reply text. Set by the person (or the quick reply).
- `understood_at`: a time stamp (ISO text), optional. Set when the person taps "I get it". Local only.

### 2. Form draft and last result (in this browser or the person's session)

- Name: `learning.tutor.explain.v1`, managed by the shared persisted-form hook (`usePersistedForm`). The status line says where it is kept: "Saved to your account" (inside a session) or "Saved on this device only" (outside a session), or "Draft saved locally".
- Holds: the form values and the last lesson (for restoring the page).
- Fields (from `TutorFormSchema`):
  - `system_prompt`: text, 10 to 4000 characters, required. "How the tutor should teach". Set by the person, or by a persona choice.
  - `user_query`: text, 3 to 2000 characters, required. "What do you want to understand?". Set by the person, or by a `?topic=` link, or an example button.
  - `student_level`: text, 2 to 200 characters, required. "Your level".
  - `learning_style`: text, 2 to 200 characters, required. One of the six styles, or `random`, or a custom description. "Learning style".
  - `current_scenario`: text, 2 to 500 characters, required. "Why you are learning it".
  - `last_topic_taught`: text, up to 500 characters, optional. "Previous lesson (optional)". When empty, the last question is used.
- Default values: the question "Why does water boil at 100°C?", the level "High School", the reason "preparing for an exam", the style random, and the first built-in persona text.

### 3. Prompt templates (shared on the server)

- Name: one file per template, `<name>.json`, in `DATA_DIR/tutor/prompts/` (the app data folder, then `tutor/prompts`). Source: `webui/src/features/learning/tutor/lib/prompt-db.ts`.
- Owner key: none. Templates are shared by all signed-in users. The code says so in its header and the screen says so too.
- Write frequency: each save, rename, duplicate and delete.
- Fields (from `PromptResponseSchema` and `PromptSaveSchema`):
  - `name`: text, 1 to 200 characters, only letters, numbers, dashes, dots and underscores. Required. It is also the file name. Set by the person, or a copy name ("<name>-copy") set by the app. Must be unique; saving the same name asks before replacing.
  - `content`: text, 1 to 20000 characters, required. The teaching text. Set by the person.
  - `created_at`: a time stamp (ISO text), optional. Set on the first save; kept on later saves and renames.
  - `updated_at`: a time stamp (ISO text), optional. Set on each save, rename or duplicate.

Example records (made-up values, labelled Example):

```
Example lesson version
  adapted_explanation: "Water boils when its vapour pressure matches the air pressure around it..."
  concept_analogy: "Think of a crowd that needs a certain push to leave a room."
  tutor_feedback: "You are close. What would change the boiling point at the top of a mountain?"
  source_query: "Why does water boil at 100°C?"
  source_last_topic: ""
  source_follow_up: (absent on the first version)
  understood_at: absent

Example template
  name: "study_buddy"
  content: "You are a friendly study buddy. Explain with one example from daily life."
  created_at: "2026-02-10T10:00:00.000Z"
  updated_at: "2026-02-10T10:00:00.000Z"
```

## Lifecycle

- Lesson versions: created on each answer or reply; marked by "I get it"; removed one at a time or all at once ("Reset response history"). Removing the last version also clears the saved last lesson.
- Form draft: kept as the person types; reset to defaults or cleared from the draft menu.
- Templates: created, renamed (the old file is removed), duplicated, edited and deleted. A deleted template is removed from every user's list.
- Old records: lesson versions saved before the source fields existed still load, without "Regenerate" (the question is not known). A single result saved by an older version is moved into the version list on the first load.

## Links to other apps' data

- The lesson reads no other app's data. A `?topic=` link fills the question from another page's link; the link itself is not stored.
- Knowledge Maps, Study Plan and others keep their own records.
