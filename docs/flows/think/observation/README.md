# Observation Trainer

Route: `/think/observation-trainer` (page file `webui/src/app/(authenticated)/think/observation-trainer/page.tsx`; the `(authenticated)` folder is a route group and does not appear in the URL).

Catalogue line: "Train your eye: look at a picture, write what you noticed, then see what you missed." (`docs/APP_CATALOGUE.md`, section Think).

## Summary

The Observation Trainer shows one picture and asks the learner to write what they noticed. The app then asks an AI model to describe the picture in full, to score the learner's notes from 1 to 10, and (optionally) to list the details the learner missed. A second mode, Coach chat, gives hints in a chat and scores the whole conversation when asked.

Terms used in this folder:

- **Round**: one picture, one set of notes, one score. Up to 10 recent rounds are kept for the score history.
- **Scan lens**: one of six named ways to look at a picture (listed below). Pressing a lens button starts a note line with that lens name.
- **Second look**: after a score, the learner marks each missed detail as "I see it now" or "I can't find it".
- **Blind spot**: a kind of detail (for example "People") that was missed in two or more of the recent rounds.

## Where it is reached

- Navigation board: the Think category lists it as "Observation" with the blurb "Practise noticing details in pictures." (`webui/src/app/(authenticated)/think/page.tsx`). It sits in the group the page calls "More".
- Category navigation: `webui/src/features/navigation/lib/app-categories.ts` lists `/think/observation-trainer` under Think.
- Other links to this route: the practice tool list (`webui/src/features/practice/lib/observation-trainer-tools.ts`), and the photo studio in `webui/src/features/gym/studio/studios.ts`, both point to `/think/observation-trainer`.
- Older address: `webui/src/features/navigation/lib/app-categories.ts` lists `/practice/observation-trainer` as an alias of this route. Whether the alias redirects was only read from code, not run.
- Only URL: `/think/observation-trainer`.

## Sub-apps, tabs, and modes

This app has two modes, chosen by a choice control labelled "Training mode" (`webui/src/features/practice/observation-trainer/components/pages/ObservationTrainerPage.tsx`). Both modes share the same image picker, the same training scenario settings, and the same saved form. They do not share a saved result.

- **Score my report** (default): the learner writes notes, optionally with a timed look at the image, then gets a score, a report, and (if "Show me the details I missed" is ticked) the missed details. Shares the parent's data and design.
- **Coach chat**: the learner sends observations a bit at a time to a coach. The coach gives hints and does not give the answers away. A button "Score my observations" scores the chat. Shares the parent's image picker and settings; its chat is kept only in the page's memory (see Open questions).

Six scan lenses, exact labels from `webui/src/features/practice/observation-trainer/lib/training.ts`:

- People
- Things
- Words and signs
- Light and colour
- Positions
- Odd or missing

## Access

- The route sits in the `(authenticated)` group. Its server actions call `validateIdentity()` from `webui/src/features/identity/lib/auth-guard.ts` before they read the image search or thumbnail. The model calls use `getLlmForCurrentUser`, which resolves the signed-in user's AI settings.
- The training and coach actions (`actions/train.ts`, `actions/coach.ts`) do not call `validateIdentity()` directly. They depend on the layout's sign-in and the user's AI setup. This was read from code; see Open questions.

## Exits and outcomes

- **Next image**: after a score, clears the image and notes and starts a new round (the score history is kept).
- **Edit my report**: reopens the notes for the same picture. A re-score of the same picture replaces the last history entry instead of adding one.
- **Focus next round on this**: on each blind spot, sets the "Focus on (optional)" field to that category and moves to a new image.
- **Change image**: removes the picture and resets the round.
- **Stop waiting**: stops the wait for a running model call. The report is kept; the page says "Stopped. Your report is kept, so you can run it again."
- **End chat** (Coach chat): removes the chat after a second tap.
- **Outcome**: a score out of 10 with a rating (Beginner, Intermediate, Advanced, Expert), strengths, areas to work on, and (when revealed) missed details with a training tip and a practice exercise.

## Open questions

- The coach chat is kept in React state (`coachSession`) in `ObservationTrainerPage.tsx`, not in the saved session. A page reload is expected to end the chat; this was read from code, not run.
- Whether the "Score my report" result is restored after a reload depends on the saved session (see `data.md`); the restore path was read from code only.
- Layout at phone widths, the pinned image behaviour, and the timed look were not run in a browser.
- The alias `/practice/observation-trainer` was only read from the navigation registry.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request paths, external calls.
- [flow.md](flow.md): pages, steps, and the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): stored records, fields, lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.

Related: the shared Think hub is `webui/src/app/(authenticated)/think/page.tsx`. The architecture note is `../../webui/architecture.md`.
