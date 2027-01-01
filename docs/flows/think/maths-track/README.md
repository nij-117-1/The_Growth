# Maths track

## Summary

Maths track is the app at `/think/maths`. It teaches ten maths topics one at a time. Each question is typed, and each wrong answer shows the worked steps. The app makes every question in the browser, from rules in the code. No AI is used. A person starts with a short starting check (one question per topic), then practises a topic in rounds of six, and revisits missed kinds on a review schedule.

Terms used in this doc:

- **Topic**: one of ten maths areas (see the list below).
- **Level**: one of three levels per topic, 1 to 3. Level 1 is the easiest.
- **Round**: six questions in a row, on one topic, or on missed kinds (a review round), or the starting check (one question per topic).
- **Counted answer**: an answer that moves the level and the review schedule. A similar question after a miss, and a right answer after a hint, are practice and are not counted.
- **Review schedule**: a box system. A miss puts a kind back to the first box, due now. A right answer on a due item moves it on. Boxes are due after 0, 1, 3, 7, 14, and 30 days, and a kind leaves the schedule after a right answer in the last box.
- **Starting check**: the first round. It sets the starting level of each topic.

The ten topics, with the blurb shown on the topic card (from `TOPIC_INFO` in `webui/src/features/gym/maths/lib/topics.ts`):

- Adding and subtracting: "Totals and change."
- Multiplying: "Several of the same thing."
- Dividing: "Sharing and price per item."
- Fractions: "Parts of a whole."
- Percentages: "Tips, shares and parts of 100."
- Discounts, change and interest: "Prices going up and down."
- Ratios: "Recipes and mixes that scale."
- Units: "Metres, grams, minutes."
- Chance: "Odds, and what a test result means."
- Reading data: "Averages and differences in a small chart."

## Where it is reached

- Navigation board: Think category, "Learn" group, `/think/maths` (`webui/src/features/navigation/lib/app-categories.ts`, line 27). Labelled "Maths track" in the navigation index (`nav-index.ts`, line 174).
- Think hub: "Maths", in the "Learn and apply" group (`webui/src/app/(authenticated)/think/page.tsx`). See [Think Drills](../think-drills/README.md).
- Daily session: not linked from it. The session's thinking step links only to `/think/daily`.
- URLs:
  - `/think/maths`: the only page.
- Redirects: none for this page in `webui/next.config.ts`.

## Sub-apps, tabs, and modes

- **Starting check** (placement): one question on each of the ten topics, at level 2. A right answer sets the topic's starting level to 2; a wrong answer sets it to 1. Shown as "Find my starting point" before the first check. Can be redone later as "Redo the starting check".
- **Topic round**: six questions on one topic, at its current level. Started from the topic cards or from "Start" after the check.
- **Review round** ("Try missed ones again"): up to six due kinds (topic and level pairs), from the review schedule. Shown when something is due.
- **Similar question**: after a miss, one more question of the same kind. It is practice and is not counted.
- **First step** (a hint): shows the first worked step, then the answer is practice and does not move the level.
- **Paused round**: a round can be paused with "Pause, finish later" and resumed from the start page.

Nothing in this app has its own account or data apart from the shared maths record.

## Access

- The page is in the authenticated area. It reads the signed-in username with `validateIdentity()` and renders with `force-dynamic` (`webui/src/app/(authenticated)/think/maths/page.tsx`).
- The save action calls `validateIdentity()` again, and takes the owner from the server (`webui/src/features/gym/maths/actions.ts`).

## Exits and outcomes

- **← Think**: the back link at the top, to `/think`.
- **My progress**: a link to `/gym/progress` on the start page.
- **Start / Practise <topic>**: starts a round on a topic, from the summary or the start page.
- **All topics**: returns to the start page from the summary.
- **Pause, finish later**: keeps the round in this tab and returns to the start page.
- **Stop without saving**: drops the round, with nothing saved.
- **Finish** (last question) or the end of a round: saves the round's counted answers.

Outcome of a saved round: topic levels move, due kinds change, a log entry is written, and a dated result is written. The summary shows each topic's move: "Up to level {n}", "Back to level {n} for now", "Level {n} of 3", or "Starts at level {n}" after the check.

## Open questions

- Phone and tablet layout was not run in a browser. Checked by reading only.
- The question generators (`features/gym/maths/lib/topics.ts`, `round.ts`) were read. Each topic's maker was read; the wording of each question was taken from the code, not from a run.
- Whether a paused round is still there after closing the tab was not run. The code says it is kept in the tab's session storage.
- The "Discounts, change and interest" topic's title is the longest; how it wraps on a phone was not run.

## Index

- [Architecture](architecture.md): the parts, the server and browser split, the request path.
- [Flow](flow.md): the one page, its states, and its actions.
- [Design](design.md): layout, patterns, colour roles, exceptions.
- [Data](data.md): the maths record, the round in the tab, and the log entries.
- [Requirements](requirements.md): numbered requirements with status and source.
- Related: [Think Drills](../think-drills/README.md), [Daily session](../daily-session/README.md), [Spaced revision](../../remember/spaced-revision/README.md).
- Webui architecture: [webui architecture](../../../webui/architecture.md).
