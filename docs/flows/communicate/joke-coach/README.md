# Joke Coach

## Summary

Joke Coach helps a person make a joke land before telling it. It has three tabs:

- **Work on a joke**: paste or type a joke, get a review (what to fix, what to keep, a stronger version, and a predicted room reaction), and review again as the joke changes.
- **Practice**: start a drill session. The AI sets a short exercise, the person writes an attempt, the AI scores it from 0 to 10, and "Next drill" builds the next exercise on the gaps.
- **Saved**: the jokes the person kept, with the option to send one back to Work on a joke or to Practice.

The catalogue line is "Make your joke land: see what to fix, get a stronger version, and practise telling it." The page heading and tab text use the spelling "Practice".

## Where it is reached

- Navigation: the Communicate board, group "Practise" (`webui/src/features/navigation/lib/app-categories.ts`).
- Main URL: `/communicate/joke-coach`. The route group `(authenticated)` is not in the URL.
- Old address: `/practice/joke-coach` and everything under it redirects permanently to `/communicate/joke-coach` (`webui/next.config.ts`).
- Page file: `webui/src/app/(authenticated)/communicate/joke-coach/page.tsx`. The page title is "Joke Coach".

## Sub-apps, tabs, and modes

- **Work on a joke** (tab value `workshop`): the review tool. Purpose: make one joke better. It keeps its own saved form and last result (`practice.joke-coach.workshop.v1`). It does not share data with the other tabs except through a handoff (see `flow.md`).
- **Practice** (tab value `practice`): the drill loop. Purpose: practise telling and writing. It keeps its own saved form and session (`practice.joke-coach.practice.v2`).
- **Saved** (tab value `saved`): the kept jokes. Purpose: keep and reuse good jokes. Its data is a separate file, not the tab's own storage.
- **Actions inside Work on a joke**: "Write me a joke" (a new joke from a topic and a style, in a disclosure called "No joke yet? Get one to start from") and "Review my joke" (a review of the joke in the box). These are two actions on one tab, not separate modes.

## Access

- The page sits in the `(authenticated)` route group, inside the Communicate layout (`webui/src/app/(authenticated)/communicate/layout.tsx`).
- Every server action calls `validateIdentity()` to get the username. The saved-jokes actions also read the active master subject for the person (`getMasterSubjectScope`). Saving a joke needs an active master subject, and the error text is "Choose a master subject first from the Learn page to save jokes."
- The page is wrapped in `ToolSessions` with tool id `practice.joke-coach`, so the saved form and session belong to the signed-in account.

## Exits and outcomes

- **Use this version**: puts the stronger version back in the box for the next review. Nothing is saved.
- **Practice telling it** (on a review or a saved joke): switches to the Practice tab with the joke filled in as the practice joke.
- **Work on it** (on a saved joke): switches to Work on a joke with that joke in the box.
- **Save my version**, **Save joke**, **Save** through `SaveJokeButton`: saves a joke to the Saved tab (needs an active master subject).
- **Delete** (on a saved joke): asks for confirm, then removes the joke.
- **Next drill**: builds the next exercise from the last attempt's score and gaps.
- **Outcome**: a practice attempt writes one daily activity record (see `data.md`). Reviews and saves do not write activity records.

## Open questions

- The `generate` source value exists in the types and in the Saved tab's label ("Written by AI"), but no button in the files read saves a joke with that value. Not traced further.
- The Practice and Workshop forms store their state in the server session. What happens when the session cannot be reached was read from the session wrapper's comment only.
- Not run here: how the page looks at phone widths, and the live model output.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request paths, AI calls.
- [flow.md](flow.md): the numbered steps and one page spec for the page.
- [design.md](design.md): layout, patterns, colour roles, and exceptions to the UI rules.
- [data.md](data.md): stored records, fields, and lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.

Related apps: [Executive EQ](../executive-eq/README.md) uses the same custom select field component (`webui/src/features/practice/components/fields/CustomSelectField`) for its setup form.

Architecture of the whole web app: [webui architecture](../../../webui/architecture.md).
