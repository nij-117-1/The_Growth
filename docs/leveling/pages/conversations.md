# Conversations
Status: proposed merge G13
Address: `/communicate/real-situations`

## Purpose
Rehearse a talk before or after it happens. The person picks by situation, not by app.

## What is inside
Choose first. Six cards. `?tool=` opens one directly. The engines stay separate and keep their stores.
- Real situations (`/communicate/real-situations`): pick a field and a moment, talk, get feedback with no score. Keeps saved feedback and where you left off. Uses your path.
- Everyday Conversations (`/communicate/everyday-talk`): pick who, describe the scene, talk, get feedback with no score. "Run it again with this line". Opens a plan with `?plan=`.
- Hard conversation (`/communicate/hard-talk`): a five-part plan, a follow-up date, "I had the talk" or "Not yet", print. A plan, not an engine.
- Negotiation (`/communicate/negotiation`): a brief, talk, optional coach first, score out of 100, progress list.
- Executive EQ (`/communicate/executive-eq`): a senior meeting, coach or other person, grades, hints, debrief.
- Flattery (`/communicate/flattery-trainer`): a person and how they take praise, short chat, four scores, retry.

## Design
```
Phone                   Desktop
[Title]                 [Title]
[Real situations]       [Real]      [Everyday]    [Hard talk]
[Everyday]              [Negotiate] [Exec EQ]     [Flattery]
[... one per row]       Inside one: talk on the left, saved items right
```
- Blocks: Choose-first page, Skill switch, Help buttons, Finish panel, Handoff.
- Main button: a card here. Inside, the app's own send or feedback button.
- Empty: nothing preselected. Last used is marked "Last used".
- Loading: names the step ("Judging your answer"). Typed text stays.
- Error: says what is safe, offers "Try again". AI down gives 20 XP now, bonus later.
- Done: Finish panel. Hard conversation gets a small quiet one. None on a safety concern.

## Flow
1. Pick a card. 2. Set the scene or brief. 3. Talk. 4. Ask for feedback or finish. 5. Finish panel. 6. Next: the same situation harder.

## Connections
- Comes from: `/dashboard` quests (`quest-board.md`) with skill and subskill. `/work/career` (`career.md`) "Practise with ..." to Real situations or Negotiation, with topic. `/personal/feel` (`feel.md`) to Everyday, Negotiation, Executive EQ. `/path` to Real situations. Chat agents (`agents-and-chat.md`) link Negotiation. Hard conversation to Everyday with `?plan=` (a plan id).
- Goes to: `/dashboard`. Everyday to `/personal/feel` and `/communicate/hard-talk`. Hard conversation to `/personal/feel/pause` (`feel.md`). Real situations to `/path/map` (`goals.md`).
- Passes: `?topic=`, `?skill=`, `?sub=`. Never plan text. Keep `?plan=` through redirects.
- Reads: path, hard-talk plans, saved sessions, active skill.
- Writes: area People. The log names the activity, not the group.
- Real situations: `path:situation:<id>`, session. Keyed by conversation when built, so one talk earns once.
- Everyday: `gym:talk:<hash>`, session.
- Hard conversation: `tools:hard-talk:<plan id>`, self. "Not yet" removes it. No learning note.
- Negotiation: measured, judged by AI, keyed by the brief.
- Executive EQ: one measured entry per finished meeting, `practice:executive-eq:<meeting id>`.
- Flattery: measured, keyed by moment, best try counts.

## Skill and modes
- Skill switch and subskill: Real situations, Negotiation, Executive EQ, Flattery.
- No switch: Hard conversation (private, about real people) and Everyday (suggested, not decided).
- No Practice/Test: a talk cannot be timed sensibly.
- Hints: Executive EQ suggested reply and retries cost XP. Coach-first checks count as a hint (suggested, not decided).
- Real situations and Everyday stay flat 20, so they never count as good results for a trial (suggested, not decided).

## If the merge is rejected
Each of the six keeps its own page and log key. They still connect: Hard conversation rehearses in Everyday with `?plan=`, and handoffs carry topic, skill and subskill.

## Build
Steps S04A to S04D, then W03 in `../STEPS.md`. Redirects and menu in S12. Guide: `../changes/communicate.md`.

## Done when
- Each old address reaches its card in one redirect, and `?plan=` still works.
- Each activity logs once per real completion. Asking feedback twice gives one entry.
- A safety concern gives no entry and no panel.
- No plan text is in the log or the address.
- Old saved sessions and plans open.

## Discussion points
- Hard conversation in the group: proposal, a card with its own screen. Other: it stays alone as a planning tool.
- Feedback apps without a score: proposal, flat 20. Other: judge them so speaking trials can count them.
- Everyday switch: proposal, none. Other: offer it like the others.

## Decisions
