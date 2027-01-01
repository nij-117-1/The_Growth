# Stressed now

## Summary

Stressed now is a five-minute calm-down page. A person breathes with a two-minute guide, writes down the worries on their mind, sorts each one into "I can act" or "Let go for now", and then picks one actionable worry and reads the first small step for it.

Terms used here:

- **Worry**: one line the person types. Held only in the page while it is open.
- **Sort**: the choice of "I can act" or "Let go for now" for each worry.
- **Pick**: the one actionable worry the person chooses to work on now.

Nothing typed on this page is saved. Only the fact that a worry was picked is recorded, as an activity entry with a neutral name (see `data.md`).

## Where it is reached

- Personal category, "Start here" or the feeling tools, as **Stressed now** (`/personal/feel/stress`). Board: `webui/src/features/navigation/lib/app-categories.ts`.
- From the Feel front page card "Stressed now" and the link "Stressed now" under "How are you right now?" (see `../feel/README.md`).
- URL: `/personal/feel/stress`.
- Redirects from old addresses: none found in the code read.

## Sub-apps, tabs, and modes

None. The page has one view. Its breathing guide is part of the page.

## Access

- The page is in the `(authenticated)` route group. Its server page does not read any data, so it has no owner check of its own. Picking a worry calls a server action that gets the owner from `validateIdentity()`.

## Exits and outcomes

- **Back**: the link "← Feel" returns to `/personal/feel`.
- **Practice and help**: the help panel "I need help now" is on the page. If a worry looks like danger, a safety panel appears.
- **Outcome**: a worry is picked and its first step is shown. Nothing else is kept. The person can "Choose a different one" and pick again.

## Open questions

- Not run in a browser. Layout at phone and desktop widths was read from code only.
- Whether `/personal/feel/stress` has any redirect from an older address was not confirmed.
- The danger check is a small word list (`webui/src/features/gym/feel/lib/safety.ts`). It will miss things; the page says where to get help instead of relying on the check.

## Index

- [architecture.md](architecture.md)
- [flow.md](flow.md)
- [design.md](design.md)
- [data.md](data.md)
- [requirements.md](requirements.md)
