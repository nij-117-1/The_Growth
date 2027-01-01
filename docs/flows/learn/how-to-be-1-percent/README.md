# How to Be 1%

## Summary

How to Be 1% helps a person practise a field the way its most accomplished people do. The person answers four questions, talks with a coach, and gets a 4-week plan with one 20 to 30 minute action for each day. The page title is "How to Be 1%". The browser title is "How to Be 1% | Learning".

The page's own introduction reads: "Practise the way the best in your field do. A coach turns what they do into a 4-week plan and one 20 to 30 minute action for today, and you change it as you go."

Glossary used in this app:

- **Path:** one saved coaching session for one field. It holds the answers, the coach chat, the plan versions and the practice days. A path is saved under the active master subject.
- **Coach:** the AI conversation that reflects the answers, asks at most one follow-up question at a time, and says when a plan can be built.
- **Plan:** seven Markdown sections (see the plan section list in `flow.md`), written by the AI and editable by the person.
- **Plan version:** a saved copy of the plan. Up to 20 are kept (`MAX_VERSIONS`).
- **Daily action:** the 20 to 30 minute action in the plan's "Your daily action" section, with a one-tap check-in for today.
- **Practice day:** a calendar day, in the person's own time zone, that the person marked "I did it today".

## Where it is reached

- Navigation board: Learn category, listed as `/learn/how-to-be-1-percent` (`webui/src/features/navigation/lib/app-categories.ts`).
- URLs:
  - `/learn/how-to-be-1-percent`: the start page. With no path open, it shows the start form and the "How a path works" guide, and the saved paths when there are any.
  - `/learn/how-to-be-1-percent?session=<id>`: one path, the workspace with the Coach and Plan views.
- Page files: `webui/src/app/(authenticated)/learn/how-to-be-1-percent/page.tsx` (server, loads the list) and the client component `webui/src/features/learning/one-percent/components/OnePercentPage.tsx`.
- Old addresses, from `webui/next.config.ts`: `/learning/how-to-be-1-percent/:path*` redirects permanently to `/learn/how-to-be-1-percent/:path*`.
- Links in: the Learn category, and the hub's "When to use a map" text in Maps & Skills ("How to Be 1% tells you what to practise in a field.").
- Links out: "Map this" (`MapThisButton`) opens a Maps & Skills map from the path (`source` module `one-percent`).

## Sub-apps, tabs, and modes

- **Start form** (no `?session=`): four groups of fields, described in `flow.md`.
- **Saved paths list** (no `?session=`, when at least one path exists for the active subject): a list of paths, most recently updated first. The list's own text was not read (see Open questions).
- **Workspace** (`?session=<id>`): two views, chosen with a two-button group labelled "Choose what to show": **Coach** (`view=chat`) and **Plan** (`view=plan`). The Plan button reads "Plan (not yet)" until a plan exists.
- **Today's practice** card: above the two views, with the one-tap check-in.
- **Journey steps**: a progress strip on each path, showing the next step.

## Access

- Every path action (`startOnePercentAction`, `listOnePercentSessionsAction`, `getOnePercentSessionAction`, `sendOnePercentMessageAction`, `updateOnePercentFormAction`, `buildOnePercentPlanAction`, `proposeOnePercentRevisionAction`, `saveOnePercentPlanAction`, `restoreOnePercentVersionAction`, `setOnePercentPracticeAction`, `deleteOnePercentSessionAction`) gets the owner from `validateIdentity()` on the server. The browser never sends an owner.
- A path is only returned when it belongs to the signed-in person and to the active master subject (`inMasterSubjectScope`, `getMasterSubjectScope`). Any other path reads as "not found".
- The start page shows "Choose a master subject first from the Learn page. Your paths are saved under it." when no subject is active.
- The app runs on the learning layout (`learn/layout.tsx`), which checks identity for the whole section.

## Exits and outcomes

- "Start coaching" opens the new path's workspace at `?session=<id>`.
- "Back to paths" and "All paths" return to the list.
- "Edit answers" changes the form for the path; "Rewrite plan for new answers" builds a new plan from the edited answers.
- Deleting a path removes its chat, its plan history and its practice days. The dialog is confirmed first.
- Plan changes (edit, accept, restore) go through the version list and can be reversed by restoring an earlier version.

## Open questions

- The saved-paths list and its delete dialog were read only for their strings in `OnePercentPage.tsx`. Its full layout was not run.
- `lib/prompts.ts` sets the coach's honesty rules (no promised results or ranks, no invented facts or links). The rules are prompt instructions. Whether the replies follow them was not tested.
- The workspace's loading and empty states were read from the component's strings only.

## Index

- [architecture.md](architecture.md): the parts, the server actions, the stores and the AI calls.
- [flow.md](flow.md): the start form, the coach, the plan, the daily action and the deletes, with their on-screen text.
- [design.md](design.md): layout, patterns, and interaction rules.
- [data.md](data.md): the stored path record and its fields.
- [requirements.md](requirements.md): the requirements and their status.

Related apps: [Maps & Skills](../maps-and-skills/README.md), [Topic of the Day](../topic-of-the-day/README.md), [Key Points](../key-points/README.md), [Adaptive Tutor](../adaptive-tutor/README.md).

Shared architecture: [../../../webui/architecture.md](../../../webui/architecture.md).
