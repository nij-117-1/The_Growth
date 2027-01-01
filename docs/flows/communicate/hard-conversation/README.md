# Hard conversation

## Summary

Hard conversation helps a person prepare for a difficult talk. The person writes a short plan in five steps (what it is about, how to calm down first, the other person's side, their own words, and what they would accept), sets a day to ask how it went, and keeps the plan on their account. The page lists the plans, shows which ones are waiting for an answer, and lets the person record the outcome, postpone the follow-up, print the plan, edit it or delete it. The app does not call an AI model on this page; the "Rehearse" buttons open the Everyday Conversations app, which does.

The page title is "Hard conversation". The page header text is "Calm down, understand them, find your words, rehearse, then have the talk."

## Where it is reached

- Navigation board: category Communicate, section "Start here", as "Hard conversation". Source: `webui/src/features/navigation/lib/app-categories.ts`. The navigation index also lists it under People (`webui/src/features/navigation/lib/nav-index.ts`).
- URL: `/communicate/hard-talk`. Page file: `webui/src/app/(authenticated)/communicate/hard-talk/page.tsx`. A loading file for the route is at `webui/src/app/(authenticated)/communicate/hard-talk/loading.tsx`.
- Old address: `/people/hard-talk` and everything under it redirect permanently to `/communicate/hard-talk` (`webui/next.config.ts`).
- The Talk component in the gym feel app links here (`webui/src/features/gym/feel/components/Talk.tsx`).

## Sub-apps, tabs, and modes

This app has no tabs and no modes. It is one page with a plan form and a list of plans.

- Plan form: the five steps and the follow-up date. Shares the parent's data and design.
- Plan list: each plan as a collapsible card, with its outcome and actions. Shares the parent's data and design.

## Access

- The page reads plans on the server after `validateIdentity()` (`webui/src/app/(authenticated)/communicate/hard-talk/page.tsx`).
- Every plan action calls `validateIdentity()` inside its `run` helper and returns a plain result object (`webui/src/features/people/actions.ts`).

## Exits and outcomes

- "Rehearse it" (after saving) and "Rehearse" (on a plan) open `/communicate/everyday-talk?plan=<plan id>`.
- "Calm down: breathe" opens `/personal/feel/pause` from the form.
- Saving a plan sets a "Next step" line, with the follow-up date, and "Not now" hides it.
- "I had the talk" records the day and the outcome note. "Not yet" moves the follow-up two days later.
- Print uses the browser print dialog (`window.print()`).

## Open questions

- The page sets an empty title in the shell (`SetPageTitle title=""`). The browser tab title comes from the metadata "Hard conversation | Communicate".
- The safety note component (`SafetyNote`) and the check for danger words (`suggestsDanger`) live in the gym feel app and were not read. Their wording is not listed here.
- The text of the delete confirmation button (`TwoTapDelete`) was not read.
- The phone layout was not run in a browser.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the connections.
- [flow.md](flow.md): the page, its steps, and its on-screen text.
- [design.md](design.md): layout, patterns, and interaction rules.
- [data.md](data.md): the stored records and their fields.
- [requirements.md](requirements.md): the requirements and their status.

Related apps: [Everyday Conversations](../everyday-talk/README.md) (the rehearsal target), [Say It Straight](../say-it-straight/README.md).

Shared architecture: [../../../webui/architecture.md](../../../webui/architecture.md).
