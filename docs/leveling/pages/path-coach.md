# /path/coach
Status: stays as is
Address: /path/coach

## Purpose
A person opens it to let someone they trust follow one of their paths, or to coach someone else.

## What is inside
One page, called Coach circle. It is about people, not the AI Coach.

- Invitations to you, and paths you coach.
- Your coaches: state, progress bar, confirmed checkpoints, new comments.
- Invite form, folded away once you have a coach.
- Progress report to hand to someone without the app, with or without results.
- Sub-page `/path/coach/view`: the shared path seen by the coach.

A coach can look, comment and confirm. A coach never changes the path.

## Design
Keep the current layout.

```
Phone                  Desktop
┌ Coach circle ───┐    ┌ Coach circle ─────────────────────┐
│ invitation note │    │ invitation note                   │
│ coaching others │    │ Coaching others  | Invite form    │
│ my coaches      │    │ My coaches       | Report         │
│ invite          │    │                                   │
│ report          │    │                                   │
└─────────────────┘    └───────────────────────────────────┘
```

- Main button: invite a coach. With no path: "Make your path".
- Empty: "First make a path, then invite a coach to follow it." with an example.
- Loading: rendered on the server. Actions keep typed input.
- Error: says what failed and that nothing was lost.
- Done: the invitation, comment or confirmation shows in its list.

## Flow
1. Open the page. Answer any invitation.
2. Invite a person to one path and choose whether to share results.
3. Read comments and confirmations, or copy a report.
4. Next step offered: "See it" for an invitation, or "Make your path" when there is none.

## Connections
- Comes from: the menu. Proposed: links from `/skills` (skills.md) and `/tasks/promise-land` (goals.md) (suggested, not decided).
- Goes to: `/path/map` (goals.md) to make a path. Nothing passed.
- Goes to: `/path/coach/view?learner=...&path=...`, passing who the learner is and which path.
- Reads: the person's paths, path scores (the numbers also shown on skill-record.md), and coach grants.
- Writes: invitations, comments and confirmations. Nothing to the activity log. No XP: a comment or confirmation is not your finished work.

## Skill and modes
None. It follows a path, not a training round. No skill switch, subskill, Practice/Test or hints.

## If the merge is rejected
Not applicable. No merge is proposed (K02).

## Build
`../STEPS.md` S12 for the menu place only. Guide: `../changes/core.md`, `/path/coach` and `/path/coach/view`.

## Done when
- The page is reachable from the new menu and invitations still work.
- Who can see what is unchanged.
- The shared view never shows the learner's rank, time or log.
- No XP is recorded for coaching.

## Discussion points
- Menu place. Proposal: linked from Skills and Goals (suggested, not decided). Other: its own entry in one of the five areas.
- Name. Proposal: keep "Coach circle". Other: rename it, so it is not confused with the AI Coach.
- If G04 is approved, the path map becomes a Goals tab. Proposal: Coach circle stays separate and links to that tab. Other: make it a fifth Goals tab, which the merge map does not list.

## Decisions
