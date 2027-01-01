# Foresight Trainer: architecture

## Parts

Pages and routes
- `webui/src/app/(authenticated)/think/foresight-trainer/page.tsx`: server route. Sets the page title and wraps the client page in the shared session component (tool id `practice.foresight-trainer`, label "scenario", with the session picker and "open only session").
- `webui/src/features/practice/foresight-trainer/components/pages/ForesightTrainerPage.tsx`: the client page. Holds the form, the open scenario, the progress list, and calls the actions. Marks each reply with its scene so a late reply for an old scene is dropped.

Components (under `webui/src/features/practice/foresight-trainer/components/`)
- `SetupForm.tsx`: the start form, with three example situations and the options panel.
- `results/ForesightBoard.tsx`: the scene, the option cards, the draft fields, the "Check my thinking first" and "Commit decision" buttons, the story so far.
- `results/ForesightFeedbackPanel.tsx`: the coach feedback (scores, points, "Go deeper", and the helpful or not helpful rating).
- `results/RealityCheck.tsx`: the consequences after a commit, with the ticks.
- `results/ForesightReport.tsx`: the final report and its retry.
- `results/SceneRail.tsx`: the row of scene numbers.
- `ForesightProgress.tsx`: the finished-scenario list, average score, and "seen coming" share.

Server actions (`webui/src/features/practice/foresight-trainer/actions/index.ts`, file marked "use server")
- `startForesightAction`: one model call for the resolved settings, the blueprint, the opening scene, and the options.
- `reviewDraftAction`: one model call for the coach's review of a draft. Nothing is recorded.
- `decideAction`: one model call that reviews the committed choice, writes the consequences, and writes the next scene (or ends the scenario).
- `reportAction`: one model call for the final report. Separate so a failed report keeps the feedback and can be retried.

Shared libraries (under `webui/src/features/practice/foresight-trainer/lib/`)
- `generate.ts`: server-only wrapper. Gets the signed-in user's model (tier light for the opening, default tier for the others) and makes one structured call.
- `schemas.ts`: the output shapes. Reasoning fields come before the scores (`REVIEW_ORDER_RULE`, `DECISION_ORDER_RULE`).
- `prompts.ts`: the instructions for each call.
- `options.ts`: the choice lists for role, skill, setting, difficulty, stakes, and length, with "Random" as the first choice.
- `session.ts`: pure helpers. Checks a draft is ready, builds the chat text for scenes and decisions, and builds the Markdown transcript and report.
- `forecast.ts`: pure helpers. Ticks and tallies of "seen coming", and the hit rate across finished scenarios. Not sent to the model.
- `progress.ts`: pure helper that turns the report's scores into one overall figure (`overallOf`).

Types: `webui/src/features/practice/foresight-trainer/types/index.ts` holds the zod schemas for the scenario, the options, the scores, the decision record, the session, and the progress entry.

Shared infrastructure used (not owned by this app)
- `webui/src/features/ai/lib/structured.ts` (`runStructured`) and `webui/src/features/ai/lib/llm.ts` (`getLlmForCurrentUser`).
- `webui/src/features/learning/explainer/hooks/usePersistedForm.ts` (form), `usePersistedState.ts` (session and progress).
- `webui/src/features/sessions/components/tool-sessions.tsx` (session list).

## Server and browser split

- The browser holds the open scenario (session), the draft, and the progress list. The server keeps no scenario state between calls. Each action receives the whole scenario it needs (blueprint, scene, options, history) and returns the new state.
- The model is called only on the server (`generate.ts` imports `server-only`).
- The "seen coming" ticks and hit rate are calculated in the browser and are never sent to the model.
- Random choices for the scene count are made on the server (`sceneCount`).

## Request paths

Start a scenario:

```
Browser: Start scenario
  → startForesightAction (server)
    → validate form (zod)
    → generate scenario ID, pick scene count (3 to 6 when Random)
    → one model call (light tier, temperature 0.9)
    → keep the user's own choices for role, skill, setting, difficulty, stakes; use the model's pick only for Random
    → return scenario, opening scene, options
  → Browser: shows the scene board
```

Check my thinking first (review):

```
Browser: Check my thinking first
  → reviewDraftAction (server)
    → resolve the choice (option or own option)
    → one model call (temperature 0.6), the story does not move
    → return coach review with five scores
  → Browser: shows the feedback panel; the review is tagged with its scene
```

Commit decision:

```
Browser: Commit decision (tap again to confirm)
  → decideAction (server)
    → resolve the choice; final scene flag from scene number and scene count
    → one model call (temperature 0.6): review, consequences, next scene or end
    → build the decision record (scores, overall, pattern, key blind spot)
  → Browser: shows feedback and Reality check; next scene or "Write my report"
```

Write my report:

```
Browser: Write my report (after the last commit)
  → reportAction (server)
    → one model call (temperature 0.4) over the decisions
    → return progress report
  → Browser: shows the report and adds the finished scenario to the progress list
```

## Connections to other apps

- The practice tool list (`webui/src/features/practice/lib/foresight-trainer-tools.ts`) links to this route.
- The Think hub (`webui/src/app/(authenticated)/think/page.tsx`) links to this route.
- "Practise this" in the progress list and report starts a new scenario with the weak spot as custom instructions (the page code, not another app).
- No other app's data is read.

## AI and external calls

What runs on the server
- Start: one model call, light tier, for the scenario blueprint, the opening scene, and options.
- Review: one model call per "Check my thinking first".
- Commit: one model call per committed decision.
- Report: one model call after the last scene; a separate retry if it fails.
- Each call uses the signed-in user's AI settings through `getLlmForCurrentUser`.

What user data is sent
- The role, skill, setting, difficulty, stakes, length, the "Your situation" text, and "Custom instructions" are sent at start.
- The blueprint, scene text, options, the learner's own choice, reasoning, and forecast are sent for review and commit.
- The decision history is sent for each later call and for the report.

What comes back
- Opening scene, options, a custom option prompt, and the resolved settings.
- Coach review: strengths, blind spots, thinking pattern, one lesson, bias alert, growth edge, coaching question, and five scores (foresight, empathy, creativity, risk awareness, reasoning quality, each 0 to 10).
- Commit: the review plus immediate and delayed effects, the hidden reveal, a new complication, the next scene or nulls on the final scene.
- Report: overall growth, recommended focus, critical blind spot, best moment, dominant pattern, underused strengths, score trend, archetype, and skill assessment.

What the person sees on failure
- Review or commit failure: the error text in a box with role "alert" (for example "The coach did not write the next scene. Commit again; your choice and reasoning are kept."). The draft is kept.
- Report failure: the report area shows an error and a "Write my report" button to retry. The feedback stays.
- Start failure: the error is shown under the set-up form; the form values are kept.
- "Stop waiting" stops the wait for a review or commit; the draft is kept.

eu-compliance-review applies: the learner's situation text and decisions go to an AI model. The set-up note reads "What you type here and during play is sent to the AI model, so leave out personal or confidential details."
