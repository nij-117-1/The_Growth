# Idea Gym: architecture

Idea Gym is one client-side game screen with a small server part. The game rules, the timer, and the list run in the browser. The server checks the person, reads and writes saved rounds, asks the AI model for a new question or for feedback, and records progress.

## The parts

- **Route page** (`webui/src/app/(authenticated)/create/idea-gym/page.tsx`): a server page. It checks the sign-in, reads the person's recent saved attempts, turns the Idea Gym ones into round summaries (the last five), and passes them to the screen. It reads attempts with a fallback, so a failed read shows the history error and the game still works.
- **Game screen** (`webui/src/features/gym/create/components/IdeaGym.tsx`): a client component. It holds the three steps (setup, list, pick), the timer, the draft, and the AI and save controls.
- **Round rules** (`webui/src/features/gym/create/lib/ideas.ts`): pure rules. It reads the stored draft safely, adds ideas (newest first, no blanks, no repeats ignoring case), formats the saved text, and formats the timer as m:ss. Limits: 100 ideas, 200 characters per idea, timer choices of 1, 3 and 5 minutes, and "No timer" (stored as 0).
- **Round history** (`webui/src/features/gym/create/lib/history.ts`): pure. Turns saved attempts into the summary the history panel shows. It reads the "Best idea:" line and the "All ideas (N):" line of the saved text, and falls back to counting list lines when the count line was cut.
- **History panel** (`webui/src/features/gym/create/components/RoundHistory.tsx`): shows the summaries and the "Use this question again" buttons.
- **Save panel** (`webui/src/features/gym/create/components/SavePanel.tsx`): "Get AI feedback", "Save only", the progress and error lines, the AI feedback block, and the "See saved work" link.
- **Save hook** (`webui/src/features/gym/create/components/useSaveAttempt.ts`): calls the shared save actions, remembers the saved id so a second save updates the same record, and holds the result.
- **Idea Gym actions** (`webui/src/features/gym/create/actions.ts`): `newQuestionAction` (AI question), `noteCreateSaveAction` (progress record after a save), and the try-list actions shared with Creative Exercises.
- **Shared save actions** (`webui/src/features/gym/actions.ts`): `saveAttemptAction` (save only) and `coachAction` (save with AI feedback). These check the sign-in, check the exercise exists, run the AI call for feedback, and write the saved record.
- **Shared store** (`webui/src/features/gym/lib/store.ts`): the per-person attempts store.
- **Shared header and states**: `ScreenHeader.tsx` and the common feature page and states components.

## Server and browser split

- **Browser:** the question box, the step changes, the timer, the list, the pick, and the draft. The draft is kept in the browser's local storage (see [data.md](data.md)) so a page reload does not lose a round in progress.
- **Server:** who the person is, the saved rounds, the AI question, the AI feedback, and the progress record.

Why it matters: a draft that exists only in the browser is not shared across devices, and it is lost if the browser storage is cleared. A saved round is on the server and is not lost that way.

## Request paths

```
Open the page
  → page (server) → validates sign-in → reads recent attempts
  → summarises Idea Gym rounds → screen (browser) shows setup with history
New question with AI
  → screen → newQuestionAction (server) → validates sign-in
  → AI structured call (one question) → returns the question → screen fills the box
Save only
  → screen → saveAttemptAction (server) → validates sign-in
  → writes the attempt → records activity → screen → noteCreateSaveAction
  → records the progress result (ideas count, kinds count) → screen refreshes the page
Get AI feedback
  → screen → coachAction (server) → validates sign-in
  → AI structured call (feedback) → writes the attempt with feedback
  → records the activity → screen → noteCreateSaveAction → refresh
Add to Try it this week
  → screen → addTryAction (server) → writes the try list → refreshes /create
```

## Connections to other apps

- **Creative Exercises** (`/create`): the entry point, and the home of the "Try it this week" list this app writes to.
- **Shared exercise page** (`/gym/x/create-idea-gym`): "See all saved work" and "See saved work" link here. Its content is in [the shared gym doc](../../shared/gym-exercises/README.md).
- **Progress** (`/gym/progress`): the progress result from a save (ideas count and kinds count) is kept in the progress store.
- **Activity log**: each save adds an entry (see [activity-log](../../personal/activity-log/README.md)).
- **AI model settings**: the AI calls use the person's own model profile. Set in Settings > AI.

## AI and external calls

**What runs on the server**

- `newQuestionAction`: sends the current question (up to 2000 characters) and a random "variety seed" to the AI model, with instructions to write one open question, in one sentence, that many ideas could answer. Expects one field, `question`. Temperature 0.9. Returns the question or an error.
- `coachAction` (for "Get AI feedback"): sends the exercise title, the field (empty here), the question, and the round text (ideas, chosen idea, and the improved text) to the AI model. Expects four fields: a strength, an improvement, a next step, and an optional example. Temperature 0.4.

**What user data is sent**

- The question, the round text (ideas and the improved idea), and the exercise's coaching instruction. The AI model sees the text and no account details beyond what the call needs.
- Nothing is sent for "Save only" or for the try list.

**What comes back**

- A single question string (trimmed).
- Feedback with four short text fields. Empty fields are not shown.

**What the person sees on failure**

- Question: a message from the server, or "Could not write a question. Your current question is kept." The retry button repeats the request. The question is not changed.
- Feedback: the message from the server, and the round is kept on screen. Nothing is saved.
- If no model profile is set: "Add a model profile in Settings > AI, or ask an admin to configure a shared key."

**Labels**

- The AI feedback block is headed "AI feedback" with the note "can be wrong".
- The setup screen says "“New question with AI” sends your current question to your AI model." and the save panel says "“Get AI feedback” sends your task and ideas to your AI model."

`eu-compliance-review` applies: the round text, which can contain personal content, is stored and sent to the AI model when the person asks for feedback or a new question.
