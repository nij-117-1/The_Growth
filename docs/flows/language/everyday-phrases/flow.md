# Everyday Phrases: flow

## Order of pages and steps

1. Open `/linguistic/everyday`. The pair bar, the heading, the place list, and (empty) place area are shown.
2. If a first place is suggested, "Start with {place}" is shown. Otherwise the text that begins "Choose a place from the list." is shown.
3. **Open a place** (`?place=<id>`): the set loads once. While it loads: "Getting {place} ready…".
4. The set appears: manners tip, then the sections: "Phrases to say", "Replies you may hear, and what to say back", "Words" (collapsed), "Signs and labels" (collapsed).
5. **Check yourself**: "Start the check" → six questions → a result with "Next stop" and "Try again".
   - Each question: choose one of four meanings. A wrong choice is saved as a mistake. The answer shows "Correct." or "It means: {meaning}".
   - At the end, the finished practice is saved (and the place is marked practised).
6. **Practise this scene** or **Make a fresh set** (optional).

## Page 1: Everyday Life (`/linguistic/everyday`)

### Identity

- Route: `/linguistic/everyday` (optional query `place`).
- Source: `webui/src/app/(authenticated)/linguistic/everyday/page.tsx` (server component), which renders `features/linguistic/everyday/components/EverydayPage.tsx` (client).
- Route group `(authenticated)` is not in the URL.

### Purpose

Prepare and check one real place at a time, and move through the places in order.

### Layout regions

1. Pair bar (`ToolLanguagePair`).
2. Header: heading and one sentence of description (hidden on small screens once a place is open).
3. Left column (desktop) or first view (phone): progress line, list of twelve places, "Snap something here".
4. Right column (desktop) or second view (phone): the place's header, the sections, the self-check, and buttons.

### On-screen text

**Header (`EverydayPage.tsx`)**

- "Everyday Life"
- "Pick a place. Learn what to say, what you will hear and what to say back, then check yourself."

**Empty place area**

- "Choose a place from the list. For example, “Café and restaurant” teaches you to order, ask about food and pay. New learners can start at the top." (the full text as shown)
- Button: "Start with {place title}"

**Place list (`PlaceList.tsx`)**

- Progress: "{n} of 12 places practised".
- Each place: its title, then "Practised" (if done) and the line "You can {canDo}" (done) or "Learn to {canDo}" (not done).
- "Snap something here" (link to Snap).

**Place header (`PlaceDetail.tsx`)**

- "Learn to {canDo}."
- "AI-generated, so check anything important. The place, your language pair, level and goal are sent to an AI model."
- Loading: "Getting {place title in lower case} ready…"
- Error: the message, then "Try again" (only when no set is loaded).

**Set**

- Manners: "Manners: " followed by the tip.
- Sections: "Phrases to say"; "Replies you may hear, and what to say back"; "Words" (collapsed, with the count); "Signs and labels" (collapsed, with the count).
- Collapsible sections show "Show" and "Hide".
- Reply answers are labelled "You can say".
- Each line: the text, its reading, its meaning, "Listen" (button), and "Save word" (button, then "Saved").

**Self-check (`SelfCheck.tsx`)**

- "Check yourself"
- Intro: "Hear or see a line and pick what it means. Finishing marks this place as practised."
- "Start the check"
- Question: "Question {n} of {total}: what does this line you hear mean?" (for heard lines) or "Question {n} of {total}: what does this text mean?" (for signs and words).
- "Play line" (heard lines); "No sound? Show the text" (a disclosure that shows the text).
- Choices group label: "Meanings".
- Feedback: "Correct." or "It means: {meaning}" (the meaning of the line).
- Buttons: "Next" (or "Finish" on the last question).
- Result: "You got {right} of {total}." and, if any were missed, " The ones you missed are now in My Words for review."
- "Next stop" box with the next place and "Go to {title}".
- "Try again"

**Buttons under the set**

- "Practise this scene"
- "Make a fresh set"

### States

- **Empty (no place)**: the text and the "Start with" button above.
- **Empty (no pair)**: "Choose a language pair above to prepare {place title}."
- **Loading**: "Getting {place} ready…" with a spinner; the header and list stay.
- **Error**: an alert with the message; "Try again" if no set is shown.
- **Success (set)**: the sections, check, and buttons.
- **Quiz (question)**: the question, the play or text, four choices. After a choice, the right answer is green and a wrong choice red.
- **Quiz (result)**: "You got {n} of {total}." and "Next stop".

### Actions

- "Start with {place}" / a place in the list: opens that place. Opening a place for the first time creates its set (model call).
- "Listen" / "Play line": reads the line aloud.
- "Save word" (per line): saves the line to My Words; "Saved" links to `/linguistic/words`.
- "Show" / "Hide" (sections): open or close the section.
- "Start the check": starts six questions. No confirm.
- A choice: marks the answer at once; a wrong choice is saved as a mistake.
- "Next" / "Finish": moves on; "Finish" saves the practice and refreshes the list.
- "Make a fresh set": asks the model for a new set and replaces the saved one. No confirm. The old set is not kept.
- "Try again" (result): starts the check again.

### Data on this page

See `data.md`: the stored set, mistakes, practice entries, and saved words.
