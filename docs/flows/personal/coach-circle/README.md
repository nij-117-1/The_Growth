# Coach circle

## Summary

Coach circle lets a person invite **one trusted adult or mentor** (by their username in this app) to follow **one of their paths**. The coach can read that path's goal, field, stages and checkpoints, write comments, and confirm checkpoints. A coach can never change the path. The person can share their results (optional), see what the coach confirmed, delete comments, and end or cancel coaching at any time.

The page also makes a **progress report** (a Markdown file) for people who are not in the app.

## Where it is reached

- Navigation: the Path area (`webui/src/config/navigation-areas.ts`, "Coach circle") and the Personal map, Tools group (`webui/src/features/navigation/lib/app-categories.ts`).
- URLs:
  - `/path/coach`: the person's coach page (invitations, coaches, report). Also where a coach sees invitations and the people they coach.
  - `/path/coach/view?learner=<username>&path=<path id>`: a coach's view of one shared path.
- Route files: `webui/src/app/(authenticated)/path/coach/page.tsx` and `.../path/coach/view/page.tsx`. The group folder is not in the URL.
- Redirects from old addresses: none found.

## Sub-apps, tabs, and modes

- **People you coach** (coach side): invitations received, and paths being coached. Part of `/path/coach`.
- **My coaches** (learner side): invitations sent and their state. Part of `/path/coach`.
- **Invite a coach**: a form, folded away once the person already has a coach. Part of `/path/coach`.
- **Coach not in this app?** (progress report): a download panel. Part of `/path/coach`.
- **Coach view** (`/path/coach/view`): the shared path, confirmations and comments, for a coach.

These share one data file per person. None is a separate app.

## Access

- Both pages call `validateIdentity()` and take the signed-in username. The username in the URL (for the coach view) is checked by a schema and is never trusted on its own.
- **The access rule** (`webui/src/features/path/coach/lib/rules.ts`, `activeGrant`): a coach may see or act on a path only when the person has an **active** invitation to that coach for that exact path. Pending, ended and expired invitations give no access.
- Every write checks the grant again inside the file lock, so an ended invitation cannot be written to.
- When there is no access, the coach view shows one message and no path data. The message does not say whether the person exists.

## Exits and outcomes

- An invitation is sent, and the invitee accepts, declines, or it expires after 14 days without a reply.
- A coach can write comments (up to 100 per invitation, 20 per hour) and confirm checkpoints.
- The person can download a progress report (`progress-report.md`) to send to anyone.
- Ending coaching keeps comments with the person. Removing an ended invitation deletes the invitation and its comments.
- AI is not used.

## Open questions

- Invitations addressed to a username that does not exist are stored and not shown to anyone; the app never checks that the username exists, by design (`service.ts`). What the invitee sees if they later join is not traced.
- Layout at phone widths, the toasts, and the copy-style of the confirm buttons were checked by reading only.
- The page says the coach "will find it under Coach circle" once invited. This depends on the invitee having an account in this app.

## Index

- [architecture.md](architecture.md): parts, request path, access checks, connections.
- [flow.md](flow.md): both pages, steps, and on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): stored records and fields.
- [requirements.md](requirements.md): numbered requirements.

Related apps: [Path map](../path-map/README.md) (the paths that are shared), [Promise Land](../promise-land/README.md), [Body and recovery](../body-and-recovery/README.md) (not shared).

Architecture reference: [webui architecture](../../../webui/architecture.md).
