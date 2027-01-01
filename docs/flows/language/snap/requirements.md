# Snap: requirements

Each requirement has an ID, a status, a one-line acceptance check, and its source. Status meanings: **Built** (the code does it and was read), **Partial** (some of it is done), **Not built**, **Unknown** (the code does not settle it). No requirement here is marked Not built, because the catalogue (`docs/APP_CATALOGUE.md`, Language section) only describes what the app does.

## Functional requirements

- **SNAP-FR-01: Take or choose a photo.** Status: Built.
  - Acceptance: the page has a "Take photo" control (camera input) and a "Choose file" control, both accepting JPEG, PNG and WEBP.
  - Source: `webui/src/features/linguistic/snap/components/SnapPage.tsx` (lines 38 to 45 and 121 to 122).

- **SNAP-FR-02: Shrink and clean the photo in the browser.** Status: Built.
  - Acceptance: a photo with a longest edge over 2000 pixels is scaled down, and the upload is a JPEG made by the browser (which drops metadata). A file over 30 MB is refused before it is opened.
  - Source: `webui/src/features/linguistic/snap/lib/image.ts` (`preparePhoto`, `MAX_EDGE = 2000`, JPEG at 0.85 quality).

- **SNAP-FR-03: Check the photo on the server.** Status: Built.
  - Acceptance: an upload with a wrong declared type, an empty file, a file over 5 MB, or bytes that are not JPEG, PNG or WEBP is refused with the message for that case.
  - Source: `webui/src/features/practice/visual-feedback/lib/image-check.ts` (`checkImageBytes`, `MAX_IMAGE_BYTES`), called from `webui/src/features/linguistic/snap/actions/explain.ts`.

- **SNAP-FR-04: Need a language pair and a photo before running.** Status: Built.
  - Acceptance: with no pair chosen, the message "Choose a language pair before using this tool." shows and **Explain photo** is disabled. With a pair and no photo, the hint "Next: take a photo or choose one." shows and the button is disabled.
  - Source: `webui/src/features/linguistic/language-profiles/components/ToolLanguagePair.tsx`; `webui/src/features/linguistic/snap/lib/snap.ts` (`snapNextStep`); `SnapPage.tsx` line 137.

- **SNAP-FR-05: Explain the photo line by line.** Status: Built.
  - Acceptance: the result shows the kind, a summary, a "What to do" box, and each line with its reading, meaning, and any "Do:" advice; lines the model could not read show "Not sure: part of this was hard to read."
  - Source: `webui/src/features/linguistic/snap/lib/snap.ts` (`SnapSchema`); `webui/src/features/linguistic/snap/components/SnapResultView.tsx`.

- **SNAP-FR-06: Limit the result size.** Status: Built.
  - Acceptance: a result with more than 40 lines keeps the first 40; key words are capped at 8 and objects at 6; any term containing "[?]" is not offered for saving.
  - Source: `webui/src/features/linguistic/snap/lib/snap.ts` (`cleanSnap`); unit tests in `webui/src/features/linguistic/snap/lib/snap.test.ts`.

- **SNAP-FR-07: Do not claim uncertain text is certain.** Status: Built.
  - Acceptance: a line with "[?]" is marked uncertain, and a photo with any uncertain line cannot stay "clear"; the readability note then shows "Some parts could not be read for certain." when it is not "none".
  - Source: `webui/src/features/linguistic/snap/lib/snap.ts` (`cleanSnap`); `SnapResultView.tsx` lines 52 to 60.

- **SNAP-FR-08: Label the output as AI-generated.** Status: Built.
  - Acceptance: the result card shows "AI-generated. It can misread text, so check anything important with a person."
  - Source: `webui/src/features/linguistic/snap/components/SnapResultView.tsx` line 39.

- **SNAP-FR-09: Say what is sent and that the photo is not kept.** Status: Built (the statement is made on the page; the code's behaviour is checked in SNAP-NFR-02).
  - Acceptance: the note under **Explain photo** reads "The photo and your language pair are sent to an AI model. This app does not save the photo. Cover card numbers, addresses or anything private first."
  - Source: `SnapPage.tsx` line 141.

- **SNAP-FR-10: Copy lines.** Status: Built.
  - Acceptance: the "Copy" button above the line list (labelled "Copy all lines" for screen readers) copies every line with its reading and meaning, separated by blank lines. The button shows "Copied" for two seconds. A clipboard failure shows "Could not copy. Select the text and copy it yourself."
  - Note: copy for a single line is not shown on this page. `SnapResultView.tsx` does not pass `copy` to `Phrase`.
  - Source: `webui/src/features/linguistic/snap/lib/snap.ts` (`linesAsText`); `webui/src/features/linguistic/shared/components/CopyButton.tsx`; `webui/src/features/linguistic/snap/components/SnapResultView.tsx` lines 62 to 67.

- **SNAP-FR-11: Save key words and objects to My Words.** Status: Built.
  - Acceptance: a "Save word" button on each key word and object saves it as a word with source "engine" to the learner's saved words; "Saved" links to `/linguistic/words` after saving; a full list shows "You can keep up to 2000 words. Remove some you know well first."
  - Source: `webui/src/features/linguistic/words/components/SaveWordButton.tsx`; `webui/src/features/linguistic/words/actions/words.ts`; `webui/src/features/linguistic/words/lib/words.ts`.

- **SNAP-FR-12: Record the practice.** Status: Built.
  - Acceptance: after a successful run, the learner's practice list has an entry with activity "snap" and topic = the kind (up to 200 characters), and the count rises by 1 when the same topic repeats. A failure to save this never hides the answer.
  - Source: `webui/src/features/linguistic/snap/actions/explain.ts` (`recordPractice` with `.catch`); `webui/src/features/linguistic/memory/store.ts`; `webui/src/features/linguistic/memory/memory.ts` (`addPractice`).

- **SNAP-FR-13: Stop waiting.** Status: Built.
  - Acceptance: while a run is in progress, **Stop waiting** appears; pressing it shows "Stopped waiting. The server may still finish, and nothing new is shown." and ignores the result.
  - Source: `webui/src/features/learning/explainer/components/ExplainerPageShell.tsx` (lines 79, 319 to 322); `webui/src/features/learning/explainer/hooks/useToolRequest.ts` (`cancel`).

- **SNAP-FR-14: Show the reason when a run fails.** Status: Built.
  - Acceptance: a readable failure shows its message in a red alert above the button; an unreadable failure shows "Something went wrong. Please try again."; the form, photo and pair stay.
  - Source: `webui/src/features/linguistic/shared/run.ts` (`engineAction`); `webui/src/features/learning/explainer/components/FormActions.tsx` (`role="alert"`).

- **SNAP-FR-15: Show an example before any photo.** Status: Built.
  - Acceptance: before a result, the example card shows the heading "Your photo's text will appear here" and a sample sign labelled "Example only, not from your photo: a station sign".
  - Source: `SnapPage.tsx` lines 52 to 72.

## Non-functional requirements

- **SNAP-NFR-01: Keyboard and screen readers.** Status: Partial.
  - Acceptance: every control can be reached with the keyboard and shows a focus ring; errors use `role="alert"`; progress uses `role="status"`; icon-only buttons have a label. Built for the checks listed in `design.md`.
  - Not checked: colour contrast in light and dark modes, and behaviour with a real screen reader. Source: `design.md`, `SnapPage.tsx`, `FormActions.tsx`, `ExplainerPageShell.tsx`.

- **SNAP-NFR-02: The photo is not kept.** Status: Built (by reading the code), with one limit.
  - Acceptance: a search for writes of the photo in `webui/src/features/linguistic/snap/` finds none; the only stored values are the practice topic (the kind text) and the saved words.
  - Limit: the model provider may keep request data under its own terms; this was not checked (see `README.md` Open questions).
  - Source: `webui/src/features/linguistic/snap/actions/explain.ts`; `webui/src/features/linguistic/memory/store.ts`.

- **SNAP-NFR-03: Language of the explanation.** Status: Built.
  - Acceptance: the model is told to write explanations in the learner's native language and to put target-language text in the target language (the schema comments say so). The interface itself is in English.
  - Source: `webui/src/features/linguistic/snap/lib/snap.ts` (schema descriptions); `webui/src/features/linguistic/shared/run.ts` (the "Native language" section).

- **SNAP-NFR-04: Retention of learner memory.** Status: Partial.
  - Acceptance: practice entries are capped at 300 and the oldest are dropped when the cap is passed. No time-based deletion exists for this app. No policy document for the retention period was found.
  - Source: `webui/src/features/linguistic/memory/memory.ts` (`PRACTICE_MAX`).

- **SNAP-NFR-05: Timing and size of the model call.** Status: Unknown.
  - Acceptance: no timeout is set in `explain.ts` or `run.ts`. The limits on request size are the 5 MB photo check and the resize to 2000 pixels.
  - Not measured. Source: `explain.ts`; `run.ts`.

## Open questions

- Phone and desktop layouts were read from code only. They were not run in a browser, so the sizes in `design.md` are from the class names.
- The model provider and its data terms were not verified (see SNAP-NFR-02).
- Dark-mode contrast was not checked.
- The activity-log store layout was not read (see `data.md`).
