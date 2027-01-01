# Task of the Day (`/create/daily-task`)

## Summary

Task of the Day gives the person one small practice task for their active master subject (the subject they are studying, chosen on the Learn page) each day. The person first says whether anything hurts (for physical subjects), sets their level, time, focus, and equipment, then is shown three choices written by the AI: a **review** of something hard or fading, a **next step**, and a **light day** task. The person chooses one, works on it, then marks it **done** (with how it felt) or **skipped**. Done tasks are saved to the Practice Log. The page also shows the last five tasks, a seven-day strip, and can repeat a task or make it easier or harder.

Terms used here:

- **Master subject:** the skill or subject the person is learning. Tasks are kept per subject.
- **Choices (offer):** the three options for today. Kept only for today's date.
- **Pain level:** "none", "mild", or "sharp". Asked for every subject except knowledge subjects (the code's `asksAboutPain`). Sharp pain means no task today.
- **Feel:** how the task felt, "easy", "right", or "hard".
- **Light day:** a five-minute task for a tired day.

## Where it is reached

- **Navigation board:** Create category, "Practise" group, item "Daily Task" (`webui/src/features/navigation/lib/app-categories.ts`).
- **Every URL:** `/create/daily-task`. Page file: `webui/src/app/(authenticated)/create/daily-task/page.tsx`. The page is always rendered on the server for each visit (`force-dynamic`).
- **Redirects:** `/practice/daily-task/:path*` moves to `/create/daily-task/:path*` (`webui/next.config.ts`). The legacy-path map in `app-categories.ts` also lists it.
- **Also linked from:** the Music section of [Craft Studios](../craft-studios/README.md) ("Task of the Day" in the related tools).

## Sub-apps, tabs, and modes

None. The page is one screen. Its parts are the pain question and settings, the choices, today's task (or the finished card), the last five tasks, and the seven-day strip. The "Boxing Coach" link shows only when the subject name contains "box" (see [boxing-coach](../../wellbeing/boxing-coach/README.md)).

## Access

- The page calls the server loader, which checks the sign-in (`validateIdentity()`) and reads the active subject. Each action does the same check.
- Without an active subject, the page shows "No master subject yet" and a link to `/learn`. No task can be made.
- The physical-safety rules from the subject's risk category apply. Water and first-aid subjects get fixed dry-land tasks only, with no AI-written practice. A safety card shows on the page for any subject whose name matches a risk category.

## Exits and outcomes

- **Choose a choice:** the chosen task becomes today's task.
- **Done:** saves the task to the Practice Log with the minutes and the feel (except for "Done" with no feel; the button stays off until a feel is chosen). Adds an activity entry.
- **Skip today:** marks the task skipped. Nothing goes to the Practice Log.
- **Repeat:** sets the same task up again for today.
- **Easier / Harder:** asks the AI for one adjusted version of a past task.
- **Open your Practice Log** (after done): `/organise/practice-log`.
- **Sharp pain or a red-flag symptom:** no task today; the page shows a rest message and removes today's unfinished task.

## Open questions

- The seven-day strip counts from the last five tasks, so an older day can show "no task". The page says so; this is by design.
- The day used for "today" comes from the learner's day (sent by the browser), with a fallback to the server's day. Not traced in full for edge cases such as midnight changes.
- The AI is not called for water and first-aid subjects; this is from the code, and the safety card text was not reviewed for accuracy.
- Phone layout was read from class names, not rendered.

## Index

- [architecture.md](architecture.md): parts, server and browser split, the AI choices, and the request paths.
- [flow.md](flow.md): the page, its states, and its actions.
- [design.md](design.md): layout, patterns, and the differences from the UI rules.
- [data.md](data.md): the per-subject state, the Practice Log entry, and the activity entry.
- [requirements.md](requirements.md): what the page must do, with status and checks.
