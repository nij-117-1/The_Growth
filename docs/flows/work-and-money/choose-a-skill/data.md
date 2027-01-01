# Choose a skill: data

## Stored records

None. The page writes nothing to the server, the user-data folder or the browser's saved storage. Its answers exist only in the page's memory and are lost on reload.

Confirmed by reading: `webui/src/features/career/components/Chooser.tsx` uses React local state only. It does not use the persisted-state hook, the user-data store or any server action.

## Fixed data in code

The ideas are a fixed list in `webui/src/features/career/lib/chooser.ts` (`OPTIONS`). Each idea has:

- `name`: the idea's name shown as a heading.
- `interest`: one of `computers`, `people`, `words`, `hands`. The label is "Computers", "People", "Words and ideas" or "Making or fixing things".
- `hours`: a rough weekly time, 3 or 5.
- `costs`: true or false. True when a first trial may need tools or materials that cost money.
- `trial`: the one-week trial text.

Ideas with `costs` set to true are hidden unless the person ticks "I can spend a little on materials". There are two such ideas: "Cooking" and "Sewing and repair".

### Example (made-up values, shape only)

```json
{
  "name": "Example idea",
  "interest": "computers",
  "hours": 3,
  "costs": false,
  "trial": "Do one small task for a week and write down what happened."
}
```

## Lifecycle

- **Created**: not applicable.
- **Changed**: not applicable; the list changes only when the code changes.
- **Deleted**: not applicable.
- **Exported**: not applicable. Copy and download are not offered.
- **Old records**: not applicable.
