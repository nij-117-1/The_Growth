# Challenges: flow

One route, `/test-yourself/challenges`, with two tabs on the result page. The steps are in the order a person meets them.

## Steps

1. **Open the app**. The form shows first, with the saved draft for the active skill (if the draft has loaded).
   - Branch: with no active skill, a notice explains that nothing will be saved, with a link to the Learn page.
2. **Set the topic** (and, optionally, open "Tune the challenges" to set type, level, time, count and instructions).
3. **Press "Give challenges"**.
   - Branch: with an empty topic the button stays disabled and the hint lists example topics.
   - Branch: while running, the button shows "Creating challenges…" and the busy banner appears.
4. **Work on the challenges** (page 2, "All challenges" tab). Read the task, open the success criteria or hints if needed, write an answer, and press "Check my answer".
   - Branch: a pass marks the challenge done and offers "New batch at [next level]".
   - Branch: a fail shows what is missing and offers "Check again".
5. **Keep challenges** by ticking them. Answered challenges are kept automatically.
6. **Open the Kept tab** to mark challenges done, record minutes spent, and copy or download the list.
7. **Make new challenges** with "New challenges". Kept challenges stay and the rest are replaced.

---

## Page 1: Form

**Identity**

- Route: `/test-yourself/challenges`.
- Source: `webui/src/app/(authenticated)/test-yourself/challenges/page.tsx` (client-rendered screen `ChallengesPage`), with `webui/src/features/learning/challenges/components/ChallengesPage.tsx` and `components/ChallengeForm.tsx`.
- Route group: `(authenticated)` and `test-yourself` are folders. The real URL is `/test-yourself/challenges`.

**Purpose**: choose a topic and the shape of the batch, and get challenges for it.

**Layout regions**

1. Page heading and description (from the shell).
2. The header: the "Reset" button.
3. The form column: the topic field (with examples while empty), the "Tune the challenges" panel, the submit button, and the AI note.
4. The result column: the result page (page 2) once challenges come back.

**On-screen text**

- Heading: "Challenge Giver".
- Description: "Practise a skill: get a challenge sized to your level and time, write your answer, and have it checked."
- Header button: "Reset"; after one tap, "Tap again to reset".
- Topic:
  - Label "Topic or skill", placeholder "e.g. Python list comprehensions".
  - While empty, a hint: "Add a topic or skill to enable Give challenges. Try:", then three buttons: "Python list comprehensions", "SQL joins", "Git rebase". A click fills the topic.
- "Tune the challenges" (folded). Its summary shows one line, for example "Solve a problem · Beginner · 30 min · 3 challenges", with " · custom instructions" added when instructions are set. Inside:
  - Group "Challenge type": Solve a problem, Build something, Find and fix a bug, Explain it back.
  - Group "Skill level": Beginner, Intermediate, Advanced.
  - Group "Time available": 15 min, 30 min, 1 hour, 2 hours.
  - "Number of challenges", value text "N challenge" or "N challenges" (slider from 1 to 5).
  - "Instructions (optional)", placeholder "e.g. Use only the standard library".
- Submit: "Give challenges". While running: "Creating challenges…".
- Note under the button: "AI-generated. Your topic, challenge type, level, time, and instructions are sent to an AI model."
- Notices:
  - "No skill is active, so this draft and your kept challenges will not be saved. Choose a skill on Learn to save them per skill." (with a link "Choose a skill on Learn").
  - Save or load errors (red alert at the top when there is no result): "Your saved challenges could not be loaded, so nothing will be saved. Reload the page to try again." (load), or the save error text (for example "Could not save your changes. Check your connection.").
- Validation and request messages:
  - "Topic is required." and "Topic must be 200 characters or fewer." (server).
  - "Choose a challenge type, skill level and time from the form." (server, when a choice is not valid).
  - "The request did not reach the server. Check your connection and try again." (when the request fails).
  - "Instructions must be 1000 characters or fewer." (server, when instructions are too long).
  - "Choose a skill on the Learn page first. Drafts and kept challenges are saved per skill." (server, when the draft is saved with no active skill; the on-screen notice above is shown before that).

**States**

- **Empty**: the topic examples; the submit button is disabled until a topic is typed.
- **Loading**: the busy banner "Creating challenges…", and the button shows "Creating challenges…". The form stays visible.
- **Error**: a red alert under the form next to the button ("Give challenges"), with the error text. The form keeps the typed values.
- **Success**: the result page replaces the form.

**Actions**

- Topic field: types the topic. Undo: edit.
- Example topic buttons: fill the topic. Undo: edit.
- Tune choices (type, level, time) and the count slider: change the batch shape. Undo: choose again.
- "Give challenges": makes the batch. Undo: "New challenges" replaces the batch (kept challenges stay).
- "Reset": two taps when there is content; clears the form, the result and ticked challenges. Undo: none.

**Data on this page**: see `data.md`.

---

## Page 2: Result (two tabs)

**Identity**

- Same route. The result replaces the form on the same page.
- Source: `webui/src/features/learning/challenges/components/ChallengesPage.tsx` (tabs), `components/ChallengeResults.tsx` (all challenges), `components/AnswerPanel.tsx` (answer and check), `components/KeptChallenges.tsx` (Kept tab).
- Client components.

### Tab: All challenges

**Purpose**: read each challenge, answer it, check the answer, and keep the ones you want.

**Layout regions**

1. Status line: the count, kept count and passed count.
2. One card per challenge: the keep box, title and badges, the task, "Copy", the answer panel, success criteria, hints.
3. The coach note card, with "Copy".
4. "New challenges" and the notes.

**On-screen text**

- Tabs: "All challenges" and "Kept (N)".
- Status line: "N challenge" or "N challenges", then "K kept", then "P passed" (each part shown only when it has a value).
- Empty result: "No challenges returned", with "Change the topic or time, then try again.".
- Card:
  - Checkbox labelled "Keep [title]" (the title, or "challenge" when blank).
  - Title (or "Untitled challenge" in the kept list).
  - Badges: challenge type, skill level, and "About N min" when an estimate exists.
  - Button "Copy" (its confirm: "Copied [title]").
  - Answer panel: label "Your answer"; placeholder "Write your solution, code or explanation here"; hint "Your answer is saved and sent to an AI model when you check it."; button "Check my answer" (or "Check again" after a check; "Checking…" while it runs).
  - After a check: "Passed" or "Not there yet"; each criterion with a hidden "Met: " or "Not met: " and its comment; the summary; "Next step"; and "AI check of what you wrote. It does not run code, and it can be wrong.".
  - After a pass, when a higher level exists: "Passed. Ready for the next step up?" and the button "New batch at Intermediate" (or "Advanced"); while it runs, "Creating challenges…".
  - "Success criteria" (folded), summary "N checks to confirm you are done".
  - "Hints" (folded), summary "Open only when you are stuck".
- Coach note card: heading "Coach note", the note text, and "Copy" (confirm: "Copied coach note").
- "New challenges" (button). While running: "Creating challenges…".
- Notes: "Ticked and answered challenges stay. The rest are replaced." (when something is kept) or "Tick a challenge to keep it before asking for new ones." (when nothing is kept); and "AI-generated. Check each challenge before you rely on it.".
- Answer check errors (red, under the answer box): "Write your answer first.", "Keep your answer under 6000 characters.", "This challenge has no task to check against.", "That answer could not be checked.", or the error returned by the server.

**States**

- **Challenge not yet answered**: answer box empty; "Check my answer" disabled.
- **Answered, not checked**: "Check my answer" enabled; the challenge is kept.
- **Checked, passed**: "Passed", the done mark on the Kept tab, and the step-up offer.
- **Checked, not passed**: "Not there yet", the missing criteria, and "Check again".
- **Checking**: "Checking…" with "Checking your answer" announced.
- **Batch running**: "Creating challenges…" on the button; the busy banner.

**Actions**

- "Keep" checkbox: keeps or unkeeps a challenge. Undo: tick again. An answered challenge is kept automatically, so it is kept even if it was not ticked.
- "Check my answer" or "Check again": checks the answer. A pass marks done. Undo: check again.
- "New batch at [level]": makes a batch at the next level, and shows that level in the form. Undo: none; kept challenges stay.
- "New challenges": makes a batch at the form's settings. Undo: none for unkept challenges.
- "Copy": copies a challenge (title, task and criteria) or the coach note.

### Tab: Kept (N)

**Purpose**: track the kept challenges to done, with time spent, and export them.

**Layout regions**

1. Status line and the export buttons.
2. A numbered list of kept challenges, one card each.

**On-screen text**

- Empty: "Nothing kept yet", "Tick a challenge on the All challenges tab, for example “Build a list filter”, and it appears here.".
- Status line (live): "N of M done" and, when time is recorded, " · X min spent".
- Group "Kept challenge actions" with "Copy Markdown" (confirm: "Copied kept challenges") and "Download .md" (file name is the topic turned into a lowercase slug, then `-kept.md`; "challenges-kept.md" when the topic gives no slug).
- Each item:
  - Number and title (heading).
  - Button "Remove" (hidden on phones as text; labelled "Remove [title] from kept").
  - Badge "About N min" when an estimate exists.
  - Task text.
  - "Last answer check: passed" or "Last answer check: not there yet" when checked.
  - Checkbox "Done" (with a tick when done).
  - Field "Time spent (minutes, optional)", placeholder "e.g. 25". Range 0 to 1440 minutes.

**States**

- **No kept challenge**: the empty message.
- **Some done**: the status line counts them.

**Actions**

- "Done" checkbox: marks done or not. Undo: untick.
- Time spent field: records minutes. Undo: edit or clear.
- "Remove": removes the challenge from kept (unticks it). Undo: tick it again on the All challenges tab.
- "Copy Markdown" and "Download .md": export the kept list with its topic, type, level and progress. No data change.

**Data on this page**: see `data.md`.
