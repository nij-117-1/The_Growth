---
name: subagent-parallel-limit
description: Limits how many subagents run at once to 8. When you need to run many subagent tasks, keep at most 8 running in parallel, and start the next queued task as soon as one finishes. Use whenever you plan to launch more than one subagent, split work across several subagents, or fan out a large batch of tasks.
---

# Subagent parallel limit

## When to use subagents

Subagents are optional. Use your judgment.

- **Delegate** when a task is self-contained and would otherwise fill your context with material you only need a conclusion from, such as broad searches across many files, reading large logs, or independent research or review pieces. This keeps your context clean for the bigger decisions.
- **Do it yourself** when the task is small, needs close back-and-forth with the user, or is faster to do directly than to explain to a subagent.
- Give a subagent everything it needs in its prompt, since it starts with fresh context.

## Rule

- When you do run subagents, run **at most 8 at the same time**.
- When one subagent finishes, **start the next waiting task right away**, so there is always up to 8 running until the queue is empty.
- Do not wait for a whole batch of 8 to finish before starting more. Refill a slot as soon as it frees up.

## How to apply it

1. List all the subagent tasks first, and number them.
2. Launch the first 8 (or fewer, if there are fewer tasks) in one go.
3. Keep a count of how many are running. Before launching a new one, check that the count is below 8.
4. When a `background-result` for a subagent arrives, mark that task done, and launch the next queued task.
5. Repeat until every task is done.
6. Then combine the results and report them.

## Example

12 tasks, limit 8:

- Start tasks 1–8 → running: 8, queued: 4.
- Task 3 finishes → running: 7 → start task 9 → running: 8, queued: 3.
- Task 1 finishes → start task 10 → running: 8, queued: 2.
- Continue until all 12 are done.

## Notes

- Never launch a 9th subagent while 8 are still running.
- If a subagent fails, note the failure, free its slot, and continue with the queue. Report failures at the end.
- Tasks that depend on another task's result must wait for that result, and do not count as "running" while they wait.
