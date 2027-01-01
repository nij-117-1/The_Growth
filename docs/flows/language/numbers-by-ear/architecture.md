# Numbers by Ear: architecture

This page has three kinds of code: the page and its browser components, pure rules that check answers and build values, and server-only code that saves results and calls the AI model for the optional reference.

## The parts

All paths are under `webui/src/`.

- **Route page**: `app/(authenticated)/linguistic/numbers/page.tsx`. A server component. It sets the metadata and the page title, then renders `NumbersPage`.
- **Linguistic layout**: `app/(authenticated)/linguistic/layout.tsx`. A server component. It reads the learner's saved language pair once and provides it to every Linguistic tool through `LanguagePairProvider`. It also shows the **Ask** assistant on every Linguistic page.
- **NumbersPage**: `features/linguistic/numbers/components/NumbersPage.tsx`. A client component. It holds the selected mode (number, price, time, date or phone), shows the mode buttons, and places the drill and the reference side by side. It also shows the "not available" message for a language with no speech tag.
- **NumberDrill**: `features/linguistic/numbers/components/NumberDrill.tsx`. A client component. It runs one round of five questions: it asks, plays the question, takes the typed answer, checks it, records misses and practice, and shows the result and review.
- **Reference**: `features/linguistic/numbers/components/Reference.tsx`. A client component. It holds the "How to say numbers" panel. It calls the server action on a button click and shows the sections.
- **useVoice**: `features/linguistic/numbers/components/useVoice.ts`. A client hook. It reports whether the browser can speak the language: `ready`, `missing`, `unknown` (the list of voices is empty) or `unsupported`.
- **Values**: `features/linguistic/numbers/lib/values.ts`. Pure. Makes a random value for a mode and level, writes it as text with the language's own formatting, and gives the fixed example for the start card.
- **Check**: `features/linguistic/numbers/lib/check.ts`. Pure. Converts other digit scripts to 0 to 9, reads amounts, times, dates and phone digits, and says whether an answer is right or complete.
- **Round**: `features/linguistic/numbers/lib/round.ts`. Pure. Works out the five progress steps, the number right, and the list of misses.
- **Reference schema and instructions**: `features/linguistic/numbers/lib/prompt.ts`. The data shape the model must return and the instruction text. Server-side only in use.
- **Reference action**: `features/linguistic/numbers/actions/reference.ts`. A server action, `loadNumberReferenceAction(fresh)`. It checks the learner, reads the saved reference or asks the model, and saves the result.
- **Shared engine**: `features/linguistic/shared/run.ts`. Server-only. Takes the learner's pair, level and goal from the server, calls the model, and turns errors into messages the learner can read.
- **Shared cache**: `features/linguistic/shared/cache.ts`. Server-only. Keeps generated content per learner so it is reused.
- **Learner memory actions**: `features/linguistic/memory/actions.ts`, with the store in `memory/store.ts` and the rules in `memory/memory.ts`. Server actions `recordMistakeAction` and `recordPracticeAction` are called from the drill.
- **Language pair store**: `features/linguistic/language-profiles/lib/profiles-store.ts`. Server-only. Gives the chosen pair, level and goal for the learner.
- **Read aloud**: `features/voice/lib/speaker.ts` (plays audio or the browser voice, one passage at a time), `features/voice/lib/speech-lang.ts` (turns a language name into a language tag), and `features/voice/components/ListenButton.tsx` (the **Listen** button used in the reference).
- **Tests beside the code**: `lib/numbers.test.ts`, `lib/rules.test.ts`, `lib/round.test.ts`. Not read for this doc.

## Server and browser split, and why it matters

- **In the browser**: the random values, the spoken text, the voice, the check of each typed answer, the round progress and the result. Nothing is sent to the server to check an answer. The browser knows the correct answer, so checks are made on the learner's device.
- **On the server**: the language pair (taken from the learner's saved profile, never from the browser), the save of a miss and of a finished round, and the AI reference.
- **Why it matters**:
  - The server does not check answers. The save actions accept whatever text the browser sends for the mistake (`wrong` and `right`). The server only checks the shape of the input, and it chooses the language from the saved pair. So a learner's own records can contain text the server did not check.
  - Random values are made in the browser, so they are not stored and cannot be replayed from the server.
  - Spoken text for the drill does not leave the device, because the drill always uses the browser voice.

## Request paths

Text flow for a wrong answer in the drill:

```text
Learner presses Check
  → NumberDrill checks the answer in the browser (check.ts)
  → Miss: the page plays the right answer slowly (browser voice)
  → recordMistakeAction (server action, from the browser)
  → engineAction → recordMistake (memory/store.ts)
  → language comes from the saved pair on the server
  → learner memory file is read, changed and written (one lock, atomic write)
  → result shows "Not quite." in the browser; nothing waits on the save
```

Text flow for the fifth answer of a round:

```text
Learner presses Check on question 5
  → recordPracticeAction (server action)
  → recordPractice → learner memory (practice list) → activity log entry
```

Text flow for the reference:

```text
Learner presses "Show the reference"
  → loadNumberReferenceAction(false)
  → getEnginePair reads the saved pair (server)
  → cachedContent: a saved copy for this pair and level is returned if present
  → if not saved: runEngine → getLlmForCurrentUser → runStructured → model returns the schema
  → saved copy is written to the learner's cache file, newest kept (max 100 entries)
  → Reference shows the sections
```

"Regenerate" uses the same path with `fresh` set to true, so the model is asked again and the saved copy is replaced.

## Connections to other apps

- **Language pair**: chosen on the Linguistic page (`/linguistic`). This page cannot be used until a pair is chosen.
- **Learner memory**: the misses and practice are the same memory that other Linguistic tools write to. The mistakes list is one list for all tools, capped in total.
- **Activity log**: a finished round is written as one entry, so it counts on the activity dashboard.
- **My Words**: not written by this app for numbers. The code has a list of activities that never add words, and `numbers` is on it.
- **Assistant**: the Linguistic layout also shows the **Ask** assistant on this page. It is not part of this app.

## AI and external calls

**The reference (AI call on the server)**

- **Trigger**: only when the learner clicks **Show the reference** or **Regenerate**. The page does not call the model on load.
- **What runs**: on the server, the learner's configured model profile (`getLlmForCurrentUser`) is used with a forced tool call that must return the reference schema (`number_reference`). Temperature is 0.2.
- **What user data is sent to the model**: the native language, the target language, the CEFR level, and the learner's goal (or "Everyday life" if none is set), plus the fixed instructions. The page says so: "Optional AI help. Your language pair, level and goal are sent to the model."
- **What comes back**: sections with a title, an explanation, and examples. Each example has the digits (`written`), the words in the target language (`words`), and a romanised reading (`reading`, empty for Latin scripts).
- **On failure**: the message is shown in an alert. If the learner had a reference already on screen, it stays. The possible messages are listed in `README.md` under Open questions.
- **Label**: the saved output is labelled "AI-generated and saved. Check anything that looks odd."

**Read-aloud of the reference examples (external speech when set up)**

- **Trigger**: a **Listen** button on each example in the reference.
- **What runs**: if the learner's speech setup is on, the example text goes to `/api/voice/speak`, which uses the learner's text-to-speech endpoint. Otherwise the browser voice is used.
- **What the learner sees on failure**: a toast with the error text, or "Could not read this text aloud." if there is no text.

**The drill (no AI, no external call)**

- Questions are spoken by the browser voice only. Nothing leaves the device for speech.

**Personal data**

- Personal data is stored: the typed answers that were wrong, the learner's goal, and the level. The AI call sends the goal and level. The `eu-compliance-review` skill applies to this app (personal data and model calls are involved).

## Failure handling in the server actions

- A failed save or reference call returns a result with a message, not an exception. For the reference, a failure shows the message in an alert.
- A failing save does not stop the learner. The result is shown in the browser first, and the save runs in the background with any error ignored (`.catch(() => {})`).
