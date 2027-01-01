# Craft Studios (`/create/studio`)

## Summary

Craft Studios is the practice space for a craft or skill: art, music, writing, design, photo and film, performance, making, business and innovation, and science and technology. A tenth page, "Any other field", lets the person type any field and get the same five tools for it. The index page lists the nine fixed studios and the "any field" box. Each studio page shows one drill for today, the studio's own tools, five common tools that every studio has, and links to related tools elsewhere in the app.

Terms used here:

- **Studio:** one practice area, with a fixed list of techniques, drills, masters (people whose work is studied), and project ideas in code.
- **Drill:** a short repeat-practice task. One drill is chosen per studio per calendar day, the same for everyone on the same day.
- **Common tool:** one of five tools every studio has: "Learn a technique", "Daily drill", "Study a master", "Make a project", "Get feedback".
- **Studio tool:** a browser tool or a studio exercise that belongs to one studio.

## Where it is reached

- **Navigation board:** Create category, "Start here" group, item "Craft Studios" (`webui/src/features/navigation/lib/app-categories.ts`).
- **Every URL:**
  - `/create/studio`: the index. Page file: `webui/src/app/(authenticated)/create/studio/page.tsx`.
  - `/create/studio/<studio>`, where `<studio>` is one of: `art`, `music`, `writing`, `design`, `photo`, `performance`, `making`, `business`, `science`, `any`. Page file: `webui/src/app/(authenticated)/create/studio/[studio]/page.tsx`. An unknown value shows the not-found page.
- **Redirects:** `/gym/studio/:path*` moves to `/create/studio/:path*` (`webui/next.config.ts`).
- **Also reached from:** the Create hub's "Craft Studios" card (`/create/studio`), and links from other Create pages.

## Sub-apps, tabs, and modes

**The nine studios and the any-field page** (each on `/create/studio/<slug>`):

- **Drawing and art** `/create/studio/art`: has the Colour trainer and the Figure drawing timer as tools.
- **Music** `/create/studio/music`: has the Ear trainer, Rhythm trainer, Metronome, Chord and tune player, and Record and listen as tools. Shows a four-week starter path for today instead of one drill.
- **Writing** `/create/studio/writing`.
- **Design** `/create/studio/design`.
- **Photo and film** `/create/studio/photo`.
- **Performance** `/create/studio/performance`.
- **Making** `/create/studio/making`.
- **Business and innovation** `/create/studio/business`.
- **Science and technology** `/create/studio/science`.
- **Any other field** `/create/studio/any`: the person types a field (for example "pottery") and gets the five common tools for it.

**Studio tools** (these open their own pages in the Create category; they are documented in their own folders):

- Drawing and art: [Colour trainer](../colour-trainer/README.md) (`/create/studio/colour-trainer`), [Figure drawing timer](../figure-drawing-timer/README.md) (`/create/studio/figure-timer`).
- Music: [Ear trainer](../ear-trainer/README.md) (`/create/studio/ear-trainer`), [Rhythm trainer](../rhythm-trainer/README.md) (`/create/studio/rhythm-trainer`), [Metronome](../metronome/README.md) (`/create/studio/metronome`), [Chord and tune player](../chord-and-tune-player/README.md) (`/create/studio/chord-player`), [Record and listen](../record-and-listen/README.md) (`/create/studio/recorder`).

**Studio exercises** (32 in total, each at `/gym/x/studio-<studio>-<name>`). Shown under each studio's "tools" heading:

- Drawing and art (3): Shape drills, Perspective drills, Style explorer.
- Music (3): Melody and chord builder, Songwriting, Practice feedback.
- Writing (4): Story builder, Character maker, Poetry workshop, Dialogue practice.
- Design (3): Layout and type trainer, Design critique, Redesign challenge.
- Photo and film (4): Composition trainer, Shot planner, Visual story, Editing practice.
- Performance (4): Acting scenes, Improv, Dance ideas, Stage presence.
- Making (5): Cooking, Home care, Crafts, Fashion, Woodwork.
- Business and innovation (3): Problem finder, Idea tester, Pitch practice.
- Science and technology (3): Hypothesis maker, Experiment designer, Invention lab.

These exercises use the shared exercise runner. Their content is in [the shared gym doc](../../shared/gym-exercises/README.md) and is not repeated here.

**Common tools** (five for each studio, at `/gym/x/studio-<studio>-<key>`):

- Learn a technique (about 15 minutes), key `learn`.
- Daily drill (about 10 minutes), key `drill`.
- Study a master (about 15 minutes), key `master`.
- Make a project (about 30 minutes), key `project`.
- Get feedback (about 5 minutes), key `feedback`.

**Related tools elsewhere in the app** (shown in a side list on the studio page):

- Drawing and art: Visual Feedback (`/create/visual-feedback`) and Observation Trainer (`/think/observation-trainer`).
- Photo and film: Observation Trainer.
- Music: Practice Log (`/organise/practice-log`), a "Posture check" entry that opens Visual Feedback, and Task of the Day (`/create/daily-task`).

## Access

- The index and studio pages do not call the sign-in check themselves. The signed-in layout above them (`webui/src/app/(authenticated)/layout.tsx`) calls `requireAccountReady()` and `validateIdentity()` before rendering. The Music results read also calls `validateIdentity()`.
- The Music page reads the person's practice results. If that read fails, the page still shows the drills and the starter path, with the results part left out.

## Exits and outcomes

- Opening a studio: `/create/studio/<slug>`.
- "Start today's drill": opens the studio's daily drill exercise (`/gym/x/studio-<slug>-drill`).
- Music "Open" links: the Ear trainer, Rhythm trainer, and Record and listen pages.
- Music "I did it": saves one practice result for the "Sing or play" step. See [data.md](data.md).
- The any-field form: opens `/create/studio/any` and remembers the field for the exercise screens.
- "← All studios": back to `/create/studio`.

## Open questions

- The "Posture check" entry for Music points to Visual Feedback, and its name is set in code. Whether it should be named differently was not asked.
- The number of drills per studio is five for every studio; the day chooses one by calendar date. Whether the date is the person's local day or the server's day was not traced in this page.
- Layout at phone widths was read from class names, not rendered.

## Index

- [architecture.md](architecture.md): parts, server and browser split, and what is shared.
- [flow.md](flow.md): the index, the studio page, and the actions.
- [design.md](design.md): layout, patterns, and the differences from the UI rules.
- [data.md](data.md): the stored field, the music practice results, and what the music steps write.
- [requirements.md](requirements.md): what the pages must do, with status and checks.
