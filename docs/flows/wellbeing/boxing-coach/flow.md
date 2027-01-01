# Boxing Coach: flow

## Pages in order

The app is one page (`/wellbeing/martial-arts`) with these parts, in order on the screen:

1. Header and the safety note (always).
2. "Your next step" card.
3. Today's session: the check-in (when there is no plan, or you are making a new one) or the plan.
4. The completion form ("How did it go?"), under an open plan.
5. The technique path.

Branches:

- No plan today → check-in → Make today's session → plan.
- Mild pain → a "Where does it hurt?" field appears → the plan is lighter.
- Sharp pain → the message "No training today. Sharp pain means rest. If it persists or gets worse, see a doctor." and the button "Remove today's session and rest" (when a session exists); no new plan.
- Symptoms box ticked, or a red-flag word in the pain place → the red-flag message beginning "Stop: no training today." (full text under Check-in below); no plan.
- Open plan → I did it → done; a new check-in is offered with "Make a different session" or "Check in again for a new session".
- Technique path → I passed this / Undo pass → progress changes.
- Locked technique → "Pass first: …" (the techniques it needs).

---

## The page

### Identity

- Route: `/wellbeing/martial-arts`.
- Source: `webui/src/app/(authenticated)/wellbeing/martial-arts/page.tsx`. Component: `MartialArtsPage.tsx`.
- Server component shell; the page is a client component.
- Browser title: "Boxing Coach | Wellbeing". Page heading: "Boxing Coach".

### Purpose

Give today's safe session, show the next technique to pass, and record the work.

### Layout regions

1. Header: icon, "Boxing Coach", and the line "This path teaches basic boxing movement that you train alone."
2. Safety note (a note region).
3. "Your next step" card.
4. "Today's session" section (check-in or plan), with the completion form beneath an open plan.
5. "Technique path" (aside region, stages folded, one open).

### On-screen text

Header and safety (`SafetyNote.tsx`):
- "This teaches boxing movement. It does not prepare you to defend yourself: for that, and for any sparring, join an in-person class. This app cannot see you train."
- "Clear your space, warm up, and stop if it hurts. With a heart condition, high blood pressure, pregnancy or a recent injury, ask a doctor first."

Next step (`NextStep.tsx`):
- Title: "Your next step", or "All techniques passed by self-check" when complete.
- Hints depending on state: "Make today's session below. It will drill this technique." / "Today's session is done. Pass a technique only after you can do its self-check." / "Today's session is below. Finish it, then mark a pass only when you can do the self-check."
- Self-check line: "Self-check: " followed by the technique's pass test.
- Passed list: "Techniques passed by self-check" (aria).
- Pass-first line: "Pass the techniques above it to unlock the next one. See the path below."
- Complete line: "Keep drilling them. Check your stance with a photo to find what still needs work."

Check-in (`SessionCheckIn.tsx`):
- Heading: "Today's session", or "Make a new session" when replacing.
- Question: "Anything hurting today?" with choices "none", "mild", "sharp".
- Field (when not none): label "Where does it hurt?", placeholder "For example: right wrist", max 100 characters.
- Symptom check box: "Chest pain, dizziness, fainting, breathlessness or a recent knock to the head".
- Minutes: legend "Minutes", choices 10, 20, 30, 45 (default 20).
- Button: "Make today's session" (or "Making your session…"); when sharp pain and a session exists, "Remove today's session and rest" (or "Removing the session…").
- Sharp pain message: "No training today. Sharp pain means rest. If it persists or gets worse, see a doctor."
- Red-flag message: "Stop: no training today. Chest pain, dizziness, fainting, breathlessness or a knock to the head need medical advice first. If it is sudden, severe or happening now, call your emergency number (for example 999, 112 or 911)."

Plan (`SessionPlanView.tsx`):
- Source badge: "AI-generated" or "Basic plan".
- Note: "Written by AI, so it can be wrong. Skip anything that does not feel right." or "The AI was unavailable, so this plan was built from fixed rules."
- Section headings: "Warm-up", each block (technique title, rounds, work and rest seconds, instructions), "Check yourself: " (self-check), and "Cool-down".
- "Make a different session" (when a plan is complete) or "Check in again for a new session".

Completion (`CompleteSession.tsx`):
- Heading: "How did it go?"
- Effort field (1 to 10).
- Legend "How did it feel?" (1 to 5).
- Note field: placeholder "What felt good, what to fix next time", max 500 characters.
- Button: "I did it" (or "Saving your session…").

Technique path (`TechniquePath.tsx`):
- Aside label: "Technique path".
- Status words: "Locked", "Ready", "Drilling", "Passed".
- Item parts: "Cues", "Common mistakes", "Drill: ", "Pass test: ".
- Notes: "Pass first: <names>." (locked) and "Drill it in a finished session before you can pass it." (ready).
- Button: "I passed this", "Undo pass" (or "Saving…").

Messages:
- Load error: a message with "Try again" (the page says "Your Boxing Coach could not be loaded. Nothing was lost or changed." on the error screen).
- Loading: "Loading your session and technique path…" (loading screen); "Loading your coach…" while reloading.
- Errors from actions (examples): "Effort must be from 1 to 10.", "Feel must be from 1 to 5.", "No technique was chosen.", "That technique does not exist.", "This technique is still locked. Pass what it builds on first.", "Drill it in at least one finished session before passing it.", "Your practice log is full for this subject. Delete old entries first.", "Could not save the session.", "Could not load your coach."

### States

- **No session today**: the check-in is shown.
- **Sharp pain**: no new plan; remove button if a session exists.
- **Loading**: the loading screen names "your session and technique path".
- **Error**: the error screen with "Try again". Nothing is changed.
- **Plan open**: plan and completion form.
- **Plan done**: "Today's session is done…" and "Make a different session".
- **Pending**: buttons show their working text and are disabled.

### Actions

- Make today's session: asks for a plan (no confirm). Refused for sharp pain and red flags.
- Remove today's session and rest: removes the unfinished plan (no confirm; shown only with sharp pain).
- I did it: saves the session and the drills (no confirm).
- I passed this / Undo pass: changes a technique's pass state (no confirm). A pass needs at least one drill.
- Try again: reloads after an error.

### Data on this page

See [data.md](data.md).
