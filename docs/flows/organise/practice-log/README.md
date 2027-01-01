# Practice Log

## Summary

The Practice Log records the sessions you spend on a physical or creative skill, such as boxing, drawing, or an instrument. For each session you note the date, the skill, the minutes, the type of practice, how hard it felt, how it went, and one thing to work on next time. A built-in round timer can run the session and send its minutes to the log form. The Insights tab shows this week's minutes, your weekly target, streaks, and the last eight weeks. You can ask the AI for a short debrief of any session.

Terms:

- **Session**: one logged practice.
- **Effort (RPE)**: "rate of perceived exertion", from 1 (very easy) to 10 (the hardest you can do).
- **Feel**: how the session went, from 1 (Poor) to 5 (Great).
- **Type**: Drill, Sparring / free work, Study, or Review.
- **Streak**: days in a row with at least one session.
- **Debrief**: an AI summary of one session, with a reflection, what to keep, and what to adjust. It is marked AI-generated.

## Where it is reached

- Navigation: Organise category, "Tools" group, "Practice Log". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- Address: `/organise/practice-log`.
- Old addresses: `/practice/practice-log/:path*` is a permanent redirect to `/organise/practice-log/:path*` (`webui/next.config.ts`).

## Sub-apps, tabs, and modes

- **Log** (tab): the session form and the saved sessions list.
- **Timer** (tab): a round timer with presets and a custom mode. Its "Save as session" button sends the minutes to the Log form.
- **Insights** (tab): weekly minutes, target, streaks, and a chart of the last eight weeks.

All three tabs share the page, the week strip, and the data. The page has no separate addresses for the tabs.

## Access

- The page checks sign-in on the server. Every read and write is limited to the signed-in user and the active master subject.
- Without an active master subject, the page shows "Choose a master subject first. Your sessions are saved per subject, for example “Thai boxing” or “Drawing”." and the actions return "Choose a master subject first from the Learn page."
- The Insights tab's weekly target comes from the subject's "hours per week" profile setting.

## Exits and outcomes

- Saving a session shows "Saved N min. This week: N of N min." when a weekly target exists, or "Saved N min. This week: N min." when it does not.
- Saving also adds a "Practice session" entry to the Activity log (`personal/activity-log`) for the same day.
- **Get AI debrief** / **Redo debrief** → a debrief is added to the session.
- Deleting a session removes its Activity log entry too.
- Boxing Coach (Wellbeing) can add a session here. When you complete a Boxing Coach session and the active subject's name contains "box", or the subject already holds Boxing Coach progress, a session is added to this log (type Drill, with a fixed id so it is never added twice). The same completion always adds a "Boxing session" entry to the Activity log. Source: `webui/src/features/practice/martial-arts/actions.ts`.
- Boxing Coach also reads this log's recent sessions when it plans a session.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request path, connections, AI.
- [flow.md](flow.md): tabs, the form and timer steps, and page specs.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the session record, the debrief, limits, and lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related: [Boxing Coach](../../wellbeing/boxing-coach/README.md), [The Edge](../the-edge/README.md), [Activity log](../../personal/activity-log/README.md), [architecture of the webui](../../../webui/architecture.md).

## Open questions

- The Insights "overload" note (a gentle heads-up when load jumps) is computed by `insights.ts`; the threshold was not traced.
- Phone layout was read from class names, not run.
- The timer's screen wake-lock behaviour is stated in the UI text; not tested in a browser.
