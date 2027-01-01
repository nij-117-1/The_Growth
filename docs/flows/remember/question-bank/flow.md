# Question Bank: flow

## Pages in order

1. **Bank list**: `/remember/memory-questions`. Generate, add, search, filter, page through the list.
2. **One question**: `/remember/memory-questions/[id]`. Recall, show the answer, edit, delete.

Branches:

- Bank list → Generate questions → new questions at the top of the list, or "The model returned no new questions for this topic. Try again or change the text.".
- Bank list → Write your own question → Add question → the question at the top of the list.
- Bank list → a question row → page 2.
- Bank list → Start quiz → Memory Quiz (another page of this area).
- Bank list → topic shelf → "Quiz <topic>" → Memory Quiz with that topic.
- Page 2 → All questions → page 1.
- Page 2 → Show answer → Hide answer (toggle) → recall.
- Page 2 → Edit question → Save changes → back to read view.
- Page 2 → Delete question → Keep question (cancel) or Delete question (confirm).
- Unknown id → "Question not found" → All questions.

---

## Page 1: Bank list

### Identity

- Route: `/remember/memory-questions`.
- Source: `webui/src/app/(authenticated)/remember/memory-questions/page.tsx`. Component: `QuestionBankPage.tsx`.
- Server component shell; the bank and generator are a client component.
- Route group `(authenticated)` removed: `/remember/memory-questions`.
- Browser title: "Question Bank | Learning". The page heading is "Question Bank".

### Purpose

Keep your questions in one place, and make new ones from your notes or by hand.

### Layout regions

1. Heading "Question Bank", the quiz link with the due count.
2. Generate section (collapsible): content, topic name, count, question type, the example button, the notice, and the generate button.
3. Write your own question section (collapsible).
4. Search field and topic filter.
5. Topic shelves (collapsible per topic, each with "Quiz <topic>").
6. The list of questions, 10 per page, with "Previous", "Page N of M", and "Next".

### On-screen text

Heading and quiz link:
- Heading: "Question Bank".
- Quiz link: "Start quiz (N due)" when some are due, otherwise "Start quiz".

Generate section:
- Summary: "Generate new questions". It opens by default when the bank is empty or a topic link is used.
- Content field placeholder: "Paste the facts, definitions, or notes you want to remember…" (4000 characters max).
- Field label "Topic name (optional)"; placeholder "e.g. Photosynthesis".
- Count select: "Auto (3 to 8, based on content)", then 3, 5, 8, and 10.
- Question type: label "Question type". Options:
  - "Recall (short answer)": "Asks for the fact in your own words."
  - "Fill in the blank": "Hides one key term behind a blank."
  - "True or false": "A statement to judge, with the reason."
  - "Term to definition": "Gives a term and asks what it means."
  - "Why or how": "Asks for the reason or the process."
  - "Other": "Describe the type you want below." Then a text field (60 characters max) with placeholder "e.g. Match the cause to its effect".
- Example: the "Water cycle" example fills the form. Nothing is sent until Generate.
- Notice: "Your text is sent to the AI model set up for your account."
- Button: "Generate questions" (or "Writing questions…").
- Success: "Added N AI-generated question(s) to your bank." Single: "Added 1 question to your bank."

Add section:
- Summary: "Write your own question".
- Labels: "Question" (1000 characters max), "Answer" (2000 characters max), "Topic (optional)".
- Button: "Add question" (or "Adding…").
- Failure: "Could not add the question. Please try again."

List:
- Search placeholder: "Search questions and answers"; search label "Search questions".
- Topic filter label "Filter by topic"; options "All topics" and each topic.
- Empty bank: title "No questions yet"; text: "Paste notes above, or write your own. The example fills the form. Nothing is sent to the AI until you press Generate."
- No match: "No questions match your search or topic."
- Row: the question text, the topic, the date badge: "Due now" or "Next review <date>".
- Pager: "Previous", "Page N of M", "Next" (with the label "Question pages").
- Quiz link by topic: "Quiz this topic" (or "Start quiz (N due)" for all topics).

Topic shelves:
- Summary: "Show" (closed) or "Hide" (open).
- Shelf quiz link: "Quiz <topic>".

### States

- **Empty**: "No questions yet" and the example prompt. The generate section is open.
- **Loading**: `loading.tsx`: skeleton with "Loading your question bank" (screen reader text).
- **Error (generate)**: the message "Could not create questions. Please try again." or the server message. Content stays in the form.
- **Error (add)**: "Could not add the question. Please try again." Typed text stays.
- **Success**: a notice line above the list.

### Actions

- Example: fills the form. No save.
- Generate questions: asks the model. No confirm. Disabled until the content is at least 5 characters and a type is set.
- Add question: saves one question. No confirm.
- Search and topic filter: change the visible list only.
- Pager: changes the page.
- Quiz links: open the quiz.

### Data on this page

See [data.md](data.md).

---

## Page 2: One question

### Identity

- Route: `/remember/memory-questions/[id]`.
- Source: `webui/src/app/(authenticated)/remember/memory-questions/[id]/page.tsx`. Component: `QuestionDetail.tsx`.
- Server lookup, then a client component.
- Browser title: "Question | Learning".

### Purpose

Recall one saved question, check the answer, and keep the wording right.

### Layout regions

1. Heading "Memory" (shared header).
2. Card with the question, its topic, and its due line.
3. Answer area: "Show answer" (then "Hide answer") and, when shown, the answer labelled "Answer".
4. Recall line: "Not quizzed yet" or "Recalled N of N times".
5. Edit form (when open): "Edit question" with fields for the question and answer.
6. Delete area: "Delete question", and the confirm panel when tapped.

### On-screen text

- Not found: heading "Question not found"; text "It may have been deleted, or it belongs to another master subject."; button "All questions".
- Show answer / Hide answer.
- Answer label: "Answer".
- Due line: "Due now" or "Next review <date>".
- Recall line: "Not quizzed yet" or "Recalled N of N time(s)".
- Edit: "Edit question" (button); form label "Edit question" (aria); field validation: the question must be at least 3 characters; the answer cannot be empty; "Save changes" (or "Saving…"); "Cancel" (closes the edit).
- Delete: "Delete question"; confirm panel: "Delete “<question>”? This cannot be undone." with "Keep question" and "Delete question".
- Messages: "Could not save your changes. Please try again."; "Could not delete this question."; "This question was already removed."

### States

- **Not found**: the "Question not found" panel.
- **Loading**: `[id]/loading.tsx`.
- **Error**: the shared error for this area. Edit text is kept until you cancel.
- **Saving**: "Saving…".
- **Success**: the edited question shows at once.

### Actions

- Show answer / Hide answer: toggles the answer. Nothing saved.
- Edit question: opens the form. Save changes saves the wording only; the review history and schedule are not changed.
- Cancel: closes the form without saving.
- Delete question: first tap shows the confirm panel; Delete question inside it deletes; Keep question closes it.

### Data on this page

See [data.md](data.md).
