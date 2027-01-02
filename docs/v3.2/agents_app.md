# v3.2 agents: what to combine

A proposal. The Tutor and Writer merges are done (not yet checked in a browser or with a model); the rest are not. Agent rules stay in the root `AGENT_DESIGN_STANDARD.md`.

**Today: 26 agents in use**, plus one optional coach per skill. Four more were already merged earlier (Explainer, Feynman, Writing Assistant, Story Time).

**After: 15 agents**, plus the coach per skill.

## When agents may be combined

All of these must be true:

1. They do the same kind of job for the person.
2. One sentence can still describe the result.
3. Privacy does not get weaker. A chat administrators cannot read today must stay that way.
4. The tool list stays manageable, about 20 at most.
5. An agent that reads the open web does not also get private documents.

## Final list

General

- [ ] **Assistant.** Everyday questions. No change.
- [ ] **Mindset Coach.** Getting unstuck. No change, because it has its own safety rules.

Learning

- [x] **Tutor.** Takes in Socratic, Conceptual Bridge and Reading Companion.
- [ ] **Study Planner.** Takes in Topic Scout.
- [ ] **Quiz and Memory Coach.** Memory Coach takes in Quiz Master.
- [ ] **Project Mentor.** No change.
- [ ] **Researcher.** No change.
- [ ] **Coach for each skill.** Takes in the general Skill Coach. This is the "Coach" in `GAME_RULES.md`.

Day to day

- [ ] **Day Planner.** Task Manager takes in Habit and Routine Coach.
- [ ] **Growth Coach.** Weekly review and practice log. No change.
- [ ] **Notes Assistant.** No change.

Practice and language

- [ ] **Practice Partner.** Sparring Partner takes in Interview Coach.
- [ ] **Language Tutor.** Takes in Language Explorer.
- [ ] **Language Helper.** No change.

Writing

- [x] **Writer.** Takes in Social Posts and Creative Assets.
- [ ] **Prompt Engineer.** No change.

## Why, and what must not be lost

### Tutor

- It already has the Socratic and analogy styles in its instructions, and every Reading Companion tool.
- Add a "How to teach" choice: Explain, Ask me questions, Bridge two ideas, From my PDF.
- Keep: Socratic never gives the answer, the "Where it breaks" part of a bridge, page numbers for PDFs, and the canvas for Socratic and Bridge.

### Study Planner

- "What should I learn?" and "how do I plan it?" are one conversation.
- About 18 tools together, close to the limit. Do not add Project Mentor as well.

### Quiz and Memory Coach

- Both ask one question at a time and wait.
- Keep: riddles and puzzles, the running score, and saving to the question bank only with approval.

### Coach for each skill

- It already has the general Skill Coach's tools, limited to its own skill.
- Keep: reading 1% paths, and the rules for training alone.
- **Extra work:** the merge list in `replaced-agents.ts` points to one fixed agent. This one is different for every skill, so old links need their own rule. The coach is also off until switched on.
- With no skill yet, offer to add a skill.

### Day Planner

- Tasks, reminders, habits, counters and promises are all "what do I do today?".
- About 16 tools. Growth Coach stays separate to keep it under the limit.

### Practice Partner

- Both play the other person, then review.
- Modes: Debate, Negotiation, Hard conversation, Interview.
- Keep: saved interview profiles and history, and stepping out of the role if the person is distressed.

### Language Tutor

- Same language tools. Add Culture, Word family, Poem and Idiom as modes.
- Both already have memory on, so privacy does not change.
- Keep: "never invent an idiom or a word origin", and saying when a custom is uncertain.

### Writer

- All three already have memory off and are hidden from administrators.
- Modes: Write or edit, Social posts, Names and slogans. Keep the cards for posts and ideas.

## Looks similar, but keep apart

- **Language Helper and Language Tutor.** People paste private messages into the Helper. It has no memory and administrators cannot read it. The Tutor is the opposite.
- **Researcher and the PDF tools.** Web pages can contain hidden instructions. Keep them away from private documents.
- **Mindset Coach and Growth Coach.** Feelings should not mix with progress numbers.
- **Prompt Engineer and Writer.** Different skill, and administrators can read one but not the other.

## How to merge safely

- [ ] Keep the id of the agent that stays. It is part of chat links and memory.
- [ ] Add the old one to `webui/src/features/agent-builder/lib/replaced-agents.ts`. Old chats then open read-only, and boards show the new agent.
- [ ] Decide what happens to the old agent's memory. It is not moved by itself.
- [ ] If someone switched the remaining agent off but used the merged one, tell them where it went.
- [ ] Test every old starter in the new agent before hiding the old one.
- [ ] Update the chat agents named in `GAME_RULES.md` (Sparring Partner, Interview Coach, Quiz Master).

## Order

1. Tutor and Writer. The most overlap and the least risk.
2. Practice Partner, Language Tutor, Quiz and Memory Coach.
3. Study Planner and Day Planner. More tools, so test more.
4. Coach for each skill. Needs the extra work above.
