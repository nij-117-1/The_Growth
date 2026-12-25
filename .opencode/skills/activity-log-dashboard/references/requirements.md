# Requirements: activity log, overview, Quest view

The single list of what "we have it" means. Change it here; both skills read it.

## Log
- **L1** An activity log is stored per user on the server, written atomically under a file lock.
- **L2** The owner comes from `validateIdentity()`; the client cannot submit log entries.
- **L3** Completing a task records one entry.
- **L4** Ticking a habit records one entry.
- **L5** Finishing a My Path session records one entry.
- **L6** A Mind Gym round or saved attempt records one entry.
- **L7** The same completion is counted once, including untick then tick again.
- **L8** Unticking removes the entry; deleting the task or habit later keeps past entries.
- **L9** A failed log write does not fail the user's own save.
- **L10** Backfill imports dated history and is safe to run twice.
- **L11** Entries hold no user-written content, chat, notes, or emotional check-ins.
- **L12** The log counts every master subject.

## Overview
- **D1** The Activity log page under My Growth (`/growth/log`) shows today, 7 days, and 30 days from the log.
- **D2** Effort by area.
- **D3** Activity calendar.
- **D4** Timeline filterable by source and area.
- **D5** Empty, loading, and error states; an error is never shown as zero.
- **D6** Usable on a 390px phone and a 1366px laptop.

## Quest view
- **Q1** The user can switch between Classic and Quest; Classic is the default.
- **Q2** The choice is saved per user.
- **Q3** Both views read the same log; switching changes no data.
- **Q4** XP and level are calculated, not stored, from one rules file.
- **Q5** Self-ticked XP has a daily cap.
- **Q6** Five area stats and a level are shown.
- **Q7** Up to 3 daily quests come from the existing Today rules.
- **Q8** No XP loss, punishment, public leaderboard, random rewards, or XP for browsing.
- **Q9** No third-party game or comic names or art.

## Quality
- **T1** Tests cover dedupe, untick, backfill twice, XP cap, and level boundaries, and pass.
- **T2** `npx tsc --noEmit -p .` passes in `webui/`.
