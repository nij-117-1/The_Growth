# Case File: flow

## Steps

1. The learner opens `/think/deduction`. If no case is open, the page shows the set-up choices ("Theme": Everyday life, Workplace, Mystery; "Level": Easy, Medium, Hard), "New case", and the card "Start with the sample case".
2. The learner has two ways to start:
   - "Try the sample case": loads the hand-written case "The late train" (no AI).
   - "New case": asks the AI to write a case for the chosen theme and level. The status reads "Writing a case and checking that it is fair. This takes two steps."
   - Branch: if the AI case fails the fairness check, the error "That case did not pass the fairness check. Try again." shows.
3. The case shows its title and a label ("Sample case, written by hand. No AI used." or "AI-written case."). The scraps list shows each scrap with a pin button. The claim panel shows the first claim and a progress strip ("Clean", "Missed", "Current", "To come").
4. The learner reads the claim and chooses how sure the scraps let them be, from "Proven", "Likely", and "Not shown". Each choice shows its meaning ("Nothing else explains the scraps.", "The best explanation, but another is still reasonable.", "The scraps do not support it, even if it is tempting.").
5. The learner pins the scraps that prove the claim (any number, including none). The panel says "{n} scrap(s) pinned." with "Pin the scraps that prove it, if any do." or "Unpin any that do not prove the claim."
6. "Check my deduction" is disabled until a verdict is chosen (the hint "Choose how sure you can be first." shows). After checking, the claim shows its outcome:
   - "Clean deduction.", "You jumped too far.", "You were too cautious.", "Right verdict, but your proof is missing a key scrap.", or "Right verdict, though you pinned more than was needed."
   - Then the right answer: "The answer is “{verdict}”." and the writer's reason for the claim.
   - The proof scraps are marked "Key evidence" in the scraps list.
7. "Next claim" moves on (the pick and pins are cleared). After the last claim, the panel shows "Clean deductions: {n} of {total}." and one line of advice.
8. "Start another case" (after the last claim) starts a new case; the finished one is listed under "Earlier cases in this session ({n})" with "{title}: {n} of {total} clean".

Status while a case is written: "Writing a case and checking that it is fair. This takes two steps." The "New case" button reads "Tap again to drop this case" after one tap while a case is in progress.

## Page specs

### Page: Case File (the only page)

**Identity**
- Route: `/think/deduction`
- Route file: `webui/src/app/(authenticated)/think/deduction/page.tsx` (server component)
- Client page: `webui/src/features/practice/deduction/components/CaseFilePage.tsx` (client component)
- Route group `(authenticated)` is not in the URL.

**Purpose**
- Let the learner judge how strong a claim is from cluttered evidence, and pin only the evidence that proves it.

**Layout regions** (desktop, in order)
1. Header: "Case File" and the set-up row ("Theme", "Level", "New case").
2. Status and error lines.
3. Start card (when no case is open): "Start with the sample case" with three steps and the example.
4. Two columns: the scraps list (left, with the case title and its label), and the claim panel (right, sticky).
5. "Earlier cases in this session" (collapsed) under the two columns.

**On-screen text** (from `CaseFilePage.tsx`)

Header and set-up
- Heading: "Case File"
- Choice labels: "Theme" (Everyday life, Workplace, Mystery); "Level" (Easy, Medium, Hard)
- Button: "New case" (armed: "Tap again to drop this case")
- Status: "Writing a case and checking that it is fair. This takes two steps."

Start card
- Heading: "Start with the sample case"
- Steps: "Read the scraps. Some are clutter."; "Choose how sure the scraps let you be about each claim."; "Pin only the scraps that prove it, then check."
- Example: "Example: a shop receipt lists cat litter. Does that prove the shopper owns a cat?"
- Button: "Try the sample case"
- Note: "The sample is written by hand, so no AI is used."

Case area
- Scraps heading: the case title; label "Sample case, written by hand. No AI used." or "AI-written case."
- Pin buttons: each scrap, with "Key evidence" after the check for scraps that prove the claim.
- Progress strip label: "Claims in this case"; chip states "Clean", "Missed", "Current", "To come"

Claim panel
- "Case {n} · Claim {n} of {total}"
- Verdict choice group label: "How sure can you be?" with "Proven", "Likely", "Not shown" and the meanings listed in step 4
- Pins line: "{n} scrap(s) pinned." then "Unpin any that do not prove the claim." or "Pin the scraps that prove it, if any do."
- Hint: "Choose how sure you can be first."
- Button: "Check my deduction"
- Outcome heading (role status), then the claim's reason
- Button: "Next claim"; "Start another case" (last claim)
- Summary line after the last claim: "Clean deductions: {n} of {total}." and the habit line (`lib/grade.ts`: "You tend to jump too far. Before choosing, ask what else could explain the scraps.", "You tend to hold back. If only one explanation fits, say so.", "You missed in both directions. Decide what each scrap shows before combining them.", "Your verdicts were right. Now tighten your proof: only what is needed.", "Every deduction was clean. Try a harder level.")

Earlier cases
- Summary: "Earlier cases in this session ({n})"
- Entries: "{title}: {n} of {total} clean"

**States**
- Empty (no case): the set-up and the start card with the sample button.
- Loading: the status line while the AI case is written. Buttons are disabled.
- Error: "Could not reach the server. Try again." or the model or fairness message in a box with role "alert". The current game is kept.
- Success: the case with the claim panel; after the last claim, the summary and the habit line.

**Actions**
- "Try the sample case": loads the sample; no AI use.
- "New case": writes a case. A second tap is needed to drop a case in progress.
- Pin a scrap: toggles the pin (no confirmation). Cleared by "Next claim".
- "Check my deduction": locks the claim; the outcome cannot be changed after.
- "Next claim": moves on.
- "Start another case" (after the last claim): writes a new AI case with the current theme and level. It does not start the sample.

**Data on this page**
- See `data.md`.
