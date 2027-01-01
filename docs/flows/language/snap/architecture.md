# Snap: architecture

This file describes the parts of Snap, where each part runs, and what connects to what. Terms are defined in `README.md`.

## The parts

**Route page (server component)**

- `webui/src/app/(authenticated)/linguistic/snap/page.tsx`: sets the metadata title "Snap and Learn | Linguistic" and the page title "Snap and Learn", then renders `SnapPage`. It has no data of its own.

**Client page and form**

- `webui/src/features/linguistic/snap/components/SnapPage.tsx` (client): the photo pickers, the photo preview, the next-step hint, the submit row, and the choice between the example and the result. It holds the picked photo in memory only and revokes its object URL when replaced.
- `webui/src/features/learning/explainer/components/ExplainerPageShell.tsx` (shared): the page frame used by explainer tools. It shows the busy box with **Stop waiting**, moves focus between form and result, and shows **Another photo** after a result.
- `webui/src/features/learning/explainer/components/FormActions.tsx` (shared): the submit button, the error banner, and the privacy note under the button.
- `webui/src/features/learning/explainer/hooks/useToolRequest.ts` (shared, client): runs the Server Action in a transition, holds the result and the error, and provides `cancel`.
- `webui/src/features/linguistic/language-profiles/components/ToolLanguagePair.tsx` (client): shows the chosen pair, or asks the learner to choose one.

**Result view (client)**

- `webui/src/features/linguistic/snap/components/SnapResultView.tsx`: the result card. It shows the AI label, the kind, the summary, "What to do", the readability warning, the line list, and the key word and object lists.
- `webui/src/features/linguistic/shared/components/Phrase.tsx` (client): one piece of target-language text with its reading and meaning, and the listen, copy and save controls.
- `webui/src/features/linguistic/shared/components/CopyButton.tsx` (client): copies text to the clipboard.
- `webui/src/features/linguistic/words/components/SaveWordButton.tsx` (client): saves one phrase to My Words through `addWordsAction`.

**Browser-only helper**

- `webui/src/features/linguistic/snap/lib/image.ts`: `preparePhoto` resizes the photo to a JPEG with a longest edge of 2000 pixels, on a white background, and re-encodes it. Re-encoding removes metadata such as location.

**Shared checks**

- `webui/src/features/practice/visual-feedback/lib/image-check.ts`: the allowed types (JPEG, PNG, WEBP), the size limit, and the check of the first bytes of the file. It is used by the browser and by the server.

**Server Action**

- `webui/src/features/linguistic/snap/actions/explain.ts` (`"use server"`): `explainPhotoAction`. It checks the uploaded file, calls the model through the engine, cleans the answer, records practice, and returns the result with the target language.

**Pure rules (no side effects, tested)**

- `webui/src/features/linguistic/snap/lib/snap.ts`: the answer schema (`SnapSchema`), the model instructions (`SNAP_INSTRUCTIONS`), `snapNextStep` (the hint text), `linesAsText` (the copy text), and `cleanSnap` (the limits and honesty rules).
- `webui/src/features/linguistic/snap/lib/snap.test.ts`: tests for `cleanSnap`, `linesAsText` and `snapNextStep`.
- `webui/src/features/linguistic/snap/actions/explain.test.ts`: tests for the action.

**Engine and memory (server)**

- `webui/src/features/linguistic/shared/run.ts` (`server-only`): `getEnginePair`, `runEngine` (adds the native language, target language, level and goal in front of the app's own sections, then calls `runStructured`), and `engineAction` (turns errors into messages the learner can read).
- `webui/src/features/linguistic/shared/result.ts`: the result shape `{ ok, data }` or `{ ok, error }` used by the action.
- `webui/src/features/linguistic/memory/store.ts` (`server-only`): `recordPractice` and its helper functions.
- `webui/src/features/linguistic/memory/memory.ts` and `types.ts`: the practice record rules and schema.

## Server and browser split, and why it matters

- **On the server:** reading the pair, checking the file's real type, calling the model, cleaning the answer, and writing practice memory. The learner's identity is taken on the server, so the browser cannot choose whose memory is written.
- **In the browser:** choosing the photo, resizing it, showing the preview, and showing the answer. The resize in the browser keeps phone photos under the server's 5 MB limit and removes metadata before upload.
- **Why it matters:** the server check is the real one. The browser check is only for quick feedback. The server also reads the first bytes of the file, so a renamed file is refused.

## Request path

```
Learner picks a photo
  → SnapPage: preparePhoto (browser resize to JPEG, max 2000 px)
  → SnapPage: shows preview, enables "Explain photo" when a pair and a photo exist
Learner presses "Explain photo"
  → useToolRequest: runs explainPhotoAction(FormData) in a transition
  → explainPhotoAction → engineAction("snap", …)
      → checkImageBytes: declared type, size ≤ 5 MB, real JPEG/PNG/WEBP signature
      → getEnginePair: reads the chosen language pair for the learner
      → runEngine → runStructured (one forced tool call, schema SnapSchema)
      → cleanSnap: caps lines at 40, words at 8, objects at 6; marks lines with "[?]" as uncertain
      → recordPractice (failure is logged, does not fail the answer)
      → returns { ok: true, data: { …result, targetLanguage } }
  → SnapPage: shows SnapResultView beside the photo
Learner presses "Save word" on a phrase
  → SaveWordButton: addWordsAction([word]) → My Words
```

## Connections to other apps

- **My Words** (`../my-words/README.md`): receives the phrases the learner saves from a result.
- **Learner memory** is shared with the other Language apps. Snap writes one practice entry with the activity name `snap`. The same memory store is used by the other Language apps (see `data.md`).
- **Language pair and profile** come from the Linguistic hub at `/linguistic` (`webui/src/features/linguistic/language-profiles/`). Snap reads them but does not change them.
- **Shared engine:** the same `runEngine` and `engineAction` are used by other Language apps.

## AI and external calls

- **What runs on the server:** one model call per **Explain photo** press, through `runStructured` in `webui/src/features/ai/`. The model is chosen by `getLlmForCurrentUser` in `webui/src/features/ai/lib/llm.ts`. The default tier is used (Snap does not set `tier: "light"`).
- **What user data is sent:** the photo (re-encoded JPEG, no metadata), the native language, the target language, the CEFR level, the learner's goal (or "Everyday life" when none is set), and the fixed instructions. The page note says: "The photo and your language pair are sent to an AI model. This app does not save the photo. Cover card numbers, addresses or anything private first."
- **What comes back:** a structured answer that must match `SnapSchema`: a readability value (`clear`, `partial` or `none`), text about what could not be read, whether the text is in the target language, the kind of thing photographed, a summary, an action, the lines, key words and objects.
- **What the learner sees on failure:** the message from the server if it is a readable one; otherwise "Something went wrong. Please try again." A model error is passed through as plain text when it is a plain `Error`. Oversize, wrong-type or unreadable files show their own message (see `flow.md`). The form stays and the photo is kept.
- **What the learner sees when the model is unsure:** the result card says "AI-generated. It can misread text, so check anything important with a person." Lines with "[?]" are marked "Not sure: part of this was hard to read.", and the readability box says so.

**eu-compliance-review applies.** Personal data (a photo that may show people, addresses or card numbers) goes to an AI model, and the app records a practice entry. The privacy note under the button and the "does not save the photo" statement are the user-facing parts. See `requirements.md` for what is not verified.
