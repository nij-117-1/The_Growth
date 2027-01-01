# Architecture: shared gym exercise engine

This file describes the parts that make up the shared exercise screen and its pages, how a request moves through them, and what leaves the app. The reader does not need to know the code to follow it.

Terms: a **server action** is a function marked `"use server"`. The browser calls it, but it runs on the server. A **server page** renders on the server. A **client component** runs in the browser and is marked `"use client"`.

## The parts

### Pages (server)

- **Today** (`webui/src/app/(authenticated)/gym/page.tsx`): reads the attempts, the goals, and the practice log on the server. It builds the list of picks and passes it to the browser components. Its job is the start page for Mind Gym.
- **My progress** (`webui/src/app/(authenticated)/gym/progress/page.tsx`): reads the session results and shows the four-week comparison. Its job is the counts page.
- **My work** (`webui/src/app/(authenticated)/gym/work/page.tsx`): reads the attempts and the practice log, then passes them to the Portfolio component. Its job is the list of saved work.
- **Exercise screen** (`webui/src/app/(authenticated)/gym/x/[id]/page.tsx`): looks up the exercise by its `id`. If there is none, it calls `notFound()`. Otherwise it renders the runner with the exercise as a prop. It also sets the browser tab title to "<exercise title> | Mind Gym".
- **Gym layout** (`webui/src/app/(authenticated)/gym/layout.tsx`): wraps every Mind Gym page in the shared area shell. It also sets touch-size rules for tablets and landscape phones: fields at 16px text and controls at least 44px tall.

### Registry and rules (shared, no I/O)

- **Registry** (`webui/src/features/gym/catalog.ts`): joins the four exercise lists and provides `findExercise(id)`, `exercisesFor(app)`, and the area names and links (`APP_INFO`).
- **Exercise data** (`webui/src/features/gym/types.ts`): the `Exercise` type, the `Attempt` and `CoachFeedback` types, the length limits (`LIMITS`), and the four areas `create`, `studio`, `think`, `feel`.
- **Exercise lists**:
  - `webui/src/features/gym/create/exercises.ts`: create exercises.
  - `webui/src/features/gym/studio/exercises.ts`: studio exercises and the common tools, built from `studios.ts`.
  - `webui/src/features/gym/think/exercises.ts`: think exercises.
  - `webui/src/features/gym/feel/exercises.ts`: feel exercises.
- **Attempt rules** (`webui/src/features/gym/lib/attempts.ts`): cleans stored attempts (drops broken ones, cuts text to limits, sorts newest first, keeps 500 at most). No reads or writes.
- **Progress rules** (`webui/src/features/gym/lib/progress.ts`): the "last feedback" focus for a task, the summary counts, and whether the typed text is still the saved text.

### Screen (browser)

- **ExerciseRunner** (`webui/src/features/gym/components/ExerciseRunner.tsx`): the one client component for every exercise. It holds the typed text, the photo, the current attempt, the history, the busy label and the error. It calls the server actions and shows the result.
- **AttemptHistory** (`webui/src/features/gym/components/AttemptHistory.tsx`): the "Past attempts" column. It shows the counts, the list, and a two-tap delete.
- **useStoredText** (`webui/src/features/gym/components/useStoredText.ts`): keeps a string in the browser's local storage. It is used for drafts and the "Your field" value.
- **SafetyNote** and **suggestsDanger** (`webui/src/features/gym/feel/components/SafetyNote.tsx`, `webui/src/features/gym/feel/lib/safety.ts`): when the typed text matches a danger pattern, the screen shows a help note. The note is shown in the browser; the check also runs in the browser.
- **FoodSafetyRules** (`webui/src/features/tools/recipe-finder/components/cooking/FoodSafetyRules.tsx`): shown only on the cooking exercise.
- **Image check** (`webui/src/features/practice/visual-feedback/lib/image-check.ts`): checks the type and size of a chosen photo before it is sent. Allowed: JPEG, PNG, WebP. Maximum size: 5 MB. The server checks the file's bytes again before sending it to the model (`checkImageBytes`).

### Server actions (server)

All five are in `webui/src/features/gym/actions.ts`. Each one gets the owner from `validateIdentity()`.

- **newChallengeAction**: asks the AI for one new task for an exercise. Returns the task text. Does not save anything.
- **saveAttemptAction**: saves the typed attempt with no AI call.
- **coachAction**: sends the attempt to the AI, gets structured feedback, and saves the attempt with it.
- **listAttemptsAction**: returns up to 20 saved attempts for one exercise.
- **deleteAttemptAction**: removes one attempt and its activity entry.

### Storage helpers (server)

- **Attempt store** (`webui/src/features/gym/lib/store.ts`): reads and writes the `gym.attempts` list for one person. Writes go through the shared user-data store, which holds one file per person and namespace under the app data folder (`USER_DATA_DIR`, default `user-data` under `DATA_DIR`).
- **Activity log** (`webui/src/features/activity-log/lib/store.ts`): each saved attempt also adds one entry, and each deleted attempt removes it.

## Server and browser split, and why it matters

- The browser never sends the owner, the AI instructions, or the starter list's source. It sends only the exercise `id`, the field, the task text, the typed attempt, and optionally a photo. The server looks up the exercise again by `id`, so the AI instructions cannot be changed from the browser.
- The AI call runs only in the server actions. The model key and the model choice stay on the server (`getLlmForCurrentUser`).
- The typed drafts and the "Your field" value stay in the browser's local storage until the person saves. Saving sends them to the server.
- Photos are sent to the model only when the person asks for feedback. They are not written to storage.

## Request path

```
Exercise screen loads
  → server page looks up the exercise by id (no AI call)
  → browser asks listAttemptsAction for this exercise's history
  → person types an attempt and presses "Save only"
      → saveAttemptAction validates the input → writes gym.attempts → adds an activity entry → returns the saved attempt
  → person presses "Get AI feedback"
      → coachAction validates the input → checks the photo (if any) → gets the model → runStructured returns feedback or an error
      → on success: writes gym.attempts → adds an activity entry → returns the saved attempt with feedback
      → on failure: returns the error; nothing is saved
  → person presses "New AI task"
      → newChallengeAction asks the model for one task → returns the text → the screen shows it (nothing is saved)
```

## Connections to other areas

- **Today** reads the attempts and the practice log to pick the next exercise and to count practice days. It also reads the goals profile.
- **My work** reads the same attempts and lists them. Its "Delete everything" action also clears other areas' records; see [data.md](data.md).
- **Studio pages** (`webui/src/app/(authenticated)/create/studio/[studio]/page.tsx`) link to the studio exercises and the common tools.
- **Think hub** (`webui/src/app/(authenticated)/think/page.tsx`) links to the think exercises.
- **Feel** (`webui/src/features/gym/feel/components/Breathing.tsx`) links to `feel-reframe`. The Feel area is documented in [../../personal/feel/README.md](../../personal/feel/README.md).
- **Create hub** (`webui/src/features/gym/create/components/CreateHub.tsx`) links to the create exercises, except two that have their own screens.
- **The Edge**, a separate Mind Gym page, is documented in [../../organise/the-edge/README.md](../../organise/the-edge/README.md).
- **Whole-webui architecture**: [../../../webui/architecture.md](../../../webui/architecture.md).

## AI and external calls

The engine makes model calls only when the person presses "Get AI feedback" or "New AI task".

- **Calls**:
  - Feedback: one structured call through `runStructured` (`webui/src/features/ai/lib/structured.ts`), with the tool name `give_feedback`.
  - New task: one structured call with the tool name `give_task`.
- **What is sent for feedback**: the exercise title, the field (if the exercise uses one), the task text, the typed attempt, and the photo if the exercise accepts one. The exercise's coaching instructions are sent as the instructions to the model, and the typed values are sent as labelled sections.
- **What is sent for a new task**: the field (if used), the "What feels stuck" text (for exercises that ask it, and only when the person presses the button), the previous task, and a random seed so that tasks vary.
- **What comes back**: for feedback, four short texts (what worked, what to improve, the next step, an example). For a task, one text.
- **On failure**: the server returns the message "The AI request failed. Check your model in Settings > AI, then try again." when the model request fails. The screen shows that message in a role "alert" area and keeps the typed text. If the model cannot be set up at all, the action returns that error's message.
- **Save only** never calls a model.

**eu-compliance-review applies.** Personal text and, when chosen, photos are sent to the person's configured AI model. Feel exercises are marked private, and the screen says so before sending. The typed drafts stay in the browser's local storage. Retention of saved attempts is described in [data.md](data.md). A full eu-compliance review was not run for this document.

## Open questions

- The server action's internal calls to the model were read but not run. No real model response was checked.
- The failure message for a missing model key was not traced further than the wrapper in `coachAction`.
