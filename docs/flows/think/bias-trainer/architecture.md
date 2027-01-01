# Bias Trainer: architecture

## The parts

- **Route page** (`webui/src/app/(authenticated)/think/bias/page.tsx`): a server page. Reads the signed-in username and the master subject scope, loads the saved rounds, and renders the app. Shows a "← Think" back link to `/think`.
- **BiasInoculatorPage** (`webui/src/features/practice/bias-inoculator/components/pages/BiasInoculatorPage.tsx`): a client component. Holds the set-up form, the open round, the stage, the save state, and the review state.
- **RevealedRound** (`features/practice/bias-inoculator/components/results/BiasInoculatorResult.tsx`): the revealed round: the bias name, the situation, the answer, the trap, the rational path, the tip, the verdict buttons, and the Copy and Download controls.
- **Chip** (same file): the choice buttons for bias, sureness, and guess.
- **BiasRecord** (`features/practice/bias-inoculator/components/results/BiasRecord.tsx`): the personal record. Shows the tally per bias, the past rounds (in a disclosure), and the two-tap delete.
- **Written examples** (`features/practice/bias-inoculator/lib/examples.ts`): fixed scenarios, one per bias, with no model call.
- **Generate action** (`features/practice/bias-inoculator/actions/generate.ts`): server action that writes a scenario with the model.
- **Record actions** (`features/practice/bias-inoculator/actions/record.ts`): server actions that save or delete one round, with the owner and scope from the server.
- **Record store** (`features/practice/bias-inoculator/lib/store.ts`): server-only reads and writes of the record file.
- **Record rules** (`features/practice/bias-inoculator/lib/record.ts`): the round schema, the labels, the tally, the suggestion, the scope rule, and the cap. Pure code, used by the browser and the server.
- **Types** (`features/practice/bias-inoculator/types/index.ts`): the form, draft, request, and response shapes.
- **Output schema** (`features/practice/bias-inoculator/lib/schema.ts`): the fields the model must return.
- **Shared form, state, and status hooks** (`features/learning/explainer/hooks/`, `components/DraftStatus.tsx`, `components/fields.tsx`, `ResultActions.tsx`): draft saving, request handling, and the shared controls.
- **Shared markdown and voice input** (`components/ui/markdown-content`, `features/voice`): show the scenario text and offer voice input on the answer box.
- **Master subject scope** (`features/master-subject/lib/context.ts`, `lib/scope.ts`): decides which subject's rounds are visible.

## Server and browser split

- The server writes the scenario. The model runs only on the server, with the person's own AI settings.
- The browser receives the whole scenario in one response: the situation, the trap, the analysis, the tip, and the bias. The page shows only the situation until the person locks in or reveals. The browser holds the rest before the reveal. This is a display choice, not a separate delivery.
- The gut answer, sureness, the guess, and the verdict are typed or chosen in the browser. They are saved by the server actions.
- The server chooses the bias when "Surprise me" is used, and the browser is told only the bias in the response. The page marks the round as hidden.
- The server checks every saved round against the round schema and the answer limit. A round that fails is refused with a message, and nothing is written.
- The record is read on the server when the page loads. The browser keeps its own copy of the rounds and updates it from each save response.

## Request path

```
Give me a scenario
  → form check (field of interest is required)
  → generateBiasScenarioAction (server)
      → if "Surprise me": picks a bias on the server
      → model call (light tier, temperature 0.7) with the field and the bias
      → checks the response against the scenario schema
      → returns the bias, situation, trap, analysis, and tip
  → browser opens the round (hidden when "Surprise me")

Lock in and reveal
  → requires a gut answer (else the error "Write your answer first, even a few words." shows)
  → browser stores the answer, sureness, and guess (guess only when hidden)
  → saveBiasRoundAction (server)
      → validates the round against the schema
      → validateIdentity() gets the owner; getMasterSubjectScope() gets the subject
      → writes the round into the record file, tagged with the subject
      → returns the rounds visible to this subject
  → browser updates the record

"Yes, it got me" / "No, I saw through it"
  → same save path, with the verdict added

Delete (second tap)
  → deleteBiasRoundAction (server) → removes the round for this subject → returns the rest
```

## Connections to other apps

- **Think hub**: links to this app from the "Reason it out" group.
- **Shared result controls**: Copy and Download come from the shared result actions component, used by other apps.
- **Master subject**: rounds are tagged with the active master subject and shown only for that subject. Rounds without a subject belong to the person's first subject when they create one (see `data.md`).
- **Think drills**: this app does not write to the Think progress or the practice log.

## AI and external calls

- **Generate a scenario** (`generateBiasScenarioAction`): sent to the model: the person's field of interest (free text, up to 200 characters), the chosen bias (or the bias picked on the server for "Surprise me"), and the fixed text "New session." in place of previous scenarios. Uses the light tier with temperature 0.7. Returns: the situation, the intuitive trap, the rational analysis, and the real-world tip.
- **Not sent to the model**: the gut answer, sureness, guess, verdicts, and the record. The page says so: "Your answers are saved to your account and are not sent to the model."
- **Written examples**: no model call, and nothing is sent. The page says: "Written examples send nothing."
- **What the person sees on failure**: the message from the action, shown in an alert. "Play a written example instead" is offered as the next step.
- **eu-compliance-review applies**: the person's field of interest is sent to the AI model. The page says: "AI scenarios send your field of interest and the chosen bias to the AI model, and can be wrong."
