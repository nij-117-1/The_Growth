# Real situations: requirements

Status meanings: **Built** (the code does it), **Partial** (the code does part of it), **Not built** (asked for but missing), **Unknown** (the code exists but was not run or fully traced here).

## Functional requirements

- **real-situations-FR-01**: The person can choose a field (medicine and health care, sport and fitness, or any other field), and the list of moments changes with it.
  - Status: Built.
  - Acceptance: press each field chip; the "Pick a moment to practise" list changes to that field's titles. The team moments stay the same.
  - Source: `webui/src/features/path/situations/components/Situations.tsx`; `webui/src/features/path/types.ts` (`PACK_IDS`).

- **real-situations-FR-02**: The field starts on the person's path field when they have a path, otherwise "Any other field".
  - Status: Built.
  - Acceptance: with an active path in sport, the page opens on "Sport and fitness"; with no path it opens on "Any other field".
  - Source: `Situations.tsx` (`useState<PackId>(path?.pack ?? "general")`); `webui/src/app/(authenticated)/communicate/real-situations/page.tsx`.

- **real-situations-FR-03**: The person can practise a library moment. The AI speaks first with the moment's opening line, and the person replies.
  - Status: Built.
  - Acceptance: choose a moment and press "Start practice"; the first conversation line is the moment's opening line, labelled "(practice)".
  - Source: `components/Practice.tsx`; `webui/src/features/path/situations/scenarios.ts`.

- **real-situations-FR-04**: The person can describe their own situation. Both "Who are you talking to?" and "What is happening, and what do you want?" are required before "Start practice" is enabled.
  - Status: Built.
  - Acceptance: with either field empty, "Start practice" is disabled; with both filled, the practice starts and the person speaks first.
  - Source: `Practice.tsx` (`canStart`); `webui/src/features/path/situations/types.ts` (`SITUATION_LIMITS`).

- **real-situations-FR-05**: A conversation is limited to eight of the person's turns, shown as "Turn n of 8". After the eighth turn, the reply form is hidden and "Get feedback" is the filled action.
  - Status: Built.
  - Acceptance: send eight lines; "That is all 8 turns." and "Get feedback" appear.
  - Source: `Practice.tsx` (`full`, `turns`); `types.ts` (`SITUATION_LIMITS.turns`).

- **real-situations-FR-06**: A line over 800 characters is refused, and the person's message is limited by the reply box.
  - Status: Built.
  - Acceptance: the reply box stops at 800 characters; a longer value sent to the action is refused with "Keep each message under 800 characters.".
  - Source: `Practice.tsx` (`maxLength`); `actions.ts` (`ask`); `types.ts` (`talkSchema`).

- **real-situations-FR-07**: The feedback gives what the person did well (naming something they said), one change to make, and a better line in their own words, with "Your feedback" and "written by AI, can be wrong".
  - Status: Built.
  - Acceptance: after "Finish and get feedback", the feedback card shows the three parts and the AI label.
  - Source: `actions.ts` (`feedbackAction`, `feedbackSchema`); `components/Practice.tsx`; `components/FeedbackText.tsx`.

- **real-situations-FR-08**: Finished feedback is saved to the person's account (up to 30 items), and the saved note says whether it was saved.
  - Status: Built.
  - Acceptance: finish a practice; the saved list gains one item; the note reads "Saved. The chat itself is not saved.". If the save fails, the note reads "This feedback was not saved. Copy anything you want to keep.".
  - Source: `actions.ts` (`feedbackAction`, `updateSaved`, `SITUATION_LIMITS.saved`); `Practice.tsx`.

- **real-situations-FR-09**: Saved feedback is not saved when the text suggests danger, and a safety note is shown.
  - Status: Built.
  - Acceptance: type a danger phrase from the list in `webui/src/features/gym/feel/lib/safety.ts`; the safety note appears and no saved item is written for that feedback.
  - Source: `Practice.tsx` (`danger`); `actions.ts` (`if (!safetyConcern)`).

- **real-situations-FR-10**: "Copy better line" copies the better line, and the button shows "Copied".
  - Status: Built.
  - Acceptance: press the button on the feedback or on a saved item; the label changes to "Copied" and the screen-reader status says "Copied to clipboard.".
  - Source: `components/CopyLine.tsx`.

- **real-situations-FR-11**: "Practise this again" on the newest saved item opens its moment with its change shown as "Last time, one thing to change".
  - Status: Built.
  - Acceptance: with a saved item whose title matches a library moment, the button opens that moment and the note shows the change.
  - Source: `components/ResumeCard.tsx`; `lib/resume.ts` (`scenarioForSaved`, `latestSaved`); `Practice.tsx` (`lastNote`).

- **real-situations-FR-12**: If the moment of a saved item is no longer in the library, the resume card says so.
  - Status: Built.
  - Acceptance: change a saved title in the data file; the card shows "This moment is no longer in the list. Pick another one below.".
  - Source: `components/ResumeCard.tsx`.

- **real-situations-FR-13**: A saved item can be deleted with two presses, and its activity record is removed.
  - Status: Built.
  - Acceptance: the first press shows "Tap again to delete"; the second removes the item and its activity record.
  - Source: `components/SavedList.tsx`; `actions.ts` (`deleteFeedbackAction`, `removeActivity`).

- **real-situations-FR-14**: Leaving a chat that has messages but no feedback asks first.
  - Status: Built.
  - Acceptance: with a message sent, press "All situations"; the button reads "Tap again to leave and lose this chat"; a second press leaves; leaving the button's focus cancels the first press.
  - Source: `components/Practice.tsx` (`back`, `leaving`, `onBlur`).

- **real-situations-FR-15**: Each finished practice with no safety concern writes one activity record, and the key holds the saved id, not the text.
  - Status: Built.
  - Acceptance: one record per saved feedback with the key `path:situation:<id>`.
  - Source: `actions.ts` (`recordActivity`).

- **real-situations-FR-16**: Every action checks the signed-in person first.
  - Status: Built.
  - Acceptance: each action calls `validateIdentity()` before any other work (the reply and feedback checks run inside `ask`, which calls it first).
  - Source: `actions.ts` (`ask`, `deleteFeedbackAction`); `page.tsx`.
  - Note: the check in `ask` is inside a `try` block that returns an error object for any failure (see `README.md` open questions).

- **real-situations-FR-17**: The library moments are invented people only, and the screen says so.
  - Status: Built.
  - Acceptance: the footer reads "All people here are invented." and the practice screen says "Do not type real names or private details about anyone.", or for medicine "Invented patients only. Never type real patient details, and never use this for a real patient.".
  - Source: `Situations.tsx` (footer); `Practice.tsx` (safety box); `webui/src/features/path/types.ts` (`PACKS`).

## Non-functional requirements

- **real-situations-NFR-01 (accessibility)**: The practice title is focused when the view opens; the feedback heading is focused when it arrives; the conversation list is labelled "Conversation"; errors use the shared error component. Ctrl or ⌘ + Enter sends.
  - Status: Partial (read from code; not tested with assistive tools or at phone widths).
  - Source: `components/Practice.tsx`.

- **real-situations-NFR-02 (language)**: All on-screen text is English.
  - Status: Built.
  - Source: `webui/src/features/path/situations/` string literals.

- **real-situations-NFR-03 (retention)**: Saved feedback is kept until deleted, up to 30 items. The library is fixed.
  - Status: Built.
  - Source: `webui/src/features/path/situations/types.ts` (`SITUATION_LIMITS.saved`); `lib/store.ts`.

- **real-situations-NFR-04 (privacy of AI use)**: The person's situation, details and messages are sent to the model. The page says not to type real names or private details, and the chat is not stored. Saved feedback holds no conversation text.
  - Status: Built.
  - Source: `Practice.tsx` (safety box); `actions.ts` (`ask`); `types.ts` (`savedSchema`).

- **real-situations-NFR-05 (safety)**: Medical moments say they are for study only and not medical advice; sport moments say they do not replace a doctor; the general field says AI can be wrong.
  - Status: Built.
  - Source: `webui/src/features/path/types.ts` (`PACKS[*].safety`); `Situations.tsx` and `Practice.tsx`.
