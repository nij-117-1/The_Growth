# Steganography Lab: flow

## Pages and order

1. **Steganography Lab** at `/think/codes/stego`. The only page. Three tabs inside it.

Order a person follows:

1. Open the lab. The Find tab shows the first message of eight.
2. Read the message. Optional: turn on "Invisible characters" or "Line endings" to see hidden marks.
3. Press "Clean" or "Hidden" to call it. The answer shows at once, with the lens hint for the message's method. Press "Next message".
4. After the eighth call, press "See results". The score is saved and the record updates.
5. Press "New set" for eight more messages (the current set is lost; see Open questions).
6. Optional: press "Hide one yourself" to try the Hide tabs.
7. In Hide in text, type a secret. Read "What people see" and "What an inspector sees". Copy the result.
8. In Hide in picture, type a secret, use the sample cover or pick a PNG, press "Hide in this picture" or "Hide in a new picture", then "Download cover.png". Use "Check a picture" to read a picture back.

Branches:

- **Call already made on a message**: the answer stays; "Next message" moves on to the next open message.
- **Save fails**: "Your score was not saved. Try again." with "Save again". The set stays on screen.
- **Picture cannot be read**: "That file is not a picture this browser can read. Your cover is unchanged."; or "This file could not be read. Use a PNG picture."
- **No canvas support**: "This browser cannot draw the picture."
- **Picture has no readable secret**: "No readable hidden message. The picture may be clean, or it was saved as a lossy format."
- **Subject switch**: the lab is re-drawn for the new subject, so the other subject's record is not on screen.

## Page spec: Steganography Lab (`/think/codes/stego`)

### Identity

- Route: `/think/codes/stego`.
- Source: `webui/src/app/(authenticated)/think/codes/stego/page.tsx` (server component). Client: `webui/src/features/gym/stego/components/StegoLab.tsx`.
- Route group `(authenticated)` is removed from the address.
- Metadata title: "Steganography Lab | Mind Gym".

### Purpose

Train the person to spot a hidden message in ordinary text or a picture, and to make one, so that the skill is noticing that something is there.

### Layout regions

1. Header: the title "Steganography Lab", the link "Back to Codebreaker", and the intro.
2. Tab bar (three tabs) labelled "Steganography modes".
3. The active tab's panel.

The Find tab is two columns on wide screens: the message and its calls on the left (wider), the record on the right (narrower). On phones it is one column, with the record after the set.

### On-screen text

Header:

- Title: "Steganography Lab"
- Link: "Back to Codebreaker" (to `/think/codes`).
- Intro: "Encryption scrambles a message. Steganography hides that there is one, so the skill is spotting it."

Tabs: "Find hidden", "Hide in text", "Hide in picture".

Find tab:

- Heading: "Find the hidden messages"; region label "Find hidden messages".
- Progress list, labelled "Progress through this set", one cell per message.
- Lens group labelled "Lenses": "Invisible characters" and "Line endings".
- Question: "Is something hidden in it?"
- Calls: "Clean" and "Hidden".
- Answer line: "Correct" or a wrong-answer line with the lens hint. The hints are:
  - Invisible characters: "Invisible characters" lens hint, "Turn on the invisible-character lens. A long run of 0 and 1 marks carries data."
  - Trailing spaces: "Turn on the line-ending lens. Spaces and tabs on line after line are a pattern."
  - Clean: "One odd character is not a message. Ask whether it has an ordinary job."
- Buttons: "Next message"; "See results" after the eighth; "New set".
- Hint link: "Hide one yourself" (after scoring, to the Hide in text tab).
- Save status: "Saving your score…", "Score saved.", "Save again", and "Your score was not saved. Try again."
- Record: the saved sets and the tally by method. The method names are "Invisible characters", "Trailing spaces" and "Clean messages".

Hide in text tab:

- Heading "Hide a message in text"; region label "Hide a message in text".
- Explanation: "The secret is written in invisible characters after the first letter of the cover text."
- Cover text (sample): "Delivery is confirmed for Thursday. Please keep the side gate open until the van has left."
- Secret example: "MEET AT NOON".
- Result area: "Result", with the hint "Type a secret, such as MEET AT NOON, and the result appears here." when empty.
- Panels: "What people see" (the result as an ordinary message) and "What an inspector sees" (the result with the invisible characters shown).
- "Copy result", region label "Result text".
- Copy status: "Copied. Paste it somewhere to see that it looks ordinary." or "Copy failed. Select the result text and copy it by hand."
- Error: "Could not hide that message."

Hide in picture tab:

- Heading "Hide a message in a picture"; region label "Hide a message in a picture".
- Field "Secret" (example secret "MEET AT NOON").
- Cover: "Cover picture: sample", with the options "Hide in this picture" and, after a hide, "Hide in a new picture".
- Result: "Hidden. Save it as PNG. A JPEG, or a screenshot that re-compresses it, destroys the secret." with "Download cover.png".
- "Check a picture" (reads a picture back).
- Errors: "That file is not a picture this browser can read. Your cover is unchanged."; "This browser cannot draw the picture."; "This browser could not save the picture."; "Could not hide that message."; "No readable hidden message. The picture may be clean, or it was saved as a lossy format."; "This file could not be read. Use a PNG picture."

### States

- **Loading**: the page is drawn on the server; the record shows nothing until it is loaded.
- **Empty (no record)**: the Find set starts at the first message; the record is empty.
- **Playing**: each call shows its answer at once; the progress cells update.
- **Saving**: "Saving your score…".
- **Error (save)**: "Your score was not saved. Try again." with "Save again"; the set stays.
- **Error (picture)**: the messages above; the cover is not changed.
- **Success**: "Score saved."; the record and the tally update.

### Actions

- "Clean" / "Hidden": records the call for this message. Not destructive; a call can be made only once per message, and the answer is shown at once.
- "Next message": moves to the next open message.
- "See results": scores the set and saves it.
- "New set": starts eight new messages. It discards the current set without a confirm.
- "Hide one yourself": switches to Hide in text.
- "Copy result": copies the result text. Local only.
- "Hide in this picture" / "Hide in a new picture": builds the picture in the browser. Local only.
- "Download cover.png": downloads the picture. Local only.
- "Check a picture": reads a picture in the browser. Local only.
- "Save again": saves the same set again.

### Data on this page

See [data.md](data.md). Only finished Find sets are saved.
