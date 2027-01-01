# Wait ten minutes

## Summary

A ten-minute pause for an angry reply or a strong urge. The person writes what they want to say or do, parks it, waits ten minutes, and then chooses one of three things: do it calmly, change it, or let it go.

The parked words stay in this browser tab only. They are not saved to the account and are not sent to any AI model.

Terms used in this app:

- **Park:** keep the words on screen and start the ten-minute clock.
- **Strength:** an optional 1 to 5 rating of how strong the urge is (1 mild, 5 very strong).
- **Moment:** a saved calm-action record. It stores the strength before and after and whether it got better, the same, or worse. It never stores the words.
- **Drill record:** an activity-log entry that says a wait was finished. It has no strengths.

## Where it is reached

- **Route:** `/personal/feel/wait`. The folder `(authenticated)` in the source path is a route group and is not part of the URL.
- **Feel page tile:** "Wait ten minutes", with the blurb "Park an angry reply or an urge.", in the group "Steady yourself" and marked 10 minutes. Source: `webui/src/app/(authenticated)/personal/feel/page.tsx`.
- **Navigation board:** listed in the personal category in `webui/src/features/navigation/lib/app-categories.ts`. The search index entry sits under "Mind Gym" in `webui/src/features/navigation/lib/nav-index.ts`. The hourglass icon is set in `webui/src/features/navigation/lib/category-nav.ts`. The search description is in `webui/src/features/navigation/lib/page-descriptions.ts`.
- **Old addresses:** `/gym/feel/:path*` and `/wellbeing/feel/:path*` redirect permanently to `/personal/feel/:path*` (see `webui/next.config.ts`). So `/gym/feel/wait` and `/wellbeing/feel/wait` arrive on this page.

## Sub-apps, tabs, and modes

- None. The one screen has three phases: **write**, **waiting**, and **done**. See `flow.md`.

## Access

- Signed-in people only. The `(authenticated)` layout calls `validateIdentity` (`webui/src/features/identity/lib/auth-guard.ts`). A signed-out visitor is sent to `/login`. The page itself does not call it.
- The server actions that save a choice call `validateIdentity` themselves and refuse without a valid session.

## Exits and outcomes

- **"← Feel"** link (from the shared back link) goes to `/personal/feel`.
- **"Start a new wait"** clears the finished record and returns to the write phase.
- **"I need help now"** (in the shared back link) opens a list of helplines. These are static.
- A saved choice shows a short message and keeps the person on the page. Nothing else happens automatically.

## Open questions

- **Failed saves are silent.** When a choice is made, the save promise is caught with an empty handler. If the server action fails, the person sees no message. Checked by reading `WaitTen.tsx` only; not run.
- **Change it** writes a drill record, not a moment, even when both strengths are set. This is intended by the code comment, but the "Change it" path was read from code only.
- **Tab only.** The parked words are lost if the tab is closed (documented in the code). Not tested in a browser.
- **Phone layout** (single column below the `lg` breakpoint) was not run in a browser.

## Index

- `architecture.md`: the parts, the browser and server split, and the request path.
- `flow.md`: the page, its three phases, and its on-screen text.
- `design.md`: layout on desktop and phone, colour roles, and interaction rules.
- `data.md`: the browser record, the saved moment, and the activity entry.
- `requirements.md`: numbered requirements with status and checks.

Related apps: [Feel](../feel/README.md), [Bounce back](../bounce-back/README.md), [Feeling patterns](../feeling-patterns/README.md), [Activity log](../activity-log/README.md).
