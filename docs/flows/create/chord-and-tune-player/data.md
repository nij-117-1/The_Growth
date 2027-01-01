# Chord and tune player: data

## Records this tool writes

None. The Chord and tune player does not save anything.

- **No practice-log entry**: the component does not use the results hook and calls no save action.
- **No activity-log entry**: nothing is recorded as completed work.
- **No file or database write**: the page has no server action, no route handler, and no store.
- **No browser storage**: the typed text for each tab, the speed, the Repeat setting, and the Put back copy are held in component state. They are lost when the page is left. Nothing is kept in local storage, in IndexedDB, or in a database.

## Records this tool reads

None. The page renders without reading any stored data. The Create layout checks that the person is signed in before the page renders (`webui/src/app/(authenticated)/create/layout.tsx`), but that check reads the person's identity only.

## Lifecycle

- **Created**: not applicable.
- **Changed**: not applicable.
- **Deleted**: not applicable.
- **Exported**: not applicable; this tool has no export.
- **Retention**: not applicable; nothing is kept after the page is left.

## Links to other apps' data

- **None**. The Music studio page lists this tool, and the Mind Gym page lists it as a drill, but neither reads anything from it.

## Example record

None. There is no stored record to show.

Screen state while the page is open (example values, held in memory only):

```json
{"tab": "chords", "text": "C Am F G", "speed": 100, "repeat": false}
```

The values are the screen's starting values (`ChordPlayer.tsx`, `useState`).
