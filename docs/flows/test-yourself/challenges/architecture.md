# Challenges: architecture

This file lists the parts of Challenges, how a request travels through them, and what leaves the server. For the whole web app, see `../../../webui/architecture.md`.

## Parts

- **Route page** (`webui/src/app/(authenticated)/test-yourself/challenges/page.tsx`): renders the Challenge Giver screen under the title "Challenge Giver". It does not use the session wrapper.
- **Section layout** (`webui/src/app/(authenticated)/test-yourself/layout.tsx`): sign-in check, subject scope, touch sizes. Shared.
- **Screen** (`webui/src/features/learning/challenges/components/ChallengesPage.tsx`): client component. Chooses between the form and the result, holds the two tabs, the reset confirm, and the runs that are started from the form, the result or a "harder" card.
- **Form** (`components/ChallengeForm.tsx`): the topic field with examples, the "Tune the challenges" panel (type, level, time, count, instructions).
- **Result list** (`components/ChallengeResults.tsx`): the status line, one card per challenge, the coach note card, "New challenges".
- **Answer panel** (`components/AnswerPanel.tsx`): the answer box, "Check my answer", the check result, and the step-up offer.
- **Kept tab** (`components/KeptChallenges.tsx`): the kept list with done marks, minutes spent, copy and download.
- **State hook** (`hooks/useChallengeGiver.ts`): holds the form and result, loads the draft once per skill, saves after each change, runs generation, checks answers, and toggles kept state.
- **Server actions** (`webui/src/features/learning/challenges/actions.ts`):
  - `loadChallengeDraft`: reads the saved draft for the active skill.
  - `saveChallengeDraft`: writes the draft for the active skill.
  - `giveChallenges`: makes a batch.
  - `checkChallengeAnswer`: checks one answer against the success criteria.
- **Server storage** (`lib/store.ts`, server only): reads and writes the draft under a namespace that includes the skill id. Refuses to write with no active skill.
- **Namespace** (`lib/namespace.ts`): the namespace is `challenges-` followed by the skill id.
- **Prompts and schemas** (`lib/schema.ts`): the instructions and output schema for the batch and for the check, and the order rules (reasoning fields first, the numeric estimate after).
- **Normalising** (`lib/normalise.ts`): turns a saved draft into a safe shape, with defaults for missing fields; cuts text to its limits.
- **Validation** (`lib/validate.ts`): limits (topic 200, instructions 1000, answer 6000, count 1 to 5, default 3) and the `requireText` messages.
- **Kept logic** (`lib/kept.ts`): keeps ticked challenges when a new batch is merged in; skips a new challenge whose key matches a kept one; caps minutes spent at 1440.
- **Levels** (`lib/levels.ts`): the next level up after a pass.
- **Export** (`lib/export.ts`): the Markdown for the kept list and the file name.
- **Options** (`options.ts`): the choices for type, level and time.
- **Types** (`types.ts`): the challenge, the check, the draft.

## Server and browser split

- **Browser**: the form, the answers, the ticked state, the done marks, and the minutes. Every change is sent to the server to save (after a short wait), once the draft has loaded.
- **Server**: the draft storage, the model calls for batches and checks, and the checks on input and output.
- **Why it matters**: saving starts only after a successful load, so a failed load cannot overwrite the stored draft (comment in `hooks/useChallengeGiver.ts`).

## Request path

```text
Person presses "Give challenges"
  → ChallengesPage submit (requires a topic; not when a run is already pending)
  → useChallengeGiver.give(values)
  → giveChallenges (server action)
      → getCurrentIdentity (signed-in person)
      → checks type, level and time are allowed values
      → requireText for topic and instructions; clampCount for the count
      → getLlmForCurrentUser() (complex tier by default)
      → runStructured: one forced tool call "give_challenges", at temperature 0.6, with a random variation seed
      → zod check; one retry on failure
      → toChallengeResult (normalises the output)
  → the result is merged with kept challenges (mergeKept)
  → the draft is saved (saveChallengeDraft) after a short wait
```

```text
Person presses "Check my answer"
  → AnswerPanel submit (the answer must not be empty)
  → useChallengeGiver.checkAnswer
  → checkChallengeAnswer (server action)
      → getCurrentIdentity
      → zod check of topic, prompt, success criteria, answer
      → getLlmForCurrentUser() (complex tier by default)
      → runStructured: one forced tool call for the check, with the criteria
      → returns criteria met or not, passed, summary, next step
  → the challenge stores the feedback; it is kept; it is marked done when passed
```

```text
Person presses "New batch at [level]" after a pass
  → the run starts with the next level as an override
  → the form shows that level
  → giveChallenges runs as above
```

## Connections to other apps

- **Learn** (`/learn`): the page where the active skill is chosen. Without it, nothing is saved.
- **Master subject scope**: the draft is separate for each skill. Switching skills in the test-yourself layout remounts the page (`layout.tsx`).
- **Theoretical Questions, Performance Grader, MCQ Generator**: separate apps with their own storage. No data is shared.

## AI and external calls

- **What runs on the server**: batch generation and answer checks, both with the person's model (complex tier by default).
- **What user data is sent**:
  - For a batch: a random variation seed, the topic, the challenge type, the level, the time limit, the count, and the custom instructions (or "None").
  - For a check: the topic, the challenge task, the success criteria (or a default line), and the person's answer (up to 6000 characters).
- **What comes back**:
  - For a batch: a coach note and up to five challenges, each with a title, a task (2 to 4 sentences), 2 to 4 success criteria, 2 to 3 hints, and an estimated time.
  - For a check: one line per criterion (met or not, with a comment), a passed flag, a summary and a next step.
- **What the person sees on failure**:
  - Any error: the message in a red alert next to the button that started the run ("Give challenges", "New challenges" or "New batch at …"), or beside the answer box for a check. The typed text is kept.
  - Request did not reach the server: "The request did not reach the server. Check your connection and try again."
  - No model profile or rate limit: the messages described in README, Access.
- **On-screen notes**: "AI-generated. Your topic, challenge type, level, time, and instructions are sent to an AI model." (form) and "Your answer is saved and sent to an AI model when you check it." (answer box).
- **eu-compliance-review applies**: topic, instructions and answers are sent to an AI model and saved in the person's skill draft.
