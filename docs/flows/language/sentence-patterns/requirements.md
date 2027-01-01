# Sentence Patterns: requirements

Status meanings: **Built**, **Partial**, **Not built**, **Unknown** (checked by reading only).

## Functional

- **SENTENCE-PATTERNS-FR-01**: Gives one sentence pattern for the learner's topic, or a common one when no topic is typed.
  - Status: Built.
  - Acceptance: an empty topic asks for "Choose a useful everyday pattern"; a topic such as "ask for the bill" returns a pattern for it.
  - Source: `patterns/actions/pattern.ts`, `patterns/lib/schema.ts`.
- **SENTENCE-PATTERNS-FR-02**: Offers five one-tap starter topics that run at once.
  - Status: Built.
  - Acceptance: tapping "Ask for the bill" fills the topic box and shows the pattern without pressing "Show pattern".
  - Source: `patterns/lib/starters.ts`, `patterns/components/PatternPage.tsx` (`startWith`).
- **SENTENCE-PATTERNS-FR-03**: Shows the pattern, its meaning, an explanation and three examples.
  - Status: Built.
  - Acceptance: the result shows "Examples" and at least two example sentences.
  - Source: `patterns/components/PatternPage.tsx`.
- **SENTENCE-PATTERNS-FR-04**: Runs a six-cue drill, checking answers in the browser against the accepted answers.
  - Status: Built.
  - Acceptance: a typed sentence that matches an accepted answer ignoring punctuation and case shows "Correct."; a sentence that does not match shows "That is not one of the listed answers. Edit it, or check your version (the sentence is sent to an AI model)."
  - Source: `patterns/components/DrillRound.tsx`, `patterns/lib/answer.ts` (`matchesAnswer`).
- **SENTENCE-PATTERNS-FR-05**: Lets the learner ask the model to judge a sentence that did not match.
  - Status: Built.
  - Acceptance: "Check my version" shows "AI check: your version works." or "AI check: not quite." with a corrected sentence.
  - Source: `patterns/actions/pattern.ts` (`checkDrillAction`), `DrillRound.tsx` (`askModel`).
- **SENTENCE-PATTERNS-FR-06**: Records a mistake when the learner reveals an answer or the AI check says it is wrong.
  - Status: Built.
  - Acceptance: a revealed cue adds a mistake entry with activity `patterns`.
  - Source: `DrillRound.tsx` (`reveal`, `miss`), `memory/actions.ts`.
- **SENTENCE-PATTERNS-FR-07**: Keeps the same pattern for the same topic until a different one is asked for.
  - Status: Built.
  - Acceptance: "Show pattern" twice for the same topic shows the same pattern; "Give me a different pattern" changes it.
  - Source: `patterns/actions/pattern.ts` (`cachedContent`, `fresh`).
- **SENTENCE-PATTERNS-FR-08**: Offers to restart the drill or start another pattern when it finishes.
  - Status: Built.
  - Acceptance: the finished card shows "Drill again" and "Next pattern".
  - Source: `DrillRound.tsx` (`done`, `restart`), `PatternPage.tsx`.
- **SENTENCE-PATTERNS-FR-09**: Asks for a pair before making a pattern.
  - Status: Built.
  - Acceptance: with no pair, "Show pattern" is disabled and the pair bar asks for one.
  - Source: `PatternPage.tsx` (`disabled={!pair.chosen}`), `patterns/actions/pattern.ts` (via `getEnginePair`).
- **SENTENCE-PATTERNS-FR-10**: Labels the output as AI-generated and states what goes to the model.
  - Status: Built.
  - Acceptance: the form note and the footnote are shown as quoted in flow.md.
  - Source: `PatternPage.tsx`.

## Non-functional

- **SENTENCE-PATTERNS-FR-NFR-01** (accessibility): The drill input has a label; the "Next" button gets focus when feedback appears; status uses `role="status"`.
  - Status: Partial. Labels and focus: Built. Screen-reader run: Unknown (not run).
  - Source: `DrillRound.tsx`.
- **SENTENCE-PATTERNS-FR-NFR-02** (retention): Patterns are kept per user, up to 100 per file; the form and last result are kept in the browser.
  - Status: Built.
  - Source: `shared/cache.ts`, `PatternPage.tsx` (`usePersistedForm`).
- **SENTENCE-PATTERNS-FR-NFR-03** (privacy): The typed topic and typed answers go to the model; the notice says so.
  - Status: Built (notice). Review under `eu-compliance-review`: Unknown.
  - Source: `PatternPage.tsx`, `DrillRound.tsx`, `actions/pattern.ts`.
