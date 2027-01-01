# Metronome: data

## Records this tool writes

None. The Metronome does not save anything.

- **No practice-log entry**: the component does not use the results hook and calls no save action.
- **No activity-log entry**: nothing is recorded as completed work.
- **No file or database write**: the page has no server action, no route handler, and no store.
- **No browser storage**: the speed, beats in a bar, and silent-bar settings are held in the component's state. They are lost when the page is left. Nothing is kept in local storage or in a database.

## Records this tool reads

None. The page renders without reading any stored data. The Create layout checks that the person is signed in before the page renders (`webui/src/app/(authenticated)/create/layout.tsx`), but that check reads the person's identity only, not any record.

## Lifecycle

- **Created**: not applicable.
- **Changed**: not applicable.
- **Deleted**: not applicable.
- **Exported**: not applicable; this tool has no export.
- **Retention**: not applicable; nothing is kept.

## Links to other apps' data

- **None**. The Music studio page lists this tool, and the Mind Gym page lists it as a drill, but neither reads anything from it.

## Example record

None. There is no stored record to show.

Settings that the screen holds while it is open (example values, not stored):

```json
{"bpm": 80, "beatsPerBar": 4, "silentEvery": 0}
```

The values are the screen's starting values. The code keeps them in component state only (`Metronome.tsx`, `useState` for `bpm`, `beats`, and `drop`).
