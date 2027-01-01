# My Words

Catalogue purpose: "Review the words you saved with spaced repetition."

## Summary

My Words is the learner's list of words and phrases to remember. Items get there from other Linguistic tools (the **Save word** button), or automatically when a wrong answer is corrected. The page shows how many saved words are ready to review now, starts a review round of up to fifteen words, and lists every saved word for the chosen language with the time until its next review and a five-dot memory stage.

Terms used here:

- **Saved word**: one item in the list, with its language, text, meaning and review state. The word "word" also covers phrases and sentences.
- **Due** (**Due now** on screen): the review time has passed.
- **Memory stage** (the dots): 0 (new) to 5 (strongest). It goes up by one for each correct answer on time and drops to 0 after a miss.
- **Well known**: a word at stage 3 or higher.
- **Review round**: a run of cards. Each card shows a prompt, the learner reveals the answer, then says "I knew it" or "Not yet".

## Where it is reached

- Navigation board: Language → "Start here" → **My Words** (`webui/src/features/navigation/lib/app-categories.ts`, the bare path `/linguistic/words`).
- URL: `/linguistic/words`. Page file: `webui/src/app/(authenticated)/linguistic/words/page.tsx`.
- Page title on screen: **My Words** (`PageHeader`). Browser title: "My Words | Linguistic".
- Linked from: the Linguistic hub's next-steps card "Review {n} due" (`webui/src/features/linguistic/language-profiles/components/HubNextSteps.tsx`), and the **Saved** state of every Save button (`webui/src/features/linguistic/words/components/SaveWordButton.tsx`).
- Redirects from old addresses: none found.

## Sub-apps, tabs, and modes

- **Review round** (inside the page): a mode that replaces the list while it runs. It shares the review round component with the Daily Language Lesson's Review step. It does not have its own page.

## Access

- The `(authenticated)` layout runs `requireAccountReady()` and `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`). Its answer action also calls `validateIdentity()` directly (`webui/src/features/linguistic/words/actions/words.ts`), and the store reads the user through `getCurrentIdentity()`.
- Without a chosen pair, the page shows the pair bar ("Choose a language pair before using this tool.", "Choose a pair") and the empty state "Your saved words will appear here", but no list.
- Every word is stored against the signed-in user and is shown only for the chosen target language (the list filters on the language).

## Exits and outcomes

- **Get today's word** → `/linguistic/word-of-the-day`.
- **Sentence of the day** → `/linguistic/sentence-of-the-day`.
- Nothing else leaves the page. The Save button on other tools returns "Saved", which links back to `/linguistic/words`.

## Open questions

- **Idiom lesson field.** The saved-word record has an optional `lesson` field ("The whole idiom lesson, so it can be reopened"). It is written by the Idioms page (`/linguistic/idioms`, not a catalogue app). This app only reads it back. Not opened here.
- **Mistake corrections from Sounds.** A wrong answer in Sounds and Script adds the letter to My Words as a word (the `numbers` activity is the only one excluded in `memory/store.ts`). Check whether this is wanted.
- **Language filter.** The list shows only the chosen target language. Words saved in another pair are kept but hidden. Not checked whether the learner can see them anywhere else.
- **Read only, not run.** Layout at phone widths, the audio playback, and the toast undo were not run. Checked by reading the code only.

## Index

- `architecture.md`: parts, server and browser split, request path, connections.
- `flow.md`: the page, the review round, and each state.
- `design.md`: layout, patterns, colour roles, and exceptions.
- `data.md`: the saved word record, the schedule, and lifecycle.
- `requirements.md`: numbered requirements with status and source.
