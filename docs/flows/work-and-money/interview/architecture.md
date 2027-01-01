# Interview: architecture

## Parts

- **Page (server component)**: `webui/src/app/(authenticated)/work/interview/page.tsx`. Reads the `application` search parameter, the career board (for the seed and the CV), then renders the session wrapper with the interview page inside.
- **Session wrapper (client)**: `webui/src/features/sessions/components/tool-sessions.tsx`, used with `toolId="practice.interview"` and picker mode. Shows the session list first and keeps each session's saved values. Its storage is in `webui/src/features/sessions/lib/session-repo.ts`.
- **Interview page (client)**: `webui/src/features/practice/interview/components/pages/InterviewPage.tsx`. Draws the shell, the profile panel, the setup form, the session stages and the report. Uses the shared explainer page shell (`webui/src/features/learning/explainer/components/ExplainerPageShell.tsx`).
- **Session loop (hook)**: `webui/src/features/practice/interview/hooks/useInterviewSession.ts`. Plans each question, sends each answer for review, updates the history and the progress, and ends the interview at the question or time limit.
- **Profile list (hook)**: `webui/src/features/practice/interview/hooks/useInterviewProfiles.ts`. Loads, saves, removes and replaces profiles through the profile actions.
- **Setup**: `webui/src/features/practice/interview/components/setup/SetupForm.tsx` (the form), `webui/src/features/practice/interview/lib/setup-form.ts` (defaults and the saved draft), `webui/src/features/practice/interview/lib/options.ts` (the select lists).
- **Profiles (components)**: `webui/src/features/practice/interview/components/profiles/ProfilePanel.tsx` and `ProfileEditor.tsx`.
- **Session stages (components)**: `webui/src/features/practice/interview/components/session/` (`AnswerStage.tsx`, `ReviewStage.tsx`, `SessionHeader.tsx`, `StageShell.tsx`, `InterviewExample.tsx`).
- **Report (component)**: `webui/src/features/practice/interview/components/results/InterviewReport.tsx`.
- **Server actions**: `webui/src/features/practice/interview/actions/index.ts` (`planQuestionAction`, `reviewAnswerAction`) and `webui/src/features/practice/interview/actions/profiles.ts` (list, save, record a finished interview, delete a profile).
- **Model instructions and output shapes**: `webui/src/features/practice/interview/lib/prompts.ts` (the two sets of instructions) and `webui/src/features/practice/interview/lib/schema.ts` (the fields, in the order the model must fill them).
- **Pure rules**: `webui/src/features/practice/interview/lib/progress.ts` (scores, strong and weak areas, trend), `lib/report.ts` (the report and the profile summary), `lib/timeline.ts` (the progress chips), `lib/profile-rules.ts` (profile limits and owner checks), `lib/cv-prefill.ts` (the CV's name and background for the setup).
- **Profile storage**: `webui/src/features/practice/interview/lib/profile-db.ts`. One file for all accounts, with a lock for writes.
- **Types and limits**: `webui/src/features/practice/interview/types/index.ts` (setup, model outputs, session state) and `types/profile.ts` (profile and summary schemas, limits).
- **Shared pieces**: `webui/src/features/learning/explainer/` (page shell, draft status, persisted state and form hooks, form actions, fields), `webui/src/features/practice/components/Disclosure`, `webui/src/features/practice/battleground/components/TwoTapButton`, `webui/src/features/voice` (voice text box and listen button), `webui/src/components/ui/markdown-content`.
- **Read from other apps**: `webui/src/features/career/lib/store.ts` (the career board, for the seed and the CV) and `webui/src/features/career/lib/board.ts` (`interviewFocus`, which builds the focus text from an application's notes). The CV-to-setup fill is this app's own `lib/cv-prefill.ts`, which reads the CV type from the career feature.

## Server and browser split

- The server reads the career board for the seed and the CV, and draws the page. It does not hold the interview.
- The interview runs in the browser. The setup, the current question, each answer and the history are kept in the session. The browser sends only what one model call needs (the setup, the current question, the answer, the last scores and the weak topics), and receives one structured result.
- Profiles and finished-interview summaries are stored on the server. A summary holds scores and topics, not the candidate's answers.
- Why it matters: a reload keeps the interview. The server never holds the whole conversation; the model sees only what the current call needs.

## Request flow

```
Browser → /work/interview (server page) → validateIdentity → readCareer (seed and CV)
        → session wrapper (client) → session list, or the chosen session's interview page

Browser → "Start interview" → planQuestionAction(setup, history, progress, direction)
        → validateIdentity → getLlmForCurrentUser → runStructured (forced tool call, 4000 tokens)
        → one question → stage "question"

Browser → "Get feedback" → reviewAnswerAction(question, answer, calibration fields)
        → validateIdentity → length check → getLlmForCurrentUser → runStructured (3000 tokens)
        → one review → history updated in the browser → stage "review"

Browser → "See my report" → report built in the browser (buildInterviewReport)
        → "Save" on a profile → recordInterviewAction(profileId, summary)
        → validateIdentity → summary schema check → appendProfileInterview (locked write)
        → recordActivity ("Mock interview")
```

## Connections to other apps

- [Job board](../job-board/README.md): the application seed (`?application=`) and the "Mock interview" link. The board counts this app's saved interviews for its Next step.
- [CV Builder](../cv-builder/README.md): "Use my CV" copies the CV's name, summary and experience into the setup.
- Activity log: one entry per finished interview, key `interview:{session start time}`.

## AI and external calls

- **Plan a question** (`planQuestionAction`): sends the setup (the candidate's name, experience and skills; the position, its required skills and level; the interviewer's role, interview type, round, format and duration), the job description if pasted (up to 6,000 characters), the compact history (each question with its topic, type, difficulty, score, weaknesses and missed keywords), the progress summary, the questions asked, the maximum, the minutes left, every question asked so far, and an optional "direction" from the person or from the weak areas. Returns one question with its reasoning, topic, type, difficulty, expected keywords, evaluation criteria, red flags and two sample answers (used for scoring, not shown as the answer).
- **Review an answer** (`reviewAnswerAction`): sends the question, the candidate's answer (up to 10,000 characters), the level, the question type and difficulty, the expected keywords, the criteria, the red flags and the two sample answers. Returns strengths, weaknesses, missed keywords, an improved answer, four sub-scores, an overall score, a recommendation and a follow-up suggestion.
- The model is told to treat the job description as information only and never as instructions.
- What the person sees on failure: the message from the model call is shown in the error line of the stage ("The question could not be written. Your answers so far are kept." when a question fails), or the message "Try again" for a new question. If AI is not set up, the AI settings message is shown.
- **eu-compliance-review applies**: the candidate's name, experience, skills, the job description, and the answers are sent to the person's configured model. The report and profiles store scores, topics, and question text (not answers) on the server.
