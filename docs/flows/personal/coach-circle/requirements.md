# Coach circle: requirements

Status key: **Built**, **Partial**, **Not built**, **Unknown**.

## Functional

- **COACH-CIRCLE-FR-01: Invite a coach to a path.** Built.
  - Acceptance: with a valid username, a path and the acknowledgement ticked, "Invite coach" creates a pending invitation. The form needs the acknowledgement; a username with other characters is refused.
  - Source: `components/InviteForm.tsx`, `lib/service.ts` (`invite`), `types.ts` (`InviteSchema`, `UsernameSchema`).
- **COACH-CIRCLE-FR-02: Invitation limits.** Built.
  - Acceptance: 10 invitations per day; 10 open at once; 30 kept; one open invitation per coach per path. Each refusal shows its message.
  - Source: `lib/rules.ts` (`addInvite`), `types.ts` (`COACH_LIMITS`).
- **COACH-CIRCLE-FR-03: The service never looks up the coach.** Built.
  - Acceptance: inviting a username gives the same answer whether or not it exists (the notice is the same).
  - Source: `lib/service.ts` (`invite`), `components/InviteForm.tsx`.
- **COACH-CIRCLE-FR-04: Accept or decline.** Built.
  - Acceptance: "Accept" makes the invitation active and lets the coach open the path; "Decline" (two taps) ends it and removes the pointer.
  - Source: `components/Coaching.tsx`, `lib/service.ts` (`accept`, `leave`).
- **COACH-CIRCLE-FR-05: Invitations expire.** Built.
  - Acceptance: a pending invitation older than 14 days shows as "Expired" and gives no access.
  - Source: `lib/rules.ts` (`isExpired`), `components/MyCoaches.tsx`.
- **COACH-CIRCLE-FR-06: Coach view is limited to one path.** Built.
  - Acceptance: a coach sees only the path named in the invitation; the view shows the goal, field, stages, checkpoints, confirmations, comments, and results only when shared.
  - Source: `lib/rules.ts` (`activeGrant`, `sharedView`), `lib/service.ts` (`view`).
- **COACH-CIRCLE-FR-07: Coach cannot change the path.** Built.
  - Acceptance: the coach's actions are limited to comments and confirmations. No action writes to the path file.
  - Source: `lib/service.ts` (`comment`, `confirm`), `actions.ts`.
- **COACH-CIRCLE-FR-08: Comments.** Built.
  - Acceptance: a coach can send a comment of 1 to 1000 characters; limits of 100 per invitation and 20 per hour are enforced; the person can delete any comment.
  - Source: `components/SharedPath.tsx`, `lib/rules.ts` (`addComment`), `actions.ts` (`deleteCommentAction`).
- **COACH-CIRCLE-FR-09: Confirm checkpoints.** Built.
  - Acceptance: a coach can confirm or unconfirm a checkpoint; a confirmation no longer counts when the checkpoint's wording changes.
  - Source: `lib/rules.ts` (`setConfirmed`, `isConfirmed`), `components/SharedPath.tsx`.
- **COACH-CIRCLE-FR-10: Share results on request.** Built.
  - Acceptance: results are visible to the coach only while "Share my results with {coach}" is ticked, and only the numbers and dates (no notes).
  - Source: `lib/rules.ts` (`sharedView`, `measuresFor`), `components/MyCoaches.tsx`.
- **COACH-CIRCLE-FR-11: End, cancel, and remove.** Built.
  - Acceptance: "End coaching" or "Cancel invitation" (two taps) immediately removes the coach's view; "Remove from list" (two taps) deletes an ended or expired invitation and its comments.
  - Source: `components/MyCoaches.tsx`, `lib/service.ts` (`endMine`, `removeMine`).
- **COACH-CIRCLE-FR-12: Coaching progress on the list.** Built.
  - Acceptance: the list shows "{n} of {total} steps confirmed by {coach}" and the count of comments from the last seven days.
  - Source: `lib/progress.ts` (`coachProgress`), `components/MyCoaches.tsx`.
- **COACH-CIRCLE-FR-13: Progress report for people outside the app.** Built.
  - Acceptance: "Download a progress report" downloads `progress-report.md` with the path's stages and ticks, and with results only when "Include my results" is ticked.
  - Source: `components/ReportPanel.tsx`, `lib/report.ts`.
- **COACH-CIRCLE-FR-14: Access is checked on every write.** Built.
  - Acceptance: a coach's write to an ended or expired invitation is refused inside the file lock.
  - Source: `lib/service.ts` (`asCoach`), `lib/store.ts`.
- **COACH-CIRCLE-FR-15: Removing a path removes coaching.** Built.
  - Acceptance: deleting a path removes its invitations before the path.
  - Source: `features/path/lib/cleanup.ts`.

## Non-functional

- **COACH-CIRCLE-NFR-01: No AI.** Built.
  - Acceptance: no model is called by this feature.
- **COACH-CIRCLE-NFR-02: Consent and under-18 warning.** Built.
  - Acceptance: the invite form lists what the coach sees, asks for an acknowledgement, and warns under 18.
  - Source: `components/InviteForm.tsx`.
- **COACH-CIRCLE-NFR-03: Errors do not reveal data.** Built.
  - Acceptance: the no-access message is the same whether the path, the invitation or the person is missing.
  - Source: `lib/rules.ts` (`NO_ACCESS`), `lib/service.ts` (`view`).
- **COACH-CIRCLE-NFR-04: Accessibility.** Built.
  - Acceptance: status lines are polite; errors use `role="alert"`; progress has a label; the banner jumps to the panel.
  - Source: `components/Messages.tsx`, `components/MyCoaches.tsx`, `page.tsx`.

## Open questions

- Retention of comments after the invitation ends, beyond removal by the person, is not stated in code. Status Unknown.
- Whether a person can ask a coach to remove their own comments is not in code (the coach has no delete action). Status Unknown.
- The invitee's experience when they later create an account was not traced.
