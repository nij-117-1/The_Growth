# /personal/trip-checklist
Status: stays as is
Address: /personal/trip-checklist

## Purpose
A person opens it to sort out what is needed before they travel.

## What is inside
One page, no sub-apps.

- Fixed sections: Documents, Money, Getting there, Health and safety, If something goes wrong.
- "Your own items": add and remove, up to 30.
- Progress bar, "Next up" step, and "Start a new trip", which unticks everything and keeps own items.

The checklist is shared across all skills.

## Design
Keep the current layout.

```
Phone                   Desktop
┌ Trip checklist ──┐    ┌ Trip checklist ───────────────┐
│ 5 of 17 ready ▓░ │    │ 5 of 17 ready ▓▓░░░░          │
│ Next up [Done]   │    │ Next up            [Mark done]│
│ Documents        │    │ Documents     | Money         │
│ Money ...        │    │ Getting there | Health        │
│ Your own items   │    │ If wrong      | Your items    │
│ [New trip]       │    │ [Practise talk] [New trip]    │
└──────────────────┘    └───────────────────────────────┘
```

- Main button: "Mark done" on the next item.
- Empty: "Nothing added yet" under own items, with examples.
- Loading: boxes and buttons are disabled while saving.
- Error: the shared error state with retry.
- Done: "All ... ready. Your trip is ready to go." and it says this is saved to the activity log. No Finish panel.

## Flow
1. Open and see how many are ready.
2. Tick the next item, or any item. Add your own.
3. When all are ticked, the finished message shows.
4. Next step offered: practise lost luggage and check-in talk. Later, start a new trip.

## Connections
- Comes from: the menu and search.
- Goes to: `/linguistic/roleplay` (linguistic-roleplay.md). Nothing is passed.
- Reads: the saved trip (ticked items, own items, trip id).
- Writes: the trip, and log entry `tools:trip:<id>` (`self`, area life, "Trip checklist completed") when all are ticked. Unticking removes it. A new trip keeps the old entry.

## Skill and modes
None. It is a checklist. No skill switch, subskill, Practice/Test or hints. A tick entry gives the normal tick XP within the daily cap (`../GAME_RULES.md`, "XP").

## If the merge is rejected
Not applicable. No merge is proposed (K02).

## Build
No step for the page. `../STEPS.md` S12 for the menu place. Guide: `../changes/personal.md`, `/personal/trip-checklist`.

## Done when
- A full list logs once. Unticking one removes the entry.
- A new trip keeps the earlier entry and the own items.
- Saved lists open unchanged.
- The page is reachable from the new menu and search.

## Discussion points
- Menu place. Proposal: under Tools, linking to this address (suggested, not decided). Other: stay in Personal.
- Should completing it give XP? Proposal: keep the tick, as today. Other: log it unscored.
- Handoff to Roleplay. Proposal: plain link. Other: pass `?topic=` for airport talk.

## Decisions
