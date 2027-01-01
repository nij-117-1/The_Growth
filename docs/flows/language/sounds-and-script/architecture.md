# Sounds and Script: architecture

See `README.md`. Platform context: `../../../webui/architecture.md`.

## Parts

- **Page (server)**: `webui/src/app/(authenticated)/linguistic/sounds/page.tsx`. Sets the title and renders the client page. No data is read on the server.
- **Page component (client)**: `features/linguistic/sounds/components/SoundsPage.tsx`. Holds the tabs, the script choice, the next-group card, the saved AI notes or chart, and the progress.
- **Chart (client)**: `components/Chart.tsx`. The groups and letters (tab Letters), and the confusable pairs (tab Easy to confuse, the `Pairs` export).
- **Drill (client)**: `components/Drill.tsx`. The rounds, the answers checked in the browser, and the missed-letters summary.
- **Server action**: `features/linguistic/sounds/actions/sounds.ts` (`loadSoundsAction`). Builds the AI notes for a fixed script, or the chart for other languages.
- **Fixed data**: `lib/fixed-sets.ts` (letters, readings, groups, confusable pairs for the four scripts).
- **Rules (pure)**: `lib/drill.ts` (turns a set into the shapes the screens use; builds the questions; checks typed readings), `lib/progress.ts` (summarises a round, marks a group learned, finds the next group), `lib/prompt.ts` (the model's output shapes and instructions).
- **Shared**: `features/linguistic/shared/run.ts` (model call), `shared/cache.ts` (keeps the notes or chart per user), `features/linguistic/memory/actions.ts` (records mistakes and practice), `features/linguistic/words/components/SaveWordButton.tsx`, `features/voice/components/ListenButton.tsx`, and `features/learning/explainer/hooks/usePersistedState.ts` (keeps the notes, progress in the browser).

## Server and browser split, and why it matters

- The fixed letter lists are in the code, so the letters work without the model.
- The AI notes (for fixed scripts) and the chart (for other scripts) are made on the server, saved per user on the server, and also kept in the browser for the current pair.
- Progress by group is kept in the browser only. It is not sent to the server except as a practice entry and a mistake entry for each missed letter.
- Drill answers are checked in the browser (`isRightReading`, and option matching), so the model is not called during a round.

## Request path

```
Page (browser) → SoundsPage
"Add examples and tips" / "Build my chart" → loadSoundsAction { setId, fresh }
    → pair (server) → fixed script? → cachedContent "linguistic-sounds" (notes)
                      or no fixed script → cachedContent "linguistic-sounds" (chart)
    → runEngine → model tool "character_notes" or "script_chart" → save → browser keeps it
Drill round → browser checks each answer → wrong answer → recordMistakeAction (activity "sounds")
            → round end → recordPracticeAction (activity "sounds") → progress updated in browser
```

## AI and external calls

- **Notes for a fixed script** (`character_notes`): sends the script name, the characters with their readings, and the confusable pairs. Returns, for each character, how to say it, one example word with reading and meaning; and for each pair, one tip. Temperature 0.2. Does not send the learner's progress.
- **Chart for another language** (`script_chart`): sends only the pair and the level and goal (from the saved pair). Returns a title, whether the script is Latin, groups of letters with readings, how-to-say lines, example words, and pair tips. Temperature 0.2.
- **Failure**: the page shows the readable message in an alert under the build bar ("Could not reach the server. Try again." when the call itself fails). The fixed letters and drill still work.
- **Labelling**: the build bar says that explanations and examples are AI-generated and saved.
- **eu-compliance-review applies**: the pair, level and goal go to the model; the generated notes and the mistakes are stored.

## Connections to other apps

- Example words can be saved to My Words (`../my-words/`).
- Mistakes go to the learner memory and into My Words (see README Open questions).
- Practice entries (activity `sounds`) are read by the shared learner memory, which Daily Language Lesson and Everyday Phrases read for their own counts.
