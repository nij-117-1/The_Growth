# Exercise timers

## Summary

A timer for exercise and movement. The person picks one of six ready-made routines, starts the timer, and follows the moves shown for each work round, with a rest between rounds. When the routine ends, or when the person has paused for at least a minute, they can save the minutes to their movement log. The timer also sounds a short tone at each change.

Terms used in this app:

- **Routine:** a ready-made set of rounds with a move for each round.
- **Round:** one work period followed by one rest period.
- **Work and rest:** the two phases of a round. Work lengths are 30 seconds, 60 seconds, or 120 seconds, depending on the routine.
- **Move:** the name of the exercise for a work round. A short list repeats when there are more rounds than moves.
- **Stretch:** a hold of about 30 seconds per stretch. The code uses the word "hold" for these.

## Where it is reached

- **Route:** `/personal/body/timer`. Optional query parameter `preset`, whose value is a routine identifier, opens that routine. The folders `(authenticated)`, `personal`, and `body` are not in the URL.
- **From the Body home page:** the "Timers" button. Source: `webui/src/features/body/components/BodyHome.tsx`.
- **From the Body next-action card:** a suggestion for a gentle 5-minute stretch (`?preset=mobility-5`), a short strength session (`?preset=strength`), or a 10-minute stretch (`?preset=mobility-10`). Source: `webui/src/features/body/lib/body.ts`.
- **Navigation:** the search index lists "Timers" under "Body" (`webui/src/features/navigation/lib/nav-index.ts`). Category and descriptions: `app-categories.ts` and `page-descriptions.ts`.
- **Old addresses:** `/body/:path*` and `/wellbeing/body/:path*` redirect to `/personal/body/:path*` (see `webui/next.config.ts`).

## Sub-apps, tabs, and modes

The six ready-made routines, as the screen shows their names:

- **Stretch, about 5 minutes:** seven holds, 30 seconds each with 10 seconds rest.
- **Stretch, about 10 minutes:** fifteen holds, 30 seconds each with 10 seconds rest.
- **Stretch, about 15 minutes:** twenty-two holds, 30 seconds each with 10 seconds rest.
- **Strength circuit, 2 rounds:** five moves repeated over ten rounds, 30 seconds work and 45 seconds rest. The label and the configured rounds do not agree; see Open questions.
- **Walk and run, beginner:** eight rounds, 60 seconds of gentle running and 90 seconds of walking.
- **Rounds, 3 × 2 minutes:** three rounds, 2 minutes work and 1 minute rest.

The screen has no tabs. It has a routine picker and one timer panel.

## Access

- Signed-in people only. The page calls `validateIdentity` (`webui/src/features/identity/lib/auth-guard.ts`). Saving also checks the session.
- The timer itself works in the browser without a server call. Only the save needs the server.

## Exits and outcomes

- **Back to Body** goes to `/personal/body`.
- **Save {n} min to my log** saves the minutes to the movement record and to the recovery log's training minutes for that day. After it succeeds, an "Open Body" link appears.
- **Reset** returns the timer to its start. Nothing is saved.
- Nothing is sent to an AI model.

## Open questions

- **Catalogue names differ from the screen.** The catalogue lists "Stretch, 5 minutes" and similar. The screen shows "Stretch, about 5 minutes". The screen's names are used here.
- **Strength routine:** the label says "2 rounds" but the configured rounds are 10. The routine summary line under the picker shows the configured number. Which is intended was not decided from the code.
- **Sound and screen wake** depend on the browser. They were read from code only; not run on a phone.
- **Minutes logged** are the elapsed time converted by a helper in the practice timer module. That helper was not read for this document.

## Index

- `architecture.md`: the parts, the browser and server split, and the request path.
- `flow.md`: the page, its states, and its on-screen text.
- `design.md`: layout on desktop and phone, colour roles, and interaction rules.
- `data.md`: the movement record, the recovery log copy, and the activity entry.
- `requirements.md`: numbered requirements with status and checks.

Related apps: [Body basics](../body-basics/README.md), [Sleep](../sleep/README.md), [Body and recovery](../body-and-recovery/README.md), [Activity log](../activity-log/README.md).
