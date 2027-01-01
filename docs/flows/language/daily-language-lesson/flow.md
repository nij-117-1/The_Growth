# Daily Language Lesson: flow

Steps use the words on screen. Quotes are copied from the cited files.

## Order of pages and steps

1. Open `/linguistic/today`. The page shows the pair bar, then the session card.
2. **Start**: "Start today's session" begins a session with the next place. If saved words are due, the first step is Review; otherwise the session starts at Learn.
3. **Review** (step 1 of 3): saved words that are due, up to ten, shown one at a time in the review round. After the last word, the session moves on to Learn.
   - Branch: no words due → "Nothing left to review. Continue" (or the skipped station if nothing was due at the start).
   - Branch: "Stop for now" → moves on to Learn.
4. **Learn** (step 2 of 3): "Show me the phrases" fetches three to five phrases for the place. Each phrase has "Listen" and "Save word" buttons. Below the phrases, "Say it back" records a phrase in the browser and plays it back.
   - Branch: "Skip this step" → moves on to Use.
   - Branch: an error → retry.
5. **Use** (step 3 of 3): "Start the scene", then three answers. After each answer, the result shows "That works." or "A better way to say it:".
   - Branch: "Skip this step" → moves on to the end.
   - Branch: after the third answer, "Finish session".
6. **Session done**: the summary, "What will come back", and two links. "Start another session" returns to the start card.
   - The practice is recorded when the session reaches done, only if something was learned or a scene answered.

## Page 1: Today's Session (`/linguistic/today`)

### Identity

- Route: `/linguistic/today`.
- Source: `webui/src/app/(authenticated)/linguistic/today/page.tsx` (server component).
- Client parts: `webui/src/features/linguistic/today/components/TodaySession.tsx` and the step components in the same folder.
- Route group `(authenticated)` is not in the URL.

### Purpose

Run one short daily session: review, learn, use, and record the practice.

### Layout regions

1. Pair bar (`ToolLanguagePair`): shows the pair in use, or asks for one.
2. Page header: icon, title, and description.
3. Session card: the three-station track, the start text, and the places covered bar (start state) or the step heading (in session).
4. Step area: the review round, the lesson, the scene, or the wrap-up.
5. Footer actions: "Skip this step" (learn and use only) and "Start another session" (done only).

### On-screen text

**Header (`page.tsx`)**

- "Today's Session"
- "Review, learn one new thing and use it, in about ten minutes."
- Browser title: "Today's Session | Linguistic".

**Pair bar without a pair (`ToolLanguagePair.tsx`)**

- "Choose a language pair before using this tool."
- "Choose a pair"

**Start state (`TodaySession.tsx`)**

- Track label: "Today's three steps".
- Station "Review", status "First". Detail when words are due: "{n} saved word(s) is/are due. Check it/them in a quick round." Detail when none: "Nothing is due today, so this step is skipped."
- Station "Learn", status "Then". Detail: "{place title}: {place can-do}."
- Station "Use", status "Last". Detail: "A short scene: answer three times and see a correction each time."
- "About ten minutes. You can skip any step."
- "Start today's session"
- "Places covered: {covered} of {total}"
- Privacy note: "Your language pair, level, goal and recent mistakes are sent to the AI model, and so are your scene answers. Its lines are labelled as AI-generated. Session progress stays in this browser; finished practice is saved to your account."

**In-session headings (`TodaySession.tsx`)**

- Track label: "Session steps". Station statuses: "Now", "Done", "Skipped", "Next".
- Status line: "Step {n} of 3 · {place title}" or, when done, the place title alone.
- Headings: "Review your words", "Learn one new thing", "Use it", "Session done".

**Review step (`ReviewRound.tsx`, shared with My Words)**

- "Word {n} of {total}", "From {source label}", "What does this mean?" or "How do you say this in {language}?", "Say it in your head or aloud, then show the answer.", "Show answer", "Did you know it? Your answer sets when this word comes back.", "Not yet", "I knew it", "Saving your answer…", "Stop for now".
- Empty: "Nothing left to review. Continue".

**Learn step (`LearnStep.tsx`)**

- "The AI model gets your language pair, level, goal and recent mistakes to choose phrases for {place title}."
- "Show me the phrases" (start), "Choosing phrases for {place title}…" (loading), "Use them in a short scene" (next).
- "AI-generated. Listen to each one and say it aloud."
- Say-it-back block (`SayItBack.tsx`): "Say it back", "Stop", "Play a phrase above, say it, then compare by ear. This is a rough check, not an accent score. The recording stays on this device.", "Your recording" (audio label).

**Use step (`SceneStep.tsx`)**

- "Answer {SCENE_TURNS} times. What you write is sent to the AI model, which corrects it." (`SCENE_TURNS` is 3.)
- "Start the scene", "Setting the scene…"
- "Lines and corrections are AI-generated."
- "Show meaning" (for each character line).
- "Your answer {n} of 3" (status), "Reading your answer…" (while sending).
- Text area label "Your answer", placeholder "Answer in {language}. Romanized typing is fine."
- "Send", "Finish session", "Skip this step".
- Correction label: "That works." or "A better way to say it:".

**Done step (`WrapUp.tsx`)**

- Summary items: "Reviewed {n} saved word(s)", "Learned {n} phrases for: {place title}", "Answered {n} times in a scene".
- Empty summary: "You skipped every step this time."
- "What will come back"
- With corrections: "These corrections are now in My Words for review:"
- Without: "Words you saved and past corrections return when they are due for review."
- "More for {place title}", "Practise a longer conversation", "Start another session".
- Error: "Could not save today's progress." with a retry.

### States

- **Not hydrated**: "Loading your session…" (`LoadingState`).
- **Empty (start)**: the start card above, with the places covered bar.
- **Loading lesson**: "Choosing phrases for {place title}…".
- **Loading scene start**: "Setting the scene…".
- **Loading reply**: "Reading your answer…". The text area keeps the typed text.
- **Error (lesson)**: the readable message with "Try again". Defaults: "Could not reach the server. Try again."
- **Error (reply)**: the message with a retry; the learner's text is kept.
- **Success (done)**: summary, "What will come back", links, and "Start another session".

### Actions

- "Start today's session": creates the session and moves to Review (or Learn if nothing is due). No confirm.
- "Show me the phrases": calls the lesson action. Undo: none; a new lesson is saved only once.
- "Use them in a short scene": moves to Use.
- "Start the scene": calls the opening action.
- "Send": calls the reply action with the learner's text (up to 300 characters). Disabled while empty or sending.
- "Finish session": moves to done.
- "Skip this step": moves to the next step. Nothing is undone.
- "Start another session": clears the saved session. No confirm; progress already recorded stays.
- "Show answer", "I knew it", "Not yet": review round (see `../my-words/flow.md`).
- "Listen" on a phrase: reads the phrase aloud.

### Data on this page

See `data.md`: the browser session, the saved lesson, mistakes, My Words entries, practice records and the activity log.
