# Mastery: flow

One route, `/test-yourself/mastery`, with five views on the same page (Examine, Hostile room, Territory, Mistakes, Sources). The steps are in the order a person meets them.

## Steps

1. **Open the app**. With no field yet, the page asks which field to master. Otherwise it opens the active field on the Examine view (if the field has topics) or on the Territory view (if it has none).
2. **Name a field**. Type it, or tap an example. Nothing is saved until the person adds it.
3. **Get topics**. The AI drafts 10 to 20 topics, or the person adds their own.
4. **Follow the Next step card**. It names one action: resume an open exam, draft topics, or examine the weakest spot.
5. **Answer the examiner**. One question at a time, with follow-ups. At the last question, the person says how sure they are, then gets the verdict.
6. **Read the verdict**. Passed, Partly there or Not yet; what was right, what was missing, a strong answer, and a source quote when one is found.
7. **Practise in the Hostile room** (optional). Three AI characters press on one topic; then a debrief.
8. **Fix mistakes and sources** (optional). Review the mistake book, and paste passages the examiner can judge against.

Branches:

- Leave an exam or a room before the end: the open one is discarded, with no verdict and no change.
- Dispute a verdict or a debrief within the screen: the topic, the level and the mistake book are restored.

---

## Page 1: Mastery (one page, with its states)

**Identity**

- Route: `/test-yourself/mastery`.
- Source: `webui/src/app/(authenticated)/test-yourself/mastery/page.tsx` (server component) renders `webui/src/features/path/mastery/components/MasteryApp.tsx` (client component).
- Page title: "Mastery | My Path" (metadata). The on-page heading is "Mastery".

**Purpose**: prove, topic by topic, that the person knows a field, and find their weak spots.

**Layout regions (with a field)**

1. Header: the heading "Mastery" and the description below.
2. Field row: a select labelled "Field", and "Manage fields" (a folding panel).
3. Progress line, with a thin bar.
4. Next step card (hidden on the Examine view).
5. View tabs: Examine, Hostile room, Territory, Mistakes (with the open count), Sources.
6. The active view.
7. A footnote about data and AI.

**Layout regions (no field)**

1. Header.
2. A card: the question, the name box and "Add field", the example buttons, and three steps.

**On-screen text: first run (no field)**

- Heading: "Which field do you want to master?"
- Text: "Name one field. Then the AI drafts its topics, and you are examined one question at a time."
- Name box, labelled "Field to master", placeholder "Contract law, Kubernetes, classical cooking…". Button "Add field".
- Example group: "Examples, tap to use one:", then the buttons "Maritime insurance", "Kubernetes", "Classical cooking", "Contract law".
- Steps:
  - "1. Name a field"
  - "2. Draft or add topics"
  - "3. Prove each one", then ", from Recall to Teach".
- The name box starts with the suggested field (from the active My Path path, or the subject) when the person has no fields yet.

**On-screen text: with a field**

- Field select, labelled "Field".
- "Manage fields": a folding panel with the add form and the button "Remove this field". Its confirm says "Tap again to delete “[name]” and all its progress".
- Progress list, labelled "Progress": "[N] of [M] levels proven"; "[N] open mistake" or "[N] open mistakes"; "[N] due for a check".
- Next step card: the small label "Next step", then a heading and a sentence, and one button (see the Next step section below).
- View tabs, labelled "Mastery views": "Examine", "Hostile room", "Territory", "Mistakes" (with " ([N])" for open mistakes), "Sources".
- Busy line (while something runs): the label of the action, for example "Writing your question…".
- Error box: the message from the server, or "Something went wrong. Your text is kept. Try again."
- Footnote: "Your field name, topics, answers, mistakes and source passages are sent to your AI model. They are saved to your account. Do not add private details about other people. AI can be wrong. Fields and their progress are shared across all your skills: a field is not tied to one skill yet."

**Next step card** (`lib/next-step.ts`)

- Kind "draft": title "Start with your topics"; body "The AI can draft a list of topics for [field]. You then remove what does not belong and add what is missing."; button "Draft my topics".
- Kind "resume": title "Finish your exam on [topic]"; body "Question [N] of [M]. Answer, then get the verdict."; button "Resume exam".
- Kind "examine": title "Next: [topic]" (or "Next: examine yourself" when no topic is picked); body is the reason for the pick (see `reasonFor`), for example "You were certain of a wrong answer here. It comes back first.", "You have an open mistake here.", "It is due for a check, so you do not lose what you proved.", "Not proven yet. The first level is Recall: say the key facts from memory."; button "Next question" (after an earlier exam) or "Examine me on my weakest spot".

---

## Examine view

**States**

- **No topics**: text "There are no topics yet. Let the AI draft a list, then remove what does not belong. Or add your own in Territory, for example “Offer and acceptance”." Button "Draft my topics".
- **Topics, no exam yet**: text "One question, then follow-ups that push on your answer. Confident mistakes and topics due for a check come first." Button "Examine me on my weakest spot" (or "Next question" after an earlier exam).
- **Exam open**:
  - Heading: the topic title.
  - Line: "Recheck" or "Proving", then ": [level name], [what it means]. Question [N] of [M]." (for example "Proving: Recall, say the key facts from memory. Question 1 of 1.").
  - Each question is in a box labelled "Examiner (AI)". Each answer is shown under its question.
  - Answer box, labelled "Your answer", placeholder "Answer from memory. “I don’t know” is an honest answer.". Ctrl or Command with Enter sends.
  - At the last question only: a choice, legend "Before you see the result: how sure are you?", with three chips: "Guessing", "Fairly sure", "Certain". Sending needs a choice.
  - Buttons: "Answer" (or "Get the verdict" at the last question), and "Leave exam" (two taps, confirm "Tap again to discard this exam").
  - Busy labels: "Thinking of a follow-up…" or "Weighing your answers…".
- **Verdict shown** (after the last answer):
  - Heading: "[Passed | Partly there | Not yet]: [topic] ([level name])".
  - Line: "Judged by AI, which can be wrong. You said: [Guessing | Fairly sure | Certain]."
  - Status line: the note, or, if disputed, "You disputed this verdict. Your level and mistake book are as they were before."
  - Possible note (`applyVerdict`): "Level earned.", "Still solid. Your level holds.", "This level slipped. Earn it back when you are ready.", "Not earned yet. The misses are in your mistake book."
  - If not a pass and the person was certain: "You were certain here, so this comes back first."
  - Three parts: "What was right", "What was missing or wrong", "A strong answer".
  - Quote: with a source match, the quote in curly quotes, then "Found in your source: [source title]. Check that it really supports the answer." Without one: "Not verified: no matching quote in your sources. Check it before you repeat it."
  - Buttons: the next-question button, and "I disagree" (two taps, confirm "Tap again to undo this verdict"), shown until disputed.

---

## Hostile room view

**Before a room**

- Intro: "[6] turns with three AI characters. Best after you have taken a few exams on the topic."
- Cast list, each name with its line:
  - "The sceptic" doubts everything and pushes for proof.
  - "The confident one" sounds certain, and is not always right.
  - "The beginner" is confused and needs it made simple.
- Topic select, labelled "Topic". First option "My weakest spot"; then each topic.
- Checkbox: "Speak each line aloud".
- Button: "Enter the room".
- With no topics: "Add topics in Territory first."
- Busy label: "Gathering the room…".

**In a room**

- Heading: the topic title. Line: "Turn [N] of 6. The confident one is not always wrong."
- Each line is in a box labelled "[Name] (AI)", with a listen button labelled "[Name], turn [N]".
- Reply box, labelled "Your reply", placeholder "Stay calm. Say what you know, and what you would need to check.". Button "Reply". Busy label "They are reacting…".
- Buttons: "End now and debrief" (while a reply is due) or "Get my debrief" (after the last reply). Disabled until at least one reply. Busy label "Writing your debrief…".
- "Leave room" (two taps, confirm "Tap again to discard this room").

**Debrief**

- Heading: "Debrief: [topic]". Line: "Written by AI, which can be wrong. Proof levels do not change here."
- Each character: "[Name]: [outcome]", with "You held up", "Shaky" or "You lost this one", and a note.
- "Your manner" and "Practise next".
- Claims, with the heading "What the confident one claimed (check before you repeat it)": each shows "“[claim]” was true." or "…was false." and the truth.
- Status: "You disputed this debrief. Its mistakes were removed." or "[N] added to your mistake book."
- "I disagree" (two taps, confirm "Tap again to remove these mistakes") while not disputed.

---

## Territory view

- Summary line: with topics, "[levels] of [topics × 5] levels proven. Levels: Recall → Explain → Apply → Defend → Teach."; with none, "No topics yet. Draft a list, then remove what does not belong and add what is missing."
- With an open exam: "An exam is open. Finish or leave it before you start another."
- Topic cards, each with five bars and a line:
  - "Proven to [level]" or "Not proven yet".
  - Then " · due for a check" when a check is due; " · ready for the second pass" when a first pass was done on an earlier day; " · pass again another day" when the first pass was today.
- Per card: "Examine" (or "Resume" for the open exam) and "Remove" (two taps, confirm "Tap again: removes it and its mistakes").
- Add form: box labelled "New topic", placeholder "e.g. Offer and acceptance"; "Add topic"; and "Draft my topics" (or "Suggest more topics" when topics exist). Hidden at the topic limit.

---

## Mistakes view

- With open mistakes: a list, certain mistakes first. Each card: "[topic] · [date]", then " · you were certain" when it applies; "You: [your answer]"; "Correct (AI): [right answer]"; and "Delete" (two taps, confirm "Tap again to delete this mistake").
- With none: "No open mistakes. Take an exam and misses will collect here until you get them right."
- Fixed mistakes: a folding panel "Fixed ([N])" with the same cards.

---

## Sources view

- Intro: "Paste passages from books, papers or notes you trust. Without them, verdicts show as not verified. Up to 8 passages."
- With none: "No passages yet. Example: title “Chapter 3: Offer and acceptance”, then one paragraph copied from your course book."
- Each passage: a folding panel with its title; the text in a scrolling box; "Remove" (two taps, confirm "Tap again to remove this source").
- Add form (hidden at 8 passages): "Where it is from" (placeholder "Book, chapter or page"); "The passage (at least 20 characters)"; button "Add source". Busy label "Saving source…".

---

## Shared and repeated text

- Errors from the server, used across views:
  - "The AI could not answer. Nothing was lost. Check Settings > AI, then try again." (the AI failed or was not set up)
  - "You have made many AI requests in a short time. Wait a minute and try again." (rate limit)
  - "That field no longer exists. Reload the page."
  - "This exam changed in another tab. Reload the page." and "This room changed in another tab. Reload the page."
  - "You can keep 10 fields. Remove one first."; "You can keep 8 sources. Remove one first."; "This field has the most topics it can hold."
  - "Add a topic first."; "Answer at least once before the debrief."
  - "Something in that form is missing or too long."; "That did not work. Try again."

**Data on this page**: see `data.md`.
