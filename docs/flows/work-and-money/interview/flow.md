# Interview: flow

## Pages and order

1. **Session list** at `/work/interview` (picker mode). The first screen. Choose "New session" or an existing one.
2. **Interview Simulator** inside the chosen session: setup, then the question and answer stage, the review stage for each question, and the report.

Order a person follows:

1. Open `/work/interview`. Choose "New session" (or open one).
2. Optional: open "Saved candidates and scores" and pick or create a profile.
3. Fill in the setup: job, level, interview type, the candidate's experience and skills. Optional: a job description, and "More options" (question count, minutes, round, interviewer, company, skills the job requires, candidate name).
4. Press "Start interview". The first question appears.
5. Type the answer (or speak it), then press "Get feedback" (Ctrl+Enter or Cmd+Enter also submits).
6. Read the review. Press "Answer again" to change the answer and score it again, "New question" is on the question stage, and "Next question" or "See my report" moves on.
7. At the end, read the report. Save it to a profile, practise the weak areas, or start a new interview.

Branches:

- **No profile picked**: the setup uses the fields typed.
- **Background differs from the selected profile**: a status line offers "Update profile" and "Undo my edits".
- **From an application with notes**: a box offers "Use these notes" to fill in the job and pass the notes as a focus.
- **A session is running**: the setup says "Starting again will replace the interview in progress." The first press arms "Tap again to replace"; the second starts again.
- **Question fails**: the stage shows "No question yet" with "Try again". Answers so far are kept.
- **Answer review fails**: the error shows under the answer box; typed text is kept.
- **Time or question limit reached**: the interview moves to the report without another question.
- **Report cannot save to a profile**: "Try saving again" appears; the report stays on screen.

## Page spec: Interview Simulator (`/work/interview`)

### Identity

- Route: `/work/interview`, with optional `?application={id}`.
- Source: `webui/src/app/(authenticated)/work/interview/page.tsx` (server component). Client pages: `webui/src/features/practice/interview/components/pages/InterviewPage.tsx` inside the session wrapper.
- Route group `(authenticated)` is removed from the address.
- Metadata title: "Interview Simulator | Practice". Metadata description: "Practise for a real job interview: one question at a time, a score with a stronger answer, and a report of what to work on."

### Purpose

Give a realistic, repeatable practice interview for a named job, with a score and a stronger answer for each answer, and a report of what to work on next.

### Layout regions

Session list (picker):

1. Page heading "Interview Simulator" and the metadata description.
2. Session list with "New session".

Interview page (inside a session):

1. Top: the description and the page actions (the draft status with reset and clear).
2. Left (or top on phones): the setup form, with the profiles panel above it.
3. Right (or below on phones): the result area: the question and answer stage, the review, or the report.
4. On a running session: a card "Interview in progress" with the role, level and type; the setup is folded under "Set up a different interview".

### On-screen text

Session list (from the wrapper and `page.tsx`):

- Heading: "Interview Simulator".
- Empty: "No sessions yet. Start a new one to begin." Button: "New session".

Page (`InterviewPage.tsx`, `ExplainerPageShell` props):

- Title: "Interview Simulator".
- Description: "Practise for a real job interview: answer one question at a time, see your score and a stronger answer, then work on your weak spots."
- Back label (on phones): "Back to setup". Result label: "Resume interview" (running) or "View report" (finished).
- Busy labels: "Writing your next question…" (planning) and "Scoring your answer…" (reviewing).

Session running card: "Interview in progress" and "{role} · {level} · {type}". Folded: "Set up a different interview".

Profiles panel (`ProfilePanel.tsx`):

- Summary: "Saved candidates and scores" (with a count in brackets when there are some) or "History: {name}" when a profile is selected.
- Button "New profile".
- Loading: "Loading your profiles…".
- Empty: "Optional. Create a profile to keep your scores from one interview to the next."
- Profile row: name; a badge "Selected" when chosen; the skills; buttons "Edit {name}" (icon) and "Delete" (two taps; armed "Tap again to delete {name} and its history").
- History summary: "{n} interview(s) · last score {x}/10"; or "No finished interviews yet." Each interview: "{date} · {x}/10 · {answered}/{max} questions", "Trend: {improving, stable, declining, or not enough data yet}", "Weak: {areas}", and a folded "Questions" list.

Profile editor (`ProfileEditor.tsx`):

- Heading "New profile" or "Edit profile".
- Fields: "Profile name" (placeholder "e.g. Asha, backend track"); "Experience" (placeholder "e.g. 3 years backend, led a payments migration"); "Skills" (hint "Comma-separated", placeholder "Python, AWS, Kafka").
- Buttons: "Cancel"; "Save profile" (while saving "Saving…").

Diverged background (status line): "Your background differs from the saved profile “{name}”." with "Update profile" and "Undo my edits".

Seed from an application (status line):

- Before use: "Practise again for {role} at {company}, using your notes from the real interview." with "Use these notes".
- After use: "The job is filled in below, and your interview notes will steer the questions."

Setup form (`SetupForm.tsx`):

- "Job you are interviewing for" (placeholder "e.g. Senior Backend Engineer").
- "Level" (select: Intern, Junior, Mid-level, Senior, Staff, Principal).
- "Interview type" (select: Technical, Behavioral, System design, Coding, HR, Leadership, Domain).
- "Your experience" (placeholder "e.g. 3 years backend, led a payments migration").
- Beside the experience box (when a CV exists): "Summary and experience from your CV Builder. An AI model receives them too." and the button "Use my CV".
- "Your skills" (hint "Comma-separated", placeholder "e.g. Python, AWS, Kafka").
- "Job description (optional)" (placeholder "Paste the advert to get questions about this exact job").
- Folded "More options": "Questions" (1 to 50), "Minutes" (5 to 480), "Round" (Phone screen, Technical round, System design round, Onsite, Final round, HR round), "Interviewer" (placeholder "e.g. Tech Lead"), "Company (optional)", "Skills the job requires (optional)", "Candidate name (optional)".
- Running-session line: "Starting again will replace the interview in progress." or (after the first press) "Press the button again to replace the interview in progress. Its answers are lost."
- Button: "Start interview", "Start a new interview", or "Tap again to replace". While planning: "Writing your question…".
- Note: "An AI model receives these details and your answers to write questions and score them."

Setup defaults (`setup-form.ts`): experience "3 years building backend services", skills "Python, FastAPI, PostgreSQL, AWS", role "Senior Backend Engineer", skills required "Python, AWS, Distributed systems", level "senior", interviewer "Tech Lead", type "technical", round "technical round", format "live conversation", questions 5, minutes 30.

Before the first interview (`InterviewExample.tsx`):

- Heading "Your interview appears here". Text "Here is what one round looks like. This is an example, not your data."
- Example card: badges "Example" and "Technical"; the sample question "Tell me about a time a backend service slowed down in production. What did you do first?"; a placeholder "Your answer goes here. Type it, or speak it."; the score "6.5" with "out of 10 (example score)"; "Fix this": "You named the fix but not what you measured first. Start with the evidence."
- Three steps: "Answer one question at a time, as you would say it out loud."; "Get a score out of 10, what to fix, and a stronger answer to compare."; "Finish to see a report of your weak areas and what to practise next."

Session header (`SessionHeader.tsx`):

- "Question {n} of {max}"
- "{m} min left", or "Time is up: last question"
- "Average {x}/10" (after the first review)
- "End interview" (two taps): armed text "Tap again to end and see your report", or "Tap again to close: nothing answered yet".
- Progress list, labelled "Your progress through the questions": one chip per question: "Q{n}" with its score when scored, "Q{n} now" when in progress, "Q{n}" when to come.

Question stage (`AnswerStage.tsx`):

- Step label "AI question"; the heading is the topic, or "Interview question".
- Badges: the question type (with underscores turned to spaces) and the difficulty.
- Button "Get feedback".
- Label "Your answer", with a tip for the type. Tips: behavioral and leadership: "Tip: tell one real story: situation, task, your action, result."; system design: "Tip: state requirements first, then the design, then the trade-offs."; coding: "Tip: explain your approach and its complexity before the code."; technical: "Tip: answer directly, give an example from your work, then name a trade-off."; HR has no tip.
- Placeholder "Type or speak your answer as you would say it…". Hint "Ctrl+Enter (Cmd+Enter on a Mac) submits." (shown on wider screens).
- Folded "Stuck? Show a hint" (only when keywords exist): "Try to cover: {up to four keywords}."
- Folded "Want a different question?": label "What should it be about? (optional)", placeholder "e.g. more about caching"; note "Replaces this question and clears your typed answer."; button "New question".

Review stage (`ReviewStage.tsx`):

- Step label "AI feedback"; heading the topic, or "Your answer".
- Score: "{x.x}" with "out of 10" and, after a re-score, "(last try {x.x})".
- Folded "The question".
- List "Fix this" (weaknesses) and list "Keep doing this" (strengths).
- Box "A stronger answer" with the improved answer.
- Folded "Score breakdown and what they looked for": rows "Technical accuracy", "Completeness", "Clarity", "Depth" (each "{x}/10"); "Not mentioned: {keywords}"; the evaluation criteria.
- Buttons: "Answer again", "Next question" or "See my report" (last question); while editing: "Cancel" and "Score again"; the edit box is labelled "Your new answer".

Report (`InterviewReport.tsx`):

- "Your interview report"; score "{x.x}" with "out of 10 · {answered} of {max} questions answered".
- Trend badge "Improving", "Stable" or "Declining" (only after 6 answers).
- Footnote: "Scores and feedback are AI-generated. Check them before you rely on them."
- "Work on these next" list of the first weakness of the lowest answers (up to three).
- Button "Practise my weak areas" (starts a new interview with focus text).
- Folded "Scores by topic and question type": "Topics", "Question types".
- Card "Every question": "No questions were answered." or one folded item each: "{n}. {question}" with its score; inside: "Your answer", "To improve", "A stronger answer".
- Without a profile: "Keep this score and compare it with your next try." with "Save to my history".
- Save line: "Saving to your history…", "Saved to the history of “{name}”.", or an alert with the message and "Copy or download the report before you leave this page." and "Try saving again".
- Footer: copy and download of the report (file name `interview-report`), the line "Away from the screen: ask one person who does this job for 15 minutes, and ask what a strong answer sounds like to them.", and the two-tap button "New interview" (armed: "Tap again to discard the unsaved report" or "Tap again to close this report").

### States

- **Loading**: "Loading your profiles…" in the profiles panel; "Preparing your question" with "This usually takes a few seconds." while a question is planned; "Writing your next question…" or "Scoring your answer…" as busy labels.
- **Empty (no session)**: the example card above. No profiles: "Optional. Create a profile…".
- **Error (question)**: "No question yet" with "The question could not be written. Your answers so far are kept." and "Try again".
- **Error (review)**: the message appears under the answer box; the typed answer is kept.
- **Error (profiles)**: the message from the profile action ("Your profiles could not be loaded. Try again in a moment.", or the save and delete messages), shown as an alert.
- **Success**: the review is shown; on a saved report, "Saved to the history of “{name}”."

### Actions

- "Start interview": plans the first question. If a session is running, the first press arms "Tap again to replace"; the second replaces it. Its answers are lost.
- "Get feedback": sends the answer for review. Disabled with no answer or while busy.
- "Answer again": reopens the answer in a box; "Score again" re-scores it. The old score stays visible as "last try".
- "Next question" / "See my report": moves on; the last one opens the report.
- "New question": plans another question for the same slot, with an optional direction; clears the typed answer.
- "End interview" (two taps): ends early with a report if anything was answered.
- "Save" on a profile (editor): creates or updates a profile.
- "Update profile": saves the edited background to the selected profile.
- "Undo my edits": copies the selected profile back into the fields.
- "Delete" on a profile (two taps): deletes the profile and its history. The selection is cleared if it was that profile.
- "Save to my history": creates a profile from the candidate and records this interview on it.
- "Practise my weak areas": starts a new interview on the same setup with the weak topics as a focus.
- "New interview" (two taps): closes the report. If the report is unsaved, the armed text warns it will be discarded.

### Data on this page

See [data.md](data.md) for the setup, the session, profiles, the summary of a finished interview and the activity entry.
