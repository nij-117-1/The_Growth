# Step-by-step plan

The plan is an ordered list of steps. It has no dates, deadlines, durations, or sprints. Order comes from dependencies and risk; "how long" is not part of it unless the user explicitly asks.

## Sequencing rules
1. **Walking skeleton first.** Step 1 is the thinnest slice that runs end to end (for example one screen, one API call, one stored record, and a way to run or deploy it). It proves the stack and the wiring.
2. **Retire risk early.** Put the unknowns that could change the design before the work that depends on them. Use a "prove it" step (below) for each.
3. **Value before polish.** Build the heart of the app (the moment that must feel great) before secondary features, settings, and styling.
4. **Foundations only when needed.** Add sign-in, roles, payments, and similar foundations in the step where the first feature needs them, not up front, unless they shape the data model.
5. **Always working.** After every step the app runs and the new capability can be seen, run, or tested.
6. **Show dependencies.** Each step lists what it needs and what it unlocks. Mark steps that can run in parallel.
7. **Split when big.** If the outcome needs the word "and", or the build list is longer than about 8 items, split the step.
8. **Park, do not delete.** Cut items go to Parked with the reason.

## Step format
```
### Step <n>: <outcome in plain words>
Outcome:     <what a user or developer can do after this step that they could not before>
Why here:    <why it comes at this point in the order>
Depends on:  <step numbers, or "none">     Unlocks: <step numbers>     Parallel with: <step numbers, optional>
Size:        <S / M / L, relative effort only, never days or weeks. Optional>
Build:
- [ ] <task>
- [ ] <task>
Done when:
- <observable check: what you can click, run, or see>
- <observable check>
Settle first: <decision or question the user must answer, if any>
```

## "Prove it" step (for risky unknowns)
```
### Step <n>: Prove it: <the doubt, as a question>
Question:    <for example, "Can the payment provider's sandbox hold a booking for 10 minutes?">
How:         <smallest experiment that answers it>
Done when:   <a yes or no answer, written down>
If yes:      <continue with steps ...>
If no:       <fallback option and which steps change>
```

## Plan document template
```
# Plan: <name>

## Vision (one paragraph)
<from the confirmed Vision brief>

## Decisions made
| # | Decision | Chosen | Instead of | Why |

## Steps
<Step 1 ... Step n in the format above>

## Parked (not now)
| Item | Why parked | Revisit if |

## Open questions
- <question> (needed by step <n>)

## Risks and assumptions
| Item | Why it matters | How we find out (step) | Fallback |

## Sources
<pages used in research, with what they were used for>
```

## Worked example (shortened)
Vision: a small booking site where a local studio's customers book class slots.

```
### Step 1: A visitor can open the site and see the class list
Outcome:   Deployed app showing classes from the database.
Why here:  Walking skeleton: proves screen, data, and deploy work together.
Depends on: none     Unlocks: 2, 3
Build:
- [ ] App scaffold and one page
- [ ] Classes table with sample data
- [ ] Run command or deploy documented
Done when:
- Opening the site on a phone shows three sample classes from the database.

### Step 2: Prove it: Can the payment provider hold a slot while the customer pays?
Question:  Does the sandbox support a hold of about 10 minutes?
How:       One test checkout in the provider's sandbox.
Done when: Yes or no recorded with a link to the doc or test.
If yes:    Payments in step 5 use holds.
If no:     Book first, pay after; step 5 changes to "pay at studio or invoice".

### Step 3: A signed-in customer can book and cancel a slot
Outcome:   Customer picks a class, books a free slot, sees it in "My bookings", and can cancel.
Why here:  This is the heart of the app, and it needs only step 1 (sign-in is built inside this step because this is the first feature that needs it).
Depends on: 1     Unlocks: 4, 5     Parallel with: 2
Build:
- [ ] Sign-in
- [ ] Booking model with a rule that prevents double booking
- [ ] Booking screen, confirmation, and "My bookings" with cancel
Done when:
- A customer can book then cancel; a full class refuses a new booking.
- Two simultaneous bookings for the last slot give exactly one success.
Settle first: Cancellation rules (how late can a customer cancel?).
```

## Progress check (when the user returns)
```
# Progress: <name>

Done (verified):   Step 1, Step 2   <evidence: test, screen, commit>
In progress:       Step 3   <what is left against its "done when">
Blocked:           Step 5   <why, and who or what unblocks it>
New decisions:     <what was decided since last time>
New risks or surprises: <what changed>
Plan changes:      <steps added, split, reordered, or parked, and why>
Next step:         Step <n>: <outcome>
```
Tick a step as done only when every "done when" check is met and you have seen the evidence. If the evidence is missing, say "claimed done, not verified".

## Re-planning
Re-plan when a risk resolves badly, a decision changes the design, or the user changes their mind. Show the before and after order, say which steps are affected and why, and ask the user to confirm. Never reorder silently.
