# Debate

## Summary

Debate (the Debate Engine) lets a person practise defending a position against an AI opponent. The person chooses a topic, the opponent's style, and which side to argue. An AI persona is written for each side, and the two argue turn by turn. The person can type each statement or ask the AI to write one. After each typed statement, an AI coach gives a short note. When the person ends the debate, an AI judge scores both sides and names a winner, a strongest and a weakest argument. Judged debates are kept in a record.

The page title is "Debate Engine". The three steps shown are "Set up", "Argue", and "Verdict".

## Where it is reached

- Navigation board: category Communicate, section "Practise", as "Debate". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- URL: `/communicate/debate`. Page file: `webui/src/app/(authenticated)/communicate/debate/page.tsx`.
- Old address: `/practice/debate` and everything under it redirect permanently to `/communicate/debate` (`webui/next.config.ts`; also `webui/src/features/navigation/lib/app-categories.ts`).
- Linked from the app's page list (`webui/src/features/pages/data/pages.ts`) and from the agent prompt that points to Debate for scored practice (`webui/src/features/agent-builder/prebuilt/agents/explore.ts`).
- Listed in the starter packs for skill workspaces (`webui/src/features/skill-workspace/lib/starter-packs.ts`).

## Sub-apps, tabs, and modes

This page has no tabs. It has these modes, which are steps on the same page:

- Set up: the persona form and the topic. Shares the parent's data and design.
- Argue: the chat with the opponent, the composer, the coach notes, and the "Notes on the last turn" panel. Shares the parent's data and design.
- Verdict: the judge's result, the winner, and the scores. Shares the parent's data and design.
- Record: the list of judged debates, shown while no debate is open. Shares the parent's data and design.

Sessions: the page is wrapped in the tool-session wrapper (`ToolSessions`), so the person can keep several named debate sessions, each with its own state.

## Access

- The page is under the route group `(authenticated)`.
- The record action validates identity on the server before it reads the sessions (`webui/src/features/practice/debate/actions/index.ts`, where the comment says `validateIdentity` runs outside the error wrapper so its redirect is not caught).
- Each other action's identity check was not read in full; see open questions.

## Exits and outcomes

- Ending a debate produces a verdict and keeps it in the record. Starting a new debate or clearing the session archives the judged verdict first (`archiveVerdict` in `DebatePage.tsx`).
- The record is shown while no debate is open. It reads each session's saved verdicts and the past verdict list (up to 10 listed).
- Session changes are kept by the session wrapper; switching sessions waits for any running step to finish.

## Open questions

- The Argue and Verdict screens (`components/results/`: `DebateBoard`, `DebateComposer`, `DebateVerdict`, `CoachCard`, `PersonaCard`, `DebateRecord`) were not read in full. Their on-screen text is not listed except where read.
- The topic-suggestion and topic-improve actions (`lib/topics.ts`) were read for their model calls only; the on-page buttons beyond "Surprise me" were not read.
- The server actions' identity checks other than the record action were not read.
- The phone layout was not run.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the AI calls.
- [flow.md](flow.md): the steps, the page spec, and the on-screen text.
- [design.md](design.md): layout, patterns, and interaction rules.
- [data.md](data.md): the stored records and their fields.
- [requirements.md](requirements.md): the requirements and their status.

Related apps: [Negotiation](../negotiation/README.md), [Say It Straight](../say-it-straight/README.md).

Shared architecture: [../../../webui/architecture.md](../../../webui/architecture.md).
