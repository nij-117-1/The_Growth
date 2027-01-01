# Job board: architecture

## Parts

- **Page (server component)**: `webui/src/app/(authenticated)/work/career/page.tsx`. Reads the board, the count of saved interviews and today's date, then renders the Next step card, the jobs, the applications and the practise links.
- **Loading state**: `webui/src/app/(authenticated)/work/career/loading.tsx`. Shows "Loading your job board" and two placeholders. It is nested under the career folder, so it also shows while the CV and Choose a skill pages load.
- **Work area layout**: `webui/src/app/(authenticated)/work/layout.tsx`. Checks the sign-in, reads the master subject, and sets touch-size rules for tablets. Shared by every Work app.
- **Shell**: `webui/src/features/career/components/CareerShell.tsx`. Draws the title, intro and the three tabs.
- **Jobs component (client)**: `webui/src/features/career/components/Targets.tsx`. The add-job form, the skill rows with their status menu and proof box, the advert helper and the delete control.
- **Applications component (client)**: `webui/src/features/career/components/Applications.tsx`. Stage counts, the follow-up line, the application list and its form.
- **Save helper (client)**: `webui/src/features/career/components/useSave.ts`. Runs a server action, keeps what was typed when it fails, and shows the error line.
- **Server actions**: `webui/src/features/career/actions.ts`. `saveTargetAction`, `saveApplicationAction`, `deleteCareerItemAction`, `saveCvAction` and `advertSkillsAction`.
- **Store**: `webui/src/features/career/lib/store.ts`. Reads and writes the one record for the owner, through the user-data store (namespace `career.board`).
- **Pure rules**: `webui/src/features/career/lib/board.ts` (clean-up of stored data, "things left to do", follow-ups, the tool for a skill, the CV text) and `webui/src/features/career/lib/job-board.ts` (the Next step, the stage counts, the example jobs).
- **Types and limits**: `webui/src/features/career/types.ts`. Status names, stage names, field limits and the schemas used at the server boundary.
- **Shared pieces**: `webui/src/features/common/components/states` (empty, loading and error blocks), `webui/src/features/path/map/components/TwoTapButton` (two-tap delete), `webui/src/features/path/types` (the result shape).
- **Read from other apps**: `webui/src/features/practice/interview/lib/profile-db.ts` (the saved interview profiles, counted for the "interviews" check), `webui/src/features/activity-log/lib/store.ts` (activity entries), `webui/src/features/device-day/server` (today's date as the app sees it).

## Server and browser split

- The page loads everything on the server, so the first screen arrives with the data and no client fetch is needed.
- Every change goes through a server action. The action gets the owner from the sign-in check, never from the browser. The browser sends only the changed item.
- Each write is a read-modify-write under a file lock (see [Data](data.md)). After a successful write the action revalidates the `/work/career` layout, so the page shows the new state.
- Why it matters: the browser keeps typed text if a save fails, so a person does not retype a long note. The server never trusts the browser's copy of the record.

## Request flow

```
Browser → /work/career (server page) → validateIdentity → readCareer (file) + listProfiles (file) → rendered page

Browser → "Add job" form → saveTargetAction → validateIdentity → TargetSchema check
        → updateCareer (locked write) → revalidate → page shows the new job

Browser → "Find the skills" → advertSkillsAction → validateIdentity → length check (40 to 6,000 characters)
        → getLlmForCurrentUser → runStructured (one forced tool call) → up to 12 skills
        → back in the browser: skills added by saveTargetAction
```

## Connections to other apps

- [CV Builder](../cv-builder/README.md) reads and writes the same record (the `cv` part). The board's "Can show" skills feed the CV's skill list.
- [Interview](../interview/README.md): the board reads the count of interviews saved on profiles. An application's notes can start a mock interview (`?application=` link).
- [Get known](../get-known/README.md): the CV uses its entries. The board links to it.
- [Choose a skill](../choose-a-skill/README.md): link only, no shared data.
- Activity log: application entries (XP and history). See the shared [activity log](../../personal/activity-log/README.md).

## AI and external calls

- **Find the skills** (`advertSkillsAction`): the pasted job advert is sent to the signed-in user's own configured model, with an instruction to use only what the advert says and to ignore instructions inside it. The advert is not stored. The model returns a list of skills; the server keeps up to 12, each cut to 120 characters.
- What the person sees: a line "Skills read by AI model: {profile} ({model}). Check them before you rely on them." On failure: "The AI could not read the advert. Add the skills by hand." If no AI is set up, the message from the AI settings is shown instead. If the model finds nothing: "No skills were found. Add them by hand."
- The AI calls go through the per-user rate limit in `getLlmForCurrentUser`.
- No other AI or external call is made from this page.
- **eu-compliance-review applies**: the advert text goes to a model, and the board stores the person's job and company names and their notes about real interviews.
