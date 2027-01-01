# Flow: shared gym exercise engine

The pages run in this order for a typical visit. The exercise screen is the same page for every exercise type, so it has one page spec. Its exercise types are listed under it.

## Order of pages

1. **Today** (`/gym`). The person sees one pick for today, a week strip, and a list of the four areas.
   - Press **Start** on the pick → the pick's page. Most picks are exercise screens (step 2); some open another area's page, such as a drill or the maths page.
   - Press **Show another** → the next pick in the ranked list (stays on step 1).
   - Choose an area card (Create, Studio, Think or Feel) → go to that area's page. These pages are outside this folder.
   - Press **My progress** → go to step 4.
   - Press **See my work** (shown only with at least one saved attempt) → go to step 3.
   - Press **Open session** → `/think/session` (outside this folder).
2. **Exercise screen** (`/gym/x/<id>`). The person reads the task, types an attempt, and saves it or asks for AI feedback. Past attempts for the same exercise are on the side.
   - Unknown `id` → the not-found page; the flow stops.
   - Press **← <label>** → back to the exercise's area or studio page.
   - Press **Another task** → next starter task (stays on step 2).
   - Press **New AI task** → one new task from the AI (stays on step 2).
   - Press **Save only** → attempt saved, no AI (stays on step 2, with "Saved." shown).
   - Press **Get AI feedback** → attempt saved with feedback (stays on step 2).
3. **My work** (`/gym/work`). Every saved attempt, filtered by area, with a link back to its exercise.
   - Press **Practise this again** → the exercise screen (step 2).
   - Press **Delete all my work…** → a dialog. Typing `DELETE` and pressing **Delete everything** clears attempts and other areas' records (see [data.md](data.md)).
4. **My progress** (`/gym/progress`). Four-week comparison of session results from other areas.
   - Press **Do today’s exercise** → Today (step 1).
   - Press **Delete progress history** twice → clears session results.

Branches:

- Today with no saved attempts and no practice: the status line reads "New here? Just press Start. You cannot get it wrong." and "See my work" is hidden.
- Today when saved attempts cannot be read: the pick still shows, and an alert explains that it ignores saved work.
- Exercise screen with a photo-only exercise (`input` is `photo`): the attempt text box is hidden.
- Exercise screen with a text-only exercise: the photo input is hidden.

---

## Page 1: Today

**Identity**
- Route: `/gym`.
- Source: `webui/src/app/(authenticated)/gym/page.tsx`.
- Route group folder: `(authenticated)`, removed from the URL.
- Server page. It reads data on the server and passes it to client components (`TodayPick`, `GoalFinder`, `WeekStrip`).
- Page title: "Today | Mind Gym".

**Purpose**
Give the person one short session to do today, and show how the week is going.

**Layout regions**
1. Heading and one-line intro.
2. Main column: today's pick, the practice status line, the week strip, and the "My progress" and "See my work" links.
3. Side column: the goals form (`GoalFinder`).
4. Full-width row: "Daily brain session".
5. Full-width grid: "Or choose an area" with four cards.

**On-screen text**

Region 1 (source: `gym/page.tsx`)
- "Today"
- "One short session to train your mind."

Region 2 (source: `gym/page.tsx`)
- Alert when attempts cannot be read: "Your saved work could not be loaded, so this pick ignores it."
- Status when nothing is practised yet: "New here? Just press Start. You cannot get it wrong."
- Status otherwise: "You practised on {days} day" + "s" when the count is not 1, + " this week."
- Links: "My progress", "See my work".

Region 2, the pick (source: `webui/src/features/gym/journey/components/TodayPick.tsx`)
- With no ranked picks: heading "No exercises yet"; text "They are still being added. Look at the four areas below."
- When the person has practised today: "You practised today. Here is one more, only if you want it."
- Otherwise: "Do this one thing today:"
- Buttons: "Start", "Show another".

Region 2, week strip (source: `webui/src/features/gym/journey/components/WeekStrip.tsx`)
- The list is labelled "This week".

Region 3, goals form (source: `webui/src/features/gym/journey/components/GoalFinder.tsx`)
- Closed summary: "Picked for: {list}" when something is chosen; otherwise "Optional. Tell us what you want to grow, your field and your time, and the pick will fit you."
- Button: "Change" when something is chosen, otherwise "Choose my goals".
- Form heading "Make it fit you"; text "Optional. Tap what suits you. You can change it later."
- Question headings: "What do you want to grow?", "Which field?", "How much time?".
- Time choices read "{value} min".
- Field text box: label "Or type your own field", placeholder "Or type your own, e.g. pottery".
- Buttons: "Save", "Cancel" (when a profile exists) or "Skip" (when none).
- Error: "Could not save. Your choices are still here, so try again."
- Pending label on save: "Saving…".

Region 4 (source: `gym/page.tsx`)
- Heading "Daily brain session". Text "Review, memory and thinking. About 15 minutes, when you have the time." Button "Open session".

Region 5 (source: `gym/page.tsx`)
- Heading "Or choose an area".
- Cards: "Create" ("Get better at having ideas and making things."), "Studio" ("Practise a craft: art, music, writing or any field."), "Think" ("Train logic, patterns, focus and judgement."), "Feel" ("Understand feelings and handle people well."). Each card shows the title and the tagline from `webui/src/features/gym/catalog.ts`.

**States**
- Empty: no attempts → status "New here? Just press Start. You cannot get it wrong." The pick still appears.
- Loading: the page is a server page, so it renders once its data is read. There is no separate loading text.
- Error, attempts: alert "Your saved work could not be loaded, so this pick ignores it." The rest of the page shows. The attempt list is treated as unknown, not as empty.
- Error, goals: alert "Your goals could not be loaded. Reload to try again." The goal form is replaced by this alert.
- Success: the pick and the status line are shown, with the next links.

**Actions**
- Start → the exercise page for the pick. Nothing is saved.
- Show another → the next pick in the ranking. Nothing is saved.
- Save (goals form) → saves the goals, field and minutes to the goals profile. Nothing else changes. Undo: press Change and set them again.
- Cancel or Skip (goals form) → closes the form. Nothing is saved.
- Open session, area cards, My progress, See my work → navigation only.

**Data on this page**
The attempts, the practice log, and the goals profile are read. See [data.md](data.md) for the fields.

---

## Page 2: Exercise screen

**Identity**
- Route: `/gym/x/<id>`, for example `/gym/x/think-argument`.
- Source: `webui/src/app/(authenticated)/gym/x/[id]/page.tsx`, with the screen in `webui/src/features/gym/components/ExerciseRunner.tsx` (client component).
- Route group folder: `(authenticated)`, removed from the URL.
- Server page that finds the exercise, then renders the client runner with it.
- Page title: "<exercise title> | Mind Gym".

**Purpose**
Run one practice exercise: show the task, take the person's attempt, optionally get AI feedback, and keep the history.

**Layout regions**
1. Back link: "← {back label}". The label is the studio name for studio exercises, or the area name otherwise.
2. Heading: the exercise title, and the blurb followed by "About {minutes} minutes."
3. Main column:
   - "Your field" box (only for exercises that use a field).
   - "What feels stuck? (optional)" box (only for exercises that ask it).
   - "Your task" card with the task and two buttons.
   - Cooking safety block (only for the cooking exercise).
   - "Focus from your last feedback" note (only when the last feedback for this task has a next step).
   - Attempt text box (for text and either-input exercises).
   - "Attempt from an earlier task" note (only when typed text was written for a different task).
   - Photo input (for photo and either-input exercises).
   - Privacy line, then "Save only" and "Get AI feedback".
   - Status line, error alert, safety note (only when typed text matches a danger pattern).
   - Feedback card (after feedback is returned).
4. Side column: "Past attempts" (`AttemptHistory`).

**On-screen text**

Region 1 (source: `ExerciseRunner.tsx`)
- "← {back label}"

Region 2 (source: `ExerciseRunner.tsx`)
- Heading: the exercise title.
- Text: "{blurb} About {minutes} minutes."

Region 3, field and stuck boxes (source: `ExerciseRunner.tsx`)
- "Your field", placeholder "e.g. guitar, pottery, teaching".
- "What feels stuck? (optional)", placeholder "For example: I know the story but not the ending.", help text "“New AI task” reads this to pick a task that fits. It is not sent until you tap that button."

Region 3, task card (source: `ExerciseRunner.tsx`)
- Card label (for screen readers) "Your task".
- Buttons: "Another task", "New AI task".

Region 3, cooking (source: `ExerciseRunner.tsx`; only for the cooking exercise)
- "The AI cannot taste your food, and cannot tell from words or a photo whether it is cooked through or safe to eat."
- Button: "Find a recipe" (goes to `/personal/recipe-finder`).

Region 3, focus note (source: `ExerciseRunner.tsx`)
- Label "Focus from your last feedback".
- Heading "Last time on this task, try:" then the saved next step.

Region 3, attempt box (source: `ExerciseRunner.tsx`)
- "Your attempt", placeholder = the exercise's own placeholder (listed with each exercise in [README.md](README.md) and in its source file).

Region 3, earlier-task note (source: `ExerciseRunner.tsx`)
- Label "Attempt from an earlier task".
- Text "This attempt was written for the previous task. Send it only if it fits this one."
- Buttons: "Keep it", then "Clear attempt" (first press) or "Tap again to clear" (armed).

Region 3, photo (source: `ExerciseRunner.tsx`)
- "Photo of your work", with "(optional)" when the exercise accepts either input.
- Help text "The photo is sent to the AI for feedback and is not saved."

Region 3, privacy line and buttons (source: `ExerciseRunner.tsx`)
- For private exercises: "This can be personal. “Save only” keeps it in your account. “Get AI feedback” also sends it to your AI model."
- For other exercises: "“Get AI feedback” sends your task, field and attempt to your AI model."
- Buttons: "Save only", "Get AI feedback". The primary style moves to "Save only" for private exercises and to "Get AI feedback" for the others.

Region 3, status line (source: `ExerciseRunner.tsx`)
- While working: "Reading your attempt…" (AI feedback), "Saving…" (save only), "Writing a new task…" (new AI task), "Deleting…" (delete).
- After a save that matches: "Saved."

Region 3, alerts (source: `ExerciseRunner.tsx`)
- Any failure the screen catches: "Something went wrong. Your text is kept. Try again."
- Server messages shown as they come back: "Write something first.", "Your answer is too long.", "Add your attempt first.", "Unknown exercise.", "Request failed.", and "The AI request failed. Check your model in Settings > AI, then try again." (source: `webui/src/features/gym/actions.ts` and `webui/src/features/ai/lib/structured.ts`).
- Photo checks: a message from `webui/src/features/practice/visual-feedback/lib/image-check.ts`. The exact text was not read.

Region 3, safety note (source: `webui/src/features/gym/feel/components/SafetyNote.tsx`; shown when the typed text matches a danger pattern)
- "You matter, and you don't have to handle this alone." (written as `don&apos;t` in the source; it renders as an apostrophe)
- "If you or someone else may be in danger, call your local emergency number now, or contact a person you trust. These lines are there to talk:" then a list of help lines.

Region 3, feedback card (source: `ExerciseRunner.tsx`)
- Card label "Feedback". Heading "AI feedback", with "can be wrong" beside it.
- Four labelled parts, each shown only when it has text: "What worked", "Improve", "Try next", "Example".
- Button "Try again" (moves focus to the attempt box). Text "Edit your attempt above and send it again to retry."

Region 4, past attempts (source: `webui/src/features/gym/components/AttemptHistory.tsx`)
- Label and heading "Past attempts".
- With none: "Nothing saved yet. Your first attempt will appear here." and an example card "What feedback looks like" / "An example, not your work." with three labelled lines: "What worked" ("The first line states the main idea clearly."), "Improve" ("The last line repeats the point. Cut it."), "Try next" ("Write one more version in half the words.").
- With some: "{saved} saved · {with feedback} with AI feedback".
- Each item summary: the day, a dot, and the first 40 characters of the attempt.
- Each item opened shows the task, the attempt, and the feedback.
- Delete button: "Delete", then "Tap again to delete {day}" when armed.

**States**
- Empty (no attempts for this exercise): the task, the attempt box, and the past-attempts example are shown. The example feedback is labelled as an example.
- Loading history: the history list is filled after the list request returns. No loading text is shown for it.
- Loading an action: the status line shows the busy label and the buttons are disabled.
- Error: a role "alert" line below the buttons. The typed attempt is kept in the box.
- Success: "Saved." appears in the status line. The feedback card appears after AI feedback. The next actions are "Try again", "Another task", "New AI task", "Save only" and "Get AI feedback".

**Actions**
- **Another task**: replaces the task with the next starter in the list. Typed text is kept. If the typed text was written for the old task, the "Attempt from an earlier task" note is shown. Nothing is saved.
- **New AI task**: asks the AI for a new task and replaces the current one. Sends the field, the stuck text (if any) and the previous task. Nothing is saved. Undo: press "Another task" or "New AI task" again.
- **Save only**: saves the attempt. Nothing is sent to the AI. Undo: delete the item from Past attempts.
- **Get AI feedback**: sends the task, field, attempt and photo (if any) to the AI, then saves the attempt with feedback. Undo: delete the item from Past attempts.
- **Clear attempt**: two taps. The first tap shows "Tap again to clear". The second tap empties the typed attempt. It does not delete saved attempts.
- **Keep it**: removes the "Attempt from an earlier task" note and keeps the typed text.
- **Delete** (in Past attempts): two taps, with the day named in the second. Removes the attempt and its activity entry.
- **Try again**: focuses the attempt box. Nothing is saved.

**Data on this page**
- Typed text, the field, and the stuck text are kept in the browser's local storage (keys listed in [data.md](data.md)).
- Saved attempts are read and written on the server. See [data.md](data.md).

### Exercise types on this page

Each type is one set of exercises that use this screen. The route pattern, the one-line purpose, and the source file are listed in [README.md](README.md). Below is only what is different for each type.

**Think Drills (2)**: routes `/gym/x/think-argument` and `/gym/x/think-problem-lab`. Both are text-only, with no field. Source: `webui/src/features/gym/think/exercises.ts`. Each has a list of starter tasks that include the text "What is weak here, and what would make it stronger?" (Argument Checker) and the words "Or use a real problem of your own." (Problem Solving Lab). These come from the source file.

**Create exercises (4)**: routes `/gym/x/create-challenge`, `/gym/x/create-reinvent`, `/gym/x/create-unblock` and `/gym/x/create-journal`. Source: `webui/src/features/gym/create/exercises.ts`.
- Creative Challenge and Reinvent It use the "Your field" box.
- Creative Unblock uses the "Your field" box and the "What feels stuck?" box.
- Inspiration Journal is private, and its input accepts text or a photo.

**Studio exercises (32 own)**: routes `/gym/x/studio-<studio>-<tool>`, with the names in [README.md](README.md). Source: `webui/src/features/gym/studio/exercises.ts`, list `OWN`.
- Studios with a photo input accept text or a photo. Their photo label reads "Photo of your work (optional)".
- The "Cooking" exercise (`studio-making-cooking`) shows the cooking safety block.
- The "Home care" exercise (`studio-making-home`) instructs the AI not to give how-to for gas, mains electricity, structural damage or major leaks, and to say to call a professional. This is in the coaching text in the source file.
- The "Practice feedback" exercise (`studio-music-practice`) says in its description that no audio is sent.

**Studio common tools (50)**: routes `/gym/x/studio-<studio>-<learn|drill|master|project|feedback>` for the ten studio slugs. Source: `webui/src/features/gym/studio/exercises.ts`, from `COMMON_TOOLS`.
- Their titles end with the studio name, except for the "any" studio ("Any other field"), which uses the plain tool title and the "Your field" box.
- The music studios' blurbs end with "No audio is sent: the AI only reads your words."

**Feel exercises (12)**: routes `/gym/x/feel-*`, with names in [README.md](README.md). Source: `webui/src/features/gym/feel/exercises.ts`.
- All twelve are private, so the screen says "This can be personal." and makes "Save only" the primary button.
- The AI instructions say: "This is practice, not therapy." and that if the text suggests danger, the AI should kindly ask the person to contact local emergency services or a trusted person now.

---

## Page 3: My work

**Identity**
- Route: `/gym/work`.
- Source: `webui/src/app/(authenticated)/gym/work/page.tsx`, with the list in `webui/src/features/gym/journey/components/Portfolio.tsx` (client component).
- Route group folder `(authenticated)`, removed from the URL.
- Server page. It reads attempts and the practice log, then hands them to the list.
- Page title: "My work | Mind Gym".

**Purpose**
Show every saved attempt, by area, with its feedback, and let the person delete it.

**Layout regions**
1. Heading, intro and a link to emotion check-ins.
2. Progress summary (`ProgressSummary`).
3. Area filter buttons.
4. List of saved attempts, with expandable items.
5. "Delete all my work…" button, which opens a dialog.

**On-screen text**

Region 1 (source: `gym/work/page.tsx`)
- "My work"
- "Everything you saved, and how it has changed."
- "Emotion check-ins are kept separately." and the link "See your check-ins".

Region 2 (source: `webui/src/features/gym/journey/components/ProgressSummary.tsx`)
- Heading "Progress". Counts labelled "Saved attempts".
- Sub-heading "Before and after". Text "Do the same exercise twice to compare your first and latest attempt here." Sides labelled "First" and "Latest".

Region 3 (source: `Portfolio.tsx`)
- Buttons: "All", then each area's title from `APP_INFO` (Create, Studio, Think, Feel). The active one is marked as pressed.
- When an area has nothing: "Nothing saved in {area} yet." with a link "Open {area}".

Region 4 (source: `Portfolio.tsx`)
- Heading "Saved attempts".
- With none: heading "Nothing saved yet" and the link "Try today’s exercise" (to `/gym`).
- Each item shows "Task", "Your attempt", and "AI feedback (can be wrong)" when there is feedback.
- Link "Practise this again" → `/gym/x/<id>`.
- Delete button: "Delete", then "Tap again to delete “{title}”, {day}" when armed.
- Status after a delete: "Deleted “{title}” from {day}."

Region 5 (source: `Portfolio.tsx`)
- Button "Delete all my work…".
- Dialog title "Delete all {count} saved attempts?"
- Dialog text: "This removes every attempt and its feedback in Create, Studio, Think and Feel, your emotion check-ins, calm notes and ratings, and your Think trainer progress. It cannot be undone. The download does not include check-ins or trainer progress."
- Field label "Type DELETE to confirm".
- Buttons "Keep my work" (cancel) and "Delete everything" (changes to "Deleting…" while working). "Delete everything" is disabled until the typed text is DELETE, ignoring case and spaces.

**States**
- Empty: "Nothing saved yet" with "Try today’s exercise".
- Loading: no separate text; the server page renders once data is read.
- Error: alert "Your saved work could not be loaded. It has not been deleted. Reload to try again." (source: `gym/work/page.tsx`). The list is not shown.
- Error from the delete-all action: the dialog shows the returned error message.
- Success: the item list updates and the status line confirms the delete.

**Actions**
- Area filter buttons: show only that area's attempts. Nothing is saved.
- Practise this again → the exercise screen.
- Delete (two taps) → removes one attempt and its activity entry. Cannot be undone.
- Delete all my work… (dialog, type DELETE) → the action removes every attempt, every emotion check-in, and the Feel records kept with them (moments, notes and bounces). It also clears the Think trainer record (`gym.think`, through `clearProgress` in `webui/src/features/gym/think/lib/store.ts`) and removes the matching activity entries. It does not clear session results (`gym.results`). Cannot be undone. See [data.md](data.md).

**Data on this page**
Attempts (read and deleted). The practice log (read for the day counts). See [data.md](data.md).

---

## Page 4: My progress

**Identity**
- Route: `/gym/progress`.
- Source: `webui/src/app/(authenticated)/gym/progress/page.tsx`, with the delete button in `webui/src/features/gym/progress/components/ConfirmButton.tsx`.
- Route group folder `(authenticated)`, removed from the URL.
- Server page.
- Page title: "My progress | Mind Gym".

**Purpose**
Compare the last four weeks with the four weeks before, for each area of practice that records session results. It counts practice, not ability.

**Layout regions**
1. Heading and an explanation.
2. Either the empty state, or a grid of cards, one per activity, each with two periods and an expandable list of the latest sessions.
3. Footer row: "Do today’s exercise" and "Delete progress history".

**On-screen text**

Region 1 (source: `progress/page.tsx`)
- "My progress"
- "The last 4 weeks beside the 4 before. These are practice counts, not a score of you. Harder levels can lower the share right."

Region 2, empty (source: `progress/page.tsx`)
- Heading "Nothing to compare yet".
- Text "Finish one drill, for example the Daily Mix: 6 of 8 right. It then shows here as a bar, with its date, and it is compared with the 4 weeks before."
- Button "Open the Daily Mix" (to `/think/daily`).

Region 2, cards (source: `progress/page.tsx`)
- Area names: "Thinking drills", "Maths", "Memory", "Ideas", "Focus".
- Period labels: "Last 4 weeks", "4 weeks before". A period with no sessions reads "no sessions".
- Expandable "Latest sessions". Each line shows a date and then "{correct} of {total} right" for most areas, "{correct} ideas" with ", {total} kinds" for Ideas, or "{correct} minutes, {total} distractions" for Focus.

Region 3 (source: `progress/page.tsx`)
- Button "Do today’s exercise" (to `/gym`).
- Button "Delete progress history". Armed text "Tap again to delete all progress history". Failure text "That did not work. Try again." (source: `ConfirmButton.tsx`).

**States**
- Empty: the empty-state card above.
- Loading: no separate text.
- Error: this page has no error text of its own. Its read of session results is not wrapped in a catch, so a failed read is not shown here. What the app shows instead was not traced.
- Success: cards and the footer row.

**Actions**
- Do today’s exercise → Today.
- Delete progress history (two taps) → clears every session result. Does not delete attempts or the activity log. Cannot be undone.

**Data on this page**
Session results only (see [data.md](data.md)). Exercise attempts from this engine are not shown here; see Open questions in [README.md](README.md).

---

## Index of flow files

- [README.md](README.md): the page list, the exercise list and the open questions.
- [architecture.md](architecture.md): the parts and the request path.
- [design.md](design.md): layout and interaction rules.
- [data.md](data.md): stored records.
- [requirements.md](requirements.md): requirements.
