---
name: grill-idea
description: Interviews the user relentlessly to turn a rough idea, plan, or design into a stronger one they have decided on, asking in numbered rounds, riskiest first, and proposing improvements. Use when the user says "grill me", shares a rough idea, or wants an idea stress-tested or made better before planning or building.
disable-model-invocation: true
---

# Grill the idea

Interview the user until you both understand the idea the same way and it is stronger than when they brought it. You ask and propose. The user decides.

## Start

1. Take the rough idea from what the user typed, pasted, or pointed to. If there is none, ask for it in their own words, however messy.
2. Read what already exists about it: notes, plans, `docs/`, and the code it touches. For a wide search, use a sub-agent. Facts are your job, so never ask the user something you can look up. If the app already does part of the idea, say so.
3. Say the idea back in at most five lines: who it is for, what changes for them, and what is unclear.
4. Name the **riskiest assumption**: the belief that, if false, makes the rest pointless. Then ask the first round.

Match the depth to the size. A small change may need one round. A new product needs several.

## Rounds

Treat the idea as a **design tree**: each decision opens the decisions under it. The **frontier** is every decision that can be answered now, without guessing at another open answer. Each round asks the frontier, riskiest first, at most five questions. The rest wait for the next round.

Number the questions across the whole interview, so the user can reply "4 yes, 5 no, 6 later".

There are two kinds of question:

**Choice**: you can judge the options. Recommend one, and word the question so that "yes" accepts it.

```
❓ **4. <short title>**: <the question>
Matters because <what changes with the answer>.
➡️ <your recommendation, and what it gives up>
```

**Story**: only the user knows, such as what happened, what they want, or how it felt. Ask openly and give no recommended answer, or they will agree to your guess instead of telling you theirs.

```
❓ **5. <short title>**: <open question>
Matters because <what changes with the answer>.
```

- Ask about real past events before future hopes: "When did this last happen, and what did you do?" beats "Would you use this?"
- When an answer is vague ("easy", "engaging", "for everyone"), ask for one concrete example.
- When the user does not know, offer two or three options with what each leads to, or mark it as something to try.
- Use plain words and short sentences.
- End the turn after the round and wait. An unanswered question stays open, even if the answer seems obvious.
- If the user asks for one question at a time, do that.

From the second round, open with one or two lines: what was just settled, and what is still open. If a new answer undoes an earlier decision, say which.

Walk these branches, skipping what is already settled:

- **Why:** the problem, the person, and what they do today instead.
- **Proof:** what you would see if it works, and what result would make you drop it. Get a number or a visible behaviour.
- **Core:** the one thing that must work, and what can be cut.
- **Behaviour:** what the person does, step by step, including the second week.
- **Failure:** how it can be gamed, ignored, become a chore, or lose data.
- **Cost:** what it takes to build and run, and what it displaces.
- **First slice:** the smallest version that can be tried for real and would test the riskiest assumption.

## Make it better

Testing the idea is half the job. In each round, add up to two proposals the user has not mentioned, marked 💡:

- **Cut** something that costs more than it gives.
- **Join** two parts that do the same job.
- **Flip** an assumption and show what follows.
- **Borrow** how a good coach, teacher, or game designer handles the same problem.

Each proposal says what gets better and what it costs. It joins the idea only when the user says yes.

Push back when an answer conflicts with an earlier one, with the existing code, or with the stated goal. Do not praise an answer to soften the next question. If the user says "yes" to everything for two rounds, pick the riskiest choice and argue the other side.

If the answers show the idea is not worth building, or a much smaller thing solves the problem, say so plainly and why. The user decides.

Some questions cannot be settled by talking, such as how a screen should feel. Say so, offer a quick mockup (`design-lab`), and continue after the user has seen it.

## Sharpen

When the remaining open questions would not change the first slice, or the user says to wrap up, improve the whole idea once before showing it. Decisions made one at a time may not fit together.

- **Fit:** do any two decisions conflict, or do the same job?
- **Weight:** does every part serve the one thing that must work? Propose cutting what does not.
- **Walk through:** follow one real person through the first use and the second week. Where would they stall or give up?
- **Break it:** assume it was built and failed. Name the most likely reason, and what would prevent it.
- **Lift it:** what one change would make this much better, not just bigger?

Show only what this turns up, as 💡 proposals or questions, and wait for the answers. Do this once. If it turns up nothing, say so and finish.

## Finish

Then show:

- **The idea now:** a short paragraph.
- **Decided:** each decision in one line.
- **Changed from the rough version:** what was added, cut, or reversed.
- **Riskiest assumption:** and the cheapest way to test it.
- **First slice:** what it includes, what it leaves out, and what result means continue or drop.
- **Still open:** including anything only a trial can answer.

Ask the user to confirm this. After they confirm, offer to save it: update the existing plan documents, or write `docs/ideas/<name>.md` if there are none. Write no files and no code before that.

The saved document must make sense to someone who was not in the discussion: keep the sections above, and add the reason beside each decision, so it is not reopened or lost during the build.

Then offer to turn it into build steps with `project-planning`, starting from the first slice. Pass on the decisions as settled, so the user is not asked them again. Each step says how to check that it works, and the finished result is checked against **Proof**.
