# Cross-Examine: flow

## Steps

1. The learner opens `/think/cross-examine`. The page shows the heading, the "Mode" choice (Find the liar, Be the liar), and the case set-up: "Setting" (Office, Hotel, Spy mission), "Level" (Easy, Medium, Hard), and "New case". The "How a round goes" section explains the round.

### Find the liar

2. The learner presses "New case". The status reads "Writing a case and checking that it can be solved. This can take a minute." The case opens with three witnesses, each with a name, a role, and openly stated sentences, and with a list of evidence.
   - Branch: if no draft passes the check, the page shows "No case passed the fairness check. Try again."
3. The learner asks witnesses questions. Each witness has a question box ("Ask a question", labelled "Question for {name}") and an "Ask" button. The status reads "{name} is answering.". The counter reads "Questions left: {n} of 6".
   - Branch: with no questions left, the counter reads "No questions left. Make your accusation above."
   - Branch: an empty question box disables "Ask".
4. The learner fills the accusation tray ("Your accusation"): a witness (liar), one sentence from that witness, one piece of evidence, and "How sure are you?" ("Sure", "Fairly sure", "Guessing"). The tray shows "No lie chosen yet." and "No proof chosen yet." until each is picked.
5. "Accuse" (disabled until the tray is complete, with the three picks and "How sure") opens the file. The status reads "Opening the file.".
   - Branch: the outcome heading is one of "Cracked. Right liar, right sentence, right proof.", "Right person, but your proof does not hold.", "You accused someone who only made a mistake.", or "You accused a witness who told it as it was."
   - Branch: if the learner was "Sure" and wrong, "You were sure. That is the costliest kind of error." also shows.
6. The reveal shows "What happened:", "The lie:", "The honest mistake:", and "A question that would crack it:". Each witness is labelled "Lied", "Honest, but mistaken", or "Told it as it was", and the lie and the breaking evidence are marked.
7. "Next case" starts a new case.

### Be the liar

8. The learner presses "New case". The status reads "Setting up what you did.". The page shows "Your secret:" and "Evidence you know about".
9. The learner writes a cover story ("Your cover story") and presses "Start questioning" (the status reads "The interrogator is thinking.").
   - Branch: the story is limited to 800 characters; the button is disabled when the box is empty.
10. The interrogator asks a question, labelled "Question {n} of 6: {question}", with a countdown of 90 seconds. The learner types an answer and presses "Answer" (or the countdown sends what is typed when it ends). "Try again" appears after an error.
11. After the sixth answer, the page sends the story for judging on its own (status "Checking your story."). Before the sixth answer, each answer brings the next question (status "The interrogator is thinking.").
12. The verdict shows "Caught.", "Not believed. You dodged too many questions.", or "Believed. Your story held.", the story, the answers, and "What the interrogator held back:". "Next case" starts a new case.

## Page specs

### Page: Cross-Examine (the only page, with two modes)

**Identity**
- Route: `/think/cross-examine`
- Route file: `webui/src/app/(authenticated)/think/cross-examine/page.tsx` (server component)
- Client page: `webui/src/features/practice/cross-examine/components/CrossExaminePage.tsx` (client component)
- Route group `(authenticated)` is not in the URL.

**Purpose**
- Train the learner to question witnesses and find the liar (Find the liar), and to hold a consistent story under questioning (Be the liar).

**Layout regions** (both modes)
1. Header: "Cross-Examine" and the mode choice.
2. Case set-up row: "Setting", "Level", "New case".
3. "How a round goes" card.
4. Case area: the witnesses and evidence (Find the liar), or the secret, evidence, story, and questions (Be the liar).
5. Accusation tray (Find the liar) or the verdict area (Be the liar).

**On-screen text** (from `CrossExaminePage.tsx`, `shared.tsx`, `FindLiar.tsx`, `BeLiar.tsx`)

Header and set-up
- Heading: "Cross-Examine"
- Description (metadata): "Question three witnesses, find the liar, and tell a lie from an honest mistake."
- Choice label "Mode": "Find the liar", "Be the liar"
- Set-up labels: "Setting" (Office, Hotel, Spy mission), "Level" (Easy, Medium, Hard), "New case"; armed "Tap again to drop this case"; warning "This case is not finished. Tap again to replace it."

Find the liar (`FindLiar.tsx`)
- Card "How a round goes": "Press New case. The AI writes a crime with three witnesses. One of them lies, and one makes an honest mistake."; "Tap the one sentence you think is a lie, the evidence that breaks it, and how sure you are."; "Accuse. The file opens and shows what really happened."
- Example note: "Example, made up for this page:" followed by an example line about a card and a safe room
- Status texts: "Writing a case and checking that it can be solved. This can take a minute."; "Opening the file."; "{name} is answering."
- Counter: "Questions left: {n} of 6"; "No questions left. Make your accusation above."
- Tray: "Your accusation"; progress list label "Progress"; "No lie chosen yet."; "No proof chosen yet."; choice "How sure are you?" ("Sure", "Fairly sure", "Guessing"); button "Accuse"
- Witness panels: region label by witness name; label "Question for {name}" and placeholder "Ask a question"; button "Ask"
- Evidence heading: "Evidence"; marker "· Breaks the lie"
- Reveal: "What happened:", "The lie:", "The honest mistake:", "A question that would crack it:", button "Next case"; witness labels "Lied", "Honest, but mistaken", "Told it as it was"; marker "(the lie)"
- Outcome texts (`FindLiar.tsx`): "Cracked. Right liar, right sentence, right proof."; "Right person, but your proof does not hold."; "You accused someone who only made a mistake."; "You accused a witness who told it as it was."; "You were sure. That is the costliest kind of error."
- Session summary line: "Finished cases in this session ({n}). Cracked {n}."

Be the liar (`BeLiar.tsx`)
- Card "How a round goes": "Press New case. The AI gives you a secret and a few pieces of evidence that only you and the interrogator see."; "Write your cover story. Invent your details, because every detail can be checked."; "The judge shows where your words clash with the evidence, or with each other."
- Example note: "Example story, made up for this page:" followed by an example line about leaving the office
- Intro: "You did something and must hide it. Write your story, then answer 6 questions. You are caught if your words clash with the evidence or each other, and doubted if you keep dodging. An AI judges this and can be wrong. What you type is sent to the model, so invent your details."
- Secret heading: "Your secret:"; "Evidence you know about"
- Story: label "Your cover story"; button "Start questioning"
- Questions: label "Question {n} of 6: {question}"; countdown; field "cover-answer"; button "Answer"; "Try again"
- Status texts: "Setting up what you did."; "The interrogator is thinking."; "Checking your story."
- Verdict headings: "Caught.", "Not believed. You dodged too many questions.", "Believed. Your story held."
- Reveal: "Your story:", "What the interrogator held back:", "Next case"

**States**
- Empty (no case): the "How a round goes" card with the example and the set-up row.
- Loading: the named status text ("Writing a case and checking that it can be solved. This can take a minute.", "{name} is answering.", "The interrogator is thinking.", "Checking your story."). The inputs are disabled.
- Error: a message with role "alert" under the case area ("Could not reach the server. Try again." and the errors listed in `architecture.md`). The case and the answers are kept.
- Success: the case, the witnesses and evidence; after an accusation the reveal; after the judge the verdict.

**Actions**
- "New case": second tap when a case is unfinished ("Tap again to drop this case"). Creates a case; the old case is discarded.
- "Ask" (Find the liar): asks a witness one question; uses one of six questions.
- "Accuse": needs a witness, a sentence, and a piece of evidence; ends the case.
- "Start questioning" and "Answer" (Be the liar): send the story or the answer; the countdown sends the typed answer when it ends.
- "Next case": starts a new case after a finished one.

**Data on this page**
- See `data.md`.
