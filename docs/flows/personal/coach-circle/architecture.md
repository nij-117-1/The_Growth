# Coach circle: architecture

## Parts

- **Coach page** `webui/src/app/(authenticated)/path/coach/page.tsx` (server): reads the person's paths, scores, coach file and coaching list. Builds the "My coaches" list, the reports, and the invitation banner.
- **Coach view page** `.../path/coach/view/page.tsx` (server): checks the two query values, asks the service for the shared view, and shows the header and the shared path.
- **Invite form** `components/InviteForm.tsx`: path choice, coach username, share results, the "Before you invite" list, and the acknowledgement box.
- **People you coach** `components/Coaching.tsx`: invitations received (accept or decline) and paths being coached (open, stop).
- **My coaches** `components/MyCoaches.tsx`: the person's invitations and their state, progress, comments, and end, cancel or remove actions.
- **Report panel** `components/ReportPanel.tsx`: path choice, "Include my results", and the download button.
- **Shared path** `components/SharedPath.tsx`: the coach's view of stages, the confirm buttons, results, and the comment box.
- **Messages and hook** `components/Messages.tsx` (shows error and success lines) and `components/useAction.ts` (runs a server action and keeps one error and one notice).
- **Server actions** `webui/src/features/path/coach/actions.ts`: one function per user action, each validating input and the owner.
- **Service** `lib/service.ts`: the operations (invite, accept, decline, end, comment, confirm, view). Storage is passed in so the rules can be tested.
- **Rules** `lib/rules.ts` (pure): the access check, expiry, daily and hourly limits, confirmation matching, the shared-view builder, and the measures builder.
- **Store** `lib/store.ts`: connects the service to the person's file and to My Path's paths and scores.
- **Report** `lib/report.ts` (pure): the Markdown progress report.
- **Progress** `lib/progress.ts` (pure): the counts shown on each invitation.
- **Types** `types.ts`: the schemas, the limits, and the shared view.

## Server and browser split

- The **server** decides every access question. The browser receives only what the server has already allowed: the coach gets a `SharedView` with no country, hours, sources or notes.
- The **browser** shows the lists, sends the actions, and makes the report file from text the server gave it.
- Why it matters: the coach view never sends the learner's full path, and the learner's file is never read by the coach's browser.

## Request path

```
Coach opens /path/coach/view?learner=L&path=P
  → server: validateIdentity (coach) → UsernameSchema(L), IdSchema(P)
  → service.view: read learner's coach file → activeGrant(coach, P)
  → no grant: page shows NO_ACCESS
  → grant: read learner's paths → find path P → sharedView
       (scores only if the learner shares results)
  → page renders header and SharedPath

Coach confirms a checkpoint
  → confirmCheckpointAction → zod (learner, path, checkpoint, flag)
  → service.confirm: activeGrant check (read) → find path → asCoach
  → updateCoach(learner) under the file lock: activeGrant check again → setConfirmed → write
```

## Invitation lifecycle in the files

```
Learner invites coach C for path P
  → learner's file: new grant {status: pending}
  → coach C's file: incoming pointer {learner, grantId}   (gives no access)
C accepts → learner's grant becomes active
C declines or stops → learner's grant becomes ended; C's pointer is removed
Learner ends coaching → grant becomes ended; C's pointer is removed
Pending for 14 days → shown as expired (derived, not stored); no access
```

## Connections to other apps

- **My Path**: the coach page reads the person's paths and scores (`readPaths`, `readScores`). Shared results come from the Scoreboard records (`features/path/scores/`).
- **Path map delete**: deleting a path removes its coach invitations first (`features/path/lib/cleanup.ts`). See [Path map](../path-map/README.md).
- **Navigation**: the "Coach circle" entries in `webui/src/config/navigation-areas.ts` and the Personal map.

## AI and external calls

- No AI model is called. No external service is called.
- Personal data is shared with another user of this app, by the person's own choice. The invite form asks the person to confirm they know the invitee and have read what the coach will see.
- Minors: the form says "Under 18? Invite only an adult you know, and only if a parent or guardian agrees."
- **eu-compliance-review applies**: personal data (path goal, stages, results if shared, comments) is shown to a second user. Review consent wording, retention of comments, and deletion rules before changing this flow. See [data.md](data.md).
