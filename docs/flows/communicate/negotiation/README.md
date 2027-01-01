# Negotiation

## Summary

Negotiation (Negotiation Practice) lets a person rehearse a money or terms conversation before the real one. The app writes a short brief for a negotiation (the person's role and goal, the other side's role and goal, the issues, and a walk-away point), and an AI opponent opens the talk. The person trades messages with the opponent. A coach can review a draft the person has not sent yet, beside the chat. When the person ends the talk and gives the final outcome, the app writes a session report with an overall score and scores for six categories. Finished negotiations are kept in a progress list on this device, and the person can choose to keep the scores on their account too.

The page title is "Negotiation Practice". The header text is "Rehearse a money or terms conversation before the real one, with a coach at your side."

## Where it is reached

- Navigation board: category Communicate, section "Practise", as "Negotiation". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- URL: `/communicate/negotiation`. Page file: `webui/src/app/(authenticated)/communicate/negotiation/page.tsx`.
- Old address: `/practice/negotiation` and everything under it redirect permanently to `/communicate/negotiation` (`webui/next.config.ts`).
- Linked from the Career page ("Talking about pay", `webui/src/app/(authenticated)/work/career/page.tsx`), the Career board ("Salary talks" and "Sales"; `webui/src/features/career/lib/board.ts`), and the Feel page ("Negotiation Practice"; `webui/src/app/(authenticated)/personal/feel/page.tsx`).
- Listed in the page list (`webui/src/features/pages/data/pages.ts`).

## Sub-apps, tabs, and modes

This page has no tabs. It has two views, switched by the session wrapper:

- Session list (picker view): the person's negotiation sessions, with "All sessions" to return to it. Shares the parent's data.
- Negotiation (work view): set-up, the chat, the composer, the coach panel, the report, and the progress list. Shares the parent's data and design.

## Access

- The page is under the route group `(authenticated)`.
- The model calls run on the server through the actions in `features/practice/negotiation/actions/index.ts`, which use the person's model settings (`getLlmForCurrentUser`).
- The account save of progress uses the people history store, which reads the person's identity on the server (`features/people/lib/store.ts`).
- Whether each negotiation action calls `validateIdentity()` itself was not confirmed; see open questions.

## Exits and outcomes

- "New negotiation" starts a new brief and keeps the progress list. It asks for confirmation if the current negotiation has work in it.
- Finishing a session records the outcome in the progress list (one entry per negotiation, newest first, up to 30). The entry is replaced if the same negotiation is finished again.
- If the person has turned on the account save, the scores (not the chat, and not the outcome text) are kept on the account under "negotiation" in the people history.
- "Clear progress list" removes the local list after a confirmation; it does not affect the current negotiation.

## Open questions

- The remaining screen text after line 150 of `NegotiationPage.tsx`, the board (`NegotiationBoard.tsx`), the report (`NegotiationReport.tsx`), the coach panel (`CoachPanel.tsx`), the preview (`NegotiationPreview.tsx`) and the progress component (`NegotiationProgress.tsx`) were not read in full. Their labels are not listed.
- The options lists (difficulty, stakes, domain and opponent style choices, `lib/options.ts`) were not read; only the "random" default is confirmed.
- The identity check on each negotiation action was not confirmed.
- The phone layout was not run.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the AI calls.
- [flow.md](flow.md): the views, the page spec, and the on-screen text.
- [design.md](design.md): layout, patterns, and interaction rules.
- [data.md](data.md): the stored records and their fields.
- [requirements.md](requirements.md): the requirements and their status.

Related apps: [Debate](../debate/README.md), [Executive EQ](../executive-eq/README.md) (shares the account history store), [Say It Straight](../say-it-straight/README.md).

Shared architecture: [../../../webui/architecture.md](../../../webui/architecture.md).
