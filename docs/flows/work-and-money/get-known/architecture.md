# Get known: architecture

## Parts

- **Page (server component)**: `webui/src/app/(authenticated)/path/known/page.tsx`. Checks the sign-in, reads the active career path and the Get known list for it, and renders either the empty-path state with a sample page, or the app. On a read failure it shows an alert.
- **App (client component)**: `webui/src/features/path/known/components/KnownApp.tsx`. Holds the entries, the dialog state, the two-tap delete and the status line. Shows the path line, the safety folder, the work list, the next step, the ladder and the profile panel.
- **Entry dialog (client)**: `webui/src/features/path/known/components/EntryDialog.tsx`. Adds or edits one entry and calls `saveEntryAction`.
- **Profile panel (client)**: `webui/src/features/path/known/components/ProfilePanel.tsx`. Shows the live one page, copy and download, the folded editor (name, About me, ticks, AI draft).
- **Sample page (client)**: `webui/src/features/path/known/components/SamplePage.tsx`. A made-up example shown before a path exists. Not anyone's real work.
- **Server actions**: `webui/src/features/path/known/actions.ts` (`saveEntryAction`, `deleteEntryAction`, `saveProfileAction`, `draftAction`). Each takes the owner from `validateIdentity()`.
- **Store**: `webui/src/features/path/known/lib/store.ts` (`readKnown`, `updateKnown`) on the shared user-data store under the namespace `path.known` (`PATH_NAMESPACES.known`). Paths are read through `webui/src/features/path/lib/store.ts`.
- **Pure rules**: `webui/src/features/path/known/lib/known.ts` (normalise the stored file, sort entries, choose the next idea, format dates and lines, build the one-page Markdown, build the text for the AI). Tested in `lib/known.test.ts`.
- **Ladders (data)**: `webui/src/features/path/known/lib/ladders.ts`. The ideas for each pack, plus the safety notes (`ONLINE_SAFETY`, `PACK_WARNINGS`).
- **Types and limits**: `webui/src/features/path/known/types.ts` (entry and profile schemas, `KNOWN_LIMITS`, `TYPE_LABELS`, `FIRST_DAY`).
- **Path data**: `webui/src/features/path/types.ts` (`PACKS`, the pack ids and their safety notes) and `webui/src/features/path/lib/paths.ts` (`activePath`).
- **Shared pieces**: `webui/src/features/navigation/components/SetPageTitle`, `webui/src/components/ui/markdown-content` (the preview and the sample), `webui/src/features/tools/tasks/lib/dates` (today's date key).
- **Tests**: `webui/src/features/path/known/actions.test.ts` and `lib/known.test.ts`, both next to the logic they check.

## Server and browser split

- The server reads the path and the list and draws the page. The browser holds the list after that and updates it from each action's result.
- Each save, delete and profile save is a server action that checks the owner and the path, validates the input against the schema, and then writes the file.
- The one-page preview, the copy, the download and the tick choices are all worked out in the browser from the list already on screen. They need no request.
- Why it matters: the owner and path are always checked on the server, and the preview never shows a number of entries that the server has not stored.

## Request flow

```
Browser → /path/known (server page) → validateIdentity → readPaths → activePath
        → readKnown (entries for the path, the profile) → KnownApp (client)

Browser → "Save" in the dialog → saveEntryAction(pathId, values, id?)
        → validateIdentity → EntryInputSchema check → future date refused
        → updateKnown (entry added or replaced, at most 200 per path) → entry back to the browser

Browser → "Delete", second tap → deleteEntryAction(id, pathId)
        → validateIdentity → id check → updateKnown (entry removed)

Browser → "Save for next time" → saveProfileAction(name, about, pathId)
        → validateIdentity → ProfileSchema check → updateKnown (profile replaced)

Browser → "Draft a short bio" / "Draft a post" → draftAction(pathId, kind, entryIds)
        → validateIdentity → entries (up to 20) → getLlmForCurrentUser
        → runStructured (tool give_draft) → draft text back to the browser
```

## Connections to other apps

- [CV Builder](../cv-builder/README.md): the CV reads Get known entries to offer work evidence. The CV's "work" item links back here when no entries exist.
- Path map (`/path/map`): the path this list belongs to is made there. Not documented here.
- Milestones and portfolio (`/learn/milestones`): linked from this page for proof of skills. Not documented here.
- [Job board](../job-board/README.md) and [Interview](../interview/README.md): not linked from this app.

## AI and external calls

- **Draft a bio or a post** (`draftAction`): sends the field of the path and, for each ticked entry (up to 20), its kind, date, title and "your part" note. The app says that the name, links and goal are not added. It asks for a bio of at most 80 words, or a post of at most 100 words with no hashtags. The model returns one text through a forced tool call named `give_draft`.
- The person sees the draft in an editable box, labelled "AI-made bio" or "AI-made post", with the note "Check every fact and change anything that is wrong." Copy and "use as About me" follow.
- Failure: "The AI could not write a draft" with the reason, or "The AI could not be reached. Try again, or write it yourself." The typed text is kept.
- No AI is used for the list, the ladder or the profile preview.
- **eu-compliance-review applies**: free text in "your part" and "About me" can hold personal details. The app warns people to leave out private details in the dialog, and the safety folder asks them to keep home address, phone number, date of birth, school and daily routine out of anything shared.
