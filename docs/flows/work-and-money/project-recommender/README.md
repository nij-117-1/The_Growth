# Project Recommender

## Summary

Project Recommender is the app at `/work/projects`. It helps a person pick something hands-on to build and track it to done. It has three tabs. **My Projects** keeps the saved list, with a status, notes, search, sorting and undo. **Generate** asks the AI model for several project ideas for a topic, size and level, and keeps them on screen until the person saves the ones they want. **Blueprint** asks the AI model for one detailed spec for one skill, which can also be saved to My Projects.

Terms used in this doc:

- **Saved project**: an idea the person kept. It has a title, a description, key concepts, estimated hours, prerequisites, deliverables, stretch goals, a status and comments.
- **Status**: Not started, In progress, or Done. Setting Done records the date.
- **Generate session**: the ideas and form on the Generate tab, kept in this browser across reloads. A new list replaces the ideas.
- **Not for me**: a reason given for rejecting an idea (Too easy, Too hard, Not what I want, I already know this). The next requests avoid it.
- **Master subject**: the learning subject the person is working on. Saved projects belong to one subject, and saving needs one chosen.
- **Blueprint**: one detailed spec with a problem, what to build, stretch goals and how to prove it works.

## Where it is reached

- Navigation board: Work and money category, "Practise" group, as "Project Recommender" (`webui/src/features/navigation/lib/app-categories.ts`, line 122).
- URLs:
  - `/work/projects`: the page. Opens on My Projects.
  - `/work/projects?tool=generate`: opens on Generate.
  - `/work/projects?tool=blueprint`: opens on Blueprint.
  - `/work/projects/generate`: redirects to `/work/projects?tool=generate` (`webui/src/app/(authenticated)/work/projects/generate/page.tsx`).
  - `/work/projects?tool=ideas`: redirects to `?tool=generate` (`webui/src/app/(authenticated)/work/projects/page.tsx`). The catalogue's folded-apps list maps `?tool=ideas` and `?tool=blueprint` on this page to `/work/projects`, for saved board links (`webui/src/features/navigation/lib/app-categories.ts`, around lines 304 to 307).
- Redirects from old addresses:
  - `/learning/projects` and `/learning/projects/...` go to `/work/projects` and `/work/projects/...` (permanent, `webui/next.config.ts`, line 117). The catalogue legacy map also lists `/learning/projects` (`app-categories.ts`, around line 274).
  - `/learning/guides/project-blueprint` goes to `/work/projects?tool=blueprint` (temporary, `next.config.ts`, line 191).
  - `/learning/guides/suggest-projects` goes to `/work/projects?tool=generate` (temporary, `next.config.ts`, line 192).
- Linked from: the Generate empty state and the "Generate a project" button on an empty My Projects list. Job board skill links fall back to `/work/projects` ("Practice projects").

## Sub-apps, tabs, and modes

- **My Projects** (tab, default): the saved list. Two views: "One at a time" (cards with previous and next) and "List" (names and status, paged by ten). Opening a name in list view shows its details in a side sheet.
- **Generate** (tab): the form and the ideas. Uses AI. Ideas are not saved until the person presses "Save project" or "Save all".
- **Blueprint** (tab): a separate guided form and result. Uses AI. Its result can be saved to My Projects. It is a shared tool from the guides feature, shown here as a tab.
- Inside My Projects, each card has a folded edit form, comments, and delete. These are parts of the tab, not separate apps.

## Access

- Every page and action calls `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`). A signed-out visitor is sent to `/login`.
- Saved projects are scoped to the signed-in account and to the active master subject. Listing shows only the active subject's projects. Saving a new project needs an active subject; the message is "Choose a master subject first from the Learn page."
- Editing, deleting and commenting on a saved project check the owner and the subject on every write.
- The AI calls use the account's own AI settings and the per-user rate limit.

## Exits and outcomes

- "Generate a project" (empty My Projects) and "Generate" tab links.
- "View in My Projects" after a save from Generate (a link to `/work/projects`).
- "Copy brief" on an idea copies a plain-text brief for use elsewhere. Nothing is sent.
- "Not for me" removes an idea from the screen and sends the reason on the next request.
- The Progress summary's "Next up" or "Keep going" names the next project to pick up.
- No link leaves the app. Nothing is published.

## Open questions

- The catalogue calls the tabs "My Projects, Generate, Blueprint". The page matches this; the tab labels read "My Projects (n)", "Generate" and "Blueprint".
- No limit on the number of saved projects was found in the code (`webui/src/features/learning/projects/lib/db.ts`). Confirmed by reading; not run.
- Generate's ideas and form are kept in this browser, not on the server. Reloading keeps them, but a new browser or device does not see them. Confirmed by reading the storage key.
- The Blueprint tab's model call lives in the guides feature and was not read in full. Its request fields are listed here; its instructions are not described.
- Layout at phone widths was not run.

## Index

- [Architecture](architecture.md): parts, the three tabs, connections, AI calls.
- [Flow](flow.md): the tabs, the steps, and the page specification.
- [Design](design.md): layout, patterns, colour roles, interaction rules, exceptions.
- [Data](data.md): saved projects, the browser-kept ideas and form values, and their fields.
- [Requirements](requirements.md): numbered requirements with status and acceptance checks.
- Shared architecture: [webui architecture](../../../webui/architecture.md).
