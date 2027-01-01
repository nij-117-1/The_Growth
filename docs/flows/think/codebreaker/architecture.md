# Codebreaker: architecture

## The parts

- **Route page** (`webui/src/app/(authenticated)/think/codes/page.tsx`): a server page. Reads the signed-in username and the saved progress, and renders the app.
- **Codebreaker** (`webui/src/features/gym/codes/components/Codebreaker.tsx`): a client component. Holds the case in this browser, the form, the result, and the request states.
- **Worksheet** (`features/gym/codes/components/Worksheet.tsx`): the grid under the encrypted text. Fills every copy of a symbol at once.
- **Bench** (`features/gym/codes/components/Bench.tsx`): the cipher bench with the shift tester, letter counts, alphabet table, and 5×5 grid.
- **Codebook** (`features/gym/codes/components/Codebook.tsx`): the progress panel, grouped by level.
- **Server actions** (`features/gym/codes/actions.ts`): `newCaseAction`, `hintAction`, `checkCaseAction`, `debriefAction`.
- **Case rules** (`features/gym/codes/lib/cases.ts`): the ready-made scenes, the AI scene checks, and the message length rule. Pure code.
- **Ciphers** (`features/gym/codes/lib/ciphers.ts`): the seven methods, the level groups, the encryption, the hints, and the check of an answer. Pure code.
- **Worksheet rules** (`features/gym/codes/lib/worksheet.ts`): reads the symbols of the encrypted text and the filled letters. Pure code.
- **Probes** (`features/gym/codes/lib/probes.ts`): the test tools of the cipher bench (for example "Read backwards", "Shift back"). Pure code.
- **Progress rules** (`features/gym/codes/lib/progress.ts`): the level rule and the record of counted cases. Pure code.
- **Store** (`features/gym/codes/lib/store.ts`): server-only reads and writes of the progress record.
- **Crypto helper** (`features/ai/lib/crypto`): seals the case on the server, with the app's AES-256-GCM helper. Server-only.
- **Shared name input** (`features/gym/components/useStoredText.ts`): keeps the case in this browser's local storage.
- **Shared practice log and results** (`features/gym/practice/lib/store.ts`, `features/gym/progress/lib/store.ts`).

## Server and browser split

- The server writes each case. It seals the case (owner, id, level, method, plain message, and shift) into a token. The token is the only link to the answer.
- The browser holds the token and the encrypted text that is shown. It cannot read the plain message.
- The check runs on the server. It opens the token, compares the answer, and writes the result. The browser receives the verdict and, only when the case is solved or revealed, the solution steps.
- The browser keeps the case, the worksheet letters, the typed answer and reason, the hints, the result, and the debrief in this browser's local storage, keyed by the account name.
- The browser sends the token, the chosen method, the answer, and the reason to the server for a check or a debrief. The server opens the token again for each call. Nothing else about the case is kept on the server.

## Request path

```
Open a case (AI or ready-made, with a level)
  → newCaseAction (server)
      → validateIdentity() gets the owner
      → picks a method from the level's group, at random
      → AI: model call (light tier, temperature 0.9) for a scene; checked; falls back to a ready-made scene with a notice
      → ready-made: a scene from the fixed set
      → seals the case into a token; encrypts the message for display
  → browser stores the case and shows the worksheet

Check (with a method, an answer, and the hint count)
  → checkCaseAction (server)
      → opens the token; the owner must match
      → compares the method and the answer with the case
      → writes the first counted outcome for the case (progress record)
      → on the first count: logs the practice entry and the dated result
      → returns the verdict, and the solution steps only when solved or revealed
  → browser shows the result

Hint (up to three)
  → hintAction (server): opens the token; returns the next hint for that case

Get AI debrief (after a closed case)
  → debriefAction (server)
      → opens the token; model call (light tier, temperature 0.3)
      → returns what went well, what to try next, and a habit to practise
```

## Connections to other apps

- **Signal Desk** (`/think/codes/signals`): a sibling app. Shares the level names and code names. Its own record is kept separately, and it does not change this app's progress.
- **Steganography Lab** (`/think/codes/stego`): a sibling app, linked from this page. Documented in `other/steganography-lab`.
- **Think hub**: links to this app from the "Reason it out" group.
- **Practice log and My progress**: the counted check is written to the practice log (kind "think", activity "codes") and to the dated results.

## AI and external calls

- **Write a scene** (`newCaseAction` with "New AI case"): sent to the model: the allowed message length (words, and the letter count range), and a random variety value. Nothing about the person is sent. Light tier, temperature 0.9. Returns: the sender, a short scene, and a plain message. The message is checked by the app; if it fails the checks, a ready-made case is used instead, with the notice "The AI case did not pass the checks, so this is a ready-made one.".
- **Debrief** (`debriefAction`): sent to the model: the method name, the encrypted text, the correct plain message, the method the person chose, the person's answer, and the person's reason (free text, up to 1000 characters). Light tier, temperature 0.3. Returns: what went well, what to try next, and a habit to practise. The page marks it "AI-generated debrief. Check it against the solution.".
- **The person is told**: "An AI case sends your AI model only the required message length and a random number. The app encrypts and marks every case itself." and "Sends the case, your chosen method, answer and reasoning to your AI model.".
- **What the person sees on failure**: for a scene, the notice names the reason and says it is a ready-made case. For a check, hint, or debrief, an alert shows "Something went wrong. Your work is kept. Try again." or the message from the action.
- **eu-compliance-review applies**: the debrief sends the person's typed answer and reason to the AI model.
