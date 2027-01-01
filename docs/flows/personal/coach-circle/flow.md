# Coach circle: flow

## Steps

1. **Person makes a path** (in Path map) if they have none. `/path/coach` then asks them to do so.
2. **Person invites a coach**: on `/path/coach`, choose the path, type the coach's username exactly, optionally share results, read "Before you invite", tick the acknowledgement, and press **Invite coach**.
3. **Coach accepts or declines**: on the coach's `/path/coach`, under "People you coach", press **Accept** or **Decline**.
4. **Coach opens the path**: **Open path** goes to `/path/coach/view?learner=…&path=…`.
5. **Coach works on it**: writes a comment, confirms checkpoints.
6. **Person follows it**: sees confirmations, progress and comments under "My coaches"; can delete comments, end coaching, or remove it from the list.
7. **Person downloads a report** (optional) under "Coach not in this app?".

### Branches

- No path yet: the page shows "First make a path, then invite a coach to follow it." and a button to Path map.
- Invitation pending: the banner "You have an invitation to coach." links to "See it".
- Invitation not accepted in 14 days: shown as "Expired" with no access.
- Limits: 10 invitations open at once, 10 sent per day, 30 kept in the list, 100 comments per invitation, 20 comments per hour.
- Coach view without access (or a path that was deleted): the page shows the no-access message.

## Page: Coach circle (`/path/coach`)

### Identity

- Route: `/path/coach`
- Source: `webui/src/app/(authenticated)/path/coach/page.tsx` (server, `force-dynamic`). Client components as listed in `architecture.md`.
- Route group `(authenticated)` is not in the URL.

### Purpose

Invite and manage the coaches who follow a path, accept invitations from others, and download a progress report.

### Layout regions

1. Page title and one-line description.
2. Banner (only when an invitation is waiting).
3. If there is no active path: the "First make a path" card, then "People you coach" and "My coaches".
4. If there is an active path and coaches: main column (people you coach, my coaches); side column (invite form folded away, report).
5. If there is an active path and no coaches: main column (people you coach, invite form); side column (report).

### On-screen text

Header (`path/coach/page.tsx`):

- Title: "Coach circle"
- Description: "Let someone you trust follow one of your paths. They can look, comment and confirm, never change it."

Banner (only when an invitation is waiting): "You have an invitation to coach." with link "See it".

No active path card: "First make a path, then invite a coach to follow it." · "For example: “Run 800 m at national level”." · "A coach sees only that path: its goal, stages and checkpoints, and any results you choose to share." · button "Make your path".

People you coach (`Coaching.tsx`):

- Heading: "People you coach". Empty: "No invitations. To be someone’s coach, give them your username."
- Badges: "Invitation" (waiting) and "Coaching" (accepted).
- Invitation text: "Asks you to be their coach. Accept only if you know this person. Never write patient details in comments."
- Buttons: "Accept", "Decline" (second tap "Yes, decline {learner}").
- Coaching rows: the path goal, "Open path", "Stop coaching" (second tap "Yes, stop coaching {learner}").
- Notices: "Accepted. You can now open their path." · "Declined." · "You stopped coaching."

Invite form (`InviteForm.tsx`):

- Heading (when not folded): "Invite a coach". When folded: summary "Invite another coach" with "Only if someone else should follow this path."
- "Which path?" (select of the person's paths).
- "Your coach’s username". Hint: "Ask them for it and type it exactly, including capital letters. They need an account in this app."
- Checkbox: "Also share my results from the Scoreboard (optional)".
- "Before you invite" list:
  - "Your coach will see your username, this path’s goal, field, stages and checkpoints" + ", and your results (the numbers and dates, not your notes)" when results are shared.
  - "They can write comments and confirm checkpoints. They cannot change your path."
  - "They never see your body and recovery logs, situations or other data."
  - "Anything you typed into stage and checkpoint names is shown. Never put patient details there or in comments."
  - "Under 18? Invite only an adult you know, and only if a parent or guardian agrees."
  - "You can end this at any time."
- Checkbox: "I understand, and I know this person."
- Button: "Invite coach" (or "Saving…").
- Success notice: "Invitation saved. If “{coach}” is a username here, they will find it under Coach circle. Invitations end after 14 days if not accepted."

My coaches (`MyCoaches.tsx`):

- Heading: "My coaches". Empty: "Nobody yet. Invite someone you trust, for example your running coach or a senior colleague. They will see only this path."
- State lines: "Waiting for them to accept"; "Can see this path. They cannot change it."; "Ended. They can see nothing."; "Not accepted in time. They can see nothing."
- Badges: "Waiting", "Coaching", "Ended", "Expired"; "{n} new comment(s)".
- Progress (active only): "{n} of {total} steps confirmed by {coach}".
- Checkbox: "Share my results with {coach}" (notices "Results are now shared." / "Results are no longer shared.").
- Details: "Steps {coach} confirmed ({n})"; "Comments from {coach} ({n})" with "Latest {date}".
- Comment delete: "Delete" (second tap "Delete comment of {date}?"); notice "Comment deleted.".
- End or cancel: "Cancel invitation" (waiting) or "End coaching" (active); second tap "Yes, end coaching with {coach}"; notice "{coach} can no longer see your path.".
- Remove: "Remove from list" (ended or expired); second tap "Remove {coach} and their {n} comments?"; notice "Removed.".

Report panel (`ReportPanel.tsx`):

- Heading: "Coach not in this app?". Text: "Download a report of your progress and send it yourself."
- "Path for the report" (select, when two or more paths).
- Checkbox: "Include my results".
- Button: "Download a progress report".
- Notice after download: "Downloaded progress-report.md. Read it before you send it."

### On-screen text, coach view (`/path/coach/view`, `path/coach/view/page.tsx`)

- Back link: "Coach circle".
- "You are coaching {learner}"; the goal as the heading; the field; "{ticked} of {total} checkpoints ticked by {learner}. You have confirmed {confirmed}."
- Phone-only link: "Write a comment".
- No access (heading, in an alert): "You cannot see this path. The invitation may have ended."

Shared path (`SharedPath.tsx`):

- Stage heading: "{n}. {title}" and badge "Working on now" for the current stage.
- Checkpoint line: "Learner ticked this" or "Not ticked yet", plus " · Coach confirmed" when confirmed.
- Button: "Confirm" or "Confirmed" (label "Coach confirmed: {text}").
- Notices: "Confirmed." · "Confirmation removed.".
- Empty: "This path has no stages yet."
- Results (when the learner shares them): heading "Results"; "No results recorded yet."; "Higher is better." or "Lower is better."; " Target {value}." when set.
- Comment box: heading label "Your comment"; placeholder "For example: good progress. Next week, try two easy runs."; counter "{n} of 1000. The learner can read and delete it. Never include patient details."; button "Send comment" (or "Sending…"); notice "Comment sent.".
- "No comments yet."

### States

- **Loading**: none on these pages; the data is read on the server before the page is shown.
- **Empty**: as in "On-screen text" above.
- **Error (action)**: a red alert above the list or form, with the message from the server (for example "You cannot see this path…", "You have sent many invitations today. Try again tomorrow.", "Something went wrong. Reload the page and try again."). Input is kept.
- **Success**: a status line (notice) and the list updates.
- **No access**: the message above; no path data.

### Actions

- **Invite coach**: creates a pending invitation. Limits apply. No confirm (the acknowledgement box is the check).
- **Accept / Decline** (coach): accept makes the invitation active; decline ends it. Decline needs a second tap.
- **Open path** (coach): opens the coach view.
- **Stop coaching** (coach): two taps; ends the invitation.
- **Share my results** (person): toggles result sharing for this invitation. No confirm; the notice says so.
- **Delete comment** (person): two taps.
- **End coaching / Cancel invitation** (person): two taps.
- **Remove from list** (person): two taps; removes an ended or expired invitation and its comments.
- **Confirm / Unconfirm** (coach): toggles confirmation of a checkpoint. Applies only while the checkpoint text is unchanged.
- **Send comment** (coach): adds a comment (up to 1000 characters).
- **Download report** (person): downloads `progress-report.md`, with or without results.

### Data on this page

See [data.md](data.md) for the invitation, comment and confirmation fields.
