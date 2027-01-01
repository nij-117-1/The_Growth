# Flattery Trainer

## Summary

The Flattery Trainer is a short practice conversation about giving compliments that people believe. The AI invents an everyday moment (for example, a teammate who stayed late to fix a demo). The AI plays that person. The person chats for up to six lines, trying to praise well. Then the AI coach scores the person's lines on four parts (specific, believable, fits the moment, about them), says how the other person felt at the end (warmed, politely unmoved, or suspicious), suggests a stronger line, and gives one focus for a retry.

The catalogue line is "Practise compliments that are believed, in a short live conversation with coaching."

The app's slug in the docs is `flattery`. Its URL is `/communicate/flattery-trainer`.

## Where it is reached

- Navigation: the Communicate board, group "Practise" (`webui/src/features/navigation/lib/app-categories.ts`).
- Main URL: `/communicate/flattery-trainer`. The route group `(authenticated)` is not in the URL.
- Old address: `/practice/flattery-trainer` and everything under it redirects permanently to `/communicate/flattery-trainer` (`webui/next.config.ts`).
- Page file: `webui/src/app/(authenticated)/communicate/flattery-trainer/page.tsx`. Page title "Flattery Trainer".

## Sub-apps, tabs, and modes

This app has no tabs. It has one page with three views:

- **Setup**: choose the person, how they take praise, and optionally describe a real moment. Purpose: invent the moment. Shares nothing with the other views except the saved session.
- **Conversation**: the chat with up to six lines from the person, the scene card "What you noticed", and the "Finish and get coaching" button. Purpose: practise.
- **Coaching report**: the score, what worked, what fell flat, a stronger line, a focus for the retry, and the other person's private thoughts (in a disclosure). Purpose: learn and retry. It compares with the attempt before when there is one.

A retry ("Try again with this line" or "Start the moment fresh") keeps the same moment and starts a new conversation.

## Access

- The page sits in the `(authenticated)` route group, inside the Communicate layout.
- Every server action calls `validateIdentity()`. The username is never taken from the browser.
- The page is wrapped in `ToolSessions` with tool id `practice.flattery-trainer` and label "moment". The saved conversation belongs to the signed-in account.

## Exits and outcomes

- **Finish and get coaching**: ends the conversation and asks for a report. Needs at least one line from the person.
- **Try again with this line** (on the report): starts a new conversation on the same moment, with the stronger line in the box.
- **Start the moment fresh** (on the report): starts a new conversation on the same moment with an empty box.
- **New moment** (two-step): discards the current moment and its conversation, and returns to Setup.
- **Outcome**: a coaching report. Each report writes one activity record (see `data.md`). Nothing else is kept on the account.

## Open questions

- Not run here: the views at phone widths, and the reload behaviour (read from the session wrapper only).
- The prompt wording was read from `lib/prompts.ts`, but the model's output was not checked.
- The `features/practice/flattery-trainer/lib/retry.ts` helper only trims the stronger line to the message limit. It is not tested here beyond its test file.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request paths, and the AI calls.
- [flow.md](flow.md): the numbered steps and the page spec.
- [design.md](design.md): layout, patterns, colour roles, and the interaction rules.
- [data.md](data.md): stored records, fields, and lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.

Related apps: [Executive EQ](../executive-eq/README.md) and [Everyday Conversations](../everyday-talk/README.md) also practise a live conversation with the AI in a role.

Architecture of the whole web app: [webui architecture](../../../webui/architecture.md).
