# Idea Gym (`/create/idea-gym`)

## Summary

Idea Gym is a timed game for having many ideas. The person gets one open question, lists as many answers as they can (optionally against a countdown), then picks their best idea and may make it better. The round can be saved, with or without AI feedback. Saved rounds show in a "Your past rounds" panel. A chosen idea can also be put on the "Try it this week" list.

Terms used here:

- **Question (topic):** the open question the round answers, for example "How many ways could you use an empty glass jar?"
- **Round:** one pass through the game, from the question to the pick. A round is saved as one work record.
- **Timer:** an optional countdown for the listing step.
- **Try it this week:** the list of ideas the person wants to test in real life. It lives on the Creative Exercises page.

## Where it is reached

- **Navigation board:** Create category, "Start here" group, item "Idea Gym" (`webui/src/features/navigation/lib/app-categories.ts`).
- **Every URL:** `/create/idea-gym`. Page file: `webui/src/app/(authenticated)/create/idea-gym/page.tsx`.
- **Also reached from:** the "Idea Gym" card on [Creative Exercises](../creative-exercises/README.md) (`/create`).
- **Shared-runner address:** `/gym/x/create-idea-gym` also exists in the shared exercise runner, as the exercise's own page (the saved-work links point there). See [the shared gym doc](../../shared/gym-exercises/README.md).
- **Redirects:** `/gym/create/:path*` moves to `/create/:path*` (`webui/next.config.ts`).

## Sub-apps, tabs, and modes

This app has no sub-apps, tabs, or modes. It has three steps inside one screen: **setup** (choose the question and timer), **list** (add ideas), and **pick** (choose the best, improve it, save). The steps are described in [flow.md](flow.md).

## Access

- The page calls `validateIdentity()`. A signed-out person is sent to `/login`.
- The page reads the person's saved rounds on the server. If that read fails, the page still loads and the history panel shows a failure message; the round still works.
- The AI parts (new question, AI feedback on the saved round) use the person's own AI model profile. If none is set, the person sees "Add a model profile in Settings > AI, or ask an admin to configure a shared key."

## Exits and outcomes

- **Save only:** stores the round in the person's saved work. No AI call. Counts toward the progress record for Idea Gym.
- **Get AI feedback:** sends the question and the round to the AI model, then stores the round with feedback. Counts the same way.
- **Add to Try it this week:** puts the chosen idea on the Creative Exercises list.
- **Start a new round:** clears the screen and moves the question to the next starter. The saved round stays saved.
- **Back links:** "← Creative Exercises" goes to `/create`. "See all saved work" in the history panel goes to `/gym/x/create-idea-gym`.

## Open questions

- Whether the shared saved-work page at `/gym/x/create-idea-gym` lists rounds in the same way as the history panel was not checked.
- The exact wording of the retry button in the error box was not copied (it comes from the shared states component, not traced here).
- Phone layout and the timer's display on small screens were read from class names only. Not run in a browser.

## Index

- [architecture.md](architecture.md): parts, server and browser split, AI calls.
- [flow.md](flow.md): the three steps, states, and actions.
- [design.md](design.md): layout, patterns, and the differences from the UI rules.
- [data.md](data.md): saved rounds, the draft kept in the browser, and the progress record.
- [requirements.md](requirements.md): what the app must do, with status and checks.
