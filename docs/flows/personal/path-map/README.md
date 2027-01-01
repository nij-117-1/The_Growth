# Path map

## Summary

The Path map turns a goal into a **path**: an ordered list of **stages** from where the person is now to the top of their field. Each stage has **checkpoints** the person ticks off. The person either writes the stages from a starter template, or asks the AI to draft them using a web search. They can then change every stage, tick checkpoints, and choose which stage they are working on now.

A person can keep up to 10 paths and switch between them. The active path is shown on this page; the others appear as buttons.

## Where it is reached

- Navigation: the **Path** area (`webui/src/config/navigation-areas.ts`, item "Path map" with the map icon) and the Personal map, Tools group (`webui/src/features/navigation/lib/app-categories.ts`).
- URLs:
  - `/path/map`: shows the active path, or the setup form when there is none.
  - `/path/map/new`: the setup form for another path. It is reached from "New path" on the page.
- Route files: `webui/src/app/(authenticated)/path/map/page.tsx` and `webui/src/app/(authenticated)/path/map/new/page.tsx`. The route group `(authenticated)` is not in the URL.
- Links into this page: the Situations, Known, Today and Money start pages link to `/path/map` ("make your path", "Open path map", "Open the path map").
- Redirects from old addresses: none found for `/path/map`.

## Sub-apps, tabs, and modes

- **Setup form** (`/path/map`, when no active path, and `/path/map/new`): create a path by AI draft or by template. Shares the same data file.
- **Path view** (`/path/map`, with an active path): stages, the "Your next step" card, and the manage panels. Shares the same data file.
- **Edit stages** mode: replaces the stage list with an editor. Nothing is saved until "Save changes".
- **Draft again with AI** (inside "Draft again with AI", in the manage panel): replaces all stages with a new draft.

## Access

- Both pages call `validateIdentity()` and read only that person's path file.
- Every action in `webui/src/features/path/map/actions.ts` calls `validateIdentity()` itself.
- AI features need the person's AI setup. The draft resolves the model first (`getLlmForCurrentUser`), so a missing setup fails before any search is sent.

## Exits and outcomes

- A path is saved with its stages. The person can then follow the checkpoints on "See what to do today" (the My Path today screen, `/path`).
- A path can be shared with a coach in Coach circle (`/path/coach`). Sharing is done there, not here.
- Deleting a path also removes its coach access, its results, its saved feedback and its completed-today marks (see `architecture.md`).

## Open questions

- The AI draft calls a web search service and a model. The search endpoint and the model provider were not traced beyond the function names in `features/learning/resource-suggestor/lib/web-context.ts` and `features/ai/lib/llm.ts`.
- The draft was not run. Stage quality, link checks and the 25-second search budget were read from code only.
- The starter templates (`features/path/map/lib/templates.ts`) were not read line by line. Their wording is not quoted here.
- Layout at phone widths was checked by reading classes only.

## Index

- [architecture.md](architecture.md): parts, request path, AI calls, connections.
- [flow.md](flow.md): both pages, steps, and on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): stored records and fields.
- [requirements.md](requirements.md): numbered requirements.

Related apps: [Promise Land](../promise-land/README.md) (path goals can be added there), [Coach circle](../coach-circle/README.md), [Money](../money/README.md) (money goals use a separate path template), [Body and recovery](../body-and-recovery/README.md).

Architecture reference: [webui architecture](../../../webui/architecture.md).
