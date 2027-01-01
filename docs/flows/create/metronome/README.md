# Metronome

## Summary

The Metronome plays a steady click at a chosen speed, in beats a minute. The first beat of each bar is higher. The person can set how many beats are in a bar (2, 3, 4, or 6), and can make every second or every fourth bar silent, so they must keep the beat themselves. A row of numbered beat circles shows which beat is sounding. The Metronome does not save anything.

In the catalogue it sits in the Create category, in the **Tools** group, with the one-line purpose "A steady click to practise with." (`docs/APP_CATALOGUE.md`, section "## Create (14)").

Terms used in this document:

- **Beat**: one pulse of the click.
- **Bar**: a group of beats. The number of beats in a bar is the "beats in a bar" setting.
- **Silent bar**: a bar with no click, so the person keeps time alone. The beat circles go dashed during a silent bar.
- **Tempo name**: the traditional Italian name for a speed (for example Andante) with a plain-English gloss (for example "walking pace").
- **Beats a minute (bpm)**: the speed.

## Where it is reached

- **Navigation board**: Create, **Tools** group, "Metronome".
- **Studio page**: Craft Studios, then Music (`/create/studio/music`), under "Music tools". The card text is "A steady click, with silent bars to test you."
- **Mind Gym page**: `/gym` lists the studio tools as drills. The drill links to `/create/studio/metronome`.
- **URL**: `/create/studio/metronome`. The page file is `webui/src/app/(authenticated)/create/studio/metronome/page.tsx`.
- **Redirect from an old address**: `/gym/studio/metronome` moves permanently to `/create/studio/metronome` (rule `/gym/studio/:path*` in `webui/next.config.ts`).
- **Back link**: "← Music", to `/create/studio/music`.

## Sub-apps, tabs, and modes

- **Sub-apps**: None.
- **Tabs**: None.
- **Modes**: None. Silent bars is a setting ("Never", "Every 4th bar", "Every 2nd bar") on the same screen.

## Access

- **Login**: required. The Create layout (`webui/src/app/(authenticated)/create/layout.tsx`) calls `validateIdentity()` before any Create page renders. The Metronome page itself does not read any data.
- **Server-side check**: none for this tool's own data, because it has none.
- **Other roles**: no extra role check.

## Exits and outcomes

- **Back link**: "← Music" returns to the Music studio page. The click stops when the page is left.
- **Stop**: ends the click. The beat circles clear.
- **Nothing is saved**: the Metronome does not write practice results, and it does not appear in the practice log.

## Architecture and design summary

- **Parts**: a server page with a frame, and one client component that schedules the clicks and shows the beat row, the speed controls, and the settings. Details are in `architecture.md`.
- **Screens**: one card with the beat row and Start on the left, and the speed and settings on the right from the small breakpoint up. Layout and patterns are in `design.md`.
- **Stored data**: none. See `data.md`.
- **Pages and steps**: in `flow.md`.
- **What is built and what is not**: in `requirements.md`.

## Open questions

- Checked by reading only: the click timing (scheduled on the audio clock about 0.15 seconds ahead, checked every 25 milliseconds) was read in `Metronome.tsx`. The timing was not measured with a tool or by ear.
- The unit test `webui/src/features/gym/studio/lib/metronome.test.ts` was not run.
- The beat row is hidden from screen readers (`aria-hidden`). Screen-reader users hear the status text ("Keep with the click." or "Silent bar: keep the beat yourself."), but not each beat. Whether this is enough was not tested with a screen reader.
