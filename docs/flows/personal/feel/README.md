# Feel

## Summary

Feel is the front page of the feelings area. A person names how they feel right now, chooses how strong it is, and gets one short action that fits that feeling. Below that they see a short record of what is already saved, and a hub of links to the feeling tools. The page itself saves nothing. The action it offers, and the tools it links to, save to the person's account.

Feel is not a therapy tool. The page says so in its practice line (see `flow.md`), and it shows crisis help on request.

Terms used in this document:

- **Check-in**: a saved note of one feeling, how strong it was, what triggered it and what the person needed. Stored under the name `gym.feel.checkins`.
- **Calm moment**: a saved two-minute action, with the strength before and after. Stored in the `moments` list of `gym.feel.inner`.
- **Feeling family**: one of seven groups of feelings (Happy, Sad, Angry, Afraid, Ashamed, Calm, Not sure). Each family has a list of words, such as "Nervous" under Afraid.

## Where it is reached

- Personal category, "Start here" group, as **Feel** (`/personal/feel`). The board is defined in `webui/src/features/navigation/lib/app-categories.ts`.
- URL: `/personal/feel`.
- Redirects from old addresses: none found for `/personal/feel` itself in the code read. Not checked in the running app.

## Sub-apps, tabs, and modes

The page lists its tools as cards in groups. Each one is a separate app with its own folder.

- **Exercises (12)**: the twelve feeling exercises, such as Reframe, Apologise well and Say no kindly. They are listed on this page but documented in the shared gym doc, at `../../shared/gym-exercises/README.md`. They are not part of Feel's own data.
- **Stressed now** (`/personal/feel/stress`), in the "Steady yourself" group: see `../stressed-now/README.md`. Shares this app's account, and writes one activity entry, not a check-in.
- **Wait ten minutes** (`/personal/feel/wait`), "Steady yourself": see `../wait-ten-minutes/README.md`.
- **Bounce back** (`/personal/feel/bounce-back`), "Steady yourself": see `../bounce-back/README.md`.
- **Pause and breathe** (`/personal/feel/pause`), "Steady yourself": see `../pause-and-reframe/README.md`.
- **What helps me** (`/personal/feel/patterns`), "More tools": see `../feeling-patterns/README.md`.
- **Write it down** (`/personal/feel/check-in`), a link in the "How are you right now?" card: see `../emotion-check-in/README.md`.
- **Practise a conversation** (`/communicate/everyday-talk`), a link below the record. This leaves Feel for the Everyday Conversations app, which calls the model. See `../../communicate/everyday-conversations/README.md`.
- **Extra tools in "More tools"**: Executive EQ Simulator (`../../communicate/executive-eq/README.md`), Negotiation Practice (`../../communicate/negotiation/README.md`), Confidence Builder (`../../communicate/confidence/README.md`), and Reflection Journal (`/personal/motivation/reflect`, which has no folder yet; see Open questions).

All Feel tools share the same account data (the `gym.feel.*` stores). Feel's own front page reads them but does not write them.

## Access

- The page is in the `(authenticated)` route group. It calls `validateIdentity()` on the server before it reads anything, so a signed-out visitor never sees a record.
- Every save is a server action that gets the owner from `validateIdentity()`, never from the browser.

## Exits and outcomes

- A person leaves Feel by following a card, a link in "How are you right now?", or a help panel.
- A matched action is saved as a calm moment once the person says how strong the feeling is afterwards.
- The record at the top updates on the next page load, not live.

## Open questions

- Not run in a browser. Layout at phone and desktop widths was read from code only.
- No `loading.tsx` or `error.tsx` was found in `personal/feel/` for this page. What the person sees while the record loads, and after a read fails, was not confirmed.
- Reflection Journal links to `/personal/motivation/reflect`, which redirects to `/personal/motivation?tool=reflect` (`webui/src/app/(authenticated)/personal/motivation/reflect/page.tsx`). The catalogue lists the Motivation page as hidden while the Mindset Coach agent is on. Whether the journal is reachable for a given person depends on that setting; not confirmed in the running app.
- The exercise list comes from `webui/src/features/gym/feel/exercises.ts`. The shared gym doc was not read for this document.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the AI boundary.
- [flow.md](flow.md): the page, its order of use, and each state.
- [design.md](design.md): layout, patterns, colour roles and interaction rules.
- [data.md](data.md): stored records, fields and lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and checks.
