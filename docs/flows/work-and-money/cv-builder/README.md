# CV Builder

## Summary

CV Builder is the app at `/work/career/cv`. It builds a CV from facts the person types and from work they have already recorded elsewhere in the app. Nothing is rewritten by a model: the page only joins what the person wrote, the skills they marked "Can show" on the job board, and the work lines they ticked. It saves one CV for the account and offers the result as plain text (copy) or as a Markdown file (download).

Terms used in this doc:

- **CV part**: the CV saved with the job board. One CV per account, shared by all the person's skills.
- **Preview**: the rendered CV on the page. Not a print layout.
- **Plain text**: the CV as Markdown text, shown under "Plain text for pasting into a form". Copy and download use this text.
- **Work you can show**: lines from Get known entries and from achieved milestones. Only the lines the person ticks appear on the CV.
- **Before you apply**: the short list of what is still missing, with links that jump to each missing field.

## Where it is reached

- Navigation board: Work and money category, "Start here" group, as "CV Builder" (`webui/src/features/navigation/lib/app-categories.ts`, line 120).
- URLs:
  - `/work/career/cv`: the only page of this app.
- Tab on the job board shell: "My CV" (`webui/src/features/career/components/CareerShell.tsx`).
- Redirects from old addresses: `/career/cv` goes to `/work/career/cv` (permanent, `webui/next.config.ts`, line 115, through the `/career/:path*` rule).
- Linked from: the job board's "Next step" when the CV is not filled in ("Open my CV").
- Read by another app: the Interview setup shows "Use my CV" when this CV has a summary or experience text (see [Interview](../interview/README.md)).

## Sub-apps, tabs, and modes

None. The page has no modes. It shares the job board shell and its data. See [Job board](../job-board/README.md) for the tab bar.

## Access

- The page calls `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`). With no signed-in session it redirects to `/login`.
- The CV is read and saved for the signed-in account only. The saved CV is not scoped to a master subject.
- The "Work you can show" lines come from Get known and the milestones store. Milestones are read for the active master subject.

## Exits and outcomes

- **Copy**: copies the plain text to the clipboard. Message: "Copied. Paste it where you apply, then check the layout there."
- **Download**: saves `cv.md` to the device. No server call.
- **Add work in Get known**: link to `/path/known` ([Get known](../get-known/README.md)) when there are no work lines.
- **Mark skills on the job board**: link to `/work/career`.
- **Jump links** in "Before you apply": move focus to the field or the section that is missing.
- Nothing leaves the app from this page. No model is called.

## Open questions

- The "Work you can show" list is read from every Get known entry in the account, not only the entries of the active path (`webui/src/features/career/lib/evidence.ts` calls `readKnown(username)` without a path filter). Confirmed by reading; not run with two paths.
- The CV does not check that the ticked ids still exist. A deleted entry's id stays in the saved list and is simply not shown (`cvMarkdown` keeps only ids that are present).
- The preview is a screen layout, not a print layout. Printing or PDF export is not in the code.
- Layout at phone widths was not run.

## Index

- [Architecture](architecture.md): parts, server and browser split, request flow, connections.
- [Flow](flow.md): the page and its page specification.
- [Design](design.md): layout, patterns, colour roles, interaction rules, exceptions.
- [Data](data.md): the stored CV part, its fields, and its lifecycle.
- [Requirements](requirements.md): numbered requirements with status and acceptance checks.
- Shared architecture: [webui architecture](../../../webui/architecture.md).
