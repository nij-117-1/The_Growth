# Sentence of the Day

Catalogue purpose: "Discover the daily featured sentence in a target language with grammar, culture, and variations." On-screen heading: **Sentence of the Day**.

## Summary

Each day the learner gets one sentence in their target language, made for the day and for two choices: a **Situation** (Business, Casual, Literary, Romantic, Travel, or Random) and a **Level** (Beginner, Intermediate, Advanced, Native Level, or Random). The sentence is shown as a small lesson in three stages: first hear and guess the meaning, then see the meaning with a word-for-word line, grammar, culture and a "Change one word" list, and last say it from memory. The learner can type the sentence to check their recall, then mark it as practised. A strip shows the last seven days, and earlier sentences can be reopened.

Terms used here:

- **Sentence of the day**: the sentence kept for one date and one set of choices.
- **Situation**: the setting the sentence fits (context).
- **Level**: the complexity of the sentence. The app sets it from the learner's CEFR level when they have one (`sentenceLevel`).
- **Say it from memory**: the third stage, where the learner types the sentence from its meaning.
- **Mark as practised**: records the day the learner said the sentence from memory. The first mark is kept.

## Where it is reached

- Navigation board: Language → "Learn" → **Sentence of the Day** (`webui/src/features/navigation/lib/app-categories.ts`, path `/linguistic/sentence-of-the-day`).
- URL: `/linguistic/sentence-of-the-day`. Page file: `webui/src/app/(authenticated)/linguistic/sentence-of-the-day/page.tsx`.
- Browser title: "Sentence of the Day | Linguistic".
- Linked from: My Words (empty state "Sentence of the day", `webui/src/features/linguistic/words/components/MyWordsPage.tsx`) and the tool directory entry (`webui/src/features/linguistic/lib/sentence-of-the-day-tools.ts`).
- Redirects from old addresses: none found.

## Sub-apps, tabs, and modes

- **Three stages** of the sentence lesson (guess, study, say it from memory). They are stages of one card, not separate apps.
- **Earlier sentences** (disclosure) and **Last 7 days** (strip): views of earlier sentences. Opening one shows it again without a model call.

## Access

- The `(authenticated)` layout runs `requireAccountReady()` and `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`). Server actions and stores get the user from `getCurrentIdentity()` (`webui/src/features/ai/lib/llm.ts`), which calls `validateIdentity()`.
- Without a chosen pair: "Get today's sentence" is disabled and the pair bar asks for one.
- Earlier sentences are read on the server for the signed-in user; a damaged history still lets today's sentence work.

## Exits and outcomes

- **Save word** (on the sentence): adds it to My Words; "Saved" links to `/linguistic/words`.
- **Mark as practised**: records the practice; the strip shows the day.
- **Show** (earlier sentences): opens that sentence.
- **Copy and download** (result actions): export the lesson as text.
- The page links to My Words only through Save word.

## Open questions

- **Subject claim not built.** The form note says the model receives "your active study subject if you set one". The Sentence of the Day action calls `runStructured` from `features/ai/lib/structured`, which adds a subject only when the caller passes it, and this action does not pass one (`webui/src/features/ai/lib/structured.ts`, the `masterSubject` option). The claim is not implemented as written. Check which is intended.
- **Name and title.** Catalogue and navigation say "Sentence of the Day"; the heading matches.
- **Pages not in the catalogue.** This page does not link to `/linguistic/culture`, `/linguistic/idioms`, `/linguistic/lesson`, `/linguistic/poet-engine`, `/linguistic/politeness`, `/linguistic/reply`, `/linguistic/rewriter`, `/linguistic/story`, `/linguistic/translator`, `/linguistic/word-family`.
- **Read only, not run.** The recall check (`lib/recall.ts`, tested in `recall.test.ts`), the day rules, and phone layout were not run.

## Index

- `architecture.md`: parts, server and browser split, request path, AI calls.
- `flow.md`: the form, the three stages, the history, and each state.
- `design.md`: layout, patterns, colour roles, and exceptions.
- `data.md`: the stored sentences, the form, practice marks, and lifecycle.
- `requirements.md`: numbered requirements with status and source.
