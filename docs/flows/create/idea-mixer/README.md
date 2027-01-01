# Idea Mixer (`/create/mixer`)

## Summary

Idea Mixer gives the person two unrelated everyday things, such as "umbrella" and "library", and asks what one new idea they could make from both. The person can spin new words from a built-in list, type their own, or ask the AI model for two new words. They write the idea, then save it (with or without AI feedback), or put it on the "Try it this week" list. Recent saved mixes are listed in a collapsed panel.

Terms used here:

- **Pair:** the two words on screen. The first and second "thing".
- **Mix:** one saved idea made from one pair. Its task text reads "Combine “…” and “…” into one new idea."
- **Try it this week:** the list of ideas to test in real life, kept on the Creative Exercises page.

## Where it is reached

- **Navigation board:** Create category, "Practise" group, item "Idea Mixer" (`webui/src/features/navigation/lib/app-categories.ts`).
- **Every URL:** `/create/mixer`. Page file: `webui/src/app/(authenticated)/create/mixer/page.tsx`.
- **Also reached from:** the "Idea Mixer" card on [Creative Exercises](../creative-exercises/README.md). The card goes to `/create/mixer`, not to the shared runner.
- **Shared-runner address:** `/gym/x/create-mixer` exists as the exercise's own page. The saved-work link on this screen points there. See [the shared gym doc](../../shared/gym-exercises/README.md).
- **Redirects:** `/gym/create/:path*` moves to `/create/:path*` (`webui/next.config.ts`).

## Sub-apps, tabs, and modes

None. One screen. The screen has a main area (the pair and the idea box) and a side area ("Save, next steps and saved mixes") that holds the save buttons, the try-list button, and the collapsed saved-mixes panel.

## Access

- The page calls `validateIdentity()`. A signed-out person is sent to `/login`.
- The saved-mixes list is read on the server. If that read fails, the screen shows "Could not load your saved mixes. Your current mix is kept." The mixer still works.
- The AI buttons use the person's own AI model profile. Without one, the person sees "Add a model profile in Settings > AI, or ask an admin to configure a shared key."

## Exits and outcomes

- **Save only:** stores the idea as a saved mix. No AI call.
- **Get AI feedback:** sends the task and the idea to the AI model, then stores the idea with feedback.
- **Add to Try it this week:** puts the idea on the Creative Exercises list. Only the first 300 characters are added.
- **Mix two new things:** replaces the pair with two random words from the built-in list, and clears the idea box.
- **Ask AI for two things:** replaces the pair with two AI-written words, and clears the idea box.
- **Back:** the "← Creative Exercises" link goes to `/create`.

## Open questions

- Whether the shared saved-work page at `/gym/x/create-mixer` shows the same mixes was not checked.
- Saves from this screen do not add to the progress record (see [data.md](data.md)). Whether that is intended is not stated in the code comments.
- The phone layout of the two word boxes (stacked or side by side) was read from class names. Not run in a browser.

## Index

- [architecture.md](architecture.md): parts, server and browser split, AI calls.
- [flow.md](flow.md): the screen, its states, and its actions.
- [design.md](design.md): layout, patterns, and the differences from the UI rules.
- [data.md](data.md): saved mixes, the draft kept in the browser, and the word list.
- [requirements.md](requirements.md): what the app must do, with status and checks.
