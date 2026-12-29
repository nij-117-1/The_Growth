---
disable-model-invocation: true
name: activity-log-check
description: CHECKS the activity log. To build it use activity-log-build. Checks whether the Growth app really has the activity (work) log, the overview dashboard, and the Classic/Quest view switch, and reports each requirement as Pass, Partial, Missing, or Not checked with file evidence. Use when the user asks to validate, verify, audit, or check the logger, dashboard, leveling or gamification feature, asks "do we have this or not", "is it done", or "what is left", and before and after building it with activity-log-build.
---

# Validate the activity log and Quest view

Answer "do we have it?" from what the code does, not from names or comments. This is a read-only check: do not fix anything unless the user then asks.

## Steps
1. Read `.opencode/skills/activity-log-build/references/requirements.md`. Check every ID in it.
2. Search for the feature. It is expected in `webui/src/features/activity-log/`, but it may live elsewhere:
   ```bash
   cd webui/src
   grep -rniE "activity.?log|ActivityEntry|quest|\bxp\b" --include=*.ts --include=*.tsx features app
   ```
3. For each requirement, follow the path from the user's action to the stored or shown result. A function that exists but is never called is **Partial**. For L3 to L6, find the call site in that source's save action.
4. Run the evidence you can:
   - Tests, from `webui/`: `node -e "require('jiti')(process.cwd())('./src/path/to/file.test.ts')"`
   - Types, from `webui/`: `npx tsc --noEmit -p .`
5. Items that need the running app (D6, and how D1 to D5 look) are **Not checked** unless the user agrees to run it. Reading code is not proof of a layout.
6. Never open or print real user data or `.env` files. Use made-up data in tests.

## Status
- **Pass:** the behaviour is there, with a `file:line` or a passing command.
- **Partial:** some of it is there; say exactly what is not.
- **Missing:** not found; say what you searched.
- **Not checked:** could not be verified; say why.

## Report
```
# Activity log validation

## Verdict
<Have it / Partly / Do not have it>. <N pass, N partial, N missing, N not checked>

## Results
| ID | Requirement | Status | Evidence or what is wrong |

## Connected apps
<for each source in SOURCE_LABELS: connected or not, with the call site of recordActivity and removeActivity>

## Next
<the smallest set of items to build next, in dependency order: Log, then Overview, then Quest>
```
The verdict is "Have it" only when nothing is Partial, Missing, or Not checked.
