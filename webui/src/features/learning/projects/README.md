# Projects (`/learning/projects`)

Purpose: pick something to build and track it to done.

- **My Projects**: the saved list, with status, notes, edit, search and undo.
- **Generate**: several ideas to choose from.
- **Blueprint**: one detailed spec for one skill (`features/learning/guides`), which can be saved to My Projects.
- Actions return `{ ok, data | error }`, so messages reach the screen in production.
- Model text is cut to the stored limits before saving (`lib/clamp.ts`).
