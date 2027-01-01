# Say It Straight: architecture

## Parts

- Route page: `webui/src/app/(authenticated)/communicate/clarity-trainer/page.tsx`. It sets the page title, sets the metadata title "Say It Straight | Practice", and wraps the page in the shared tool-session wrapper with the tool id `practice.clarity-trainer` and the picker option.
- Tool-session wrapper: `webui/src/features/sessions/components/tool-sessions.tsx`. It lets the person keep several named sessions of this tool. Form, round and progress are stored in the active session.
- Page component: `webui/src/features/practice/clarity-trainer/components/pages/ClarityTrainerPage.tsx`. It holds the setup form, the round, the request state, and the confirm dialogs.
- Result components: `components/results/ClarityTrainerResult.tsx` and `components/results/CoachReport.tsx` show the coach report for an attempt.
- Progress component: `components/ClarityProgress.tsx` shows the progress list.
- Sample screen: `components/ClaritySample.tsx` is shown before a scenario exists.
- Timer: `components/SpeakingTimer.tsx` is present in the folder; the page code read did not render it.
- Server actions: `features/practice/clarity-trainer/actions/index.ts`. Four actions: generate a scenario, evaluate a reply, rewrite a reply, and write a gold-standard example. They validate input with zod schemas and return a result object.
- Model steps: `features/practice/clarity-trainer/lib/generate.ts` (server only). Each step is one forced tool call through `runStructured`.
- Output schemas: `features/practice/clarity-trainer/lib/schemas.ts`. Fields with reasoning and text come before counts, scores and labels, so the model writes reasons first.
- Pure logic: `lib/progress.ts` (history and overall stats), `lib/compare.ts`, `lib/cuts.ts` and `lib/words.ts` (filler-word and cut logic), `lib/options.ts` (choice lists). Each has a `.test.ts` file beside it.
- Shared explainer hooks and shell: `features/learning/explainer/` (`ExplainerPageShell`, `DraftStatus`, `FormActions`, `usePersistedForm`, `usePersistedState`, `useToolRequest`).
- Shared communication log: `features/practice/communication/log.ts` (server only), used to write the activity-log entry.

## Server and browser split

- Browser: the form, the reply box, the progress list, the confirm dialogs, and the filler-word display. Form values, the current round and the progress list are saved through the persistence hooks. Inside the tool-session wrapper, these hooks save to the active server session; the wrapper falls back to this device's browser storage if the server cannot be reached.
- Server: the four actions, the model calls, the identity check on evaluate, and the activity-log write.

## Request path

```text
Setup form → generateScenarioAction → zod check → generateCommunicationScenario (model, forced tool call) → zod check → page stores the round
Reply box → evaluateResponseAction → validateIdentity → zod check → evaluateCommunicationResponse (model) → zod check → logDone → page adds an attempt and a progress entry
Rewrite button → rewriteResponseAction → zod check → rewriteCommunicationResponse (model) → page stores the rewrite on the last attempt
Gold standard button → goldStandardAction → zod check → generateGoldStandard (model) → page stores the example on the round
```

## Connections to other apps

- Reads no other app's data.
- Writes one activity-log entry, key prefix `practice:clarity:`, source "practice", area "craft", label "Clarity practice". The key carries a short hash of the request, not the text.
- Links out: the speaking timer component (`components/SpeakingTimer.tsx`) links to `/communicate/extempore`.

## AI and external calls

- What runs on the server: every model call. The model is reached through `getLlmForCurrentUser` (light tier for scenario and gold standard, default tier for evaluate and rewrite).
- What user data is sent to the model: the optional real situation text, the optional role text, the chosen difficulty, category, audience, channel and ideal length, the scenario the model wrote, and the person's reply text. For rewrite, the reply and the core message are sent.
- What comes back: a scenario, an evaluation (filler words, redundant phrases, core message, point-first flag, verbosity and clarity labels, two number scores, a coach report), a rewrite, or a gold-standard example. Each is checked with zod before it is used.
- On failure: a plain error message is shown in the request's error area. The person's text is kept in the box. The page says the text is sent to the AI model under the form button ("What you enter here and your answers are sent to your AI model.").
- Personal data: yes. The person may type a real situation and a role. "eu-compliance-review applies" to this app because personal text is sent to a model.
