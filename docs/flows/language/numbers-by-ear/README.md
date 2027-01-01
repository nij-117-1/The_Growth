# Numbers by Ear (`numbers-by-ear`)

Catalogue name: **Numbers by Ear**. On the page the heading is **Numbers and Time**. Category: Language. Purpose (from the catalogue): hear prices, times, dates and phone numbers, and type them.

## Summary

The learner picks a kind of thing to listen for (numbers, prices, clock times, dates or phone numbers). The browser's own voice reads one out in the target language, and the learner types what they heard. The app checks the typed answer in code, in rounds of five questions. No AI model is used for the drill itself.

A second panel, **How to say numbers in {language}**, is an optional AI-written reference. It only runs when the learner clicks a button. Its result is saved per learner so it does not have to be generated again.

Terms used in these docs:

- **Target language**: the language being learned, from the learner's chosen language pair.
- **Native language**: the learner's own language, used for explanations.
- **Language pair**: the native and target language chosen on the Linguistic page. The page is blocked until one is chosen.
- **CEFR level**: the learner's level (A1 to C2). It sets how large the numbers are. See `flow.md`.
- **Round**: five questions in a row. The round ends with a result and a review of the misses.
- **Learner memory**: the app's per-learner record of mistakes and practice, shared by the Linguistic tools.
- **Activity log**: the app-wide record of finished practice that feeds the dashboard.

## Where it is reached

- **Navigation board**: Language, then the **Practise** group, then **Numbers by Ear**. Source: `webui/src/features/navigation/lib/app-categories.ts`, the Language entry.
- **Search keywords**: the page description (for search) is "Hear prices, times, dates and phone numbers, and type them." with the keywords "listening numbers prices". Source: `webui/src/features/navigation/lib/page-descriptions.ts`.
- **URL**: `/linguistic/numbers`. The route folder is `webui/src/app/(authenticated)/linguistic/numbers/page.tsx`. The `(authenticated)` folder is a route group and does not appear in the URL.
- **Browser tab title**: "Numbers and Time | Linguistic" (page metadata), and the in-app title "Numbers and Time" (set with `SetPageTitle`). Source: the route `page.tsx`.
- **Other names in code**: the learner memory and activity log label is "Numbers and Time". The Linguistic tool list also has an entry "Numbers" (`webui/src/features/linguistic/lib/engine-tools.ts`). How that list is shown was not read.
- **Redirects from old addresses**: none found. A search of the repository for the route string found only the navigation entries, the catalogue, the app lists, and an end-to-end test.

## Sub-apps, tabs, and modes

These are not separate apps. They are five modes on the same page. Each shares the parent's language pair, data and design.

- **Numbers**: whole numbers to say in digits. Label on the button: "Numbers".
- **Prices**: amounts in the currency of the target language. Label: "Prices".
- **Time**: clock times. Label: "Time".
- **Dates**: a month and a day (and a year from B1 up). Label: "Dates".
- **Phone numbers**: groups of digits read out. Label: "Phone numbers".

The **How to say numbers in {language}** reference is a second panel on the same page. It is optional and AI-written. It shares the parent's data and design.

## Access

- **Sign-in**: the `(authenticated)` layout runs the account check (`requireAccountReady` and `validateIdentity`, imported in `webui/src/app/(authenticated)/layout.tsx`). The guard functions themselves were not read, so what a signed-out visitor sees is an open question.
- **Language pair**: the Linguistic layout (`webui/src/app/(authenticated)/linguistic/layout.tsx`) loads the learner's saved pair on the server and passes it down. If no pair is chosen, the page shows "Choose a language pair before using this tool." with a **Choose a pair** link to `/linguistic`, and hides both the drill and the reference.
- **Server-side identity**: every save and AI call takes the learner's name from the server session, not from the browser.

## Exits and outcomes

- **Leave the page**: use the navigation. The page has no other links except **Choose a pair** (when no pair is chosen).
- **Finished round**: the learner sees "You got {n} of 5 right." Buttons: **Another round** (starts again), and a collapsed **Review the {n} you missed** list, each with a **Hear** button.
- **Saved outcomes**:
  - Each missed answer is saved to learner memory, so it can be reviewed later.
  - Each finished round is counted once in learner memory (practice) and in the activity log.
  - Numbers mistakes are not added to **My Words** (the saved word list). The code skips them on purpose.
- **Reference**: its result is saved per learner and reused until the learner clicks **Regenerate**.

## Index

- `README.md`: this file.
- `architecture.md`: the parts, the server and browser split, and the AI and voice calls.
- `flow.md`: the page, its states, and the steps a learner goes through.
- `design.md`: layout, patterns, colour roles, interaction rules, and exceptions to the project UI rules.
- `data.md`: the records this app reads and writes.
- `requirements.md`: the functional and non-functional requirements with status.

Shared architecture of the web app (written separately): `../../../webui/architecture.md`.

## Open questions

- **Voice behaviour was checked by reading only.** Not run: whether a device has a voice for each language, how the browser reports voices (the list can be empty until the `voiceschanged` event), whether **Slower** sounds slower on every browser, and the speed of the miss replay.
- **Server voice for the reference**: the reference's **Read ... aloud** buttons send the example text to the server speech route (`webui/src/app/api/voice/speak/route.ts`) when the learner's speech setup is on. The route's comment says it uses the learner's text-to-speech endpoint from AI settings. The speech module it calls (`webui/src/features/ai/lib/speech.ts`) was not read, so which service receives the text is not confirmed.
- **AI failure messages**: the reference shows the error text as written when it is a user-facing message. The text for a missing model profile is "Add a model profile in Settings > AI, or ask an admin to configure a shared key.", and the text for too many requests is "You have made many AI requests in a short time. Wait a minute and try again." Other failures show "Something went wrong. Please try again." None of this was run against a real model.
- **Reference cache key**: the saved reference is keyed by target language, native language and level. The learner's goal is not in the key, so changing the goal does not refresh a saved reference. This was seen in code; it may be intended.
- **Activity log storage**: the log entry is written through `recordActivity` (`webui/src/features/activity-log/lib/store.ts`), which was not read. The file it writes to is not confirmed.
- **Layout not checked by running**: phone widths, the 1366 by 768 window, the 1920 monitor, light and dark modes, and contrast were not checked. Assessment is from reading the code only.
- **Tests**: pure-logic test files sit beside the code (`lib/numbers.test.ts`, `lib/rules.test.ts`, `lib/round.test.ts`). They were not read, so this doc does not say what they cover. An end-to-end spec exists at `test_setup/e2e/specs/linguistic-numbers.spec.ts` and was only grepped.
- **Time input forms**: the time check strips spaces and dots and accepts a colon, an "h", or no separator between hour and minutes, with optional am or pm. Confirmed by reading the code only, not by typing in a browser.
- **Retention**: no retention period is set in the code. Records are only capped (see `data.md`).
- **None**: no destructive action (delete, reset) was found in the files read.
