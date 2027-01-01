# CV Builder: architecture

## Parts

- **Page (server component)**: `webui/src/app/(authenticated)/work/career/cv/page.tsx`. Reads the CV part, the skills marked "Can show" and the work lines, then renders the shell and the builder.
- **Shell**: `webui/src/features/career/components/CareerShell.tsx` (title, intro, tab bar). Shared with the job board.
- **Loading state**: `webui/src/app/(authenticated)/work/career/loading.tsx`. Also covers this page because it sits under the career folder.
- **Builder (client component)**: `webui/src/features/career/components/CvBuilder.tsx`. The "Before you apply" list, the form, the "Work you can show" tick list, the preview, and the copy and download buttons.
- **Save helper (client)**: `webui/src/features/career/components/useSave.ts`.
- **Server action**: `saveCvAction` in `webui/src/features/career/actions.ts`. Checks the CV against its schema, then saves it in the CV part.
- **Store**: `webui/src/features/career/lib/store.ts` (`readCareer`, `updateCareer`).
- **Work lines**: `webui/src/features/career/lib/evidence.ts` (`readEvidence`). Joins Get known entries and achieved milestones into one list of short lines.
- **Pure rules**: `webui/src/features/career/lib/board.ts` (`cvMarkdown`, the plain text) and `webui/src/features/career/lib/cv-view.ts` (`cvIsBlank`, `cvChecklist`, `cvSections`).
- **Types and limits**: `webui/src/features/career/types.ts` (`CvSchema`, `EMPTY_CV`, `Evidence`).
- **Read from other apps**: `webui/src/features/path/known/lib/store.ts` (`readKnown`, Get known entries) and `webui/src/features/path/known/types.ts` (type labels). `webui/src/features/learning/milestones/lib/store.ts` (`readMilestones`, achieved milestones) and `webui/src/features/master-subject/lib/context.ts` (active subject).

## Server and browser split

- The server reads the CV and the work lines, so the form opens with saved data.
- The builder keeps the edited copy in the browser. Nothing is saved until "Save" is pressed. Copy and download use the text in the browser; they never call the server.
- A warning is set while there are unsaved changes: the browser asks before the tab is closed.
- Why it matters: a person can see and copy the CV before saving, and a failed save keeps the edited text.

## Request flow

```
Browser → /work/career/cv (server page) → validateIdentity → readCareer (file)
        → readEvidence → readKnown (file) + readMilestones (file, active subject)
        → rendered page with the CV builder

Browser → "Save" → saveCvAction → validateIdentity → CvSchema check → updateCareer (locked write)
        → revalidate → "Saved." note

Browser → "Copy" or "Download" → browser only (cvMarkdown text; no server call)
```

## Connections to other apps

- [Job board](../job-board/README.md): same record and same shell. The CV's skill list is the job board's "Can show" skills across all jobs.
- [Get known](../get-known/README.md): each entry becomes a line "Kind: Title (Year) <link>" on the CV when ticked.
- Achieved milestones (see the learning milestones app, slug `milestones`): each achieved criterion becomes one line when ticked.
- [Interview](../interview/README.md): "Use my CV" in the interview setup copies the CV's name and its summary and experience text.

## AI and external calls

- None. The page does not call a model and makes no external request.
- **eu-compliance-review applies**: the page stores personal details (name, email or phone, work and education history). They are kept in the account's own file and are not sent anywhere by this page. They are sent to a model only when the person uses "Use my CV" in the interview setup, which is documented in that app.
