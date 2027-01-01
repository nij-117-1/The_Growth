# Case File: architecture

## Parts

Pages and routes
- `webui/src/app/(authenticated)/think/deduction/page.tsx`: server route. Sets the page title and wraps the client page in the shared session component (tool id `practice.deduction`, label "deduction", picker on).
- `webui/src/features/practice/deduction/components/CaseFilePage.tsx`: the client page. Holds the set-up choices, the saved game, the claim panel, the scraps list, and the earlier cases list. Calls the server action and marks the session as busy while a case is written (`trackSessionWork`).

Server action (`webui/src/features/practice/deduction/actions/index.ts`, marked "use server")
- `newCaseAction`: validates the theme and level, then makes two model calls:
  1. The writer call (`runStructured`, temperature 0.9) writes the hidden story, the scraps, and the claims with their verdicts and proofs. The order rule asks for the reasoning (hidden story and "why") before the numbers (proof).
  2. The solver call (temperature 0) reads only the scraps and the claims, and gives one verdict per claim, without the key.
- Then it keeps only claims where the solver's verdict matches the writer's (`agreedClaims`, at most five). Fewer than three gives "That case did not pass the fairness check. Try again."

Pure libraries (under `webui/src/features/practice/deduction/lib/`)
- `grade.ts`: `toCase` (drops claims whose proof points to a scrap that does not exist, and turns scrap numbers into indexes), `agreedClaims`, `grade` (the outcome of one claim: clean, too far, too cautious, missing proof, extra pins), and `habit` (one line of advice from the outcomes). Constants `MIN_CLAIMS` (3) and `MAX_CLAIMS` (5).
- `sample.ts`: the hand-written sample case ("The late train"), used with no AI.
- `prompts.ts`: the writer instructions and the blind reader (solver) instructions, with the verdict rules.
- `types/index.ts`: the zod schemas for the request (`caseRequestSchema`), the writer output (`caseOutputSchema`, 6 to 16 scraps, 4 to 8 claims), and the solver output (`solverOutputSchema`), plus the verdict list (`VERDICTS`).

Shared infrastructure used (not owned by this app)
- `webui/src/features/ai/lib/llm.ts` (`getLlmForCurrentUser`) and `webui/src/features/ai/lib/structured.ts` (`runStructured`).
- `webui/src/features/learning/explainer/hooks/usePersistedState.ts` (saved game).
- `webui/src/features/sessions/components/tool-sessions.tsx` (session scope, `trackSessionWork`).

## Server and browser split

- The browser holds the whole case (scraps, claims, and the key) once it is made. The server does not store cases. Each case is written, checked, and returned in one call.
- The answer key (the verdict and proof for each claim) is in the browser. It is hidden from the learner until "Check my deduction" is pressed; the learner can see the key's pins only after checking (the page marks "Key evidence" on the scraps).
- The model is called only on the server.

## Request paths

New AI case:

```
Browser: New case (theme, level)
  → newCaseAction (server)
    → validate request (zod)
    → writer call (temperature 0.9): hidden story, 9 to 13 scraps, 7 claims (schema allows 6 to 16 scraps, 4 to 8 claims)
    → toCase: drop claims whose proof is out of range; make scrap numbers into indexes
    → solver call (temperature 0): verdict per claim, no key shown
    → agreedClaims: keep claims where the verdicts match, at most 5
    → fewer than 3 → error "That case did not pass the fairness check. Try again."
  → Browser: saves the case in the game state; shows the first claim
```

Sample case:

```
Browser: Try the sample case
  → no server call; the hand-written sample is loaded into the game state
```

Check a claim (no server call):

```
Browser: Check my deduction
  → grade(claim, pick, pins) → outcome added to the game state
  → Browser: shows the heading for the outcome and the key evidence
```

## Connections to other apps

- The Think hub (`webui/src/app/(authenticated)/think/page.tsx`) and the practice tool list (`webui/src/features/practice/lib/deduction-tools.ts`) link to this route.
- The practice pages registry (`webui/src/features/pages/data/pages.ts`) lists this route.
- No other app's data is read or written.

## AI and external calls

What runs on the server
- Each AI case: one writer call and one solver call. Both use the learner's AI settings through `getLlmForCurrentUser()` (default tier).

What user data is sent
- The theme and level. The writer call also gets a random variety seed. The solver call gets the scraps and the claims (no key, no story).
- No learner's typed text is sent. The learner's picks and pins stay in the browser.

What comes back
- Writer: the title, the hidden story (kept in the case's writer output, not shown), the scraps (source and text), the claims (claim, why, verdict, proof scrap numbers).
- Solver: one verdict and a reasoning note per claim.

What the person sees on failure
- "Choose a theme and a level." (bad request)
- "That case did not pass the fairness check. Try again." (fewer than three agreed claims)
- The error from the model step (for example, the AI settings message) in a box with role "alert".
- "Could not reach the server. Try again." (request did not reach the server)

eu-compliance-review applies in a light form: only the theme and level are sent to the model, and no personal text is sent. The case page labels the case "AI-written case." or "Sample case, written by hand. No AI used."
