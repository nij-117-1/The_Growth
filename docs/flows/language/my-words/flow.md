# My Words: flow

## Order of pages and steps

1. Open `/linguistic/words`. The pair bar is shown, then the page.
2. If no pair is chosen: the empty state "Your saved words will appear here" is shown. Stop.
3. If the chosen language has no saved words: the "No {language} words saved yet" state. Stop.
4. Otherwise the page shows the review panel (left on desktop, top on phones) and the saved list.
5. **Review** (optional): "Review {n}" starts a round of up to 15 due words.
   - Each card: prompt → "Show answer" → "I knew it" or "Not yet" → next card.
   - At the end: a summary and one of: "Review {n} more", "Back to my words", or the "next word" line.
6. **Remove** (optional): the trash icon on a word removes it; a toast offers **Undo**.
7. **Search** (optional): typing filters by text, meaning and reading.
8. **Show more** (optional): adds 50 more words to the list.

## Page 1: My Words (`/linguistic/words`)

### Identity

- Route: `/linguistic/words`.
- Source: `webui/src/app/(authenticated)/linguistic/words/page.tsx` (server component), which renders `features/linguistic/words/components/MyWordsPage.tsx` (client).
- Route group `(authenticated)` is not in the URL.

### Purpose

Show what is due, start a review round, and let the learner look up, remove or restore saved words.

### Layout regions

1. Pair bar (`ToolLanguagePair`).
2. Page header: icon, "My Words", description.
3. Review panel (`aside`, labelled "Review"): count, button, two figures, and a note.
4. Saved list (`section`, labelled "Saved words"): search box, then the rows, then "Show more".

### On-screen text

**Header**

- "My Words"
- "Words you saved, brought back just before you are likely to forget them."

**Not chosen (empty state)**

- "Your saved words will appear here"
- "Save a word from Word of the Day, a sentence, an idiom or a lesson."
- "It comes back just before you are likely to forget it."
- "Say whether you knew it, and the next review moves later."

**No saved words for the language**

- Title: "No {language} words saved yet"
- Buttons: "Get today's word", "Sentence of the day"
- Text: "Example: Word of the Day gives you one {language} word with its meaning. Press “Save word” and it appears here, ready to review straight away."

**Review panel**

- Count, then "word ready to review" (one) or "words ready to review" (other).
- Button: "Review {n}" (n is at most 15).
- When nothing is due: "Nothing is due." followed by "The next word comes back {when}." (when a next word exists) or "Save more words to fill this up." (when none exists).
- Figures: "Coming up" (words not due), "Well known" ("{n} of {total}").
- Note: "A word is well known after you recall it correctly three times in a row. The dots on each word show its memory stage."

**Saved list**

- Search: label "Search my words", placeholder "Search my words…".
- No match: "No word matches “{query}”."
- Row: the word (with reading), the meaning, the status ("Due now", or "in 3 h" style), the five dots (label "Memory stage {n} of 5"), and the source label.
- Buttons: "Read {word} aloud" (listen), "Remove {word}" (trash).
- "Show more" (adds 50).

**Toasts**

- Removed: `Removed "{word}"` with **Undo**.
- Errors: the message from the server, or "Could not reach the server. Try again."

**Review round (`ReviewRound.tsx`)**

- "Word {n} of {total}", "From {source label}".
- Prompt for a new word: "What does this mean?"; for a word with stage 2 or more: "How do you say this in {language}?"
- "Say it in your head or aloud, then show the answer.", "Show answer".
- After reveal: "Did you know it? Your answer sets when this word comes back.", "Not yet", "I knew it", "Saving your answer…".
- "Stop for now".
- Summary: "Round done. You knew {k} of {n}." Then either "{n} word(s) is/are still ready. Words you missed stay ready for another try.", "Nothing else is ready. The next word comes back {in …}.", or "Nothing else is scheduled yet. Save more words to keep going." Buttons: "Review {n} more", "Back to my words".

### States

- **Empty (no pair)**: the empty state above.
- **Empty (no words)**: "No {language} words saved yet" with two buttons.
- **Loading**: the page is server-rendered; the remove and answer actions show no spinner. The "Saving your answer…" text shows during an answer.
- **Error**: a failed remove shows a toast with the server message. A failed answer shows the message in a line under the card ("Could not save your answer. Try again." when the call itself fails). The card stays on screen.
- **Success (round)**: summary above. Success (list): the list updates at once.

### Actions

- "Review {n}": starts a round with the first 15 due words. No confirm.
- "Show answer": reveals the answer. No save.
- "I knew it": records a correct answer; the word moves to the next stage and its next review moves later.
- "Not yet": records a miss; the word goes back to stage 0 and is due again straight away.
- "Stop for now": leaves the round; answers already given are kept.
- Trash icon: removes the word at once. **Undo** (in the toast) restores it with its history.
- "Listen" / "Read {word} aloud": reads the word aloud in the browser.

### Data on this page

See `data.md`: the saved word record and the review fields.
