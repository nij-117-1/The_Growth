# Shared gym exercise engine

This folder documents the one exercise screen that many Mind Gym areas share, and the Mind Gym pages that list and track those exercises. It covers four pages and one screen type:

- **Today** (`/gym`): the Mind Gym start page. It picks one exercise for today.
- **My progress** (`/gym/progress`): counts of practice, in four-week periods.
- **My work** (`/gym/work`): every saved attempt, by day.
- **Exercise screen** (`/gym/x/[id]`): one page that runs any exercise from the shared registry. It shows the task, takes the person's attempt, optionally asks the AI for feedback, and keeps past attempts beside it.

Terms used in this folder:

- **Exercise**: one item in the shared registry. It has an `id`, a title, a one-line blurb, a minutes estimate, an input type (text, photo, or either), and instructions for the AI. Source: `Exercise` in `webui/src/features/gym/types.ts`.
- **Registry**: the single list of every exercise. It is built in `webui/src/features/gym/catalog.ts`, which joins four lists (create, studio, think, feel).
- **Attempt**: one saved answer to one exercise, with optional AI feedback.
- **Starter**: a ready-made task that works with no AI. Each exercise has a list of them. "Another task" steps through the list.
- **Mind Gym**: the area name for these pages. It is shown in the page titles.

## Summary

The route `/gym/x/[id]` has one page file. It looks up the exercise by its `id` in the registry. If the `id` is unknown, the page shows the Next.js not-found page. Otherwise it renders the same screen for every exercise. Differences between exercises come only from the exercise's data: its title, its starters, its input type, and its AI instructions.

The registry holds 102 entries, counted from the source files: 6 create, 82 studio (32 own exercises plus 50 generated common tools), 2 think, and 12 feel. The catalogue (`docs/APP_CATALOGUE.md`) lists the same ones under their areas. Two create entries (`create-idea-gym` and `create-mixer`) also have their own screens, so the shared screen is not their main entry point (see Open questions).

## Where it is reached

- **Today**: `/gym`. The "Mind Gym" entry in the area links (primary), in `webui/src/features/navigation/lib/area-links.ts`. Source: `webui/src/app/(authenticated)/gym/page.tsx`.
- **My progress**: `/gym/progress`. Linked from Today under the text "My progress". Source: `webui/src/app/(authenticated)/gym/progress/page.tsx`.
- **My work**: `/gym/work`. Linked from Today under the text "See my work", shown only when there is at least one saved attempt. Source: `webui/src/app/(authenticated)/gym/work/page.tsx`.
- **Exercise screen**: `/gym/x/<id>`, for example `/gym/x/think-argument`. Linked from:
  - Today, from the exercise cards (`webui/src/app/(authenticated)/gym/page.tsx`).
  - The Think hub (`webui/src/app/(authenticated)/think/page.tsx`).
  - Each studio page, for its exercises and common tools (`webui/src/app/(authenticated)/create/studio/[studio]/page.tsx`).
  - The Create hub, except for the two entries with their own screens (`webui/src/features/gym/create/components/CreateHub.tsx`).
  - The Feel breathing component, which links to `feel-reframe` (`webui/src/features/gym/feel/components/Breathing.tsx`).
  - My work, as "Practise this again" (`webui/src/features/gym/journey/components/Portfolio.tsx`).
  - The recipe finder, which links to `studio-making-cooking` (`webui/src/features/tools/recipe-finder/components/pages/RecipeFinderPage.tsx`).
- **Redirects from old addresses** (permanent, in `webui/next.config.ts`): old Mind Gym addresses move to their new homes. `/gym/feel/talk/*` goes to `/communicate/everyday-talk/*`, `/gym/check/*` goes to `/personal/brain-check-in/*`, `/gym/feel/*` goes to `/personal/feel/*`, `/gym/create/*` goes to `/create/*`, `/gym/studio/*` goes to `/create/studio/*`, `/gym/memory/*` goes to `/remember/memory/*`, `/gym/think/*` goes to `/think/*`, and `/gym/session/*` goes to `/think/session/*`. None of these redirects cover `/gym/x/`, `/gym/work` or `/gym/progress`.
- **The Edge** (`/gym/edge`) is a separate Mind Gym page. It is documented in [The Edge](../../organise/the-edge/README.md), not here.

The route group `(authenticated)` is a folder name only. The real URLs have no `(authenticated)` part.

## Sub-apps, tabs, and modes

All exercises use the same screen and the same saving path. The lists below group them by type. Each entry gives the route, the one-line purpose from the catalogue, and the source file that defines it. The `id` is the last part of the route.

### Think Drills (2 exercises)

Source of all entries: `webui/src/features/gym/think/exercises.ts`. Group name on Today: "Reason it out".

- **Argument Checker**: `/gym/x/think-argument`. Read a short argument and say where the reasoning is weak. Source: `webui/src/features/gym/think/exercises.ts`.
- **Problem Solving Lab**: `/gym/x/think-problem-lab`. Apply a simple method, step by step, to a real problem. Source: `webui/src/features/gym/think/exercises.ts`.

### Create Creative Exercises (4 exercises on the shared screen)

Source of all entries: `webui/src/features/gym/create/exercises.ts`.

- **Creative Challenge**: `/gym/x/create-challenge`. Make one small thing with a limit to push against. Uses the "Your field" input.
- **Reinvent It**: `/gym/x/create-reinvent`. Change something that exists: swap, remove, reverse or combine. Uses the "Your field" input.
- **Creative Unblock**: `/gym/x/create-unblock`. Stuck? Find one tiny first step. Shows the "What feels stuck?" input.
- **Inspiration Journal**: `/gym/x/create-journal`. Note something you noticed and turn it into an idea. Private: saving does not need AI.

### Studio exercises (32 own exercises)

Source of all entries: `webui/src/features/gym/studio/exercises.ts`, in the list named `OWN`. The route pattern is `/gym/x/studio-<studio>-<tool>`. The studio slugs are defined in `webui/src/features/gym/studio/studios.ts`.

- **Drawing and art**
  - Shape drills: `/gym/x/studio-art-shapes`. Build objects from simple shapes.
  - Perspective drills: `/gym/x/studio-art-perspective`. Make flat paper look deep.
  - Style explorer: `/gym/x/studio-art-style`. Draw one subject in a new style.
- **Music**
  - Melody and chord builder: `/gym/x/studio-music-melody`. Write a short tune or chord loop.
  - Songwriting: `/gym/x/studio-music-songwriting`. Write lyrics with a clear idea.
  - Practice feedback: `/gym/x/studio-music-practice`. Describe what you played. No audio is sent; feedback is based only on your words.
- **Writing**
  - Story builder: `/gym/x/studio-writing-story`. Grow a story from a small seed.
  - Character maker: `/gym/x/studio-writing-character`. Create someone who feels real.
  - Poetry workshop: `/gym/x/studio-writing-poetry`. Write a short poem and sharpen it.
  - Dialogue practice: `/gym/x/studio-writing-dialogue`. Write talk that hides and shows.
- **Design**
  - Layout and type trainer: `/gym/x/studio-design-layout`. Arrange words so they read well.
  - Design critique: `/gym/x/studio-design-critique`. Judge a design and say why.
  - Redesign challenge: `/gym/x/studio-design-redesign`. Fix something that annoys people.
- **Photo and film**
  - Composition trainer: `/gym/x/studio-photo-composition`. Frame a photo on purpose.
  - Shot planner: `/gym/x/studio-photo-shots`. Plan the shots of a short scene.
  - Visual story: `/gym/x/studio-photo-story`. Tell a story with pictures only.
  - Editing practice: `/gym/x/studio-photo-editing`. Make an edit that serves the story.
- **Performance**
  - Acting scenes: `/gym/x/studio-performance-acting`. Play a short scene with a goal.
  - Improv: `/gym/x/studio-performance-improv`. Make it up and keep it going.
  - Dance ideas: `/gym/x/studio-performance-dance`. Build a short movement phrase.
  - Stage presence: `/gym/x/studio-performance-presence`. Practise being calm and clear.
- **Making**
  - Cooking: `/gym/x/studio-making-cooking`. Cook one thing and learn from it.
  - Home care: `/gym/x/studio-making-home`. Do one home job and learn from it.
  - Crafts: `/gym/x/studio-making-crafts`. Make something small by hand.
  - Fashion: `/gym/x/studio-making-fashion`. Design and style clothes.
  - Woodwork: `/gym/x/studio-making-woodwork`. Plan and build safely.
- **Business and innovation**
  - Problem finder: `/gym/x/studio-business-problems`. Spot a problem worth solving.
  - Idea tester: `/gym/x/studio-business-idea-test`. Find the weak spot in an idea early.
  - Pitch practice: `/gym/x/studio-business-pitch`. Say your idea clearly in a minute.
- **Science and technology**
  - Hypothesis maker: `/gym/x/studio-science-hypothesis`. Turn a wondering into a testable claim.
  - Experiment designer: `/gym/x/studio-science-experiment`. Plan a fair and safe test.
  - Invention lab: `/gym/x/studio-science-invention`. Sketch something new that works.

### Studio common tools (5 tools in each of 10 studios, 50 exercises)

Source of all entries: `webui/src/features/gym/studio/exercises.ts`, from the list named `COMMON_TOOLS` and the function `commonId`. The route is `/gym/x/studio-<studio>-<tool>`. Studios: `art`, `music`, `writing`, `design`, `photo`, `performance`, `making`, `business`, `science`, and `any` (for "Any other field"). The title gets the studio name added, for example "Learn a technique: Music". The "any" studio has the title without a studio name and uses the "Your field" input.

- **Learn a technique**: `/gym/x/studio-<studio>-learn`. Try one technique step by step and say how it went. Source: `webui/src/features/gym/studio/exercises.ts`.
- **Daily drill**: `/gym/x/studio-<studio>-drill`. A short repeat-practice to do today. Source: `webui/src/features/gym/studio/exercises.ts`. The studio page links to this one as its start-today drill.
- **Study a master**: `/gym/x/studio-<studio>-master`. Look closely at great work and borrow one idea. Source: `webui/src/features/gym/studio/exercises.ts`.
- **Make a project**: `/gym/x/studio-<studio>-project`. Plan and make something small and finished. Source: `webui/src/features/gym/studio/exercises.ts`.
- **Get feedback**: `/gym/x/studio-<studio>-feedback`. Share your own work and get one thing to improve. Source: `webui/src/features/gym/studio/exercises.ts`.

### Feel exercises (12 exercises)

Source of all entries: `webui/src/features/gym/feel/exercises.ts`. Every Feel exercise is marked private, so the screen offers "Save only" first.

- **Reframe**: `/gym/x/feel-reframe`. Look at a hard moment in another fair way. Group: "Steady yourself".
- **Perspective Switch**: `/gym/x/feel-perspective`. Retell a disagreement as the other person would tell it. Group: "Understand others".
- **Listening Trainer**: `/gym/x/feel-listening`. Hear what was meant, not only what was said. Group: "Understand others".
- **Say no kindly**: `/gym/x/feel-say-no`. Turn something down clearly, without over-explaining. Group: "Conflict and boundaries".
- **Apologise well**: `/gym/x/feel-apologise`. Own your part without excuses. Group: "Conflict and boundaries".
- **Repair after a row**: `/gym/x/feel-repair`. Reopen the conversation after things went wrong. Group: "Conflict and boundaries".
- **Start a friendship**: `/gym/x/feel-friends`. Turn a familiar face into a friend. Group: "Friends and connection".
- **Keep in touch**: `/gym/x/feel-keep-touch`. Reach out before a friendship drifts. Group: "Friends and connection".
- **Say thank you properly**: `/gym/x/feel-thank`. Name what someone did and why it mattered. Group: "Friends and connection".
- **Comfort someone**: `/gym/x/feel-comfort`. Support a person who is grieving or ill. Group: "Friends and connection".
- **Know your limits**: `/gym/x/feel-limits`. Decide your limit before someone asks. Group: "Conflict and boundaries".
- **Trust dilemmas**: `/gym/x/feel-trust`. What keeps trust, and what keeps people safe. Group: "Friendship and trust".

The Feel area itself is documented in [Feel](../../personal/feel/README.md).

## Access

- Today, My progress and My work call `validateIdentity()` on the server and take the owner from it. Source: `webui/src/features/identity/lib/auth-guard.ts`.
- The exercise screen's server actions call `validateIdentity()` themselves. The owner is never taken from the browser.
- The `(authenticated)` layout also calls `validateIdentity()` (and imports `requireAccountReady()`) for every page in the group. Source: `webui/src/app/(authenticated)/layout.tsx`.
- What a signed-out person sees was not traced.

## Exits and outcomes

- **Back link**: on the exercise screen, "← <label>" goes to the exercise's `back` target. For studio exercises this is the studio page. For all others it is the area page (for example the Think or Feel page).
- **Today**: each area card goes to its area page. The "Daily brain session" row goes to `/think/session`. "My progress" goes to `/gym/progress`. "See my work" goes to `/gym/work`.
- **My progress**: "Do today’s exercise" goes to `/gym`.
- **My work**: "See your check-ins" goes to `/personal/feel/check-in`. Each saved item has "Practise this again", which goes to `/gym/x/<id>`.
- **Saved result**: the attempt is stored and counted. See [data.md](data.md).

## Open questions

- Checked by reading only: no page was run in a browser. Layout at phone and desktop widths, contrast and focus rings are not checked.
- `create-idea-gym` and `create-mixer` are in the registry, so `/gym/x/create-idea-gym` and `/gym/x/create-mixer` will render. The Create hub and the round history link them to their own screens instead. `RoundHistory` does link to `/gym/x/create-idea-gym`. Which of the two addresses is the intended one was not decided in the code.
- Exercise attempts do not add to "My progress". The progress page reads a separate list of session results, and the exercise screen does not write to it. The catalogue does not say whether this is intended.
- Today links to `/think/daily`. There is no static page folder for it. A dynamic `[drill]` folder exists under `webui/src/app/(authenticated)/think/`. The route it resolves to was not traced.
- The "Delete everything" action on My work removes every saved attempt, the emotion check-ins, and the Feel records kept with them (moments, notes, bounces). It also clears the Think trainer record. It does not clear session results. The code is in `webui/src/features/gym/journey/actions.ts`; see [data.md](data.md). The writer of the activity keys `gym:create:<id>` was not traced.

## Index

- [architecture.md](architecture.md): the parts of the engine, the server and browser split, and the request path.
- [flow.md](flow.md): the pages in order, with a spec for each page and for the exercise screen.
- [design.md](design.md): layout, patterns, colour roles, and interaction rules.
- [data.md](data.md): the stored records, their fields, and what happens to them over time.
- [requirements.md](requirements.md): the numbered requirements, with status and source.
- Architecture for the whole webui: [../../../webui/architecture.md](../../../webui/architecture.md).
