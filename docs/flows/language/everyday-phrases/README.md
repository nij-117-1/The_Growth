# Everyday Phrases

Catalogue name: **Everyday Phrases**. On-screen heading: **Everyday Life**. Catalogue purpose: "Words, phrases, signs and likely replies for real places."

## Summary

The learner picks a real place from a list of twelve (for example "Café and restaurant", "Doctor and pharmacy"). For that place the app prepares one set: useful words, phrases to say, replies the learner is likely to hear with what to say back, signs and labels seen there, and one tip on manners. Each line can be listened to and saved to My Words. A short self-check (six questions) marks the place as practised and moves the learner to the next place.

Terms used here:

- **Place**: one entry in the fixed list of twelve (`webui/src/features/linguistic/shared/places.ts`). Each has a title and a "can do" line (shown as "Learn to {can do}").
- **Set**: the generated content for one place (words, phrases, replies, signs, tip).
- **Fresh set**: a new set generated for the same place, replacing the saved one.
- **Practised**: a place whose self-check was finished.
- **Next stop**: the next place in the fixed order that is not yet practised.

## Where it is reached

- Navigation board: Language → "Start here" → **Everyday Phrases** (`webui/src/features/navigation/lib/app-categories.ts`, path `/linguistic/everyday`).
- URL: `/linguistic/everyday`, and `/linguistic/everyday?place=<place id>` to open one place. Page file: `webui/src/app/(authenticated)/linguistic/everyday/page.tsx`.
- Browser title: "Everyday Life | Linguistic".
- Linked from: the Daily Language Lesson's done screen ("More for {place}") and the hub's next-steps card (`webui/src/features/linguistic/language-profiles/components/HubNextSteps.tsx`).
- Redirects from old addresses: none found.

## Sub-apps, tabs, and modes

- **Place view**: one place open, shown beside the list on desktop (from `lg`) and as its own view on phones. It is not a separate app. It shares the pair and the saved words.
- **Check yourself** (self-check): a six-question quiz inside the place view. It uses the set's own lines. It is not a separate app and it does not share data with any other quiz.
- **Snap something here**: a link in the place list to Snap (`/linguistic/snap`, catalogue app documented in `../snap/README.md`).
- **Practise this scene**: a link to Language Roleplay with the place (`/linguistic/roleplay?place=<id>`), documented elsewhere.

## Access

- The `(authenticated)` layout runs `requireAccountReady()` and `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`). Server actions and stores get the user from `getCurrentIdentity()` (`webui/src/features/ai/lib/llm.ts`). Any signed-in user can open the list.
- Without a chosen pair: the page shows the pair bar; the list is shown, but the place view says "Choose a language pair above to prepare {place title}." No set is generated.
- The practised list is read on the server; if no pair is chosen it is empty (`practisedPlaces` in `page.tsx`).

## Exits and outcomes

- **Next stop** (after the self-check): "Go to {title}" opens the next place.
- **All places** (phones and tablets): returns to the list.
- **Practise this scene**: opens Language Roleplay for the same place.
- **Make a fresh set**: replaces the set; the self-check starts again.
- **Snap something here**: opens Snap.

## Open questions

- **Name mismatch.** Catalogue and navigation say "Everyday Phrases"; the heading says "Everyday Life"; the browser title says "Everyday Life | Linguistic".
- **Practice from other tools does not show here.** The list's "Practised" marks count only practice with the activity `situation`. A place finished in Daily Language Lesson (activity `trainer`) is counted there, but is not marked here. Check whether that is intended.
- **Pages not in the catalogue.** `/linguistic/culture`, `/linguistic/idioms`, `/linguistic/lesson`, `/linguistic/poet-engine`, `/linguistic/politeness`, `/linguistic/reply`, `/linguistic/rewriter`, `/linguistic/story`, `/linguistic/translator`, `/linguistic/word-family`, and `/linguistic/language-profiles` are not opened by this app. Not checked in other apps beyond what `webui/src/features/skill-workspace/lib/catalog.ts` lists. See `../daily-language-lesson/README.md`.
- **Automatic generation.** The set is generated when a place is opened, without a button. The code comment says this is once per place. Check that this is wanted for a first visit (it calls the model).
- **Read only, not run.** The quiz logic is covered by `lib/quiz.test.ts`, which was not run. Layout at phone widths and the model's replies were not run.

## Index

- `architecture.md`: parts, server and browser split, request path, AI calls.
- `flow.md`: the list, the place view, the self-check, and each state.
- `design.md`: layout, patterns, colour roles, and exceptions.
- `data.md`: the stored set, mistakes, practice, and lifecycle.
- `requirements.md`: numbered requirements with status and source.
