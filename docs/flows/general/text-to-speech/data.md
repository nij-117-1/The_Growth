# Text to Speech: data

## Stored records

### 1. Speech history (server, one list per person)

- **Name:** the read-aloud history, namespace `text-to-speech`.
- **Storage:** one JSON file in the app data folder: `<user-data folder>/<username>/text-to-speech.json`. The user-data folder is `USER_DATA_DIR` if set, otherwise `DATA_DIR/user-data`.
- **Owner key:** the signed-in username, from `getCurrentIdentity()` on the server. The browser cannot choose it.
- **Write frequency:** one write per reading that the browser starts (a new reading, or **Read again**), and one write when the history is cleared. Each append is a locked read-modify-write, so two quick readings cannot drop each other's entry.
- **Size:** at most 30 entries. The oldest entry is dropped when a 31st is added.

The file holds a plain list of entries (no wrapper object).

Fields of one entry:

- **id**: text, required. A short unique id made from the time and a random part (for example `lx3k2a9-4f2c1b`). Set by the app.
- **text**: text, required. The text that was read aloud, stored as typed (spaces at the ends are not removed), up to 4,000 characters. Set by the person (typed or pasted, or from a sample).
- **voice**: text. The name of the voice the browser used (for example the voice's display name), or **System default** when no voice was chosen. Stored up to 200 characters. Set by the app from the browser's choice. Empty text is allowed when an older entry has no voice.
- **createdAt**: text, ISO date and time. Required. Set by the app when the reading was recorded.

Rules applied to the list:

- **Duplicates:** a reading whose text and voice match an entry already in the list moves that entry to the top (with a new time and id) instead of adding a second copy.
- **Reading an old record:** records without an id or text are dropped when the list is read (the app keeps only entries with a text and an id).

### 2. Browser preferences (this browser only)

- **Voice choice:** key `tools.text-to-speech.voice.v1`. The voice's identifier in the browser, or the default value for the system voice. A voice this device no longer has falls back to the system default.
- **Speed choice:** key `tools.text-to-speech.rate.v1`. One of `0.75`, `1`, `1.25`, `1.5`, `2`. Anything else is shown as `1`.
- Both are kept in the browser's local storage (through the shared `usePersistedState` hook, which may add a prefix for the active subject) and are not sent to the server.

### 3. Text box (not stored)

The text in the box is held in the page only. A reload clears it.

## Example record

This is an **Example** list with one entry, with made-up values:

```
[
  {
    "id": "lx3k2a9-4f2c1b",
    "text": "Good morning. Your meeting starts at ten.",
    "voice": "System default",
    "createdAt": "2027-01-01T08:30:00.000Z"
  }
]
```

## What is sent out

- **To the browser's speech engine:** the text being read, and the chosen voice and speed. A local voice keeps the text on the device. A voice marked **online** sends the text to that voice's provider.
- **To the server:** the text and voice name, when a reading is saved, and the request to clear or load the history. No outside service gets the history.

## Data received

- The history list, returned to the page for display.

## Lifecycle

- **Created:** an entry on each reading the browser starts (and on **Read again**).
- **Changed:** an existing entry moves to the top when its text and voice match a new reading.
- **Deleted:**
  - The whole list is cleared by **Clear recent speech** (after the second press). The file is written with an empty list.
  - Entries are dropped automatically when the list passes 30 entries.
  - There is no delete for a single entry.
- **Exported:** none. The history cannot be downloaded from the page.
- **Old records:** an older entry without an id or text is dropped when the list is read.

## Links to other apps' data

None.

## Open questions

- The stored text can be personal (the person chooses what to read). It is kept in the person's data folder with no retention period set in the code beyond the 30-entry limit.
- Whether the voice name is stored exactly as the browser reports it was read from code; the values on a real device were not seen.
