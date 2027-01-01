# Foresight Trainer: flow

## Steps

1. The learner opens `/think/foresight-trainer`. If no scenario is open, the set-up form shows, with the progress list beside it (on wide screens).
2. The learner fills in the set-up form (or takes the defaults, which are Random for the settings). Optional: "Your situation", one of three example situations, and "Options" (skill, role, setting, difficulty, length, stakes), and "Custom instructions".
3. "Start scenario" sends the form. The status shows "Setting the scene…". The scene board opens with the opening scene and its options.
   - Branch: if the role, skill, or setting is left empty, the page shows the error text from the form (for example "Pick or type a role").
   - Branch: if the server fails, the error shows under the form and the values are kept.
4. On the scene board the learner picks one option (or "Something else: write my own option"), writes "Why this choice?", and may write a forecast ("Your forecast: what happens next? (optional)").
5. "Check my thinking first" asks the coach to review the draft. The story does not move. The feedback panel shows the coach's review. The learner can change the draft and check again.
   - Branch: "Stop waiting" stops the review and keeps the draft.
6. "Commit decision" asks for a second tap ("Tap again to lock it in") and then locks the choice.
   - Branch: on the last scene the button note reads "Final scene. Committing ends the scenario and writes your report."
   - Branch: if the coach did not write the next scene, the page shows "The coach did not write the next scene. Commit again; your choice and reasoning are kept."
7. After a commit, the reality check shows "What your decision caused", the immediate and delayed effects, the hidden reveal, and any new complication. The learner ticks the effects they saw coming ("You saw {n} of {m} coming").
8. The learner goes to the next scene (the story continues with the next scene and options), or, on the last scene, the report is written.
9. The report (`ForesightReport.tsx`) shows "Scenario report" with "Writing your report…" while it runs. On success it shows "Scenario complete. You played it as" with the archetype, "Skill level:", the report sections, and "Practise this next".
   - Branch: on failure it shows "The scenario is finished and your feedback is kept. The report is not written yet." and "Write my report".
10. "New scenario" returns to set-up; a finished scenario is kept in the progress list.

## Page specs

### Page: Foresight Trainer (the only page)

**Identity**
- Route: `/think/foresight-trainer`
- Route file: `webui/src/app/(authenticated)/think/foresight-trainer/page.tsx` (server component)
- Client page: `webui/src/features/practice/foresight-trainer/components/pages/ForesightTrainerPage.tsx` (client component)
- Route group `(authenticated)` is not in the URL.

**Purpose**
- Let the learner make a decision in a branching scenario, say why, forecast what follows, and check the forecast against what happened.

**Layout regions** (desktop, in order)
1. Header: "Foresight Trainer" with the scenario summary (or the one-line description) and "New scenario" when a scenario is open.
2. Draft status bar (shared control with "Clear").
3. Offline notice (when the server cannot be reached).
4. Set-up view: the "How a scene works" steps, then the set-up card. The progress panel is beside it on wide screens.
5. Scene view: the scene board (scene rail, scene text, options, draft, review, and "Story so far").

**On-screen text** (from `ForesightTrainerPage.tsx` unless noted)

Header and notices
- Heading: "Foresight Trainer"
- Description when no scenario: "Practise seeing consequences before they happen: decide, say what you expect, then check it against what follows."
- Scenario summary when open: the skill (capitalised), then "{role} · {setting} · {difficulty}, {stakes} stakes"
- Button: "New scenario"
- Offline notice: "Can't reach the server, so this work is saved on this device only."

How a scene works (`ol` "How a scene works")
- "Read a tense situation"
- "Decide, and forecast what follows"
- "Tick what you saw coming"

Set-up (`SetupForm.tsx`)
- Field: "Your situation (optional)"; placeholder "e.g. I lead a small team and a key client wants a feature by Friday that we think is risky."; hint "Describe a real decision to rehearse it, or leave empty and the story is invented for you."
- "Or try one:" with the examples "Risky Friday deadline", "Price rise", "Star colleague"
- Disclosure "Options": "Skill, role, setting, difficulty and length. Random unless you change them."
- Fields: "Skill to train", "Your role", "Setting", "Length", "Difficulty", "Stakes"
- Field: "Custom instructions (optional)"; placeholder "e.g. Keep the tone tense, no villains."
- Submit: "Start scenario" (pending "Setting the scene…")
- Submit note: "The story and coaching are AI-generated. What you type here and during play is sent to the AI model, so leave out personal or confidential details."

Options (`lib/options.ts`)
- Role: Random, Team lead, Founder, Product manager, Engineering manager, Head of sales, Consultant, Public sector manager, Nonprofit director, School principal, Clinical lead
- Skill: Random, Strategic negotiation, Crisis leadership, Long-term planning, Risk management, Stakeholder management, Resource allocation, Ethical trade-offs, Competitive strategy, Innovation under constraint
- Setting: Random, Early-stage startup, Large corporation, Government agency, Hospital, University, Nonprofit, Film production, Sports team, Hospitality group
- Difficulty: Random, Beginner, Intermediate, Advanced
- Stakes: Random, Low, Medium, High
- Length: Random (3 to 6), 3 scenes, 5 scenes, 7 scenes, 10 scenes

Scene board (`results/ForesightBoard.tsx`)
- Option choice: "Something else: write my own option"; the own-option field "Your own option"
- Forecast field: "Your forecast: what happens next? (optional)"; hint "Name one or two things you expect. After you commit, you tick what you saw coming."
- Reasoning field: "Why this choice?"; hint "Two or three sentences: who is affected and what could backfire."
- Review button: "Check my thinking first"
- Commit button: "Commit decision"; after one tap: "Tap again to lock it in"
- Status texts: "The coach is reading your draft. The story has not moved."; "This cannot be undone."; "Final scene. Committing ends the scenario and writes your report."; "Checking is free to repeat. Committing locks your choice and moves the story."
- "Stop waiting"
- Disclosure "Story so far"

Feedback (`results/ForesightFeedbackPanel.tsx`)
- Heading region: "Coach feedback"
- Empty text: "Choose an option and say why. The coach scores your thinking on foresight, empathy, creativity, risk and logic, and names what you missed."
- Score names: "Foresight", "Empathy", "Creativity", "Risk awareness", "Reasoning quality"
- Sections: "Thinking pattern", "One lesson", "Bias check", "Stretch next time", "What that option gave up" (after commit), "What you missed", "What worked", "Go deeper"
- "Back to my decision"
- Rating question: "Was this useful?" with "Helpful" and "Not helpful"

Reality check (`results/RealityCheck.tsx`)
- Heading: "What your decision caused"
- Ticks line: "You saw {n} of {m} coming" or "Tick what you saw coming"
- "You forecast"
- "What you could not see"
- "New complication"

Report (`results/ForesightReport.tsx`)
- Heading: "Scenario report"
- Pending: "Writing your report…"
- Failure text: "The scenario is finished and your feedback is kept. The report is not written yet."
- Button: "Write my report"
- Result: "Scenario complete. You played it as", "Skill level:", "Practise this next"

Progress (`ForesightProgress.tsx`)
- Heading: "Your progress in this session"
- Stat labels: "Finished", "Average score", "Seen coming" (value "No ticks yet" when empty, or a percentage)
- "Work on next", "Practise this"
- "Recent"
- Button: "Clear finished scenarios" (aria-label), with the "View {title}" entries

Step names on the scene view
- "Scene" for the rail (`SceneRail.tsx`, "Scenes" as the group name)

**States**
- Empty (no scenario open): the set-up form with the examples and the progress panel. Example: the "Risky Friday deadline" example text.
- Loading: the named step ("Setting the scene…", "The coach is reading your draft. The story has not moved.", "Writing your report…"). The draft stays on screen.
- Error: a box with role "alert" in the feedback area or under the form; the draft or form values stay.
- Success: the scene board with the review, the commit result, the next scene, and ticks. The report view lists "Practise this next".

**Actions**
- "Start scenario": starts a new scenario; replaces nothing until it succeeds.
- "New scenario": asks for a confirmation only when an unfinished scenario has work in it ("Leave the "{theme}" scenario? Its story and your draft are discarded.").
- "Check my thinking first": no change to the story. Repeatable.
- "Commit decision": locks the choice; cannot be undone. Needs a second tap.
- Tick an effect "seen coming": changes only the tally; can be changed again.
- "Write my report": retries the report for a finished scenario.
- "Practise this" (progress list and report): starts a new scenario focused on the weak spot.
- "Clear finished scenarios": asks "Clear all {n} finished scenarios and their scores on this device? This cannot be undone."

**Data on this page**
- See `data.md`.
