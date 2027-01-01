# Colour trainer

## Summary

The Colour trainer trains the eye for colour. It has two practice modes. In **Match a colour**, the person moves three sliders (hue, saturation, lightness) until their colour looks like a target colour, then checks the match out of 100. In **Find the opposite**, the person sees a start colour and picks which of four colours sits opposite it on the colour wheel. Each check or answer is saved as a practice result, and a progress panel shows today's checks and the last 7 days.

In the catalogue it sits in the Create category, in the **Practise** group, with the one-line purpose "Train your eye to match and name colours." (`docs/APP_CATALOGUE.md`, section "## Create (14)"). The catalogue also lists the tabs as "Match, Opposite". The screen's labels are "Match a colour" and "Find the opposite" (see Open questions).

Terms used in this document:

- **Hue**: the colour family, in degrees around the colour wheel (0 to 359).
- **Saturation**: how strong the colour is, from 0 to 100 percent.
- **Lightness**: how light the colour is, from 0 to 100 percent.
- **Opposite**: the colour exactly halfway round the wheel, 180 degrees from the start hue.
- **Check**: one saved result, either one match check or one answer in Find the opposite.

## Where it is reached

- **Navigation board**: Create, **Practise** group, "Colour trainer".
- **Studio page**: Craft Studios, then Drawing and art (`/create/studio/art`), under "Drawing and art tools". The card text is "Mix a colour by eye and find opposite colours."
- **Mind Gym page**: `/gym` lists the studio tools as drills. The drill links to `/create/studio/colour-trainer`.
- **URL**: `/create/studio/colour-trainer`. The page file is `webui/src/app/(authenticated)/create/studio/colour-trainer/page.tsx`.
- **Redirect from an old address**: `/gym/studio/colour-trainer` moves permanently to `/create/studio/colour-trainer` (rule `/gym/studio/:path*` in `webui/next.config.ts`).
- **Back link**: "← Drawing and art", to `/create/studio/art`.

## Sub-apps, tabs, and modes

- **Match a colour**: one of two modes on the same screen. Uses the same page, the same saved results file, and the same progress panel. Its results are saved under the activity name `colour.match`.
- **Find the opposite**: the second mode on the same screen. Shares the page and the progress panel. Its results are saved under `colour.opposite`.

The mode switch is a segmented control labelled "Practise". The default mode is Match a colour. Each mode is a separate component, so switching modes discards the current round in the mode being left. When the person switches back to Match a colour, it starts again with the colour the page gave it first, not a new one.

## Access

- **Login**: required. The Create layout (`webui/src/app/(authenticated)/create/layout.tsx`) calls `validateIdentity()`.
- **Server-side check**: `readStudioResults()` (`webui/src/features/gym/studio/data.ts`) calls `validateIdentity()`. The save action `logStudioAction` (`webui/src/features/gym/studio/actions.ts`) calls it again and takes the owner from the server.
- **Other roles**: no extra role check for this page.

## Exits and outcomes

- **Back link**: "← Drawing and art" returns to the studio page. Nothing is saved by leaving.
- **Match, after a check**: "Next colour" gives a new target and resets the sliders.
- **Find the opposite, before an answer**: "Skip" moves to a new colour without saving.
- **Find the opposite, after an answer**: "Next colour" moves to a new colour.
- **Save failure**: the round stays on screen and the message "Your last result was not saved. You can keep practising." appears in the progress panel.

## Architecture and design summary

- **Parts**: a server page, a client component with two modes and a progress panel, and pure colour helpers. Details are in `architecture.md`.
- **Screens**: one screen with a mode switch, a main drill area, and a progress panel beside it on wide screens. Layout and patterns are in `design.md`.
- **Stored data**: one practice-log entry and one activity-log entry per check or answer. Fields are in `data.md`.
- **Pages and steps**: in `flow.md`.
- **What is built and what is not**: in `requirements.md`. The catalogue says the tool trains people to "name" colours, and the code does not have a naming step.

## Open questions

- The catalogue lists the tabs as "Match" and "Opposite". The code labels them "Match a colour" and "Find the opposite". This document uses the code's labels.
- The catalogue says "match and name colours". The code has no colour-naming step (see `requirements.md`).
- The unit tests in `webui/src/features/gym/studio/lib/colour.test.ts`, `colour-feedback.test.ts`, and `colour-rules.test.ts` were not run.
- Checked by reading only: the score formula (a colour-difference distance, with the score reduced by 1.5 times the distance) was read in `webui/src/features/gym/studio/lib/colour.ts`. Its match to human perception was not tested.
- Screen-reader names of the colour swatches read "Yours colour" and "Target colour" (the label is the word plus "colour"). Not tested with a screen reader.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request path, connections, and external calls.
- [flow.md](flow.md): numbered steps and the one page specification.
- [design.md](design.md): layout on desktop and phone, patterns, colour roles, and rules.
- [data.md](data.md): stored records, fields, lifecycle, and the example record.
- [requirements.md](requirements.md): numbered requirements with status, acceptance checks, and sources.
- Related: [Craft Studios](../craft-studios/README.md), [Figure drawing timer](../figure-drawing-timer/README.md), Practice Log app (organise category, not yet documented in this folder).
- Platform architecture: [webui architecture](../../../webui/architecture.md).
