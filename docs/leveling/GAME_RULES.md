# Game rules

One place for every rule. Code lives in `activity-log/lib/xp.ts`, `features/quests` and `features/time`. Change this file and the code together.

## Principles

1. Rewards follow work that is finished. Opening a page gives nothing.
2. Every number can be explained by pointing at log entries.
3. Nothing is taken away. Progress a person already has never drops because we changed a rule.
4. The client never sends XP, and never sends log entries directly.
5. Rest is allowed. No guilt text, no countdown to a loss.

## XP

Today's values stay:

- measured (a scored result): 30
- session (a finished session): 20
- self (your own tick): 5, at most 30 a day

New in rules version 2:

- **Repeat cap.** The same app and label gives full XP for its first 3 entries a day, then 0. Reason: Memory Quiz writes one `measured` entry per answer, so 20 answers give 600 XP today.
- **Unscored entries.** An entry can carry `scored: false`. It shows in the log and gives 0 XP. Used for sleep, food, feelings, body check-ins and money.
- **Time gives no XP.** It is tracked and shown, never scored.
- **Start date.** Version 2 applies to days from `RULES_V2_FROM`. Older days keep the old rules, so nobody loses a level.

The level curve stays: level `n` starts at `50 * n * (n - 1)` XP.

## Areas (the stats)

The eight existing areas are the stats: Mind, Knowledge, Craft, Language, Discipline, Body and safety, People, Life and work. Each gets its own level from its own XP with the same curve. Today they show only raw XP.

Fix while connecting apps: Extempore, Say It Straight and Joke Coach log as `craft`. They train speaking, so new entries use `people`.

## Ranks

Each skill has a rank: E, D, C, B, A, S. A level opens the door, a trial walks through it.

- E: the start
- D: skill level 5 and trial D
- C: skill level 10 and trial C
- B: skill level 20 and trial B
- A: skill level 30 and trial A
- S: skill level 40 and trial S

The rank on Today is the rank of the active skill. There is no overall rank, because it would hide where the person is strong.

## Trials

A trial is proof. There are two kinds:

- **Judged trial**, for skills shown in words. It uses The Edge. Trial D needs Edge level 2 cleared, C level 4, B level 6, A level 8, S level 10.
- **Evidence trial**, for physical and creative skills. It uses Milestones checked by a test or a portfolio piece, with evidence attached, or a Scoreboard target that was met. D needs 1, C 2, B 3, A 4, S 5.

The skill's kind (`knowledge`, `physical`, `creative`, `mixed`) picks the default. The person can switch.

Passing writes one log entry: key `trial:<skillId>:<rank>`, proof `measured`. The rank is the highest trial entry, so it stays even if a milestone is later edited. A failed trial costs nothing and can be tried again.

The Edge is judged by AI. The page must say so, show the reason for each rule, and allow a new try.

## Quests

**Daily quests: three a day.**

- Duty: from tasks, habits or due reviews (`buildToday` already ranks these).
- Growth: one practice session for the active skill, from the next stage of the loop.
- Proof: one thing with a scored result.

Rules:

- The three are fixed when the day is first opened, so they do not move while you work.
- A quest is completed by a matching log entry, never by a click.
- One quest can be swapped each day.
- All three done writes `quest:daily:<day>`, proof `session`.
- Unfinished quests disappear at the end of the day. Nothing is said about them.
- With low energy or pain logged today, Growth becomes a light quest.

**Main quest:** the current stage of My Path, with its checkpoints.

**Side quests:** Challenges, Daily Task, and anything the person picks from Train.

**Expedition:** one guided run of three apps on one topic: learn it, practise it, prove it. This is the best answer to "the apps are not connected", because one topic travels through three of them. It replaces the Daily session.

## The loop and the handoffs

- Plan: Study Plan, What to learn next, Maps & Skills
- Learn: Learn a topic, Sources, Reader
- Practise: Puzzles, Conversations, Speaking, Studios, Simulations and the rest
- Prove: Test, Mastery, Trials
- Review: Review, Memory drills

Default next steps:

- What to learn next, then Learn a topic
- Learn a topic, then Test
- Test with mistakes, then Review
- Test without mistakes, then a Trial or a Project
- Conversations, then the same situation harder
- Any training app with nothing better, then the next open quest

The topic travels in the address as `?topic=`, at most 200 characters. It is the only thing that travels. Never put answers, scores or personal text in an address.

## Time (tracking only)

Time tells you how long you spent. It never changes XP, levels, ranks, quests or trials.

Two sources, never counted twice:

- **Logged minutes:** apps that already save minutes (Focus session, Practice Log, My Path session, exercise).
- **Active minutes:** measured while a training page is open, visible and in use.

A page whose app logs its own minutes sends no active minutes. "Time invested" is the sum of both.

How active time works:

- The browser sends a beat every 30 seconds while the tab is visible and there was input in the last 2 minutes. Audio playing or a running recording counts as input.
- The beat holds the page address only. The server looks up the app and the active skill.
- The server adds the time since the last beat, at most 45 seconds. A longer gap adds nothing. Two open windows cannot double the time, because there is one clock per user.
- Only training apps count. Settings, admin, menus, Tools, Feel and Money do not.
- Stored in its own file `time-log`: day, skill, app, seconds.

Why not in the activity log, as `DESIGN_STANDARD.md` section 4 suggests: every log entry earns XP by its proof, and time must not. A separate file also avoids rewriting the whole log every 30 seconds. This replaces the time XP in section 5.3 of that document.

Shown: today, this week, per skill, per app, and total hours per skill since the start.

Privacy: a switch in Settings turns it off, and a button deletes the time history. Only durations are kept.

## Words on screen

- Use: Status, Level, Rank, Quest, Trial, Expedition, Time invested.
- Do not use names, titles or phrases from Solo Leveling or other games and comics.
- System messages are short and calm. Good: "Quest done. Mind +30." Bad: "You failed your duty."
