# Negotiation: architecture

## Parts

- Route page: `webui/src/app/(authenticated)/communicate/negotiation/page.tsx`. Sets the title "Negotiation Practice", wraps the page in `ToolSessions` with the tool id `practice.negotiation`, the label "negotiation", the picker option and the description, and renders `NegotiationPage`.
- Tool-session wrapper: `webui/src/features/sessions/components/tool-sessions.tsx`. Keeps several named sessions and shows the session list first.
- Page component: `webui/src/features/practice/negotiation/components/pages/NegotiationPage.tsx`. A client component with the set-up form, the chat, the composer, the coach review, the session report, and the progress list.
- Board and preview: `components/results/NegotiationBoard.tsx` (the chat and the coach panel side by side), `components/results/NegotiationPreview.tsx` (the brief before the talk), `components/results/CoachPanel.tsx` (coach reviews of drafts), `components/results/NegotiationReport.tsx` (the final report).
- Progress list: `components/NegotiationProgress.tsx`, which shows the finished negotiations and the average score.
- Account save toggle: `webui/src/features/people/components/SaveToggle.tsx`, and the account history hook `webui/src/features/people/components/use-history.ts`.
- Server actions: `features/practice/negotiation/actions/index.ts`. Four actions: create the brief and the opening message, take a turn with the opponent, review a draft, and evaluate the session.
- Model calls (server only): `lib/opponent.ts` (the opponent's reply, through the model's chat interface), `lib/prompts.ts` (prompt text), `lib/brief.ts` and `lib/brief-line.ts` (brief text and its one-line summary).
- Report and progress: `lib/report.ts` (report shape and rules, with a test file), `lib/progress.ts` (keeps up to 30 entries, average score, with a test file), `lib/next-step.ts` (the next step shown under the composer, with a test file), `lib/opponent.ts` and `lib/schema.ts` (with tests).
- Options: `lib/options.ts` (difficulty, stakes, domain and opponent style choices).
- Types: `types/index.ts` (brief, form, chat messages, internal position, review, session report, history entries).
- Shared explainer hooks and shell: `features/learning/explainer/` (`ExplainerPageShell`, `DraftStatus`, `FormActions`, `usePersistedForm`, `usePersistedState`, `useToolRequest`).
- Shared custom select: `features/practice/components/fields/CustomSelectField.tsx`.
- Trend helper: `features/people/lib/model.ts` (`categoryTrends`, which needs two scored sessions).

## Server and browser split

- Browser: the form, the chat, the draft box, the coach panel, the report display, the progress list, and the account save toggle. The session, the form and the progress list are kept through the persistence hooks; inside the tool-session wrapper they are saved to the active server session.
- Server: the brief, the opponent's replies, the draft reviews, the session report, and the model calls. The opponent's internal position is returned to the browser with each reply.
- The opponent's reply is produced on the server (`lib/opponent.ts` imports `server-only`), so the model key and the opponent's notes are not sent to the browser.

## Request path

```text
Start negotiation → generateScenarioAction → model (brief and opening message) → zod check → page stores the session with the opening message
Send message → opponentTurnAction → opponent reply (server) → zod check → page adds both messages and the opponent's internal position
Review draft → reviewDraftAction → coach review (model) → zod check → page adds the review to the coach panel
Finish → evaluateSessionAction → session report (model) → zod check → page shows the report and records the progress entry
Save to account (if turned on) → people history "negotiation" → scores only
```

## Connections to other apps

- Shares the people history store with Executive EQ (`people.history.negotiation` and `people.history.executive-eq`). Only this app's scores are written under "negotiation".
- Linked from Career and Feel pages (see README.md).
- Uses the tool-session wrapper (`practice.negotiation`), which is not shared with other apps.

## AI and external calls

- What runs on the server: the brief, the opponent's turns, the draft reviews, and the session report.
- What user data is sent to the model:
  - Brief: the settings chosen (difficulty, stakes, domain, opponent style) and the person's description (up to 1000 characters).
  - Opponent turn: the brief, the full conversation so far, and the person's latest message.
  - Draft review: the brief, the conversation so far, and the draft the person has not sent.
  - Report: the brief, the conversation, and the final outcome text the person typed.
- What comes back: a brief (title, context, each side's role, goal and constraints, key issues, the opponent's starting stance, and the person's walk-away point); an opponent reply with an internal position (satisfaction 0 to 10, willingness to concede high, medium or low, concessions made, key demands); a draft review (tactics used, what worked, what to change, a suggested rewrite, a coach message and an effectiveness rating 1 to 10); and a session report (overall score 0 to 100, six category scores 0 to 10, and moments with what was said, a better way, and why).
- The opponent's internal position is not shown to the person as the opponent's speech; the code says the opponent never reads drafts.
- On failure: each action returns an error result and the page shows it. The typed message and draft are kept.
- Personal data: yes. The person's description and messages can contain personal or financial detail. "eu-compliance-review applies" because user text is sent to a model.
