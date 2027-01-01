# Money (first step)

## Summary

Money (first step) helps a person find one first money step without entering any amounts. The page asks eight yes or no questions, one at a time. It stops at the first "no" (or "not sure"), and shows one first step, the reason for it, and a button to the money page where the person can act on it. The person can also add a money path to their path map, with the first stage drawn from the money template.

Nothing is stored by the questions. The only thing saved is a money path, when the person presses "Add a money path".

Terms used here:

- **Ladder**: the first step for a given "no". Each question points to one ladder step (for example "Know where your money goes").
- **Walk**: the order in which questions are asked. The walk stops at the first answer that is not yes.
- **Money path**: an entry on the person's path map (see [Path map](../path-map/README.md) and `/path/map`), with the goal "Look after my money".

## Where it is reached

- Personal category, "Start here", as **Money** (`/personal/money-first-step`). Board: `webui/src/features/navigation/lib/app-categories.ts`.
- URL: `/personal/money-first-step`.
- The page is the first tab of the Money area. The other tabs are "Practice month" (`/money/practice`), "Calculators" (`/personal/calculators`) and "My budget" (`/personal/budget`).
- Redirects from old addresses: none found in the code read.

## Sub-apps, tabs, and modes

- **Start** (this page): the eight questions and the first step.
- **Practice month** (`/money/practice`): practise a made-up month. Its own flow doc is not in this set.
- **Calculators** (`/personal/calculators`): see `../money-calculators/README.md`.
- **My budget** (`/personal/budget`): one month on one sheet. See `../budget/README.md`.
- **Add a money path**: a button in "Make it a goal". It adds a path to the Path map. It is not a separate app.

## Access

- The page is in the `(authenticated)` route group. The server page calls `validateIdentity()` before it renders.
- The money path is added by a server action that gets the owner from `validateIdentity()`.

## Exits and outcomes

- The result card links to the money page for the first step: "Open My budget", "Open Calculators" or "Open Practice month".
- "Add a money path" makes a path, then shows "Your money path is ready." with a link to the Path map.
- "Change last answer" and "Start again" let the person go back and redo the walk.

## Open questions

- The money topics are general information. The shared money note says: "General information, not financial, tax or legal advice. AI can be wrong. Rules differ by country, so check your country's official source." Shown on every money page.
- Not run in a browser. Layout at phone and desktop widths was read from code only.
- Whether the money path, once added, is also fed to the AI path advice was not traced.

## Index

- [architecture.md](architecture.md)
- [flow.md](flow.md)
- [design.md](design.md)
- [data.md](data.md)
- [requirements.md](requirements.md)
