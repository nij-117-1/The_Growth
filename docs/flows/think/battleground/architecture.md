# Battleground Simulator: architecture

## Parts

Pages and routes
- `webui/src/app/(authenticated)/think/battleground/page.tsx`: server route. Sets the page title and wraps the client page in the shared session component (tool id `practice.battleground`, label "battleground", session picker on, open only session).
- `webui/src/features/practice/battleground/components/pages/BattlegroundPage.tsx`: the client page. Holds the form, the battle session, the archive (record), the two-tap state, and calls the server actions.

Components (under `webui/src/features/practice/battleground/components/`)
- `BattlegroundLobby.tsx`: the set-up form (battleground, difficulty, callsign, expertise, combat style, background, include or avoid) and the side panel.
- `results/BattlegroundBoard.tsx`: the front line (health bars, score by round), the intelligence, the challenge, the move box, and the commit button.
- `results/RoundVerdict.tsx`: the verdict for one round (score, how it compared with the learner's own view, "What happened next").
- `results/BattleOutcome.tsx`: the outcome heading and the after-action review.
- `BattlegroundHistory.tsx`: the record list and "Clear history".
- `TwoTapButton.tsx`: a button that needs a second tap, used for "End battle" and "Clear history".

Hooks
- `hooks/useTwoTap.ts`: the two-tap state used when replacing a battle.

Server actions (`webui/src/features/practice/battleground/actions/index.ts`, marked "use server")
- `setupBattleAction`: one model call for the settings, the user's profile, the opponent, and the scenario.
- `openingChallengeAction`: one model call for the first challenge.
- `resolveRoundAction`: one model call that judges the move, picks the opponent's next tactic, and writes the next challenge.
- `debriefAction`: one model call that writes the after-action review as Markdown.
- Each action returns a result object with `ok` and `data` or `error`, so the readable messages reach the page.

Server-only generation (`webui/src/features/practice/battleground/lib/generate.ts`)
- Imports `server-only`. Each function makes one forced tool call through `runStructured`, with the user's model from `getLlmForCurrentUser`. Field order is set by the order rules, so reasoning comes before the numbers.

Shared libraries (under `webui/src/features/practice/battleground/lib/`)
- `prompts.ts`: the instructions (setup, opening, round, debrief).
- `schemas.ts`: the output shapes.
- `options.ts`: the choice lists (difficulty, battleground domain, expertise, combat style), with Random first.
- `report.ts`: turns the debrief into Markdown.
- `archive.ts`: adds a finished battle to the record (`archiveEntry`), up to `MAX_ARCHIVE`.
- `progress.ts`: picks the drill from the latest review (`latestDrill`, `drillFromDebrief`).

Types: `webui/src/features/practice/battleground/types/index.ts` holds the zod schemas for the form, the context, the challenge, the tactics list, the health values, the round, and the debrief request.

Shared infrastructure used (not owned by this app)
- `webui/src/features/ai/lib/structured.ts` and `webui/src/features/ai/lib/llm.ts`.
- `webui/src/features/learning/explainer/hooks/usePersistedForm.ts` and `usePersistedState.ts`.
- `webui/src/features/sessions/components/tool-sessions.tsx`.
- `webui/src/features/voice` (the "listen" button on round feedback, `ListenButton`).

## Server and browser split

- The server keeps no battle state. `generate.ts` says "Game state stays in the browser, so nothing is stored on the server." Each call receives the context, the current challenge, the health values, and the opponent's learning log, and returns the new values.
- The browser adds the health changes from each verdict, decides when the battle ends, and writes the archive entry.
- The model is called only on the server.

## Request paths

Set up a battle:

```
Browser: Enter the battleground
  → setupBattleAction (server)
    → validate form (zod); "Random" is allowed for each setting
    → one model call (temperature 0.7): settings used, profile, opponent, scenario, starting health
    → return setup result
  → Browser: openingChallengeAction (server), one model call: first challenge
  → Browser: shows the battle board
```

Commit a move:

```
Browser: Commit this move
  → resolveRoundAction (server)
    → validate request (move 1 to 4000 characters, health, context, current challenge)
    → one model call (temperature 0.4): evaluation (score 0 to 1, feedback, narrative, health changes, termination) and next challenge with tactic
  → Browser: applies health changes; adds a round; if the battle is over, writes the archive entry
```

Review my decisions:

```
Browser: Review my decisions
  → debriefAction (server): mission, outcome, and the rounds (at least one round, at most 30)
    → one model call (temperature 0.4): after-action review
    → return Markdown text
  → Browser: shows the review under the outcome; the drill is picked from it
```

## Connections to other apps

- The practice tool list (`webui/src/features/practice/lib/battleground-tools.ts`) and the practice pages registry (`webui/src/features/pages/data/pages.ts`) link to this route.
- The round feedback "listen" button uses the shared voice feature (`webui/src/features/voice`). It reads the feedback aloud; it does not send data to another app.

## AI and external calls

What runs on the server
- Setup: one model call (light or default tier, see `generate.ts`).
- Opening challenge: one model call.
- Each round: one model call.
- Review: one model call.
- Each uses the signed-in user's AI settings.

What user data is sent
- Setup: callsign, expertise, combat style, background, include-or-avoid text, battleground choice, and difficulty.
- Opening and rounds: the context, the current challenge, the learner's move (up to 4000 characters), health values, and the opponent's learning log.
- Review: the mission, the outcome, and each round's tactic, move, score, and feedback.

What comes back
- Setup: settings used, the learner's profile, opponent strategy and first impression, the mission objective, rules of engagement, and starting health (0 to 100 each).
- Opening: the first challenge (tactic, briefing, challenge, question, constraints, intel) and a learning log.
- Round: an evaluation (score 0 to 1, feedback, narrative, battlefield shift, health changes, whether the battle ends and why, a stronger move) and the next challenge.
- Review: Markdown text.

What the person sees on failure
- Setup failure: "The battle could not be set up. Your settings are kept, so try again."
- Opening failure: "The opponent could not prepare the first challenge. Try again." The battle board shows a retry button and the message "The first challenge has not been prepared yet. Your setup is saved."
- Round failure: "The opponent could not answer this move. Your move is kept, so try again."
- Review failure: "The review could not be written. Your battle is kept, so try again."
- Validation failure: the first zod message, for example "Write your move first".

eu-compliance-review applies: the learner's background, move text, and settings go to an AI model. The lobby note reads "Your settings and moves are sent to your AI model. The battle is AI-generated fiction."
