# How to Be 1%

Purpose: practise the way the most accomplished people in a field do. A coach chat leads to a
4-week plan and one 20 to 30 minute daily action.

- Today's practice: the daily action sits above the chat and plan with a one-tap check-in.
  Days are stored as `practiceDays` (learner's local date). Older records default to none.
- Plan: AI-generated, editable by section, coach proposals are accepted one section at a time,
  version history, copy and download. "Rewrite plan for new answers" after editing answers.
- Paths: continue or delete (delete removes chat, history, and practice days).
- Server actions return `{ ok, data | error }`, because production hides thrown messages.
  `listOnePercentSessionsAction` is the exception (also used by the sessions hub).
- Pure logic and storage: `lib/`.
