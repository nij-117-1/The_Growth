# 151 Brain Dump: /tools/brain-dump (+new, [id])

Status: partial. Nothing redesigned. The Brain Dump screens are not reachable, so there is no visible screen for this app to improve.

Goal (as the app was meant to work): get a thought out of your head fast, find it later, open and edit it.

## What was wrong
- `webui/next.config.ts` line 129 redirects `/tools/brain-dump/:path*` to `/personal/notes` (`permanent: false`). Redirects run before page routes, so the list, `new` and `[id]` pages never render. Brain Dump was merged into Notes (comment in that file).
- The redirect drops the note id. An old link `/tools/brain-dump/<id>` opens the Notes list, not that note. `NotesApp` (features/notes) reads no query parameter, so it cannot open a note from a link yet.
- Navigation still points at `/tools/brain-dump`: `features/navigation/lib/nav-index.ts:189` ("Brain Dump & Notes"), `features/navigation/lib/page-descriptions.ts:87`, and `features/skill-workspace/lib/catalog.ts:32`. Each adds one redirect hop.
- Dead screens: `app/(authenticated)/tools/brain-dump/{page,new,[id]}` and `features/tools/brain-dump/components/{NotesPage,NewNotePage,NoteEditor,QuickCapture}.tsx`. No user path imports them.
- Still in use (keep): `features/tools/brain-dump/lib/store.ts`, `lib/notes.ts`, `types.ts`. The Notes import (`features/notes/lib/brain-dump-import.ts`) and `brain-dump-convert.ts` read them. The `brain-dump.notes` namespace and the `tools.brain-dump.draft.v1` draft key must stay as they are.

## What changed
- Nothing. No screen, component or spec was edited. No "Adopted design" comment was added, because no design was adopted.

## What I verified
- QA account qa151, screenshots at 1366 and 390 (light), of `/tools/brain-dump`, `/tools/brain-dump/new` and `/tools/brain-dump/e2e-x`. All three end at `/personal/notes` (307). No sideways overflow and no console errors.

## What I did not verify
- Dark mode, and filled states (the QA account has no notes, and the Notes screen is not mine).
- The three specs `test_setup/e2e/specs/tools-brain-dump*.spec.ts`. They were not run. They expect the Brain Dump pages to render, so they will not test the live app. Not changed, because the screens they test are not reachable.
- `features/tools/brain-dump/actions.ts`: not checked for other users.
- Keyboard and screen-reader checks: no screen to test.

## Shared requests
1. `next.config.ts` (owner of the redirect decides): map `/tools/brain-dump/:id` to `/personal/notes?note=:id`, and let `NotesApp` (app 107) open that note from the query parameter. Without this, old note links lose their target.
2. Point `nav-index.ts:189`, `page-descriptions.ts:87` and `catalog.ts:32` at `/personal/notes`.
3. Once 1 and 2 are done, the dead route folders and components above can be removed. Deleting tracked files needs the owner's OK, so nothing was removed.

## Open decision for the owner
- Remove the dead Brain Dump route folders and components now (request 3), or keep them for reference? Option 1 of request 1 needs a decision first.

## Owner decision: removed

The owner asked for Brain Dump to be removed. Deleted: `webui/src/app/(authenticated)/tools/brain-dump/`, `webui/src/features/tools/brain-dump/components/` and `actions.ts`, the three `tools-brain-dump*` specs and their manifest entries, and the nav, page-description and catalog entries. Kept: `features/tools/brain-dump/lib` and `types.ts`, which the Notes import (`features/notes/lib/brain-dump-import.ts`) reads, and the `next.config.ts` redirect so old links still reach Notes. `tsc` shows 0 errors in `src`; stale `.next` generated types still reference the removed pages until the dev server rebuilds.
