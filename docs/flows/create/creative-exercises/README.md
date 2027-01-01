# Creative Exercises (`/create`)

## Summary

Creative Exercises is the front page of the Create category. It lists six short exercises for having more and better ideas, shows a "Try it this week" list of ideas the person wants to test in real life, and links to the two exercises that have their own screens. The page title is **Creative Exercises**, and the header text is the category tagline, "Get better at having ideas and making things.", followed by "Pick one below. Rough ideas are welcome."

A **sub-app** is a separate exercise the person can open from this page. A **shared exercise** is one that opens the common exercise screen at `/gym/x/<id>`, documented in [the shared gym exercises doc](../../shared/gym-exercises/README.md).

## Where it is reached

- **Navigation board:** Create category, "Start here" group. The first item links to `/create` with the name "Creative Exercises" (`webui/src/features/navigation/lib/app-categories.ts`).
- **Every URL:**
  - `/create` (page file: `webui/src/app/(authenticated)/create/page.tsx`; the `(authenticated)` folder is a route group and does not appear in the URL).
- **Redirects from old addresses:** `/gym/create/:path*` moves permanently to `/create/:path*` (`webui/next.config.ts`). The legacy-path map in `webui/src/features/navigation/lib/app-categories.ts` also lists `/gym/create` → `/create`.
- **Other ways in:** each Create sub-app screen has a back link labelled "← Creative Exercises" that goes to `/create`.

## Sub-apps, tabs, and modes

The six exercises are read from the exercise catalogue (`webui/src/features/gym/create/exercises.ts`, filtered to the Create app). Two open their own screens; four open the shared exercise runner.

- **Idea Gym:** `/create/idea-gym`. Own screen. Answer one question with as many ideas as you can, then pick the best. See [idea-gym](../idea-gym/README.md). Its saved rounds go to the shared attempts store; this hub does not show them.
- **Creative Challenge:** `/gym/x/create-challenge`. Shared exercise. Make one small thing with one limit. Its saves go to the shared attempts store (`gym.attempts`), the same store the Create screens use.
- **Idea Mixer:** `/create/mixer`. Own screen. Put two unrelated things together. See [idea-mixer](../idea-mixer/README.md).
- **Reinvent It:** `/gym/x/create-reinvent`. Shared exercise. Change something that exists: swap, remove, reverse or combine.
- **Creative Unblock:** `/gym/x/create-unblock`. Shared exercise. Find one tiny first step when stuck. The exercise asks what feels stuck.
- **Inspiration Journal:** `/gym/x/create-journal`. Shared exercise, marked as private in the catalogue. The shared screen says "This can be personal. “Save only” keeps it in your account. “Get AI feedback” also sends it to your AI model." and makes "Save only" the primary button.

The hub does not use tabs or modes of its own. Its page has two regions: the exercise cards, and the "Try it this week" panel. The panel has no separate route.

## Access

- The page calls `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`). When the person is not signed in, the check redirects to `/login`, and adds the page they tried to reach as `next` when it is not `/dashboard`.
- The Create layout (`webui/src/app/(authenticated)/create/layout.tsx`) also checks the identity and reads the active master subject, which sets the scope for the Create screens.
- The page is read per person. Another person's exercises or "Try it this week" items never appear.

## Exits and outcomes

- Choosing an exercise card opens that exercise (own screen or shared runner).
- **My progress** opens `/gym/progress`, the shared progress page.
- The "Try it this week" panel keeps ideas in the person's account. Each one can be marked with what happened, or deleted after a second tap. Its data is in [data.md](data.md).
- The banner "tell us what happened" jumps to the panel (anchor `#create-tries`).

## Open questions

- The layout at phone widths and the two-column layout at the largest width were read from the class names, not rendered. Not checked in a browser.
- The shared runner's page (`/gym/x/<id>`) is documented in the shared gym doc, not here. This doc does not re-check its content.
- The "See saved work" link on the idea-gym and mixer screens points to `/gym/x/<id>`. Whether the shared page lists those saves is not confirmed here.

## Index

- [architecture.md](architecture.md): the parts of this page and how a change reaches the server.
- [flow.md](flow.md): the page, its states, and its actions.
- [design.md](design.md): layout and patterns on desktop and phone.
- [data.md](data.md): the stored "Try it this week" list and the shared exercise records this page reads.
- [requirements.md](requirements.md): what the page must do, with status and checks.
