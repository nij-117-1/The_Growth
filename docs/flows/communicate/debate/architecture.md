# Debate: architecture

## Parts

- Route page: `webui/src/app/(authenticated)/communicate/debate/page.tsx`. Sets the title "Debate Engine", wraps the page in `ToolSessions` with the tool id `practice.debate` and the label "debate", and renders `DebatePage`.
- Tool-session wrapper: `webui/src/features/sessions/components/tool-sessions.tsx`. Keeps several named sessions, each with its own form and debate.
- Page component: `webui/src/features/practice/debate/components/pages/DebatePage.tsx`. A client component. It holds the persona form, the session, the topic and side choices, the turn composer state, the verdict, and the record.
- Result components: `components/results/DebateBoard.tsx` (the chat and statements), `DebateComposer.tsx` (the input), `DebateVerdict.tsx` (the judge's result), `CoachCard.tsx` (coach notes), `PersonaCard.tsx` (the two personas), `DebateRecord.tsx` (the list of judged debates).
- Form fields: `components/fields/DebateTopicField.tsx` (topic text and shortcuts), `components/fields/SideField.tsx` (side choice).
- Server actions: `features/practice/debate/actions/index.ts`. Create a persona, run a debate turn, judge a debate, coach a typed statement, and read the record.
- Model steps (server only): `lib/generate.ts` (persona and judge, each a forced tool call through `runStructured`), `lib/turn.ts` (one turn, `runDebateTurn`, which calls the model's chat interface directly), `lib/coach.ts` (coach notes), `lib/topics.ts` (topic ideas and topic improvement).
- Record (server only): `lib/record.ts` reads each debate session's saved verdicts and the past verdict list through the session repository (`features/sessions/lib/session-repo`).
- Presets and prompt text: `lib/options.ts` (archetype, influence, style and topic presets, with a test file) and `lib/instructions.ts` (prompt text).
- Types and schemas: `types/index.ts` (form, persona, turn, judge, coach, statement and session schemas), with a test file.
- Constants: `lib/constants.ts` (storage keys and the tool id, safe to use on both sides).

## Server and browser split

- Browser: the form, the session state, the statement composer, the verdict display, and the record list. The session state (topic, personas, history, statements, verdict) is kept in the person's tool session on the server when the server is reachable; it falls back to this device's browser storage.
- Server: persona creation, turns, judging, coaching, topic ideas, and the record read.
- Browser-side model calls: none in the files read.

## Request path

```text
Start debate → createPersonaAction (pro) + createPersonaAction (con) → model (forced tool call) → zod check → page stores both personas and the session
Opponent turn → debateTurnAction → runDebateTurn (server only) → model chat call → zod check → page adds the spoken argument to the chat; the notes go to the side panel
Typed statement → coachDebateStatementAction → model (forced tool call) → zod check → page attaches the coach note to the statement
End debate → judgeDebateAction → model (forced tool call) → zod check → page stores the verdict; archive on replace or clear
Record → getDebateRecordAction → validateIdentity → getDebateRecord → readAllSessionData → summary list
```

## Connections to other apps

- Reads the person's other debate sessions through the session repository (its own tool id `practice.debate`). No other app's data is read.
- Writes no activity-log entry in the files read.
- Linked from the agent prompt and the page list (see README.md).

## AI and external calls

- What runs on the server: persona creation, judging, coaching, topic ideas and topic improvement, and each opponent turn. All model calls go through the server.
- What user data is sent to the model:
  - Persona: the archetype, speech style, intensity, influences, topic, side, and any custom constraints.
  - Turn: the two personas' prompts, the topic, the history of the debate (both sides' statements), the strategy, the evidence and the length, plus any direction the person typed for an AI turn.
  - Coach: the topic, the side, the typed statement (up to 4000 characters) and up to 10 earlier statements (up to 4000 characters each).
  - Judge: the topic and both sides' full transcripts.
- What comes back: a persona (a name, a system prompt, a stance, priorities, values and quirks); a spoken argument with short analysis, a core claim and a closing question; coach notes (strength, weakness, suggestion and a rating from 1 to 5); a verdict (two scores from 0 to 10, the strongest and weakest argument, the winner, reasoning and comments); and topic ideas.
- On failure: each action returns an error result that the page shows. The typed text is kept in the composer.
- Personal data: the text the person writes is sent to the model. "eu-compliance-review applies" because user text is sent to a model.
- The AI-generated status of each statement is kept (`source` is "ai" or "typed") and shown in the record.
