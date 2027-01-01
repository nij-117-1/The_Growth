# Feel
Status: proposed merge G29
Address: /personal/feel

## Purpose
A person opens it to steady themselves, or to note and understand how they feel.

## What is inside
Tabs. The page opens on the first tab, which is today's Feel front page.

- Feel: `/personal/feel`. "How are you right now?" (feeling, strength, one two-minute action), your record, and the directory of feeling exercises.
- Stressed now: `/personal/feel/stress`. Breathe, write what is on your mind, pick one thing. The written text is not logged.
- Pause: `/personal/feel/pause`. Breathing timer with strength before and after. Keeps past pauses.
- Wait ten minutes: `/personal/feel/wait`. Park an angry reply or urge, wait, then decide.
- Bounce back: `/personal/feel/bounce-back`. Keep the lesson from a setback, plan a retry, record how it went.
- Check-in: `/personal/feel/check-in`. Feeling and strength, with past check-ins.
- Patterns: `/personal/feel/patterns`. "What helps me": patterns, weekly note, monthly self-rating.
- Motivation: `/personal/motivation`. Its own two tools, Quote and Reflect, made by AI. Results can be saved to Notes.

The other feeling exercises at `/gym/x/...` stay in the directory. Stored data keeps its format and files.

## Design
Calm variant (`../changes/DESIGN.md` section 3). Tabs page (`ToolTabsHub`) with the scrolling tab bar and its own title.

```
Phone                     Desktop
┌ Feel ──────────────┐    ┌ Feel ───────────────────────────┐
│ [tabs, scrolling]  │    │ [Feel][Stressed now][Pause]...  │
│ How are you now?   │    │ How are you right now?          │
│ [feeling][strength]│    │ Your record                     │
│ Your record        │    │ [card] [card] [card]            │
│ cards, one column  │    │ [card] [card] [card]            │
└────────────────────┘    └─────────────────────────────────┘
```

- Main button: the one step of the open tab. Large targets on Stressed now.
- Empty: each tab says what will show here and how to start.
- Loading: names the step and keeps typed input.
- Error: says what failed and what is safe, with "Try again".
- Done: "Saved." No Finish panel, XP, quest words, rings or congratulations.
- The safety and help lines stay on every feeling tool.

## Flow
1. Open the page, or go straight to Stressed now.
2. Say how you feel and how strong it is.
3. Do the offered action or pick a tool.
4. Save. Next step offered: a related feeling tool or "What helps me".

## Connections
- Comes from: `/dashboard` (quest-board.md), "Stressed now" one tap away.
- Comes from: `/path/recovery` (body.md) links to Stressed now.
- Comes from: `/personal/promises` (goals.md) links to Feel to practise an apology.
- Comes from: `/communicate/real-situations` (conversations.md), where Hard conversation links to Pause.
- None of these pass any data.
- Goes to: `/gym/x/...` exercises (no spec file).
- Goes to: `/communicate/everyday-talk`, `/communicate/executive-eq`, `/communicate/negotiation` (conversations.md) and `/communicate/confidence-builder` (communicate-confidence-builder.md). Nothing is passed.
- Goes to: `/personal/log` (progress.md) from Patterns, and `/personal/notes` (personal-notes.md) with a saved Motivation result.
- Reads: its own check-ins, moments, notes and bounce-backs. Shared across all skills.
- Writes: log entries `checkin:<id>`, `moments:<id>`, `drill:stress:<id>`, `drill:wait:<id>`, `bounces:<id>`, `notes:<id>`, all `scored: false`, so 0 XP. Motivation logs nothing. No learning notes.

## Skill and modes
None. No skill switch, subskill, Practice/Test or hints (`../GAME_RULES.md`, "Skill mode and General mode"). Only the Motivation tool sends the active skill to its AI today. Stopping that is suggested, not decided.

## If the merge is rejected
All eight pages stay at their addresses. Feel stays the directory and links to each. Motivation keeps its Quote and Reflect tabs. The log rules and calm look apply the same way.

## Build
- `../STEPS.md`: S02 (unscored entries), S09 (Stressed now on Today), S13 (calm look), W08 (merge).
- Guide: `../changes/personal.md`, the `/personal/feel` sections and `/personal/motivation`.

## Done when
- Every card target still opens.
- Every tab works from its direct address, and old addresses redirect to the right tab.
- "Stressed now" is one tap from Today.
- A saved feeling entry shows 0 XP in the log. Deleting it removes it.
- No page here shows XP or quest text.

## Discussion points
- Motivation as a tab. Proposal: a Feel tab with Quote and Reflect inside. It already uses `?tool=quote` and `?tool=reflect`, so the Feel tab values must not clash. Other: keep it a separate page linked from Feel.
- Motivation and the skill. Proposal: stop sending it (suggested, not decided). Other: keep sending it.
- All feel exercises unscored, including people skills such as saying no. Proposal: yes (suggested, not decided). Other: score the people skills.
- Eight tabs. Proposal: scrolling tabs. Other: a choose-first page, which the merge map does not list for G29.
- Menu place. Proposal: reached from Today (suggested, not decided). Other: under Tools.

## Decisions
