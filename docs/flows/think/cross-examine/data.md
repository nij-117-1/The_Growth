# Cross-Examine: data

## Stored records

The app keeps its games in the browser, and (when a session is open) in the tool's session file.

1. **Mode** (`practice.cross-examine.mode.v1`). Saved with `usePersistedState`. Holds "Find the liar" or "Be the liar". Kept in the browser (or the session).
2. **Find the liar game** (`practice.cross-examine.game.v1`). Saved with `usePersistedState`. Holds the public case, the sealed answer key, the questions and answers, the picks, and the finished results.
3. **Be the liar game** (`practice.cross-examine.liar.v1`). Saved with `usePersistedState`. Holds the sealed secret, the story, the questions and answers, and the verdict.
4. **Session file** (when a session is open): `sessions-practice.cross-examine.json` under the per-user data folder in `DATA_DIR`. Holds the saved values above for the open session.
5. **Server side**: nothing is stored on the server. The sealed values are returned to the browser and sent back with each call.

Source: `webui/src/features/practice/cross-examine/components/CrossExaminePage.tsx` (mode key), `FindLiar.tsx` (game key), `BeLiar.tsx` (game key), `webui/src/features/learning/explainer/hooks/usePersistedState.ts`.

## Fields

### Case request (`caseRequestSchema`, `types/index.ts`)

- **setting**: one of Office, Hotel, Spy mission. Set by the person.
- **level**: one of Easy, Medium, Hard. Set by the person.

### Public case (`PublicCase`, shown to the learner)

- **title**: text. **incident**: text. The case summary.
- **evidence**: list of 2 to 4 items (Find the liar shows the public ones), each with a source (text) and a text (text). Set by the model.
- **witnesses**: list of three, each with a name (text), a role (text), and a statement (list of text, from the witness's openly stated sentences). Set by the model.

### Secret case (`SecretCase`, sealed)

- **truth**: text. What happened.
- **key**: liar (witness number, 0 to 2), sentence (the false sentence number), evidence (the breaking evidence number). Set by the model, checked by the app.
- **mistaken**: witness number (0 to 2) of the honest witness who is wrong.
- **lieWhy**, **mistakeWhy**, **crackingQuestion**: text. Shown in the reveal.
- **witnesses**: each witness's full account (text).

### Learner's accusation (`Pick3`)

- **liar**: witness index 0 to 2. **sentence**: index, starting at 0. **evidence**: index, starting at 0. **sure**: "Sure", "Fairly sure", or "Guessing" (from the UI).

### Exchange (`Exchange`)

- **witness**: index 0 to 2. **question**: text, 1 to 300 characters. **answer**: text, up to 800 characters. Set by the person (question) and the model (answer).

### Find the liar game (browser)

- **case** (public), **sealed** (encrypted text), **pick**, **pins**, **checked**, **outcomes**, **past**, **chats** (the exchanges), **sure**, **reveal** (after accusation). Set by the person and the app.

### Be the liar game (browser)

- **data** (the public cover case: title, incident, evidence, secret), **sealed** (encrypted draft), **story** (up to 800 characters), **replies** (question and answer pairs, up to 6; answers up to 400 characters), **question** (current question), **verdict** (outcome: caught, stonewalled, or believed), **past** (title and result for finished cases).

### Finished result text (`findResultText`)

- A short text such as "cracked, fairly sure", "right liar, guessing", or "wrong person, sure". Saved in the session's finished list. Only results that start with "cracked" count as cracked.

## Example

Example (made-up values, not real data):

```
setting:    "Office"
level:      "Medium"
witnesses:  [ { name: "Ren", role: "Receptionist" }, ... ]
exchange:   { witness: 0, question: "Where were you at 6?", answer: "At my desk." }
pick:       { liar: 0, sentence: 1, evidence: 2 }
sure:       "Fairly sure"
result:     "cracked, fairly sure"
```

## Lifecycle

- **Created**: a case is created on "New case" (sealed key and public case). The mode is created on the first visit.
- **Changed**: questions and answers change as they are asked. A pick changes as the learner chooses. An accusation or verdict ends the case.
- **Finished**: an accusation adds a result to the finished list for the session. A verdict adds one to the Be the liar list.
- **Replaced**: "New case" (second tap when unfinished) discards the open case and its picks.
- **Deleted**: session deletion removes that session's saved data through the shared session component. No separate delete control was found.
- **Old records**: the finished list is kept for the open session. No retention period was found.
- **Exported**: none found.

## Links to other apps' data

- None. The app does not read other apps' records.

## Sent outside the app

- The setting and level, the witness accounts and secret (to the model), the learner's questions, story, and answers (to the model). The sealed answer key is returned to the browser only in encrypted form. See `architecture.md`.
