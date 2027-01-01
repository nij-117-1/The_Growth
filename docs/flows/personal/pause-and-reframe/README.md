# Pause and Reframe

## Summary

Pause and Reframe is a one- or two-minute breathing pause. The person breathes with a visible guide, says how strong the feeling is before and after (both optional), says whether they feel better, the same or worse, and the pause is saved to their record. After the pause, the page offers the next step: breathe again, see the moment another way (the reframe exercise), or see what has helped before.

Terms used here:

- **Pause**: one finished breathing session with its answers. Saved only when the person chooses how they feel now.
- **Strength**: one of five words from `INTENSITY`: Very mild, Mild, Medium, Strong, Very strong.
- **Change**: better, same or worse, as the person judges it after the pause.

## Where it is reached

- Personal category, "Practise" group, as **Pause and Reframe** (`/personal/feel/pause`). The board is defined in `webui/src/features/navigation/lib/app-categories.ts`.
- From the Feel front page, as **Pause and breathe** in the "Steady yourself" group (see `../feel/README.md`).
- URL: `/personal/feel/pause`.
- Redirects from old addresses: none found in the code read.

## Sub-apps, tabs, and modes

- **Breathing pause** (the main section): one or two minutes, chosen before the start. Shares the Feel account data.
- **Skip to reframing** and **See it another way** link to the reframe exercise at `/gym/x/feel-reframe`. That exercise is documented in `../../shared/gym-exercises/README.md`, not here.
- **See what helps me** links to `/personal/feel/patterns` (see `../feeling-patterns/README.md`).
- **Your pauses**: the record below the breathing section. Not a separate app.

## Access

- The page is in the `(authenticated)` route group. The server page calls `validateIdentity()` and reads the person's calm-moment record.
- The save is a server action that gets the owner from `validateIdentity()`.

## Exits and outcomes

- A finished pause is saved as a calm moment and named in the record, for example "Saved to your record: Strong to Mild, better."
- The person can breathe again, go to the reframe exercise, or see what helps.
- If the save fails, the answers stay on screen and a retry button appears.
- Leaving the page before the save loses the unsaved answers.

## Open questions

- Not run in a browser. Timing, the progress bar and layout at phone widths were read from code only.
- Whether the "Skip to reframing" link keeps any state was not checked.

## Index

- [architecture.md](architecture.md)
- [flow.md](flow.md)
- [design.md](design.md)
- [data.md](data.md)
- [requirements.md](requirements.md)
