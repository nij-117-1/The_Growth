# Language Roleplay: data

This file lists every stored record the app reads or writes. Terms:

- **Store**: a JSON file kept for one signed-in user in the app data folder. The folder is set by `USER_DATA_DIR` and defaults to `DATA_DIR/user-data`. The file name is `<namespace>.json` inside `<username>/`.
- **Session**: a named workspace for this tool. Its saved values live in a session file (see record 2).
- **Owner key**: the value that decides whose record it is. It always comes from the signed-in identity on the server.

## Record 1: saved personas

- **Store**: `linguistic.roleplay-roles.json` in the user's folder (namespace `linguistic.roleplay-roles`).
- **Owner key**: the username from `getCurrentIdentity()` on the server (`webui/src/features/linguistic/roleplay/actions/roles.ts`).
- **Shape**: one JSON object. Each key is a persona key (the name in lower case, with spaces replaced by underscores). Each value is a persona record.
- **Write frequency**: when the learner saves a new persona, edits one, or deletes one. Rare.
- **Fields of each persona record**:
  - `name`: string. The persona's name as the learner typed it (trimmed). Required. Up to 200 characters when saved. Not case-sensitive for uniqueness, because the key is lower case. Cannot change after saving. Set by the person, or by the AI draft until the person saves it.
  - `prompt`: string. The character text that the AI follows. Required. Up to 5000 characters when saved. Starts with "You are…" by convention, and may include a line "Goal for the learner: …". Set by the person, or by the AI draft until the person saves it.
- **Key rules**:
  - The key is derived from `name` (lower case, spaces become underscores). "Captain Bob" and "captain_bob" are the same persona.
  - Entries that do not match the record shape are skipped when the file is read. A file that cannot be read throws, so a later write does not replace it.

Example (made-up values):

```
Example
linguistic.roleplay-roles.json
{
  "my_landlord": {
    "name": "My landlord",
    "prompt": "You are my landlord. You are friendly but careful with money.\nGoal for the learner: ask for the heating to be repaired."
  }
}
```

## Record 2: the roleplay session file

- **Store**: `sessions-linguistic.roleplay.json` in the user's folder. Written by the shared session storage for the tool id `linguistic.roleplay` (`webui/src/features/sessions/lib/session-repo.ts`).
- **Owner key**: the username from the server identity.
- **Shape**: an object with two parts:
  - `sessions`: a list of session records.
  - `data`: an object keyed by session id. Each value is an object of key → text.
- **Write frequency**: after each change to the chat, the settings or the draft. Writes wait 300 ms after the last change (debounce, from `usePersistedState`). A chat turn writes the learner's line and then the reply.
- **Session record fields**:
  - `id`: string. Letters, digits, `_` and `-`, up to 40 characters. Set by the app.
  - `name`: string. Default "New session". Set by the learner on rename. The shared session code can also derive a name; whether that happens for this app was not traced (see Open questions in [README.md](README.md)).
  - `createdAt`: string (ISO 8601 date and time). Set when the session is created.
  - `updatedAt`: string (ISO 8601 date and time). Set on every change.
  - `masterSubjectId`: optional string. Set on learning tools to the master subject they were made under.
- **Values in `data[<session id>]`**: each value is JSON text. The keys this app uses:
  - `linguistic.roleplay.settings.v1`: the roleplay settings (record 2a).
  - `linguistic.roleplay.history.v1`: the chat (record 2b).
  - `linguistic.roleplay.draft.v1`: the text in the message box that has not been sent. It is stored as JSON text too, so a draft is a JSON string.
- **Limits**: 100 sessions per tool; one value up to 2 MB; one session up to 8 MB; key names up to 200 characters.

### Record 2a: settings (`linguistic.roleplay.settings.v1`)

- `level`: text. The learner's CEFR level (for example `B1`). Default `B1`. Set by the level control, or from the saved language profile (record 5).
- `system_prompt`: text. The persona text sent with every line. Set by the scene choice, or by editing "Who you are talking to". Default: the text of the first built-in scene.
- `seed`: text. A random session seed, sent with every line to keep the character steady. Empty until the first line, then generated. Reset to empty by "Restart scene" and when a new scene is loaded.
- `additional_instructions`: text. Extra instructions for the character, up to 1000 characters. Optional; empty by default.
- `scene_title`: optional text. The name of the loaded scene. Empty after the persona text is edited by hand, so the screen shows "Your own scene".

### Record 2b: chat (`linguistic.roleplay.history.v1`)

A list of messages, in order. Each message has:

- `role`: text. Either `user` (the learner) or `assistant` (the character). Set by the app.
- `content`: text. The message. For the learner, up to 2000 characters. For the character, the reply text.
- `feedback`: optional. The coach note for the character's reply. Missing on the learner's messages. Fields:
  - `linguistic_critique`: text. Feedback on the learner's latest line, in the learner's native language. Default empty.
  - `fluency_score`: whole number from 1 to 10. The score for the learner's latest line. Default 1.
  - `suggested_strategies`: list of text, up to three items. Better ways to say the line. Default empty list.
  - `is_goal_achieved`: true or false. Whether the scene's goal is reached. Default false.
- `reading`: optional text. The romanised reading of the character's line, when the target language is not written in Latin script. Missing on older chats.
- `translation`: optional text. The character's line in the learner's native language. Missing on older chats.
- `language`: optional text. The target language when the message was written. Missing on older chats.

Who sets each field: the learner sets `content` on their lines. The model sets `content`, `reading`, `translation` and `feedback` on the character's lines. The app sets `role` and `language`.

## Record 3: learner mistake memory (written by this app)

- **Store**: `linguistic-memory.json` in the user's folder (namespace `linguistic-memory`). Also read by other linguistic tools; those tools are not traced here.
- **Owner key**: the username from the server identity.
- **Write frequency**: once per reply where the coach offers a corrected line that differs from the learner's line.
- **Written by**: `recordMistake` in `webui/src/features/linguistic/memory/store.ts`, called from the chat action. It adds to the list `mistakes`.
- **Fields of each mistake**:
  - `language`: text. The target language. Set from the learner's saved pair.
  - `wrong`: text. The learner's line, trimmed, up to 500 characters.
  - `right`: text. The corrected line, in the target language. At least one character, up to 500.
  - `note`: text. A short explanation in the learner's native language, up to 500. May be empty.
  - `activity`: text. Always `roleplay` for this app.
  - `count`: whole number, at least 1. How many times this correction has come up. Goes up by 1 when the same language and corrected line come up again.
  - `lastAt`: text (ISO 8601 date and time). When the correction was last recorded.
- **Limits and order**: up to 200 mistakes. The most recent is first. The oldest is dropped when the limit is reached.
- **Other fields in the same file** (`practice`) belong to other tools. This app does not write them.

Example (made-up values):

```
Example
{
  "language": "French",
  "wrong": "Je veut un café",
  "right": "Je voudrais un café",
  "note": "Use the conditional for a polite request.",
  "activity": "roleplay",
  "count": 2,
  "lastAt": "2027-01-01T10:30:00.000Z"
}
```

## Record 4: My Words (written by this app)

- **Store**: `linguistic-words.json` in the user's folder (namespace `linguistic-words`). Read and changed by the My Words screens.
- **Owner key**: the username from the server identity.
- **Write frequency**: when a corrected line is not already in the list. Existing words are not added again.
- **Written by**: `recordMistake`, which calls `addWords` (`webui/src/features/linguistic/words/lib/words.ts`). The source is the value `mistake` in the list of word sources.
- **Fields set by this app on a new word**:
  - `language`: text. The target language.
  - `text`: text. The corrected line (from `right`), 1 to 500 characters.
  - `meaning`: text. The explanation (from `note`), or the corrected line when there is no note. 1 to 1000 characters.
  - `source`: text. `mistake`.
- **Fields the app fills in by default** (see `addWords`):
  - `id`: text. A new random id.
  - `box`: whole number. 0 for a new word. The word's place in the review schedule (the name is the only source for the meaning; the My Words screens were not read).
  - `dueAt`: text (ISO 8601 date and time). The time the word is next due. Set to the creation time.
  - `timesAsked`: whole number. 0.
  - `timesCorrect`: whole number. 0.
  - `lastAskedAt`: text (ISO 8601 date and time) or null. null for a new word.
  - `createdAt`: text (ISO 8601 date and time). The creation time.
- **Limit**: 2000 words. When the list is full, the add fails; the error is logged and the reply is still shown.

## Record 5: language profile (read only)

- **Store**: `language-profiles.json` in the user's folder (namespace `language-profiles`), owned by the language profiles feature.
- **Read by**: the chat and scene actions, through `getChosenLanguagePairForCurrentUser()`; the page through `useLanguagePair()`.
- **Fields this app reads**:
  - `nativeLanguage`: text. The learner's own language, used for the translation and the coach notes.
  - `targetLanguage`: text. The language being learned, used for every reply.
  - `level`: text. The saved CEFR level; the page copies it into the level control.
- **This app does not write this record.** Changes are made in the Linguistic hub (`/linguistic`).

## Browser-only values

- `linguistic.level-applied.roleplay` in the browser's local storage: the last saved level applied to this page on this device. Written so the level is applied once per change (`useFollowLevel`). Not sent to the server.
- The persisted values above are kept in local storage only when the page is not inside a session. This page is always inside a session, so the values go to the session file (record 2). If the server cannot be reached, the shared session layer falls back to this device (see Open questions in [README.md](README.md)).

## Lifecycle

- **Personas**
  - Created when the learner saves a new persona.
  - Changed when the learner saves an edited character text. The name cannot change.
  - Deleted on the second tap of "Delete". There is no undo.
  - Chats that already started keep their text after a persona is deleted (the page says so, and the chat's own settings hold the text).
- **Sessions and chats**
  - Created by "New session" or by the app's first use.
  - Changed on each message, each scene change and each restart. "Restart scene" clears the chat, the draft and the seed, but keeps the settings.
  - Deleted with the session. Deleting the last session leaves a fresh empty one.
  - "Undo" after a scene change works from memory only; it is not stored, and a reload loses it.
- **Mistakes and words**
  - Added by each correction. Repeated corrections raise `count` in the mistake memory; the word is not added twice.
  - Not removed by this app. Deleting a session does not remove them.
  - Mistakes fall off the end of the list after 200.
  - Words stay until the learner removes them in the My Words screens (not traced here).
- **Old records**
  - Chats saved before `reading`, `translation` and `language` existed still load; those fields are simply empty.
  - Entries in the persona file that do not match the record shape are skipped when read.
- **Export**
  - "Copy chat" copies the chat to the clipboard as Markdown. Nothing is written to a file.
  - There is no export of personas, sessions or words from this app.

## Links to other apps' data

- Reads the language profile (record 5), written by the language profiles feature.
- Writes the mistake memory (record 3) and My Words (record 4). Both are also used by other linguistic screens; see [My Words](../my-words/README.md) for the word list.
- Uses the list of daily-life places (a fixed list, not user data) for `?place=` scenes.
