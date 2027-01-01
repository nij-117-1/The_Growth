# Sentence of the Day: flow

## Order of pages and steps

1. Open `/linguistic/sentence-of-the-day`. The pair bar, the Situation and Level fields, the note, and "Get today's sentence" are shown on the left (desktop) or first (phone).
2. On the right (desktop) or after the form (phone): the result. If nothing is saved yet, the empty state and an example are shown.
3. **Get today's sentence**: the sentence is found for today or made. While it is made: "Choosing today's sentence…".
4. **Stage 1, guess**: "Read it aloud and guess what it means. Then check." → **Show meaning**.
5. **Stage 2, study**: the natural translation, the word-for-word line, grammar, culture, the "Change one word" list, and **Say it from memory**.
6. **Stage 3, say it from memory**: the meaning is shown; type the sentence → **Check** → "Correct. You have it." or "{n} of {total} words. Underlined words were missed or different." → **Show the sentence** (to reveal).
7. **Mark as practised** (optional, once): "Done saying it? Mark it to count toward your last 7 days." → "Practised. It counts toward your last 7 days."
8. **Earlier sentences** and **Last 7 days** (optional): open an earlier sentence; it becomes the result.

Branches:

- Pair not chosen → "Get today's sentence" is disabled.
- Sentence from another day → "This sentence is from {date}. Press “Get today's sentence” for a new one."
- Mark needs today's date to be known; until then the button is not usable.

## Page 1: Sentence of the Day (`/linguistic/sentence-of-the-day`)

### Identity

- Route: `/linguistic/sentence-of-the-day`.
- Source: `webui/src/app/(authenticated)/linguistic/sentence-of-the-day/page.tsx` (server component), which renders `features/linguistic/sentence-of-the-day/components/pages/SentenceOfTheDayPage.tsx` (client).
- Route group `(authenticated)` is not in the URL.

### Purpose

Give one useful sentence a day and help the learner hear it, understand it, and say it from memory.

### Layout regions

1. Pair bar (`ToolLanguagePair`).
2. Header: "Sentence of the Day" and its description; the draft status control.
3. Form: "Situation", "Level", the note, and the button.
4. History slot (under the form, in the form column): the seven-day strip, and the example sentence when there are no sentences yet. Earlier sentences are listed here too.
5. Result: the date notice, the sentence card, the earlier sentences disclosure; or the empty state.

### On-screen text

**Header**

- "Sentence of the Day"
- "One useful sentence a day in the language you are learning: hear it, guess it, understand it, then say it from memory."
- Busy: "Choosing today's sentence…"
- Back label on small screens: "Change options"; result label: "View sentence" or "View earlier sentences".

**Form**

- "Situation": Random, Business, Casual, Literary, Romantic, Travel.
- "Level": Random, Beginner, Intermediate, Advanced, Native Level.
- Note: "The same choices give the same sentence all day. Change one for a different sentence. The AI model receives your language pair, the date, these choices, and your active study subject if you set one." (See README Open questions on the subject part.)
- Button: "Get today's sentence".

**Empty result**

- Card text: "Press “Get today's sentence”. You get one sentence to hear, understand, and remember."
- Example: label "Example (Spanish)"; "Me estás tomando el pelo."; "You’re pulling my leg."; "Word for word: you are taking my hair."

**Date notice**

- "This sentence is from {date}. Press “Get today's sentence” for a new one."

**Sentence card (`SentenceOfTheDayResult.tsx`)**

- Meta line: "AI-generated", language, Situation label, Level label, date ("Today" when it is today), and "Practised" when marked.
- The sentence (large), "Listen" (label "sentence"), "Save word".
- Stage 1: "Read it aloud and guess what it means. Then check." and "Show meaning".
- Stage 2: the natural translation; "Word for word: {literal}"; section "Grammar"; section "Culture and when to say it"; section "Change one word" (each option with a listen control); "Say it from memory".
- Stage 3 (`RecallPractice.tsx`): heading "Say it from memory"; the meaning; the label "The sentence in {language}" (or "the language you are learning" when no language); button "Check" and "Show the sentence"; the check line "Correct. You have it." or "{n} of {total} words. Underlined words were missed or different."; "Done saying it? Mark it to count toward your last 7 days."; "Mark as practised" (pending "Saving…"); "Practised. It counts toward your last 7 days.".

**Earlier sentences (`SentenceHistory.tsx`)**

- "Earlier sentences ({n})"; each entry shows the sentence (two lines at most) and the date in hidden text; buttons "Show" or "Showing" (for the one on screen).

**Last 7 days (`PracticeWeek.tsx`)**

- Heading "Last 7 days"; the strip label "The last 7 days, oldest first"; each day labelled "said from memory", "sentence given", or "no sentence".

### States

- **Empty**: "Press “Get today's sentence”…" card and the example.
- **Loading**: "Choosing today's sentence…" with a stop control; the button shows the same text.
- **Error**: the message under the form actions; the choices are kept.
- **Success**: the sentence card and history.
- **Recall**: the check line as above; an empty attempt cannot be checked.
- **Mark error**: the message under the practice area.

### Actions

- "Get today's sentence": finds or makes today's sentence. No confirm. A saved sentence returns without a model call.
- Form choices: kept in the browser; they apply to the next request only.
- "Show meaning": reveals stage 2.
- "Say it from memory": opens stage 3.
- "Check": checks the typed sentence in the browser; nothing is sent or saved.
- "Show the sentence": shows the sentence again after the check.
- "Mark as practised": saves the day once. No confirm; pressing again does not move the day.
- "Save word": adds the sentence to My Words.
- "Show" (earlier sentence): shows it without a model call.

### Data on this page

See `data.md`: the stored sentences, the form, and the practice marks.
