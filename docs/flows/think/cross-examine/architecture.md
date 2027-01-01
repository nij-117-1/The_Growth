# Cross-Examine: architecture

## Parts

Pages and routes
- `webui/src/app/(authenticated)/think/cross-examine/page.tsx`: server route. Sets the page title and wraps the client page in the shared session component (tool id `practice.cross-examine`, label "interview", picker on).
- `webui/src/features/practice/cross-examine/components/CrossExaminePage.tsx`: the client page. Holds the "Mode" choice and shows one mode at a time (the other is hidden, so its state is kept).

Components (under `webui/src/features/practice/cross-examine/components/`)
- `FindLiar.tsx`: the Find the liar mode. Case set-up, witness panels with question boxes, the accusation tray (liar, sentence, evidence, "How sure are you?", "Accuse"), the reveal, and "Next case".
- `BeLiar.tsx`: the Be the liar mode. The secret, the evidence the learner knows about, the cover story box, the interrogation (up to six questions, 90 seconds each), and the judge's verdict.
- `shared.tsx`: the choice groups and the case set-up row ("Setting", "Level", "New case"), shared by both modes.

Server actions (`webui/src/features/practice/cross-examine/actions/`, marked "use server")
- `index.ts`: `newInterviewAction` (writes a case for Find the liar and returns it sealed with the answer key), `askWitnessAction` (a witness answers a question), `accuseAction` (checks the learner's accusation against the sealed key and returns the reveal).
- `liar.ts`: `newCoverAction` (writes the Be the liar case and returns it sealed), `interrogateAction` (the interrogator's next question), `judgeAction` (the judge's verdict).
- Each returns an `ActionResult` with a readable message on failure (`safeAction`).

Model calls (`webui/src/features/practice/cross-examine/lib/model.ts`)
- `draftCase`: one writer call that drafts a case and its answer key (temperature 0.9 for the writer). `writeCase` runs three drafts in parallel for up to two rounds, and keeps the first draft that a second reader (the solver, temperature 0) solves to the same answer key (`solverAgrees`). If none passes, it throws "No case passed the fairness check. Try again."
- `askWitness`: one call for a witness's answer (temperature 0.3), given the witness's account and the questions so far.
- `writeCover`: one call for the Be the liar case (the learner's secret and the evidence they can see).
- `nextQuestion`: one call for the interrogator's next question (temperature 0.7).
- `judgeAccount`: one call for the verdict (temperature 0).

Pure libraries (under `webui/src/features/practice/cross-examine/lib/`)
- `case.ts`: turns a draft into the secret case (checks the liar and mistaken witness are different and the indexes exist), builds the public case (without the key), shuffles the case, checks the solver's answer, and marks an accusation (`mark`: cracked, liar-only, accused-mistaken, or accused-honest).
- `liar.ts`: the judge's rule for Be the liar (`judge`: caught if an admission or a clash, stonewalled after three dodges, otherwise believed) and the dodge check (`isDodge`).
- `score.ts`: text for a finished Find the liar case (`findResultText`, for example "cracked, fairly sure") and the count of cracked cases.
- `tray.ts`: the accusation tray's state.
- `prompts.ts`: the instructions for the writer, witness, interrogator, and judge.

Encryption
- The answer key and the private witness accounts are sealed with `encryptSecret` and opened with `decryptSecret` (`webui/src/features/ai/lib/crypto.ts`). The key for this comes from the environment variable `AI_ENCRYPTION_KEY` (its value is not recorded here). A sealed value that cannot be opened gives "This case can no longer be opened. Start a new one."

Types: `webui/src/features/practice/cross-examine/types/index.ts` holds the zod schemas for the case request, the drafts, the public and secret cases, the exchanges, the picks, the replies, and the verdicts.

Shared infrastructure used (not owned by this app)
- `webui/src/features/ai/lib/structured.ts`, `webui/src/features/ai/lib/llm.ts`.
- `webui/src/features/identity/lib/auth-guard.ts` (`validateIdentity`), used only by `accuseAction`.
- `webui/src/features/learning/explainer/hooks/usePersistedState.ts` (saved mode and games).
- `webui/src/features/sessions/components/tool-sessions.tsx`.

## Server and browser split

- The browser holds the public case (title, incident, the shown evidence, the witness names and roles), the questions and answers, the learner's picks, and the sealed case (an encrypted value).
- The answer key is never sent in clear text to the browser. The server opens the sealed value only when it needs it: to answer a question, judge a story, or check an accusation.
- The witness's account and the interrogator's secret go to the model on each call; the secret is not stored on the server in clear text.
- The model is called only on the server.

## Request paths

Find the liar, new case:

```
Browser: New case (setting, level)
  → newInterviewAction (server)
    → validate request
    → writeCase: three drafts in parallel, the solver checks each; first passing draft kept (up to two rounds)
    → seal the secret case (encrypted); build the public case
  → Browser: shows the public case and stores the sealed value with the public case
```

Find the liar, ask a witness:

```
Browser: Ask (witness, question)
  → askWitnessAction (server): checks the question length, opens the sealed case
    → askWitness: one model call (temperature 0.3) with that witness's account and the questions so far
  → Browser: shows the answer in that witness's panel; the question count goes down
```

Find the liar, accuse:

```
Browser: Accuse (liar, sentence, evidence, how sure)
  → accuseAction (server): validateIdentity(); checks the pick; opens the sealed key
  → returns the reveal (truth, key, mistaken witness, the lie, the mistake, the cracking question)
  → Browser: shows the outcome and the reveal; the result text is saved to the session's record
```

Be the liar:

```
Browser: New case → newCoverAction (server): writeCover (one model call); sealed secret; public evidence
Browser: Start questioning / Answer → interrogateAction (server): nextQuestion (one model call, temperature 0.7)
Browser: Answer (each reply, with the story and replies so far) → interrogateAction for the next question
Browser: after the last answer, the page calls the judge on its own (status "Checking your story.") → judgeAction (server): judgeAccount (one model call, temperature 0)
  → Browser: shows the verdict (Caught, Not believed, or Believed) and the reveal
```

## Connections to other apps

- The practice tool list (`webui/src/features/practice/lib/cross-examine-tools.ts`) and the pages registry (`webui/src/features/pages/data/pages.ts`) link to this route.
- No other app's data is read.

## AI and external calls

What runs on the server
- Find the liar: writer (up to 3 drafts in parallel, up to 2 rounds), solver (one per draft), witness (one per question).
- Be the liar: writer (one), interrogator (one per question), judge (one per verdict).
- Each uses the learner's AI settings. Witness and interrogator calls use the light tier (`getLlmForCurrentUser({ tier: "light" })`), the writer and judge use the default tier.

What user data is sent
- Setting and level (the case request).
- The learner's questions (Find the liar) or cover story and answers (Be the liar), up to 800 characters for a story and 300 characters for a question.
- For Be the liar, the learner's secret and evidence go to the model in the case writer call and the judge call.

What comes back
- Case drafts: truth, title, incident, evidence list (4 to 7 items), three witnesses (each with name, role, statements, and account), the liar, the false sentence, the breaking evidence, the mistaken witness, and explanations.
- Answers from witnesses (text, up to 800 characters), the interrogator's question, and the judge's verdict (caught, stonewalled, or believed).

What the person sees on failure
- "Could not reach the server. Try again." (request failed).
- "No case passed the fairness check. Try again." (no draft passed the solver).
- "Choose a setting and a level." (bad request).
- "Ask a shorter question, or start a new case." (question too long).
- "This case can no longer be opened. Start a new one." (sealed value cannot be opened).
- "Write a shorter story or answer." (story or reply too long).
- "Choose a witness, a sentence and a piece of evidence." (incomplete accusation).
- The waiting text names the step ("The interrogator is thinking.", "Checking your story.", "Opening the file.").

eu-compliance-review applies: the learner's story and questions are personal text sent to an AI model, and the case is kept in encrypted form in the browser. The page says "What you type is sent to the model, so invent your details." in Be the liar, and "An AI judges this and can be wrong."
