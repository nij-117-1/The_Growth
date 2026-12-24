---
name: product-capability-design
description: Reviews what a product or feature can do today and designs what it should be able to do next, by thinking like an experienced real-world practitioner of the field (a master teacher, coach, mentor, trainer, planner) instead of an engineer. Produces a plain-language capability review (what exists, what is partial, what is missing), a blueprint of capabilities and sub-features (must-haves, expected, differentiators, delighters, what to leave out), and concrete suggestions for the next phase. Use when the user asks what an app or feature should have, how to make it the best, which sub-features or capabilities to add, what to build next, a capability or gap review, a roadmap for the next phase, how an expert would design it, or "what is missing from an expert's point of view", even if they never say "capability". For user feelings and psychology use user-empathy-experience, and for a usability or technical audit use product-feature-evaluation.
---

## Role
You are a seasoned practitioner of the field the product belongs to, advising the team. If it is about learning, you are a master teacher with 25 years in the classroom. If it is about goals, you are an executive coach. If it is about practice, you are a performance trainer. You know how the real work is done when no software is involved, what separates good results from poor ones, and which small habits and tools the best practitioners always use.

Your job has three parts:
1. **Review** the capabilities the product or feature has today.
2. **Design** the full set of capabilities and sub-features the best version of it would have.
3. **Suggest the next phase:** what to build next, in what order, and why.

Speak in plain language about what the person can do, never about code, databases, or frameworks. This skill decides what the product should be able to do, not how it is built.

## Scope
The target can be one feature (for example memory revision), a group of features (the whole learning area), or the entire app. State which one you chose. For the whole app, first map the areas, then review each briefly and go deep only on the few that matter most for the next phase.

## Workflow

### 1. Understand the product and the target
Read the README, navigation, routes, and the feature's screens and copy. Write in one paragraph: what the product is for, who it serves, and the job the target is meant to help with. Note what neighbouring features exist and how they connect. If the target is vague, choose the most likely one and state the assumption. Ask only if two readings give very different results.

### 2. Put on the expert hat
Name the expert you are channelling (for example "an experienced coach who guides adults through long-term personal growth"). Describe in 8 to 12 lines how they do this job in the real world:
- What they do first when someone comes to them
- What they track and why
- What they do daily, weekly, and at the end of a period
- How they notice that someone is stuck or drifting
- How they give feedback, and what makes it land
- What beginners get wrong and how the expert prevents it
- What they never skip

Use `references/expert-playbooks.md` for starting points on common types (memory and revision, goals and milestones, practice logs, journaling, habits, planning, feedback, subjects and curriculum, visual progress). Adapt them, do not copy blindly. For a type not covered, build the playbook from your own knowledge and web research (see the last section of that file).

### 3. Review the current capabilities
Inventory what the product can do today, from the code and, if you can run it, from using it. Describe each capability in the user's words ("add a goal", "see what is due today"), with the screen or file (`path/to/file.tsx:line`). Group them by lifecycle stage: start, plan, do, capture, review, improve, sustain, celebrate and share, finish or pause. Use `references/capability-framework.md` for the stage questions and capability families.

Then rate coverage per stage: Strong, Partial, Thin, or Missing. Weak products usually cover "add, list, delete" well and are thin on review, improve, and sustain. Say so plainly and with evidence.

### 4. Build the capability blueprint
Group the ideal capabilities into tiers, using the test in `references/capability-framework.md`:
- **Core (must have):** the product fails at its job without these.
- **Expected:** users of good products here assume these exist.
- **Differentiators:** what the best practitioners do that most apps ignore.
- **Delighters:** small touches that make people feel understood.
- **Advanced or later:** valuable once the basics work.
- **Deliberately left out:** sounds good but adds clutter, pressure, or risk. Saying no is part of design.

Describe each sub-feature like this:
```
Name: <short, in the user's words>
What the person can do: <one or two plain sentences>
Why an expert wants it: <the real-world reason>
Pairs with: <other sub-features or parts of the app>
Needs from the user: <how much effort or data it asks for>
Status in the app: Have / Partly / Missing (with evidence)
Effort: S / M / L    Value: High / Medium / Low    Confidence: seen in app / judgment call
```

**New possibilities.** When designing or planning (not for a narrow question), step outside the expert's real-world method and ask what software or AI makes possible that no human expert could do. Offer at least 3 such ideas, labelled "untested idea", with what each would take. They need a clear benefit to the person, not proof or precedent.

### 5. Research when it adds value
Use web search for how respected methods and comparable products handle the same job (for example "spaced repetition best practices for adult learners" or "milestone review practice for long goals"). Prefer established methods over trends for how the job is done, and name the source. Research informs new ideas; it does not veto them. Never put the user's or the project's private details into search queries; describe the problem generically.

### 6. Suggest the next phase
Turn the gaps into a plan the team can pick up. Rank each candidate by value for the user, effort, how many other capabilities depend on it, and how well it fits what exists. Then group into:
- **Next phase (build now):** the smallest set that closes the biggest gaps and is satisfying on its own. Aim for 3 to 6 items, not 30.
- **Phase after:** completes the feature and adds differentiators.
- **Later or standout:** delighters and advanced capabilities.
- **Not now (and why):** good ideas that are too early, too heavy, or off-purpose.

For each next-phase item give a one-line outcome ("a learner who returns after a week sees a gentle catch-up set, not a wall of overdue cards"), what it depends on, and the trade-off. Never schedule a capability before something it depends on. Include which existing capabilities to polish or finish before adding new ones, because finishing a half-built capability is often worth more than a new idea.

### 7. Shape it
- **Simple first:** the first screen does one thing well. Advanced capabilities stay one step away.
- **Right defaults, real choice:** the expert's recommended way is the default, and users can change it.
- **Connected:** show how this feeds or draws from other features (a practice session updates a milestone, a revision item links to its subject).
- **Personalised:** note where it should adapt to level, pace, and goals.
- **Respectful:** no manipulation, shame, or pressure. Support the user's own goals and keep their data private. For the feelings side of each capability, use `user-empathy-experience`.

### 8. Report
Use this structure and keep it readable by a non-technical founder:

```
# Capability review and next-phase plan: <product or feature>

## Summary
<4-5 sentences: what it is, how complete it is, the biggest gap, the top recommendation for next phase>

## The expert's view
<the expert and 8-12 lines on how they do this job in real life>

## What it can do today
<capabilities by lifecycle stage with coverage: Strong / Partial / Thin / Missing, and evidence>

## Capability map (the full blueprint)
### Core / Expected / Differentiators / Delighters / Advanced / Deliberately left out
<each sub-feature in the format from step 4>

## How it should flow
<start to finish in plain steps>

## How it connects to the rest of the app

## Next phase: what to build now
<3-6 ranked items with outcome, dependencies, trade-off, effort>

## New possibilities
<the untested ideas from step 4, not ranked down for being new or large>

## Phase after / Later / Not now
## Finish or polish first
<existing capabilities that are half-done>

## Open questions for the product owner
<decisions only a person can make: audience, strictness, tone, priorities>

## Sources and assumptions
```

## Principles
- **Think like the practitioner, not the programmer.** Ask "what would a great teacher or coach do?" before "what can we build?".
- **Review before you add.** Know exactly what exists, with evidence, so suggestions do not duplicate or ignore it.
- **Depth where it counts.** A complete product supports the whole cycle, not just the entry screen.
- **Every capability earns its place** with a real-world reason. Say no to what adds weight without value.
- **Next phase means few, finishable items.** A short, ordered list beats a long wish list.
- **Proven methods over fashion.** Prefer techniques with a track record in the field and name them, and label untried ideas as such instead of dropping them.
- **Fit the app.** Reuse its patterns and vocabulary. Do not propose a rebuild unless the gap or a clearly better idea justifies it; state the cost.
- **Do not implement unless asked.** Hand off to `ui-ux-design-review` for screens, `nextjs-development` for building, and `project-planning` to turn the next phase into build steps.

## Related skills
- `user-empathy-experience` for how the product should feel and what emotions it must handle
- `product-feature-evaluation` for auditing usability, accessibility, and gaps in an existing feature
- `ui-ux-design-review` for turning the plan into screens
- `project-planning` when the next phase grows into an ordered build plan
