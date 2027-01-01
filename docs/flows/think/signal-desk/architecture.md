# Signal Desk: architecture

## The parts

- **Route page** (`webui/src/app/(authenticated)/think/codes/signals/page.tsx`): a server page. Reads the signed-in username, the Codebreaker progress, and the Signal Desk record. Starts the level from the latest set, or from the Codebreaker level when no set exists.
- **SignalDesk** (`webui/src/features/gym/codes/components/SignalDesk.tsx`): a client component. Holds the open set (kept in this browser), the chosen level, the marked result, the record, the error, and the confirm state. Its header comment records the adopted design.
- **SignalPlay** (`features/gym/codes/components/SignalPlay.tsx`): the desk while a set is open. The slip row, the open message, the verdict buttons, the "Mark the set" button, and the test bench. Handles the 1 and 2 keys.
- **SignalReview** (`features/gym/codes/components/SignalReview.tsx`): the marked set. The score, the advice, the tallies, the next-set buttons, and the eight messages with their reasons.
- **SignalRecordPanel** (`features/gym/codes/components/SignalRecordPanel.tsx`): the record: the two rates, the latest sets chart, and the "Caught by code" list.
- **Server actions** (`features/gym/codes/signal-actions.ts`): `newSetAction` (makes a set) and `markSetAction` (scores it and records it).
- **Set rules** (`features/gym/codes/lib/signals.ts`): builds a set from a seed, the decoy list, the scoring, the per-code detail, and the record rules. Pure code with a test file beside it.
- **Codes and probes** (`features/gym/codes/lib/ciphers.ts`, `probes.ts`): the code names, the level groups, the encryption, the solution steps, and the bench tests. Pure code.
- **Ready-made scenes** (`features/gym/codes/lib/cases.ts`): `readyScene` picks the plain message for each coded slip from a fixed list.
- **Store** (`features/gym/codes/lib/store.ts`): server-only reads and writes of the Signal Desk record.
- **Shared practice log and results** (`features/gym/practice/lib/store.ts`, `features/gym/progress/lib/store.ts`).
- **Shared browser state** (`features/gym/components/useStoredText.ts`): keeps the open set in this browser's local storage.
- **Identity guard** (`features/identity/lib/auth-guard.ts`): `validateIdentity()`.
- **Sealing** (`features/ai/lib/crypto`): seals the set token on the server with the app's AES-256-GCM helper. Server-only.

## Server and browser split

- The server makes the set from a random seed. It seals the owner, a set id (a random UUID), the seed, and the level into a token. The browser receives the token and the eight message texts.
- The browser cannot tell which slips are coded from the texts. The coded messages are encrypted with the seed.
- The server rebuilds the same set from the sealed seed when marking. It scores the browser's flags against its own rebuilt set. The browser is not trusted for the answers.
- The browser keeps the open set (token, texts, flags, open slip, and level) in this browser's local storage, keyed by the account name. It does not keep the answers, because the answers are not sent to it until marking.
- Marking returns the full answer: each message, whether it was coded, the code used, and the reasons. Those are shown only after marking.
- The server keeps no copy of the set after it is marked, except through the record's counts.

## Request path

```
New set (chosen level)
  → newSetAction (server)
      → validateIdentity() gets the owner
      → picks a random seed; seals owner, set id, seed, and level into a token
      → builds the eight texts from the seed (no AI)
  → browser stores the token, texts, and empty flags; focuses the first open slip

Judge a slip (Clean, Coded, or keys 1 and 2)
  → browser only: sets the flag for the open slip and moves to the next open slip
  → no server call

Mark the set (only when all eight are judged)
  → markSetAction (server)
      → validateIdentity() gets the owner
      → opens the token; the owner must match; the token must be well formed
      → rebuilds the set from the seed and scores the flags
      → addSignalSet: adds the result once per set id (counted only on the first time)
      → on the first time: logs the practice entry and writes the dated result (errors are logged, not shown)
      → returns the full answers, the score, and the updated record
  → browser shows the review and clears the open set from this browser
```

## Connections to other apps

- **Codebreaker** (`/think/codes`): a sibling app with the same level names and code names. Its progress record is separate. The level Signal Desk starts at can come from the Codebreaker level when no set has been marked.
- **Steganography Lab** (`/think/codes/stego`): not linked from this page. It is linked from Codebreaker.
- **Practice log and dated results**: the first marking of each set writes one entry (kind "think", activity "signals") and one dated result.
- **Daily session**: reads the practice log. A marked set counts as thinking practice there.
- **My progress** (`/gym/progress`): reads the dated results.

## AI and external calls

- No model is called from this app. Nothing typed on this page is sent to an AI model.
- The page says "No AI is used on this page." near the start button.
- The data stored is the person's judgements and their counts. The set is sealed on the server and the key is never sent to the browser.
- eu-compliance-review does not apply to a model call here. It applies only to the stored record (retention and export are not described in this app).
