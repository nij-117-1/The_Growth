# Data: platform pages (part B)

This file lists every stored record that the pages in this folder read. Most of these pages only read. Where a write happens, it is named here and documented in the app that owns it.

Words used in this file:

- **Namespace**: a named slot in the per-person data store (`readUserData` and `updateUserData` in `features/user-data/lib/user-data-store.ts`). Each namespace holds one JSON value for one signed-in person. The owner key is the signed-in username from `validateIdentity()`. The person never sets it.
- **Store file**: the file the namespace lives in. All namespaces live in the app data folder (`DATA_DIR`); no real data is quoted here.
- **Limit**: a fixed maximum kept by the code when saving.
- **Read-only here**: this folder's pages read the record but never write it.

Field types follow the TypeScript types in the cited file. Where a field's exact shape was not read, the section says so.

---

## Master subjects

- **Name in code**: master subject file.
- **Namespace**: `master-subjects` (`features/master-subject/lib/store.ts`).
- **Owner key**: the signed-in username.
- **Written by**: the skill manager (`/skills`) and the Learn subject picker (`/learn`). This folder's pages read it (`/skills`, `/learn`, `/learn/tools`, `/dashboard`, and the goal read for `/start`).
- **Write frequency**: when a person adds, edits, switches or removes a subject.
- **Limit**: 50 subjects (`MAX_MASTER_SUBJECTS`). The add button is disabled at this count.

### File fields

- `subjects`: list of subject records. Type: array. Required. Meaning: every skill the person has. Set by the person.
- `activeId`: the id of the subject in use. Type: text or null. Required. Meaning: the skill the AI and tools use as background. Set by the person (switch).
- `legacyId`: the id of the subject that owns older records that have no subject tag. Type: text or null. Optional. Meaning: stops older records moving to another subject when one is removed. Set by the app.

### Subject fields

- `id`: text. Required. Set by the app when the subject is created.
- `name`: text. Required. The name the person gave the skill. Set by the person.
- `description`: text. Required (may be empty). Set by the person.
- `kind`: one of `knowledge`, `physical`, `creative`, `mixed`. Required. Default when not stored: `knowledge`. Meaning: the type of skill, used by the tools. Set by the person. Labels for these values were not read.
- `profile`: an object. Required (may be empty). Fields that can appear in it:
  - `goal`: text. Optional. The goal for this subject. Set by the person.
  - `level`: one of `beginner`, `some`, `intermediate`, `advanced`. Optional. Set by the person.
  - `hoursPerWeek`: number from 0 to 80 (`MASTER_SUBJECT_HOURS_MAX`). Optional. Time available per week. Set by the person.
  - `equipment`: text. Optional. Things the person has. Set by the person.
  - `constraints`: text. Optional. Limits the person names. Set by the person.
- `createdAt`: ISO date text. Required. Set by the app.
- `updatedAt`: ISO date text. Required. Set by the app.

### Example

> Example (made-up values):
>
> ```text
> {
>   "subjects": [
>     {
>       "id": "subj-example-1",
>       "name": "Example subject",
>       "description": "Made-up example",
>       "kind": "knowledge",
>       "profile": { "goal": "Example goal", "level": "some", "hoursPerWeek": 3 },
>       "createdAt": "2026-01-01T09:00:00.000Z",
>       "updatedAt": "2026-01-02T09:00:00.000Z"
>     }
>   ],
>   "activeId": "subj-example-1",
>   "legacyId": null
> }
> ```

### Lifecycle

- **Created**: when a person adds a subject on `/skills`, or chooses one on `/learn`.
- **Changed**: on edit or switch.
- **Deleted**: when a person removes a subject on `/skills`. Removal of the subject's own records is not checked in this pass.
- **Exported**: not checked.
- **Old records**: records saved before `kind` and `profile` existed read as a `knowledge` subject with an empty profile. Nothing is migrated on disk (source comment in `normalize.ts`).

---

## Shared goal

- **Name in code**: shared goal (`SharedGoal`, from `features/goal/types.ts`).
- **Storage**: not stored on its own. It is computed on each read by `readSharedGoal` from the active path (`path.paths`) and the active master subject.
- **Owner key**: the signed-in username.
- **Written by**: the save path for the goal was not read in this pass. The goal form is `GoalSetup` on `/start`.
- **Precedence**: the active path's goal wins. If there is none, the active subject's `profile.goal` is used. If neither has a goal, the result is empty (`null`).

### Fields

- `goal`: text. Required when the result exists. The goal the person wrote. Set by the person.
- `pack`: one of `medicine`, `sport`, `general`, or null. Null when no active path. The kind of field of the active path. Set by the person or the app.
- `minutesPerDay`: number or null. Null when the person has not said how much time they have. Derived from the path's hours per week, or the subject's `hoursPerWeek`.
- `subjectName`: text or null. The active subject's name, when there is one.
- `hasPath`: true or false. True when My Path has an active path.

---

## Mind Gym profile

- **Name in code**: gym profile (`GymProfile`, `features/gym/journey/lib/profile.ts`).
- **Namespace**: `gym.profile`.
- **Owner key**: the signed-in username.
- **Written by**: the goal form on `/gym` (`GoalFinder`). Not read in detail.
- **Write frequency**: when the person saves their goals.
- **Three states**: a stored record; null (the person has never answered or skipped); or undefined in the page code (the read failed). The page shows the goal form when null, and the alert "Your goals could not be loaded. Reload to try again." when undefined.

### Fields

- `goals`: list of goal ids. Required (may be empty). Allowed values (`GOAL_LABELS`): `create` (label "Having ideas"), `studio` ("A craft or skill"), `think` ("Clear thinking"), `feel` ("Feelings and people"), `memory` ("Memory"), `focus` ("Focus"), `maths` ("Maths"). Set by the person.
- `field`: text, up to 80 characters (`LIMITS.field`). Required (may be empty). The kind of work the person wants to get better at. Set by the person. `FIELD_IDEAS` in `gym/journey/lib/profile.ts` lists example values (drawing, music, writing, cooking, teaching); whether the form shows them was not checked.
- `minutes`: one of 5, 10, 20, or null. Null when not said. Time for one session. Set by the person.

### Example

> Example (made-up values):
>
> ```text
> { "goals": ["think", "memory"], "field": "Example field", "minutes": 10 }
> ```

### Lifecycle

- **Created**: when the person first saves goals on `/gym`.
- **Changed**: on each save.
- **Deleted**: not checked in this pass. The progress page's delete only clears the results, not this profile.

---

## Mind Gym attempts

- **Name in code**: attempt (`Attempt`, `features/gym/types.ts`).
- **Namespace**: `gym.attempts` (`features/gym/lib/store.ts`).
- **Owner key**: the signed-in username.
- **Written by**: the writer was not read in this pass. `updateAttempts` in `features/gym/lib/store.ts` is the save function.
- **Limit**: 500 attempts (`LIMITS.attempts`).
- **Read by**: `/gym` (for the history line and the "See my work" link) and `/gym/work` (the portfolio). `/gym/progress` reads results, not attempts.

### Fields

- `id`: text. Required. Set by the app.
- `exerciseId`: text. Required. The id of the exercise in the catalogue. Set by the app.
- `app`: a Mind Gym area id. Required. Set by the app.
- `field`: text, up to 80 characters. Required. The field the person named. Set by the person.
- `prompt`: text, up to 2,000 characters. Required. The question or task the person was given. Set by the app.
- `response`: text, up to 8,000 characters. Required. What the person wrote. Set by the person.
- `feedback`: an object or null. Null when none. Fields: `strength`, `improve`, `nextStep` (text each). Further fields may exist; see `features/gym/types.ts` line 40. Set by the app (from the coach step, not checked in this pass).
- `createdAt`, `updatedAt`: ISO date text. Required. Set by the app.

Personal data note: `response` and `feedback` are free text written by the person or returned for them. This is the kind of data the eu-compliance-review covers.

### Example

> Example (made-up values):
>
> ```text
> {
>   "id": "att-example-1",
>   "exerciseId": "think-argument",
>   "app": "think",
>   "field": "Example field",
>   "prompt": "Example prompt",
>   "response": "Example response",
>   "feedback": { "strength": "Example", "improve": "Example", "nextStep": "Example" },
>   "createdAt": "2026-01-03T10:00:00.000Z",
>   "updatedAt": "2026-01-03T10:00:00.000Z"
> }
> ```

---

## Mind Gym practice log

- **Name in code**: practice entry (`PracticeEntry`, `features/gym/practice/lib/log.ts`).
- **Namespace**: `gym.practice` (`features/gym/practice/lib/store.ts`).
- **Owner key**: the signed-in username.
- **Written by**: `logPractice`, called when a drill or check-in is finished (the callers were not read).
- **Limit**: 5,000 entries (`LOG_LIMIT`).
- **Read by**: `/gym` (for the week strip and the count line), `/gym/work` (for the practice days).

### Fields

- `at`: ISO date text. Required. Set by the server when saved.
- `kind`: one of `think`, `memory`, `check`, `studio`. Required. The type of practice.
- `activity`: text. Required. What was trained, for example `focus`, `maths`, `words` or `palace` (from the type's comment).
- `correct`: number. Required. Right answers.
- `total`: number. Required. Questions.
- `ms`: number or null. Null when not timed. Time spent answering, up to 3,600,000 milliseconds (`MAX_MS`).

### Example

> Example (made-up values):
>
> ```text
> { "at": "2026-01-03T10:05:00.000Z", "kind": "think", "activity": "focus", "correct": 4, "total": 5, "ms": 42000 }
> ```

---

## Mind Gym results

- **Name in code**: session result (`SessionResult`, `features/gym/progress/lib/results.ts`).
- **Namespace**: `gym.results` (`features/gym/progress/lib/store.ts`).
- **Owner key**: the signed-in username.
- **Written by**: `recordSession`, called when a drill is finished (the callers were not read). The same `key` replaces an earlier entry.
- **Cleared by**: `clearResults` (sets the list to empty), called by the delete action on `/gym/progress`.
- **Limit**: 3,000 results (`RESULT_LIMIT`).

### Fields

- `key`: text. Required. Identifies the session. A second save with the same key replaces the first. Set by the app.
- `at`: ISO date text. Required. Set on the server.
- `area`: one of `think`, `maths`, `memory`, `ideas`, `focus`. Required. Shown on `/gym/progress` as `Thinking drills`, `Maths`, `Memory`, `Ideas`, `Focus`.
- `activity`: text. Required. The name of the drill or topic, shown as the card title.
- `correct`: number. Required. For Ideas: ideas listed. For Focus: minutes.
- `total`: number. Required. For Ideas: kinds of ideas (0 if not said). For Focus: distractions.

### Example

> Example (made-up values):
>
> ```text
> { "key": "daily-mix-example", "at": "2026-01-04T08:00:00.000Z", "area": "think", "activity": "Daily Mix", "correct": 6, "total": 8 }
> ```

---

## Path document

- **Name in code**: path document (`PathDoc`, `features/path/types.ts`).
- **Namespace**: `path.paths` (`features/path/lib/store.ts`, key `PATH_NAMESPACES.paths`).
- **Owner key**: the signed-in username.
- **Written by**: the path pages (`/path/map`, `/start`), not read in this pass.
- **Read by**: `/path`, `/start` (through `readSharedGoal`), and the goal read used on `/start`.

### Fields (document level)

- `activeId`: text or null. Required. The path in use.
- `paths`: list of paths. Required. Each path has an `id`, a `pack` (one of `medicine`, `sport`, `general`), a `goal` (text), `hoursPerWeek` (number, optional), an `aiDrafted` flag (true when the stages were drafted by AI), and `stages`. Each stage has a `title` and a list of `checkpoints`. Each checkpoint has an `id`, `text`, and `done` (true or false).

The exact schema of a path (`CareerPath`, built from `PathSchema` in `features/path/types.ts`) was not read. The fields above are the ones this folder's page code uses; others may exist (open question).

---

## Body and recovery log

- **Name in code**: day log (`DayLog`, `features/path/types.ts`).
- **Namespace**: `path.body` (`features/path/lib/store.ts`).
- **Owner key**: the signed-in username.
- **Written by**: `updateDayLogs` in `features/path/lib/store.ts`. The caller was not read in this pass. The body and recovery page is `/path/recovery`, which is outside this folder.
- **Read by**: `/path` (through `bodyToday`, to choose the recovery link and the session length).
- **Reading**: when the log cannot be read, the page shows "Your body check could not be loaded, so today's session ignores it."

### Fields

- `date`: text, `YYYY-MM-DD`. Required. The day the entry is for.
- `sleepHours`: number or null. Null when not said. Hours of sleep.
- `soreness`: number from 1 (low) to 5 (high), or null. Set by the person.
- `energy`: number from 1 to 5, or null. Set by the person.
- `stress`: number from 1 to 5, or null. Set by the person.
- `sessionMinutes`: number or null. Minutes of training that day.
- `effort`: number from 1 to 10, or null. Set by the person.
- `pain`: true or false. Required. Set by the person.
- `note`: text. Required (may be empty). Free text from the person.

Personal data note: this is health-related data (sleep, pain, stress). The eu-compliance-review covers it.

### Example

> Example (made-up values):
>
> ```text
> { "date": "2026-01-03", "sleepHours": 7, "soreness": 2, "energy": 3, "stress": 2, "sessionMinutes": 20, "effort": 6, "pain": false, "note": "Example note" }
> ```

---

## Finished sessions (today)

- **Name in code**: today document (`TodayDoc`, `features/path/today/types.ts`).
- **Namespace**: `path.today` (`features/path/today/lib/store.ts`).
- **Owner key**: the signed-in username.
- **Written by**: `updateToday` in `features/path/today/lib/store.ts`. The caller was not read in this pass.
- **Read by**: `/path`, to show the week and today's done state.

### Fields

- `done`: list of finished sessions. Each has:
  - `date`: text, `YYYY-MM-DD`.
  - `pathId`: text. The path the session was for.
  - `checkpointId`: text. The checkpoint done.
  - `minutes`: number. Minutes spent.
- `detail`: saved session steps, or null. When present it has:
  - `steps`: list of `{ title, time, how }` (text each). The steps for the session.
  - `watchOut`: text. A warning.
  - `key`: text. Identifies the session the steps were written for.

The steps are typed as `AiSteps`. Whether they are written by a model was not checked in this pass (open question).

---

## Growth reads

The Growth page (`/growth`) reads several records. It does not write them.

- **Weekly reviews**: namespace `growth.weekly-reviews` (`features/growth/lib/reviews.ts`). Type `WeeklyReview`. Up to 260 reviews (`REVIEW_LIMIT`), with text up to 2,000 characters (`REVIEW_TEXT_MAX`). Field names beyond these were not read.
- **Tasks**: namespace `tasks`. The page reads the overdue count from it (`data.tasks.overdue`). Field names were not read.
- **Habits**: namespace `tools-habit-tracker` (`HABIT_NAMESPACE`, `features/tools/daily-schedule/lib/habits.ts`). Its normalised form supplies today's scheduled and done counts. Field names were not read.
- **Mind Gym practice log**: as above.

---

## Language and words reads (Linguistic)

- **Language profiles**: namespace `language-profiles` (`features/linguistic/language-profiles/lib/profiles-store.ts`). Owner key: the signed-in username. Read by `/linguistic`. Field names were not read (open question).
- **Words**: namespace `linguistic-words` (`features/linguistic/words/lib/words-store.ts`). Read by `/linguistic` to compute the hub progress. Field names were not read.

---

## Other records read by pages in this folder

- **Dashboard view choice**: a browser cookie named `dashboard-view` (`DASHBOARD_VIEW_COOKIE`, `features/dashboard/lib/view.ts`). Allowed values: `overview` and `skill`. The old value `focus` is read as `overview`. A `?view=` query wins over the cookie. Default: `overview`. Set by the person through the view switch.
- **RSS feeds and read state**: namespaces `rss-feeds` and `rss-read` (`features/utilities/rss/lib/store.ts`, `read-store.ts`). Read by `/general/rss/manager`. Field names were not read.
- **Sessions hub**: items are collected by `collectHubItems` (`features/learning/sessions-hub/lib/collect.ts`) from the saved skill trees, How to Be 1% paths and courses. Field names were not read.
- **Skill trees**: read by `getTreeAction` for `/learn/skill-architect/[id]`. Storage was not read.
- **Example pages**: no stored data. All values in `/example` are fixed in the source.
- **Signed-in identity**: read by `validateIdentity()` for `/example/settings`. Not stored by this folder.

## Links to other apps' data

- The Mind Gym pages read data written by the Think, Maths, Memory and Studio exercises.
- Today's Training reads the goal from `/start` and the path from `/path/map`. It also reads the body log written on `/path/recovery`.
- Linguistic reads its language profiles and words. Those are written by the linguistic tools.
- The brain-dump redirect points to Notes (`/personal/notes`). Notes data is not in this folder.

## Open questions

- Field names for the RSS, sessions hub, tasks, habits, language profile, words and skill tree records were not read. Their sections above say so.
- The full path schema (`CareerPath`) was not read.
- Whether `FIELD_IDEAS` and `GOAL_LABELS` texts appear on screen in exactly these forms was not checked.
