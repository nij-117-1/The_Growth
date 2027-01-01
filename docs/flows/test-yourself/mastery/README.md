# Mastery (`mastery`)

## Summary

Mastery proves that the person knows a field, topic by topic. The person names a field (for example "Kubernetes" or "Contract law"). The AI drafts a list of topics for it, and the person can remove or add topics. For each topic, the AI examiner asks one question at a time, follows up on the answer, and gives a verdict (Passed, Partly there or Not yet) with what was right, what was missing, a strong answer and, when a quote is found in the person's own sources, that quote. Each topic moves through five proof levels: Recall, Explain, Apply, Defend and Teach. A level is earned by passing on two different days, and is rechecked later. Mistakes go into a mistake book and come back until a later exam shows they are fixed. A Hostile room runs a practice debate with three AI characters on one topic, then gives a debrief; it never changes proof levels.

Short terms:

- **Field**: the subject being mastered. Up to 10 fields per person.
- **Topic**: one part of the field. Up to 60 topics per field.
- **Proof level**: 0 to 5. Level 0 means not proven yet.
- **Exam**: a run of questions on one topic, at the next level or a recheck.
- **Verdict**: the result of an exam (Passed, Partly there, Not yet).
- **Mistake book**: the list of wrong answers, with the right answer from the AI. Open mistakes return; fixed ones move to "Fixed".
- **Sources**: passages the person pastes from books or notes they trust. The examiner judges against them.

## Where it is reached

- **Navigation board**: the Test yourself category, group "Start here", item "Mastery" (`webui/src/features/navigation/lib/app-categories.ts`).
- **Every URL**:
  - `/test-yourself/mastery` (the only page route; the five views are shown on this page, not at their own URLs).
- **Redirects from old addresses** (permanent, in `webui/next.config.ts`):
  - `/path/mastery` and `/path/mastery/...` go to `/test-yourself/mastery`.
- **Page title**: "Mastery | My Path" (metadata in `webui/src/app/(authenticated)/test-yourself/mastery/page.tsx`). The on-page heading is "Mastery".

## Sub-apps, tabs, and modes

- **Sub-apps**: None.
- **Tabs (views on one page)**:
  - **Examine**: the daily screen. One question at a time, then the verdict. Shown as "Examine".
  - **Hostile room**: three AI characters pressure the person on one topic, then a debrief. Shown as "Hostile room".
  - **Territory**: the topics as a map, with levels, and controls to add, remove or suggest topics. Shown as "Territory".
  - **Mistakes**: the mistake book. Shown as "Mistakes", with the count of open mistakes beside it.
  - **Sources**: the passages the person trusts. Shown as "Sources".
- **Modes**: "Speak each line aloud" is an option in the Hostile room (it reads the AI's lines aloud, using the browser voice or the server voice when that is set up).
- **Shared data and design**: the field, topics, sources and mistakes are one document for the person (`path.mastery`). The Scoreboard and My Path are separate screens and do not read Mastery's levels.

## Access

- The page calls `validateIdentity()` (`mastery/page.tsx`). Every action also calls it first (`lib/action-helpers.ts`, function `run`). A person who is not signed in is stopped.
- The section layout (`webui/src/app/(authenticated)/test-yourself/layout.tsx`) also checks sign-in.
- The AI model must be configured. Otherwise the person sees: "The AI could not answer. Nothing was lost. Check Settings > AI, then try again."
- Rate limit: 30 AI calls per person per minute by default (`AI_CALLS_PER_MINUTE` can change it). Over the limit: "You have made many AI requests in a short time. Wait a minute and try again."

## Exits and outcomes

- **Leave exam** (two taps): discards the open exam. No verdict, no change.
- **Get the verdict** (after the last question): saves the verdict, moves the topic's level as the rules say, adds mistakes and marks fixed ones.
- **I disagree** (two taps, on a verdict): undoes that verdict for the topic and the mistake book. The proof level goes back to how it was before.
- **Leave room** (two taps): discards the open Hostile room.
- **End now and debrief**, **Get my debrief**: ends the room and writes the debrief. Adds up to three mistakes to the mistake book.
- **I disagree** (on a debrief, two taps): removes the mistakes that debrief added.
- **Remove** a topic (two taps): deletes the topic and its mistakes, and any exam or room about it.
- **Remove** a field (two taps, under "Manage fields"): deletes the field and all its progress.
- **Delete** a mistake (two taps): removes it from the mistake book.
- **Remove** a source (two taps): removes the passage.

## Open questions

- Verdict and debrief are AI judgements. The screens say so ("Judged by AI, which can be wrong"). Accuracy was not tested.
- The speaking option can send the AI's line to the server voice endpoint (`/api/voice/speak`) when server voice is set up. Which service answers that endpoint was not traced here.
- Nothing was run in a browser. Screen text and behaviour were read from the source files.
- Some copy in `Examine.tsx` and `HostileRoom.tsx` is long; its behaviour at phone widths was read from class names only.

## Index

- [architecture.md](architecture.md): parts of the app, the five views, request paths, AI calls.
- [flow.md](flow.md): the pages and views in order, with the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the saved records and their fields.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related apps: [Scoreboard](../scoreboard/README.md), [Challenges](../challenges/README.md), [Expert Answer](../expert-answer/README.md), [Theoretical Questions](../theoretical-questions/README.md).
