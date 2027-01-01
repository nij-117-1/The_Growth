# Live Transcription: design

## Layout

### Desktop (1366 by 768 and wider)

- Two columns from `lg`: a sessions column of 260px on the left, and the session card on the right (`lg:grid-cols-[260px_minmax(0,1fr)]`).
- The sessions column holds **New session** (full width) above the list of sessions.
- The session card holds the name, the **Record** / **Stop** control and its hint in one row, then the transcript panel and the notes panel.
- The page is capped at the widest content width (`max-w-7xl`) and centred.

### Phone and tablet (below `lg`)

- The sessions column becomes a row of controls: **New session** and a toggle (the list of sessions opens below it when pressed).
- Touch targets are 44px (`h-11`) on phones and small tablets; from `lg` up **Stop** is 32px (`lg:h-8`) and **Record** is 36px (`lg:h-9`).
- **Record** and **Stop** are 44px tall below `lg`, and take the full width where the layout allows.
- The transcript and the notes stack vertically in one column.

## Patterns

- **Primary control:** the large **Record** button (red **Stop** while recording, the destructive colour).
- **Disabled with a reason:** **Record** uses `aria-disabled`, not `disabled`, so it still takes focus and its reason (in a hint) is read out.
- **Sessions list:** a list of sessions with a live microphone icon on the one being recorded, and a delete control on each row.
- **Transcript:** a scrolling text panel, with **Copy** and **Download** above it.
- **Notes card:** a heading, a generate button, and sections for key points, action items and open questions; each section is a short list.
- **Alert:** red-bordered box for unsaved audio and errors, with **Retry**, **Download audio** and **Discard**.
- **Sample card:** a dashed border and a muted background, labelled **Example, not your data**.
- **Empty state:** an icon in a circle, a heading and one paragraph.

## Colour roles

- **Primary action:** **Record**, **New session** (outline), **Generate notes** (outline or filled).
- **Recording state:** **Stop** and the recording icon use the destructive colour.
- **Warning or error:** unsaved audio alert, error alerts, and the microphone messages (destructive border and tint).
- **Muted text:** hints, the sample label, the timestamps of the sample, and the notes' AI label.
- **Sample card:** muted background with a dashed border, so it is clearly not the person's data.

## Type and spacing

- Sample timestamps use tabular figures.
- The live dot beside the transcript pulses while recording, and stops pulsing when the person prefers reduced motion.
- Sections are separated by a five-unit gap; the session card uses a six-unit gap (`gap-6`) between the columns.

## Interaction rules

- **Destructive actions:**
  - **Delete** asks the browser to confirm and names the session (**Delete "<title>" and its transcript and notes?**).
  - **Discard** asks the browser to confirm with the number of clips.
  - Neither offers an undo; the confirm text says **This cannot be undone.**
- **Disabled with a reason:** **Record** explains why it is blocked (setup, another session recording, or loading), in a hint that it points to with `aria-describedby`.
- **Progressive disclosure:** the sessions list is collapsed on phones until the toggle is pressed.
- **Keyboard and screen readers:**
  - The session list is a labelled list (**Sessions**); the delete controls have names (**Delete <title>**).
  - The microphone icon has the name **Recording**.
  - Errors use `role="alert"`; status lines use `role="status"`.
  - The name field saves when it loses focus (Enter leaves the field); Escape puts back the old name.
- **Honest labelling:** notes are marked **AI-generated**; the sample is marked **Example, not your data**.

## Exceptions to webui/AGENTS.md

- The code has an **Adopted design** comment (design-lab, 2026-12-30). It says: **Record** starts a session by itself when none is open (one tap to the first recording); the empty state shows a labelled example instead of a bare icon; a disabled **Record** says why next to the button; and the saved-session list stays a side column on desktop and a toggle on phones. These differences are intentional.

## Open questions

- Layout at phone widths, the tablet split and the 260px column were read from the classes; they were not run in a browser.
- Colour contrast of the recording state (destructive on the Stop button) was not checked.
- The sessions toggle on phones does not have a reduced-motion rule on its chevron. Not changed here.

## Open questions

- Layout at phone widths, the tablet split and the 260px column were read from the classes; they were not run in a browser.
- Colour contrast of the recording state (destructive on the Stop button) was not checked.
