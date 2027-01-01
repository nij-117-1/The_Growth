# Word of the Day: flow

## Order of pages and steps

1. Open `/linguistic/word-of-the-day`. The pair bar, the options disclosure, the note, and "Show today's word" are shown on the left (desktop) or first (phone).
2. On the right (desktop) or after the form (phone): the result. If nothing is saved yet, the empty state and an example word are shown.
3. **Show today's word**: the word is found for today or made. While it is made: "Choosing today's word…".
4. **The word**: its meaning, how to say it, the example, the collapsed details, the export and result actions, then **Now you use it**.
5. **Now you use it** (optional): write one sentence with the word; **Check my sentence** gives feedback (Well used, Almost there, Try again).
6. **Past words** and **Last 7 days** (optional): open an earlier word; it becomes the result.
7. **Save word** (optional): saves the word to My Words.

Branches:

- Pair not chosen → "Show today's word" is disabled.
- Saved word is from another day → "This word is from {date}." is shown above it, with "Press “Show today's word” for a current one."
- Saved word is in another language from the current pair → "This is a {language} word." is shown above it.

## Page 1: Word of the Day (`/linguistic/word-of-the-day`)

### Identity

- Route: `/linguistic/word-of-the-day`.
- Source: `webui/src/app/(authenticated)/linguistic/word-of-the-day/page.tsx` (server component), which renders `features/linguistic/word-of-the-day/components/pages/WordOfTheDayPage.tsx` (client).
- Route group `(authenticated)` is not in the URL.

### Purpose

Give one useful word each day, explain it, and let the learner use it.

### Layout regions

1. Pair bar (`ToolLanguagePair`).
2. Header: "Word of the Day" and its description; a draft status control.
3. Form: the options disclosure, the note, and the submit button.
4. History slot (under the form, in the form column): the seven-day strip, and the sample word when there are no words yet.
5. Result: the message about older or other-language words; the word card; the past words disclosure; or the empty state.

### On-screen text

**Header**

- "Word of the Day"
- "Learn one word a day in your target language: hear it, understand it, use it in a sentence, and recall it later."
- Busy: "Choosing today's word…"
- Back label on small screens: "Back to choices"; result label: "View word" or "View past words".

**Options**

- Disclosure: "Choose a style or theme (optional)".
- "Word style" with Random, Basic, Academic, Poetic, Slang.
- "Theme" with Random, Nature, Technology, Food, Travel, Emotions, Art, Science, Everyday life, and "Other / Custom" (placeholder "e.g. Ocean").
- "Special request" (placeholder "e.g. only words with no direct English translation").

**Note and button**

- "AI-generated. The model receives your language pair, today's date, your past words (to avoid repeats) and these choices. Same choices, same word until tomorrow."
- Button: "Show today's word".

**Notices**

- "This word is from {date}." or "This is a {language} word.", then "Press “Show today's word” for a current one."

**Empty result**

- "No word yet"
- "Press “Show today's word” to get one. You get its meaning, how to say it and an example, then write your own sentence with it."
- Example card: "Example, not today's word"; the sample word "木漏れ日" with "komorebi" and "sunlight filtering through leaves"; sample sentence "公園で木漏れ日を浴びた。" with "I stood in the sunlight in the park."; "You then get how to say it, when to use it and related words, and a box to write your own sentence."

**Word card (`WordOfTheDayResult.tsx`)**

- Meta line: language and date.
- The word (large), "Listen" (label "the word"), "Save word".
- Reading; translation.
- Meaning (markdown text from the model).
- "How to say it" (section).
- Example (quoted) with its translation and "Listen".
- Collapsed details: "When to use it", "How the word is built", "A short history", "Related words".
- "AI-generated. Check anything important in a dictionary."
- Result actions (copy and download, from the shared component).

**Now you use it (`PracticeBox.tsx`)**

- "Now you use it"
- "Write one sentence with {word}. It is sent to the AI model for feedback and is not saved."
- Button "Check my sentence" (pending "Checking…").
- Error: "Could not reach the server. Your sentence is kept; try again."
- Verdicts: "Well used", "Almost there", "Try again".
- Corrected sentence with "Listen" (label "corrected sentence").

**Past words**

- "Past words: do you remember them? ({n})"
- Each entry: the word, and "Open" (with the word as hidden text).

**Last 7 days**

- "Last 7 days"; "{n} of 7 days · {n} word(s) so far"; strip label "Days with a word are marked".

### States

- **Empty**: "No word yet" card and the example (past words empty).
- **Loading**: "Choosing today's word…" with a stop control; the button shows the same text.
- **Error**: the message under the actions (`FormActions`). The input is kept (form saved in the browser).
- **Success**: the word card, the practice box, and the past words.
- **Practice error**: "Could not reach the server. Your sentence is kept; try again."

### Actions

- "Show today's word": finds today's word for the options or makes one. No confirm. A saved word is returned without a model call.
- Option changes: kept in the browser; they change which word is asked for, not the word already saved for today.
- "Save word": adds to My Words. "Saved" links to `/linguistic/words`.
- "Listen": reads the word, example or corrected sentence aloud.
- "Check my sentence": sends the sentence for feedback. Not saved.
- "Open" (past words): shows that word as the result.
- "Press “Show today's word”…": asks for the current word.

### Data on this page

See `data.md`: the daily store, the form, and My Words entries.
