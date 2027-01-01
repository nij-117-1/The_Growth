# Translation Challenge: flow

This file lists the steps the learner takes, then gives the page specification. Field definitions are in [data.md](data.md). The architecture is in [architecture.md](architecture.md).

## Steps in order

1. **Open the page.** The route is `/linguistic/language-tester/challenge`. The settings form shows its defaults. The level is the learner's saved level from their language profile when one is set, otherwise "B1". If a draft exists in this browser, the form and the last challenge come back with it.
   - Branch: no language pair chosen. The submit button is disabled, and the pair bar asks the learner to "Choose a pair" on the Linguistic page.
2. **Choose settings (optional).** Level, Situation, Direction, About you, and Focus. Each change is saved in the browser after a short pause.
3. **Press "New challenge".** The app runs `challengeGenerateAction`. The page shows "Writing your challenge…" and the step is shown in the busy box.
   - Branch: the learner presses "Stop waiting". The page stops waiting and shows "Stopped waiting. The server may still finish, and nothing new is shown.". The server may still finish, but its result is not shown.
   - Branch: the form is not valid or the server fails. The message appears in an alert above the button. The settings are kept.
   - Branch: the learner presses one of the three example buttons on the empty state instead. It sets the situation and starts the same request.
4. **Read the challenge.** The direction label, the instruction, and the source line appear. The learner can press "Listen" to hear the source line, or open "Words to watch".
5. **Write the answer.** The learner types in "Your answer" (up to 2000 characters), or uses the microphone button. The step strip moves to "Check" when the text changes.
6. **Press "Check my answer"** (or Ctrl/⌘ + Enter in the answer box). The app runs `challengeCheckAction`. The button shows "Checking…" and the answer stays in the box.
   - Branch: the answer is empty. The button is disabled.
   - Branch: the check fails. An alert shows the message and the answer is kept.
   - Branch: the check succeeds. The feedback appears below the buttons, the page scrolls to it on phones, and the step strip moves to step 3.
7. **Read the verdict.**
   - Branch, verdict "correct": the main button becomes "Next challenge". The step strip says "Correct. Ready for another?".
   - Branch, verdict "close" or "incorrect": the step strip says "Improve it and check again". The learner can edit the answer, then press "Check again".
   - Branch, the answer was edited after the check: the feedback is shown faded with "(for your earlier answer)" and "Check again" is enabled.
8. **Optional: reveal the model answer.** "Show model answer" shows the reference answer with "Model answer (other wordings can be right too)". The cultural tip appears once the learner has checked or revealed.
9. **Leave or go on.** "Next challenge" starts a new set with the same settings. "Regenerate" in the header does the same. "Copy" and "Download" export the challenge as text. "Change settings" (on phones) goes back to the form.

## Page specification

### Translation Challenge page

**Identity**

- **Route:** `/linguistic/language-tester/challenge`.
- **Route file:** `webui/src/app/(authenticated)/linguistic/language-tester/challenge/page.tsx`. It is a server component. It sets the metadata and the page title "Translation Challenge" (`SetPageTitle`), then renders the client page.
- **Client component:** `webui/src/features/linguistic/language-tester/components/pages/TranslationChallengePage.tsx` (`"use client"`).
- **Route group:** `(authenticated)`. It is not part of the URL.

**Purpose:** Translate one real-life line in the learner's own words, then get it corrected and compare it with a model answer.

**Layout regions**

1. Title bar: the title "Translation Challenge", the description, and the draft controls. From `lg` the draft controls are icons. Below `lg` they sit in one menu button.
2. Settings column (left from `lg`, up to 380px wide): the language pair bar, Level, Situation, Direction, the "More options" section (About you and Focus), the privacy note, and the submit button.
3. Result column (right from `lg`): when there is no challenge, the empty state (the intro). When there is one, the result header, then three cards:
   - the three-step strip with the current action,
   - the source card (direction, instruction, source line, Listen, Words to watch),
   - the answer card (answer box, buttons, alerts, feedback, model answer, cultural tip).
4. Phones: the settings form is hidden while a result is shown (`ExplainerPageShell` sets `max-lg:hidden` on the form on the result page). The submit button and the answer buttons stick to the bottom of the screen.

**On-screen text**

- **Title and description** (`TranslationChallengePage.tsx`): "Translation Challenge"; "Translate one real-life line in your own words, then get it corrected and compare it with a model answer."
- **Settings labels** (`TesterLayout.tsx` and the page): "Level", "Situation", "Direction", "About you", "More options", "Focus (optional)".
- **Placeholders** (`TesterLayout.tsx`): "e.g. Returning a broken phone" (Situation, custom value), "e.g. A nurse moving to Berlin" (About you, custom value), "e.g. past tense, polite requests" (Focus).
- **Direction options** (`TranslationChallengePage.tsx`, `lib/options.ts`): "Random"; "Translate into {target language}"; "Translate into {native language}"; "Explain the meaning and nuance".
- **Level options** (`lib/options.ts`): "A1 — Beginner", "A2 — Elementary", "B1 — Intermediate", "B2 — Upper Intermediate", "C1 — Advanced", "C2 — Proficient".
- **Buttons and privacy note** (`TesterLayout.tsx`, `TranslationChallengePage.tsx`): "New challenge"; "Writing your challenge…"; "Your language pair and these settings are sent to the AI model. Your attempt is sent only when you press Check."; "Change settings".
- **Busy box and stop** (`ExplainerPageShell.tsx`): "Writing your challenge…" (role status), "Stop waiting"; after stopping, "Stopped waiting. The server may still finish, and nothing new is shown.".
- **Empty state** (`TranslationChallengePage.tsx`, `ChallengeIntro`):
  - "Your challenge appears here"
  - "One line from everyday life, at your level. Start with a situation or press New challenge."
  - Three steps: "Translate a real-life line in your own words.", "Check it for corrections, a verdict and a tip.", "Improve it, or compare with the model answer."
  - Example label: "Example line (shown in English; your challenges use your language pair)"
  - Example line: "“Could you tell me where the train station is?”"
  - "Your answer is checked only when you press Check."
  - "Or start with an example:"
  - Example buttons: "Asking for directions", "A doctor's appointment", "Negotiating a rent".
- **Result header** (`TesterParts.tsx`): "AI-generated, so it can be wrong" (joined with the pair and level, for example "English → Spanish · B1 · AI-generated, so it can be wrong"); the stale pair warning "This was made for {native} → {target}. Your pair is now {native} → {target}. Use Regenerate for a new set."
- **Export and header actions** (`ResultActions.tsx`): "Copy", "Copied", "Download", "Regenerate", "Could not copy. Use Download instead.".
- **Step strip** (`TranslationChallengeResult.tsx`, `challenge-flow.ts`): the label "Challenge steps"; steps "Translate", "Check", "Improve"; the hidden prefix "Step {n}: ".
- **Step title and hint** (`challenge-flow.ts`):
  - "Write your translation" / "Use your own words. You can check it as many times as you like."
  - "Your answer changed" / "Check it again to see corrections for this version."
  - "Check your answer" / "You get corrections, a verdict and a tip."
  - "Correct. Ready for another?" / "Compare with the model answer, or start a new challenge."
  - "Improve it and check again" / "Edit your answer using the notes, or look at the model answer."
- **Source card** (`TranslationChallengeResult.tsx`): "Words to watch"; listen buttons "Listen" and "Stop". Their screen-reader labels come from the pattern "Read {label} aloud" and "Stop reading {label} aloud" with the label "source text", giving "Read source text aloud" and "Stop reading source text aloud" (`webui/src/features/voice/components/ListenButton.tsx`).
- **Answer box** (`TranslationChallengeResult.tsx`): label "Your answer"; placeholder "Write your answer here…"; microphone label "Speak into Your answer" (from `VoiceFields.tsx`).
- **Buttons** (`TranslationChallengeResult.tsx`): "Check my answer", "Checking…", "Check again", "Next challenge", "Show model answer", "Hide model answer" (from `md` up); "Model answer", "Hide answer" (below `md`).
- **Verdict labels** (`TranslationChallengeResult.tsx`): "Correct", "Close. A few things to fix.", "Not yet. See the notes below.", and " (for your earlier answer)" when the feedback is out of date.
- **Feedback labels**: "Corrected: " before the corrected version; "Tip: " before the improvement tip.
- **Model answer and tip** (`TranslationChallengeResult.tsx`): "Model answer (other wordings can be right too)"; "Cultural tip". The model answer has its own listen button, "Read model answer aloud".
- **Alerts:**
  - Check failure: "Could not check your attempt. It is still here, so try again." (or the server's message).
  - Form validation (`language-tester/types/index.ts`): the pattern "Enter {name}, or pick Random" gives "Enter a situation, or pick Random" (Situation) and "Enter something about you, or pick Random" (About you). Also "Use 500 characters or fewer" and "Use 1000 characters or fewer" (the pattern "Use {limit} characters or fewer").
  - Server messages (`language-tester/actions/challenge.ts`): "Check the form and try again." (generate input) and "Write an attempt of 2000 characters or fewer." (check input).
  - Fallback (`language-tester/lib/generate.ts`): "Something went wrong. Please try again.".
  - Model failure (`webui/src/features/ai/lib/structured.ts`): "The AI request failed. Check your model in Settings > AI, then try again.". This is one of the messages that can appear; the rest were not read.
  - No pair: "Choose a language pair on the Linguistic page before using this tool." (server); "Choose a pair" and "Choose a language pair before using this tool." (`ToolLanguagePair.tsx`).
- **Draft controls** (`DraftStatus.tsx`): "Draft saved locally", "Saving…", "Local draft", "Not saved. Retrying", "Reset to defaults", "Clear saved draft", "Tap again to clear", "Confirm clear". Hidden labels: "Draft options" (menu), "Reset form to defaults".
- **Hidden announcement** (`ExplainerPageShell.tsx`): "Result ready" (role status, not visible).

**States**

- **Empty (no challenge yet):** the intro card with the example line and the three example buttons. The example buttons and the submit button are disabled while a request runs or no pair is chosen.
- **Loading (generate):** the busy box shows "Writing your challenge…" with "Stop waiting". The form stays visible and the submit button shows the same text with a spinner.
- **Loading (check):** the check button shows "Checking…" with a spinner. The answer stays in the box.
- **Error (generate):** the message appears in an alert above the submit button. The settings are kept. The previous challenge (if any) stays until the new one succeeds.
- **Error (check):** the message appears in an alert under the buttons. The attempt is kept and can be checked again.
- **Success (challenge):** the result header (copy, download, regenerate), the step strip at step 1 ("Write your translation"), the source card, and the answer card.
- **Success (check):** the verdict card, the corrections and tip, and the step strip at step 3 (correct) or "Improve it and check again" (close, incorrect). The next actions are "Next challenge" (correct) or "Check again" (after an edit), plus the model answer and the cultural tip.

**Actions**

- **Level, Situation, Direction, About you, Focus:** change the form. Saved in the browser. Nothing is sent until the submit button is pressed.
- **New challenge:** generates a challenge. Replaces the current challenge and attempt. No confirm or undo (see the Open questions in [README.md](README.md)).
- **Example buttons:** set Situation to the example and generate. Same effect as New challenge.
- **Stop waiting:** stops waiting on the page only. The server request cannot be cancelled.
- **Copy, Download, Regenerate** (header): Copy puts the Markdown text on the clipboard. Download saves it. Regenerate is the same as New challenge.
- **Listen (source) and Read model answer aloud:** read the text aloud with the browser's or the server's voice. "Stop" stops it.
- **Words to watch:** opens a list of the highlighted words (native `details` element).
- **Your answer:** typing saves the attempt in the browser. The microphone button inserts dictated text.
- **Check my answer / Check again:** grades the attempt. Also Ctrl/⌘ + Enter in the answer box. Disabled when the box is empty, while a check runs, or when the feedback matches the current text.
- **Next challenge:** same as New challenge. Shown only after a "correct" verdict.
- **Show model answer / Hide model answer:** toggles the reference answer. It also saves the toggle in the browser.
- **Reset to defaults** (draft menu): resets all settings to the defaults and clears the current challenge. One tap, no confirm.
- **Clear saved draft** (draft menu): removes the saved draft from this browser and clears the page. Needs a second tap within four seconds ("Tap again to clear"). On `lg` the second tap is the "Confirm clear" button.

**Data on this page:** see [data.md](data.md). The form, the challenge, the attempt, the feedback, and the reveal toggle are saved in the browser. Mistakes are saved to the learner's memory and My Words on the server.
