# Overheard: requirements

Statuses: Built (the code does it), Partial (the code does part of it), Not built (asked for but not in the code), Unknown (the code calls something whose behaviour was not read).

No requirement is marked Not built. The catalogue purpose ("listen to an announcement or shop talk and decide what to do") is met by the code.

## Functional requirements

**OVERHEARD-FR-01: Choose a place, or let the app pick one.**
- Status: Built.
- Acceptance: with "Any place" selected, a scene is made for one of the twelve places, chosen at random on the server. With a named place, that place is used.
- Source: `webui/src/features/linguistic/overheard/components/OverheardPage.tsx` (lines 20–21, 72); `webui/src/features/linguistic/overheard/actions/generate.ts` (lines 18–20); `webui/src/lib/random-choice.ts` (`resolveChoice`); `webui/src/features/linguistic/shared/places.ts`.

**OVERHEARD-FR-02: Do not start without a chosen language pair.**
- Status: Built.
- Acceptance: with no chosen pair, "Start listening" is disabled, and the message "Choose a language pair before using this tool." appears with a "Choose a pair" link to `/linguistic`.
- Source: `OverheardPage.tsx` (line 77); `webui/src/features/linguistic/language-profiles/components/ToolLanguagePair.tsx` (lines 16–25).

**OVERHEARD-FR-03: Make a short spoken scene in the target language, with a translation of each line.**
- Status: Partial. The schema requires at least one line. The "2 to 4 lines" limit is only an instruction to the model, not enforced.
- Acceptance: a saved scene has one or more `lines`, each with `text` and `translation`. A scene with zero lines is refused.
- Source: `webui/src/features/linguistic/overheard/lib/schema.ts` (lines 12–20); `generate.ts` (lines 10–14).

**OVERHEARD-FR-04: Offer one question with one right answer and two to four options, in a random order.**
- Status: Built.
- Acceptance: the saved `options` list has two to four distinct texts, `answer` is one of them, and the order is shuffled using `Math.random`. A model reply with fewer than two usable options gives the message "The model wrote an unusable question. Please try again."
- Source: `webui/src/features/linguistic/overheard/lib/choice.ts` (`buildChoice`, lines 9–26); `generate.ts` (lines 33–36); `schema.ts` (lines 22–23, 36–37).

**OVERHEARD-FR-05: Hide the words until the learner has answered.**
- Status: Built.
- Acceptance: before a pick, the page does not render the scene lines, the translation, the key phrase, or the explanation. After a pick, it does.
- Source: `webui/src/features/linguistic/overheard/components/OverheardPlayer.tsx` (line 1 comment; lines 81–113 show the words only when `picked !== null`).

**OVERHEARD-FR-06: Say whether the pick was right, and mark the right answer.**
- Status: Built.
- Acceptance: after a pick, the status line reads "Correct." for the right answer, or "Not quite. The correct answer is marked." otherwise. The right answer shows a check mark, and a wrong pick shows a cross. Both have a screen-reader label.
- Source: `webui/src/features/linguistic/overheard/components/ChoiceQuestion.tsx` (lines 21–48).

**OVERHEARD-FR-07: Show the key phrase, its reading and meaning, and an explanation after the answer.**
- Status: Built.
- Acceptance: after a pick, the page shows `key_phrase`, `key_phrase_reading` (when not empty), `key_phrase_meaning`, and `explanation`. The heading above the key phrase changes with right or wrong.
- Source: `OverheardPlayer.tsx` (lines 95–100).

**OVERHEARD-FR-08: Read the scene aloud at normal and slow speed.**
- Status: Built. Depends on the browser's speech or the app's voice route, which was not fully read.
- Acceptance: "Play" reads the scene at normal speed, "Play slowly" at 0.65. Pressing again stops it. The control is disabled when there is no text.
- Source: `OverheardPlayer.tsx` (lines 73–76); `webui/src/features/voice/components/ListenButton.tsx` (lines 30–62); `webui/src/features/voice/lib/speaker.ts` (from line 93).

**OVERHEARD-FR-09: Record each answer as practice.**
- Status: Built.
- Acceptance: each pick (right or wrong) adds or raises one practice entry with activity `overheard` and topic set to the place id, in the learner's target language.
- Source: `OverheardPlayer.tsx` (line 40); `webui/src/features/linguistic/memory/actions.ts`; `webui/src/features/linguistic/memory/store.ts` (`recordPractice`); `memory/memory.ts` (`addPractice`).

**OVERHEARD-FR-10: Record each wrong answer as a mistake, and add its key phrase to My Words.**
- Status: Built.
- Acceptance: a wrong pick adds a mistake entry (`wrong` = the pick, `right` = `key_phrase`, `note` = `key_phrase_meaning`). It also adds a My Words entry with source `mistake`, unless one with the same text already exists. A right pick adds no mistake.
- Source: `OverheardPlayer.tsx` (lines 41–50); `webui/src/features/linguistic/memory/store.ts` (`recordMistake`, lines 33–46); `webui/src/features/linguistic/words/lib/words.ts` (`addWords`, line 31).

**OVERHEARD-FR-11: Let the learner save the key phrase to My Words.**
- Status: Built.
- Acceptance: "Save word" adds the key phrase with source `engine`, and the button then reads "Saved" and links to `/linguistic/words`. If the save fails, the message "Could not reach the server. Try saving again." or the server's message is shown.
- Source: `OverheardPlayer.tsx` (lines 101–109); `webui/src/features/linguistic/words/components/SaveWordButton.tsx` (lines 22–57).

**OVERHEARD-FR-12: Show a tally of answers for this visit.**
- Status: Built.
- Acceptance: after the first answer, the line "This visit: N of M questions right." (or "question" when M is 1) shows. It resets on reload, since nothing is stored.
- Source: `webui/src/features/linguistic/overheard/lib/tally.ts`; `OverheardPage.tsx` (line 37, 92); `OverheardPlayer.tsx` (line 64).

**OVERHEARD-FR-13: Keep the form and last scene after a refresh.**
- Status: Partial. The form and the scene come back. The chosen answer does not, so the question can be answered again and records again.
- Acceptance: after a refresh, the place setting and the last scene return. The question shows its options unpicked. Answering again writes a second practice record and, if wrong, a second mistake record (read from the code; not run).
- Source: `OverheardPage.tsx` (lines 30–35, 39–43); `webui/src/features/learning/explainer/hooks/usePersistedForm.ts`; `OverheardPlayer.tsx` (line 28, the picked state is local).

**OVERHEARD-FR-14: Do not show a scene made for a different language.**
- Status: Built.
- Acceptance: when the learner's chosen target language differs from the scene's `target_language`, the scene is not shown and the form shows "Start listening".
- Source: `OverheardPage.tsx` (lines 42–43, 79).

**OVERHEARD-FR-15: Start another scene with the same place and pair.**
- Status: Built.
- Acceptance: "Hear another" runs the same form again. It is disabled while a run is in progress or without a chosen pair.
- Source: `OverheardPage.tsx` (lines 44, 93–94); `OverheardPlayer.tsx` (lines 115–121).

**OVERHEARD-FR-16: Let the learner stop waiting for a run.**
- Status: Built.
- Acceptance: while a run is in progress, "Stop waiting" shows. Pressing it shows "Stopped waiting. The server may still finish, and nothing new is shown." The server work is not cancelled.
- Source: `webui/src/features/learning/explainer/components/ExplainerPageShell.tsx` (lines 79, 278–281, 320–324); `webui/src/features/learning/explainer/hooks/useToolRequest.ts` (lines 69–72).

**OVERHEARD-FR-17: Show plain error messages and keep the input.**
- Status: Built.
- Acceptance: a failed run shows its message in an alert above the button, and the chosen place stays selected. Readable messages (model or profile errors) pass through. Other errors show "Something went wrong. Please try again."
- Source: `webui/src/features/linguistic/shared/run.ts` (`engineAction`, lines 65–73); `webui/src/features/learning/explainer/components/FormActions.tsx` (lines 35–43).

**OVERHEARD-FR-18: Say the scene is AI-made and what data is sent.**
- Status: Built.
- Acceptance: the note under the button says "The place, your language pair, level and goal are sent to an AI model." The footer says "AI-generated practice. It is not a real announcement."
- Source: `OverheardPage.tsx` (line 81); `OverheardPlayer.tsx` (line 122).

**OVERHEARD-FR-19: Log the practice in the activity log.**
- Status: Unknown. The call is made (label "Overheard"), but the log's storage and de-duplication were not read.
- Acceptance: each answer calls the activity log with the label "Overheard" and the area `language`. Where it appears was not checked.
- Source: `webui/src/features/linguistic/memory/store.ts` (lines 62–71).

**OVERHEARD-FR-20: Show an example before the first scene.**
- Status: Built.
- Acceptance: with no saved scene, the empty card shows "Nothing to hear yet", the instructions, and the example quote with its question. On a phone the card is on the form page; on a desktop, on the result side.
- Source: `OverheardPage.tsx` (lines 46–54, 83, 97).

## Non-functional requirements

**OVERHEARD-NFR-01: Accessibility.**
- Status: Built, with limits. Controls are keyboard-reachable, the place chips are native radio buttons, status and alert roles are set, icon-only controls have labels, and reduced motion is respected.
- Acceptance: a keyboard user can pick a place, start, listen, answer, and save. Checked by reading only; not run with a screen reader or keyboard.
- Source: `PlaceChips.tsx`; `ChoiceQuestion.tsx`; `FormActions.tsx` (line 37); `ExplainerPageShell.tsx` (lines 315–316, 443).

**OVERHEARD-NFR-02: Language and script.**
- Status: Built.
- Acceptance: target-language text has a `lang` attribute (from the language name) and a text direction set to auto. Speech uses the matching voice when the name is known.
- Source: `OverheardPlayer.tsx` (lines 89, 97); `webui/src/features/voice/lib/speech-lang.ts`.

**OVERHEARD-NFR-03: Retention and size limits.**
- Status: Built. These are caps, not a retention period.
- Acceptance: practice entries stop at 300, mistakes at 200, and My Words at 2000 words. Nothing is deleted on a timer.
- Source: `webui/src/features/linguistic/memory/memory.ts` (lines 4–5); `webui/src/features/linguistic/words/types.ts` (line 8).

**OVERHEARD-NFR-04: Owner and data scope.**
- Status: Partial. Data is per user, and the pair comes from the server. The owner is not read through `validateIdentity()` in the action, which the project rule asks for (see the README open questions).
- Acceptance: a learner only reads and writes their own records. Not run with two accounts.
- Source: `generate.ts`; `webui/src/features/linguistic/memory/store.ts` (`getCurrentIdentity`); `webui/AGENTS.md` (Data and AI calls).

**OVERHEARD-NFR-05: Privacy and AI transparency.**
- Status: Built. Within this app's files, the note under the button is the only notice. No consent step, privacy page, or data-export control appears in them (the wider app was not searched for these). eu-compliance-review applies.
- Acceptance: the note under the button names the data sent to the model. No user name is sent by this app's code.
- Source: `OverheardPage.tsx` (line 81); `generate.ts` (`runEngine` sections); `run.ts` (lines 52–58).

**OVERHEARD-NFR-06: Performance.**
- Status: Unknown. Not measured. One model call per scene, with one retry on a bad reply (`webui/src/features/ai/lib/structured.ts`).
- Acceptance: not measured.
- Source: `structured.ts` (line 42).
