# Emotion check-in

## Summary

A one-minute form for naming what the person feels. They choose a feeling family, then a word that fits, then how strong it is. They can add what set it off and what they need. Each saved check-in is kept in a history they can read and delete. After a save, the screen suggests one two-minute action that fits the feeling and asks how strong it is now.

**This app is not sent to AI.** The check-in, its history, and the matched action are saved to the person's account. The code in this folder calls no AI model. (Checked by reading the files that back this screen: the check-in actions, the summary and type files, and the moment action.)

Terms used in this app:

- **Family:** one of seven groups of feelings: Happy, Sad, Angry, Afraid, Ashamed, Calm, Not sure.
- **Word:** the specific feeling inside a family, such as "Nervous" inside "Afraid".
- **Strength:** how strong the feeling is, on a five-step scale: Very mild, Mild, Medium, Strong, Very strong.
- **Need:** what the person needs now, from a list of common needs or typed by them.
- **Matched action:** the two-minute skill the screen suggests for the family and strength.

## Where it is reached

- **Route:** `/personal/feel/check-in`. The folders `(authenticated)` and `personal/feel` in the source path are not part of the URL.
- **Navigation:** listed under "Mind Gym" in the search index (`webui/src/features/navigation/lib/nav-index.ts`), with the smiling-face icon (`category-nav.ts`) and a description in `page-descriptions.ts`. The personal category list is in `app-categories.ts`.
- **From the Feeling patterns page:** "Check in now" (always shown in the summary), and "Check in" inside the check-in patterns card while fewer than 10 check-ins exist.
- **From the "Write it down" link** in the shared "how now" component (`webui/src/features/gym/feel/components/HowNow.tsx`).
- **Old addresses:** `/gym/feel/:path*` redirects to `/personal/feel/:path*` (see `webui/next.config.ts`), so `/gym/feel/check-in` arrives here.

## Sub-apps, tabs, and modes

- None. One form and one history list.

## Access

- Signed-in people only. The page calls `validateIdentity` (`webui/src/features/identity/lib/auth-guard.ts`) and reads the person's own history. A signed-out visitor is sent to `/login`.
- Saving and deleting run as server actions that check the session again.

## Exits and outcomes

- **See what helps me** (after a save) goes to `/personal/feel/patterns`.
- **Back to Feel** (after a save, and the shared back link) goes to `/personal/feel`.
- **Save check-in** saves and shows "Saved. Well done for noticing." The matched action and the strength-now question appear.
- Nothing is sent to an AI model.

## Open questions

- **Not-sent-to-AI claim verified by reading.** The files in this folder do not import any AI module. A separate file in the same gym folder (`talk.ts`) does call an AI; it belongs to a different app and is not part of this one.
- **Phone layout** and the history summary line at narrow widths were not run in a browser.
- **The time shown in history** uses the UK English date format, based on the check-in's stored time. Time zone handling was read from code only.

## Index

- `architecture.md`: the parts, the server split, and the request path.
- `flow.md`: the page, its states, and its on-screen text.
- `design.md`: layout on desktop and phone, colour roles, and interaction rules.
- `data.md`: the check-in record, the moment record, and the activity entries.
- `requirements.md`: numbered requirements with status and checks.

Related apps: [Feeling patterns](../feeling-patterns/README.md), [Wait ten minutes](../wait-ten-minutes/README.md), [Bounce back](../bounce-back/README.md), [Activity log](../activity-log/README.md).
