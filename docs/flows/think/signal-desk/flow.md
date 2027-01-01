# Signal Desk: flow

## Order of pages

1. `/think/codes/signals`: the only page. It shows one of three views:
   - **Start view** (no open set, no review): the level cards and "New set of 8" beside the record, and the example disclosure.
   - **Desk view** (a set is open): the slips, the open message, the test bench, and the "Mark the set" button.
   - **Review view** (a set was just marked): the score, the messages with their reasons, and the next-set buttons, above the record.

Branches:

- Before the first set: the start view shows an empty record and the example open.
- Making a set while judgements exist: a confirm appears first, naming the count.
- Changing the level with no judgements: the open set is cleared at once.
- "Mark the set" with a message still open: the button is disabled, and the status reads "{n} of 8 judged".
- The review shows "Try level {n}: {title}" only when every message was right and the level is below 3.
- A marking or making request fails: the alert shows, and the choices are kept.
- A set from another account or a damaged token: the alert says it can no longer be checked, or belongs to another account. Start a new set.

---

## Page: Signal Desk

**Identity**

- Route: `/think/codes/signals`.
- Source: `webui/src/app/(authenticated)/think/codes/signals/page.tsx`, with `webui/src/features/gym/codes/components/SignalDesk.tsx`.
- Route group: `(authenticated)` is removed. The URL is `/think/codes/signals`.
- Server component for the route; `SignalDesk` is a client component.

**Purpose**

- Judge whether each message hides a code, then see how many were right, why, and how the person is doing over time.

**Layout regions**

1. Header: the title "Signal Desk", the one-line description, and the link "Back to Codebreaker".
2. Status line (while a request runs) and alert (on error).
3. Main area: the start view, the desk, or the review.
4. Side column (wide screens, start view and review): the record panel.
5. Under the desk: the level line and the "New set" and "Change level" buttons.

**On-screen text**

Source: `webui/src/features/gym/codes/components/` files as noted.

- Page title (metadata, `webui/src/app/(authenticated)/think/codes/signals/page.tsx`): "Signal Desk | Mind Gym".
- Heading: "Signal Desk".
- Description: "Some of these messages hide a code. Flag those and pass the rest. Odd-looking does not mean coded."
- Link: "Back to Codebreaker".
- Status (while a request runs): "Writing a new set…" or "Marking the set…".
- Alert (on error): "Something went wrong. Your choices are kept. Try again."

Start view (`SignalDesk.tsx`):

- Legend: "Choose a level". Three cards, each with "{n}. {title}" and the code names for that level:
  - "1. Concealment", with "Reversed text, First-letter message".
  - "2. Letter substitution", with "Reversed text, First-letter message, Caesar shift, Atbash (A↔Z)".
  - "3. Symbol systems", with "First-letter message, Caesar shift, Atbash (A↔Z), Letter numbers (A=1)".
- Button: "New set of 8".
- Note: "No AI is used on this page."
- Example disclosure: "Example: clean or coded?". Inside:
  - "Meeting moved to Thursday, same room."
  - "Clean: ordinary wording, nothing hidden."
  - "WKH GRRU LV RSHQ"
  - "Coded: every letter moved three places along. Shift back 3 reads THE DOOR IS OPEN."

Desk (`SignalPlay.tsx`):

- Slip row, labelled "Messages in this set": each slip shows "#{n}" and its verdict: "open", "coded", or "clean". The open slip has a ring.
- Heading: "Message {n} of 8".
- The open message, in a dashed box.
- Buttons: "Clean" (with the key 1 noted on the button) and "Coded" (key 2). Each shows as pressed when chosen.
- Note (larger screens only): "Keys: 1 for clean, 2 for coded."
- Button: "Mark the set". Disabled until all eight are judged.
- Status: "{n} of 8 judged".
- Test bench:
  - Heading: "Test bench".
  - Line: "Suspect a method? Try it on this message. A real code turns into words."
  - Test buttons (from `webui/src/features/gym/codes/lib/probes.ts`): "Read backwards", "First letters", "Mirror A↔Z", "Shift back", "Numbers to letters".
  - Shift control (for "Shift back"): "Places: {n}", with a slider from 1 to 25, starting at 3.
  - Result line: "Test result:" (hidden label), then the result text.

Level line and set buttons (`SignalDesk.tsx`):

- Line: "Level {n}: {title}."
- Buttons: "New set" and "Change level".
- Confirm (when there are judgements): "Discard {n} judged and start a new set" or "Discard {n} judged and choose a level", and "Keep this set".

Review (`SignalReview.tsx`):

- Heading: "{n} of 8 judged correctly".
- Advice line, one of:
  - "A clean sweep: every code caught and nothing flagged by mistake."
  - "Some codes got through and some ordinary messages were flagged. Run a test on the bench before deciding."
  - "Some codes got through. When a message reads too normally or not at all, try the bench before passing it."
  - "You flagged ordinary messages. Odd-looking is not enough: flag only when something is hidden in the form."
- Tallies: "Codes caught", "Codes missed", "False alarms", "Clean passed".
- Buttons: "Try level {n}: {title}" (only when every message was right and a higher level exists), and "Next set at level {n}".
- Then "Change level" (below the review, set in `SignalDesk.tsx`).
- List of all eight, each a disclosure:
  - Summary: "#{n} was coded: you were right", "#{n} was clean: you were wrong", and so on. Disclosures are open for wrong answers.
  - Inside: the message, the code name (for coded messages), and the reasons. The reasons are the lines from the set rules. For a coded message, the solution steps are shown, without the "Code:" line.

Record panel (`SignalRecordPanel.tsx`):

- Heading: "Your record over {n} sets", "Your record over 200 or more sets", "Your record" (none yet), or "Your record over 1 set".
- Text (with sets): "Coded messages caught: {n}%. Clean messages wrongly flagged: {n}%." A rate with no items shows "none yet".
- Text (no sets): "Mark your first set to see how many codes you catch and how often you raise a false alarm."
- Chart heading: "Latest sets, oldest first". Each bar has a hidden text: "{right} of {total} at level {n}".
- List heading: "Caught by code". Rows: the code name and "{caught} of {seen}".
- Footer: "This record is not tied to a skill. It is shared across all your skills, because the signal practice is general."

**States**

- Empty (no set, no record): the start view, the example open, and the record says "Your record" with the first-set line.
- Loading (making a set): the status line says "Writing a new set…". The open set, if any, stays on screen.
- Loading (marking): the status line says "Marking the set…". The judgements stay.
- Error (making or marking fails): the alert "Something went wrong. Your choices are kept. Try again." or the message from the action. The judgements stay.
- Error (set cannot be checked): "This set can no longer be checked. Start a new set."
- Error (set belongs to another account): "This set belongs to another account. Start a new set."
- Success (marked): the review view, with the score and the record updated.

**Actions**

- "New set of 8": makes a set at the chosen level. A set with judgements is discarded only after the confirm.
- Level card: chooses the level for the next set. It does not start a set by itself.
- Slip button: opens that message on the desk.
- "Clean" / "Coded" (or keys 1 and 2 while focus is on the desk): judges the open message. The next open slip is opened.
- "Mark the set": marks all eight. Counted once per set.
- "Test bench" buttons and the shift slider: change only the bench result. Nothing is saved.
- "Discard … and start a new set" / "Discard … and choose a level": clears the open set, then acts. "Keep this set" cancels.
- "Next set at level {n}" / "Try level {n}: {title}": makes the next set.
- "Change level" (desk and review): with no judgements, clears the open set at once. In the review, returns to the start view.
- Disclosures (example, each review message, record list): show or hide only.

**Data on this page**

- The open set in this browser, the record (read at page load), and the result of the last marking. See `data.md`.
