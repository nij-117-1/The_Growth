# Hard conversation: architecture

## Parts

- Route page: `webui/src/app/(authenticated)/communicate/hard-talk/page.tsx`. A server component. It checks identity, reads the person's plans, and renders `HardTalk` with today's date.
- Loading file: `webui/src/app/(authenticated)/communicate/hard-talk/loading.tsx`, shown while the route loads.
- Main component: `webui/src/features/people/components/HardTalk.tsx`. A client component that holds the form, the list, the notes, the status and error lines, and the busy state.
- Plan list helpers: `features/people/lib/hard-talk-view.ts` (ordering of plans, counts, and the example plan). Tested by `hard-talk-view.test.ts`.
- Delete control: `features/people/components/TwoTapDelete.tsx`, a two-tap confirm.
- Plan model: `features/people/lib/model.ts` (the five field definitions and hints, the plan schema, the due check, and the follow-up date arithmetic). Tested by `model.test.ts`.
- Storage: `features/people/lib/store.ts` (server only). Keeps the plans under the name `people.plans`.
- Server actions: `features/people/actions.ts`. Save, finish, postpone, and delete a plan, plus a function that turns a conversation tip into a plan. Each action returns the updated list.
- Shared UI: `features/common/components/states` (loading, error and empty states), `features/common/components/page-header`, and `features/gym/feel/components/SafetyNote` (shown when the text suggests danger).

## Server and browser split

- Browser: the form, the list, the notes, the print button, the scroll to feedback, and the example fill.
- Server: the identity check, the reading and writing of the plans, and the activity-log entries.
- No model call runs on this page. The plan text is not sent to any AI service from this app.

## Request path

```text
Page load → validateIdentity → plans.read → HardTalk renders with the list
Save plan → savePlanAction → validateIdentity → zod check → plans.update (write) → returns the list → page shows "Plan saved." and the Next step line
I had the talk → finishPlanAction → validateIdentity → zod check → plans.update → activity log "Had a hard conversation" → returns the list
Not yet → postponePlanAction → validateIdentity → plans.update (follow-up + 2 days) → activity log entry removed → returns the list
Delete → deletePlanAction → validateIdentity → plans.update (remove) → activity log entry removed → returns the list
```

## Connections to other apps

- Writes activity-log entries with the key prefix `tools:hard-talk:`, source "tools", area "people", proof "self", label "Had a hard conversation". The entry is removed when the plan is postponed or deleted.
- Links out to Everyday Conversations (`/communicate/everyday-talk?plan=<id>`) for rehearsal, and to the breathing page in the Feel app (`/personal/feel/pause`).
- Shares the `people` data area with the Negotiation and Executive EQ history and the promise records (`people.promises`, `people.talks`), which are not shown on this page.
- Read by the people tools only through the same store module.

## AI and external calls

- None on this page. The rehearsal step (Everyday Conversations) is the only part that sends the plan text to a model.
- Personal data: yes. The plan holds what the person wants to say and what it is about. "eu-compliance-review applies" because personal text is stored on the account.
