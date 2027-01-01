# Sounds and Script: requirements

Status meanings: **Built**, **Partial**, **Not built**, **Unknown** (checked by reading only).

## Functional

- **SOUNDS-AND-SCRIPT-FR-01**: Shows the fixed letters for Japanese (hiragana, katakana), Korean (basic Hangul letters) and Russian, in groups, without a model call.
  - Status: Built.
  - Acceptance: with a Japanese pair, the Script buttons "Hiragana" and "Katakana" appear and the letters show without pressing a build button.
  - Source: `webui/src/features/linguistic/sounds/lib/fixed-sets.ts` (`FIXED_SETS`, `fixedSetsFor`), `components/SoundsPage.tsx`.
- **SOUNDS-AND-SCRIPT-FR-02**: For other languages, builds a chart of the writing system once and keeps it.
  - Status: Built.
  - Acceptance: with a language without a fixed set, "Build my chart" appears; after building, the chart shows groups and the button reads "Regenerate".
  - Source: `actions/sounds.ts` (`chartSchema`, `cachedContent`), `components/SoundsPage.tsx`.
- **SOUNDS-AND-SCRIPT-FR-03**: Adds AI examples and tips to the fixed letters, kept per script.
  - Status: Built.
  - Acceptance: "Add examples and tips" adds an example and a how-to-say line to letters; "Regenerate" replaces them.
  - Source: `actions/sounds.ts` (`notesSchema`), `lib/drill.ts` (`fromFixedSet`).
- **SOUNDS-AND-SCRIPT-FR-04**: Offers three tabs: Letters, Easy to confuse, Practise.
  - Status: Built.
  - Acceptance: the three tab buttons show these labels and switch the content.
  - Source: `components/SoundsPage.tsx` (`VIEWS`).
- **SOUNDS-AND-SCRIPT-FR-05**: Shows confusable pairs with a tip for each.
  - Status: Built.
  - Acceptance: the "Easy to confuse" tab shows each pair with both letters, their readings and a tip.
  - Source: `components/Chart.tsx` (`Pairs`), `lib/fixed-sets.ts` (`pairs`).
- **SOUNDS-AND-SCRIPT-FR-06**: Runs a ten-question drill in two modes, checked in the browser.
  - Status: Built.
  - Acceptance: "Start" gives ten questions (or fewer when the groups have fewer usable letters); a choice gives "Right." or "Not quite.".
  - Source: `components/Drill.tsx`, `lib/drill.ts` (`ROUND_SIZE`, `buildRound`, `isRightReading`).
- **SOUNDS-AND-SCRIPT-FR-07**: Marks a group learned after a round with at least 80 percent right, and offers the next group.
  - Status: Built.
  - Acceptance: a round with 8 of 10 right on a group marks it "Learned"; the next group card names the next unlearned group.
  - Source: `lib/progress.ts` (`PASS_SHARE`, `mergeRound`, `nextGroup`).
- **SOUNDS-AND-SCRIPT-FR-08**: Lets the learner practise only the letters missed, without changing group progress.
  - Status: Built.
  - Acceptance: "Practise the {n} I missed" starts a round of only those letters; the group's "Learned" state does not change from that round.
  - Source: `components/Drill.tsx` (`practiseMissed`, `retry`; `onFinish` is called only when not a retry).
- **SOUNDS-AND-SCRIPT-FR-09**: Saves each missed letter as a mistake.
  - Status: Built.
  - Acceptance: a wrong answer adds a mistake entry with the letter as `right`.
  - Source: `components/Drill.tsx` (`submit`), `memory/actions.ts`.
- **SOUNDS-AND-SCRIPT-FR-10**: Lets the learner save an example word to My Words.
  - Status: Built.
  - Acceptance: "Save word" on an example adds it with source `engine`.
  - Source: `components/Chart.tsx` (`Letter`), `words/components/SaveWordButton.tsx`.

## Non-functional

- **SOUNDS-AND-SCRIPT-FR-NFR-01** (accessibility): Script characters use the language attribute; the reading box has a label; status lines use `role="status"`.
  - Status: Partial. Labels and language attributes: Built. Screen-reader order through the drill: Unknown (not run).
  - Source: `Chart.tsx`, `Drill.tsx`.
- **SOUNDS-AND-SCRIPT-FR-NFR-02** (retention): Generated notes and charts are kept per user, up to 100 per file.
  - Status: Built.
  - Source: `shared/cache.ts` (`ENTRIES_MAX`).
- **SOUNDS-AND-SCRIPT-FR-NFR-03** (privacy): The pair, level and goal are sent to the model to build notes or charts; progress stays in the browser.
  - Status: Built (notice). Review under `eu-compliance-review`: Unknown.
  - Source: `SoundsPage.tsx` (build text), `actions/sounds.ts`.
