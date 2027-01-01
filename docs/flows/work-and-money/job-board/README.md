# Job board

## Summary

Job board is the app at `/work/career`. The sidebar calls it "Job board", and the page heading reads "Job-ready board". It keeps three things for one job search: the jobs you are getting ready for (each with the skills it asks for), the applications you have sent or saved, and a single "Next step" that says what to do now. It shares one record with [CV Builder](../cv-builder/README.md). It uses AI in one place only: "Find the skills" reads the skills out of a pasted job advert.

Terms used in this doc:

- **Job (target)**: one role you are getting ready for. You can keep up to 8.
- **Skill**: one thing a job asks for. Each skill has a status: **Can show**, **Learning** or **Missing**. Up to 30 skills per job.
- **Proof**: a short note on how you can show a skill (for example a sample). Only shown for skills marked Can show.
- **Application**: a job you have saved or sent. It has a stage: Saved, Applied, Interview, Offer or Closed. You can keep up to 200.
- **Follow-up date**: a date on an application. When it arrives and the application is still open (not Closed or Offer), the page says it is ready for a follow-up message.
- **Next step**: the one most useful thing to do now, worked out from the board in a fixed order (see [flow.md](flow.md)).
- **Left to do**: the list of open items behind the Next step, shown under "All N things left to do".

## Where it is reached

- Navigation board: Work and money category, "Start here" group (`webui/src/features/navigation/lib/app-categories.ts`, line 120). Listed as "Job board".
- URLs:
  - `/work/career`: the only page of this app.
- Sibling pages on the same tab bar (`CareerShell`): "My CV" at `/work/career/cv` and "Choose a skill" at `/work/career/choose`. Each has its own doc.
- Redirects from old addresses:
  - `/career` and `/career/...` go to `/work/career` and `/work/career/...` (permanent, `webui/next.config.ts`, line 115). The catalogue also lists `/career` in its legacy map (`app-categories.ts`, around line 272).
- Other pages that link here: the CV page's checklist ("Mark at least one skill as “Can show” on the job board"), the Choose a skill page ("Open the job board").

## Sub-apps, tabs, and modes

This app has no tabs of its own. Its shell has three tabs, each a separate page:

- **Job-ready board** (`/work/career`): this app.
- **My CV** (`/work/career/cv`): same record, same shell. See [CV Builder](../cv-builder/README.md).
- **Choose a skill** (`/work/career/choose`): same shell, no shared data. See [Choose a skill](../choose-a-skill/README.md).

Inside the page there are two folded parts:

- **Get skills from a job advert** (inside each job card): a text box for a pasted advert and a "Find the skills" button. Uses AI. It shares the job's skill list and is not a separate app.
- **After a real interview** (inside each application): three notes fields. They shape a later mock interview. Not a separate app.

## Access

- Every page and action calls `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`). With no signed-in session it redirects to `/login`.
- The owner is always the signed-in account. The board is not scoped to a master subject: it is shared across all your skills on purpose (this is written on the page: "Shared across all your skills on purpose: one job search can need skills from more than one. Only your account can see it.").

## Exits and outcomes

- Next step buttons: "Add a job", "Add a skill", "Open {tool}" (one of the practice tools), "Open my CV", "Start a mock interview".
- Practise links on the page: "Mock interview" (`/work/interview`), "Talking about pay" (`/communicate/negotiation`), "Record work you can show" (`/path/known`, see [Get known](../get-known/README.md)).
- Each skill that is not Can show has a link "Practise with {tool}" to the matching practice tool. The tool is chosen by words in the skill name (`toolFor` in `features/career/lib/board.ts`). Anything without a match goes to `/work/projects` ("Practice projects", see [Project recommender](../project-recommender/README.md)).
- An application at Applied, Interview or Offer writes an entry to the activity log (label "Job application"). Moving it back to Saved, or deleting it, removes that entry.
- An application with notes after a real interview has a button "Mock interview from these notes" that opens `/work/interview?application={id}` (see [Interview](../interview/README.md)).

## Open questions

- Name: the page heading is "Job-ready board". The sidebar and catalogue say "Job board". Checked by reading only.
- The "Next step" and the "things left to do" list are worked out for the first job on the list only (`doc.targets[0]`, `webui/src/app/(authenticated)/work/career/page.tsx`). Other jobs show their own skill counts but do not feed the Next step. Confirmed by reading; not run.
- `webui/src/app/(authenticated)/work/career/career-pages.test.ts` sits inside the route folder. It is a Node test of the pure rules and is not a page.
- Layout at phone and tablet widths was not run. The rules were read from the code only.

## Index

- [Architecture](architecture.md): parts, server and browser split, request flow, connections, AI calls.
- [Flow](flow.md): the page, its order, and its page specification.
- [Design](design.md): layout, patterns, colour roles, interaction rules, exceptions.
- [Data](data.md): the stored record, its fields, and its lifecycle.
- [Requirements](requirements.md): numbered requirements with status and acceptance checks.
- Shared architecture: [webui architecture](../../../webui/architecture.md).
