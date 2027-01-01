# Tasks
Status: proposed merge G05
Address: `/tasks`

## Purpose
A person opens it to capture, plan and finish things to do.

## What is inside
Tabs.
- Tasks, `/tasks`: the list with views, projects, labels, bulk actions and today's promises.
- Reminders, `/tasks/reminders`: repeating nudges in chosen hours and days, Done or Skipped, today's counts. Keeps its own store and reminder log.
- Learning, `/learn/tasks`: per-skill task list (My Tasks) and AI help (Task Guide). Keeps its own store. `/learn/tasks/new` opens from here.

## Design
Looks: "Tabs page" in [DESIGN](../changes/DESIGN.md). Shared: Tabs page, Handoff, Skill switch in the Learning tab's AI parts.
```
Desktop                                 Phone
| Tasks | Reminders | Learning |        | tabs >        |
[ sidebar ] [ add task        ]         [ view buttons ]
[ views   ] [ task rows       ]         [ add task     ]
                                        [ task rows    ]
```
- Main button: "Add" on the open tab.
- Empty: one example and the add box.
- Loading: skeleton rows. Error: what failed, typed text kept. A failed log write never fails the save.
- Done: the row is ticked. A tick shows one short line, not the full Finish panel (suggested, not decided).

## Flow
1. Open and add a task.
2. Do it and tick it.
3. XP is recorded. Next: the next task, or back to Today.
On a learning task: "Learn this" or "Test this" carries the topic.

## Connections
- Comes from: main menu; [quest-board](quest-board.md) Duty quest; [goals](goals.md) "Make a task"; [what-to-learn-next](what-to-learn-next.md) copied topics.
- Goes to: [quest-board](quest-board.md); [learn-a-topic](learn-a-topic.md) and [test](test.md) with `?topic=`, `?skill=`, `?sub=`.
- Reads: task, reminder and learning task stores, promises, active skill.
- Writes: `task:<id>:<day>`, source `tasks`, area `discipline`, tick, label `Task`. Learning: `learning:task:<id>`, tick. Unticking removes the entry; deleting a finished task keeps it. Reminders write no XP.

## Skill and modes
Tasks and Reminders: none, they are tools, and send no time beat. Task Guide and Generate tasks: Skill switch with subskill. No Practice/Test or hints. A tick counts by the main area rule until tasks can be linked to a skill (suggested, not decided).

## If the merge is rejected
Three pages keep their own menu entries. Tasks and Learning Tasks both still log ticks. Reminders alerts work as now. Today does not have to count learning items.

## Build
Steps S01, S01A and W07 in [STEPS](../STEPS.md). Guides: [daily](../changes/daily.md), [learn](../changes/learn.md).

## Done when
- [ ] Tick adds one entry, untick removes it, tick again gives one.
- [ ] The same work in the Task Manager agent counts the same way.
- [ ] Past finished tasks with a date are imported, safe to run twice.
- [ ] A topic ticked in two lists counts once.
- [ ] Reminder alerts still appear on every page, and saved reminders open.
- [ ] Today counts open learning items (with G05).

## Discussion points
- Learning tasks: a tab with its own store. Other: one merged list, which changes stored data and is not proposed.
- Reminders: a tab of Tasks. Other: they sit better with Habits.
- Menu area: Tools (suggested, not decided). Other: reached from Today only.

## Decisions
