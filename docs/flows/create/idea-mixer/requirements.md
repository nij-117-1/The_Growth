# Idea Mixer: requirements

Status key: **Built** (the code does it), **Partial** (some of it is done), **Not built** (asked for but missing), **Unknown** (could not be confirmed by reading the code).

## Functional

- **IDEA-MIXER-FR-01: Two unrelated words.** Status: Built.
  - Acceptance: the screen starts with two words ("umbrella" and "library" on a first visit); "Mix two new things" gives two different random words from the built-in list, neither of them one of the previous pair.
  - Source: `webui/src/features/gym/create/lib/mixer.ts` (`WORDS`, `DEFAULT_PAIR`, `pickPair`); `webui/src/features/gym/create/components/Mixer.tsx`.

- **IDEA-MIXER-FR-02: Change one word.** Status: Built.
  - Acceptance: the refresh button beside a word replaces only that word with one not already in the pair.
  - Source: `webui/src/features/gym/create/lib/mixer.ts` (`pickWord`); `webui/src/features/gym/create/components/Mixer.tsx`.

- **IDEA-MIXER-FR-03: Type your own words.** Status: Built.
  - Acceptance: each word box accepts up to 40 characters; typing in a box changes the pair and marks it as not from the AI.
  - Source: `webui/src/features/gym/create/components/Mixer.tsx`; `webui/src/features/gym/create/lib/mixer.ts` (`MAX_WORD`).

- **IDEA-MIXER-FR-04: AI pair.** Status: Built.
  - Acceptance: "Ask AI for two things" replaces the pair with two AI-written words, shows "Written by AI. Change the words if you like.", and offers "Put my last pair back". A pair that is blank, too long, the same, or reused from the previous pair is refused with a message and the current pair is kept.
  - Source: `webui/src/features/gym/create/actions.ts` (`newPairAction`); `webui/src/features/gym/create/lib/mixer.ts` (`cleanPair`).

- **IDEA-MIXER-FR-05: Undo a change.** Status: Built.
  - Acceptance: "Put my last pair back" restores the pair and idea from before the last spin, refresh or AI change.
  - Source: `webui/src/features/gym/create/components/Mixer.tsx`.

- **IDEA-MIXER-FR-06: Write the idea.** Status: Built.
  - Acceptance: the idea box accepts up to 8000 characters and keeps its text on reload; an empty idea box shows a worked example that is not saved.
  - Source: `webui/src/features/gym/create/components/Mixer.tsx`.

- **IDEA-MIXER-FR-07: Save a mix without AI.** Status: Built.
  - Acceptance: "Save only" stores the idea with the task text "Combine “…” and “…” into one new idea."; "Saved to your work." shows; no AI call is made.
  - Source: `webui/src/features/gym/create/components/Mixer.tsx`; `webui/src/features/gym/create/lib/mixer.ts` (`mixerTask`); `webui/src/features/gym/actions.ts` (`saveAttemptAction`).

- **IDEA-MIXER-FR-08: Save a mix with AI feedback.** Status: Built.
  - Acceptance: "Get AI feedback" stores the mix with four feedback parts and the "can be wrong" label; on failure nothing is saved and the text is kept.
  - Source: `webui/src/features/gym/actions.ts` (`coachAction`); `webui/src/features/gym/create/components/SavePanel.tsx`.

- **IDEA-MIXER-FR-09: A changed pair makes a new record.** Status: Built.
  - Acceptance: changing a word or making a new pair clears the saved link, so the next save creates a new mix and does not overwrite the last one.
  - Source: `webui/src/features/gym/create/components/Mixer.tsx` (`setWord`).

- **IDEA-MIXER-FR-10: Saved mixes list.** Status: Built.
  - Acceptance: the collapsed "Your saved mixes" panel shows the five newest saved mixes that have text, newest first, with the task and the idea; "None yet" when empty.
  - Source: `webui/src/features/gym/create/lib/mixer-history.ts` (`recentMixes`); `webui/src/features/gym/create/components/Mixer.tsx`.

- **IDEA-MIXER-FR-11: History failure does not block the mixer.** Status: Built.
  - Acceptance: if saved mixes cannot be read, the panel says "Could not load your saved mixes. Your current mix is kept." and the mixer works.
  - Source: `webui/src/app/(authenticated)/create/mixer/page.tsx`; `webui/src/features/gym/create/components/Mixer.tsx`.

- **IDEA-MIXER-FR-12: Add the idea to the Try list.** Status: Built.
  - Acceptance: "Add to Try it this week" adds the first 300 characters of the idea and shows "Added to Try it this week"; the note says only the first 300 characters are added when the idea is longer.
  - Source: `webui/src/features/gym/create/components/Mixer.tsx`; `webui/src/features/gym/create/actions.ts` (`addTryAction`).

- **IDEA-MIXER-FR-13: Sign-in required.** Status: Built.
  - Acceptance: opening `/create/mixer` while signed out sends the person to `/login`.
  - Source: `webui/src/app/(authenticated)/create/mixer/page.tsx`; `webui/src/features/identity/lib/auth-guard.ts`.

## Non-functional

- **IDEA-MIXER-NFR-01: Screen-reader announcements.** Status: Built.
  - Acceptance: a new pair is announced once ("New pair: A and B."); typing in the word boxes is not announced on each key.
  - Source: `webui/src/features/gym/create/components/Mixer.tsx` (`announce`).

- **IDEA-MIXER-NFR-02: AI disclosure.** Status: Built.
  - Acceptance: the screen says what goes to the model ("“Ask AI for two things” sends your current two words to your AI model." and "“Get AI feedback” sends your task and ideas to your AI model.") and labels AI output.
  - Source: `webui/src/features/gym/create/components/Mixer.tsx`; `webui/src/features/gym/create/components/SavePanel.tsx`.

- **IDEA-MIXER-NFR-03: Keep input on failure.** Status: Built.
  - Acceptance: a failed AI pair, save, or try add keeps the words and the idea on screen.
  - Source: `webui/src/features/gym/create/components/Mixer.tsx`.

- **IDEA-MIXER-NFR-04: Retention.** Status: Partial.
  - Acceptance: saved mixes share the store's cap of 500 attempts across all exercises; the browser draft has no cap of its own and has no clear-all action on this screen. No retention period is set.
  - Source: `webui/src/features/gym/lib/attempts.ts`; `webui/src/features/gym/create/components/Mixer.tsx`.

- **IDEA-MIXER-NFR-05: Language.** Status: Unknown.
  - Acceptance: all on-screen text is English; no translation layer was found in the files read.
  - Source: `webui/src/features/gym/create/components/Mixer.tsx`.
