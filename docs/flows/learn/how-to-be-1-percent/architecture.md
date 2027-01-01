# How to Be 1%: architecture

## The parts

Page (`webui/src/app/(authenticated)/learn/how-to-be-1-percent/page.tsx`): a server component with `dynamic = "force-dynamic"`. It calls `listOnePercentSessionsAction()` and renders `OnePercentPage` inside `Suspense`. Its metadata is "How to Be 1% | Learning".

Start and list (`webui/src/features/learning/one-percent/components/OnePercentPage.tsx`): a client component. With no `session` query value it shows the start form (`StartForm.tsx`) and the guide (`PathGuide.tsx`), or the saved paths (`SavedPaths`) when any exist. With a `session` value it renders `OnePercentWorkspace`. Its `key` is the session id, so switching paths resets the workspace.

Workspace (`components/OnePercentWorkspace.tsx`): loads one path, holds the view choice (Coach or Plan), the check-in, the edit-answers form and the revision notices. It renders:

- `TodayCard.tsx`: today's practice and the one-tap check-in.
- `JourneySteps.tsx`: the progress strip.
- `CoachChat.tsx`: the conversation with the coach and the "Build my plan" button.
- `PlanPanel.tsx`: the seven plan sections, the coach's proposals, the version list and the "Ask the coach" box.
- `SectionDiff.tsx`: the before and after text of a proposed change.
- `MapThisButton` from Maps & Skills: opens a map from the path.

Pure logic (`webui/src/features/learning/one-percent/lib/`):

- `prompts.ts`: the three instruction texts: `COACH_INSTRUCTIONS`, `PLAN_INSTRUCTIONS`, `REVISE_INSTRUCTIONS`.
- `journey.ts`: the steps shown in the progress strip.
- `practice.ts`: adds or removes a practice day. Days are sorted, without duplicates, and the newest `MAX_PRACTICE_DAYS` (400) are kept.
- `versions.ts`: the plan version list. Newest first; the first entry is the current plan. Up to `MAX_VERSIONS` (20) are kept.
- `diff.ts`: the section-by-section difference used for proposals.
- `store.ts`: the file store (see below).
- Tests: `diff.test.ts`, `journey.test.ts`, `practice.test.ts`, `store.test.ts`, `subject-scope.test.ts`, `versions.test.ts`.

Server actions (`webui/src/features/learning/one-percent/actions/one-percent.ts`, `"use server"`): every action returns `{ ok, data }` or `{ ok: false, error }`, because production hides a thrown message. The exception is `listOnePercentSessionsAction`, which also feeds the sessions hub and returns the list directly.

Types (`types/index.ts`): the start form schema (`CoachFormSchema`), the coach message, the plan sections (`PLAN_SECTIONS`), the plan version, the path record and the view type. The owner is stripped before a path is sent to the browser (`OnePercentSessionView`).

## The store

- Each path is one JSON file under the app data folder: `one-percent/<id>.json` (the folder is `dataPath("one-percent")`).
- Writes go through a per-file lock, so two saves cannot interleave.
- A read returns no path when the file is missing, unreadable, or belongs to someone else. The same "not found" answer is used for both.
- Listing reads only the files that belong to the owner, most recently updated first.
- Delete removes the file; the chat, plan history and practice days go with it.

## Request paths

Start a path:

```
Browser: form submitted → startOnePercentAction(input)
Server:  validateIdentity → master subject scope → validate form → create path (empty chat, no plan)
         → coach reply (light tier, COACH_INSTRUCTIONS) → save the path
Browser: open the workspace at ?session=<id>
```

Send a message to the coach:

```
Browser: message typed → sendOnePercentMessageAction(id, text)
Server:  owner and scope check → read the path → coach reply (light tier) → save messages
         → return the updated path (no owner)
```

Build the plan:

```
Browser: "Build my plan" → buildOnePercentPlanAction(id)
Server:  owner and scope check → the form answers and the chat → plan call (PLAN_INSTRUCTIONS)
         → validate seven sections → add a version (source "generated") → save
```

Propose a revision (the coach changes some sections):

```
Browser: change request typed → proposeOnePercentRevisionAction(id, request)
Server:  owner and scope check → current plan, labelled by section id → revise call (REVISE_INSTRUCTIONS)
         → return only the changed sections, with a one-sentence summary → nothing is saved yet
Browser: shows SectionDiff; the person accepts sections one at a time
```

Accept or save edits: `saveOnePercentPlanAction` writes a new version with source `edited` or `revised`. Restore: `restoreOnePercentVersionAction` writes a new version with source `restored`, so no version is lost.

Check in for today: `setOnePercentPracticeAction` adds or removes one "YYYY-MM-DD" day in the person's own time zone.

## AI and external calls

What runs on the server:

- Coach replies: one call per message, light tier (`getLlmForCurrentUser({ tier: "light" })`), `COACH_INSTRUCTIONS`. Replies are short and end with a flag saying whether the coach thinks a plan can be built.
- Plan: one call per build, `PLAN_INSTRUCTIONS`, with seven sections.
- Revision proposal: one call per request, `REVISE_INSTRUCTIONS`. It returns only the sections that change.

What user data goes to the model: the field, the current level, the goal, the hours a week, the constraints, the chat, the current plan and the change request. The plan screen says so under the plan: "AI-generated plan. Check advice that affects your health or money." Whether each call's exact payload matches this list was not traced line by line.

What comes back: validated sections (each 1 to 4000 characters) and a validated coach reply. A failed call returns a `{ ok: false }` result and the path is not changed.

## Connections to other apps

- "Map this" opens a Maps & Skills map with `source.module` set to `one-percent` and the path id.
- The Maps & Skills import reads paths as options (`knowledge-map/lib/sources.ts`).
- The sessions hub (which lists paths across apps) uses `listOnePercentSessionsAction`.

## Open questions

- The exact prompt payload for each call was not traced in the action bodies beyond the instruction texts.
- The retry behaviour on a timed-out model call was not read.
