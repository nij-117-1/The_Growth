# Money (first step): data

## Stored records

This page stores none of its answers. The eight answers live in the browser for as long as the page is open, and are lost on reload.

### Money path (`path.paths`, shared with the Path map)

- Storage: one per-user document, namespace `path.paths`, in the user-data folder under `DATA_DIR`.
- Owner key: the username from the session on the server.
- Written by: "Add a money path" only. The action keeps the current paths and adds one more if there is room.
- Read by: the Path map and the other path pages.
- Limit: 10 paths (`LIMITS.paths`). The path document also records which path is active; if none is active, the new path becomes active.

Fields of the new path (from `PathSchema` in `webui/src/features/path/types.ts`, filled by `addMoneyPathAction`):

- `id`: text, up to 64 characters. Set by the app.
- `goal`: text, up to 200 characters. Set to "Look after my money" by this page. Fixed.
- `field`: text, up to 80 characters. Set to "Money" by this page. Fixed.
- `pack`: the template group, `general` for this page.
- `country`: text, up to 60 characters. Empty for this page.
- `hoursPerWeek`: number or empty. Empty for this page.
- `stages`: the list of steps, up to the path's stage limit, built from the money template. The first stage is "See where it goes" (summary: "Know what comes in and what goes out before changing anything.").
- `stageId`: the stage the person is working on. The first stage chosen by the app.
- `aiDrafted`: false. The stages come from a fixed template, not a model.
- `sources`: empty for this page.
- `createdAt` and `updatedAt`: date-time text. Set by the app.

Example (made-up values, labelled "Example"). Shortened to the fields set by this page:

```
Example:
{
  "id": "q9w8e7",
  "goal": "Look after my money",
  "field": "Money",
  "pack": "general",
  "country": "",
  "hoursPerWeek": null,
  "stages": [
    { "title": "See where it goes", "summary": "Know what comes in and what goes out before changing anything." }
  ],
  "stageId": "(id of the first stage)",
  "aiDrafted": false,
  "sources": [],
  "createdAt": "2026-01-10T10:00:00.000Z",
  "updatedAt": "2026-01-10T10:00:00.000Z"
}
```

The "stages" entries in the example show only the title and summary; each stage also has an id and other fields set by the stage builder (not read in full).

### Not stored

- The eight answers.
- The ladder step the walk reached.
- Any amounts. The page does not ask for any.

## Lifecycle

- **Created**: when the person presses "Add a money path" and there is room and no path with that goal exists.
- **Changed**: the path is changed on the Path map, not here.
- **Deleted**: on the Path map. Not from this page.
- **Exported**: not checked.
- **Old records**: not applicable to this page.

## Links to other apps' data

- The Path map (`/path/map`) and the rest of the path area read the same document. See the path docs for their fields.
- The budget, calculators and practice month have their own stores (see their folders).
