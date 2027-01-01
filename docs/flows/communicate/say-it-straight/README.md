# Say It Straight

## Summary

Say It Straight is a practice tool that helps a person make their point first and in fewer words. The app invents (or uses a real situation the person describes) a short work scenario, the person writes a reply, and an AI coach reports on clarity, tone, length, and filler words. The person can ask for a tightened version of their reply and, on request, a gold-standard example. Progress across scenarios is kept for the session.

The app is called "Say It Straight" in the navigation and on the page. Its code name in the source is the Clarity Trainer.

## Where it is reached

- Navigation board: category Communicate, section "Start here", as "Say It Straight". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- URL: `/communicate/clarity-trainer`. Page file: `webui/src/app/(authenticated)/communicate/clarity-trainer/page.tsx`. The `(authenticated)` folder is a route group and is not part of the URL.
- Old addresses redirect permanently: `/practice/clarity-trainer` and everything under it go to `/communicate/clarity-trainer` (`webui/next.config.ts`).
- No other app page linking into this page was found in the source files searched.

## Sub-apps, tabs, and modes

This app has no tabs and no modes. It is one page.

- Scenario setup: the form that creates a scenario. It shares the parent's data and design.
- Round: the scenario, the reply box, and the coach feedback, shown after a scenario is created. It shares the parent's data.
- Progress list: the "Clarity progress" list of finished attempts. It shares the parent's data.

## Access

- The page is under the route group `(authenticated)` (`webui/src/app/(authenticated)/layout.tsx`). The group layout's sign-in check was not read in full; see open questions.
- The evaluate action checks the person's identity on the server with `validateIdentity()` before it runs (`webui/src/features/practice/clarity-trainer/actions/index.ts`). The scenario, rewrite and gold-standard actions do not call `validateIdentity()` in their own body; this is an open question below.
- The activity log entry is written only by the evaluate action, with the owner from `validateIdentity()`.

## Exits and outcomes

- "Back to setup" returns from the result to the setup form (label from `ExplainerPageShell`, `backLabel="Back to setup"`).
- "New scenario" discards the current round after a confirmation dialog.
- "Clear progress" removes the progress list after a confirmation dialog. Scenarios are not affected.
- Outcome on success: an attempt is added to the round, the progress list gets a score and filler words, and the activity log gets one entry, "Clarity practice".

## Open questions

- The scenario, rewrite and gold-standard server actions were read for input validation only; whether they are protected by the layout alone was not confirmed.
- The layout at phone widths was not run. The desktop two-column arrangement described in `design.md` comes from the code, not from a browser check.
- The coach report component (`ClarityTrainerResult`, `CoachReport`) and the sample screen (`ClaritySample`) were not read in full, so their on-screen text is not listed in `flow.md`.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the AI calls.
- [flow.md](flow.md): the page, its steps, and its on-screen text.
- [design.md](design.md): layout, patterns, and interaction rules.
- [data.md](data.md): the stored records and their fields.
- [requirements.md](requirements.md): the requirements and their status.

Related apps: [Extempore](../extempore/README.md) (the speaking timer component links to it), [Confidence](../confidence/README.md).

Shared architecture: [../../../webui/architecture.md](../../../webui/architecture.md).
