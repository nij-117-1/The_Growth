# Rhythm trainer

## Summary

The Rhythm trainer plays a one-bar rhythm and asks the person to tap it back. A bar is four beats, each split into four sixteenth-note slots, so a pattern is a set of up to sixteen slots where the clap sounds. The person first hears four count-in clicks, then the pattern (in Listen mode), then taps it back after four more count-in clicks. The app scores each try out of 100 and shows which claps were on time, early, late, or missed. Scores are saved as practice results.

In the catalogue it sits in the Create category, in the **Practise** group, with the one-line purpose "Listen to a rhythm and tap it back." (`docs/APP_CATALOGUE.md`, section "## Create (14)").

Terms used in this document:

- **Bar**: one bar of four beats, 16 sixteenth slots long.
- **Slot**: one sixteenth of the bar, numbered 0 to 15.
- **Clap**: a sound in the pattern. Each clap is one slot.
- **Tap**: the person's press on the tap pad, or Space or Enter while the pad has focus.
- **Level**: Easy, Medium, or Hard, each with five patterns.
- **Try**: one round of tapping back, with one score.
- **Count-in**: four clicks before the bar starts.

## Where it is reached

- **Navigation board**: Create, **Practise** group, "Rhythm trainer".
- **Studio page**: Craft Studios, then Music (`/create/studio/music`), under "Music tools". The card text is "Listen to a rhythm, then tap it back."
- **Music plan**: the "Today, about 10 minutes" card on the Music studio page links to this tool with a level in the address (`?level=Easy`, `?level=Medium`, and so on), one per week's rhythm level.
- **Mind Gym page**: `/gym` lists the studio tools as drills. The drill links to `/create/studio/rhythm-trainer`.
- **URL**: `/create/studio/rhythm-trainer`, with an optional level: `/create/studio/rhythm-trainer?level=Medium`. The page file is `webui/src/app/(authenticated)/create/studio/rhythm-trainer/page.tsx`.
- **Level values in the address**: `Easy`, `Medium`, `Hard`. A missing or unknown value opens Easy.
- **Redirect from an old address**: `/gym/studio/rhythm-trainer` moves permanently to `/create/studio/rhythm-trainer` (rule `/gym/studio/:path*` in `webui/next.config.ts`).
- **Back link**: "← Music", to `/create/studio/music`.

## Sub-apps, tabs, and modes

- **Levels**: Easy, Medium, and Hard. Each level has its own patterns, its own saved results (`rhythm.Easy`, `rhythm.Medium`, `rhythm.Hard`), and its own recent-score bars. They share one page.
- **Speeds**: Slow (70 beats a minute), Medium (90), Fast (115). A speed is a setting, not a separate tool, and does not change the saved name of the result.
- **Listen and Tap it back**: two actions on one screen. Listen plays the pattern without scoring. Tap it back scores the try.
- **Show pattern and Hide pattern**: a toggle. At Easy the pattern is shown first; at Medium and Hard it is hidden until after the try.

## Access

- **Login**: required. The Create layout (`webui/src/app/(authenticated)/create/layout.tsx`) calls `validateIdentity()`.
- **Server-side check**: `readStudioResults()` (`webui/src/features/gym/studio/data.ts`) calls `validateIdentity()`. The save action `logStudioAction` (`webui/src/features/gym/studio/actions.ts`) calls it again.
- **Other roles**: no extra role check for this page.

## Exits and outcomes

- **Back link**: "← Music" returns to the Music studio page. Nothing is saved by leaving.
- **After a try**: "Tap it back again" runs another try at the same pattern. "New rhythm" moves to the next pattern at this level. "Move up to Medium" or "Move up to Hard" appears after a score of 85 or more, and moves to the next level.
- **Save failure**: the score stays on screen. "Your last result was not saved. You can keep practising." appears under the recent scores.
- **A try with no taps**: nothing is saved. The app treats it as not practice.

## Architecture and design summary

- **Parts**: a server page that reads the level from the address, a client component that plays the rhythm, records the taps, scores them, and shows the grid, and pure rules for patterns, timing, scoring, and feedback. Details are in `architecture.md`.
- **Screens**: a three-step strip, the level and speed choices, the rhythm card with the 16-slot grid and the pad, and the recent-score bars. Layout and patterns are in `design.md`.
- **Stored data**: one practice-log entry and one activity-log entry per scored try. Fields are in `data.md`.
- **Pages and steps**: in `flow.md`.
- **What is built and what is not**: in `requirements.md`.

## Open questions

- Checked by reading only: the scoring rules (`rhythm.ts`, `rhythm-feedback.ts`) were read. The tests `webui/src/features/gym/studio/lib/rhythm.test.ts`, `rhythm-feedback.test.ts`, and the page's `rhythm-trainer.test.ts` and `rhythm-trainer-rules.test.ts` were not run.
- Not checked: the tap timing on real devices. The code corrects for the device's audio output delay, and the comment says wireless headphones can still make a player look late. This was not measured.
- The "Move up" suggestion is only a suggestion. Whether people use it was not checked.
- The Music plan's "Rhythm" step asks for a number of rounds (`DAILY.rhythmRounds`, 3 a day). A try with no taps saves nothing, so a skipped try does not count toward that number.
