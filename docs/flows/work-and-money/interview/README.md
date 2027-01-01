# Interview

## Summary

Interview is the app at `/work/interview`, titled "Interview Simulator" in the page. It is a mock job interview. The person sets up a role, and the app asks one question at a time, scores each answer out of 10, shows a stronger answer to compare, and ends with a report of what to work on. Questions and feedback come from the AI model set up for the signed-in account. Sessions can be named and kept; candidate profiles keep the scores from one interview to the next. Each finished interview is also recorded in the activity log.

Terms used in this doc:

- **Session**: one interview from setup to report. Sessions are named and kept in the account's server sessions for this tool, or on this device when the server cannot be reached.
- **Question**: one planned interview question, with its topic, type (Technical, Behavioral, System design, Coding, HR, Leadership, Domain) and difficulty (easy, medium, hard, expert).
- **Review**: the score and feedback for one answer: strengths, things to fix, the stronger answer, and four sub-scores (technical accuracy, completeness, clarity, depth).
- **Profile**: a saved candidate (name, experience, skills). One account can keep up to 50. Each profile holds up to 20 finished interviews.
- **Trend**: improving, stable or declining, shown only after 6 answers. Before that the report says "not enough data yet".
- **Weak area**: a topic with an average below 5. **Strong area**: an average of 7 or more.

## Where it is reached

- Navigation board: Work and money category, "Practise" group, as "Interview" (`webui/src/features/navigation/lib/app-categories.ts`, line 122). The catalogue calls it "Interview".
- URLs:
  - `/work/interview`: the only page of this app. It can also open with `?application={id}` (see below).
- Redirects from old addresses: `/practice/interview/...` goes to `/work/interview/...` (permanent, `webui/next.config.ts`, line 116). The catalogue legacy map lists `/practice/interview` as well (`app-categories.ts`, around line 273).
- Linked from: the job board's "Mock interview" practise link and the "Start a mock interview" Next step (see [Job board](../job-board/README.md)). Each application with notes on the job board links here as `/work/interview?application={id}`.
- Linked from the Interview setup: "Use my CV" reads the CV (see [CV Builder](../cv-builder/README.md)).

## Sub-apps, tabs, and modes

This app opens on a session list (picker mode). Inside a chosen session it has these parts. None is a separate app.

- **Session list**: named sessions for this tool, with "New session". Shown first. Reached at `/work/interview`.
- **Setup**: the job and the candidate's background, with "More options" folded. Button "Start interview" (or "Start a new interview" when a session is running).
- **Candidate profiles** (folded panel above the setup): create, edit, pick, delete profiles and see each profile's past interviews.
- **Session**: question and answer stage, then review stage for each question. The header shows the question count, time left, the average score and the progress chips.
- **Report**: scores, weak areas, "Practise my weak areas", every question with the answer and the stronger answer, saving to the profile, and "New interview".
- **Job seed** (when opened from an application with notes): "Use these notes" fills the job title and company and passes the notes as a focus for the questions.

## Access

- Every page and action calls `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`). A signed-out visitor is sent to `/login`.
- The AI call uses the signed-in account's own AI settings (`getLlmForCurrentUser`). Without settings the person sees a message that AI is not set up.
- AI calls are rate-limited per user per minute.
- Sessions and profiles belong to the signed-in account only. Profile changes check the owner on every write.
- The tool is not split by master subject. Its sessions are shared across subjects.

## Exits and outcomes

- "See my report" after the last question; "End interview" (two taps) ends early with a report, or closes if nothing was answered.
- "Save to my history" (on a report with no profile) creates a profile from the candidate's details.
- "Practise my weak areas" starts a new interview for the same candidate, with the weak topics as a focus.
- "Copy" and "Download" on the report give the report as text (file name `interview-report`).
- "Mock interview from these notes" from the job board brings the person here with the application's notes.
- A finished interview on a profile is recorded in the activity log as "Mock interview".
- Links out: none from the report. The report's footnote asks for a real person's view, without a link.

## Open questions

- The page's internal description and the catalogue differ slightly. The page says "answer one question at a time, see your score and a stronger answer, then work on your weak spots." The catalogue says "one question at a time, a score with a stronger answer, and a report of what to work on."
- The application link (`?application=`) sets a seed that is used only after a session is chosen. Read from `webui/src/app/(authenticated)/work/interview/page.tsx` and `webui/src/features/sessions/components/tool-sessions.tsx` (picker mode); not run.
- The session hook's header comment says the session lives in the browser's saved storage. In a session scope, the storage is the chosen server session, and the browser only keeps a copy when the server cannot be reached. The code (`webui/src/features/learning/explainer/hooks/usePersistedState.ts`) is the reference.
- The AI model's instructions are in `webui/src/features/practice/interview/lib/prompts.ts`. What the model is told is not tested here.
- Layout at phone widths was not run.

## Index

- [Architecture](architecture.md): parts, the loop between browser and server, connections, AI calls.
- [Flow](flow.md): the session list, setup, question, review, report, and the page specification.
- [Design](design.md): layout, patterns, colour roles, interaction rules, exceptions.
- [Data](data.md): saved profiles, sessions, the activity entry, and the fields of each.
- [Requirements](requirements.md): numbered requirements with status and acceptance checks.
- Shared architecture: [webui architecture](../../../webui/architecture.md).
