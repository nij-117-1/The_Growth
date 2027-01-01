# Steganography Lab: data

## Stored records

### 1. Finished Find sets (server)

- **Name in code**: the stego record, namespace `gym.stego-record` (`webui/src/features/gym/stego/lib/store.ts`), on the shared user-data store.
- **Storage**: `<USER_DATA_DIR>/{username}/gym.stego-record.json`. `USER_DATA_DIR` defaults to `user-data` under `DATA_DIR`.
- **Owner key**: the signed-in username. Never taken from the browser.
- **Subject key**: each set can carry `masterSubjectId`. Reads and writes keep only the active subject's sets (`inSetScope`).
- **Limit**: 50 sets per subject. Adding a set drops the oldest one of that subject (`addSet`, `MAX_SETS` in `lib/record.ts`). Other subjects' sets are kept.
- **Write frequency**: once per finished Find set (after "See results"), and again on "Save again" after a failure.

Fields of one set (`StegoSetSchema`, `lib/record.ts`):

- `id`: text up to 64 characters. Set by the browser when the set is finished (a random id, or a fallback from the time and a random number).
- `at`: the finish time, as a text timestamp up to 40 characters. Set by the browser.
- `kinds`: the score by kind, with three keys: `zero-width` (Invisible characters), `whitespace` (Trailing spaces) and `clean` (Clean messages). Each holds `right` and `total`, whole numbers from 0 to 20, with `right` never above `total`. Set by the browser from `scoreSet`.
- `masterSubjectId`: the active subject, added by the store on save (`StoredSet` in `lib/record.ts`). It is not part of the checked schema.

The set holds no message text and no person's typed words. It holds the counts only.

### 2. Example set (made-up values)

```json
{
  "id": "example-set-1",
  "at": "2026-03-01T14:20:00.000Z",
  "kinds": {
    "zero-width": { "right": 2, "total": 3 },
    "whitespace": { "right": 2, "total": 2 },
    "clean": { "right": 3, "total": 3 }
  },
  "masterSubjectId": "example-subject"
}
```

The shape follows `StegoSetSchema` and `scoreSet` in `webui/src/features/gym/stego/lib/record.ts`. The numbers are made up.

### 3. The Find set in the browser (not saved until finished)

- The eight messages, the person's calls and the current position are held in the page while it is open. A reload builds a new set.
- The answer key (which messages are hidden, and by which method) is sent to the browser with the set, so answers can be shown at once. It is not saved.

### 4. The Hide tabs (not saved)

- The secret, the cover text, the result and the picture are held in the page and are not saved. The secret does not leave the browser.

### What is not stored

- Message text from the Find set.
- The secret typed in the Hide tabs.
- Pictures, cover text and results from the Hide tabs.
- The answer key, once the page is gone.

## Lifecycle

- **Created**: a set on "See results" in the Find tab.
- **Changed**: not changed after saving. "Save again" writes the same set again, with the same id.
- **Deleted**: not deleted by this app. Sets drop off when more than 50 exist for the subject (oldest first). Removing the whole record is not offered here.
- **Exported**: not offered. The Hide tabs offer copy and download of their own output only.
- **Old records**: sets with no subject are kept and listed when the subject scope allows it (see `inSetScope` in `lib/record.ts`).
