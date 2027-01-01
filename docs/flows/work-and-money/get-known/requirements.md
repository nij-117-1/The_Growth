# Get known: requirements

Status meanings: Built (in the code), Partial (in the code with a known gap), Not built, Unknown (not confirmed in the code).

## Functional

- **KNOWN-FR-01**: The person keeps a list of their public work, with a type, a title and a date.
  - Status: Built.
  - Acceptance check: "Add your work", choose "Competition", title "Ran 800 m at the club open day", date today, "Save"; the entry appears in "My work" and the status says "Saved “Ran 800 m at the club open day”. It is now on your one page."
  - Source: `webui/src/features/path/known/types.ts` (`EntryInputSchema`, `ENTRY_TYPES`); `components/EntryDialog.tsx`; `actions.ts` (`saveEntryAction`).
- **KNOWN-FR-02**: A future date is refused, and a title is required.
  - Status: Built.
  - Acceptance check: with a date tomorrow, the save shows "Add work after it has happened. That date is in the future."; with an empty title, "Give it a title." shows.
  - Source: `actions.ts` (future check); `types.ts` (`title` rule).
- **KNOWN-FR-03**: An entry can be edited and deleted; deleting needs a second tap that names the entry.
  - Status: Built.
  - Acceptance check: press "Delete" once; the button reads "Tap again to delete “{title}”"; press again; "Deleted “{title}”." shows and the entry goes.
  - Source: `components/KnownApp.tsx` (`confirmId`, `remove`); `actions.ts` (`deleteEntryAction`).
- **KNOWN-FR-04**: The next step is the first ladder idea not yet done, and "I did this" adds it as an entry.
  - Status: Built.
  - Acceptance check: with no entries, the next step is step 1 of the pack's ladder; "I did this" opens the dialog with that idea's type and title.
  - Source: `lib/known.ts` (`nextIdea`); `lib/ladders.ts`; `KnownApp.tsx` (`add`).
- **KNOWN-FR-05**: The full ladder is shown from small to big, with done ideas marked.
  - Status: Built.
  - Acceptance check: after saving an entry with an idea's id, that idea shows "✓ Done" and the button "Add again".
  - Source: `KnownApp.tsx` (ladder list); `ladders.ts`.
- **KNOWN-FR-06**: A one page profile is built from the ticked work, with a name and an "About me" text, and can be copied or downloaded as Markdown.
  - Status: Built.
  - Acceptance check: tick two entries; the count reads "2 of {n} pieces of work included"; "Copy profile" shows "Profile copied."; "Download" saves a Markdown file.
  - Source: `components/ProfilePanel.tsx`; `lib/known.ts` (`toProfileMarkdown`); `actions.ts` (`saveProfileAction`).
- **KNOWN-FR-07**: An optional AI draft writes a short bio or a post from the ticked work, is labelled AI-made, and can be edited before use.
  - Status: Built.
  - Acceptance check: tick work, press "Draft a short bio"; the box reads "AI-made bio. Check every fact and change anything that is wrong."; editing the text works; "Copy draft" works.
  - Source: `actions.ts` (`draftAction`, `give_draft` tool); `components/ProfilePanel.tsx`.
- **KNOWN-FR-08**: The AI draft is refused with more than 20 ticked entries, and the buttons say so.
  - Status: Built.
  - Acceptance check: tick 21 entries; the AI buttons are disabled and "Tick 20 or fewer to use the AI." shows.
  - Source: `components/ProfilePanel.tsx` (`tooMany`); `actions.ts` (`aiEntries` limit).
- **KNOWN-FR-09**: Without a path, the page sends the person to make one, and shows an example profile.
  - Status: Built.
  - Acceptance check: with no active path, "First, set where you want to go" shows, with "Make my path" linking to `/path/map`; "This is what you will end up with" shows below it.
  - Source: `webui/src/app/(authenticated)/path/known/page.tsx`; `components/SamplePage.tsx`.
- **KNOWN-FR-10**: The app says what is sent to the AI, and warns people not to share private details.
  - Status: Built.
  - Acceptance check: the AI helper text reads "Sends your field and the kind, date, title and “your part” text of the ticked work to the AI."; the dialog reads "Only you can see this. Leave out other people’s private details."
  - Source: `ProfilePanel.tsx`; `EntryDialog.tsx`.
- **KNOWN-FR-11**: Work evidence for the CV reads the saved entries.
  - Status: Partial.
  - Acceptance check: a CV ticks an entry from Get known. Known gap: the evidence reads every entry, not only the active path's entries (`webui/src/features/career/lib/evidence.ts`).
  - Source: `webui/src/features/career/lib/evidence.ts`; `webui/src/features/career/lib/cv-view.ts` (line 39).

## Non-functional

- **KNOWN-NFR-01 (accessibility)**: Icon-only and delete buttons have labels; the status line is a live region; errors are shown as alerts; the preview region can be focused and scrolled.
  - Status: Built.
  - Acceptance check: tab to "Delete Ran 800 m…"; the button is labelled; the status region reads "Deleted …" after a delete.
  - Source: `components/KnownApp.tsx`; `components/ProfilePanel.tsx`.
- **KNOWN-NFR-02 (privacy)**: Entries and the profile are visible to the owner only; the AI draft leaves out the name, links and goal.
  - Status: Built.
  - Acceptance check: the AI request content lists field, kind, date, title and note only.
  - Source: `actions.ts` (`draftAction`); `lib/known.ts` (`entriesForAi`).
- **KNOWN-NFR-03 (limits)**: Stored text has limits (title 120, note 500, link 500, name 80, About me 1,500; 200 entries per path).
  - Status: Built.
  - Acceptance check: a 121-character title is refused with the schema message.
  - Source: `types.ts` (`KNOWN_LIMITS`).
- **KNOWN-NFR-04 (retention)**: No automatic deletion of entries or profiles was found, and no way to remove a whole path's records from this app was found.
  - Status: Unknown.
  - Acceptance check: a written retention rule exists, or the owner confirms one.
  - Source: `lib/store.ts`.
- **KNOWN-NFR-05 (language)**: All text is English.
  - Status: Built.
  - Acceptance check: the on-screen text is English.
  - Source: `components/`.
