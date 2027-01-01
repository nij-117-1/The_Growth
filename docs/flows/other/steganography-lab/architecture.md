# Steganography Lab: architecture

## Parts

- **Page (server component)**: `webui/src/app/(authenticated)/think/codes/stego/page.tsx`. Waits for a request connection, checks the sign-in, reads the active subject and the saved sets, builds the first Find set once, and renders the lab keyed by subject.
- **Lab (client component)**: `webui/src/features/gym/stego/components/StegoLab.tsx`. Holds the tabs (Find hidden, Hide in text, Hide in picture), the tab keyboard handling and the saved sets in view.
- **Find tab (client)**: `webui/src/features/gym/stego/components/FindDrill.tsx`. Runs the eight-message set, the lenses, the calls, the score, the save status and the record tally.
- **Hide in text (client)**: `webui/src/features/gym/stego/components/HideText.tsx`. Builds the cover and the invisible-character result as the person types; copy for the result.
- **Hide in picture (client)**: `webui/src/features/gym/stego/components/HidePicture.tsx`. Draws the cover and the secret on a canvas, downloads a PNG, and reads a picture back to check it.
- **Shared view pieces**: `webui/src/features/gym/stego/components/shared.tsx`.
- **Save action**: `webui/src/features/gym/stego/actions/record.ts` (`saveStegoSetAction`). Checks the owner and the subject, then writes the set.
- **Record store**: `webui/src/features/gym/stego/lib/store.ts` (`listSets`, `putSet`) on the shared user-data store under the namespace `gym.stego-record`.
- **Record rules (pure)**: `webui/src/features/gym/stego/lib/record.ts` (the set schema, `MAX_SETS` of 50 per subject, `scoreSet`, `tallySets`, the scope checks). Tested in `lib/record.test.ts`.
- **Drill rules (pure)**: `webui/src/features/gym/stego/lib/drill.ts` (`buildFindDrill`, the item and method types, `kindOf`, `explainClean`). Tested in `lib/stego-rules.test.ts` and `lib/stego.test.ts`.
- **Text and picture rules (pure)**: `webui/src/features/gym/stego/lib/stego.ts` (the invisible-character hide and reveal, the sample cover, the text checks).
- **Shared pieces**: `webui/src/features/master-subject/lib/context` (`getMasterSubjectScope`), `webui/src/features/navigation/components/SetPageTitle`, `webui/src/features/identity/lib/auth-guard`.

## Server and browser split

- The server checks the sign-in and the subject, reads the saved sets, and builds the first Find set. The page calls `connection()` so the random set is built at request time, not at build time. Building it in the browser too broke hydration (the comment in the page says so).
- The set, the calls, the lenses and the three tabs run in the browser. Each answer is shown at once from the drill answer already in memory, so no request is made per call.
- A finished set is sent once to the save action. The action returns the full list for the subject, and the browser replaces its copy with that list.
- The hide tools (text and picture) run entirely in the browser. The secret never leaves the page.
- Why it matters: the answer key for a set is known to the browser from the start. Only the person's score is saved, not the messages they read.

## Request flow

```
Browser → /think/codes/stego (server page) → connection → validateIdentity
        → getMasterSubjectScope → listSets (subject scope) → buildFindDrill(8)
        → StegoLab (client) with the set and the saved sets

Browser → "Hidden" / "Clean" (call) → browser only, answer shown at once
Browser → "See results" / last call → scoreSet → saveStegoSetAction(set)
        → validateIdentity → set schema check → putSet (subject scope, at most 50 sets)
        → the full list for the subject → "Score saved." or "Your score was not saved. Try again."

Browser → Hide in text / Hide in picture → browser only (no request)
```

## Connections to other apps

- Codebreaker (`/think/codes`): the parent page of this app, with its "Back to Codebreaker" link. No doc for it exists in `docs/flows/` yet.
- Master subjects: saved sets follow the active subject.
- [Activity log](../../personal/activity-log/README.md): not written by this app.

## AI and external calls

- None. No model is called and no external request is made.
- The notices on the page are about the method, not about AI output.
- **eu-compliance-review**: not needed. The secret typed in the hide tools stays in the browser. Only the Find score is saved, and it holds no message text.
