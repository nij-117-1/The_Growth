# Idea Mixer: flow

## Steps

1. **Open the page.** The person opens `/create/mixer`. The pair shows "umbrella" and "library" the first time, or the last pair they used. Recent saved mixes are in a collapsed panel.
2. **Get a pair.** The person either changes one word (the refresh button beside it), spins two new words from the built-in list, asks the AI for two words, or types their own.
3. **Write the idea.** The person types in "What could these two make together?".
4. **Save or act on the idea.** The person saves it (with or without AI feedback), or puts it on the Try list.
5. **Next pair.** Any change to a word or a new pair clears the save link, so the next save makes a new record rather than overwriting the last one.

**Branches**

- Idea box empty → the example "For example, a bus stop and an aquarium: a waiting room with fish tanks, so the wait for the bus feels shorter." shows above the box.
- Fields not both filled, or idea empty → the save panel says "Write your idea to save it or get feedback." and the save buttons are disabled.
- AI pair returned → "Written by AI. Change the words if you like." shows, and "Put my last pair back" appears.
- Saved mixes read fails → the collapsed panel shows the error.
- Not signed in → `/login`.

## Page: Idea Mixer

**Identity**

- Route: `/create/mixer`.
- Source: `webui/src/app/(authenticated)/create/mixer/page.tsx` (server page) and `webui/src/features/gym/create/components/Mixer.tsx` (client component).
- Route group `(authenticated)` removed from the URL.
- Page title metadata: "Idea Mixer | Mind Gym".

**Purpose**

Give the person two unrelated things to combine, and a place to write and keep the idea.

**Layout regions**

1. Header: title "Idea Mixer", blurb, and a back link to Creative Exercises.
2. Pair panel: the two word boxes with their refresh buttons, the two main pair buttons, the AI note, and the status lines.
3. Idea box (below the pair panel): the prompt text, then the textarea.
4. Side column "Save, next steps and saved mixes": the save panel, the try-list button, and the saved-mixes disclosure.

**On-screen text**

Source: `webui/src/features/gym/create/components/Mixer.tsx`, `webui/src/features/gym/create/components/SavePanel.tsx`, and `webui/src/features/gym/create/components/ScreenHeader.tsx`.

- Header: "Idea Mixer"; blurb "Put two unrelated things together and see what comes out."; back link "← Creative Exercises".
- Side column label (for screen readers): "Save, next steps and saved mixes".
- Pair panel:
  - Word labels: "First thing" and "Second thing". Word boxes take up to 40 characters.
  - Refresh buttons for screen readers: "Change the first thing" and "Change the second thing".
  - Main buttons: "Mix two new things" (or "Mix new (clears your idea)" when an idea is typed and not yet saved) and "Ask AI for two things" (while asking: "Asking AI…").
  - Note: "“Ask AI for two things” sends your current two words to your AI model."
  - AI status: "Asking AI for two new things. Your words stay here until it answers."
  - After AI: "Written by AI. Change the words if you like."
  - Undo link: "Put my last pair back".
- Idea box:
  - Example (when empty): "For example, a bus stop and an aquarium: a waiting room with fish tanks, so the wait for the bus feels shorter."
  - Label: "What could these two make together?". Placeholder: "What is it? Who is it for? How does it work?".
- Side column:
  - Hint when not ready: "Write your idea to save it or get feedback."
  - Save panel: hint "“Get AI feedback” sends your task and ideas to your AI model."; buttons "Get AI feedback" and "Save only"; status "Saved to your work."; link "See saved work".
  - Try button: "Add to Try it this week", or "Added to Try it this week" once added. Note: "Puts this idea on your Create page, so you can test a small version this week." and, when the idea is longer than 300 characters, "Only the first 300 characters are added."
  - Saved mixes disclosure: "Your saved mixes", with the count "N shown" or "None yet". Empty text: "Save an idea and it appears here, newest first."

**States**

- **Empty:** the example text in the idea box; "None yet" in the saved mixes summary.
- **Loading:**
  - AI pair: the pair is locked (boxes and buttons disabled) and the status line shows the message above.
  - Save: the save buttons show "Saving…" or "Reading your idea…" (AI), with a spinner.
  - Try: the button is disabled while adding.
- **Error:**
  - AI pair: "Could not get new things. Your pair is kept." (network failure), or the server's message, such as "The AI gave two things that do not fit. Try again.".
  - Save: the save error text; the idea is kept. Fallback: "Something went wrong. Your text is kept. Try again."
  - Try: "Could not add it. Try again."
  - Saved mixes: "Could not load your saved mixes. Your current mix is kept."
- **Success (save):** "Saved to your work.", and the AI feedback block when AI was used. Its parts are "What worked", "Improve", "Try next" and "Example".
- **Success (try):** the button reads "Added to Try it this week".

**Actions**

- Refresh beside a word: replaces that word with one from the list that is not in the pair. Also stores the old pair for the undo link. No confirmation; undo is available.
- "Mix two new things": replaces both words with two new random words and clears the idea box. Stores the old pair and idea for undo.
- "Ask AI for two things": asks the AI for two new words, checks them, and clears the idea box on success. Stores the old pair and idea for undo.
- "Put my last pair back": restores the pair and idea stored before the last change.
- Typing in a word box: marks the pair as no longer from the AI, and clears the saved link so the next save is a new record.
- "Get AI feedback" and "Save only": save the idea with the current pair's task text.
- "Add to Try it this week": adds the first 300 characters of the idea to the Try list.

**Data on this page**

See [data.md](data.md).

## Open questions

- The "See saved work" link goes to `/gym/x/create-mixer`; whether that page lists the mixes was not checked.
