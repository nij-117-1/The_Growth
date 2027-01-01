# Numbers by Ear: requirements

Functional requirements are written only where the code implements them (status Built, Partial or Unknown). The catalogue purpose (hear prices, times, dates and phone numbers, and type them) was checked against the code: no Not built item was found, so none is listed.

Status meanings:

- **Built**: the code does it. Some were checked by reading only (see `README.md`, Open questions).
- **Partial**: the code does part of it.
- **Not built**: the catalogue or brief asks for it and the code does not do it.
- **Unknown**: depends on something that was not read or run (for example the device's voice).

Sources are paths under `webui/src/`.

## Functional requirements

- **NUM-FR-01** (Built): The learner can choose one of five kinds to practise: Numbers, Prices, Time, Dates and Phone numbers.
  - Acceptance: pressing each mode button changes the kind, and the next question is of that kind.
  - Source: `features/linguistic/numbers/components/NumbersPage.tsx` (the mode buttons); `features/linguistic/numbers/lib/values.ts` (`KINDS`).
- **NUM-FR-02** (Built, verified by reading only): The browser reads each question aloud in the target language, with a normal speed and a slower option.
  - Acceptance: on a device with a voice for the language, **Play again** speaks the same value as the question, and **Slower** speaks it more slowly.
  - Source: `features/linguistic/numbers/components/NumberDrill.tsx` (the `play` helper and the two buttons); `features/voice/lib/speaker.ts`.
- **NUM-FR-03** (Built): A typed answer is checked in the browser, with no model call.
  - Acceptance: typing 42 for a Numbers question of 42 shows "Right."
  - Source: `features/linguistic/numbers/lib/check.ts` (`isRight`); `NumberDrill.tsx` (`check`).
- **NUM-FR-04** (Built): Answers in other digit scripts, and answers with separators, are accepted.
  - Acceptance: an answer written in Arabic-Indic digits for a number is marked right when the digits match.
  - Source: `check.ts` (`asciiDigits`, `parseAmount`).
- **NUM-FR-05** (Built): Time answers are accepted with a colon or "h" between hour and minutes, and with am or pm.
  - Acceptance: for 3:30 pm, the answers 15:30, 3:30 pm and 15h30 are right.
  - Source: `check.ts` (`timeMatches`).
- **NUM-FR-06** (Built): Date answers use a month list, a day box and, from B1, a year box.
  - Acceptance: a date answer needs a month and a day; the year box appears only for B1 and above.
  - Source: `NumberDrill.tsx` (date fields, lines 151 to 164); `check.ts` (`isComplete`); `values.ts` (`makeValue`, year).
- **NUM-FR-07** (Built): The level sets the size of the numbers, the minute steps, and the phone number length.
  - Acceptance: at A1 the number questions use 0 to 99; at A2 up to 999; at B1 up to 9,999.
  - Source: `values.ts` (`NUMBER_MAX`, `MINUTE_STEP`, `makeValue`).
- **NUM-FR-08** (Built): A round has five questions, a progress strip and a running count of right answers.
  - Acceptance: after three right and two wrong answers, the count reads "3 right so far" and the strip shows three right and two not right.
  - Source: `NumberDrill.tsx` (lines 125 to 139); `features/linguistic/numbers/lib/round.ts`.
- **NUM-FR-09** (Built): A wrong answer shows the right answer and what was typed, and the right answer is spoken again slowly.
  - Acceptance: a wrong answer shows "Not quite.", "It was" with the right answer, and "You typed" with the learner's text, and the sound plays at 0.75 speed.
  - Source: `NumberDrill.tsx` (lines 119 and 181 to 182).
- **NUM-FR-10** (Built): A finished round shows how many were right, a collapsed review of the misses with a Hear button for each, and Another round.
  - Acceptance: after five questions with two misses, the page reads "You got 3 of 5 right.", and "Review the 2 you missed" opens a list of two.
  - Source: `NumberDrill.tsx` (lines 187 to 210).
- **NUM-FR-11** (Built): Each wrong answer is saved to learner memory as a mistake.
  - Acceptance: after one wrong answer, the learner's mistakes list has one new entry with activity "numbers".
  - Source: `NumberDrill.tsx` (line 120); `features/linguistic/memory/store.ts` (`recordMistake`); `memory/memory.ts` (`addMistake`).
- **NUM-FR-12** (Built): Each finished round is saved once as practice and once in the activity log.
  - Acceptance: after question 5 is checked, the practice list gains or raises an entry for the mode, and the activity log gets one entry with the label "Numbers and Time".
  - Source: `NumberDrill.tsx` (line 116); `memory/store.ts` (`recordPractice`, `PRACTICE_LABELS`); `features/practice/communication/log.ts`.
- **NUM-FR-13** (Built): Numbers mistakes are not added to My Words.
  - Acceptance: after a wrong numbers answer, the My Words list does not gain a word from this app.
  - Source: `memory/store.ts` (`NOT_WORDS`, and the early return in `recordMistake`).
- **NUM-FR-14** (Built, verified by reading only): The optional reference explains, in the native language with examples in the target language, how to say numbers, prices, time, dates and phone numbers. It is created only when the learner asks.
  - Acceptance: the page makes no model call on load; after **Show the reference**, the sections appear with their examples.
  - Source: `features/linguistic/numbers/components/Reference.tsx`; `actions/reference.ts`; `lib/prompt.ts` (`referenceSchema`, `referenceInstructions`).
- **NUM-FR-15** (Built, verified by reading only): The reference is kept per learner for the pair and level, and **Regenerate** asks the model again.
  - Acceptance: a second **Show the reference** after a page reload shows the same saved sections without a new model call; **Regenerate** replaces them.
  - Source: `features/linguistic/shared/cache.ts` (`cachedContent`); `Reference.tsx` (`load`).
- **NUM-FR-16** (Built): The reference is labelled as AI-generated and says what is sent to the model.
  - Acceptance: the text before loading reads "Optional AI help. Your language pair, level and goal are sent to the model."; after loading it reads "AI-generated and saved. Check anything that looks odd."
  - Source: `Reference.tsx` (line 34).
- **NUM-FR-17** (Built): Without a chosen language pair, the drill and the reference are hidden and the page asks for a pair.
  - Acceptance: with no pair, the page shows "Choose a language pair before using this tool." and a "Choose a pair" link, and no mode buttons.
  - Source: `NumbersPage.tsx` (line 31); `language-profiles/components/ToolLanguagePair.tsx` (lines 16 to 25).
- **NUM-FR-18** (Built, verified by reading only): A browser with no voice for the language sees an alert in place of the drill.
  - Acceptance: with no voice for the language, the page shows "This browser has no {language} voice, so the listening drill cannot run." and no start button.
  - Source: `NumberDrill.tsx` (lines 68 to 75); `components/useVoice.ts`.
- **NUM-FR-19** (Built): A language with no speech tag shows an alert, and the reference still works.
  - Acceptance: for a language without a speech tag, the page shows "Listening drills are not available for {target} yet. The reference beside this still works."
  - Source: `NumbersPage.tsx` (lines 41 to 47); `features/voice/lib/speech-lang.ts`.
- **NUM-FR-20** (Unknown): The example **Listen** buttons in the reference use the learner's own speech setup when it is on, and the browser voice otherwise.
  - Acceptance: with speech set up, a Listen press sends the text to `/api/voice/speak`; with it off, the browser speaks.
  - Source: `features/voice/components/ListenButton.tsx` (line 51); `features/voice/lib/speaker.ts` (lines 106 to 111); `app/api/voice/speak/route.ts`. The service behind the route was not read.
- **NUM-FR-21** (Built): Changing the mode or the pair discards the round in progress.
  - Acceptance: after two questions, pressing another mode shows the start card again.
  - Source: `NumbersPage.tsx` (line 42, the `key` on `NumberDrill`); `NumberDrill.tsx` (the start card).

## Non-functional requirements

- **NUM-NF-01 Accessibility** (Built, verified by reading only): Controls have names and focus states, errors use the alert role, and results use the status role.
  - Acceptance: every icon-only button has an `aria-label`; **Check** and **Next** are reachable with the keyboard; the result block has `role="status"`.
  - Source: `NumberDrill.tsx` (lines 132 to 138, 166, 177); `Reference.tsx` (line 40); `ListenButton.tsx` (line 54).
- **NUM-NF-02 Touch targets** (Built, verified by reading only): Buttons and the answer box are 44 pixels tall on phones.
  - Acceptance: the computed height of the mode buttons, the answer box and the Check button is at least 44 pixels below the medium breakpoint.
  - Source: `NumbersPage.tsx` (line 36, `h-11 md:h-9`); `NumberDrill.tsx` (`h-11` on inputs and buttons).
- **NUM-NF-03 Reduced motion** (Built, verified by reading only): The loading spinner turns only when the learner has not asked for reduced motion.
  - Acceptance: with reduced motion on, the "Writing…" spinner does not animate.
  - Source: `Reference.tsx` (line 37, `motion-safe:animate-spin`).
- **NUM-NF-04 Language of the interface** (Partial): The interface text is in English and written into the code. Only the spoken and written target-language text, the month names and the reference text follow the learner's languages.
  - Acceptance: the page headings and buttons stay in English for every language pair.
  - Source: `NumbersPage.tsx`; `NumberDrill.tsx`; `Reference.tsx`. Month names use the native language (`NumberDrill.tsx`, `monthName`).
- **NUM-NF-05 Data is kept per learner** (Built): Saved records are in the learner's own folder and the learner is identified on the server.
  - Acceptance: one learner's saved reference or mistakes do not appear for another learner.
  - Source: `features/linguistic/shared/cache.ts` (`getCurrentIdentity`); `features/user-data/lib/user-data-store.ts` (folder per learner, safe names only).
- **NUM-NF-06 Record limits** (Built): Saved lists are capped: mistakes 200, practice 300, saved reference entries 100 per learner.
  - Acceptance: the 201st mistake drops the oldest mistake.
  - Source: `memory/memory.ts` (`MISTAKES_MAX`, `PRACTICE_MAX`); `shared/cache.ts` (`ENTRIES_MAX`).
- **NUM-NF-07 Retention period** (Partial): The code keeps records up to the limits, with no time limit.
  - Acceptance: a written retention period exists for learner memory and the saved reference. None is written in the code; see `README.md`, Open questions.
  - Source: `data.md` (Lifecycle).
- **NUM-NF-08 AI call limit** (Built): AI calls are limited per learner per minute, and the learner sees a message when the limit is reached.
  - Acceptance: over the limit, the reference shows "You have made many AI requests in a short time. Wait a minute and try again."
  - Source: `features/ai/lib/llm.ts` (`getLlmForCurrentUser`, `AiRateLimitError`).
- **NUM-NF-09 Performance** (Unknown): Speed of the page and of a reference call has not been measured.
  - Acceptance: a measured time for the page to show the start card, and for a reference call, on a typical connection.
  - Source: none. Not measured.
- **NUM-NF-10 Privacy** (Partial): The learner's typed wrong answers, goal and level are stored or sent. No privacy notice text for this page was found in the files read.
  - Acceptance: the page says what is stored and what is sent to the model. Only the model sentence (NUM-FR-16) is present.
  - Source: `Reference.tsx` (line 34); `data.md`. The `eu-compliance-review` skill applies to this app.
