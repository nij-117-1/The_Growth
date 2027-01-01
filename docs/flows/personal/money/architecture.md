# Money (first step): architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/personal/money-first-step/page.tsx`): a server page. Checks the person, and renders the shell with the start check inside it. Reads no data.
- **MoneyShell** (`webui/src/features/money/components/MoneyShell.tsx`): the page title, the intro line, the row of four Money tabs, the children, and the shared money note.
- **StartCheck** (`webui/src/features/money/components/StartCheck.tsx`, browser): the walk. Holds the list of answers in memory, moves focus to each new question or result, and calls the add-path action.
- **check.ts** (`webui/src/features/money/lib/check.ts`, pure): the eight questions, the five ladder steps, and the walk rule (`walkCheck`).
- **topics.ts** (`webui/src/features/money/lib/topics.ts`, pure): the shared money note and the rule that tells a money goal from a career goal.
- **actions.ts** (server action `addMoneyPathAction`): adds one money path to the path document, unless one with the same goal already exists or the path limit is reached.
- **Path helpers** (`webui/src/features/path/map/lib/templates.ts`, `stages.ts`; `features/path/lib/store.ts`; `features/path/types.ts`): choose the stages for the goal and store the path.

## Server and browser split

- The questions, the walk and the results are computed in the browser. No answer is sent to the server.
- The server is used only when the person presses "Add a money path". The server checks the current paths, adds the new one if there is room, and returns a short result.
- Why it matters: the questions can be answered and changed without any record being made.

## Request path

```
Page → validateIdentity → MoneyShell → StartCheck (browser state only)
Add a money path → addMoneyPathAction → validateIdentity → updatePaths (path.paths) → buildStages from the money template → return ok or message
```

## Connections to other apps

- **Path map** (`/path/map`): the money path appears there. The link "Open the path map" goes there.
- **Money tabs**: Practice month, Calculators and My budget, each in its own folder.
- **Activity log**: not used by this page.

## AI and external calls

- No model call on this page. The check, the walk and the results are fixed text.
- The path map can draft stages with a model in other flows. This page does not use that route; its stages come from a fixed money template.
- No outside service is called from this page.
- Personal data: only the path created (its goal text and stages). Answers to the questions are not stored. **eu-compliance-review applies** to the path data (the path is personal data stored per account).
