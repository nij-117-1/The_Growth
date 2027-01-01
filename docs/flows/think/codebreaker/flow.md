# Codebreaker: flow

## Order of pages

1. `/think/codes`: the only page. It shows one of two views:
   - **No case open**: the starter card, a status line, and a worked example worksheet ("Try the worksheet").
   - **Case open**: the case card, the answer form, the result card (once checked), the cipher bench, and the codebook.
2. The codebook sits beside the case on wide screens, and below it on narrower screens.

Branches:

- Opening a new case while the current one has work in it: the first press asks "Discard this case?" on the same button; the second press replaces the case. The alert "Your work on the open case will be lost. Press again to replace it." shows.
- An AI case that fails the checks: a ready-made case opens, with the notice.
- The case is solved or the solution is shown: the answer form locks. The next case and the debrief appear on the result card.
- A check of a case that is no longer valid: the message "This case can no longer be checked. Open a new case." shows.

---

## Page: Codebreaker

**Identity**

- Route: `/think/codes`.
- Source: `webui/src/app/(authenticated)/think/codes/page.tsx`, with `webui/src/features/gym/codes/components/Codebreaker.tsx`.
- Route group: `(authenticated)` is removed. The URL is `/think/codes`.
- Server component for the route; `Codebreaker` is a client component.

**Purpose**

- Practise spotting a concealed message, naming its method, and decoding it, with hints and a debrief.

**Layout regions**

1. Header: title, description, and links to the sibling apps.
2. Main column: the starter card and worked example, or the case card, answer form, and result.
3. Side column: the cipher bench, the starter card (when a case is open), and the codebook.

**On-screen text**

Source: `webui/src/features/gym/codes/components/Codebreaker.tsx` unless noted.

- Page title: "Codebreaker" (the metadata title is "Codebreaker | Mind Gym").
- Description: "Spot a concealed message, name the method and decode it."
- Sibling links: "Signal Desk" with "Coded message or clean?"; "Steganography Lab" with "Hide and encode messages" (the short line in the code: "Hide and find messages").
- Starter card:
  - Heading: "Open a case" (no case) or "Another case" (case open).
  - Level label: "Level". Options: "{n}. {level title}", with " (your level)" on the person's level. Titles: "Concealment", "Letter substitution", "Symbol systems".
  - Buttons: "New AI case" (or "Discard this case?" after the first press), "Ready-made case" (or "Discard this case?" after the first press).
  - Alert (after the first press): "Your work on the open case will be lost. Press again to replace it."
  - Note: "An AI case sends your AI model only the required message length and a random number. The app encrypts and marks every case itself."
- Worked example card (no case):
  - Heading: "Try the worksheet".
  - Example text: "WKH GRRU LV RSHQ".
  - Explanation: "Every letter is moved three places along, a Caesar shift. Three letters are filled in for you. Nothing here is recorded."
- Case card:
  - Caption: "Level {n} · AI-written scene" or "Level {n} · Ready-made scene". Notice text, when there is one.
  - Sender name (heading), then the scene text, then the encrypted text.
  - Worksheet: "Worksheet: type a letter under a symbol and every copy fills in. {n} of {n} symbols filled.". Buttons: "Use as my answer" (when the case is open), "Clear sheet".
- Answer form:
  - Legend: "1. Which method is it?". Choices: the method names listed in the code (for example "Caesar shift", "Morse code").
  - Label: "2. Decoded message".
  - Label: "3. What gave it away? (optional)".
  - Hints list: label "Hints".
  - Buttons: "Check", "Hint ({n} left)", "Show solution".
  - Note: "Only your first check or solution request per case goes on your record."
- Status line: "Writing your case…" or "Opening a case…" (AI or ready-made), "Checking…", "Opening the solution…", "Getting a hint…", "Preparing the debrief…". Error: "Something went wrong. Your work is kept. Try again.".
- Result card:
  - Heading: "Decoded" (solved), "Solution" (closed but not solved), or "Not yet decoded".
  - Line: "Method: correct" or "Method: not this one.", and "Message: correct" or "Message: not yet.". Hidden for a closed, unsolved case.
  - Line (open case): "Change your answer and check again, or take a hint.".
  - Level line: "You moved up to level {n}: {title}." or "Your level is now {n}: {title}.".
  - Solution steps: a list.
  - Button: "Next AI case" or "Next ready-made case".
  - Debrief: button "Get AI debrief". Note: "Sends the case, your chosen method, answer and reasoning to your AI model.". Once it is ready: note "AI-generated debrief. Check it against the solution.", and the terms "Went well", "Try next", "Habit to practise".
- Cipher bench (`Bench.tsx`): heading "Cipher bench". Disclosures: "Shift tester" (buttons "Shift back one less", "Shift back one more"), "Letter counts" (empty text "No letters in this text."), "Alphabet table", "5×5 letter grid" (with the grid's label).
- Codebook (`Codebook.tsx`): heading "Your codebook". Next-step line: "You are at the top level.", "One more clean solve reaches level {n}.", or "Two clean solves in a row reach level {n}.". Note: "A clean solve is the right method and message with at most one hint. Missing a message at your level can move you down.". Per level: "Level {n}: {title}", the tag "you are here", and per method: "decoded {n} of {n}, named {n}" or "not tried yet". Footer: "Counts first checks only. This record is not tied to a skill. It is shared across all your skills, because codebreaking is general practice.".

**States**

- Empty (no case): the starter card, the status line if any, and the worked example.
- Loading (writing or opening a case): the status line names the step. The current case stays on screen.
- Loading (checking, hinting, or debrief): the status line names the step. The answer stays.
- Error (a request fails): the alert "Something went wrong. Your work is kept. Try again." or the message from the action. The typed work stays.
- Error (case no longer valid): "This case can no longer be checked. Open a new case."
- Success (checked): the result card with the verdict and the next steps.

**Actions**

- "New AI case" / "Ready-made case": opens a case at the chosen level. The first press on an open case with work in it asks for a second press.
- "Check": checks the method and the answer. Only the first check counts.
- "Hint ({n} left)": asks for the next hint. Up to three hints per case.
- "Show solution": shows the solution. Counts as the case's one counted outcome when it is the first, and the case is not counted as solved.
- "Use as my answer": copies the worksheet letters into the decoded-message box.
- "Clear sheet": clears the worksheet letters.
- "Next AI case" / "Next ready-made case": opens the next case at the same kind.
- "Get AI debrief": asks for the debrief. Shown once per closed case.
- Cipher bench: shift buttons and the disclosures change only the bench.

**Data on this page**

- The progress record (read at page load), and the case in this browser (kept while open). See `data.md`.
