# Confidence Builder

## Summary

Confidence Builder helps a person feel more confident by doing small, real-life tasks. The person picks an area (for example "Speaking up"), optionally adds a situation that is coming up and any limits, and an AI model writes three to five small tasks for them. The person starts one task, rates their confidence from 1 to 5, does the task in real life, rates again, and saves the round to a history. The app shows the change in rating, suggests the next task, and offers a higher comfort level when ratings in an area keep rising.

The page title is "Confidence Builder". The header text is "Confidence grows by doing. Try one small real-life task at a time and see how your rating changes."

The app has three pages: the home page with two tabs, a page to create a task set, and a page for one saved task set.

## Where it is reached

- Navigation board: category Communicate, section "Practise", as "Confidence". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- Home URL: `/communicate/confidence-builder`. Page file: `webui/src/app/(authenticated)/communicate/confidence-builder/page.tsx`.
- New task set URL: `/communicate/confidence-builder/new`. Page file: `.../confidence-builder/new/page.tsx`.
- One task set URL: `/communicate/confidence-builder/<id>`, where `<id>` is the saved set's id. Page file: `.../confidence-builder/[id]/page.tsx`.
- Old addresses: `/practice/confidence-builder` and everything under it redirect permanently to `/communicate/confidence-builder` (`webui/next.config.ts`).
- Linked from the personal Feel page as "Confidence Builder" (`webui/src/app/(authenticated)/personal/feel/page.tsx`).

## Sub-apps, tabs, and modes

- Task sets (tab on the home page, default): the next-step card, the saved task sets, and the "How it works" help when there are no sets. Shares the parent's data and design.
- History (tab on the home page): the list of finished rounds with a note and the before and after ratings, with a summary. Shares the parent's data and design. Component: `features/practice/confidence-builder/components/HistoryPanel.tsx` (its on-screen text was not read).
- New task set (route `/new`): a form to choose an area, a comfort level, and optional details. Shares the parent's data.
- Task set (route `/[id]`): one saved set, its tasks, and its coach note. Shares the parent's data.

## Access

- The home page loads sets and the practice log through server actions that call `getCurrentIdentity()` (`webui/src/features/practice/confidence-builder/actions.ts`).
- Each action reads the person's identity on the server. The owner is never taken from the browser.
- The page group is `(authenticated)`, which is not part of the URL.

## Exits and outcomes

- "New task set" (button on the home page and on the set list) goes to `/communicate/confidence-builder/new`.
- Creating tasks opens the new set's page (`/communicate/confidence-builder/<id>`).
- "Start this task" starts a round and shows the round card on the home page.
- Saving a finished round shows "Saved. You did it: <task title>", with the before and after ratings.
- A finished round is stored in the history and is written once to the activity log.
- Deleting a task set returns the person to the home page. Deleting a history entry also removes its activity-log entry.

## Open questions

- The active round card (`ActiveRound.tsx`) and the history list (`HistoryPanel.tsx`) were not read in full. Their on-screen text and the rating buttons are not listed in `flow.md`.
- The log hook (`hooks/useConfidenceLog.ts`) was not read.
- The delete control on a task set uses a two-tap button (`TwoTapButton.tsx`); its confirm text was not read.
- The phone layout and the sticky submit bar were not run in a browser.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the AI calls.
- [flow.md](flow.md): the three pages, their steps, and their on-screen text.
- [design.md](design.md): layout, patterns, and interaction rules.
- [data.md](data.md): the stored records and their fields.
- [requirements.md](requirements.md): the requirements and their status.

Related apps: [Say It Straight](../say-it-straight/README.md), [Hard conversation](../hard-conversation/README.md).

Shared architecture: [../../../webui/architecture.md](../../../webui/architecture.md).
