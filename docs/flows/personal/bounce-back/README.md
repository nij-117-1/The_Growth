# Bounce back

## Summary

A guided reflection for after something went wrong. The person answers four questions: what happened, what was theirs to act on, what was not theirs, and one small thing to try next. Then they try that small step and record how it went. Finished entries move to a list called "What I came back from", which the person can read on a bad day.

Terms used in this app:

- **Entry:** one saved reflection with its four answers.
- **Open entry (To try):** an entry whose small step has not been tried yet.
- **Next step:** the newest open entry. It is shown at the top of the page.
- **Tried:** the person pressed "I tried it". The result is optional and the try counts however it went.

## Where it is reached

- **Route:** `/personal/feel/bounce-back`. The folder `(authenticated)` in the source path is a route group and is not part of the URL.
- **Feel page tile:** "Bounce back", with the blurb "When something went wrong.", in the group "Steady yourself" and marked 5 minutes. Source: `webui/src/app/(authenticated)/personal/feel/page.tsx`.
- **Navigation board:** listed in the personal category in `webui/src/features/navigation/lib/app-categories.ts`. The search index entry sits under "Mind Gym" in `nav-index.ts`. The icon is set in `category-nav.ts`. The search description is in `page-descriptions.ts`.
- **Old address:** `/gym/feel/:path*` redirects permanently to `/personal/feel/:path*` (see `webui/next.config.ts`), so `/gym/feel/bounce-back` arrives here.

## Sub-apps, tabs, and modes

- None. One page with a next-step card, a form, and two lists.

## Access

- Signed-in people only. The page calls `validateIdentity` (`webui/src/features/identity/lib/auth-guard.ts`) and reads the person's own data. A signed-out visitor is sent to `/login`.
- Each save, try, and delete runs as a server action that checks the session again.

## Exits and outcomes

- **"← Feel"** (shared back link) goes to `/personal/feel`.
- **Save and try it** saves an entry and shows "Saved. Come back when you have tried your small step." The entry appears in "To try".
- **I tried it** moves the entry to "What I came back from" and shows "You tried. That counts, however it went."
- **Delete** (two taps) removes an entry and shows "Deleted."
- Nothing is sent to an AI model.

## Open questions

- **Damaged data file:** if the person's stored file cannot be read, the page load fails. The page has no `error.tsx` of its own, so the nearest boundary is the signed-in area's generic error page. Which boundary shows was read from the folder structure only; not run.
- **Phone layout** (the list moves below the form) was not run in a browser.
- **Feeling patterns** does not count bounce-back entries. This was confirmed by reading that page, which uses only moments, ratings, and notes.

## Index

- `architecture.md`: the parts, the server split, and the request path.
- `flow.md`: the page, its states, and its on-screen text.
- `design.md`: layout on desktop and phone, colour roles, and interaction rules.
- `data.md`: the stored entry fields, the activity entries, and the lifecycle.
- `requirements.md`: numbered requirements with status and checks.

Related apps: [Feel](../feel/README.md), [Wait ten minutes](../wait-ten-minutes/README.md), [Feeling patterns](../feeling-patterns/README.md), [Activity log](../activity-log/README.md).
