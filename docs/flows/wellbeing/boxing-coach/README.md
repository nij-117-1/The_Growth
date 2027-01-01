# Boxing Coach

## Summary

Boxing Coach teaches basic boxing movement that you practise alone. It gives you one session for today, built from the techniques you have unlocked, and a technique path with cues, common mistakes, a solo drill, and a pass test you check yourself (in a mirror or on your own video). When you finish a session and say so, the drills you did are recorded. You pass a technique only when you can do its self-check, and only after you have drilled it in a finished session.

The app does not train with anyone, does not see you train, and does not teach self-defence or sparring. The page says so on every visit.

Terms:

- **Technique**: one movement in the path (for example Jab, Slip, or Lead hook).
- **Stage**: a group of techniques with a goal (four stages: Base, Straight punches, Hooks and uppercuts, Defence and flow).
- **Status**: Locked (a technique it builds on is not passed), Ready (unlocked, not drilled yet), Drilling (drilled at least once), Passed (passed by self-check).
- **Pass test** (self-check): something you can check alone, for example "Set your stance 10 times on video."
- **Session plan**: today's warm-up, drill blocks, and cool-down. It is either AI-generated or a "Basic plan" built by fixed rules when the AI is unavailable.
- **Pain check**: how you feel today (none, mild, or sharp). Mild pain changes the plan; sharp pain and some symptoms stop training for the day.

## Where it is reached

- Navigation: Wellbeing category, "Practise" group, "Boxing Coach". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- Address: `/wellbeing/martial-arts`.
- Old addresses:
  - `/practice/martial-arts/:path*` is a permanent redirect to `/wellbeing/martial-arts/:path*` (`webui/next.config.ts`).
  - `/wellbeing/feel/…`, `/wellbeing/body/…`, `/wellbeing/motivation/…`, and `/wellbeing/food-diary/…` are redirects to Personal pages (not this app; listed for completeness).

## Sub-apps, tabs, and modes

- No tabs and no sub-apps. The page holds today's session, the "Your next step" card, and the technique path.
- **Session check-in** ("Today's session"): the pain check and minutes. Shown when there is no plan for today, or when you choose to make a different one.
- **Session plan view**: the plan for today, with its warm-up, blocks, and cool-down.
- **Complete session** ("How did it go?"): effort, feel, and a note. Shown under the plan.
- **Technique path**: the list of techniques, grouped by stage.

All of these share the page, its data, and its design.

## Access

- Every page and action checks sign-in on the server (`validateIdentity()`).
- The coach record is kept per master subject. With no active subject, the page cannot save progress ("No place to save the coach progress." or the choose-subject message).
- The Wellbeing area layout is `webui/src/app/(authenticated)/wellbeing/layout.tsx`.

## Exits and outcomes

- **I did it** → the session is complete; the drills are recorded; a "Boxing session" entry goes to the Activity log. If the subject qualifies, a session is also added to the Practice Log.
- **Make a different session** / **Check in again for a new session** → the check-in again.
- **Remove today's session and rest** → removes the unfinished plan when sharp pain is reported.
- **I passed this** / **Undo pass** → changes a technique's pass state.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request path, connections, and AI and external calls.
- [flow.md](flow.md): the page, the check-in, the plan, completion, and the path, with page specs.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the coach record, the plan, progress, and the sessions it writes elsewhere.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related: [Practice Log](../../organise/practice-log/README.md), [Activity log](../../personal/activity-log/README.md), [architecture of the webui](../../../webui/architecture.md).

## Open questions

- The stage and technique list was read from `curriculum.ts`; the full count of techniques was not totalled.
- The red-flag word list (`hasRedFlag`) was not printed in this document; only the message is quoted.
- Phone layout was read from class names, not run.
- The AI plan depends on the model's answer; the fallback "Basic plan" was read from `plan.ts` but not run.
