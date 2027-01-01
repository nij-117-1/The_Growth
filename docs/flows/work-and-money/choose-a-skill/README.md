# Choose a skill

## Summary

Choose a skill is the app at `/work/career/choose`. It helps a person who is not sure what to learn. The person ticks what they like working with, says how many hours a week they have, and says whether they can spend a little on materials. The page then shows three ideas, each with a one-week trial and the reasons it was chosen. Nothing is saved, and no AI is used. Pay and demand are not judged here; the page links to official sources for that.

Terms used in this doc:

- **Interest**: one of four areas the person picks: Computers, People, Words and ideas, Making or fixing things.
- **Idea**: one of twelve skills in the code, each with an interest, a rough weekly time, whether it needs paid materials, and a one-week trial.
- **One-week trial**: a small, real task to try the skill for a week before committing.
- **Not this one**: sets an idea aside for this visit. The next best idea takes its place.
- **Reasons**: short plain-language lines under each idea (for example "You picked Computers").

## Where it is reached

- Navigation board: Work and money category, "Learn" group, as "Choose a skill" (`webui/src/features/navigation/lib/app-categories.ts`, line 121).
- URLs:
  - `/work/career/choose`: the only page of this app.
- Tab on the job board shell: "Choose a skill" (`webui/src/features/career/components/CareerShell.tsx`).
- Redirects from old addresses: `/career/choose` goes to `/work/career/choose` (permanent, `webui/next.config.ts`, line 115, through the `/career/:path*` rule).
- Linked from: the job board's skill rows link to practice tools, not to this page. The page links back to the job board ("Open the job board").

## Sub-apps, tabs, and modes

None. The page has no modes. Its three ideas are not separate apps.

- **Check demand and pay where you live** (folded card at the bottom): official sites and a reminder to ask one person who does the work. It is part of this page.

## Access

- The page calls `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`), so a signed-out visitor is sent to `/login`.
- The page has no data and no owner-specific behaviour. Any signed-in account sees the same ideas for the same answers.

## Exits and outcomes

- "Open the job board" links to `/work/career`.
- The three external links open in a new tab: O*NET OnLine (US), Occupational Outlook Handbook (US), National Careers Service (UK).
- Nothing else leaves the page. No save, no server action, no AI call.

## Open questions

- Nothing is saved, so answers are lost on a browser reload. This matches the on-screen text ("Nothing is saved.") and is confirmed by reading that the component uses only local state.
- The ideas list is fixed in code (twelve ideas). No way to add or edit an idea was found.
- The empty-state example is computed from the same rules at load time. Its current value was worked out by reading the ranking rules, not by running the page.
- Layout at phone widths was not run.

## Index

- [Architecture](architecture.md): parts, the one-page flow, connections, no AI.
- [Flow](flow.md): the page and its page specification.
- [Design](design.md): layout, patterns, colour roles, interaction rules, exceptions.
- [Data](data.md): no stored data, and the fixed idea list.
- [Requirements](requirements.md): numbered requirements with status and acceptance checks.
- Shared architecture: [webui architecture](../../../webui/architecture.md).
