# Bias Trainer: data

## Stored records

### 1. Draft (the form and the open round)

- Name: the bias draft, key `practice.bias-inoculator.v1`.
- Storage: this browser's local storage. The page does not use the server sessions, so the draft stays on this device.
- Owner key: the browser.
- Write frequency: on each change of the form or the open round, after a short pause.
- The status line reads "Draft saved locally" (no session) from the shared draft control (`DraftStatus.tsx`).

Fields of the form:

- `user_interest`: text, 1 to 200 characters after trimming. Default "Trading". Required for a scenario. Set by the person. The field of interest.
- `target_bias`: text. Default "random". Allowed: `random` (shown as "Surprise me"), `anchoring`, `availability`, `confirmation`, `sunk_cost`, `framing`. Set by the person.
- `gut_answer`: text, up to 2000 characters. Default empty. Set by the person.
- `sure`: text. Empty, or `guess`, `fairly`, `certain`. Set by the person.
- `guess`: text. Empty, or one of the five biases. Set by the person.

Fields of the open round (kept with the draft):

- `id`: text, a random id made in the browser.
- `interest`: text. The field of interest used.
- `source`: `ai` or `example`.
- `target_bias`: one of the five biases. Set by the model, or by the written example.
- `scenario_setup`, `intuitive_trap`, `rational_analysis`, `real_world_application`: text. Set by the model, or by the written example.
- `status`: text, "success".
- `hidden`: yes or no. True when "Surprise me" was used.
- `revealed`: yes or no. True after the person locks in or reveals.
- `answer`, `sure`, `guess`, `caught`: as in the record below, before the round is saved.

### 2. Personal record (rounds)

- Name: the bias record, namespace `practice.bias-record`.
- Storage: the user-data folder under the app data folder (`DATA_DIR`, or `USER_DATA_DIR`), as `practice.bias-record.json` in a folder for the account.
- Owner key: the signed-in username.
- Scope: each round is tagged with the active master subject at save time. The page shows only the rounds for the active subject.
- Cap: at most 100 rounds per subject (`MAX_ROUNDS`). The oldest rounds of that subject are dropped when the cap is passed.
- Write frequency: one write per save (lock in, verdict, or re-save) and one per delete.

Fields of one round:

- `id`: text, 1 to 64 characters. Set by the browser.
- `at`: text, up to 40 characters. An ISO time set in the browser when the round is saved. The first save time is kept on later saves.
- `interest`: text, up to 200 characters. Set by the person.
- `source`: `ai` or `example`. Set by the app.
- `target_bias`: one of the five biases. Set by the model, or by the written example.
- `scenario_setup`, `intuitive_trap`, `rational_analysis`, `real_world_application`: text, up to 8000 characters each. Set by the model, or by the written example.
- `answer`: text, up to 2000 characters. The gut answer. Set by the person. Empty when the round was revealed without answering.
- `sure`: one of `guess`, `fairly`, `certain`, or empty (null). Set by the person. Labels: "A guess", "Fairly sure", "Certain".
- `guess`: one of the five biases, or empty (null). The bias the person named, when the round was hidden. Set by the person.
- `caught`: yes, no, or empty (null). The person's verdict. Yes means "Yes, it got me"; no means "No, I saw through it". Set by the person.
- `masterSubjectId`: text or empty. Set by the server from the active subject.

Allowed values and ranges come from `features/practice/bias-inoculator/lib/record.ts` and `types/index.ts`.

## Example

Example (made-up values):

```
practice.bias-record.json
  rounds: [
    {
      id: "9f3k2",
      at: "2027-01-01T10:15:00.000Z",
      interest: "Trading",
      source: "ai",
      target_bias: "anchoring",
      scenario_setup: "(the situation text)",
      intuitive_trap: "(the trap)",
      rational_analysis: "(the analysis)",
      real_world_application: "(the tip)",
      answer: "Sell at the price I paid.",
      sure: "fairly",
      guess: null,
      caught: true,
      masterSubjectId: "(subject id)"
    }
  ]
```

## Lifecycle

- **Created**: the record file is created on the first save. Before that, the page reads an empty record.
- **Changed**: on each save (lock in, verdict, re-save after a failure). The first save time and subject are kept when a round is saved again.
- **Deleted**: a round is removed by the delete action, for the active subject only. Rounds of other subjects are not touched.
- **Unreadable rounds**: a round that no longer matches the schema is skipped on read and kept in the file (not deleted).
- **Draft**: cleared by the draft control, or when a new scenario starts. "Change field or bias" drops the open round from the draft.
- **Exported**: the revealed view has Copy and Download for one round as text (shared control). No export of the whole record is found.
- **Old records**: rounds stored without a subject belong to the first subject the person creates.

## Links to other apps' data

- None. This app does not read or write the Think progress or the practice log.
