# Daily Language Lesson

Catalogue name: **Daily Language Lesson**. On-screen title: **Today's Session**. Catalogue purpose: "Review, learn one new thing and use it, in about ten minutes."

## Summary

A four-step session that takes about ten minutes. The learner reviews saved words that are due, learns three to five phrases for one real place (for example "Café and restaurant"), uses them in a three-turn role-play, and then sees what was done and what comes back for review. The place moves on each session through a fixed list of twelve places, so the learner works through them in order.

Terms used here:

- **Saved word**: a word or phrase the learner kept in My Words. See `../my-words/README.md`.
- **Due**: a saved word whose review time has passed.
- **Place**: one of twelve daily-life situations in a fixed list (for example "Meeting people", "Bus and train", "Emergencies").
- **Scene**: a short role-play in which the model plays the other person and the learner types three answers.
- **Pair**: the native language and target language the learner chose. Every Linguistic tool uses the same pair.

## Where it is reached

- Navigation board: Language → "Start here" → **Daily Language Lesson** (`webui/src/features/navigation/lib/app-categories.ts`).
- URL: `/linguistic/today`. Page file: `webui/src/app/(authenticated)/linguistic/today/page.tsx`. The folder `(authenticated)` is a route group and is not part of the URL.
- Also linked from the Linguistic hub at `/linguistic` ("Start here" next steps, `webui/src/features/linguistic/language-profiles/components/HubNextSteps.tsx`) and from the starter pack list in `webui/src/features/skill-workspace/lib/starter-packs.ts`.
- Redirects from old addresses: none found (`webui/next.config.ts` and the redirect map in `app-categories.ts` do not list this route).
- Inside the app, the step "Use" links out to Everyday Phrases and Language Roleplay (see flow.md).

## Sub-apps, tabs, and modes

- None. The steps are stages of one page, not separate apps: **Review** (`review`), **Learn** (`learn`), **Use** (`scene`), and **Session done** (`done`).
- The Review step reuses the same review round that My Words uses (`ReviewRound`). It shares the saved words, not the My Words page.

## Access

- Login: the `(authenticated)` layout runs `requireAccountReady()` and `validateIdentity()` from `webui/src/features/identity/lib/auth-guard.ts`. A user who must change their password is sent to `/settings/account?required=password`.
- Server side: every action and store reads the signed-in user through `getCurrentIdentity()` (`webui/src/features/ai/lib/llm.ts`), which calls `validateIdentity()`.
- Without a chosen pair, the page shows only the pair bar, with the text "Choose a language pair before using this tool." and the button "Choose a pair" (link to `/linguistic`). No session is shown. Server actions refuse with the message "Choose a language pair on the Linguistic page before using this tool."

## Exits and outcomes

- **Start another session** (on the done screen): clears the saved session and returns to the start screen.
- **More for {place title}**: goes to `/linguistic/everyday?place=<place id>` (Everyday Phrases, see `../everyday-phrases/README.md`).
- **Practise a longer conversation**: goes to `/linguistic/roleplay?place=<place id>` (Language Roleplay, catalogue app, documented elsewhere).
- Saving the session's practice can fail. The done screen then shows "Could not save today's progress." with a retry.

## Open questions

- **Name mismatch.** The catalogue and navigation board say "Daily Language Lesson"; the page title, header and browser title say "Today's Session". Which name should the product use? This doc uses the catalogue name.
- **Pages not in the catalogue.** These are listed in `docs/APP_LISTER.md` or the app tree but are not catalogue apps. Checked by search:
  - `language-profiles` (`/linguistic/language-profiles`): the pair set-up and manager. Used by every Linguistic app through the pair bar and the hub. Described in `architecture.md`, not as an app.
  - `lesson`, `culture`, `word-family`: referenced only by `webui/src/features/skill-workspace/lib/catalog.ts`. Not opened by this app.
  - `idioms`, `politeness`, `poet-engine`, `reply`, `rewriter`, `roleplay/roles`, `story`, `translator`: not referenced by this app. Not checked in other apps. `roleplay/roles` redirects to `/linguistic/roleplay` in `app-categories.ts`.
- **Browser storage scope.** The session is kept with `usePersistedState`, which uses the browser's localStorage "elsewhere" (its own comment). Not checked whether this page sits inside a `ToolSessions` scope, which would store the session on the server instead.
- **Read only, not run.** Layout at phone widths, the microphone recorder (`SayItBack`), and the model's responses were not run. Checked by reading the code only.

## Index

- `architecture.md`: parts, server and browser split, request path, AI calls.
- `flow.md`: the page, its steps, and each state.
- `design.md`: layout, patterns, colour roles, and exceptions to the project UI rules.
- `data.md`: stored records, fields, and lifecycle.
- `requirements.md`: numbered requirements with status and source.
