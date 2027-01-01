# Executive EQ Simulator

## Summary

The Executive EQ Simulator is a practice meeting. The AI plays a senior person (the NPC, a non-player character) in a made-up scene. The user writes replies in the meeting and can choose, for each reply, to send it to the NPC ("Say it") or to ask a private coach to grade it ("Ask coach"). The coach grades the reply from A to F, says what the reply did to the person's status, and suggests a stronger line. The user can also ask for a suggested reply when stuck. Grades from all meetings build up a progress history.

The app is in the Communicate category. Its catalogue line is "Practise saying hard things tactfully in a simulated senior meeting, with private coaching."

## Where it is reached

- Navigation: the Communicate board, group "Practise" (`webui/src/features/navigation/lib/app-categories.ts`).
- Main URL: `/communicate/executive-eq`. The route group `(authenticated)` is a folder name only and does not appear in the URL.
- Old address: `/practice/executive-eq` and everything under it redirects permanently to `/communicate/executive-eq` (`webui/next.config.ts`).
- Page file: `webui/src/app/(authenticated)/communicate/executive-eq/page.tsx`.

## Sub-apps, tabs, and modes

This app has no tabs. It has two views on the same page, and one saved-history toggle.

- **Setup view**: the form that starts a new meeting. Purpose: choose the scene. It shares the saved form values (`usePersistedForm`) with the meeting view but no other data. It is the same page as the meeting view, not a separate route.
- **Meeting view**: the conversation, the NPC's hidden motive (closed by default), the coach panel, and the grade history. Purpose: play the meeting. It reads the active simulation from the server session (see `data.md`).
- **Keep my results on my account**: a checkbox on the setup view. Purpose: keep the coach grades on the person's account across devices. It stores scores only, never the conversation.

## Access

- The page is inside the `(authenticated)` route group. The layout is `webui/src/app/(authenticated)/communicate/layout.tsx`, which wraps the page in the area shell.
- Every server action calls `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`) to get the signed-in username. The username is never taken from the browser. A request without a good session is sent to the sign-in page.
- The page is wrapped in `ToolSessions` with tool id `practice.executive-eq`, so the active session belongs to the signed-in account.

## Exits and outcomes

- **Discard this simulation**: ends the current meeting after a confirm. The conversation, the draft, and the coach feedback of that meeting are lost. The progress history is kept.
- **New meeting** (on the meeting view): opens the setup view. If the current meeting has work in it, a confirm asks first.
- **Back to your meeting** (on the setup view): returns to the meeting without starting a new one.
- **Start the meeting**: calls the server, gets a new scenario, and replaces the current meeting.
- **Clear history** (in the Debrief panel): deletes all coach grades after a confirm. If "Keep my results on my account" is on, the account copy is cleared too.
- **Outcome**: a meeting is a practice, so there is no score that ends it. Each coach review adds one grade to the progress history and one daily activity record (see `data.md`).

## Open questions

- Not run here: the meeting view at phone widths, and the reload behaviour of the session (checked by reading `usePersistedState` and `ToolSessions` only).
- Not checked: the quality of the AI output. The prompts (`webui/src/features/practice/executive-eq/lib/signatures.ts`) were not read in full in this pass, so the wording of the scenario and the NPC rules is not described here.
- The text of the `DraftStatus` component (used for the reset control) was not read, so its labels are not quoted in `flow.md`.

## Index

- [architecture.md](architecture.md): parts, server and browser split, the request path, and the AI calls.
- [flow.md](flow.md): the numbered steps and one page spec for the page.
- [design.md](design.md): layout, patterns, colour roles, and the adopted-design exceptions.
- [data.md](data.md): every stored record, its fields, and its lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.

Related apps: [Hard conversation](../hard-conversation/README.md) (its plan can be reused in Everyday Conversations), [Negotiation](../negotiation/README.md) (it uses the same account history store as this app).

Architecture of the whole web app: [webui architecture](../../../webui/architecture.md).
